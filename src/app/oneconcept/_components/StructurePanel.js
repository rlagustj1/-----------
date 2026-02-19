"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import {
  PanelHeader,
  PanelBody,
  PhaseBadge,
  ActionButton,
  EmptyState,
  fadeIn,
} from "./ConceptStyles";
import { Network, Link2, Brain, Loader } from "lucide-react";
import useConceptStore from "./ConceptStore";
import styled from "styled-components";

const KnowledgeGraph = dynamic(() => import("./KnowledgeGraph"), {
  ssr: false,
});

const LinkCard = styled.div`
  padding: 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  margin-bottom: 10px;
  animation: ${fadeIn} 0.4s ease both;
  animation-delay: ${(p) => (p.$i || 0) * 0.08}s;

  .lc-concepts {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
    flex-wrap: wrap;
  }

  .lc-pill {
    padding: 4px 10px;
    border-radius: 8px;
    font-size: 0.75rem;
    font-weight: 600;
  }

  .lc-current {
    background: rgba(108, 92, 231, 0.15);
    color: #a29bfe;
    border: 1px solid rgba(108, 92, 231, 0.25);
  }

  .lc-past {
    background: rgba(0, 206, 201, 0.1);
    color: #00cec9;
    border: 1px solid rgba(0, 206, 201, 0.2);
  }

  .lc-arrow {
    color: rgba(255, 255, 255, 0.2);
    font-size: 0.8rem;
  }

  .lc-relation {
    font-size: 0.72rem;
    font-weight: 600;
    color: #fdcb6e;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    margin-bottom: 4px;
  }

  .lc-explain {
    font-size: 0.82rem;
    color: rgba(255, 255, 255, 0.6);
    line-height: 1.6;
  }

  .lc-strength {
    margin-top: 6px;
    font-size: 0.68rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: ${(p) =>
      p.$str === "strong"
        ? "#00b894"
        : p.$str === "moderate"
          ? "#fdcb6e"
          : "rgba(255,255,255,0.3)"};
  }
`;

const TabBar = styled.div`
  display: flex;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  flex-shrink: 0;
`;

const TabBtn = styled.button`
  flex: 1;
  padding: 10px;
  background: ${(p) => (p.$active ? "rgba(108,92,231,0.1)" : "transparent")};
  border: none;
  border-bottom: 2px solid ${(p) => (p.$active ? "#a29bfe" : "transparent")};
  color: ${(p) => (p.$active ? "#a29bfe" : "rgba(255,255,255,0.35)")};
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: all 0.2s;

  &:hover {
    color: ${(p) => (p.$active ? "#a29bfe" : "rgba(255,255,255,0.6)")};
    background: rgba(255, 255, 255, 0.02);
  }
`;

