// ---------------------------------------------------------------------
// <copyright file="route.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { z } from "zod";
import { workflowGraphSnapshotSchema } from "@/features/workflows/schemas/workflow-graph.schema";
import { getApiUserContext } from "@/server/auth/api-user";
import { apiError, apiSuccess } from "@/server/http/api-response";
import { createWorkflow, listWorkflowsForUser } from "@/server/repositories/workflow-repository";

const postBodySchema = z.object({
  name: z.string().min(1).max(200),
  graph: workflowGraphSnapshotSchema.optional(),
});

export async function GET() {
  const ctx = await getApiUserContext();
  if (!ctx) {
    return apiError("Unauthorized", 401);
  }
  const list = await listWorkflowsForUser(ctx.user.id);
  return apiSuccess({ workflows: list });
}

export async function POST(req: Request) {
  const ctx = await getApiUserContext();
  if (!ctx) {
    return apiError("Unauthorized", 401);
  }
  const json: unknown = await req.json().catch(() => null);
  const parsed = postBodySchema.safeParse(json);
  if (!parsed.success) {
    return apiError(`Invalid body: ${parsed.error.issues[0]?.message ?? "Validation failed"}`, 400);
  }
  const wf = await createWorkflow(ctx.user.id, parsed.data.name, parsed.data.graph ?? null);
  return apiSuccess({ workflow: wf }, 201);
}
