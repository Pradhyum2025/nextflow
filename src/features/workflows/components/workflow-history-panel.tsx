// ---------------------------------------------------------------------
// <copyright file="workflow-history-panel.tsx" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

"use client";

import { useCallback, useEffect, useState } from "react";
import type { ExecutionHistory, WorkflowExecutionStatus } from "@prisma/client";
import { ChevronDown, ChevronUp } from "lucide-react";
import { toast } from "sonner";
import { ExecutionResultsModal } from "@/features/workflows/components/execution-results-modal";
import { StatusBadge } from "@/components/ui/status-badge";
import { useWorkflowStore } from "@/features/workflows/store/workflow-store";

type WorkflowHistoryPanelProps = Readonly<{
  workflowId: string;
  refreshToken: number;
  onHistoryChanged?: () => void;
}>;
type ApiResponse<T> = Readonly<{ success: boolean; data?: T; error?: string }>;

const statusStyles: Record<WorkflowExecutionStatus, string> = {
  SUCCESS: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  FAILED: "border-rose-500/30 bg-rose-500/10 text-rose-300",
  RUNNING: "border-amber-500/30 bg-amber-500/10 text-amber-200",
};

const POLL_MS = 2500;

function formatWhen(iso: Date): string {
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(
      new Date(iso),
    );
  } catch {
    return String(iso);
  }
}

