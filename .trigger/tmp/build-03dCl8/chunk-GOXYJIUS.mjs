import {
  logger
} from "./chunk-IGEAOQVU.mjs";
import {
  __name,
  init_esm
} from "./chunk-GOSPV2DU.mjs";

// trigger/lib/execution/persist-execution.ts
init_esm();
async function finalizeExecutionRecordSafe(prisma, executionId, params) {
  try {
    await prisma.executionHistory.update({
      where: { id: executionId },
      data: {
        status: params.status,
        finishedAt: /* @__PURE__ */ new Date(),
        results: params.results,
        errorMessage: params.errorMessage
      }
    });
    logger.info("execution:db-finalized", {
      executionId,
      status: params.status,
      resultKeyCount: Object.keys(params.results).length
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("execution:db-finalize-failed", { executionId, message });
    throw err;
  }
}
__name(finalizeExecutionRecordSafe, "finalizeExecutionRecordSafe");

export {
  finalizeExecutionRecordSafe
};
//# sourceMappingURL=chunk-GOXYJIUS.mjs.map
