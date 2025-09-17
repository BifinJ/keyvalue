import { prisma } from "@/app/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json({ error: "Missing userId" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    let loans;

    if (user.role === "ADMIN") {
      loans = await prisma.loan.findMany({
        include: {
          user: true,
          order: true,
        },
        orderBy: { createdAt: "desc" },
      });
    } else if (user.role === "STUDENT") {
      loans = await prisma.loan.findMany({
        where: { userId },
        include: {
          order: true,
        },
        orderBy: { createdAt: "desc" },
      });
    } else {
      return NextResponse.json({ error: "Invalid user role" }, { status: 403 });
    }

    return NextResponse.json({ loans }, { status: 200 });
  } catch (err) {
    console.error("Loan fetch error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
