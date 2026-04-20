// ---------------------------------------------------------------------
// <copyright file="default-node-data.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import type { FlowNodeData } from "@/features/workflows/types/flow-node-data";
import type { NodeType } from "@/types";

export function createDefaultNodeData(type: NodeType, label: string): FlowNodeData {
  switch (type) {
    case "text":
      return { nodeKind: "text", label, text: "" };
    case "uploadImage":
      return { nodeKind: "uploadImage", label, imageUrl: "" };
    case "uploadVideo":
      return { nodeKind: "uploadVideo", label, videoUrl: "" };
    case "llm":
      return {
        nodeKind: "llm",
        label,
        systemPrompt: "You are a helpful assistant for NextFlow workflows.",
      };
    case "cropImage":
      return { nodeKind: "cropImage", label, x: 0, y: 0, width: 512, height: 512 };
    case "extractFrame":
      return { nodeKind: "extractFrame", label, timeSec: 0 };
    default: {
      const exhaustive: never = type;
      return exhaustive;
    }
  }
}

export function newFlowNodeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `nf_${crypto.randomUUID()}`;
  }
  return `nf_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}
