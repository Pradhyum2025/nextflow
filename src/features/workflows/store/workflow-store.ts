// ---------------------------------------------------------------------
// <copyright file="workflow-store.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { create } from "zustand";
import type { ExecutionHistory } from "@prisma/client";
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
} from "reactflow";
import { createDefaultNodeData, newFlowNodeId } from "@/features/workflows/lib/default-node-data";
import type {
  FlowNodeData,
  WorkflowGraphSnapshot,
} from "@/features/workflows/types/flow-node-data";
import { WORKFLOW_NODE_CATALOG } from "@/features/workflows/constants/workflow-node-types";
import { isValidConnection } from "@/features/workflows/validation/connection";
import type { NodeType } from "@/types";

export type WorkflowStoreState = Readonly<{
  workflowId: string | null;
  workflowName: string;
  nodes: Node<FlowNodeData>[];
  edges: Edge[];
  runningNodeIds: string[];
  nodeExecutionState: Record<string, "idle" | "running" | "success" | "error">;
  nodeOutputs: Record<string, Record<string, unknown>>;
  isExecuting: boolean;
  executionError: string | null;
  historyRuns: ExecutionHistory[];
}>;

type WorkflowStoreActions = Readonly<{
  setWorkflowMeta: (workflowId: string | null, workflowName: string) => void;
  setGraph: (nodes: Node<FlowNodeData>[], edges: Edge[]) => void;
  loadSnapshot: (snapshot: WorkflowGraphSnapshot) => void;
  exportSnapshot: () => WorkflowGraphSnapshot;
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;
  addNode: (type: NodeType, position: { x: number; y: number }) => void;
  updateNodeData: (id: string, data: FlowNodeData) => void;
  setRunningNodes: (ids: string[]) => void;
  setExecutionUi: (isExecuting: boolean, executionError: string | null) => void;
  setNodeState: (nodeId: string, state: "idle" | "running" | "success" | "error") => void;
  setNodeOutput: (nodeId: string, output: Record<string, unknown>) => void;
  syncExecutionFromRuns: (rows: ExecutionHistory[]) => void;
  setHistoryRuns: (rows: ExecutionHistory[]) => void;
  resetExecutionUi: () => void;
}>;

export type WorkflowStore = WorkflowStoreState & WorkflowStoreActions;

