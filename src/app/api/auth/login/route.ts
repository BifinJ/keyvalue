import { NextResponse } from "next/server";
import { verifyPassword } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";

export async function POST(req: Request) {
  const { username, password } = await req.json();

  if (!username || !password) {
    return NextResponse.json(
      { error: "Username and password required." },
      { status: 400 }
    );
  }

  const user = await prisma.user.findUnique({ where: { username } });

  if (!user) {
    return NextResponse.json(
      { error: "User not found. Please register." },
      { status: 404 }
    );
  }

  const valid = await verifyPassword(password, user.password);

  if (!valid) {
    return NextResponse.json(
      { error: "Invalid password. Please try again." },
      { status: 401 }
    );
  }

  return NextResponse.json({
    message: "Login successful",
    user: {
      id: user.id,
      role: user.role,
      name: user.name,
    },
  });
}
