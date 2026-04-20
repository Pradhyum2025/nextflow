// ---------------------------------------------------------------------
// <copyright file="route.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { getApiUserContext } from "@/server/auth/api-user";
import { apiError, apiSuccess } from "@/server/http/api-response";
import { deleteExecutionForUser } from "@/server/repositories/workflow-repository";

type RouteParams = Readonly<{ params: Promise<{ workflowId: string; executionId: string }> }>;

export async function DELETE(_req: Request, { params }: RouteParams) {
  const ctx = await getApiUserContext();
  if (!ctx) {
    return apiError("Unauthorized", 401);
  }
  const { workflowId, executionId } = await params;
  const deleted = await deleteExecutionForUser(executionId, workflowId, ctx.user.id);
  if (!deleted) {
    return apiError("Not found", 404);
  }
  return apiSuccess({ deleted: true });
}
