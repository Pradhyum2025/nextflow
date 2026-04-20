// ---------------------------------------------------------------------
// <copyright file="route.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { z } from "zod";
import { workflowGraphSnapshotSchema } from "@/features/workflows/schemas/workflow-graph.schema";
import { getApiUserContext } from "@/server/auth/api-user";
import { apiError, apiSuccess } from "@/server/http/api-response";
import { getWorkflowForUser, updateWorkflowGraph } from "@/server/repositories/workflow-repository";

const patchBodySchema = z.object({
  graph: workflowGraphSnapshotSchema,
});

type RouteParams = Readonly<{ params: Promise<{ workflowId: string }> }>;

export async function GET(_req: Request, { params }: RouteParams) {
  const ctx = await getApiUserContext();
  if (!ctx) {
    return apiError("Unauthorized", 401);
  }
  const { workflowId } = await params;
  const wf = await getWorkflowForUser(workflowId, ctx.user.id);
  if (!wf) {
    return apiError("Not found", 404);
  }
  return apiSuccess({ workflow: wf });
}

export async function PATCH(req: Request, { params }: RouteParams) {
  const ctx = await getApiUserContext();
  if (!ctx) {
    return apiError("Unauthorized", 401);
  }
  const { workflowId } = await params;
  const json: unknown = await req.json().catch(() => null);
  const parsed = patchBodySchema.safeParse(json);
  if (!parsed.success) {
    return apiError(`Invalid body: ${parsed.error.issues[0]?.message ?? "Validation failed"}`, 400);
  }
  const updated = await updateWorkflowGraph(workflowId, ctx.user.id, parsed.data.graph);
  if (!updated) {
    return apiError("Not found", 404);
  }
  return apiSuccess({ workflow: updated });
}
