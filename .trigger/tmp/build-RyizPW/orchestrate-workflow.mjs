import {
  finalizeExecutionRecordSafe
} from "./chunk-GOXYJIUS.mjs";
import {
  getTaskPrisma,
  require_default
} from "./chunk-OKHTO2V4.mjs";
import {
  executeWorkflowNode
} from "./chunk-IEWBFHHL.mjs";
import "./chunk-W524TVDQ.mjs";
import "./chunk-GZYDAGVL.mjs";
import "./chunk-UPJMLJVD.mjs";
import {
  requireGeminiApiKey
} from "./chunk-NIT4DGG4.mjs";
import "./chunk-RBCJG63E.mjs";
import {
  logger,
  task
} from "./chunk-IGEAOQVU.mjs";
import "./chunk-Q63KMMEI.mjs";
import {
  __name,
  __toESM,
  init_esm
} from "./chunk-GOSPV2DU.mjs";

// trigger/orchestrate-workflow.ts
init_esm();
var import_client = __toESM(require_default());

// src/features/workflows/engine/dag.ts
init_esm();
var CycleError = class extends Error {
  static {
    __name(this, "CycleError");
  }
  constructor() {
    super("Workflow graph contains a cycle");
    this.name = "CycleError";
  }
};
function buildAdjacency(nodes, edges) {
  const ids = new Set(nodes.map((n) => n.id));
  const map = /* @__PURE__ */ new Map();
  for (const n of nodes) {
    map.set(n.id, []);
  }
  for (const e of edges) {
    if (!ids.has(e.source) || !ids.has(e.target)) continue;
    const list = map.get(e.source);
    if (list) {
      list.push(e.target);
    }
  }
  return map;
}
__name(buildAdjacency, "buildAdjacency");
function detectCycle(nodes, edges) {
  const adj = buildAdjacency(nodes, edges);
  const visiting = /* @__PURE__ */ new Set();
  const visited = /* @__PURE__ */ new Set();
  const dfs = /* @__PURE__ */ __name((id) => {
    if (visited.has(id)) return false;
    if (visiting.has(id)) return true;
    visiting.add(id);
    for (const next of adj.get(id) ?? []) {
      if (dfs(next)) return true;
    }
    visiting.delete(id);
    visited.add(id);
    return false;
  }, "dfs");
  for (const n of nodes) {
    if (dfs(n.id)) return true;
  }
  return false;
}
__name(detectCycle, "detectCycle");
function topologicalLevels(nodes, edges) {
  if (detectCycle(nodes, edges)) {
    throw new CycleError();
  }
  const ids = new Set(nodes.map((n) => n.id));
  const inDegree = /* @__PURE__ */ new Map();
  const children = /* @__PURE__ */ new Map();
  for (const id of ids) {
    inDegree.set(id, 0);
    children.set(id, []);
  }
  for (const e of edges) {
    if (!ids.has(e.source) || !ids.has(e.target)) continue;
    inDegree.set(e.target, (inDegree.get(e.target) ?? 0) + 1);
    const ch = children.get(e.source);
    if (ch) {
      ch.push(e.target);
    }
  }
  const levels = [];
  let frontier = [...ids].filter((id) => (inDegree.get(id) ?? 0) === 0);
  while (frontier.length > 0) {
    levels.push([...frontier]);
    const nextFrontier = [];
    for (const id of frontier) {
      for (const c of children.get(id) ?? []) {
        const next = (inDegree.get(c) ?? 0) - 1;
        inDegree.set(c, next);
        if (next === 0) {
          nextFrontier.push(c);
        }
      }
    }
    frontier = nextFrontier;
  }
  if (levels.flat().length !== ids.size) {
    throw new CycleError();
  }
  return levels;
}
__name(topologicalLevels, "topologicalLevels");

