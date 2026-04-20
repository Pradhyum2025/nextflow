// ---------------------------------------------------------------------
// <copyright file="text-flow-node.tsx" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

"use client";

import { Handle, Position, type NodeProps } from "reactflow";
import { FlowNodeCard } from "@/features/workflows/nodes/flow-node-card";
import type { TextNodeData } from "@/features/workflows/types/flow-node-data";
import { useWorkflowStore } from "@/features/workflows/store/workflow-store";

export function TextFlowNode({ id, data, selected }: NodeProps<TextNodeData>) {
  const state = useWorkflowStore((s) => s.nodeExecutionState[id] ?? "idle");
  const output = useWorkflowStore((s) => s.nodeOutputs[id]);
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData);

  return (
    <FlowNodeCard title="Text" state={state} output={output} selected={selected}>
      <textarea
        className="min-h-[72px] w-full resize-y rounded-xl border border-white/10 bg-[#0c1322] px-2 py-1 text-[11px] text-slate-100 outline-none focus:border-blue-400/60"
        value={data.text}
        onChange={(e) => {
          updateNodeData(id, { ...data, text: e.target.value });
        }}
        placeholder="Prompt or context text..."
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
