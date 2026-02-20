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
import {
  BrainCircuit,
  BookOpen,
  Video,
  FileText,
  ScrollText,
  MapPin,
  Sparkles,
  ExternalLink,
  MessageSquare,
  Send,
  Network,
  Brain,
  RotateCcw,
  ArrowLeft,
  Save,
  // Link2,
  Loader,
  CheckCircle2,
  Info,
} from "lucide-react";
import { useAppContent } from "@/components/provider/AppContext";
import { snackbar } from "mdui/functions/snackbar.js";
import { confirm } from "mdui/functions/confirm.js";
import { alert } from "mdui/functions/alert.js";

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
  socraticChatAction,
  structureKnowledgeAction,
  feynmanReviewAction,
} from "@/actions/concept";

// -- Dynamic Components --
const KnowledgeGraph = dynamic(() => import("./KnowledgeGraph"), {
  ssr: false,
});

const typeIcons = {
  video: <Video size={14} />,
  article: <FileText size={14} />,
  paper: <ScrollText size={14} />,
};

/* ── Main Session Page ─────────────────────── */
export default function ConceptSessionPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAppContent();
  const chatEndRef = useRef(null);

  // -- States --
  const [phase, setPhase] = useState("idle");
  const [conceptInput, setConceptInput] = useState("");
  const [curation, setCuration] = useState(null);
  const [messages, setMessages] = useState([]);
  const [graphData, setGraphData] = useState(null);
  const [feynmanNode, setFeynmanNode] = useState(null);
  const [feynmanResult, setFeynmanResult] = useState(null);
  // const [neuralLinks, setNeuralLinks] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [chatLoading, setChatLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState(null);

  // UI Local States
  const [inputVal, setInputVal] = useState("");
  const [feynmanText, setFeynmanText] = useState("");
  const [leftTab, setLeftTab] = useState("source"); // "source" or "structure"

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
        // neuralLinks,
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
    // setNeuralLinks(snapshot.neuralLinks || null);
    setFeynmanNode(snapshot.feynmanNode || null);
    setFeynmanResult(snapshot.feynmanResult || null);
    setCurrentSessionId(session.id);
  }, []);

  // -- Initial Fetch --
  useEffect(() => {
    async function init() {
      if (!user?.id || !id) return;
      try {
        const { data } = await getConceptSessionById(id, user.id);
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
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatLoading]);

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
            saveConceptSession(user.id, {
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
    setMessages(newMessages);
    setInputVal("");
    setChatLoading(true);
    try {
      const { response } = await socraticChatAction(newMessages);
      if (response) {
        const assistantMsg = { role: "assistant", content: response };
        const finalMessages = [...newMessages, assistantMsg];
        setMessages(finalMessages);
        if (user?.id) {
          const snapshot = getSessionData();
          if (snapshot) {
            snapshot.snapshot.messages = finalMessages;
            saveConceptSession(user.id, snapshot);
          }
        }
      }
    } catch (err) {
      console.error(err);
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
            saveConceptSession(user.id, snapshot);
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
            saveConceptSession(user.id, snapshot);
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
        await saveConceptSession(user.id, snapshot);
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
    <PageWrapper>
      {/* ── [LEFT SECTION: Integration] ── */}
      <MainSection>
        <TabBar>
          <TabBtn
            $active={leftTab === "source"}
            onClick={() => setLeftTab("source")}
          >
            <BookOpen size={16} /> Source
          </TabBtn>
          <TabBtn
            $active={leftTab === "structure"}
            onClick={() => setLeftTab("structure")}
          >
            <Network size={16} /> Structure
          </TabBtn>
        </TabBar>

        <PanelBody>
          {leftTab === "source" ? (
            <>
              {!curation ? (
                <EmptyState>
                  <Sparkles size={40} />
                  <span>학습 큐레이션을 준비하고 있습니다...</span>
                </EmptyState>
              ) : (
                <div>
                  <div style={{ marginBottom: 32 }}>
                    <div
                      style={{
                        fontSize: "0.75rem",
                        color: "#a29bfe",
                        fontWeight: 800,
                        textTransform: "uppercase",
                        letterSpacing: "0.1em",
                        marginBottom: 12,
                      }}
                    >
                      정의
                    </div>
                    <div
                      style={{
                        fontSize: "1.05rem",
                        color: "#fff",
                        lineHeight: 1.8,
                        fontWeight: 500,
                      }}
                    >
                      {curation.definition}
                    </div>
                  </div>

                  {curation.prerequisites?.length > 0 && (
                    <div style={{ marginBottom: 32 }}>
                      <div
                        style={{
                          fontSize: "0.75rem",
                          color: "rgba(255,255,255,0.4)",
                          fontWeight: 700,
                          marginBottom: 12,
                        }}
                      >
                        선수 지식
                      </div>
                      <TagList>
                        {curation.prerequisites.map((p, i) => (
                          <Tag
                            key={i}
                            onClick={() =>
                              router.push(
                                `/oneconcept?q=${encodeURIComponent(p)}`,
                              )
                            }
                            style={{ cursor: "pointer" }}
                          >
                            {p}
                          </Tag>
                        ))}
                      </TagList>
                    </div>
                  )}

                  {curation.roadmap?.length > 0 && (
                    <div style={{ marginBottom: 32 }}>
                      <div
                        style={{
                          fontSize: "0.75rem",
                          color: "rgba(255,255,255,0.4)",
                          fontWeight: 700,
                          marginBottom: 16,
                        }}
                      >
                        학습 로드맵
                      </div>
                      <div
                        style={{
                          background: "rgba(255,255,255,0.02)",
                          borderRadius: 16,
                          padding: "0 20px",
                        }}
                      >
                        {curation.roadmap.map((step, i) => (
                          <RoadmapStep key={i} $i={i}>
                            <div className="step-num">{i + 1}</div>
                            <div className="step-body">
                              <div className="step-title">{step.title}</div>
                              <div className="step-desc">
                                {step.description}
                              </div>
                            </div>
                          </RoadmapStep>
                        ))}
                      </div>
                    </div>
                  )}

                  {curation.resources?.length > 0 && (
                    <div>
                      <div
                        style={{
                          fontSize: "0.75rem",
                          color: "rgba(255,255,255,0.4)",
                          fontWeight: 700,
                          marginBottom: 16,
                        }}
                      >
                        추천 학습 자료
                      </div>
                      {curation.resources.map((res, i) => (
                        <ResourceCard
                          key={i}
                          $i={i}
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
                  )}
                </div>
              )}
            </>
          ) : (
            <div
              style={{
                height: "100%",
                position: "relative",
              }}
            >
              {!graphData ? (
                <EmptyState>
                  <Network size={40} />
                  <span>소크라테스 대화를 통해 지식 구조를 만들어보세요</span>
                  <p
                    style={{
                      fontSize: "0.8rem",
                      color: "rgba(255,255,255,0.3)",
                      marginTop: 8,
                      marginBottom: 20,
                    }}
                  >
                    최소 3문장 이상의 대화가 필요합니다
                  </p>
                  <ActionButton
                    onClick={handleStructure}
                    disabled={isLoading || messages.length < 3}
                    style={{
                      background: "rgba(108, 92, 231, 0.1)",
                      color: "#a29bfe",
                      borderColor: "rgba(108,92,231,0.2)",
                      padding: "12px 24px",
                    }}
                  >
                    <Network size={16} /> 지식 구조화 시작
                  </ActionButton>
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
                      padding: "0 0 16px 0",
                      display: "flex",
                      justifyContent: "flex-end",
                    }}
                  >
                    <ActionButton
                      onClick={handleStructure}
                      disabled={isLoading || messages.length < 3}
                      style={{
                        background: "rgba(108, 92, 231, 0.1)",
                        color: "#a29bfe",
                        borderColor: "rgba(108,92,231,0.2)",
                      }}
                    >
                      <Network size={14} /> 구조 업데이트
                    </ActionButton>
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
        </PanelBody>
      </MainSection>

      {/* ── [RIGHT SECTION: AI Intelligence] ── */}
      <MainSection>
        {phase === "feynman" && feynmanNode ? (
          <>
            <PanelHeader>
              <h3>
                <Brain size={16} /> Feynman Analysis
              </h3>
              <ActionButton
                onClick={() => {
                  setPhase("exploring");
                  setFeynmanNode(null);
                  setFeynmanResult(null);
                }}
              >
                <ArrowLeft size={14} /> 돌아가기
              </ActionButton>
            </PanelHeader>
            <PanelBody>
              {!feynmanResult ? (
                <div>
                  <div style={{ marginBottom: 24, textAlign: "center" }}>
                    <div
                      style={{
                        fontSize: "1.4rem",
                        fontWeight: 800,
                        color: "#fff",
                        marginBottom: 8,
                      }}
                    >
                      &quot;{feynmanNode.label}&quot;
                    </div>
                    <p
                      style={{
                        color: "rgba(255,255,255,0.5)",
                        fontSize: "0.9rem",
                        lineHeight: 1.6,
                      }}
                    >
                      이 개념을 당신의 언어로 쉽게 설명해보세요.
                      <br />
                      AI가 이해의 깊이를 분석합니다.
                    </p>
                  </div>
                  <FeynmanBox>
                    <textarea
                      placeholder="이 개념은 사실..."
                      value={feynmanText}
                      onChange={(e) => setFeynmanText(e.target.value)}
                      autoFocus
                    />
                    <FeynmanSubmitBtn
                      onClick={handleFeynman}
                      disabled={isLoading || !feynmanText.trim()}
                    >
                      {isLoading ? "심층 분석 중..." : "설명 완료 및 평가받기"}
                    </FeynmanSubmitBtn>
                  </FeynmanBox>
                </div>
              ) : (
                <div>
                  <ScoreCircle $score={feynmanResult.score || 0}>
                    <span>{feynmanResult.score}</span>
                  </ScoreCircle>
                  <div
                    style={{
                      textAlign: "center",
                      fontSize: "1.1rem",
                      fontWeight: 800,
                      color: "#fff",
                      marginBottom: 24,
                    }}
                  >
                    {feynmanResult.verdict}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 12,
                    }}
                  >
                    {feynmanResult.misconceptions?.map((m, i) => (
                      <MisconceptionCard key={i} $sev={m.severity}>
                        <div className="mc-claim">❌ {m.claim}</div>
                        <div className="mc-fix">✅ {m.correction}</div>
                      </MisconceptionCard>
                    ))}
                    {feynmanResult.feedback && (
                      <div
                        style={{
                          background: "rgba(255,255,255,0.03)",
                          padding: 20,
                          borderRadius: 16,
                          border: "1px solid rgba(255,255,255,0.06)",
                          fontSize: "0.9rem",
                          color: "rgba(255,255,255,0.7)",
                          lineHeight: 1.7,
                        }}
                      >
                        {feynmanResult.feedback}
                      </div>
                    )}
                  </div>
                  <ActionButton
                    onClick={() => {
                      setFeynmanResult(null);
                      setFeynmanText("");
                    }}
                    style={{
                      width: "100%",
                      marginTop: 20,
                      justifyContent: "center",
                    }}
                  >
                    <RotateCcw size={14} /> 다시 도전하기
                  </ActionButton>
                </div>
              )}
            </PanelBody>
          </>
        ) : (
          <>
            <PanelHeader>
              <h3>
                <MessageSquare size={16} /> Socratic Guide
              </h3>
            </PanelHeader>
            <ChatArea>
              {messages.map((msg, i) => (
                <ChatBubble key={i} $role={msg.role}>
                  {msg.content}
                </ChatBubble>
              ))}
              {chatLoading && (
                <LoadingDots>
                  <span />
                  <span />
                  <span />
                </LoadingDots>
              )}
              <div ref={chatEndRef} />
            </ChatArea>
            <ChatInputBar
              onSubmit={(e) => {
                e.preventDefault();
                submitMessage(inputVal);
              }}
            >
              <input
                placeholder="무엇이든 물어보세요..."
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
              />
              <button type="submit" disabled={chatLoading || !inputVal.trim()}>
                <Send size={18} />
              </button>
            </ChatInputBar>
          </>
        )}
      </MainSection>

      {/* ── [Overlay Loading] ── */}
      {isLoadingOverlay && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "rgba(6,6,16,0.92)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <FullPageLoading>
            <div className="loading-icon">
              <BrainCircuit size={80} />
            </div>
            <div
              style={{
                fontSize: "1.2rem",
                fontWeight: 800,
                color: "#fff",
                letterSpacing: "0.05em",
              }}
            >
              {phase === "curating"
                ? "맞춤형 학습 경로 설계 중..."
                : phase === "structuring"
                  ? "지식 관계망 구축 중..."
                  : "데이터를 불러오고 있습니다..."}
            </div>
            <div style={{ marginTop: 24 }}>
              <LoadingDots>
                <span />
                <span />
                <span />
              </LoadingDots>
            </div>
          </FullPageLoading>
        </div>
      )}
    </PageWrapper>
  );
}

/* ── Layout ─────────────────────────────────── */
const PageWrapper = styled.div`
  display: flex;
  flex: 1;
  height: calc(100vh - 96px);
  overflow: hidden;
  gap: 0;
  position: relative;
  gap: 32px;
`;

const MainSection = styled.section`
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  position: relative;

  &:first-child {
    border-right: 1px solid rgba(255, 255, 255, 0.1);
  }
`;

const PanelHeader = styled.div`
  padding: 18px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.01);

  h3 {
    font-size: 0.78rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: rgba(255, 255, 255, 0.4);
    display: flex;
    align-items: center;
    gap: 8px;
  }
`;

const PanelBody = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 24px;
`;

const TabBar = styled.div`
  display: flex;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  flex-shrink: 0;
  background: rgba(255, 255, 255, 0.02);
`;

const TabBtn = styled.button`
  flex: 1;
  padding: 14px;
  background: ${(p) => (p.$active ? "rgba(108,92,231,0.08)" : "transparent")};
  border: none;
  border-bottom: 2px solid ${(p) => (p.$active ? "#a29bfe" : "transparent")};
  color: ${(p) => (p.$active ? "#a29bfe" : "rgba(255,255,255,0.35)")};
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.2s;

  &:hover {
    color: ${(p) => (p.$active ? "#a29bfe" : "rgba(255,255,255,0.6)")};
    background: rgba(255, 255, 255, 0.03);
  }
`;

/* ── Chat Components ───────────────────────── */
const ChatArea = styled.div`
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px 24px;
  background: radial-gradient(
    circle at top right,
    rgba(108, 92, 231, 0.03) 0%,
    transparent 40%
  );
`;

const ChatBubble = styled.div`
  max-width: 85%;
  padding: 14px 18px;
  border-radius: 20px;
  font-size: 0.95rem;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;

  ${(p) =>
    p.$role === "user"
      ? `
    align-self: flex-end;
    background: linear-gradient(135deg, #6c5ce7, #a29bfe);
    color: #fff;
    border-bottom-right-radius: 4px;
    box-shadow: 0 4px 12px rgba(108, 92, 231, 0.2);
  `
      : `
    align-self: flex-start;
    background: rgba(255,255,255,0.06);
    color: rgba(255,255,255,0.88);
    border: 1px solid rgba(255,255,255,0.06);
    border-bottom-left-radius: 4px;
  `}
`;

const ChatInputBar = styled.form`
  display: flex;
  gap: 10px;
  padding: 16px 24px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  flex-shrink: 0;
  background: rgba(6, 6, 16, 0.5);

  input {
    flex: 1;
    padding: 14px 20px;
    border-radius: 16px;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.08);
    color: #fff;
    font-size: 0.95rem;
    outline: none;
    transition: all 0.2s;
    &:focus {
      border-color: rgba(108, 92, 231, 0.5);
      background: rgba(255, 255, 255, 0.06);
    }
  }

  button {
    width: 48px;
    height: 48px;
    border-radius: 16px;
    background: linear-gradient(135deg, #6c5ce7, #a29bfe);
    border: none;
    color: #fff;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition:
      transform 0.2s,
      opacity 0.2s;
    &:hover {
      transform: scale(1.05);
    }
    &:active {
      transform: scale(0.95);
    }
    &:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }
  }
`;

/* ── Content Cards ────────────────────────── */
const ResourceCard = styled("mdui-card")`
  padding: 16px;
  margin-bottom: 12px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
  transition: all 0.2s;

  &::part(container) {
    background: transparent;
  }
  &:hover {
    background: rgba(255, 255, 255, 0.06);
    border-color: rgba(108, 92, 231, 0.3);
  }

  .rc-type {
    font-size: 0.65rem;
    text-transform: uppercase;
    font-weight: 800;
    margin-bottom: 8px;
    color: ${(p) =>
      p.$type === "video"
        ? "#fdcb6e"
        : p.$type === "article"
          ? "#00cec9"
          : "#a29bfe"};
  }
  .rc-title {
    font-size: 1rem;
    font-weight: 700;
    color: #fff;
    margin-bottom: 6px;
  }
  .rc-guide {
    font-size: 0.85rem;
    color: rgba(255, 255, 255, 0.5);
    line-height: 1.6;
  }
`;

const RoadmapStep = styled.div`
  display: flex;
  gap: 16px;
  padding: 16px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.04);
  &:last-child {
    border-bottom: none;
  }

  .step-num {
    width: 32px;
    height: 32px;
    border-radius: 10px;
    background: linear-gradient(135deg, #6c5ce7, #a29bfe);
    color: #fff;
    font-size: 0.85rem;
    font-weight: 800;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .step-title {
    font-size: 0.95rem;
    font-weight: 600;
    color: #fff;
    margin-bottom: 4px;
  }
  .step-desc {
    font-size: 0.85rem;
    color: rgba(255, 255, 255, 0.45);
    line-height: 1.6;
  }
`;

const MisconceptionCard = styled("mdui-card")`
  padding: 14px;
  margin-bottom: 10px;
  background: rgba(255, 118, 117, 0.05);
  border: 1px solid rgba(255, 118, 117, 0.1);
  &::part(container) {
    background: transparent;
  }
  .mc-claim {
    font-size: 0.9rem;
    color: #ff7675;
    font-weight: 700;
    margin-bottom: 6px;
  }
  .mc-fix {
    font-size: 0.9rem;
    color: #fff;
    line-height: 1.5;
  }
`;

const ScoreCircle = styled.div`
  width: 100px;
  height: 100px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2rem;
  font-weight: 800;
  margin: 0 auto 20px;
  background: conic-gradient(
    ${(p) =>
        p.$score >= 80 ? "#00b894" : p.$score >= 50 ? "#fdcb6e" : "#ff7675"}
      ${(p) => p.$score * 3.6}deg,
    rgba(255, 255, 255, 0.06) 0deg
  );
  color: #fff;
  position: relative;
  &::after {
    content: "";
    position: absolute;
    inset: 8px;
    border-radius: 50%;
    background: #0f0f13;
  }
  span {
    position: relative;
    z-index: 1;
  }
`;

const TagList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
`;
const Tag = styled.span`
  padding: 6px 14px;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: 600;
  background: rgba(108, 92, 231, 0.1);
  color: #a29bfe;
  border: 1px solid rgba(108, 92, 231, 0.15);
`;

const ActionButton = styled.button`
  padding: 8px 16px;
  border-radius: 10px;
  font-size: 0.78rem;
  font-weight: 600;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.04);
  color: rgba(255, 255, 255, 0.7);
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s;
  &:hover {
    background: rgba(108, 92, 231, 0.12);
    border-color: rgba(108, 92, 231, 0.3);
    color: #a29bfe;
  }
`;

/* ── Utilities ────────────────────────────── */
const LoadingDots = styled.div`
  display: flex;
  gap: 6px;
  padding: 14px 18px;
  align-self: flex-start;
  span {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #a29bfe;
  }
`;

const FullPageLoading = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  width: 100%;
  color: #a29bfe;
`;

const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 12px;
  color: rgba(255, 255, 255, 0.2);
  font-size: 0.85rem;
  text-align: center;
  padding: 32px;

  svg {
    opacity: 0.3;
  }
`;

const FeynmanBox = styled.div`
  padding: 20px;

  textarea {
    width: 100%;
    min-height: 140px;
    padding: 14px 16px;
    border-radius: 14px;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.08);
    color: #fff;
    font-size: 0.95rem;
    line-height: 1.7;
    resize: vertical;
    outline: none;
    font-family: inherit;
    transition: all 0.2s;
    &:focus {
      border-color: rgba(108, 92, 231, 0.5);
    }
    &::placeholder {
      color: rgba(255, 255, 255, 0.2);
    }
  }
`;

const FeynmanSubmitBtn = styled.button`
  margin-top: 12px;
  width: 100%;
  padding: 14px;
  border-radius: 12px;
  background: linear-gradient(135deg, #00b894, #00cec9);
  border: none;
  color: #fff;
  font-weight: 700;
  font-size: 0.9rem;
  cursor: pointer;
  transition: opacity 0.2s;
  &:hover {
    opacity: 0.85;
  }
  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
`;
