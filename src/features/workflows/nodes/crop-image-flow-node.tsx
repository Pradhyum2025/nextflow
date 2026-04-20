// ---------------------------------------------------------------------
// <copyright file="crop-image-flow-node.tsx" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

"use client";

import { Handle, Position, useEdges, type NodeProps } from "reactflow";
import { FlowNodeCard } from "@/features/workflows/nodes/flow-node-card";
import type { CropImageNodeData } from "@/features/workflows/types/flow-node-data";
import { useWorkflowStore } from "@/features/workflows/store/workflow-store";

export function CropImageFlowNode({ id, data, selected }: NodeProps<CropImageNodeData>) {
  const edges = useEdges();
  const state = useWorkflowStore((s) => s.nodeExecutionState[id] ?? "idle");
  const output = useWorkflowStore((s) => s.nodeOutputs[id]);
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData);
  const imageIn = edges.some((e) => e.target === id && e.targetHandle === "in-image");

  const patch = (partial: Partial<CropImageNodeData>) =>
    updateNodeData(id, { ...data, ...partial });

  return (
    <FlowNodeCard
      title="Crop Image"
      subtitle="FFmpeg / Sharp task"
      state={state}
      output={output}
      selected={selected}
    >
      <Handle
        id="in-image"
        type="target"
        position={Position.Left}
        isConnectable={!imageIn}
        className="!h-2.5 !w-2.5 !border !border-slate-600 !bg-emerald-300"
      />
      <div className="grid grid-cols-2 gap-1">
        {(["x", "y", "width", "height"] as const).map((key) => (
          <label key={key} className="flex flex-col gap-0.5 text-[10px] text-slate-400">
            {key}
            <input
              type="number"
              className="rounded-lg border border-white/10 bg-[#0c1322] px-1 py-0.5 text-[11px] text-slate-100"
              value={data[key]}
              onChange={(e) =>
                patch({ [key]: Number(e.target.value) } as Partial<CropImageNodeData>)
              }
              disabled={imageIn}
            />
          </label>
        ))}
      </div>
      <Handle
        id="out-image"
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border !border-slate-600 !bg-emerald-400"
      />
    </FlowNodeCard>
  );
}
