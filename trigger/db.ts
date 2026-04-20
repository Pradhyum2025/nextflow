// ---------------------------------------------------------------------
// <copyright file="db.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as {
  taskPool?: Pool;
  taskPrisma?: PrismaClient;
};

export function getTaskPrisma(): PrismaClient {
  if (globalForPrisma.taskPrisma) {
    return globalForPrisma.taskPrisma;
  }

  const url = process.env["DATABASE_URL"];
  if (!url) {
    throw new Error("DATABASE_URL is required for Trigger.dev database access.");
  }

  if (!globalForPrisma.taskPool) {
    globalForPrisma.taskPool = new Pool({ connectionString: url });
  }

  const adapter = new PrismaPg(globalForPrisma.taskPool);
  const prisma = new PrismaClient({
    adapter,
    log: process.env["NODE_ENV"] === "development" ? ["warn", "error"] : ["error"],
  });
  globalForPrisma.taskPrisma = prisma;
  return prisma;
}
