// ---------------------------------------------------------------------
// <copyright file="flow-node-card.tsx" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

"use client";

import type { ReactNode } from "react";

type FlowNodeCardProps = Readonly<{
  title: string;
  subtitle?: string;
  state: "idle" | "running" | "success" | "error";
  selected?: boolean;
  output: Record<string, unknown> | undefined;
  children: ReactNode;
}>;

export function FlowNodeCard({
  title,
  subtitle,
  state,
  selected,
  output,
  children,
}: FlowNodeCardProps) {
  const error = typeof output?.["error"] === "string" ? output["error"] : null;
  const data = output?.["data"] as Record<string, unknown> | undefined;
  const text =
    typeof data?.["text"] === "string"
      ? data["text"]
      : typeof output?.["text"] === "string"
        ? output["text"]
        : null;

  return (
    <div
      className={`max-w-[320px] min-w-[250px] rounded-2xl border bg-[#121826]/90 p-3 shadow-[0_18px_50px_rgba(0,0,0,0.35)] backdrop-blur-xl transition-all duration-200 ${
        state === "error"
          ? "border-rose-500/60 shadow-[0_0_35px_rgba(244,63,94,0.25)]"
          : state === "running"
            ? "border-violet-400/70 shadow-[0_0_38px_rgba(124,58,237,0.42)]"
            : state === "success"
              ? "border-emerald-400/40 shadow-[0_0_26px_rgba(16,185,129,0.2)]"
              : selected
                ? "border-blue-400/50"
                : "border-white/10"
      } hover:scale-[1.01] hover:border-white/20`}
      style={{
        animation: state === "running" ? "nodePulse 1.8s ease-in-out infinite" : undefined,
      }}
    >
      <header className="mb-3 flex items-start justify-between border-b border-white/10 pb-2">
        <div>
          <p className="text-[11px] font-semibold tracking-wide text-blue-200 uppercase">{title}</p>
          {subtitle ? <p className="mt-0.5 text-[10px] text-slate-400">{subtitle}</p> : null}
        </div>
        <span
          className={`rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase ${
            state === "running"
              ? "bg-amber-400/20 text-amber-200"
              : state === "success"
                ? "bg-emerald-400/20 text-emerald-200"
                : state === "error"
                  ? "bg-rose-400/20 text-rose-200"
                  : "bg-white/10 text-slate-300"
          }`}
        >
          {state}
        </span>
      </header>
      <div className="space-y-2 text-xs text-slate-200">{children}</div>
      <footer className="mt-3 border-t border-white/10 pt-2">
        {state === "running" ? (
          <p className="text-[10px] text-violet-200">Running... processing node output</p>
        ) : error ? (
          <p className="line-clamp-2 text-[10px] text-rose-200">{error}</p>
        ) : text ? (
          <p className="line-clamp-2 text-[10px] text-slate-300">{text}</p>
        ) : (
          <p className="text-[10px] text-slate-500">No output yet</p>
        )}
      </footer>
    </div>
  );
}
