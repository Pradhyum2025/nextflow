// ---------------------------------------------------------------------
// <copyright file="execution-results-modal.tsx" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ExecutionHistory } from "@prisma/client";
import { ExecutionNodeResultPreview } from "@/features/workflows/components/execution-node-result-preview";
import {
  findNodeMeta,
  getIncomingInputHints,
  orderedNodeIdsWithResults,
} from "@/features/workflows/lib/execution-result-order";

type ExecutionResultsModalProps = Readonly<{
  execution: ExecutionHistory | null;
  open: boolean;
  onClose: () => void;
}>;

function formatWhen(iso: Date): string {
  try {
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(
      new Date(iso),
    );
  } catch {
    return String(iso);
  }
}

export function ExecutionResultsModal({ execution, open, onClose }: ExecutionResultsModalProps) {
  const [mounted] = useState(() => typeof window !== "undefined");
  const [step, setStep] = useState(0);
  const [showRaw, setShowRaw] = useState(false);
  const lastOpenedExecutionId = useRef<string | null>(null);

  useEffect(() => {
    if (!open || !execution) {
      lastOpenedExecutionId.current = null;
      return;
    }
    const ord = orderedNodeIdsWithResults(execution.executionGraph, execution.results);
    const end = ord.length === 0 ? 0 : ord.length - 1;

    if (lastOpenedExecutionId.current !== execution.id) {
      lastOpenedExecutionId.current = execution.id;
      setStep(end);
      setShowRaw(false);
    } else {
      setStep((prev) => (ord.length === 0 ? 0 : Math.min(Math.max(0, prev), end)));
    }
  }, [open, execution]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const orderedIds =
    execution !== null
      ? orderedNodeIdsWithResults(execution.executionGraph, execution.results)
      : [];
  const resultsRecord =
    execution?.results && typeof execution.results === "object" && execution.results !== null
      ? (execution.results as Record<string, Record<string, unknown>>)
      : {};
  const safeStep =
    orderedIds.length === 0 ? 0 : Math.min(Math.max(0, step), orderedIds.length - 1);
  const activeNodeId = orderedIds[safeStep];
  const activeMeta =
    execution !== null && activeNodeId ? findNodeMeta(execution.executionGraph, activeNodeId) : null;
  const activeValue = activeNodeId ? resultsRecord[activeNodeId] : undefined;
  const inputHints =
    execution !== null && activeNodeId
      ? getIncomingInputHints(execution.executionGraph, activeNodeId)
      : [];

  const goPrev = useCallback(() => setStep((s) => Math.max(0, s - 1)), []);
  const goNext = useCallback(() => {
    if (!execution) return;
    const ord = orderedNodeIdsWithResults(execution.executionGraph, execution.results);
    const max = Math.max(0, ord.length - 1);
    setStep((s) => Math.min(max, s + 1));
  }, [execution]);

  if (!mounted || !open || execution === null) return null;

  const isSuccess = execution.status === "SUCCESS";
  const isFailed = execution.status === "FAILED";
  const isRunning = execution.status === "RUNNING";

  const statusConfig = isSuccess
    ? { dot: "bg-emerald-400", text: "text-emerald-300", bg: "bg-emerald-500/10 border-emerald-500/20", label: "Success" }
    : isFailed
      ? { dot: "bg-rose-400", text: "text-rose-300", bg: "bg-rose-500/10 border-rose-500/20", label: "Failed" }
      : { dot: "bg-amber-400 animate-pulse", text: "text-amber-300", bg: "bg-amber-500/10 border-amber-500/20", label: "Running" };

  const modal = (
    <>
      {/* Thin scrollbar styles injected into head via style tag */}
      <style>{`
        .nf-scroll::-webkit-scrollbar { width: 3px; height: 3px; }
        .nf-scroll::-webkit-scrollbar-track { background: transparent; }
        .nf-scroll::-webkit-scrollbar-thumb { background: rgba(148,163,184,0.2); border-radius: 99px; }
        .nf-scroll::-webkit-scrollbar-thumb:hover { background: rgba(148,163,184,0.4); }
        .nf-scroll { scrollbar-width: thin; scrollbar-color: rgba(148,163,184,0.2) transparent; }
        @keyframes nf-in { from { opacity: 0; transform: translateY(8px) scale(0.98); } to { opacity: 1; transform: none; } }
        .nf-modal-enter { animation: nf-in 0.2s cubic-bezier(0.16,1,0.3,1) both; }
        @keyframes nf-fade { from { opacity: 0; } to { opacity: 1; } }
        .nf-backdrop-enter { animation: nf-fade 0.15s ease both; }
      `}</style>

      <div className="fixed inset-0 z-[100] flex items-end justify-center p-4 sm:items-center">
        {/* Backdrop */}
        <button
          type="button"
          className="nf-backdrop-enter absolute inset-0 bg-slate-950/75 backdrop-blur-md"
          aria-label="Close results"
          onClick={onClose}
        />

        {/* Modal */}
        <div
          className="nf-modal-enter relative flex max-h-[min(90vh,740px)] w-full max-w-[680px] flex-col overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0d1117] shadow-2xl shadow-black/70"
          role="dialog"
          aria-modal="true"
          aria-labelledby="execution-results-title"
          style={{ boxShadow: "0 0 0 1px rgba(255,255,255,0.04), 0 32px 64px -12px rgba(0,0,0,0.8)" }}
        >
          {/* Subtle top glow */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

          {/* Header */}
          <header className="relative flex shrink-0 items-start gap-4 border-b border-white/[0.06] bg-white/[0.02] px-6 py-5">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2.5">
                <h2 id="execution-results-title" className="text-[15px] font-semibold tracking-tight text-white">
                  Run Results
                </h2>
                {/* Status badge */}
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${statusConfig.bg} ${statusConfig.text}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${statusConfig.dot}`} />
                  {statusConfig.label}
                </span>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-mono text-[10px] text-slate-600">{execution.id}</span>
                <span className="text-slate-700">·</span>
                <span className="text-[11px] text-slate-500">
                  Started {formatWhen(execution.startedAt)}
                </span>
                {execution.finishedAt ? (
                  <>
                    <span className="text-slate-700">·</span>
                    <span className="text-[11px] text-slate-500">
                      Finished {formatWhen(execution.finishedAt)}
                    </span>
                  </>
                ) : null}
              </div>

              {execution.errorMessage ? (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/[0.07] px-3 py-2.5">
                  <svg className="mt-px h-3.5 w-3.5 shrink-0 text-rose-400" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm.75 3.5v4a.75.75 0 0 1-1.5 0v-4a.75.75 0 0 1 1.5 0zm-.75 6.5a.875.875 0 1 1 0-1.75.875.875 0 0 1 0 1.75z" />
                  </svg>
                  <p className="text-[11px] leading-relaxed text-rose-300">{execution.errorMessage}</p>
                </div>
              ) : null}
            </div>

            {/* Close button */}
            <button
              type="button"
              onClick={onClose}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] text-slate-500 transition-all hover:border-white/15 hover:bg-white/[0.06] hover:text-slate-300"
              aria-label="Close"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </header>

          {/* Body */}
          <div className="nf-scroll min-h-0 flex-1 overflow-y-auto px-6 py-5">
            {isRunning ? (
              <div className="flex items-center gap-3 rounded-xl border border-amber-500/20 bg-amber-500/[0.07] px-4 py-3">
                <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
                <p className="text-[12px] text-amber-300/80">
                  This run is still in progress. Results will appear once complete.
                </p>
              </div>
            ) : null}

            {orderedIds.length > 0 ? (
              <div className="space-y-4">
                {/* Step navigation */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                      Step
                    </span>
                    <div className="flex items-center gap-1">
                      {orderedIds.map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setStep(i)}
                          className={`h-1.5 rounded-full transition-all duration-200 ${
                            i === safeStep
                              ? "w-5 bg-cyan-400"
                              : i < safeStep
                                ? "w-1.5 bg-slate-600"
                                : "w-1.5 bg-slate-700/60"
                          }`}
                          aria-label={`Go to step ${i + 1}`}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] tabular-nums text-slate-500">
                      {safeStep + 1} / {orderedIds.length}
                    </span>
                  </div>

                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={goPrev}
                      disabled={safeStep <= 0}
                      className="flex h-7 items-center gap-1 rounded-lg border border-white/[0.08] px-2.5 text-[11px] font-medium text-slate-400 transition-all hover:border-white/15 hover:bg-white/[0.05] hover:text-slate-200 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                        <path d="M6 2L3 5l3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      disabled={safeStep >= orderedIds.length - 1}
                      className="flex h-7 items-center gap-1 rounded-lg border border-white/[0.08] px-2.5 text-[11px] font-medium text-slate-400 transition-all hover:border-white/15 hover:bg-white/[0.05] hover:text-slate-200 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      Next
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                        <path d="M4 2l3 3-3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Input hints */}
                {inputHints.length > 0 ? (
                  <section className="rounded-xl border border-white/[0.06] bg-white/[0.02]">
                    <div className="flex items-center gap-2 border-b border-white/[0.05] px-4 py-2.5">
                      <div className="h-1.5 w-1.5 rounded-full bg-cyan-500/60" />
                      <h3 className="text-[10px] font-semibold uppercase tracking-widest text-cyan-500/80">
                        Graph inputs
                      </h3>
                    </div>
                    <ul className="nf-scroll max-h-40 space-y-0 divide-y divide-white/[0.04] overflow-y-auto">
                      {inputHints.map((h, i) => (
                        <li key={i} className="px-4 py-3">
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className="font-medium text-slate-300">{h.sourceLabel}</span>
                            <span className="rounded border border-white/[0.06] bg-white/[0.04] px-1.5 py-px font-mono text-[9px] text-slate-500">
                              {h.sourceType}
                            </span>
                            {h.targetHandle ? (
                              <>
                                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" className="text-slate-700">
                                  <path d="M2 5h6M6 3l2 2-2 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                                <span className="text-slate-600">{h.targetHandle}</span>
                              </>
                            ) : null}
                          </div>
                          <div className="nf-scroll mt-1.5 max-h-24 overflow-y-auto whitespace-pre-wrap rounded-lg border border-white/[0.05] bg-black/30 px-2.5 py-2 font-mono text-[10px] leading-relaxed text-slate-500">
                            {h.snippet}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}

                {/* Node output */}
                {activeNodeId && activeMeta ? (
                  <section className="rounded-xl border border-white/[0.06] bg-white/[0.02]">
                    <div className="flex items-center justify-between border-b border-white/[0.05] px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-violet-500/60" />
                        <h3 className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                          Node output
                        </h3>
                      </div>
                      <span className="rounded border border-white/[0.06] bg-white/[0.03] px-1.5 py-px text-[9px] font-mono text-slate-600">
                        {activeMeta.type}
                      </span>
                    </div>
                    <div className="p-4">
                      <ExecutionNodeResultPreview
                        variant="modal"
                        nodeId={activeNodeId}
                        nodeLabel={activeMeta.label}
                        nodeType={activeMeta.type}
                        value={activeValue}
                      />
                    </div>
                  </section>
                ) : null}
              </div>
            ) : (
              !isRunning && (
                <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.06] bg-white/[0.03]">
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="text-slate-600">
                      <path d="M9 3v6l4 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      <circle cx="9" cy="9" r="7.25" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                  </div>
                  <p className="text-[12px] text-slate-600">No per-node results recorded for this run.</p>
                </div>
              )
            )}

            {/* Raw JSON toggle */}
            <div className="mt-5 border-t border-white/[0.05] pt-4">
              <button
                type="button"
                onClick={() => setShowRaw((v) => !v)}
                className="flex items-center gap-1.5 text-[11px] text-slate-600 transition-colors hover:text-slate-400"
              >
                <svg
                  width="10"
                  height="10"
                  viewBox="0 0 10 10"
                  fill="none"
                  className={`transition-transform duration-150 ${showRaw ? "rotate-90" : ""}`}
                >
                  <path d="M3 2l4 3-4 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {showRaw ? "Hide" : "Show"} raw JSON
              </button>
              {showRaw ? (
                <pre className="nf-scroll mt-2.5 max-h-52 overflow-auto rounded-xl border border-white/[0.05] bg-black/40 p-4 text-[10px] leading-relaxed text-slate-500">
                  {JSON.stringify(
                    { executionGraph: execution.executionGraph, results: execution.results },
                    null,
                    2,
                  )}
                </pre>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </>
  );

  return createPortal(modal, document.body);
}