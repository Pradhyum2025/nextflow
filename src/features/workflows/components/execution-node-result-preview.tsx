// ---------------------------------------------------------------------
// <copyright file="execution-node-result-preview.tsx" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

"use client";

type NodeResultValue = Readonly<Record<string, unknown>>;

type ExecutionNodeResultPreviewProps = Readonly<{
  nodeId: string;
  nodeLabel: string;
  nodeType: string;
  value: NodeResultValue | undefined;
  /** Larger typography and scroll areas in the results modal */
  variant?: "compact" | "modal";
}>;

function asString(v: unknown): string | undefined {
  return typeof v === "string" ? v : undefined;
}

export function ExecutionNodeResultPreview({
  nodeId,
  nodeLabel,
  nodeType,
  value,
  variant = "compact",
}: ExecutionNodeResultPreviewProps) {
  const isModal = variant === "modal";

  if (!value || typeof value !== "object") {
    return (
      <p className={isModal ? "text-sm text-slate-500" : "text-xs text-slate-500"}>
        No result payload for this step.
      </p>
    );
  }

  const err = asString(value["error"]);
  const errCode = asString(value["code"]);
  const text = asString(value["text"]);
  const imageUrl = asString(value["imageUrl"]);
  const videoUrl = asString(value["videoUrl"]);
  const imageBase64 = asString(value["imageBase64"]);
  const mimeType = asString(value["mimeType"]);

  const hasVisual =
    Boolean(imageUrl) || Boolean(videoUrl) || Boolean(imageBase64 && mimeType);
  const showText = Boolean(text) && !err;

  return (
    <div className={isModal ? "space-y-4" : "space-y-3"}>
      <div>
        <p className={isModal ? "text-base font-semibold text-white" : "text-[11px] font-medium text-slate-300"}>
          {nodeLabel}
        </p>
        <p className={isModal ? "mt-1 text-sm text-slate-400" : "text-[10px] text-slate-500"}>
          {nodeType} · <span className="font-mono">{nodeId.slice(0, 12)}…</span>
        </p>
      </div>

      {err ? (
        <div
          className={
            isModal
              ? "rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm leading-relaxed text-rose-100"
              : "rounded border border-rose-500/30 bg-rose-500/10 px-2 py-1.5 text-xs text-rose-200"
          }
        >
          {errCode ? (
            <p className="mb-1 font-mono text-[10px] text-rose-300/90 uppercase">Code: {errCode}</p>
          ) : null}
          <p>{err}</p>
        </div>
      ) : null}

      {showText ? (
        <div>
          <p
            className={
              isModal
                ? "mb-2 text-xs font-semibold tracking-wide text-slate-400 uppercase"
                : "mb-1 text-[10px] font-medium tracking-wide text-slate-500 uppercase"
            }
          >
            Text
          </p>
          <div
            className={
              isModal
                ? "max-h-[min(50vh,360px)] overflow-auto whitespace-pre-wrap rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm leading-relaxed text-slate-100"
                : "max-h-44 overflow-auto whitespace-pre-wrap rounded border border-slate-800 bg-slate-900/90 px-2 py-1.5 text-xs leading-relaxed text-slate-200"
            }
          >
            {text}
          </div>
        </div>
      ) : null}

      {hasVisual && !err ? (
        <div>
          <p
            className={
              isModal
                ? "mb-2 text-xs font-semibold tracking-wide text-slate-400 uppercase"
                : "mb-1 text-[10px] font-medium tracking-wide text-slate-500 uppercase"
            }
          >
            Visual
          </p>
          <div className="space-y-3">
            {imageUrl ? (
              // Dynamic workflow URLs / arbitrary hosts — not suitable for next/image without allowlist
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt=""
                className={
                  isModal
                    ? "max-h-[min(55vh,420px)] w-full max-w-full rounded-xl border border-slate-600 object-contain"
                    : "max-h-52 w-full max-w-full rounded border border-slate-700 object-contain"
                }
              />
            ) : null}
            {videoUrl ? (
              <video
                src={videoUrl}
                controls
                className={
                  isModal
                    ? "max-h-[min(55vh,420px)] w-full max-w-full rounded-xl border border-slate-600"
                    : "max-h-52 w-full max-w-full rounded border border-slate-700"
                }
                aria-label="Workflow video output"
              />
            ) : null}
            {imageBase64 && mimeType ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`data:${mimeType};base64,${imageBase64}`}
                alt=""
                className={
                  isModal
                    ? "max-h-[min(55vh,420px)] w-full max-w-full rounded-xl border border-slate-600 object-contain"
                    : "max-h-52 w-full max-w-full rounded border border-slate-700 object-contain"
                }
              />
            ) : null}
          </div>
        </div>
      ) : null}

      {!err && !showText && !hasVisual ? (
        <p className={isModal ? "text-sm text-slate-500" : "text-xs text-slate-500"}>
          No displayable fields (empty or unknown shape).
        </p>
      ) : null}
    </div>
  );
}
