// ---------------------------------------------------------------------
// <copyright file="workflow-repository.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import { Prisma, WorkflowExecutionStatus } from "@prisma/client";
import { getPrismaClient } from "@/lib/db/client";

export async function getUserByClerkId(clerkUserId: string) {
  const prisma = getPrismaClient();
  return prisma.user.findUnique({ where: { clerkUserId } });
}

export async function getOrCreateDefaultWorkflow(userId: string) {
  const prisma = getPrismaClient();
  const existing = await prisma.workflow.findFirst({
    where: { userId, isArchived: false },
    orderBy: { updatedAt: "desc" },
  });
  if (existing) return existing;
  return prisma.workflow.create({
    data: {
      userId,
      name: "My workflow",
    },
  });
}

export async function updateWorkflowGraph(workflowId: string, userId: string, graphData: unknown) {
  const prisma = getPrismaClient();
  const count = await prisma.workflow.count({ where: { id: workflowId, userId } });
  if (!count) return null;
  return prisma.workflow.update({
    where: { id: workflowId },
    data: { graphData: graphData as Prisma.InputJsonValue },
  });
}

export async function getWorkflowForUser(workflowId: string, userId: string) {
  const prisma = getPrismaClient();
  return prisma.workflow.findFirst({
    where: { id: workflowId, userId, isArchived: false },
  });
}

export async function listWorkflowsForUser(userId: string) {
  const prisma = getPrismaClient();
  return prisma.workflow.findMany({
    where: { userId, isArchived: false },
    orderBy: { updatedAt: "desc" },
    select: { id: true, name: true, updatedAt: true },
  });
}

export async function createWorkflow(userId: string, name: string, graphData: unknown | null) {
  const prisma = getPrismaClient();
  return prisma.workflow.create({
    data: {
      userId,
      name,
      ...(graphData !== null && graphData !== undefined
        ? { graphData: graphData as Prisma.InputJsonValue }
        : {}),
    },
  });
}

export async function createExecutionRecord(
  workflowId: string,
  status: WorkflowExecutionStatus,
  graph: unknown,
  triggeredByClerkId: string | null,
) {
  const prisma = getPrismaClient();
  return prisma.executionHistory.create({
    data: {
      workflowId,
      status,
      executionGraph: graph as Prisma.InputJsonValue,
      triggeredById: triggeredByClerkId,
    },
  });
}

export async function finishExecutionRecord(
  executionId: string,
  status: WorkflowExecutionStatus,
  results: unknown | null,
  errorMessage: string | null,
) {
  const prisma = getPrismaClient();
  return prisma.executionHistory.update({
    where: { id: executionId },
    data: {
      status,
      finishedAt: new Date(),
      results: results === null ? Prisma.JsonNull : (results as Prisma.InputJsonValue),
      errorMessage,
    },
  });
}

export async function listExecutionsForWorkflow(workflowId: string, userId: string, take = 30) {
  const prisma = getPrismaClient();
  const wf = await prisma.workflow.findFirst({
    where: { id: workflowId, userId },
    select: { id: true },
  });
  if (!wf) return [];
  return prisma.executionHistory.findMany({
    where: { workflowId },
    orderBy: { startedAt: "desc" },
    take,
  });
}

export async function deleteExecutionForUser(
  executionId: string,
  workflowId: string,
  userId: string,
): Promise<boolean> {
  const prisma = getPrismaClient();
  const wf = await prisma.workflow.findFirst({
    where: { id: workflowId, userId },
    select: { id: true },
  });
  if (!wf) return false;
  const result = await prisma.executionHistory.deleteMany({
    where: { id: executionId, workflowId },
  });
  return result.count > 0;
}

export type CancelExecutionResult =
  | { ok: true }
  | { ok: false; reason: "not_found" | "not_running" };

export async function cancelExecutionForUser(
  executionId: string,
  workflowId: string,
  userId: string,
): Promise<CancelExecutionResult> {
  const prisma = getPrismaClient();
  const wf = await prisma.workflow.findFirst({
    where: { id: workflowId, userId },
    select: { id: true },
  });
  if (!wf) return { ok: false, reason: "not_found" };
  const row = await prisma.executionHistory.findFirst({
    where: { id: executionId, workflowId },
  });
  if (!row) return { ok: false, reason: "not_found" };
  if (row.status !== WorkflowExecutionStatus.RUNNING) {
    return { ok: false, reason: "not_running" };
  }
  await prisma.executionHistory.update({
    where: { id: executionId },
    data: {
      status: WorkflowExecutionStatus.FAILED,
      finishedAt: new Date(),
      errorMessage: "Cancelled by user",
    },
  });
  return { ok: true };
}
