// ---------------------------------------------------------------------
// <copyright file="route.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { getApiUserContext } from "@/server/auth/api-user";
import { apiError, apiSuccess } from "@/server/http/api-response";
import { getWorkflowForUser } from "@/server/repositories/workflow-repository";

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
  const graph = wf.graphData ?? { nodes: [], edges: [] };
  return apiSuccess({
    export: {
      version: 1,
      workflowId: wf.id,
      name: wf.name,
      graph,
    },
  });
}