export default function StructurePanel() {
  const {
    graphData,
    neuralLinks,
    setNeuralLinks,
    curation,
    isLoading,
    setIsLoading,
  } = useConceptStore();
  const [tab, setTab] = useState("graph");
  const [linkLoading, setLinkLoading] = useState(false);

  // Phase 5: Neural Linking
  const handleLink = async () => {
    if (linkLoading) return;
    setLinkLoading(true);
    // Load past sessions from localStorage
    const stored = JSON.parse(localStorage.getItem("concept_sessions") || "[]");
    if (stored.length === 0) {
      setNeuralLinks({
        links: [],
        insights: [
          "아직 이전 학습 세션이 없습니다. 더 많은 개념을 학습한 후 다시 시도해주세요.",
        ],
        suggestedNext: [],
      });
      setLinkLoading(false);
      return;
    }
    try {
      const res = await fetch("/api/concept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phase: "link",
          concept: curation?.concept || "",
          pastConcepts: stored.map((s) => ({
            name: s.concept,
            summary: s.definition || "",
          })),
        }),
      });
      const json = await res.json();
      if (json.data) setNeuralLinks(json.data);
    } catch (err) {
      console.error(err);
    }
    setLinkLoading(false);
  };

  // Save current session to localStorage when graph is generated
  React.useEffect(() => {
    if (graphData && curation) {
      const stored = JSON.parse(
        localStorage.getItem("concept_sessions") || "[]",
      );
      const exists = stored.some((s) => s.concept === curation.concept);
      if (!exists) {
        stored.push({
          concept: curation.concept,
          definition: curation.definition,
          date: new Date().toISOString(),
          nodeCount: graphData.nodes?.length || 0,
        });
        localStorage.setItem("concept_sessions", JSON.stringify(stored));
      }
    }
  }, [graphData, curation]);

  if (!graphData && !neuralLinks) {
    return (
      <>
        <PanelHeader>
          <h3>
            <Network size={14} /> Structure
          </h3>
        </PanelHeader>
        <EmptyState>
          <Network size={36} />
          <span>
            소크라테스 대화 후<br />
            지식 그래프가 여기에 생성됩니다
          </span>
          <div
            style={{
              fontSize: "0.72rem",
              color: "rgba(255,255,255,0.15)",
              marginTop: 8,
            }}
          >
            노드를 클릭하면 파인만 기법으로 검증 가능
          </div>
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <PanelHeader>
        <h3>
          <Network size={14} /> Structure
        </h3>
        {!neuralLinks && (
          <ActionButton onClick={handleLink} disabled={linkLoading}>
            {linkLoading ? (
              <Loader size={13} className="animate-spin" />
            ) : (
              <Link2 size={13} />
            )}
            {linkLoading ? "연결 중..." : "Neural Link"}
          </ActionButton>
        )}
      </PanelHeader>

      <TabBar>
        <TabBtn $active={tab === "graph"} onClick={() => setTab("graph")}>
          <Network size={13} /> 지식 그래프
        </TabBtn>
        <TabBtn $active={tab === "links"} onClick={() => setTab("links")}>
          <Link2 size={13} /> Neural Links
        </TabBtn>
      </TabBar>

      {tab === "graph" ? (
        <div style={{ flex: 1, position: "relative" }}>
          <KnowledgeGraph />
        </div>
      ) : (
        <PanelBody>
          {neuralLinks ? (
            <>
              {neuralLinks.links?.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <div
                    style={{
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      color: "rgba(255,255,255,0.35)",
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                      marginBottom: 10,
                    }}
                  >
                    개념 연결
                  </div>
                  {neuralLinks.links.map((link, i) => (
                    <LinkCard key={i} $i={i} $str={link.strength}>
                      <div className="lc-concepts">
                        <span className="lc-pill lc-current">
                          {link.currentConcept}
                        </span>
                        <span className="lc-arrow">⟷</span>
                        <span className="lc-pill lc-past">
                          {link.pastConcept}
                        </span>
                      </div>
                      <div className="lc-relation">{link.relationship}</div>
                      <div className="lc-explain">{link.explanation}</div>
                      <div className="lc-strength">{link.strength}</div>
                    </LinkCard>
                  ))}
                </div>
              )}

              {neuralLinks.insights?.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <div
                    style={{
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      color: "#a29bfe",
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                      marginBottom: 8,
                    }}
                  >
                    💡 인사이트
                  </div>
                  {neuralLinks.insights.map((ins, i) => (
                    <div
                      key={i}
                      style={{
                        fontSize: "0.82rem",
                        color: "rgba(255,255,255,0.6)",
                        padding: "4px 0",
                        lineHeight: 1.6,
                      }}
                    >
                      • {ins}
                    </div>
                  ))}
                </div>
              )}

              {neuralLinks.suggestedNext?.length > 0 && (
                <div>
                  <div
                    style={{
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      color: "#00cec9",
                      textTransform: "uppercase",
                      letterSpacing: "0.08em",
                      marginBottom: 8,
                    }}
                  >
                    🚀 다음 학습 추천
                  </div>
                  {neuralLinks.suggestedNext.map((s, i) => (
                    <div
                      key={i}
                      style={{
                        fontSize: "0.82rem",
                        color: "rgba(255,255,255,0.6)",
                        padding: "4px 0",
                      }}
                    >
                      • {s}
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <EmptyState>
              <Link2 size={28} />
              <span>
                Neural Link 버튼을 눌러
                <br />
                과거 학습과 연결하세요
              </span>
            </EmptyState>
          )}
        </PanelBody>
      )}
    </>
  );
}
