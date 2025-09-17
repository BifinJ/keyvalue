import { prisma } from "@/app/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, loanId, amount } = body;

    if (!userId || !loanId || typeof amount !== "number" || amount <= 0) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });

    if (!user || user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Only admins can update loan payments" },
        { status: 403 }
      );
    }

    const loan = await prisma.loan.findUnique({ where: { id: loanId } });

    if (!loan) {
      return NextResponse.json({ error: "Loan not found" }, { status: 404 });
    }

    const newPaid = loan.paid + amount;

    if (newPaid > loan.amount) {
      return NextResponse.json(
        { error: "Payment exceeds loan amount" },
        { status: 400 }
      );
    }

    const updatedLoan = await prisma.loan.update({
      where: { id: loanId },
      data: {
        paid: newPaid,
        cleared: newPaid === loan.amount,
      },
    });

    return NextResponse.json(
      { message: "Payment updated", loan: updatedLoan },
      { status: 200 }
    );
  } catch (err) {
    console.error("Loan repayment error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
