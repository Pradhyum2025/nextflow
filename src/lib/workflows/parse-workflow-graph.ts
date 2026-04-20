// ---------------------------------------------------------------------
// <copyright file="parse-workflow-graph.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { workflowGraphSnapshotSchema } from "@/features/workflows/schemas/workflow-graph.schema";
import type { WorkflowGraphSnapshot } from "@/features/workflows/types/flow-node-data";

export function parseWorkflowGraph(raw: unknown): WorkflowGraphSnapshot | null {
  const parsed = workflowGraphSnapshotSchema.safeParse(raw);
  return parsed.success ? (parsed.data as WorkflowGraphSnapshot) : null;
}
