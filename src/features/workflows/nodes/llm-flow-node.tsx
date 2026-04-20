// ---------------------------------------------------------------------
// <copyright file="llm-flow-node.tsx" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

"use client";

import { Handle, Position, useEdges, type NodeProps } from "reactflow";
import { FlowNodeCard } from "@/features/workflows/nodes/flow-node-card";
import type { LlmNodeData } from "@/features/workflows/types/flow-node-data";
import { useWorkflowStore } from "@/features/workflows/store/workflow-store";

export function LlmFlowNode({ id, data, selected }: NodeProps<LlmNodeData>) {
  const edges = useEdges();
  const state = useWorkflowStore((s) => s.nodeExecutionState[id] ?? "idle");
  const output = useWorkflowStore((s) => s.nodeOutputs[id]);
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData);

  const textIn = edges.some((e) => e.target === id && e.targetHandle === "in-text");
  const imageIn = edges.some((e) => e.target === id && e.targetHandle === "in-image");
  const videoIn = edges.some((e) => e.target === id && e.targetHandle === "in-video");

  return (
    <FlowNodeCard
      title="LLM (Gemini)"
      subtitle="Via Trigger.dev task"
      state={state}
      output={output}
      selected={selected}
    >
      <textarea
        className="min-h-[56px] w-full resize-y rounded-xl border border-white/10 bg-[#0c1322] px-2 py-1 text-[11px] outline-none focus:border-blue-400/60 disabled:opacity-50"
        value={data.systemPrompt}
        onChange={(e) => updateNodeData(id, { ...data, systemPrompt: e.target.value })}
        disabled={textIn || imageIn || videoIn}
      />
      <Handle
        id="in-text"
        type="target"
        position={Position.Left}
        style={{ top: "22%" }}
        isConnectable={!textIn}
        className="!h-2.5 !w-2.5 !border !border-slate-600 !bg-cyan-300"
      />
      <Handle
        id="in-image"
        type="target"
        position={Position.Left}
        style={{ top: "50%" }}
        isConnectable={!imageIn}
        className="!h-2.5 !w-2.5 !border !border-slate-600 !bg-emerald-300"
      />
      <Handle
        id="in-video"
        type="target"
        position={Position.Left}
        style={{ top: "78%" }}
        isConnectable={!videoIn}
        className="!h-2.5 !w-2.5 !border !border-slate-600 !bg-amber-300"
      />
      <Handle
        id="out-text"
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border !border-slate-600 !bg-cyan-400"
      />
    </FlowNodeCard>
  );
}
