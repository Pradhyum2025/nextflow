// ---------------------------------------------------------------------
// <copyright file="workflow-node-types.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import type { NodeType } from "@/types";

export type WorkflowNodeCatalogItem = Readonly<{
  type: NodeType;
  title: string;
  description: string;
  group: "input" | "ai" | "media";
}>;

export const WORKFLOW_NODE_CATALOG: ReadonlyArray<WorkflowNodeCatalogItem> = [
  {
    type: "text",
    title: "Text Node",
    description: "Provide plain text or prompt context.",
    group: "input",
  },
  {
    type: "uploadImage",
    title: "Upload Image",
    description: "Attach source images for image operations.",
    group: "input",
  },
  {
    type: "uploadVideo",
    title: "Upload Video",
    description: "Attach source video for extraction workflows.",
    group: "input",
  },
  {
    type: "llm",
    title: "LLM Node",
    description: "Run Gemini-powered reasoning and generation.",
    group: "ai",
  },
  {
    type: "cropImage",
    title: "Crop Image",
    description: "Crop, resize, and adjust image regions.",
    group: "media",
  },
  {
    type: "extractFrame",
    title: "Extract Frame",
    description: "Capture individual frames from uploaded video.",
    group: "media",
  },
] as const;
