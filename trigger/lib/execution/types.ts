// ---------------------------------------------------------------------
// <copyright file="types.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import type { WorkflowGraphSnapshot } from "@/features/workflows/types/flow-node-data";
import type { FlowRfNode } from "@/features/workflows/types/flow-node-data";
import type { NodeResultMap } from "../graph-resolve";

/** Persisted per-node payload in `ExecutionHistory.results` (JSON). */
export type StoredNodeResult = Readonly<{
  success?: boolean;
  nodeId?: string;
  data?: Record<string, unknown>;
  text?: string;
  imageUrl?: string;
  videoUrl?: string;
  imageBase64?: string;
  mimeType?: string;
  error?: string;
  code?: string;
}>;

export type NodeExecutionContext = Readonly<{
  executionId: string;
  workflowId: string;
  graph: WorkflowGraphSnapshot;
  nodes: FlowRfNode[];
  getResultsMap: () => NodeResultMap;
  childTaskBudgetMs: number;
}>;

export type HandlerSuccess = Readonly<{
  ok: true;
  output: StoredNodeResult;
  nodeResult: Readonly<{ success: true; nodeId: string; data: Record<string, unknown> }>;
}>;

export type HandlerFailure = Readonly<{
  ok: false;
  error: string;
  code: string;
  nodeResult: Readonly<{ success: false; nodeId: string; error: string; code?: string }>;
}>;

export type HandlerOutcome = HandlerSuccess | HandlerFailure;
