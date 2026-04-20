// ---------------------------------------------------------------------
// <copyright file="workflow-graph.schema.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { z } from "zod";

const nodeTypeSchema = z.enum([
  "text",
  "uploadImage",
  "uploadVideo",
  "llm",
  "cropImage",
  "extractFrame",
]);

export const workflowGraphSnapshotSchema = z.object({
  nodes: z.array(
    z.object({
      id: z.string().min(1),
      type: nodeTypeSchema,
      position: z.object({
        x: z.number(),
        y: z.number(),
      }),
      data: z.object({ nodeKind: z.string() }).passthrough(),
    }),
  ),
  edges: z.array(
    z.object({
      id: z.string().min(1),
      source: z.string().min(1),
      target: z.string().min(1),
      sourceHandle: z.string().nullable(),
      targetHandle: z.string().nullable(),
    }),
  ),
});

export type WorkflowGraphPayload = z.infer<typeof workflowGraphSnapshotSchema>;
