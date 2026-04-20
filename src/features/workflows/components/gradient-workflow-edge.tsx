"use client";

import { BaseEdge, getBezierPath, type EdgeProps } from "reactflow";
import { useWorkflowStore } from "@/features/workflows/store/workflow-store";

export function GradientWorkflowEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  style,
}: EdgeProps) {
  const isExecuting = useWorkflowStore((s) => s.isExecuting);
  const [path] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    curvature: 0.35,
  });

  return (
    <BaseEdge
      path={path}
      {...(markerEnd ? { markerEnd } : {})}
      style={{
        ...style,
        stroke: "#94a3b8",
        opacity: isExecuting ? 0.95 : 0.65,
        strokeWidth: isExecuting ? 2.6 : 2.1,
        strokeDasharray: isExecuting ? "8 6" : undefined,
        animation: isExecuting ? "edgeFlow 0.9s linear infinite" : undefined,
      }}
    />
  );
}
