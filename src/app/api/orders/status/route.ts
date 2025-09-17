import { prisma } from "@/app/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client"; // Import Role enum

export async function PATCH(req: NextRequest) {
  try {
    const { userId, orderId, newStatus } = await req.json();

    if (!userId || !orderId || !newStatus) {
      return NextResponse.json(
        { error: "Missing fields: userId, orderId, or newStatus" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });

    if (!user || user.role !== Role.ADMIN) {
      return NextResponse.json(
        { error: "Unauthorized: Only admins can update order status" },
        { status: 403 }
      );
    }

    // IMPORTANT: Valid statuses reflect YOUR CURRENT SCHEMA ENUM
    // Removed "PAID" and "CANCELLED" as they are NOT in your schema's OrderStatus enum.
    const validStatuses = ["PENDING", 
      // "PREPARING", 
      "READY"];
    if (!validStatuses.includes(newStatus)) {
      return NextResponse.json(
        {
          error: `Invalid status: ${newStatus}. Must be one of ${validStatuses.join(
            ", "
          )}. If you need PAID/CANCELLED, update your Prisma schema.`,
        },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: { status: newStatus },
    });

    return NextResponse.json({ order: updatedOrder }, { status: 200 });
  } catch (err: any) {
    console.error("Order status PATCH error:", err.message);
    if (err.code === "P2025") {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    return NextResponse.json(
      { error: "Internal server error updating order status" },
      { status: 500 }
    );
  }
}
