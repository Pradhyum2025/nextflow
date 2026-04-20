// ---------------------------------------------------------------------
// <copyright file="workflow-shell.tsx" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, History, Search, Shapes } from "lucide-react";
import { toast } from "sonner";
import { WorkflowCanvas } from "@/features/workflows/components/workflow-canvas";
import { WorkflowHistoryPanel } from "@/features/workflows/components/workflow-history-panel";
import { buildSampleWorkflowGraph } from "@/features/workflows/constants/sample-workflow";
import { WORKFLOW_NODE_CATALOG } from "@/features/workflows/constants/workflow-node-types";
import { useWorkflowStore } from "@/features/workflows/store/workflow-store";
import type { WorkflowGraphSnapshot } from "@/features/workflows/types/flow-node-data";
import { GlassCard } from "@/components/ui/glass-card";

// ─── Types ────────────────────────────────────────────────────────────────────

type WorkflowShellProps = Readonly<{
  displayName: string;
  workflowId: string;
  workflowName: string;
  initialGraph: WorkflowGraphSnapshot | null;
}>;

type ApiResponse<T> = Readonly<{ success: boolean; data?: T; error?: string }>;

// ─── Constants ────────────────────────────────────────────────────────────────

const NODE_GROUP_STYLES: Record<"input" | "ai" | "media", string> = {
  input: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  ai: "border-violet-500/30 bg-violet-500/10 text-violet-300",
  media: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
};

// ─── Small reusable pieces ────────────────────────────────────────────────────

/** Thin vertical rule between toolbar buttons */
function ToolbarDivider() {
  return <span className="mx-0.5 h-3.5 w-px shrink-0 bg-white/10" aria-hidden />;
}

/** Plain ghost toolbar button */
function TBtn({
  children,
  onClick,
  disabled,
  danger,
  title,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  danger?: boolean;
  title?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={[
        "rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-40",
        danger
          ? "text-rose-300 hover:bg-rose-500/15 hover:text-rose-200"
          : "text-slate-300 hover:bg-white/8 hover:text-white",
        className,
      ].join(" ")}
    >
      {children}
    </button>
  );
}

/** A labelled pill that groups related toolbar buttons */
function ToolbarGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center rounded-lg border border-white/8 bg-white/[0.04] px-1 py-1">
      <span className="select-none px-2 text-[10px] tracking-wide text-slate-500">{label}</span>
      <ToolbarDivider />
      {children}
    </div>
  );
}

/** Primary run / running button */
function RunButton({
  isExecuting,
  onClick,
  disabled,
}: {
  isExecuting: boolean;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={[
        "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-semibold transition-all",
        "bg-violet-600 text-white hover:bg-violet-500 active:scale-[0.97]",
        "disabled:cursor-not-allowed disabled:opacity-50",
      ].join(" ")}
    >
      {isExecuting ? (
        <>
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white/60" />
          Running…
        </>
      ) : (
        "Run workflow"
      )}
    </button>
  );
}

/** A single node card in the palette */
function NodeCard({
  node,
  onAdd,
}: {
  node: (typeof WORKFLOW_NODE_CATALOG)[number];
  onAdd: () => void;
}) {
  return (
    <article
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(
          "application/nextflow-node",
          JSON.stringify({ nodeType: node.type }),
        );
        e.dataTransfer.effectAllowed = "move";
      }}
      onClick={onAdd}
      className="group relative cursor-grab overflow-hidden rounded-xl border xl:w-[18rem] border-white/[0.07] bg-white/[0.03]
                 p-3 transition-all duration-200
                 hover:border-white/[0.14] hover:bg-white/[0.06]
                 active:cursor-grabbing active:scale-[0.98] "
    >
      {/* Drag handle hint — top-left dots */}
      <div className="absolute left-2 top-1/2 -translate-y-1/2 flex flex-col gap-[3px] opacity-0 transition-opacity duration-150 group-hover:opacity-30">
        {[0, 1, 2].map((r) => (
          <div key={r} className="flex gap-[3px]">
            {[0, 1].map((c) => (
              <div key={c} className="h-[3px] w-[3px] rounded-full bg-slate-400" />
            ))}
          </div>
        ))}
      </div>

      {/* Subtle hover glow from the group color — rendered as a blurred spot */}
      <div
        className="pointer-events-none absolute -right-4 -top-4 h-16 w-16 rounded-full opacity-0
                   blur-2xl transition-opacity duration-300 group-hover:opacity-40"
        style={{ background: NODE_GROUP_GLOW[node.group] }}
      />

      <div className="flex items-start justify-between gap-2 pl-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[12px] font-semibold leading-tight text-white/90 transition-colors group-hover:text-white">
            {node.title}
          </h3>
          <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500 transition-colors group-hover:text-slate-400">
            {node.description}
          </p>
        </div>

        <span
          className={`shrink-0 rounded-md border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${NODE_GROUP_STYLES[node.group]}`}
        >
          {node.group}
        </span>
      </div>

      {/* Bottom shimmer line on hover */}
      <div
        className="absolute bottom-0 left-0 h-px w-full scale-x-0 bg-gradient-to-r from-transparent
                   via-white/20 to-transparent transition-transform duration-300 group-hover:scale-x-100"
      />
    </article>
  );
}