function durationLabel(startedAt: Date, finishedAt: Date | null): string {
  const end = finishedAt ? new Date(finishedAt).getTime() : Date.now();
  const start = new Date(startedAt).getTime();
  const ms = Math.max(0, end - start);
  const sec = Math.floor(ms / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${min}m ${rem}s`;
}

export function WorkflowHistoryPanel({
  workflowId,
  refreshToken,
  onHistoryChanged,
}: WorkflowHistoryPanelProps) {
  const [rows, setRows] = useState<ExecutionHistory[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [modalRunId, setModalRunId] = useState<string | null>(null);
  const [expandedRunId, setExpandedRunId] = useState<string | null>(null);
  const setHistoryRuns = useWorkflowStore((s) => s.setHistoryRuns);
  const syncExecutionFromRuns = useWorkflowStore((s) => s.syncExecutionFromRuns);

  const load = useCallback(async () => {
    setError(null);
    const res = await fetch(`/api/workflows/${workflowId}/executions`, { method: "GET" });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as ApiResponse<unknown> | null;
      setError(body?.error ?? `Failed to load (${res.status})`);
      return;
    }
    const body = (await res.json()) as ApiResponse<{ executions?: ExecutionHistory[] }>;
    const nextRows = body.data?.executions ?? [];
    setRows(nextRows);
    setHistoryRuns(nextRows);
    syncExecutionFromRuns(nextRows);
  }, [setHistoryRuns, syncExecutionFromRuns, workflowId]);

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, [load, refreshToken]);

  const hasRunning = rows.some((r) => r.status === "RUNNING");

  useEffect(() => {
    if (!hasRunning) return;
    const id = window.setInterval(() => {
      void load();
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [hasRunning, load]);

  useEffect(() => {
    if (modalRunId === null || rows.some((r) => r.id === modalRunId)) return;
    queueMicrotask(() => {
      setModalRunId(null);
    });
  }, [modalRunId, rows]);

  const modalExecution = modalRunId !== null ? (rows.find((r) => r.id === modalRunId) ?? null) : null;

  const cancelRunningExecution = useCallback(
    async (executionId: string) => {
      setActionError(null);
      setPendingId(executionId);
      try {
        const res = await fetch(`/api/workflows/${workflowId}/executions/${executionId}/cancel`, {
          method: "POST",
        });
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as ApiResponse<unknown> | null;
          setActionError(body?.error ?? `Stop failed (${res.status})`);
          return;
        }
        onHistoryChanged?.();
        await load();
      } finally {
        setPendingId(null);
      }
    },
    [load, onHistoryChanged, workflowId],
  );

  const removeExecution = useCallback(
    async (executionId: string) => {
      toast("Remove this run from server history?", {
        description: "This action cannot be undone.",
        action: {
          label: "Remove",
          onClick: async () => {
            setActionError(null);
            setPendingId(executionId);
            try {
              const res = await fetch(`/api/workflows/${workflowId}/executions/${executionId}`, {
                method: "DELETE",
              });
              if (!res.ok) {
                const body = (await res.json().catch(() => null)) as ApiResponse<unknown> | null;
                setActionError(body?.error ?? `Remove failed (${res.status})`);
                return;
              }
              if (modalRunId === executionId) setModalRunId(null);
              onHistoryChanged?.();
              await load();
              toast.success("Run removed from server history.");
            } finally {
              setPendingId(null);
            }
          },
        },
      });
    },
    [load, modalRunId, onHistoryChanged, workflowId],
  );

  if (error) {
    return (
      <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
        {error}
      </p>
    );
  }

  if (rows.length === 0) {
    return (
      <p className="text-xs text-slate-500">No runs yet. Execute the workflow to see history.</p>
    );
  }

  return (
    <div className="space-y-3 lg:max-w-[21rem]">
      <ExecutionResultsModal
        execution={modalExecution}
        open={modalRunId !== null && modalExecution !== null}
        onClose={() => setModalRunId(null)}
      />
      {hasRunning ? (
        <p className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-100/90">
          A run is in progress — status refreshes every few seconds until it finishes.
        </p>
      ) : null}
      {actionError ? (
        <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
          {actionError}
        </p>
      ) : null}
      {rows.map((item) => {
        const canViewResults = item.status === "SUCCESS" || item.status === "FAILED" || item.status === "RUNNING";
        const runResults =
          item.results && typeof item.results === "object" ? (item.results as Record<string, unknown>) : {};

        return (
          <article key={item.id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-white">Run {item.id.slice(0, 8)}…</p>
                <p className="text-xs text-slate-400">{formatWhen(item.startedAt)}</p>
              </div>
              <StatusBadge
                tone={item.status === "SUCCESS" ? "success" : item.status === "FAILED" ? "failed" : "running"}
                label={item.status}
                className={statusStyles[item.status]}
              />
            </div>
            <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
              <p>{item.finishedAt ? `Finished ${formatWhen(item.finishedAt)}` : "In progress"}</p>
              <p>Duration: {durationLabel(item.startedAt, item.finishedAt)}</p>
            </div>
            {item.errorMessage ? (
              <span className="mt-2 line-clamp-3 text-xs text-rose-300 " title={item.errorMessage}>
                {item.errorMessage}
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => setExpandedRunId((id) => (id === item.id ? null : item.id))}
              className="mt-2 inline-flex items-center gap-1 text-[11px] text-slate-300 transition hover:text-white"
            >
              {expandedRunId === item.id ? (
                <>
                  Hide node logs <ChevronUp size={12} />
                </>
              ) : (
                <>
                  Show node logs <ChevronDown size={12} />
                </>
              )}
            </button>
            {expandedRunId === item.id ? (
              <div className="mt-2  space-y-1 rounded-lg border border-white/10 bg-white/[0.03] p-2">
                {Object.entries(runResults).length === 0 ? (
                  <p className="text-[11px] text-slate-500">No node logs captured for this run.</p>
                ) : (
                  Object.entries(runResults).map(([nodeId, value]) => {
                    const record =
                      value && typeof value === "object" ? (value as Record<string, unknown>) : {};
                    const nodeState =
                      record["success"] === false || record["error"] ? "failed" : "success";
                    return (
                      <div
                        key={nodeId}
                        className="flex items-start  justify-between gap-3 rounded-md border border-white/10 px-2 py-1.5"
                      >
                        <div>
                          <p className="font-mono text-[10px] text-slate-200">{nodeId.slice(0, 14)}</p>
                          <span title={String(
                              record["error"] ??
                                (record["data"] &&
                                typeof record["data"] === "object" &&
                                typeof (record["data"] as Record<string, unknown>)["text"] === "string"
                                  ? (record["data"] as Record<string, unknown>)["text"]
                                  : "Completed"),
                            )} className="line-clamp-1 max-w-[12.5rem] text-[10px] text-slate-400">
                            {String(
                              record["error"] ??
                                (record["data"] &&
                                typeof record["data"] === "object" &&
                                typeof (record["data"] as Record<string, unknown>)["text"] === "string"
                                  ? (record["data"] as Record<string, unknown>)["text"]
                                  : "Completed"),
                            )}
                          </span>
                        </div>
                        <StatusBadge tone={nodeState} label={nodeState} />
                      </div>
                    );
                  })
                )}
              </div>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              {canViewResults ? (
                <button
                  type="button"
                  onClick={() => setModalRunId(item.id)}
                  className="rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1.5 text-[11px] font-medium text-cyan-100 transition hover:bg-cyan-500/25"
                >
                  View results
                </button>
              ) : null}
              {item.status === "RUNNING" ? (
                <button
                  type="button"
                  onClick={() => void cancelRunningExecution(item.id)}
                  disabled={pendingId === item.id}
                  className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-100 transition hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {pendingId == item.id ? "Stopping…" : "Stop run"}
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => void removeExecution(item.id)}
                disabled={pendingId === item.id}
                className="rounded-lg border border-slate-600 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 transition hover:border-rose-500/50 hover:text-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {pendingId === item.id ? "Working…" : "Remove from server"}
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
