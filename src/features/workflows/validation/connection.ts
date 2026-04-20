// ---------------------------------------------------------------------
// <copyright file="connection.ts" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

import type { Connection, Edge } from "reactflow";
import type { FlowPortKind } from "@/features/workflows/types/flow-node-data";
import type { NodeType } from "@/types";

export function handleToPort(handle: string | null | undefined): FlowPortKind | null {
  if (!handle) return null;
  if (handle === "in-text" || handle === "out-text") return "text";
  if (handle === "in-image" || handle === "out-image") return "image";
  if (handle === "in-video" || handle === "out-video") return "video";
  return null;
}

export function getNodePortProfile(type: NodeType): Readonly<{
  outputs: FlowPortKind[];
  inputs: FlowPortKind[];
}> {
  switch (type) {
    case "text":
      return { outputs: ["text"], inputs: [] };
    case "uploadImage":
      return { outputs: ["image"], inputs: [] };
    case "uploadVideo":
      return { outputs: ["video"], inputs: [] };
    case "cropImage":
      return { outputs: ["image"], inputs: ["image"] };
    case "extractFrame":
      return { outputs: ["image"], inputs: ["video"] };
    case "llm":
      return { outputs: ["text"], inputs: ["text", "image", "video"] };
    default: {
      const exhaustive: never = type;
      return exhaustive;
    }
  }
}

export function isValidConnection(
  connection: Connection,
  sourceType: NodeType,
  targetType: NodeType,
  existingEdges: Edge[],
): boolean {
  const sourcePort = handleToPort(connection.sourceHandle);
  const targetPort = handleToPort(connection.targetHandle);
  if (!sourcePort || !targetPort) return false;
  if (sourcePort !== targetPort) return false;

  const sourceProfile = getNodePortProfile(sourceType);
  const targetProfile = getNodePortProfile(targetType);
  if (!sourceProfile.outputs.includes(sourcePort)) return false;
  if (!targetProfile.inputs.includes(targetPort)) return false;

  if (connection.source === connection.target) return false;

  if (connection.target && connection.targetHandle) {
    const occupied = existingEdges.some(
      (e) => e.target === connection.target && e.targetHandle === connection.targetHandle,
    );
    if (occupied) return false;
  }

  return true;
}

export function isTargetHandleOccupied(
  targetNodeId: string,
  targetHandle: string | null | undefined,
  edges: Edge[],
): boolean {
  if (!targetHandle) return false;
  return edges.some((e) => e.target === targetNodeId && e.targetHandle === targetHandle);
}
