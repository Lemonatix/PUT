import { PrismaClient } from "@prisma/client";

// Im Dev-Modus lädt Next.js Module neu – eine einzige Client-Instanz wiederverwenden.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
