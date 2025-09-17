import { prisma } from "@/app/lib/prisma";
import { Role } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    // Changed 'quantity' to 'stock' for consistency with backend MenuItem schema
    const { name, price, stock, userId } = await req.json();

    if (!name || !price || stock === undefined || !userId) {
      // Check for stock being undefined
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== Role.ADMIN) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const existingItem = await prisma.menuItem.findFirst({ where: { name } });
    if (existingItem) {
      return NextResponse.json(
        { error: "Item with this name already exists" }, // More specific error message
        { status: 409 }
      );
    }

    const item = await prisma.menuItem.create({
      data: { name, price, stock: stock }, // Use 'stock' here
    });
    return NextResponse.json(item, { status: 201 });
  } catch (err: any) {
    // Type err as any for now to access message
    // You might want to log the actual error for debugging: console.error(err);
    return NextResponse.json(
      { error: err.message || "Server error creating menu item" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const items = await prisma.menuItem.findMany();
    return NextResponse.json(items);
  } catch (err: any) {
    // You might want to log the actual error for debugging: console.error(err);
    return NextResponse.json(
      { error: err.message || "Server error fetching menu items" },
      { status: 500 }
    );
  }
}