// Add this alongside NODE_GROUP_STYLES:
const NODE_GROUP_GLOW: Record<string, string> = {
  INPUT:  "#22d3ee",   // cyan
  AI:     "#a78bfa",   // violet
  MEDIA:  "#34d399",   // emerald
  OUTPUT: "#fb923c",   // orange
  // add more groups as needed
};



// ─── Sidebar panel wrapper ────────────────────────────────────────────────────

function SidePanel({
  collapsed,
  onToggle,
  collapseDirection,
  collapsedWidth,
  icon,
  title,
  iconColor,
  children,
  collapsedChildren,
}: {
  collapsed: boolean;
  onToggle: () => void;
  collapseDirection: "left" | "right";
  collapsedWidth: string;
  icon: React.ReactNode;
  title: string;
  iconColor: string;
  children: React.ReactNode;
  collapsedChildren: React.ReactNode;
}) {
  const isRight = collapseDirection === "right";

  const CollapseIcon =
    collapsed
      ? isRight
        ? ChevronRight
        : ChevronLeft
      : isRight
        ? ChevronLeft
        : ChevronRight;

  return (
    <>
      {/* Thin scrollbar styles */}
      <style>{`
        .side-panel-scroll::-webkit-scrollbar { width: 3px; }
        .side-panel-scroll::-webkit-scrollbar-track { background: transparent; }
        .side-panel-scroll::-webkit-scrollbar-thumb { background: rgba(148,163,184,0.2); border-radius: 99px; }
        .side-panel-scroll::-webkit-scrollbar-thumb:hover { background: rgba(148,163,184,0.4); }
        .side-panel-scroll { scrollbar-width: thin; scrollbar-color: rgba(148,163,184,0.2) transparent; }
      `}</style>

<aside
  className={`
    side-panel-scroll glass-surface rounded-2xl transition-all duration-300
    xl:sticky xl:top-6 xl:h-[calc(100vh-1rem)] xl:overflow-y-auto
    ${collapsed ? `${collapsedWidth} p-2` : "w-full p-4"}
  `}
>
        {/* Panel header */}
        <div
          className={`
            mb-3 flex items-center border-b border-white/10 pb-3
            ${collapsed
              ? isRight
                ? "flex-col-reverse items-center gap-2 px-2 pt-3"
                : "flex-col items-center gap-2 px-2 pt-3"
              : isRight
                ? "flex-row-reverse justify-between px-1"
                : "justify-between px-1"
            }
          `}
        >
          {/* Toggle button — always on the outer edge */}
          <button
            type="button"
            onClick={onToggle}
            aria-label={collapsed ? `Expand ${title}` : `Collapse ${title}`}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/10 text-slate-400 transition hover:border-white/20 hover:text-slate-200"
          >
            <CollapseIcon size={12} />
          </button>

          {/* Title — hidden when collapsed */}
          {!collapsed && (
            <div className={`flex items-center gap-2 ${iconColor} ${isRight ? "flex-row-reverse" : ""}`}>
              {icon}
              <h2 className="text-sm font-semibold text-white">{title}</h2>
            </div>
          )}
        </div>

        {/* Content */}
        <div
          className={`
            ${collapsed
              ? isRight
                ? "flex flex-col items-end px-1 pb-2"
                : "flex flex-col items-center px-1 pb-2"
              : ""
            }
          `}
        >
          {collapsed ? collapsedChildren : children}
        </div>
      </aside>
    </>
  );
}




