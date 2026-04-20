// ---------------------------------------------------------------------
// <copyright file="graph-resolve.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import type { FlowRfNode, WorkflowGraphSnapshot } from "@/features/workflows/types/flow-node-data";

export type NodeResultMap = ReadonlyMap<
  string,
  Readonly<{
    text?: string;
    imageUrl?: string;
    videoUrl?: string;
    imageBase64?: string;
    mimeType?: string;
    /** Present when the node failed but the workflow continued recording other outputs */
    error?: string;
    /** Machine-readable error category (e.g. VALIDATION, UPSTREAM, GEMINI_QUOTA) */
    code?: string;
  }>
>;

/**
 * Resolves upstream output for a handle. Prefers exact `targetHandle` match;
 * falls back to a single edge with missing/null handles (legacy or export quirks).
 */
export function getSourceResult(
  edges: WorkflowGraphSnapshot["edges"],
  targetId: string,
  targetHandle: string,
  results: NodeResultMap,
): Readonly<{ text?: string; imageUrl?: string; videoUrl?: string; imageBase64?: string; mimeType?: string }> | undefined {
  const exact = edges.find((e) => e.target === targetId && e.targetHandle === targetHandle);
  if (exact) {
    return results.get(exact.source);
  }

  const loose = edges.filter(
    (e) =>
      e.target === targetId &&
      (e.targetHandle === null || e.targetHandle === undefined || e.targetHandle === ""),
  );
  if (loose.length === 1) {
    const only = loose[0];
    return only ? results.get(only.source) : undefined;
  }

  return undefined;
}

/**
 * When graph edges omit handles, infer text for an LLM from any text-producing source node.
 */
export function getFallbackTextFromSourceNodes(
  nodes: FlowRfNode[],
  edges: WorkflowGraphSnapshot["edges"],
  llmNodeId: string,
): string | undefined {
  const incoming = edges.filter((e) => e.target === llmNodeId);
  for (const e of incoming) {
    const src = nodes.find((n) => n.id === e.source);
    if (src?.type === "text" && src.data && typeof src.data === "object" && "text" in src.data) {
      const t = (src.data as { text?: string }).text;
      if (typeof t === "string" && t.trim().length > 0) return t;
    }
  }
  return undefined;
}
