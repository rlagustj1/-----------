"use client";

import React from "react";
import ReactFlow, { Background, Controls, MiniMap } from "reactflow";
import { useNexusStore } from "@/store/nexusStore";
import "reactflow/dist/style.css";

const nodeStyles = {
  background: "#1a1a3a",
  color: "#fff",
  border: "1px solid #6366f1",
  borderRadius: "12px",
  padding: "10px",
  fontSize: "12px",
  fontWeight: "600",
  width: "120px",
  textAlign: "center",
  boxShadow: "0 0 20px rgba(99, 102, 241, 0.2)",
};

const edgeStyles = {
  stroke: "#6366f1",
  strokeWidth: 2,
};

export default function KnowledgeGraph() {
  const { nodes, edges } = useNexusStore();

  const formattedNodes = React.useMemo(() => {
    return (nodes || []).map((node) => ({
      ...node,
      style: { ...nodeStyles, ...node.style },
    }));
  }, [nodes]);

  const formattedEdges = React.useMemo(() => {
    return (edges || []).map((edge) => ({
      ...edge,
      style: edgeStyles,
      animated: true,
      labelBgStyle: { fill: "#111122", fillOpacity: 0.8 },
      labelStyle: { fill: "#a5b4fc", fontSize: 10 },
    }));
  }, [edges]);

  return (
    <div className="w-full h-full">
      <ReactFlow
        nodes={formattedNodes}
        edges={formattedEdges}
        fitView
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#ffffff" opacity={0.05} gap={20} />
        <Controls
          className="!bg-[#1a1a3a] !border-white/10 !rounded-lg overflow-hidden"
          showInteractive={false}
        />
        <MiniMap
          className="!bg-[#1a1a3a] !border-white/10 !rounded-xl"
          nodeStrokeColor="#6366f1"
          nodeColor="#1a1a3a"
          maskColor="rgba(6,6,16,0.7)"
        />
      </ReactFlow>
    </div>
  );
}
