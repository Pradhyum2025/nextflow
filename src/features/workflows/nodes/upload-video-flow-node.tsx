// ---------------------------------------------------------------------
// <copyright file="upload-video-flow-node.tsx" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

"use client";

import { Handle, Position, type NodeProps } from "reactflow";
import { FlowNodeCard } from "@/features/workflows/nodes/flow-node-card";
import type { UploadVideoNodeData } from "@/features/workflows/types/flow-node-data";
import { useWorkflowStore } from "@/features/workflows/store/workflow-store";

export function UploadVideoFlowNode({ id, data, selected }: NodeProps<UploadVideoNodeData>) {
  const state = useWorkflowStore((s) => s.nodeExecutionState[id] ?? "idle");
  const output = useWorkflowStore((s) => s.nodeOutputs[id]);
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData);

  return (
    <FlowNodeCard
      title="Upload Video"
      subtitle="MP4 URL or Transloadit output"
      state={state}
      output={output}
      selected={selected}
    >
      <input
        type="url"
        className="w-full rounded-xl border border-white/10 bg-[#0c1322] px-2 py-1 text-[11px] outline-none focus:border-blue-400/60"
        value={data.videoUrl}
        onChange={(e) => updateNodeData(id, { ...data, videoUrl: e.target.value })}
        placeholder="https://..."
      />
      <Handle
        id="out-video"
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border !border-slate-600 !bg-amber-400"
      />
    </FlowNodeCard>
  );
}
