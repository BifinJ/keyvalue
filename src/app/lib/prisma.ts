import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

// Avoid creating multiple Prisma instances during hot reload in dev
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ["query"], // You can remove this in production
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
