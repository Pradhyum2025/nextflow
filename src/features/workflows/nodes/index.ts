// ---------------------------------------------------------------------
// <copyright file="index.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import type { NodeTypes } from "reactflow";
import { TextFlowNode } from "@/features/workflows/nodes/text-flow-node";
import { UploadImageFlowNode } from "@/features/workflows/nodes/upload-image-flow-node";
import { UploadVideoFlowNode } from "@/features/workflows/nodes/upload-video-flow-node";
import { LlmFlowNode } from "@/features/workflows/nodes/llm-flow-node";
import { CropImageFlowNode } from "@/features/workflows/nodes/crop-image-flow-node";
import { ExtractFrameFlowNode } from "@/features/workflows/nodes/extract-frame-flow-node";
export const workflowNodeTypes: NodeTypes = {
  text: TextFlowNode,
  uploadImage: UploadImageFlowNode,
  uploadVideo: UploadVideoFlowNode,
  llm: LlmFlowNode,
  cropImage: CropImageFlowNode,
  extractFrame: ExtractFrameFlowNode,
};
