"use client";

import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import { useParams, useRouter } from "next/navigation";
import styled, { keyframes, css } from "styled-components";
import dynamic from "next/dynamic";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import { useAppContent } from "@/components/provider/AppContext";
import { snackbar } from "mdui/functions/snackbar.js";
import { confirm } from "mdui/functions/confirm.js";
import { alert } from "mdui/functions/alert.js";

// -- mdui components --
import "mdui/components/layout.js";
import "mdui/components/layout-item.js";
import "mdui/components/layout-main.js";
import "mdui/components/top-app-bar.js";
import "mdui/components/top-app-bar-title.js";
import "mdui/components/button.js";
import "mdui/components/button-icon.js";
import "mdui/components/tabs.js";
import "mdui/components/tab.js";
import "mdui/components/tab-panel.js";
import "mdui/components/card.js";
import "mdui/components/text-field.js";
import "mdui/components/linear-progress.js";
import "mdui/components/circular-progress.js";
import "mdui/components/chip.js";
import "mdui/components/list.js";
import "mdui/components/list-item.js";
import "mdui/components/list-subheader.js";
import "mdui/components/divider.js";
import "mdui/components/icon.js";
import "mdui/components/tooltip.js";

// -- Actions --
import {
  getConceptSessionById,
  saveConceptSession,
  getConceptSessions,
  deleteConceptSession,
  getPastConcepts,
} from "../_actions/concept";
import {
  curateConceptAction,
  structureKnowledgeAction,
  feynmanReviewAction,
} from "@/actions/concept";

// -- Dynamic Components --
const KnowledgeGraph = dynamic(() => import("./KnowledgeGraph"), {
  ssr: false,
});

const typeIcons = {
  video: (
    <mdui-icon
      name="videocam--outlined"
      style={{ fontSize: "14px" }}
    ></mdui-icon>
  ),
  article: (
    <mdui-icon
      name="description--outlined"
      style={{ fontSize: "14px" }}
    ></mdui-icon>
  ),
  paper: (
    <mdui-icon
      name="article--outlined"
      style={{ fontSize: "14px" }}
    ></mdui-icon>
  ),
};

