// ---------------------------------------------------------------------
// <copyright file="workflow-canvas.tsx" company="NextFLow">
// Copyright (c) NextFLow. All rights reserved.
// </copyright>
// ---------------------------------------------------------------------

"use client";

import { useCallback, useEffect } from "react";
import ReactFlow, {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlowProvider,
  useReactFlow,
  type EdgeTypes,
  type Connection,
} from "reactflow";
import "reactflow/dist/style.css";
import { workflowNodeTypes } from "@/features/workflows/nodes";
import { useWorkflowStore } from "@/features/workflows/store/workflow-store";
import { isValidConnection } from "@/features/workflows/validation/connection";
import type { NodeType } from "@/types";
import { GradientWorkflowEdge } from "@/features/workflows/components/gradient-workflow-edge";

const edgeTypes: EdgeTypes = { premium: GradientWorkflowEdge };

function WorkflowCanvasInner() {
  const { screenToFlowPosition, fitView } = useReactFlow();

  const nodes = useWorkflowStore((s) => s.nodes);
  const edges = useWorkflowStore((s) => s.edges);
  const onNodesChange = useWorkflowStore((s) => s.onNodesChange);
  const onEdgesChange = useWorkflowStore((s) => s.onEdgesChange);
  const onConnectStore = useWorkflowStore((s) => s.onConnect);
  const addNode = useWorkflowStore((s) => s.addNode);
  const isExecuting = useWorkflowStore((s) => s.isExecuting);

  useEffect(() => {
    if (nodes.length > 0) {
      requestAnimationFrame(() => fitView({ padding: 0.15 }));
    }
  }, [fitView, nodes.length]);

  const onConnect = useCallback(
    (connection: Connection) => {
      const sourceNode = nodes.find((n) => n.id === connection.source);
      const targetNode = nodes.find((n) => n.id === connection.target);
      if (!sourceNode?.type || !targetNode?.type) return;
      if (
        !isValidConnection(
          connection,
          sourceNode.type as NodeType,
          targetNode.type as NodeType,
          edges,
        )
      ) {
        return;
      }
      onConnectStore(connection);
    },
    [edges, nodes, onConnectStore],
  );

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const raw = e.dataTransfer.getData("application/nextflow-node");
      if (!raw) return;
      let parsed: { nodeType?: NodeType };
      try {
        parsed = JSON.parse(raw) as { nodeType?: NodeType };
      } catch {
        return;
      }
      if (!parsed.nodeType) return;
      const pos = screenToFlowPosition({ x: e.clientX, y: e.clientY });
      addNode(parsed.nodeType, pos);
    },
    [addNode, screenToFlowPosition],
  );

  return (
    <div
      className="h-[min(72vh,42rem)] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#0b0f17]"
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        nodeTypes={workflowNodeTypes}
        edgeTypes={edgeTypes}
        fitView
        fitViewOptions={{ padding: 0.18 }}
        minZoom={0.15}
        maxZoom={2.2}
        proOptions={{ hideAttribution: true }}
        panOnDrag
        zoomOnScroll
        zoomOnPinch
        panOnScroll={false}
        connectionLineStyle={{ stroke: "#8b5cf6", strokeWidth: 2 }}
        nodesDraggable
        nodesConnectable
        elementsSelectable
        defaultEdgeOptions={{ type: "premium", animated: isExecuting }}
        className="bg-[#0b0f17]"
      >
        <Background color="rgba(148,163,184,0.25)" gap={22} size={1.1} variant={BackgroundVariant.Dots} />
        <Controls
          className="!rounded-xl !border !border-white/10 !bg-[#141b2a]/95 !shadow-lg"
          showInteractive={false}
        />
        <MiniMap
          className="!rounded-xl !border !border-white/10 !bg-[#141b2a]/95"
          maskColor="rgba(20, 25, 42, 0.76)"
          nodeColor={() => "#8b5cf6"}
          zoomable
          pannable
        />
      </ReactFlow>
    </div>
  );
}

export function WorkflowCanvas() {
  return (
    <ReactFlowProvider>
      <WorkflowCanvasInner />
    </ReactFlowProvider>
  );
}
