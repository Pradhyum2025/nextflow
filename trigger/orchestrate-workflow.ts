// ---------------------------------------------------------------------
// <copyright file="orchestrate-workflow.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { WorkflowExecutionStatus } from "@prisma/client";
import { logger, task } from "@trigger.dev/sdk";
import { topologicalLevels, detectCycle } from "@/features/workflows/engine/dag";
import type { FlowNodeData, FlowRfNode, WorkflowGraphSnapshot } from "@/features/workflows/types/flow-node-data";
import { getTaskPrisma } from "./db";
import { executeWorkflowNode } from "./lib/execution/node-handlers";
import { finalizeExecutionRecordSafe } from "./lib/execution/persist-execution";
import type { NodeExecutionContext, StoredNodeResult } from "./lib/execution/types";
import type { NodeResultMap } from "./lib/graph-resolve";
import { requireGeminiApiKey } from "./lib/gemini-inline";

type OrchestratePayload = Readonly<{
  executionId: string;
  workflowId: string;
  clerkUserId: string;
  graph: WorkflowGraphSnapshot;
}>;

const CHILD_TASK_BUDGET_MS = 180_000;
const DEFAULT_NODE_MAX_ATTEMPTS = 3;
const DEFAULT_NODE_BACKOFF_MS = 1_000;
const MAX_NODE_BACKOFF_MS = 30_000;
const RETRYABLE_NODE_CODES = new Set([
  "CROP_TASK",
  "EXTRACT_TASK",
  "IMAGE_FETCH",
  "GEMINI_QUOTA",
  "RUNTIME",
]);

function getNodeRetryMaxAttempts(): number {
  const raw = Number.parseInt(process.env["WORKFLOW_NODE_MAX_ATTEMPTS"] ?? "", 10);
  if (!Number.isFinite(raw) || raw < 1) return DEFAULT_NODE_MAX_ATTEMPTS;
  return Math.min(raw, 10);
}

function nodeBackoffMs(attempt: number): number {
  return Math.min(MAX_NODE_BACKOFF_MS, DEFAULT_NODE_BACKOFF_MS * 2 ** (attempt - 1));
}

function asRfNodes(graph: WorkflowGraphSnapshot): FlowRfNode[] {
  return graph.nodes as FlowRfNode[];
}

function graphNeedsGemini(nodes: FlowRfNode[]): boolean {
  return nodes.some((n) => (n.data as FlowNodeData).nodeKind === "llm");
}

function isAbortedError(error: unknown): boolean {
  return (
    error instanceof Error && (error as Error & { code?: string }).code === "ABORTED"
  );
}

export const orchestrateWorkflowTask = task({
  id: "orchestrate-workflow",
  maxDuration: 900,
  retry: {
    maxAttempts: 3,
    factor: 2,
    minTimeoutInMs: 1_000,
    maxTimeoutInMs: 30_000,
    randomize: false,
  },
  run: async (payload: OrchestratePayload) => {
    const prisma = getTaskPrisma();
    const graph = payload.graph;
    const nodes = asRfNodes(graph);
    const dagEdges = graph.edges.map((e) => ({ source: e.source, target: e.target }));

    logger.info("orchestrate-workflow:start", {
      executionId: payload.executionId,
      workflowId: payload.workflowId,
      nodeCount: nodes.length,
      edgeCount: graph.edges.length,
    });

    if (detectCycle(nodes, dagEdges)) {
      await finalizeExecutionRecordSafe(prisma, payload.executionId, {
        status: WorkflowExecutionStatus.FAILED,
        results: {},
        errorMessage: "Workflow graph contains a cycle",
      });
      return { ok: false as const, reason: "cycle" };
    }

    if (graphNeedsGemini(nodes)) {
      try {
        requireGeminiApiKey();
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        logger.error("orchestrate-workflow:gemini-misconfigured", { message });
        await finalizeExecutionRecordSafe(prisma, payload.executionId, {
          status: WorkflowExecutionStatus.FAILED,
          results: {},
          errorMessage: message,
        });
        return { ok: false as const, error: message };
      }
    }

    const levels = topologicalLevels(nodes, dagEdges);
    const results = new Map<string, StoredNodeResult>();
    let anyNodeError = false;

    const assertExecutionRunning = async (): Promise<void> => {
      const row = await prisma.executionHistory.findUnique({
        where: { id: payload.executionId },
        select: { status: true },
      });
      if (!row || row.status !== WorkflowExecutionStatus.RUNNING) {
        const err = new Error("Execution aborted");
        (err as Error & { code: string }).code = "ABORTED";
        throw err;
      }
    };

    const getResultsMap = (): NodeResultMap => results;

    const ctx: NodeExecutionContext = {
      executionId: payload.executionId,
      workflowId: payload.workflowId,
      graph,
      nodes,
      getResultsMap,
      childTaskBudgetMs: CHILD_TASK_BUDGET_MS,
    };

    const runOne = async (nodeId: string): Promise<void> => {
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
          retrying: canRetry,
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
    };

    try {
      for (const level of levels) {
        logger.info("orchestrate-workflow:level", {
          executionId: payload.executionId,
          width: level.length,
          nodeIds: level,
        });
        for (const id of level) {
          await runOne(id);
        }
      }

      const serializable = Object.fromEntries(results.entries()) as Record<string, unknown>;

      await assertExecutionRunning();

      const finalStatus = anyNodeError
        ? WorkflowExecutionStatus.FAILED
        : WorkflowExecutionStatus.SUCCESS;
      const summaryError = anyNodeError
        ? "One or more nodes failed; see results for per-node error fields."
        : null;

      await finalizeExecutionRecordSafe(prisma, payload.executionId, {
        status: finalStatus,
        results: serializable,
        errorMessage: summaryError,
      });

      logger.info("orchestrate-workflow:finished", {
        executionId: payload.executionId,
        status: finalStatus,
        resultKeys: Object.keys(serializable),
      });

      return {
        ok: !anyNodeError,
        results: serializable,
        ...(anyNodeError ? { error: summaryError ?? undefined } : {}),
      };
    } catch (error) {
      if (isAbortedError(error)) {
        logger.info("orchestrate-workflow:aborted", { executionId: payload.executionId });
        return { ok: false as const, reason: "aborted" as const };
      }
      const message = error instanceof Error ? error.message : "Unknown execution error";
      const current = await prisma.executionHistory.findUnique({
        where: { id: payload.executionId },
        select: { status: true },
      });
      if (!current || current.status !== WorkflowExecutionStatus.RUNNING) {
        logger.info("orchestrate-workflow:skip-fatal-write", { executionId: payload.executionId });
        return { ok: false as const, error: message };
      }
      try {
        await finalizeExecutionRecordSafe(prisma, payload.executionId, {
          status: WorkflowExecutionStatus.FAILED,
          results: Object.fromEntries(results.entries()),
          errorMessage: message,
        });
      } catch (persistErr) {
        logger.error("orchestrate-workflow:fatal-persist-failed", {
          executionId: payload.executionId,
          message: persistErr instanceof Error ? persistErr.message : String(persistErr),
        });
      }
      logger.error("orchestrate-workflow:fatal", { executionId: payload.executionId, message });
      return { ok: false as const, error: message };
    }
  },
});
