// ---------------------------------------------------------------------
// <copyright file="upload-image-flow-node.tsx" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

"use client";

import { Handle, Position, type NodeProps } from "reactflow";
import { FlowNodeCard } from "@/features/workflows/nodes/flow-node-card";
import type { UploadImageNodeData } from "@/features/workflows/types/flow-node-data";
import { useWorkflowStore } from "@/features/workflows/store/workflow-store";

export function UploadImageFlowNode({ id, data, selected }: NodeProps<UploadImageNodeData>) {
  const state = useWorkflowStore((s) => s.nodeExecutionState[id] ?? "idle");
  const output = useWorkflowStore((s) => s.nodeOutputs[id]);
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData);

  return (
    <FlowNodeCard
      title="Upload Image"
      subtitle="Set URL or Transloadit result"
      state={state}
      output={output}
      selected={selected}
    >
      <input
        type="url"
        className="w-full rounded-xl border border-white/10 bg-[#0c1322] px-2 py-1 text-[11px] outline-none focus:border-blue-400/60"
        value={data.imageUrl}
        onChange={(e) => updateNodeData(id, { ...data, imageUrl: e.target.value })}
        placeholder="https://..."
      />
      <input
        className="w-full rounded-xl border border-white/10 bg-[#0c1322] px-2 py-1 text-[11px] outline-none focus:border-blue-400/60"
        value={data.transloaditAssemblyId ?? ""}
        onChange={(e) => {
          const v = e.target.value.trim();
          updateNodeData(
            id,
            v
              ? { ...data, transloaditAssemblyId: v }
              : { nodeKind: "uploadImage", label: data.label, imageUrl: data.imageUrl },
          );
        }}
        placeholder="Transloadit assembly id (optional)"
      />
      <Handle
        id="out-image"
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border !border-slate-600 !bg-emerald-400"
      />
    </FlowNodeCard>
  );
}
