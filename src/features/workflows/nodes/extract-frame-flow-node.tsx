// ---------------------------------------------------------------------
// <copyright file="extract-frame-flow-node.tsx" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

"use client";

import { Handle, Position, useEdges, type NodeProps } from "reactflow";
import { FlowNodeCard } from "@/features/workflows/nodes/flow-node-card";
import type { ExtractFrameNodeData } from "@/features/workflows/types/flow-node-data";
import { useWorkflowStore } from "@/features/workflows/store/workflow-store";

export function ExtractFrameFlowNode({ id, data, selected }: NodeProps<ExtractFrameNodeData>) {
  const edges = useEdges();
  const state = useWorkflowStore((s) => s.nodeExecutionState[id] ?? "idle");
  const output = useWorkflowStore((s) => s.nodeOutputs[id]);
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData);
  const videoIn = edges.some((e) => e.target === id && e.targetHandle === "in-video");

  return (
    <FlowNodeCard
      title="Extract Frame"
      subtitle="Trigger.dev + FFmpeg"
      state={state}
      output={output}
      selected={selected}
    >
      <Handle
        id="in-video"
        type="target"
        position={Position.Left}
        isConnectable={!videoIn}
        className="!h-2.5 !w-2.5 !border !border-slate-600 !bg-amber-300"
      />
      <label className="flex flex-col gap-0.5 text-[10px] text-slate-400">
        Time (seconds)
        <input
          type="number"
          min={0}
          step={0.1}
          className="rounded-xl border border-white/10 bg-[#0c1322] px-2 py-1 text-[11px]"
          value={data.timeSec}
          onChange={(e) =>
            updateNodeData(id, { ...data, timeSec: Number.parseFloat(e.target.value) || 0 })
          }
          disabled={videoIn}
        />
      </label>
      <Handle
        id="out-image"
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border !border-slate-600 !bg-emerald-400"
      />
    </FlowNodeCard>
  );
}
