// ---------------------------------------------------------------------
// <copyright file="route.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { getApiUserContext } from "@/server/auth/api-user";
import { apiError, apiSuccess } from "@/server/http/api-response";
import { listExecutionsForWorkflow } from "@/server/repositories/workflow-repository";

type RouteParams = Readonly<{ params: Promise<{ workflowId: string }> }>;

export async function GET(_req: Request, { params }: RouteParams) {
  const ctx = await getApiUserContext();
  if (!ctx) {
    return apiError("Unauthorized", 401);
  }
  const { workflowId } = await params;
  const rows = await listExecutionsForWorkflow(workflowId, ctx.user.id, 40);
  return apiSuccess({ executions: rows });
}
