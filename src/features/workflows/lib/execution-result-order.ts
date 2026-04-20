// ---------------------------------------------------------------------
// <copyright file="execution-result-order.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { topologicalLevels, type DagEdge } from "@/features/workflows/engine/dag";
import type { FlowRfNode } from "@/features/workflows/types/flow-node-data";

function parseExecutionGraph(g: unknown): { nodes: FlowRfNode[]; edges: DagEdge[] } | null {
  if (!g || typeof g !== "object") return null;
  const graph = g as { nodes?: unknown; edges?: unknown };
  if (!Array.isArray(graph.nodes)) return null;
  const nodes = graph.nodes as FlowRfNode[];
  const rawEdges = Array.isArray(graph.edges) ? graph.edges : [];
  const edges: DagEdge[] = rawEdges.map((e) => {
    const edge = e as { source?: string; target?: string };
    return { source: String(edge.source ?? ""), target: String(edge.target ?? "") };
  });
  return { nodes, edges };
}

/**
 * Node ids that appear in `results`, ordered by workflow execution (topological order).
 * Falls back to insertion order of result keys if the graph cannot be sorted.
 */
export function orderedNodeIdsWithResults(executionGraph: unknown, results: unknown): string[] {
  const resultsObj =
    results && typeof results === "object" && results !== null
      ? (results as Record<string, unknown>)
      : {};
  const idsFromResults = Object.keys(resultsObj);

  const parsed = parseExecutionGraph(executionGraph);
  if (!parsed || parsed.nodes.length === 0) {
    return idsFromResults;
  }

  try {
    const levels = topologicalLevels(parsed.nodes, parsed.edges);
    const flat = levels.flat();
    return flat.filter((id) => Object.prototype.hasOwnProperty.call(resultsObj, id));
  } catch {
    return idsFromResults;
  }
}

export function findNodeMeta(
  executionGraph: unknown,
  nodeId: string,
): { label: string; type: string } | null {
  const parsed = parseExecutionGraph(executionGraph);
  if (!parsed) return null;
  const n = parsed.nodes.find((x) => x.id === nodeId);
  if (!n) return null;
  const data = n.data && typeof n.data === "object" && n.data !== null ? n.data : null;
  const label =
    data && "label" in data && typeof (data as { label?: string }).label === "string"
      ? (data as { label: string }).label
      : n.type;
  return { label, type: n.type };
}

export type IncomingInputHint = Readonly<{
  sourceLabel: string;
  sourceType: string;
  targetHandle: string | null;
  snippet: string;
}>;

function nodeDataSnippet(node: FlowRfNode): string {
  const d = node.data;
  if (!d || typeof d !== "object") return "";
  const o = d as Record<string, unknown>;
  const kind = typeof o["nodeKind"] === "string" ? o["nodeKind"] : "";
  if (kind === "text" && typeof o["text"] === "string") {
    const t = o["text"].trim();
    return t.length > 600 ? `${t.slice(0, 600)}…` : t;
  }
  if (kind === "llm" && typeof o["systemPrompt"] === "string") {
    const s = o["systemPrompt"].trim();
    return s.length > 400 ? `System: ${s.slice(0, 400)}…` : `System: ${s}`;
  }
  if (kind === "uploadImage" && typeof o["imageUrl"] === "string" && o["imageUrl"]) {
    return `Image URL: ${String(o["imageUrl"]).slice(0, 120)}${String(o["imageUrl"]).length > 120 ? "…" : ""}`;
  }
  if (kind === "uploadVideo" && typeof o["videoUrl"] === "string" && o["videoUrl"]) {
    return `Video URL: ${String(o["videoUrl"]).slice(0, 120)}${String(o["videoUrl"]).length > 120 ? "…" : ""}`;
  }
  return "";
}

/** Editor inputs from upstream nodes wired into `targetNodeId` (from snapshot graph). */
export function getIncomingInputHints(
  executionGraph: unknown,
  targetNodeId: string,
): IncomingInputHint[] {
  if (!executionGraph || typeof executionGraph !== "object") return [];
  const graph = executionGraph as { nodes?: unknown; edges?: unknown };
  if (!Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) return [];
  const nodes = graph.nodes as FlowRfNode[];
  const hints: IncomingInputHint[] = [];
  for (const e of graph.edges) {
    const edge = e as { target?: string; source?: string; targetHandle?: string | null };
    if (edge.target !== targetNodeId) continue;
    const src = nodes.find((n) => n.id === edge.source);
    if (!src) continue;
    const meta = findNodeMeta(executionGraph, src.id);
    const snippet = nodeDataSnippet(src);
    if (!snippet) continue;
    hints.push({
      sourceLabel: meta?.label ?? src.id,
      sourceType: meta?.type ?? src.type,
      targetHandle: edge.targetHandle ?? null,
      snippet,
    });
  }
  return hints;
}
