// /api/orders/route.ts

import { prisma } from "@/app/lib/prisma"; // Assuming this is your singleton Prisma client instance
import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";

export async function POST(req: Request) {
  try {
    // Distinguish between student-initiated (userId) and admin-initiated (adminId, studentId) orders
    const { userId, adminId, studentId, items } = await req.json();

    console.log(
      `[API/orders POST] Received request. userId: ${userId}, adminId: ${adminId}, studentId: ${studentId}, items:`,
      items
    );

    // Determine the user placing the order and the target user for the order
    let actingUserId: string; // The user ID performing the action
    let targetUserId: string; // The user ID for whom the order is placed
    let is_Admin_Initiated = false;

    if (adminId) {
      actingUserId = adminId;
      targetUserId = studentId; // Admin is placing order for a specific student
      is_Admin_Initiated = true;
    } else if (userId) {
      actingUserId = userId;
      targetUserId = userId; // Student is placing their own order
    } else {
      console.log(
        "[API/orders POST] Validation failed: Missing acting user ID (userId or adminId)."
      );
      return NextResponse.json(
        { error: "Invalid input: User ID missing." },
        { status: 400 }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      console.log(
        "[API/orders POST] Validation failed: Items array missing or empty."
      );
      return NextResponse.json(
        { error: "Invalid input: items array is empty or invalid." },
        { status: 400 }
      );
    }

    // Authenticate the user performing the action
    const actingUser = await prisma.user.findUnique({
      where: { id: actingUserId },
    });
    if (!actingUser) {
      console.log(
        `[API/orders POST] Acting user not found for ID: ${actingUserId}`
      );
      return NextResponse.json(
        { error: "Acting user not found" },
        { status: 404 }
      );
    }

    // Authorization:
    // If admin is initiating, they must have ADMIN role.
    // If student is initiating, they must have STUDENT role and be placing their own order.
    if (is_Admin_Initiated) {
      if (actingUser.role !== Role.ADMIN) {
        console.log(
          `[API/orders POST] Unauthorized: User ${actingUser.username} has role ${actingUser.role}, not ADMIN to initiate an order.`
        );
        return NextResponse.json(
          { error: "Unauthorized: Only admins can initiate orders." },
          { status: 403 }
        );
      }
      // Verify that the target studentId exists
      const targetStudent = await prisma.user.findUnique({
        where: { id: targetUserId },
      });
      if (!targetStudent || targetStudent.role !== Role.STUDENT) {
        console.log(
          `[API/orders POST] Target student not found or not a STUDENT for ID: ${targetUserId}`
        );
        return NextResponse.json(
          { error: "Invalid target student for admin-initiated order." },
          { status: 400 }
        );
      }
      console.log(
        `[API/orders POST] Admin ${actingUser.username} (Role: ${actingUser.role}) is authorized to place order for student ${targetStudent.username}.`
      );
    } else {
      // Student initiated order
      if (actingUser.role !== Role.STUDENT || actingUser.id !== targetUserId) {
        console.log(
          `[API/orders POST] Unauthorized: User ${actingUser.username} has role ${actingUser.role}, not STUDENT, or is not placing their own order.`
        );
        return NextResponse.json(
          { error: "Unauthorized: Only students can place their own orders." },
          { status: 403 }
        );
      }
      console.log(
        `[API/orders POST] Student ${actingUser.username} (Role: ${actingUser.role}) is authorized to place their own order.`
      );
    }

    // --- IMPORTANT: TRANSACTION FOR DATA INTEGRITY ---
    // It's still highly recommended to use a transaction for stock deduction and order creation
    // to prevent data inconsistencies if a part of the process fails.
    // Re-introducing prisma.$transaction for robustness.
    const result = await prisma.$transaction(async (tx) => {
      let total = 0;
      const orderItemsToCreate = [];

      for (const { itemId, quantity } of items) {
        console.log(
          `[API/orders POST] Processing item: ${itemId}, quantity: ${quantity}`
        );

        if (quantity <= 0) {
          console.log(
            `[API/orders POST] Validation failed: Quantity for item ${itemId} is not positive.`
          );
          throw new Error(`Quantity must be positive for item: ${itemId}`);
        }

        const item = await tx.menuItem.findUnique({ where: { id: itemId } });

        if (!item) {
          console.log(
            `[API/orders POST] Validation failed: MenuItem not found for ID: ${itemId}`
          );
          throw new Error(`Item not found: ${itemId}`);
        }
        console.log(
          `[API/orders POST] Found MenuItem: ${item.name}, current stock: ${item.stock}`
        );

        if (item.stock < quantity) {
          console.log(
            `[API/orders POST] Insufficient stock for item ${item.name}. Available: ${item.stock}, Requested: ${quantity}.`
          );
          throw new Error(
            `Insufficient stock for item: ${item.name}. Available: ${item.stock}, Requested: ${quantity}`
          );
        }

        total += item.price * quantity;
        orderItemsToCreate.push({ itemId, quantity });

        // Deduct stock within the transaction
        await tx.menuItem.update({
          where: { id: item.id },
          data: { stock: { decrement: quantity } },
        });
        console.log(
          `[API/orders POST] Stock deducted for ${item.name}. New stock: ${
            item.stock - quantity
          }.`
        );
      }

      console.log(
        `[API/orders POST] All items validated. Total order amount: ${total}. Creating order for targetUser: ${targetUserId}...`
      );
      const order = await tx.order.create({
        data: {
          userId: targetUserId, // Order is linked to the target user (student)
          total,
          items: {
            create: orderItemsToCreate,
          },
        },
        include: { items: { include: { item: true } }, user: true },
      });
      console.log(
        `[API/orders POST] Order created successfully with ID: ${order.id}`
      );

      return order;
    });

    console.log(
      `[API/orders POST] Transaction completed successfully for order ID: ${result.id}`
    );
    return NextResponse.json({ success: true, order: result }, { status: 201 });
  } catch (err: any) {
    console.error(`[API/orders POST] ERROR: ${err.message}`, err);
    let errorMessage = "Server error placing order.";
    if (err.message.includes("Insufficient stock")) {
      errorMessage = err.message;
    } else if (err.message.includes("Item not found")) {
      errorMessage = err.message;
    } else if (err.message.includes("Quantity must be positive")) {
      errorMessage = err.message;
    }
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

// GET function remains unchanged
export async function GET(req: NextRequest) {
  try {
    const userId = req.nextUrl.searchParams.get("userId");
    console.log(`[API/orders GET] Received request for userId: ${userId}`);

    if (!userId) {
      console.log(
        "[API/orders GET] Validation failed: Missing userId query parameter."
      );
      return NextResponse.json(
        { error: "userId is required as a query parameter" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      console.log(`[API/orders GET] User not found for ID: ${userId}`);
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    console.log(
      `[API/orders GET] User ${user.username} (Role: ${user.role}) found.`
    );

    let orders;

    if (user.role === Role.ADMIN) {
      console.log("[API/orders GET] Fetching all orders for ADMIN.");
      orders = await prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          user: true,
          items: {
            include: {
              item: true,
            },
          },
        },
      });
      console.log(`[API/orders GET] Found ${orders.length} orders for ADMIN.`);
    } else {
      console.log(
        `[API/orders GET] Fetching orders for STUDENT userId: ${userId}`
      );
      orders = await prisma.order.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        include: {
          items: {
            include: {
              item: true,
            },
          },
        },
      });
      console.log(
        `[API/orders GET] Found ${orders.length} orders for STUDENT.`
      );
    }

    return NextResponse.json({ orders }, { status: 200 });
  } catch (error: any) {
    console.error(`[API/orders GET] ERROR: ${error.message}`, error);
    return NextResponse.json(
      { error: "Internal server error fetching orders" },
      { status: 500 }
    );
  }
}