// Dot colors per group — add alongside NODE_GROUP_STYLES
const NODE_GROUP_DOT: Record<string, string> = {
  INPUT:  "bg-cyan-400",
  AI:     "bg-violet-400",
  MEDIA:  "bg-emerald-400",
  OUTPUT: "bg-orange-400",
};

// ─── Main component ───────────────────────────────────────────────────────────

export function WorkflowShell({
  displayName,
  workflowId,
  workflowName,
  initialGraph,
}: WorkflowShellProps) {
  const initialCollapsed =
    typeof window !== "undefined" ? window.matchMedia("(max-width: 1280px)").matches : false;

  const [historyRefresh, setHistoryRefresh] = useState(0);
  const [leftCollapsed, setLeftCollapsed] = useState(initialCollapsed);
  const [rightCollapsed, setRightCollapsed] = useState(initialCollapsed);
  const [search, setSearch] = useState("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // ── Store selectors ──────────────────────────────────────────────────────
  const exportSnapshot = useWorkflowStore((s) => s.exportSnapshot);
  const setWorkflowMeta = useWorkflowStore((s) => s.setWorkflowMeta);
  const loadSnapshot = useWorkflowStore((s) => s.loadSnapshot);
  const setGraph = useWorkflowStore((s) => s.setGraph);
  const setExecutionUi = useWorkflowStore((s) => s.setExecutionUi);
  const resetExecutionUi = useWorkflowStore((s) => s.resetExecutionUi);
  const setRunningNodes = useWorkflowStore((s) => s.setRunningNodes);
  const executionError = useWorkflowStore((s) => s.executionError);
  const isExecuting = useWorkflowStore((s) => s.isExecuting);
  const runningNodeIds = useWorkflowStore((s) => s.runningNodeIds);
  const addNode = useWorkflowStore((s) => s.addNode);

  const canClearRun = isExecuting || runningNodeIds.length > 0 || Boolean(executionError);

  // ── Initialise ───────────────────────────────────────────────────────────
  useEffect(() => {
    setWorkflowMeta(workflowId, workflowName);
    if (initialGraph && initialGraph.nodes.length > 0) {
      loadSnapshot(initialGraph);
    } else {
      useWorkflowStore.getState().setGraph([], []);
    }
  }, [initialGraph, loadSnapshot, setWorkflowMeta, workflowId, workflowName]);

  // ── Palette filtering ────────────────────────────────────────────────────
  const quickNodes = WORKFLOW_NODE_CATALOG.slice(0, 6);
  const palette = (() => {
    const q = search.trim().toLowerCase();
    if (!q) return quickNodes;
    return quickNodes.filter(
      (n) => n.title.toLowerCase().includes(q) || n.description.toLowerCase().includes(q),
    );
  })();

  // ── Actions ──────────────────────────────────────────────────────────────
  const saveGraph = useCallback(async () => {
    const graph = exportSnapshot();
    const res = await fetch(`/api/workflows/${workflowId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ graph }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as ApiResponse<unknown> | null;
      toast.error(body?.error ?? "Save failed");
      return;
    }
    toast.success("Workflow saved.");
  }, [exportSnapshot, workflowId]);

  const runWorkflow = useCallback(async () => {
    resetExecutionUi();
    const graph = exportSnapshot();
    if (graph.nodes.length === 0) {
      toast.warning("Add at least one node before running.");
      return;
    }
    setExecutionUi(true, null);
    setRunningNodes(graph.nodes.map((n) => n.id));

    const res = await fetch(`/api/workflows/${workflowId}/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ graph }),
    });

    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as ApiResponse<unknown> | null;
      const message = body?.error ?? `Run failed (${res.status})`;
      setExecutionUi(false, message);
      setRunningNodes([]);
      toast.error(message);
      setHistoryRefresh((n) => n + 1);
      return;
    }

    setExecutionUi(false, null);
    setRunningNodes([]);
    toast.success("Run queued. History updates as execution progresses.");
    setHistoryRefresh((n) => n + 1);

    // Poll history at increasing intervals while the run progresses
    for (const delay of [2500, 6000, 12000, 20000, 45000, 90000]) {
      window.setTimeout(() => setHistoryRefresh((n) => n + 1), delay);
    }
  }, [exportSnapshot, resetExecutionUi, setExecutionUi, setRunningNodes, workflowId]);

  const exportJson = useCallback(async () => {
    const res = await fetch(`/api/workflows/${workflowId}/export`);
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as ApiResponse<unknown> | null;
      toast.error(body?.error ?? "Export failed");
      return;
    }
    const body = (await res.json()) as ApiResponse<{
      export?: {
        version: number;
        workflowId: string;
        name: string;
        graph: WorkflowGraphSnapshot;
      };
    }>;
    if (!body.success || !body.data?.export) {
      toast.error(body.error ?? "Export payload was invalid.");
      return;
    }
    const blob = new Blob([JSON.stringify(body.data.export, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nextflow-${workflowId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Workflow exported.");
  }, [workflowId]);

  const onImportFile = useCallback(
    async (file: File | null) => {
      if (!file) return;
      const text = await file.text();
      let json: unknown;
      try {
        json = JSON.parse(text) as unknown;
      } catch {
        toast.error("Invalid JSON file.");
        return;
      }
      const graph =
        (json as { graph?: WorkflowGraphSnapshot }).graph ??
        (json as { data?: { export?: { graph?: WorkflowGraphSnapshot } } }).data?.export?.graph;
      if (!graph?.nodes || !graph.edges) {
        toast.error("JSON must include a graph object with nodes and edges.");
        return;
      }
      loadSnapshot(graph);
      const res = await fetch(`/api/workflows/${workflowId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ graph }),
      });
      if (!res.ok) {
        toast.warning("Imported locally but failed to save to server.");
        return;
      }
      toast.success("Imported graph and saved.");
    },
    [loadSnapshot, workflowId],
  );

  const loadSample = useCallback(() => {
    loadSnapshot(buildSampleWorkflowGraph());
    toast.info("Sample workflow loaded into the editor.");
  }, [loadSnapshot]);

  const clearRunningWorkflow = useCallback(() => {
    resetExecutionUi();
    toast.info("Execution UI state cleared.");
  }, [resetExecutionUi]);

  const clearWorkflow = useCallback(() => {
    toast("Clear all nodes and edges?", {
      description:
        "This clears the canvas locally. It will not delete the workflow on the server until you save.",
      action: {
        label: "Clear canvas",
        onClick: () => {
          setGraph([], []);
          resetExecutionUi();
          toast.info("Canvas cleared. Save to persist this graph.");
        },
      },
    });
  }, [resetExecutionUi, setGraph]);

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <section className={`grid min-h-[calc(100vh-10rem)] w-full gap-4 xl:grid-cols-[auto_minmax(0,1fr)_auto]`}>
      {/* Hidden file input for JSON import */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => void onImportFile(e.target.files?.[0] ?? null)}
      />

      {/* ── Left: Tool Palette ─────────────────────────────────────────────── */}
      <SidePanel
        collapsed={leftCollapsed}
        onToggle={() => setLeftCollapsed((v) => !v)}
        collapseDirection="left"
        collapsedWidth="w-[110px]"
        icon={<Shapes size={14} />}
        title="Tool palette"
        iconColor="text-violet-300"
        collapsedChildren={
          <div className="mt-4 space-y-1.5">
            {quickNodes.map((node) => (
              <button
                key={node.type}
                type="button"
                onClick={() => addNode(node.type, { x: 180, y: 120 })}
                title={node.title}
                className="group relative flex w-full flex-col items-center gap-1.5 overflow-hidden rounded-xl
                           border border-white/[0.07] bg-white/[0.03] py-3 transition-all duration-200
                           hover:border-white/[0.15] px-2  hover:bg-white/[0.07] active:scale-[0.97]"
              >
                {/* Group color dot */}
                <span className={`h-1.5 w-1.5 rounded-full ${NODE_GROUP_DOT[node.group]}`} />
        
                {/* Full title rotated vertically */}
                <span
                  className="text-[10px] font-medium text-slate-400 transition-colors group-hover:text-white"
                  style={{
                    // writingMode: "vertical-rl",
                    textOrientation: "mixed",
                    // transform: "rotate(180deg)",
                    letterSpacing: "0.04em",
                    maxHeight: "72px",
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                  }}
                >
                  {node.title}
                </span>
              </button>
            ))}
          </div>
        }
      >
        {/* Search */}
        <label className="mb-3 flex cursor-text items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5">
          <Search size={13} className="shrink-0 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search nodes…"
            className="w-full bg-transparent text-xs text-slate-200 outline-none placeholder:text-slate-500"
          />
        </label>

        <p className="mb-2 text-[10px] uppercase tracking-[0.15em] text-slate-500">Quick access</p>

        <div className="space-y-2">
          {palette.length > 0 ? (
            palette.map((node) => (
              <NodeCard
                key={node.type}
                node={node}
                onAdd={() => addNode(node.type, { x: 180, y: 120 })}
              />
            ))
          ) : (
            <p className="text-center text-[11px] text-slate-500">No nodes match &quot;{search}&quot;</p>
          )}
        </div>
      </SidePanel>

      {/* ── Center: Canvas ─────────────────────────────────────────────────── */}
      <GlassCard className="flex  flex-col rounded-2xl p-4 md:p-6 xl:min-h-[calc(100vh-7rem)]" >
        {/* Canvas header */}
        <header className="mb-5 flex flex-col gap-4 border-b border-white/10 pb-5 md:flex-row md:flex-wrap md:items-start md:justify-between">
          {/* Meta */}
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-300">
              Canvas
            </p>
            <h2 className="mt-1.5 text-lg font-semibold text-white">Design your workflow graph</h2>
            <p className="mt-1 text-xs text-slate-400">
              Signed in as <span className="text-slate-300">{displayName}</span> · connect
              compatible handles · each input accepts one link
            </p>
          </div>

          {/* Toolbar — grouped by function */}
          <div className="flex  items-center justify-between gap-2 ">
            {/* Workflow actions */}
            <ToolbarGroup label="Workflow">
              <TBtn onClick={() => void saveGraph()} disabled={isExecuting}>
                Save
              </TBtn>
              <TBtn onClick={loadSample}>Load sample</TBtn>
              <ToolbarDivider />
              <TBtn
                onClick={clearRunningWorkflow}
                disabled={!canClearRun}
                title="Clears running highlights, errors, and the Running state if the UI gets stuck."
              >
                Clear run
              </TBtn>
              <TBtn onClick={clearWorkflow} disabled={isExecuting} danger>
                Clear all
              </TBtn>
              <ToolbarDivider />
              <RunButton
                isExecuting={isExecuting}
                onClick={() => void runWorkflow()}
                disabled={isExecuting}
              />
            </ToolbarGroup>

            {/* File actions */}
            <ToolbarGroup label="File">
              <TBtn onClick={() => void exportJson()}>Export JSON</TBtn>
              <TBtn onClick={() => fileInputRef.current?.click()}>Import JSON</TBtn>
            </ToolbarGroup>
          </div>
        </header>

        {/* Execution error banner */}
        {executionError ? (
          <p className="mb-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {executionError}
          </p>
        ) : null}

        <WorkflowCanvas key={workflowId} />
      </GlassCard>

      {/* ── Right: Run History ─────────────────────────────────────────────── */}
      <SidePanel
        collapsed={rightCollapsed}
        onToggle={() => setRightCollapsed((v) => !v)}
        collapseDirection="right"
        collapsedWidth="xl:w-[72px]"
        icon={<History size={14} />}
        title="Run history"
        iconColor="text-blue-300"
        collapsedChildren={
          <button
            type="button"
            onClick={() => setRightCollapsed(false)}
            className="mx-auto mt-4 flex w-full flex-col items-center gap-1 rounded-lg border border-white/10 py-2 text-[10px] text-slate-400 transition hover:border-white/20 hover:text-slate-200"
          >
            <History size={12} />
            Runs
          </button>
        }
      >
        <WorkflowHistoryPanel
          workflowId={workflowId}
          refreshToken={historyRefresh}
          onHistoryChanged={() => setHistoryRefresh((n) => n + 1)}
        />
      </SidePanel>

    </section>
  );
}