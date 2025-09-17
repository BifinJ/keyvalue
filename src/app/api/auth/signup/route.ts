import { NextResponse } from "next/server";
import { hashPassword } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";

export async function POST(req: Request) {
  const { username, password, name } = await req.json();

  if (!username || !password || !name) {
    return NextResponse.json(
      { error: "Username, password, and name are required." },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({ where: { username } });

  if (existing) {
    return NextResponse.json(
      { error: "Username already exists. Try logging in." },
      { status: 409 }
    );
  }

  const hashed = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      username,
      password: hashed,
      name,
      role: "STUDENT",
    },
  });

  return NextResponse.json({
    message: "User registered successfully",
    user: { id: user.id, role: user.role, name: user.name },
  });
}
