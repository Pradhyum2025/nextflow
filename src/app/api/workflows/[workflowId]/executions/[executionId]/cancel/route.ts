// ---------------------------------------------------------------------
// <copyright file="route.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { getApiUserContext } from "@/server/auth/api-user";
import { apiError, apiSuccess } from "@/server/http/api-response";
import { cancelExecutionForUser } from "@/server/repositories/workflow-repository";

type RouteParams = Readonly<{ params: Promise<{ workflowId: string; executionId: string }> }>;

export async function POST(_req: Request, { params }: RouteParams) {
  const ctx = await getApiUserContext();
  if (!ctx) {
    return apiError("Unauthorized", 401);
  }
  const { workflowId, executionId } = await params;
  const result = await cancelExecutionForUser(executionId, workflowId, ctx.user.id);
  if (!result.ok) {
    if (result.reason === "not_found") {
      return apiError("Not found", 404);
    }
    return apiError("Run is not active (already finished or cancelled).", 409);
  }
  return apiSuccess({ cancelled: true });
}
