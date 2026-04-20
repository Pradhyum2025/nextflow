// ---------------------------------------------------------------------
// <copyright file="route.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { WorkflowExecutionStatus } from "@prisma/client";
import { tasks } from "@trigger.dev/sdk";
import { z } from "zod";
import { workflowGraphSnapshotSchema } from "@/features/workflows/schemas/workflow-graph.schema";
import { getApiUserContext } from "@/server/auth/api-user";
import { apiError, apiSuccess } from "@/server/http/api-response";
import {
  createExecutionRecord,
  finishExecutionRecord,
  getWorkflowForUser,
  updateWorkflowGraph,
} from "@/server/repositories/workflow-repository";

const bodySchema = z.object({
  graph: workflowGraphSnapshotSchema,
});

type RouteParams = Readonly<{ params: Promise<{ workflowId: string }> }>;

export async function POST(req: Request, { params }: RouteParams) {
  const ctx = await getApiUserContext();
  if (!ctx) {
    return apiError("Unauthorized", 401);
  }

  const secret = process.env["TRIGGER_SECRET_KEY"];
  if (!secret) {
    return apiError("TRIGGER_SECRET_KEY is not configured on the server.", 503);
  }

  const { workflowId } = await params;
  const wf = await getWorkflowForUser(workflowId, ctx.user.id);
  if (!wf) {
    return apiError("Not found", 404);
  }

  const json: unknown = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return apiError(`Invalid body: ${parsed.error.issues[0]?.message ?? "Validation failed"}`, 400);
  }

  await updateWorkflowGraph(workflowId, ctx.user.id, parsed.data.graph);

  const execution = await createExecutionRecord(
    workflowId,
    WorkflowExecutionStatus.RUNNING,
    parsed.data.graph,
    ctx.clerkUserId,
  );

  try {
    const handle = await tasks.trigger("orchestrate-workflow", {
      executionId: execution.id,
      workflowId,
      clerkUserId: ctx.clerkUserId,
      graph: parsed.data.graph,
    });
    return apiSuccess({
      executionId: execution.id,
      triggerRunId: handle.id,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Trigger failed";
    await finishExecutionRecord(execution.id, WorkflowExecutionStatus.FAILED, null, message);
    return apiError(`${message} (executionId: ${execution.id})`, 502);
  }
}