export const useWorkflowStore = create<WorkflowStore>((set, get) => ({
  workflowId: null,
  workflowName: "My workflow",
  nodes: [],
  edges: [],
  runningNodeIds: [],
  nodeExecutionState: {},
  nodeOutputs: {},
  isExecuting: false,
  executionError: null,
  historyRuns: [],

  setWorkflowMeta: (workflowId, workflowName) => set({ workflowId, workflowName }),

  setGraph: (nodes, edges) => set({ nodes, edges }),

  loadSnapshot: (snapshot) =>
    set({
      nodes: snapshot.nodes.map(
        (n): Node<FlowNodeData> => ({
          id: n.id,
          type: n.type,
          position: n.position,
          data: n.data,
        }),
      ),
      edges: snapshot.edges.map(
        (e): Edge => ({
          id: e.id,
          source: e.source,
          target: e.target,
          sourceHandle: e.sourceHandle ?? null,
          targetHandle: e.targetHandle ?? null,
        }),
      ),
      nodeExecutionState: Object.fromEntries(snapshot.nodes.map((n) => [n.id, "idle"])),
      nodeOutputs: {},
    }),

  exportSnapshot: () => {
    const { nodes, edges } = get();
    return {
      nodes: nodes.map((n) => ({
        id: n.id,
        type: n.type as NodeType,
        position: { x: n.position.x, y: n.position.y },
        data: n.data,
      })),
      edges: edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle ?? null,
        targetHandle: e.targetHandle ?? null,
      })),
    };
  },

  onNodesChange: (changes) => {
    set({ nodes: applyNodeChanges(changes, get().nodes) });
  },

  onEdgesChange: (changes) => {
    set({ edges: applyEdgeChanges(changes, get().edges) });
  },

  onConnect: (connection) => {
    const { nodes, edges } = get();
    const sourceNode = nodes.find((n) => n.id === connection.source);
    const targetNode = nodes.find((n) => n.id === connection.target);
    if (!sourceNode?.type || !targetNode?.type) return;
    if (
      !isValidConnection(
        connection,
        sourceNode.type as NodeType,
        targetNode.type as NodeType,
        edges,
      )
    ) {
      return;
    }
    set({
      edges: addEdge({ ...connection, animated: true }, edges),
    });
  },

  addNode: (type, position) => {
    const id = newFlowNodeId();
    const title = WORKFLOW_NODE_CATALOG.find((c) => c.type === type)?.title ?? type;
    const data = createDefaultNodeData(type, title);
    const node: Node<FlowNodeData> = {
      id,
      type,
      position,
      data: { ...data, label: title },
    };
    set({ nodes: [...get().nodes, node] });
  },

  updateNodeData: (id, data) => {
    set({
      nodes: get().nodes.map((n) => (n.id === id ? { ...n, data } : n)),
    });
  },

  setRunningNodes: (ids) =>
    set((state) => {
      const nextNodeState = { ...state.nodeExecutionState };
      for (const n of state.nodes) {
        nextNodeState[n.id] = ids.includes(n.id) ? "running" : "idle";
      }
      return { runningNodeIds: ids, nodeExecutionState: nextNodeState };
    }),

  setExecutionUi: (isExecuting, executionError) =>
    set((state) => {
      const nextNodeState = { ...state.nodeExecutionState };
      if (isExecuting) {
        for (const n of state.nodes) {
          nextNodeState[n.id] = idsHas(state.runningNodeIds, n.id) ? "running" : "idle";
        }
      } else if (executionError) {
        for (const id of state.runningNodeIds) {
          nextNodeState[id] = "error";
        }
      }
      return { isExecuting, executionError, nodeExecutionState: nextNodeState };
    }),

  setNodeState: (nodeId, state) =>
    set((s) => ({ nodeExecutionState: { ...s.nodeExecutionState, [nodeId]: state } })),

  setNodeOutput: (nodeId, output) =>
    set((s) => ({ nodeOutputs: { ...s.nodeOutputs, [nodeId]: output } })),

  setHistoryRuns: (rows) => set({ historyRuns: rows }),

  syncExecutionFromRuns: (rows) =>
    set((state) => {
      const latest = rows[0];
      if (!latest || !latest.results || typeof latest.results !== "object") {
        return {};
      }
      const resultMap = latest.results as Record<string, Record<string, unknown>>;
      const nextNodeOutputs = { ...state.nodeOutputs, ...resultMap };
      const nextNodeState = { ...state.nodeExecutionState };
      for (const n of state.nodes) {
        if (latest.status === "RUNNING" && state.runningNodeIds.includes(n.id)) {
          nextNodeState[n.id] = "running";
          continue;
        }
        const nodeResult = resultMap[n.id];
        if (nodeResult?.["success"] === false || typeof nodeResult?.["error"] === "string") {
          nextNodeState[n.id] = "error";
        } else if (nodeResult) {
          nextNodeState[n.id] = "success";
        } else if (latest.status === "RUNNING" && state.runningNodeIds.includes(n.id)) {
          nextNodeState[n.id] = "running";
        } else if (!(n.id in nextNodeState)) {
          nextNodeState[n.id] = "idle";
        }
      }
      return { nodeOutputs: nextNodeOutputs, nodeExecutionState: nextNodeState, historyRuns: rows };
    }),

  resetExecutionUi: () =>
    set((state) => ({
      isExecuting: false,
      executionError: null,
      runningNodeIds: [],
      nodeExecutionState: Object.fromEntries(state.nodes.map((n) => [n.id, "idle"])),
    })),
}));

function idsHas(ids: string[], id: string): boolean {
  return ids.includes(id);
}
