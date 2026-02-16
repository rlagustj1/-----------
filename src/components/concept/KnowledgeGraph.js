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
import useConceptStore from "./ConceptStore";

const NODE_COLORS = {
    core: { bg: "linear-gradient(135deg, #6c5ce7, #a29bfe)", border: "#6c5ce7" },
    sub: { bg: "linear-gradient(135deg, #00cec9, #81ecec)", border: "#00cec9" },
    prerequisite: { bg: "linear-gradient(135deg, #fdcb6e, #ffeaa7)", border: "#fdcb6e" },
    example: { bg: "linear-gradient(135deg, #55efc4, #00b894)", border: "#00b894" },
    application: { bg: "linear-gradient(135deg, #fd79a8, #e84393)", border: "#e84393" },
    formula: { bg: "linear-gradient(135deg, #74b9ff, #0984e3)", border: "#0984e3" },
};

function CustomNode({ data }) {
    const colors = NODE_COLORS[data.type] || NODE_COLORS.sub;
    return (
        <div
            style={{
                padding: "12px 18px",
                borderRadius: 14,
                background: "rgba(15,15,30,0.92)",
                border: `2px solid ${colors.border}`,
                boxShadow: `0 4px 20px ${colors.border}33`,
                minWidth: 100,
                maxWidth: 200,
                cursor: "pointer",
            }}
        >
            <div
                style={{
                    fontSize: "0.6rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.1em",
                    fontWeight: 700,
                    color: colors.border,
                    marginBottom: 4,
                }}
            >
                {data.type}
            </div>
            <div
                style={{
                    fontSize: "0.82rem",
                    fontWeight: 600,
                    color: "#fff",
                    lineHeight: 1.3,
                }}
            >
                {data.label}
            </div>
            {data.description && (
                <div
                    style={{
                        fontSize: "0.7rem",
                        color: "rgba(255,255,255,0.4)",
                        marginTop: 4,
                        lineHeight: 1.4,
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
    // Simple force-directed-like layout
    const coreNodes = rawNodes.filter((n) => n.type === "core");
    const otherNodes = rawNodes.filter((n) => n.type !== "core");

    const positioned = [];
    const cx = 400,
        cy = 300;

    coreNodes.forEach((n, i) => {
        positioned.push({
            id: n.id,
            type: "custom",
            position: { x: cx + i * 220, y: cy },
            data: { label: n.label, type: n.type, description: n.description },
        });
    });

    const radius = 260;
    otherNodes.forEach((n, i) => {
        const angle = (i / otherNodes.length) * Math.PI * 2 - Math.PI / 2;
        positioned.push({
            id: n.id,
            type: "custom",
            position: {
                x: cx + Math.cos(angle) * radius + (Math.random() * 40 - 20),
                y: cy + Math.sin(angle) * radius + (Math.random() * 40 - 20),
            },
            data: { label: n.label, type: n.type, description: n.description },
        });
    });

    return positioned;
}

export default function KnowledgeGraph() {
    const graphData = useConceptStore((s) => s.graphData);
    const setFeynmanNode = useConceptStore((s) => s.setFeynmanNode);
    const setPhase = useConceptStore((s) => s.setPhase);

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
            style: { stroke: "#a29bfe", strokeWidth: 1.5 },
            labelStyle: { fill: "rgba(255,255,255,0.4)", fontSize: 10 },
            labelBgStyle: { fill: "rgba(15,15,30,0.85)", fillOpacity: 0.85 },
            labelBgPadding: [6, 4],
            labelBgBorderRadius: 4,
        }));
    }, [graphData]);

    const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
    const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

    React.useEffect(() => {
        setNodes(initialNodes);
        setEdges(initialEdges);
    }, [initialNodes, initialEdges, setNodes, setEdges]);

    const onNodeClick = useCallback(
        (_, node) => {
            setFeynmanNode(node.data);
            setPhase("feynman");
        },
        [setFeynmanNode, setPhase]
    );

    if (!graphData) return null;

    return (
        <div style={{ width: "100%", height: "100%" }}>
            <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onNodeClick={onNodeClick}
                nodeTypes={nodeTypes}
                fitView
                proOptions={{ hideAttribution: true }}
                style={{ background: "transparent" }}
            >
                <Background
                    color="rgba(255,255,255,0.03)"
                    gap={24}
                    size={1}
                />
                <Controls
                    style={{
                        background: "rgba(15,15,30,0.9)",
                        border: "1px solid rgba(255,255,255,0.08)",
                        borderRadius: 10,
                    }}
                />
                <MiniMap
                    nodeColor={(n) => {
                        const c = NODE_COLORS[n.data?.type];
                        return c ? c.border : "#a29bfe";
                    }}
                    maskColor="rgba(6,6,16,0.85)"
                    style={{
                        background: "rgba(15,15,30,0.9)",
                        border: "1px solid rgba(255,255,255,0.08)",
                        borderRadius: 10,
                    }}
                />
            </ReactFlow>
        </div>
    );
}
