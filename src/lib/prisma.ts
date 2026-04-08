import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

// Prisma v6 with prisma-client generator requires an adapter at runtime,
// but the adapter is configured via the prisma config. Use type assertion
// to satisfy the constructor signature.
export const prisma =
  globalForPrisma.prisma ||
  (new (PrismaClient as unknown as new () => PrismaClient)());

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
