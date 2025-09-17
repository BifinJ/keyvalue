import { prisma } from "@/app/lib/prisma";
import { Role } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Changed 'quantity' to 'stock' for consistency
    const { name, price, stock, userId } = await req.json();

    if (!userId) {
      return NextResponse.json({ error: "User ID required" }, { status: 400 });
    }
    // Validate if at least one field is provided for update
    if (name === undefined && price === undefined && stock === undefined) {
      return NextResponse.json(
        { error: "No fields provided for update" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== Role.ADMIN) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const updated = await prisma.menuItem.update({
      where: { id: params.id },
      data: {
        ...(name !== undefined && { name }),
        ...(price !== undefined && { price }),
        ...(stock !== undefined && { stock }),
      },
    });

    return NextResponse.json(updated);
  } catch (err: any) {
    // Check if the error is due to a record not found
    if (err.code === "P2025") {
      // Prisma Client error code for "record not found"
      return NextResponse.json(
        { error: "Menu item not found" },
        { status: 404 }
      );
    }
    // You might want to log the actual error for debugging: console.error(err);
    return NextResponse.json(
      { error: err.message || "Update failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // For DELETE, userId should ideally come from headers or a secure session, not body for a GET-like request
    // However, sticking to your current pattern of passing in body for consistency.
    const { userId } = await req.json();

    if (!userId) {
      return NextResponse.json({ error: "User ID required" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== Role.ADMIN) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await prisma.menuItem.delete({ where: { id: params.id } });
    return NextResponse.json({ message: "Menu item deleted successfully" });
  } catch (err: any) {
    // Check if the error is due to a record not found
    if (err.code === "P2025") {
      // Prisma Client error code for "record not found"
      return NextResponse.json(
        { error: "Menu item not found" },
        { status: 404 }
      );
    }
    // You might want to log the actual error for debugging: console.error(err);
    return NextResponse.json(
      { error: err.message || "Delete failed" },
      { status: 500 }
    );
  }
}