/* ── Main Session Page ─────────────────────── */
export default function ConceptSessionPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAppContent();
  const chatEndRef = useRef(null);
  const chatAreaRef = useRef(null);

  // -- States --
  const [phase, setPhase] = useState("idle");
  const [conceptInput, setConceptInput] = useState("");
  const [curation, setCuration] = useState(null);
  const [messages, setMessages] = useState([]);
  const [graphData, setGraphData] = useState(null);
  const [feynmanNode, setFeynmanNode] = useState(null);
  const [feynmanResult, setFeynmanResult] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [chatLoading, setChatLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState(null);

  // UI Local States
  const [inputVal, setInputVal] = useState("");
  const [feynmanText, setFeynmanText] = useState("");
  const [leftTab, setLeftTab] = useState("source"); // "source" or "structure"
  const [showGraphHint, setShowGraphHint] = useState(false);
  const [graphHintDismissed, setGraphHintDismissed] = useState(false);

  // -- Logic Helpers --
  const getSessionData = useCallback(() => {
    if (!curation) return null;
    return {
      id: currentSessionId,
      concept: curation.concept || conceptInput || "Untitled",
      definition: curation.definition || "",
      messageCount: messages.length,
      hasGraph: !!graphData,
      snapshot: {
        conceptInput,
        curation,
        messages,
        graphData,
        feynmanNode,
        feynmanResult,
      },
    };
  }, [
    currentSessionId,
    curation,
    conceptInput,
    messages,
    graphData,
    feynmanNode,
    feynmanResult,
  ]);

  const loadSessionData = useCallback((session) => {
    if (!session?.snapshot) return;
    const { snapshot } = session;
    setPhase(snapshot.curation ? "exploring" : "idle");
    setConceptInput(snapshot.conceptInput || "");
    setCuration(snapshot.curation);
    setMessages(snapshot.messages || []);
    setGraphData(snapshot.graphData || null);
    setFeynmanNode(snapshot.feynmanNode || null);
    setFeynmanResult(snapshot.feynmanResult || null);
    setCurrentSessionId(session.id);
  }, []);

  // -- Initial Fetch --
  useEffect(() => {
    async function init() {
      if (!user?.id || !id) return;
      try {
        const { data } = await getConceptSessionById(id);
        if (data) {
          loadSessionData(data);
          setIsReady(true);
          setIsLoading(false);
        } else {
          router.push("/oneconcept");
        }
      } catch (err) {
        router.push("/oneconcept");
      }
    }
    init();
  }, [id, user, loadSessionData, router]);

  useEffect(() => {
    const el = chatAreaRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [messages, chatLoading]);

  // -- Graph hint notification --
  useEffect(() => {
    if (
      messages.length >= 12 &&
      !graphData &&
      !graphHintDismissed &&
      phase === "exploring"
    ) {
      const timer = setTimeout(() => setShowGraphHint(true), 600);
      return () => clearTimeout(timer);
    } else {
      setShowGraphHint(false);
    }
  }, [messages.length, graphData, graphHintDismissed, phase]);

  // -- Handlers --
  const handleCurate = useCallback(
    async (targetConcept) => {
      if (!targetConcept) return;
      setIsLoading(true);
      setPhase("curating");
      try {
        const { data } = await curateConceptAction(targetConcept);
        if (data) {
          setCuration(data);
          const firstMsg = {
            role: "assistant",
            content: `📚 "${targetConcept}" 학습 준비가 되었습니다!\n왼쪽에서 내용을 확인하고 질문해주세요.`,
          };
          setMessages([firstMsg]);
          setPhase("exploring");
          if (user?.id)
            saveConceptSession({
              id,
              concept: targetConcept,
              snapshot: {
                conceptInput: targetConcept,
                curation: data,
                messages: [firstMsg],
              },
            });
        }
      } catch (err) {
        setPhase("idle");
      }
      setIsLoading(false);
    },
    [id, user],
  );

  useEffect(() => {
    if (isReady && conceptInput && !curation && phase === "idle") {
      const timer = setTimeout(() => {
        handleCurate(conceptInput);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isReady, conceptInput, curation, phase, handleCurate]);

  const submitMessage = async (text) => {
    if (!text?.trim() || chatLoading) return;
    const userMsg = { role: "user", content: text.trim() };
    const newMessages = [...messages, userMsg];
    // Optimistically add user message + empty assistant placeholder
    setMessages([...newMessages, { role: "assistant", content: "" }]);
    setInputVal("");
    setChatLoading(true);

    let accumulated = "";

    try {
      const res = await fetch("/api/concept/chat-stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "스트리밍 요청 실패");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const jsonStr = trimmed.slice(5).trim();
          if (jsonStr === "[DONE]") break;

          try {
            const evt = JSON.parse(jsonStr);
            if (evt.error) throw new Error(evt.error);
            if (typeof evt.token === "string") {
              accumulated += evt.token;
              // Update the last (assistant placeholder) message in real-time
              setMessages((prev) => {
                const updated = [...prev];
                updated[updated.length - 1] = {
                  role: "assistant",
                  content: accumulated,
                };
                return updated;
              });
            }
          } catch (parseErr) {
            console.warn("SSE parse error:", parseErr);
          }
        }
      }

      // Persist final messages after streaming completes
      if (accumulated && user?.id) {
        const finalMessages = [
          ...newMessages,
          { role: "assistant", content: accumulated },
        ];
        const snapshot = getSessionData();
        if (snapshot) {
          snapshot.snapshot.messages = finalMessages;
          saveConceptSession(snapshot);
        }
      }
    } catch (err) {
      console.error(err);
      // Remove the empty placeholder on error
      setMessages((prev) => {
        const updated = [...prev];
        if (
          updated[updated.length - 1]?.role === "assistant" &&
          !updated[updated.length - 1].content
        ) {
          updated.pop();
        }
        return updated;
      });
      snackbar({ message: "응답을 받아오는 중 오류가 발생했습니다." });
    }

    setChatLoading(false);
  };

  const handleStructure = async () => {
    if (isLoading || messages.length < 3) return;
    setIsLoading(true);
    setPhase("structuring");
    try {
      const { data } = await structureKnowledgeAction(messages);
      if (data) {
        setGraphData(data);
        const newMsg = {
          role: "assistant",
          content: "🗺️ 대화를 분석하여 지식 그래프를 완성했습니다!",
        };
        const finalMsgs = [...messages, newMsg];
        setMessages(finalMsgs);
        setPhase("exploring");
        if (user?.id) {
          const snapshot = getSessionData();
          if (snapshot) {
            snapshot.snapshot.graphData = data;
            snapshot.snapshot.messages = finalMsgs;
            saveConceptSession(snapshot);
          }
        }
        setLeftTab("structure"); // 자동으로 그래프 탭으로 이동
      }
    } catch (err) {
      setPhase("exploring");
    }
    setIsLoading(false);
  };

  const handleFeynman = async () => {
    if (!feynmanText.trim() || isLoading) return;
    setIsLoading(true);
    try {
      const { data } = await feynmanReviewAction(
        feynmanNode?.label,
        feynmanText.trim(),
      );
      if (data) {
        setFeynmanResult(data);
        if (user?.id) {
          const snapshot = getSessionData();
          if (snapshot) {
            snapshot.snapshot.feynmanResult = data;
            saveConceptSession(snapshot);
          }
        }
      }
    } catch (err) {
      console.error(err);
    }
    setIsLoading(false);
  };

  const handleSave = async () => {
    if (!user?.id) return;
    const snapshot = getSessionData();
    if (snapshot) {
      try {
        await saveConceptSession(snapshot);
        snackbar({ message: "세션이 안전하게 저장되었습니다" });
      } catch (err) {
        alert({
          headline: "오류",
          description: "저장에 실패했습니다: " + err.message,
          confirmText: "확인",
        });
      }
    }
  };

  const handleResourceClick = (res, e) => {
    if (e && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      submitMessage(`📌 [${res.title}] 자료를 기반으로 더 자세히 알고 싶어요.`);
      return;
    }
    const q = encodeURIComponent(res.title);
    const url =
      res.type === "video"
        ? `https://youtube.com/results?search_query=${q}`
        : res.type === "paper"
          ? `https://dbpia.co.kr/search/topSearch?query=${q}`
          : `https://google.com/search?q=${q}`;
    window.open(url, "_blank");
  };

  const isLoadingOverlay =
    !isReady || phase === "curating" || phase === "structuring";

  if (!isReady) return null;

  return (
    <div
      style={{
        height: "calc(100vh - 64px)",
        overflow: "hidden",
        background: "rgb(var(--mdui-color-background))",
        padding: "0 32px",
        paddingTop: 8,
      }}
    >
      <mdui-layout style={{ height: "100%" }}>
        <mdui-top-app-bar
          variant="center-aligned"
          style={{
            background: "transparent",
            borderBottom: "1px solid rgb(var(--mdui-color-outline-variant))",
          }}
        >
          <mdui-button-icon
            icon="arrow_back--outlined"
            onClick={() => router.push("/oneconcept")}
          ></mdui-button-icon>
          <mdui-top-app-bar-title
            style={{ fontWeight: 900, letterSpacing: "-0.02em" }}
          >
            {curation?.concept || "Loading..."}
          </mdui-top-app-bar-title>
          <div style={{ flexGrow: 1 }}></div>
          <mdui-tooltip content="현재 세션을 저장합니다">
            <mdui-button
              variant="tonal"
              icon="save--outlined"
              onClick={handleSave}
            >
              저장
            </mdui-button>
          </mdui-tooltip>
        </mdui-top-app-bar>

        <mdui-layout-main
          style={{
            padding: "20px",
            display: "flex",
            gap: "20px",
            boxSizing: "border-box",
            height: "100%",
          }}
        >
          {/* ── [LEFT COLUMN: Integration] ── */}
          <mdui-card
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              borderRadius: "24px",
              background: "rgb(var(--mdui-color-surface-container-low))",
              boxShadow: "0 8px 32px rgba(0,0,0,0.2)",
              border: "1px solid rgba(255,255,255,0.05)",
            }}
          >
            <mdui-tabs
              value={leftTab}
              onChange={(e) => setLeftTab(e.target.value)}
              style={{
                background: "rgb(var(--mdui-color-surface-container))",
                flexShrink: 0,
                borderBottom: "1px solid rgb(var(--mdui-color-outline-variant))",
              }}
            >
              <mdui-tab value="source">
                <mdui-icon name="menu_book--outlined" slot="icon"></mdui-icon>
                Source
              </mdui-tab>
              <mdui-tab value="structure">
                <mdui-icon name="schema--outlined" slot="icon"></mdui-icon>
                Structure
              </mdui-tab>
            </mdui-tabs>

            <div style={{ flex: 1, overflowY: "auto", padding: "24px" }}>
              {leftTab === "source" ? (
                <>
                  {!curation ? (
                    <EmptyState>
                      <mdui-icon
                        name="auto_awesome--outlined"
                        style={{ fontSize: "48px", marginBottom: "16px" }}
                      ></mdui-icon>
                      <span>학습 큐레이션을 준비하고 있습니다...</span>
                    </EmptyState>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column" }}>
                      {/* Definition */}
                      <section style={{ marginBottom: "32px" }}>
                        <div
                          style={{
                            fontSize: "0.75rem",
                            color: "rgb(var(--mdui-color-primary))",
                            fontWeight: 800,
                            textTransform: "uppercase",
                            letterSpacing: "0.1em",
                            marginBottom: "12px",
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                          }}
                        >
                          <mdui-icon
                            name="lightbulb--outlined"
                            style={{ fontSize: "16px" }}
                          ></mdui-icon>
                          정의
                        </div>
                        <div
                          style={{
                            fontSize: "1.1rem",
                            color: "rgb(var(--mdui-color-on-surface))",
                            lineHeight: 1.7,
                            fontWeight: 500,
                            background:
                              "rgb(var(--mdui-color-surface-container-high))",
                            padding: "20px",
                            borderRadius: "16px",
                            borderLeft: "4px solid rgb(var(--mdui-color-primary))",
                          }}
                        >
                          {curation.definition}
                        </div>
                      </section>

                      {/* Prerequisites */}
                      {curation.prerequisites?.length > 0 && (
                        <section style={{ marginBottom: "32px" }}>
                          <div
                            style={{
                              fontSize: "0.75rem",
                              color: "rgb(var(--mdui-color-on-surface-variant))",
                              fontWeight: 700,
                              marginBottom: "12px",
                              display: "flex",
                              alignItems: "center",
                              gap: "6px",
                            }}
                          >
                            <mdui-icon
                              name="account_tree--outlined"
                              style={{ fontSize: "16px" }}
                            ></mdui-icon>
                            선수 지식
                          </div>
                          <div
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              gap: "8px",
                            }}
                          >
                            {curation.prerequisites.map((p, i) => (
                              <mdui-chip
                                key={i}
                                onClick={() =>
                                  router.push(
                                    `/oneconcept?q=${encodeURIComponent(p)}`,
                                  )
                                }
                                selectable
                                variant="elevated"
                              >
                                {p}
                              </mdui-chip>
                            ))}
                          </div>
                        </section>
                      )}

                      {/* Roadmap */}
                      {curation.roadmap?.length > 0 && (
                        <section style={{ marginBottom: "32px" }}>
                          <div
                            style={{
                              fontSize: "0.75rem",
                              color: "rgb(var(--mdui-color-on-surface-variant))",
                              fontWeight: 700,
                              marginBottom: "16px",
                              display: "flex",
                              alignItems: "center",
                              gap: "6px",
                            }}
                          >
                            <mdui-icon
                              name="map--outlined"
                              style={{ fontSize: "16px" }}
                            ></mdui-icon>
                            학습 로드맵
                          </div>
                          <mdui-list
                            style={{
                              background:
                                "rgb(var(--mdui-color-surface-container-high))",
                              borderRadius: "16px",
                              padding: "8px",
                              boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                            }}
                          >
                            {curation.roadmap.map((step, i) => (
                              <React.Fragment key={i}>
                                <mdui-list-item
                                  description={step.description}
                                  style={{ borderRadius: "12px" }}
                                >
                                  <div
                                    slot="icon"
                                    style={{
                                      width: "32px",
                                      height: "32px",
                                      borderRadius: "8px",
                                      background:
                                        "rgb(var(--mdui-color-primary))",
                                      color:
                                        "rgb(var(--mdui-color-on-primary))",
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      fontWeight: 800,
                                      fontSize: "0.8rem",
                                      boxShadow:
                                        "inset 0 0 0 1px rgba(255,255,255,0.1)",
                                    }}
                                  >
                                    {i + 1}
                                  </div>
                                  <span style={{ fontWeight: 600 }}>
                                    {step.title}
                                  </span>
                                </mdui-list-item>
                                {i < curation.roadmap.length - 1 && (
                                  <mdui-divider inset></mdui-divider>
                                )}
                              </React.Fragment>
                            ))}
                          </mdui-list>
                        </section>
                      )}

                      {/* Resources */}
                      {curation.resources?.length > 0 && (
                        <section>
                          <div
                            style={{
                              fontSize: "0.75rem",
                              color: "rgb(var(--mdui-color-on-surface-variant))",
                              fontWeight: 700,
                              marginBottom: "16px",
                              display: "flex",
                              alignItems: "center",
                              gap: "6px",
                            }}
                          >
                            <mdui-icon
                              name="library_books--outlined"
                              style={{ fontSize: "16px" }}
                            ></mdui-icon>
                            추천 학습 자료
                          </div>
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              gap: "12px",
                            }}
                          >
                            {curation.resources.map((res, i) => (
                              <ResourceCard
                                key={i}
                                $type={res.type}
                                onClick={(e) => handleResourceClick(res, e)}
                              >
                                <div className="rc-type">
                                  {typeIcons[res.type]} {res.type}
                                </div>
                                <div className="rc-title">{res.title}</div>
                                <div className="rc-guide">{res.guide}</div>
                              </ResourceCard>
                            ))}
                          </div>
                        </section>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div style={{ height: "100%", position: "relative" }}>
                  {!graphData ? (
                    <EmptyState>
                      <mdui-icon
                        name="schema--outlined"
                        style={{ fontSize: "48px", marginBottom: "16px" }}
                      ></mdui-icon>
                      <span style={{ fontWeight: 600 }}>
                        지식 구조가 아직 없습니다
                      </span>
                      <p
                        style={{
                          fontSize: "0.85rem",
                          color: "rgb(var(--mdui-color-on-surface-variant))",
                          marginTop: "8px",
                          marginBottom: "24px",
                          maxWidth: "280px",
                        }}
                      >
                        소크라테스 대화를 통해 지식의 연결 고리를 만들어보세요.
                        최소 3개 이상의 메시지가 필요합니다.
                      </p>
                      <mdui-button
                        variant="tonal"
                        icon="schema--outlined"
                        onClick={handleStructure}
                        disabled={isLoading || messages.length < 3}
                      >
                        지식 구조화 시작
                      </mdui-button>
                    </EmptyState>
                  ) : (
                    <div
                      style={{
                        height: "100%",
                        display: "flex",
                        flexDirection: "column",
                      }}
                    >
                      <div
                        style={{
                          paddingBottom: "16px",
                          display: "flex",
                          justifyContent: "flex-end",
                          position: "absolute",
                          right: 16,
                          top: 16,
                          zIndex: 10,
                        }}
                      >
                        <mdui-button
                          variant="tonal"
                          icon="refresh--outlined"
                          onClick={handleStructure}
                          disabled={isLoading || messages.length < 3}
                          style={{
                            backdropFilter: "blur(10px)",
                            background:
                              "rgb(var(--mdui-color-surface-container))",
                          }}
                        >
                          구조 업데이트
                        </mdui-button>
                      </div>
                      <div style={{ flex: 1, position: "relative" }}>
                        <KnowledgeGraph
                          graphData={graphData}
                          onNodeClick={(node) => {
                            setFeynmanNode(node);
                            setPhase("feynman");
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </mdui-card>

          {/* ── [RIGHT COLUMN: AI Intelligence] ── */}
          <mdui-card
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              borderRadius: "24px",
              background: "rgb(var(--mdui-color-surface-container-low))",
              boxShadow: "0 8px 32px rgba(0,0,0,0.2)",
              border: "1px solid rgba(255,255,255,0.05)",
            }}
          >
            {phase === "feynman" && feynmanNode ? (
              <>
                <div
                  style={{
                    padding: "16px 24px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    background: "rgb(var(--mdui-color-surface-container))",
                    borderBottom: "1px solid rgb(var(--mdui-color-outline-variant))",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                    }}
                  >
                    <mdui-icon
                      name="psychology--outlined"
                      style={{ color: "rgb(var(--mdui-color-primary))" }}
                    ></mdui-icon>
                    <span style={{ fontWeight: 700, fontSize: "0.9rem" }}>
                      Feynman Analysis
                    </span>
                  </div>

                  <mdui-button
                    variant="text"
                    icon="arrow_back--outlined"
                    onClick={() => {
                      setPhase("exploring");
                      setFeynmanNode(null);
                      setFeynmanResult(null);
                    }}
                  >
                    돌아가기
                  </mdui-button>
                </div>

                <div style={{ flex: 1, overflowY: "auto", padding: "32px" }}>
                  {!feynmanResult ? (
                    <div style={{ maxWidth: "500px", margin: "0 auto" }}>
                      <div
                        style={{ marginBottom: "32px", textAlign: "center" }}
                      >
                        <div
                          style={{
                            fontSize: "1.6rem",
                            fontWeight: 900,
                            color: "rgb(var(--mdui-color-on-surface))",
                            marginBottom: "12px",
                          }}
                        >
                          &quot;{feynmanNode.label}&quot;
                        </div>
                        <p
                          style={{
                            color: "rgb(var(--mdui-color-on-surface-variant))",
                            fontSize: "0.95rem",
                            lineHeight: 1.6,
                          }}
                        >
                          이 개념을 당신의 언어로 쉽게 설명해보세요.
                          <br />
                          AI가 이해의 깊이를 심층 분석합니다.
                        </p>
                      </div>

                      <mdui-text-field
                        rows={6}
                        autosize
                        variant="outlined"
                        placeholder="이 개념은 사실..."
                        value={feynmanText}
                        onInput={(e) => setFeynmanText(e.target.value)}
                        style={{ width: "100%", marginBottom: "20px" }}
                      ></mdui-text-field>

                      <mdui-button
                        full-width
                        style={{ height: "56px", borderRadius: "16px" }}
                        onClick={handleFeynman}
                        disabled={isLoading || !feynmanText.trim()}
                        loading={isLoading}
                        icon="analytics--outlined"
                      >
                        분석 시작
                      </mdui-button>
                    </div>
                  ) : (
                    <div style={{ maxWidth: "500px", margin: "0 auto" }}>
                      <ScoreCircle $score={feynmanResult.score || 0}>
                        <span>{feynmanResult.score}</span>
                      </ScoreCircle>
                      <div
                        style={{
                          textAlign: "center",
                          fontSize: "1.2rem",
                          fontWeight: 800,
                          color: "rgb(var(--mdui-color-on-surface))",
                          marginBottom: "32px",
                        }}
                      >
                        {feynmanResult.verdict}
                      </div>

                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "16px",
                        }}
                      >
                        {feynmanResult.misconceptions?.map((m, i) => (
                          <MisconceptionCard key={i}>
                            <div className="mc-claim">
                              <mdui-icon
                                name="close--outlined"
                                style={{
                                  fontSize: "18px",
                                  verticalAlign: "middle",
                                }}
                              ></mdui-icon>{" "}
                              {m.claim}
                            </div>
                            <div className="mc-fix">
                              <mdui-icon
                                name="check--outlined"
                                style={{
                                  fontSize: "18px",
                                  verticalAlign: "middle",
                                }}
                              ></mdui-icon>{" "}
                              {m.correction}
                            </div>
                          </MisconceptionCard>
                        ))}

                        {feynmanResult.feedback && (
                          <mdui-card
                            variant="outlined"
                            style={{
                              padding: "20px",
                              background:
                                "rgb(var(--mdui-color-surface-container-highest))",
                              borderRadius: "16px",
                              fontSize: "0.95rem",
                              lineHeight: 1.7,
                            }}
                          >
                            {feynmanResult.feedback}
                          </mdui-card>
                        )}
                      </div>

                      <mdui-button
                        variant="tonal"
                        icon="refresh--outlined"
                        full-width
                        style={{ marginTop: "32px", height: "48px" }}
                        onClick={() => {
                          setFeynmanResult(null);
                          setFeynmanText("");
                        }}
                      >
                        다시 도전하기
                      </mdui-button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <div
                  style={{
                    padding: "16px 24px",
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    background: "rgb(var(--mdui-color-surface-container))",
                    borderBottom: "1px solid rgb(var(--mdui-color-outline-variant))",
                    flexShrink: 0,
                  }}
                >
                  <mdui-icon
                    name="chat--outlined"
                    style={{ color: "rgb(var(--mdui-color-primary))" }}
                  ></mdui-icon>
                  <span style={{ fontWeight: 700, fontSize: "0.9rem" }}>
                    Socratic Chat
                  </span>
                </div>

                <ChatArea ref={chatAreaRef}>
                  {messages.map((msg, i) => {
                    const isStreamingPlaceholder =
                      chatLoading &&
                      i === messages.length - 1 &&
                      msg.role === "assistant" &&
                      !msg.content;
                    return (
                      <ChatBubble key={i} $role={msg.role}>
                        {isStreamingPlaceholder ? (
                          <TypingDots>
                            <span />
                            <span />
                            <span />
                          </TypingDots>
                        ) : (
                          <ReactMarkdown
                            remarkPlugins={[remarkMath]}
                            rehypePlugins={[rehypeKatex]}
                          >
                            {msg.content}
                          </ReactMarkdown>
                        )}
                      </ChatBubble>
                    );
                  })}
                  <div ref={chatEndRef} />
                </ChatArea>

                {/* ── Graph Ready Notification ── */}
                {showGraphHint && (
                  <GraphHintBanner>
                    <div className="hint-icon-wrap">
                      <mdui-icon name="schema--outlined"></mdui-icon>
                    </div>
                    <div className="hint-body">
                      <div className="hint-title">
                        <mdui-icon
                          name="auto_awesome--outlined"
                          style={{ fontSize: "16px" }}
                        ></mdui-icon>
                        지식 그래프를 생성할 수 있습니다
                      </div>
                      <div className="hint-desc">
                        충분한 대화가 쌓였습니다. 클릭하여 개념 간의 연결을
                        시각화해보세요.
                      </div>
                    </div>
                    <div className="hint-actions">
                      <mdui-button
                        variant="filled"
                        icon="schema--outlined"
                        onClick={() => {
                          setGraphHintDismissed(true);
                          setShowGraphHint(false);
                          handleStructure();
                        }}
                        disabled={isLoading}
                      >
                        그래프 생성
                      </mdui-button>
                      <mdui-button-icon
                        icon="close--outlined"
                        onClick={() => {
                          setGraphHintDismissed(true);
                          setShowGraphHint(false);
                        }}
                      ></mdui-button-icon>
                    </div>
                  </GraphHintBanner>
                )}

                <div
                  style={{
                    padding: "16px 20px",
                    background: "rgb(var(--mdui-color-surface-container))",
                    borderTop: "1px solid rgb(var(--mdui-color-outline-variant))",
                  }}
                >
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      submitMessage(inputVal);
                    }}
                    style={{ display: "flex", gap: "12px", alignItems: "end" }}
                  >
                    <mdui-text-field
                      style={{ flex: 1 }}
                      placeholder="무엇이든 물어보세요..."
                      value={inputVal}
                      onInput={(e) => setInputVal(e.target.value)}
                      autosize
                      max-rows={4}
                      variant="outlined"
                    ></mdui-text-field>
                    <mdui-button-icon
                      type="submit"
                      icon="send--outlined"
                      variant="filled"
                      disabled={chatLoading || !inputVal.trim()}
                      style={{ marginBottom: "4px" }}
                    ></mdui-button-icon>
                  </form>
                </div>
              </>
            )}
          </mdui-card>
        </mdui-layout-main>
      </mdui-layout>

      {/* ── [Overlay Loading] ── */}
      {isLoadingOverlay && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "rgba(0, 0, 0, 0.5)",
            backdropFilter: "blur(12px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "24px",
              padding: "40px 60px",
              borderRadius: "32px",
              background: "rgb(var(--mdui-color-surface-container-high))",
              border: "1px solid rgb(var(--mdui-color-outline-variant))",
              boxShadow: "0 24px 64px rgba(0,0,0,0.3)",
            }}
          >
            <mdui-circular-progress
              style={{ width: "48px", height: "48px" }}
            ></mdui-circular-progress>
            <div
              style={{
                fontSize: "1.2rem",
                fontWeight: 800,
                color: "rgb(var(--mdui-color-primary))",
                letterSpacing: "0.05em",
              }}
            >
              {phase === "curating"
                ? "맞춤형 학습 경로 설계 중..."
                : phase === "structuring"
                  ? "지식 관계망 구축 중..."
                  : "데이터를 불러오고 있습니다..."}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Styled Components for Presentation ── */

const hintSlideIn = keyframes`
  0% {
    opacity: 0;
    transform: translateY(20px) scale(0.97);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
`;

const hintPulse = keyframes`
  0%, 100% {
    box-shadow: 0 0 0 0 rgba(var(--mdui-color-primary), 0.25);
  }
  50% {
    box-shadow: 0 0 0 8px rgba(var(--mdui-color-primary), 0);
  }
`;

const GraphHintBanner = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 14px 16px 14px 14px;
  margin: 0 16px 8px;
  background: rgb(var(--mdui-color-primary-container));
  border: 1px solid rgb(var(--mdui-color-primary));
  border-radius: 20px;
  animation: ${hintSlideIn} 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  flex-shrink: 0;
  position: relative;
  overflow: hidden;

  &::before {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(
      135deg,
      rgba(var(--mdui-color-primary), 0.06) 0%,
      transparent 60%
    );
    pointer-events: none;
  }

  .hint-icon-wrap {
    width: 44px;
    height: 44px;
    border-radius: 14px;
    background: rgb(var(--mdui-color-primary));
    color: rgb(var(--mdui-color-on-primary));
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    animation: ${hintPulse} 2.5s ease-in-out infinite;

    mdui-icon {
      font-size: 22px;
    }
  }

  .hint-body {
    flex: 1;
    min-width: 0;
  }

  .hint-title {
    font-size: 0.88rem;
    font-weight: 800;
    color: rgb(var(--mdui-color-on-primary-container));
    margin-bottom: 2px;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .hint-desc {
    font-size: 0.78rem;
    color: rgb(var(--mdui-color-on-primary-container));
    opacity: 0.8;
    line-height: 1.4;
  }

  .hint-actions {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }
`;

const ChatArea = styled.div`
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 24px;
  background: transparent;
`;

const ChatBubble = styled.div`
  max-width: 85%;
  padding: 14px 20px;
  border-radius: 20px;
  font-size: 0.95rem;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);

  ol {
    padding-left: 24px;
  }

  ${(p) =>
    p.$role === "user"
      ? css`
          align-self: flex-end;
          background: rgb(var(--mdui-color-primary));
          color: rgb(var(--mdui-color-on-primary));
          border-bottom-right-radius: 4px;
        `
      : css`
          align-self: flex-start;
          background: rgb(var(--mdui-color-surface-container-highest));
          color: rgb(var(--mdui-color-on-surface));
          border: 1px solid rgb(var(--mdui-color-outline-variant));
          border-bottom-left-radius: 4px;
        `}
`;

const ResourceCard = styled("mdui-card")`
  padding: 16px;
  background: rgb(var(--mdui-color-surface-container-high));
  border: 1px solid rgb(var(--mdui-color-outline-variant));
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  cursor: pointer;
  border-radius: 16px;

  &::part(container) {
    background: transparent;
  }
  &:hover {
    background: rgb(var(--mdui-color-surface-container-highest));
    border-color: rgb(var(--mdui-color-primary));
    transform: translateY(-2px);
    box-shadow: 0 8px 24px rgba(0,0,0,0.12);
  }

  .rc-type {
    font-size: 0.65rem;
    text-transform: uppercase;
    font-weight: 800;
    margin-bottom: 8px;
    display: flex;
    align-items: center;
    gap: 4px;
    color: ${(p) =>
      p.$type === "video"
        ? "rgb(var(--mdui-color-tertiary))"
        : p.$type === "article"
          ? "rgb(var(--mdui-color-secondary))"
          : "rgb(var(--mdui-color-primary))"};
  }
  .rc-title {
    font-size: 1rem;
    font-weight: 700;
    color: rgb(var(--mdui-color-on-surface));
    margin-bottom: 6px;
    line-height: 1.4;
  }
  .rc-guide {
    font-size: 0.85rem;
    color: rgb(var(--mdui-color-on-surface-variant));
    line-height: 1.6;
  }
`;

const MisconceptionCard = styled.div`
  padding: 20px;
  background: rgb(var(--mdui-color-error-container));
  color: rgb(var(--mdui-color-on-error-container));
  border: 1px solid rgb(var(--mdui-color-error));
  border-radius: 16px;

  .mc-claim {
    font-size: 0.95rem;
    font-weight: 800;
    margin-bottom: 12px;
    color: rgb(var(--mdui-color-error));
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .mc-fix {
    font-size: 0.95rem;
    line-height: 1.6;
    color: rgb(var(--mdui-color-on-surface));
    background: rgb(var(--mdui-color-surface-container-highest));
    padding: 16px;
    border-radius: 12px;
    margin-top: 8px;
    display: flex;
    align-items: flex-start;
    gap: 6px;
  }
`;

const ScoreCircle = styled.div`
  width: 140px;
  height: 140px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 3rem;
  font-weight: 900;
  margin: 0 auto 32px;
  background: conic-gradient(
    ${(p) =>
        p.$score >= 80
          ? "rgb(var(--mdui-color-primary))"
          : p.$score >= 50
            ? "rgb(var(--mdui-color-tertiary))"
            : "rgb(var(--mdui-color-error))"}
      ${(p) => p.$score * 3.6}deg,
    rgb(var(--mdui-color-surface-container-highest)) 0deg
  );
  color: rgb(var(--mdui-color-on-surface));
  position: relative;
  box-shadow: 0 0 32px ${(p) =>
    p.$score >= 80
      ? "rgba(108, 92, 231, 0.3)"
      : p.$score >= 50
        ? "rgba(0, 206, 201, 0.3)"
        : "rgba(255, 118, 117, 0.3)"};

  &::after {
    content: "";
    position: absolute;
    inset: 12px;
    border-radius: 50%;
    background: rgb(var(--mdui-color-surface-container-low));
  }
  span {
    position: relative;
    z-index: 1;
    letter-spacing: -0.05em;
  }
`;

const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 16px;
  color: rgb(var(--mdui-color-on-surface-variant));
  text-align: center;
  padding: 48px;

  mdui-icon {
    opacity: 0.8;
    color: rgb(var(--mdui-color-primary));
  }
`;

/* ── Typing Indicator ─────────────────────── */
const dotBounce = keyframes`
  0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
  40%            { transform: translateY(-6px); opacity: 1; }
`;

const TypingDots = styled.div`
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 4px 0;

  span {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: rgb(var(--mdui-color-on-surface-variant));
    animation: ${dotBounce} 1.2s ease-in-out infinite;

    &:nth-child(1) {
      animation-delay: 0s;
    }
    &:nth-child(2) {
      animation-delay: 0.2s;
    }
    &:nth-child(3) {
      animation-delay: 0.4s;
    }
  }
`;
