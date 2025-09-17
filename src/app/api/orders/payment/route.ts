import { prisma } from "@/app/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
// Import enums from Prisma client. Ensure PaymentType only has CASH now.
import { Role, OrderStatus, PaymentType } from "@prisma/client";

export async function PATCH(req: NextRequest) {
  try {
    const { userId, orderId, paymentType, amountPaid } = await req.json();

    if (!userId || !orderId || !paymentType) {
      return NextResponse.json(
        { error: "Missing required fields: userId, orderId, or paymentType" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== Role.ADMIN) {
      return NextResponse.json(
        { error: "Unauthorized: Only admins can process payments" },
        { status: 403 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (order.paymentType) {
      return NextResponse.json(
        {
          error: `Payment already processed for this order with type: ${order.paymentType}`,
        },
        { status: 400 }
      );
    }

    // Validate paymentType string against enum (now only CASH is valid)
    if (paymentType !== PaymentType.CASH) {
      return NextResponse.json(
        {
          error: `Invalid payment type: ${paymentType}. Must be CASH.`,
        },
        { status: 400 }
      );
    }

    let updatedOrder;

    // Only CASH payment logic remains
    if (paymentType === PaymentType.CASH) {
      if (typeof amountPaid !== "number" || amountPaid < 0) {
        return NextResponse.json(
          {
            error:
              "amountPaid (number) is required and must be non-negative for CASH payment",
          },
          { status: 400 }
        );
      }

      const balance = order.total - amountPaid;

      updatedOrder = await prisma.order.update({
        where: { id: orderId },
        data: {
          paymentType: PaymentType.CASH,
          amountPaid,
          balance,
        },
      });

      if (amountPaid < order.total) {
        console.warn(
          `Order ${orderId} received partial cash payment. Balance due: ${balance}. Status remains ${order.status}.`
        );
      } else {
        console.log(
          `Order ${orderId} fully paid by cash. Status remains ${order.status}.`
        );
      }
    } else {
      // This 'else' block should technically not be reached due to the `paymentType !== PaymentType.CASH` check above,
      // but included as a fallback for robustness.
      return NextResponse.json(
        { error: "Invalid payment type" },
        { status: 400 }
      );
    }

    return NextResponse.json({ order: updatedOrder }, { status: 200 });
  } catch (err: any) {
    console.error("Payment PATCH error:", err.message);
    if (err.code === "P2025") {
      return NextResponse.json(
        { error: "Order or user not found" },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Internal server error processing payment" },
      { status: 500 }
    );
  }
}