// trigger/orchestrate-workflow.ts
var CHILD_TASK_BUDGET_MS = 18e4;
var DEFAULT_NODE_MAX_ATTEMPTS = 3;
var DEFAULT_NODE_BACKOFF_MS = 1e3;
var MAX_NODE_BACKOFF_MS = 3e4;
var RETRYABLE_NODE_CODES = /* @__PURE__ */ new Set([
  "CROP_TASK",
  "EXTRACT_TASK",
  "IMAGE_FETCH",
  "GEMINI_QUOTA",
  "RUNTIME"
]);
function getNodeRetryMaxAttempts() {
  const raw = Number.parseInt(process.env["WORKFLOW_NODE_MAX_ATTEMPTS"] ?? "", 10);
  if (!Number.isFinite(raw) || raw < 1) return DEFAULT_NODE_MAX_ATTEMPTS;
  return Math.min(raw, 10);
}
__name(getNodeRetryMaxAttempts, "getNodeRetryMaxAttempts");
function nodeBackoffMs(attempt) {
  return Math.min(MAX_NODE_BACKOFF_MS, DEFAULT_NODE_BACKOFF_MS * 2 ** (attempt - 1));
}
__name(nodeBackoffMs, "nodeBackoffMs");
function asRfNodes(graph) {
  return graph.nodes;
}
__name(asRfNodes, "asRfNodes");
function graphNeedsGemini(nodes) {
  return nodes.some((n) => n.data.nodeKind === "llm");
}
__name(graphNeedsGemini, "graphNeedsGemini");
function isAbortedError(error) {
  return error instanceof Error && error.code === "ABORTED";
}
__name(isAbortedError, "isAbortedError");
var orchestrateWorkflowTask = task({
  id: "orchestrate-workflow",
  maxDuration: 900,
  retry: {
    maxAttempts: 3,
    factor: 2,
    minTimeoutInMs: 1e3,
    maxTimeoutInMs: 3e4,
    randomize: false
  },
  run: /* @__PURE__ */ __name(async (payload) => {
    const prisma = getTaskPrisma();
    const graph = payload.graph;
    const nodes = asRfNodes(graph);
    const dagEdges = graph.edges.map((e) => ({ source: e.source, target: e.target }));
    logger.info("orchestrate-workflow:start", {
      executionId: payload.executionId,
      workflowId: payload.workflowId,
      nodeCount: nodes.length,
      edgeCount: graph.edges.length
    });
    if (detectCycle(nodes, dagEdges)) {
      await finalizeExecutionRecordSafe(prisma, payload.executionId, {
        status: import_client.WorkflowExecutionStatus.FAILED,
        results: {},
        errorMessage: "Workflow graph contains a cycle"
      });
      return { ok: false, reason: "cycle" };
    }
    if (graphNeedsGemini(nodes)) {
      try {
        requireGeminiApiKey();
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        logger.error("orchestrate-workflow:gemini-misconfigured", { message });
        await finalizeExecutionRecordSafe(prisma, payload.executionId, {
          status: import_client.WorkflowExecutionStatus.FAILED,
          results: {},
          errorMessage: message
        });
        return { ok: false, error: message };
      }
    }
    const levels = topologicalLevels(nodes, dagEdges);
    const results = /* @__PURE__ */ new Map();
    let anyNodeError = false;
    const assertExecutionRunning = /* @__PURE__ */ __name(async () => {
      const row = await prisma.executionHistory.findUnique({
        where: { id: payload.executionId },
        select: { status: true }
      });
      if (!row || row.status !== import_client.WorkflowExecutionStatus.RUNNING) {
        const err = new Error("Execution aborted");
        err.code = "ABORTED";
        throw err;
      }
    }, "assertExecutionRunning");
    const getResultsMap = /* @__PURE__ */ __name(() => results, "getResultsMap");
    const ctx = {
      executionId: payload.executionId,
      workflowId: payload.workflowId,
      graph,
      nodes,
      getResultsMap,
      childTaskBudgetMs: CHILD_TASK_BUDGET_MS
    };
    const runOne = /* @__PURE__ */ __name(async (nodeId) => {
      await assertExecutionRunning();
      const maxAttempts = getNodeRetryMaxAttempts();
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const outcome = await executeWorkflowNode(ctx, nodeId);
        if (outcome.ok) {
          results.set(nodeId, outcome.output);
          return;
        }
        const canRetry = RETRYABLE_NODE_CODES.has(outcome.code) && attempt < maxAttempts;
        logger.warn("orchestrate-workflow:node-attempt-failed", {
          executionId: payload.executionId,
          nodeId,
          attempt,
          maxAttempts,
          code: outcome.code,
          retrying: canRetry
        });
        if (!canRetry) {
          anyNodeError = true;
          results.set(nodeId, outcome.nodeResult);
          return;
        }
        const backoff = nodeBackoffMs(attempt);
        await new Promise((resolve) => setTimeout(resolve, backoff));
        await assertExecutionRunning();
      }
    }, "runOne");
    try {
      for (const level of levels) {
        logger.info("orchestrate-workflow:level", {
          executionId: payload.executionId,
          width: level.length,
          nodeIds: level
        });
        for (const id of level) {
          await runOne(id);
        }
      }
      const serializable = Object.fromEntries(results.entries());
      await assertExecutionRunning();
      const finalStatus = anyNodeError ? import_client.WorkflowExecutionStatus.FAILED : import_client.WorkflowExecutionStatus.SUCCESS;
      const summaryError = anyNodeError ? "One or more nodes failed; see results for per-node error fields." : null;
      await finalizeExecutionRecordSafe(prisma, payload.executionId, {
        status: finalStatus,
        results: serializable,
        errorMessage: summaryError
      });
      logger.info("orchestrate-workflow:finished", {
        executionId: payload.executionId,
        status: finalStatus,
        resultKeys: Object.keys(serializable)
      });
      return {
        ok: !anyNodeError,
        results: serializable,
        ...anyNodeError ? { error: summaryError ?? void 0 } : {}
      };
    } catch (error) {
      if (isAbortedError(error)) {
        logger.info("orchestrate-workflow:aborted", { executionId: payload.executionId });
        return { ok: false, reason: "aborted" };
      }
      const message = error instanceof Error ? error.message : "Unknown execution error";
      const current = await prisma.executionHistory.findUnique({
        where: { id: payload.executionId },
        select: { status: true }
      });
      if (!current || current.status !== import_client.WorkflowExecutionStatus.RUNNING) {
        logger.info("orchestrate-workflow:skip-fatal-write", { executionId: payload.executionId });
        return { ok: false, error: message };
      }
      try {
        await finalizeExecutionRecordSafe(prisma, payload.executionId, {
          status: import_client.WorkflowExecutionStatus.FAILED,
          results: Object.fromEntries(results.entries()),
          errorMessage: message
        });
      } catch (persistErr) {
        logger.error("orchestrate-workflow:fatal-persist-failed", {
          executionId: payload.executionId,
          message: persistErr instanceof Error ? persistErr.message : String(persistErr)
        });
      }
      logger.error("orchestrate-workflow:fatal", { executionId: payload.executionId, message });
      return { ok: false, error: message };
    }
  }, "run")
});
export {
  orchestrateWorkflowTask
};
//# sourceMappingURL=orchestrate-workflow.mjs.map
