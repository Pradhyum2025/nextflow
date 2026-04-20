// ---------------------------------------------------------------------
// <copyright file="sample-workflow.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { createDefaultNodeData, newFlowNodeId } from "@/features/workflows/lib/default-node-data";
import type { WorkflowGraphSnapshot } from "@/features/workflows/types/flow-node-data";

/** Demo graph: Branch A (image→crop→LLM), Branch B (video→extract), merged into final LLM. */
export function buildSampleWorkflowGraph(): WorkflowGraphSnapshot {
  const textStyle = newFlowNodeId();
  const uploadImage = newFlowNodeId();
  const crop = newFlowNodeId();
  const llmA = newFlowNodeId();
  const uploadVideo = newFlowNodeId();
  const extract = newFlowNodeId();
  const llmMerge = newFlowNodeId();

  const nodes: WorkflowGraphSnapshot["nodes"] = [
    {
      id: textStyle,
      type: "text",
      position: { x: 40, y: 40 },
      data: {
        nodeKind: "text",
        label: "Style hint",
        text: "Product: Wireless Bluetooth Headphones Features: Active noise cancellation, 30-hour battery life, foldable design, deep bass, fast charging  Target: Music lovers and professionals Tone: Premium and modern",
      },
    },
    {
      id: uploadImage,
      type: "uploadImage",
      position: { x: 40, y: 200 },
      data: {
        nodeKind: "uploadImage",
        label: "Upload Image",
        imageUrl: "https://upload.wikimedia.org/wikipedia/commons/3/3a/Cat03.jpg",
      },
    },
    {
      id: crop,
      type: "cropImage",
      position: { x: 280, y: 200 },
      data: createDefaultNodeData("cropImage", "Crop"),
    },
    {
      id: llmA,
      type: "llm",
      position: { x: 520, y: 120 },
      data: createDefaultNodeData("llm", "LLM (branch A)"),
    },
    {
      id: uploadVideo,
      type: "uploadVideo",
      position: { x: 40, y: 420 },
      data: {
        nodeKind: "uploadVideo",
        label: "Upload Video",
        videoUrl: "https://www.w3schools.com/html/mov_bbb.mp4",
      },
    },
    {
      id: extract,
      type: "extractFrame",
      position: { x: 280, y: 420 },
      data: {
        nodeKind: "extractFrame",
        label: "Extract Frame",
        timeSec: 1,
      },
    },
    {
      id: llmMerge,
      type: "llm",
      position: { x: 760, y: 260 },
      data: {
        nodeKind: "llm",
        label: "LLM (merge)",
        systemPrompt:
          "You are a social media manager. Create a short engaging tweet using the product description and images.",
      },
    },
  ];

  const edges: WorkflowGraphSnapshot["edges"] = [
    {
      id: `e_${textStyle}_${llmA}`,
      source: textStyle,
      target: llmA,
      sourceHandle: "out-text",
      targetHandle: "in-text",
    },
    {
      id: `e_${uploadImage}_${crop}`,
      source: uploadImage,
      target: crop,
      sourceHandle: "out-image",
      targetHandle: "in-image",
    },
    {
      id: `e_${crop}_${llmA}`,
      source: crop,
      target: llmA,
      sourceHandle: "out-image",
      targetHandle: "in-image",
    },
    {
      id: `e_${llmA}_${llmMerge}`,
      source: llmA,
      target: llmMerge,
      sourceHandle: "out-text",
      targetHandle: "in-text",
    },
    {
      id: `e_${uploadVideo}_${extract}`,
      source: uploadVideo,
      target: extract,
      sourceHandle: "out-video",
      targetHandle: "in-video",
    },
    {
      id: `e_${extract}_${llmMerge}`,
      source: extract,
      target: llmMerge,
      sourceHandle: "out-image",
      targetHandle: "in-image",
    },
  ];

  return { nodes, edges };
}
