// ---------------------------------------------------------------------
// <copyright file="dag.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import type { FlowRfNode } from "@/features/workflows/types/flow-node-data";

/** Minimal edge shape so this engine stays free of `reactflow` imports (Trigger.dev bundle). */
export type DagEdge = Readonly<{
  source: string;
  target: string;
}>;

export class CycleError extends Error {
  constructor() {
    super("Workflow graph contains a cycle");
    this.name = "CycleError";
  }
}

function buildAdjacency(nodes: FlowRfNode[], edges: DagEdge[]): Map<string, string[]> {
  const ids = new Set(nodes.map((n) => n.id));
  const map = new Map<string, string[]>();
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

export function detectCycle(nodes: FlowRfNode[], edges: DagEdge[]): boolean {
  const adj = buildAdjacency(nodes, edges);
  const visiting = new Set<string>();
  const visited = new Set<string>();

  const dfs = (id: string): boolean => {
    if (visited.has(id)) return false;
    if (visiting.has(id)) return true;
    visiting.add(id);
    for (const next of adj.get(id) ?? []) {
      if (dfs(next)) return true;
    }
    visiting.delete(id);
    visited.add(id);
    return false;
  };

  for (const n of nodes) {
    if (dfs(n.id)) return true;
  }
  return false;
}

/** Kahn topological levels: each inner array can run in parallel. */
export function topologicalLevels(nodes: FlowRfNode[], edges: DagEdge[]): string[][] {
  if (detectCycle(nodes, edges)) {
    throw new CycleError();
  }

  const ids = new Set(nodes.map((n) => n.id));
  const inDegree = new Map<string, number>();
  const children = new Map<string, string[]>();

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

  const levels: string[][] = [];
  let frontier = [...ids].filter((id) => (inDegree.get(id) ?? 0) === 0);

  while (frontier.length > 0) {
    levels.push([...frontier]);
    const nextFrontier: string[] = [];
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
