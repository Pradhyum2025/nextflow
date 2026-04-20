// ---------------------------------------------------------------------
// <copyright file="flow-node-data.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import type { NodeType } from "@/types";

/** Wire-level port kinds used by handles `in-*` / `out-*`. */
export type FlowPortKind = "text" | "image" | "video";

export type TextNodeData = Readonly<{
  nodeKind: "text";
  label: string;
  text: string;
}>;

export type UploadImageNodeData = Readonly<{
  nodeKind: "uploadImage";
  label: string;
  imageUrl: string;
  transloaditAssemblyId?: string;
}>;

export type UploadVideoNodeData = Readonly<{
  nodeKind: "uploadVideo";
  label: string;
  videoUrl: string;
  transloaditAssemblyId?: string;
}>;

export type LlmNodeData = Readonly<{
  nodeKind: "llm";
  label: string;
  systemPrompt: string;
  modelHint?: string;
}>;

export type CropImageNodeData = Readonly<{
  nodeKind: "cropImage";
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}>;

export type ExtractFrameNodeData = Readonly<{
  nodeKind: "extractFrame";
  label: string;
  timeSec: number;
}>;

export type FlowNodeData =
  | TextNodeData
  | UploadImageNodeData
  | UploadVideoNodeData
  | LlmNodeData
  | CropImageNodeData
  | ExtractFrameNodeData;

export type FlowRfNode = Readonly<{
  id: string;
  type: NodeType;
  position: { x: number; y: number };
  data: FlowNodeData;
}>;

export type FlowRfEdge = Readonly<{
  id: string;
  source: string;
  target: string;
  sourceHandle: string | null;
  targetHandle: string | null;
}>;

export type WorkflowGraphSnapshot = Readonly<{
  nodes: FlowRfNode[];
  edges: FlowRfEdge[];
}>;

export type NodeExecutionOutput = Readonly<{
  text?: string;
  imageUrl?: string;
  videoUrl?: string;
  llmText?: string;
  error?: string;
}>;
