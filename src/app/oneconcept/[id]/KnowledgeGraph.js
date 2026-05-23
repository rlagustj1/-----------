"use client";

import React, { useCallback, useMemo } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
} from "reactflow";
import "reactflow/dist/style.css";

const NODE_COLORS = {
  core: { bg: "rgb(var(--mdui-color-primary-container))", border: "rgb(var(--mdui-color-primary))", text: "rgb(var(--mdui-color-on-primary-container))" },
  sub: { bg: "rgb(var(--mdui-color-tertiary-container))", border: "rgb(var(--mdui-color-tertiary))", text: "rgb(var(--mdui-color-on-tertiary-container))" },
  prerequisite: { bg: "rgb(var(--mdui-color-secondary-container))", border: "rgb(var(--mdui-color-secondary))", text: "rgb(var(--mdui-color-on-secondary-container))" },
  example: { bg: "rgb(var(--mdui-color-surface-container-highest))", border: "rgb(var(--mdui-color-outline))", text: "rgb(var(--mdui-color-on-surface))" },
  application: { bg: "rgb(var(--mdui-color-error-container))", border: "rgb(var(--mdui-color-error))", text: "rgb(var(--mdui-color-on-error-container))" },
  formula: { bg: "rgb(var(--mdui-color-primary-container))", border: "rgb(var(--mdui-color-primary))", text: "rgb(var(--mdui-color-on-primary-container))" },
};

function CustomNode({ data }) {
  const colors = NODE_COLORS[data.type] || NODE_COLORS.sub;
  return (
    <div
      style={{
        padding: "16px",
        borderRadius: "16px",
        background: `rgba(var(--mdui-color-surface-container), 0.95)`,
        backdropFilter: "blur(8px)",
        border: `2px solid ${colors.border}`,
        boxShadow: `0 8px 32px rgba(var(--mdui-color-shadow), 0.1)`,
        minWidth: 120,
        maxWidth: 220,
        cursor: "pointer",
        transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-4px)";
        e.currentTarget.style.boxShadow = `0 12px 48px rgba(var(--mdui-color-shadow), 0.2)`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "none";
        e.currentTarget.style.boxShadow = `0 8px 32px rgba(var(--mdui-color-shadow), 0.1)`;
      }}
    >
      <div
        style={{
          fontSize: "0.65rem",
          textTransform: "uppercase",
          letterSpacing: "0.1em",
          fontWeight: 800,
          color: colors.border,
          marginBottom: 8,
          display: "flex",
          alignItems: "center",
          gap: "4px"
        }}
      >
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: colors.border }}></div>
        {data.type}
      </div>
      <div
        style={{
          fontSize: "0.9rem",
          fontWeight: 700,
          color: "rgb(var(--mdui-color-on-surface))",
          lineHeight: 1.4,
        }}
      >
        {data.label}
      </div>
      {data.description && (
        <div
          style={{
            fontSize: "0.75rem",
            color: "rgb(var(--mdui-color-on-surface-variant))",
            marginTop: 8,
            lineHeight: 1.5,
          }}
        >
          {data.description}
        </div>
      )}
    </div>
  );
}

const nodeTypes = { custom: CustomNode };

function arrangeNodes(rawNodes) {
  const coreNodes = rawNodes.filter((n) => n.type === "core");
  const otherNodes = rawNodes.filter((n) => n.type !== "core");
  const positioned = [];
  const cx = 400,
    cy = 300;

  coreNodes.forEach((n, i) => {
    positioned.push({
      id: n.id,
      type: "custom",
      position: { x: cx + i * 260, y: cy },
      data: { label: n.label, type: n.type, description: n.description },
    });
  });

  const radius = 300;
  otherNodes.forEach((n, i) => {
    const angle = (i / otherNodes.length) * Math.PI * 2 - Math.PI / 2;
    positioned.push({
      id: n.id,
      type: "custom",
      position: {
        x: cx + Math.cos(angle) * radius + (Math.random() * 60 - 30),
        y: cy + Math.sin(angle) * radius + (Math.random() * 60 - 30),
      },
      data: { label: n.label, type: n.type, description: n.description },
    });
  });
  return positioned;
}

export default function KnowledgeGraph({ graphData, onNodeClick }) {
  const initialNodes = useMemo(() => {
    if (!graphData?.nodes) return [];
    return arrangeNodes(graphData.nodes);
  }, [graphData]);

  const initialEdges = useMemo(() => {
    if (!graphData?.edges) return [];
    return graphData.edges.map((e, i) => ({
      id: `e-${i}`,
      source: e.source,
      target: e.target,
      label: e.relation?.replace(/_/g, " "),
      animated: true,
      style: { stroke: "rgb(var(--mdui-color-outline))", strokeWidth: 2 },
      labelStyle: { fill: "rgb(var(--mdui-color-on-surface-variant))", fontSize: 11, fontWeight: 600 },
      labelBgStyle: { fill: "rgba(var(--mdui-color-surface-container-high), 0.9)", fillOpacity: 1 },
      labelBgPadding: [8, 4],
      labelBgBorderRadius: 8,
    }));
  }, [graphData]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  React.useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  if (!graphData) return null;

  return (
    <div style={{ width: "100%", height: "100%", borderRadius: "16px", overflow: "hidden" }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={(_, node) => onNodeClick(node.data)}
        nodeTypes={nodeTypes}
        fitView
        proOptions={{ hideAttribution: true }}
        style={{ background: "transparent" }}
      >
        <Background color="rgba(var(--mdui-color-on-surface), 0.05)" gap={24} size={1.5} />
        <Controls
          style={{
            background: "rgba(var(--mdui-color-surface-container-highest), 0.9)",
            border: "1px solid rgba(var(--mdui-color-outline-variant), 0.5)",
            borderRadius: 12,
            overflow: "hidden",
            boxShadow: "0 4px 16px rgba(0,0,0,0.1)",
          }}
        />
        <MiniMap
          nodeColor={(n) => {
            const c = NODE_COLORS[n.data?.type];
            return c ? c.border : "rgb(var(--mdui-color-outline))";
          }}
          maskColor="rgba(var(--mdui-color-surface-container-low), 0.7)"
          style={{
            background: "rgba(var(--mdui-color-surface-container-high), 0.9)",
            border: "1px solid rgba(var(--mdui-color-outline-variant), 0.5)",
            borderRadius: 12,
            overflow: "hidden",
            boxShadow: "0 8px 24px rgba(0,0,0,0.15)",
          }}
        />
      </ReactFlow>
    </div>
  );
}
