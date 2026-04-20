// ---------------------------------------------------------------------
// <copyright file="persist-execution.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { Prisma, WorkflowExecutionStatus, type PrismaClient } from "@prisma/client";
import { logger } from "@trigger.dev/sdk";

type FinalizeParams = Readonly<{
  status: WorkflowExecutionStatus;
  results: Record<string, unknown>;
  errorMessage: string | null;
}>;

/** Writes terminal execution state; logs and rethrows on DB failure. */
export async function finalizeExecutionRecordSafe(
  prisma: PrismaClient,
  executionId: string,
  params: FinalizeParams,
): Promise<void> {
  try {
    await prisma.executionHistory.update({
      where: { id: executionId },
      data: {
        status: params.status,
        finishedAt: new Date(),
        results: params.results as Prisma.InputJsonValue,
        errorMessage: params.errorMessage,
      },
    });
    logger.info("execution:db-finalized", {
      executionId,
      status: params.status,
      resultKeyCount: Object.keys(params.results).length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("execution:db-finalize-failed", { executionId, message });
    throw err;
  }
}
