"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  PanelHeader,
  ChatArea,
  ChatBubble,
  ChatInputBar,
  LoadingDots,
  PhaseBadge,
  ActionButton,
  FeynmanBox,
  FeynmanSubmitBtn,
  ScoreCircle,
  EntryScreen,
  EntryTitle,
  EntrySubtitle,
  SearchBox,
  fadeIn,
} from "./ConceptStyles";
import {
  MessageSquare,
  Send,
  Sparkles,
  Network,
  Brain,
  RotateCcw,
  ArrowLeft,
  Save,
  Clock,
  Trash2,
  FolderOpen,
} from "lucide-react";
import useConceptStore from "./ConceptStore";
import styled from "styled-components";

/* ── Extra styled components ─────────────── */
const FeynmanResultBox = styled.div`
  padding: 20px;
  animation: ${fadeIn} 0.5s ease;
`;

const MisconceptionCard = styled.div`
  padding: 12px 14px;
  border-radius: 12px;
  background: rgba(255, 118, 117, 0.08);
  border: 1px solid rgba(255, 118, 117, 0.2);
  margin-bottom: 8px;
  .mc-claim {
    font-size: 0.82rem;
    color: #ff7675;
    font-weight: 600;
    margin-bottom: 4px;
  }
  .mc-fix {
    font-size: 0.82rem;
    color: rgba(255, 255, 255, 0.7);
    line-height: 1.5;
  }
  .mc-sev {
    font-size: 0.65rem;
    text-transform: uppercase;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: ${(p) =>
    p.$sev === "critical"
      ? "#ff7675"
      : p.$sev === "major"
        ? "#fdcb6e"
        : "#81ecec"};
  }
`;

const HistorySection = styled.div`
  width: 100%;
  max-width: 560px;
  margin-top: 12px;
  animation: ${fadeIn} 0.5s ease 0.2s both;
`;

const HistoryHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  color: rgba(255, 255, 255, 0.3);
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
`;

const SessionCard = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  margin-bottom: 8px;
  cursor: pointer;
  transition: all 0.25s ease;
  animation: ${fadeIn} 0.4s ease both;
  animation-delay: ${(p) => (p.$i || 0) * 0.06}s;

  &:hover {
    border-color: rgba(108, 92, 231, 0.4);
    background: rgba(108, 92, 231, 0.06);
    transform: translateY(-2px);
    box-shadow: 0 4px 20px rgba(108, 92, 231, 0.1);
  }

  .sc-icon {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    background: linear-gradient(
      135deg,
      rgba(108, 92, 231, 0.2),
      rgba(162, 155, 254, 0.1)
    );
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    color: #a29bfe;
  }

  .sc-body {
    flex: 1;
    min-width: 0;
  }

  .sc-title {
    font-size: 0.9rem;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.85);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sc-meta {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 3px;
    font-size: 0.72rem;
    color: rgba(255, 255, 255, 0.3);
  }

  .sc-badge {
    padding: 2px 7px;
    border-radius: 6px;
    font-size: 0.65rem;
    font-weight: 600;
    background: rgba(0, 206, 201, 0.1);
    color: #00cec9;
    border: 1px solid rgba(0, 206, 201, 0.15);
  }

  .sc-delete {
    padding: 8px;
    border-radius: 8px;
    background: transparent;
    border: none;
    color: rgba(255, 255, 255, 0.2);
    cursor: pointer;
    transition: all 0.2s;
    display: flex;
    align-items: center;
    flex-shrink: 0;
    &:hover {
      color: #ff7675;
      background: rgba(255, 118, 117, 0.1);
    }
  }
`;

const SaveToast = styled.div`
  position: fixed;
  bottom: 28px;
  left: 50%;
  transform: translateX(-50%);
  padding: 12px 24px;
  border-radius: 12px;
  background: rgba(0, 184, 148, 0.9);
  backdrop-filter: blur(12px);
  color: #fff;
  font-size: 0.85rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
  z-index: 1000;
  animation: ${fadeIn} 0.3s ease;
  box-shadow: 0 8px 32px rgba(0, 184, 148, 0.3);
`;

export default function ChatPanel() {
  const {
    phase,
    setPhase,
    conceptInput,
    setConceptInput,
    curation,
    setCuration,
    messages,
    addMessage,
    graphData,
    setGraphData,
    feynmanNode,
    setFeynmanNode,
    feynmanResult,
    setFeynmanResult,
    isLoading,
    setIsLoading,
    chatLoading,
    setChatLoading,
    resetSession,
    saveSession,
    loadSession,
    deleteSession,
    savedSessions,
    loadSavedSessions,
  } = useConceptStore();

  const [inputVal, setInputVal] = useState("");
  const [feynmanText, setFeynmanText] = useState("");
  const [showToast, setShowToast] = useState(false);
  // Load saved sessions when component mounts
  useEffect(() => {
    loadSavedSessions();
  }, [loadSavedSessions]);

  // ── Pre-requisite Click Handler ──
  const pendingConcept = useConceptStore((s) => s.pendingConcept);
  const setPendingConcept = useConceptStore((s) => s.setPendingConcept);

  useEffect(() => {
    if (pendingConcept) {
      setPendingConcept(null); // Clear trigger immediately

      (async () => {
        // 1. Save current session if exists
        if (curation) {
          saveSession();
          setShowToast(true);
          setTimeout(() => setShowToast(false), 2500);
        }

        // 2. Reset and start new
        resetSession();
        setConceptInput(pendingConcept);

        setIsLoading(true);
        setPhase("curating");

        try {
          const res = await fetch("/api/concept", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phase: "curate", concept: pendingConcept }),
          });
          const json = await res.json();
          if (json.data) {
            setCuration(json.data);
            addMessage({
              role: "assistant",
              content: `📚 "${pendingConcept}"에 대한 학습 자료를 준비했습니다!\n\n왼쪽 패널에서 로드맵과 자료를 확인하세요. 궁금한 점이 있으면 자유롭게 질문해주세요. 저는 답을 직접 알려주지 않고, 당신이 스스로 깨달을 수 있도록 질문으로 안내하겠습니다. 🧠`,
            });
          }
        } catch (err) {
          console.error(err);
          addMessage({
            role: "assistant",
            content: "⚠️ 자료 생성에 실패했습니다. 다시 시도해주세요.",
          });
          setPhase("idle");
        }
        setIsLoading(false);
      })();
    }
  }, [pendingConcept]);

  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatLoading]);

  // -- Save handler --
  const handleSave = () => {
    saveSession();
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2500);
  };

  // -- Load handler --
  const handleLoad = (sessionId) => {
    loadSession(sessionId);
  };

  // -- Delete handler --
  const handleDelete = (e, sessionId) => {
    e.stopPropagation();
    deleteSession(sessionId);
  };

  // Format date
  const formatDate = (iso) => {
    try {
      const d = new Date(iso);
      const now = new Date();
      const diff = now - d;
      if (diff < 60000) return "방금 전";
      if (diff < 3600000) return `${Math.floor(diff / 60000)}분 전`;
      if (diff < 86400000) return `${Math.floor(diff / 3600000)}시간 전`;
      if (diff < 604800000) return `${Math.floor(diff / 86400000)}일 전`;
      return d.toLocaleDateString("ko-KR", { month: "short", day: "numeric" });
    } catch {
      return "";
    }
  };

  // ── Phase 1: Curate ──
  const handleCurate = async (e) => {
    e.preventDefault();
    if (!conceptInput.trim() || isLoading) return;
    setIsLoading(true);
    setPhase("curating");
    try {
      const res = await fetch("/api/concept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phase: "curate", concept: conceptInput.trim() }),
      });
      const json = await res.json();
      if (json.data) {
        setCuration(json.data);
        addMessage({
          role: "assistant",
          content: `📚 "${conceptInput.trim()}"에 대한 학습 자료를 준비했습니다!\n\n왼쪽 패널에서 로드맵과 자료를 확인하세요. 궁금한 점이 있으면 자유롭게 질문해주세요. 저는 답을 직접 알려주지 않고, 당신이 스스로 깨달을 수 있도록 질문으로 안내하겠습니다. 🧠`,
        });
      }
    } catch (err) {
      console.error(err);
      addMessage({
        role: "assistant",
        content: "⚠️ 자료 생성에 실패했습니다. 다시 시도해주세요.",
      });
      setPhase("idle");
    }
    setIsLoading(false);
  };

  // ── Phase 2: Socratic Chat ──
  const pendingUserMessage = useConceptStore((s) => s.pendingUserMessage);
  const setPendingUserMessage = useConceptStore((s) => s.setPendingUserMessage);

  const submitMessage = async (text) => {
    if (!text || !text.trim() || chatLoading) return;
    const userMsg = { role: "user", content: text.trim() };
    addMessage(userMsg);
    setInputVal("");
    setChatLoading(true);

    try {
      const allMsgs = [...messages, userMsg];
      const res = await fetch("/api/concept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phase: "socratic", messages: allMsgs }),
      });
      const json = await res.json();
      if (json.response) {
        addMessage({ role: "assistant", content: json.response });
      }
    } catch (err) {
      addMessage({
        role: "assistant",
        content: "⚠️ 응답 생성에 실패했습니다.",
      });
    }
    setChatLoading(false);
  };

  // Auto-send effect for SourcePanel triggers
  useEffect(() => {
    if (pendingUserMessage) {
      submitMessage(pendingUserMessage);
      setPendingUserMessage(null);
    }
  }, [pendingUserMessage]);

  // ── Phase 2: Socratic Chat ──
  const handleChat = async (e) => {
    e.preventDefault();
    submitMessage(inputVal);
  };

  // ── Phase 3: Structure ──
  const handleStructure = async () => {
    if (isLoading || messages.length < 3) return;
    setIsLoading(true);
    setPhase("structuring");
    try {
      const res = await fetch("/api/concept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phase: "structure", messages }),
      });
      const json = await res.json();
      if (json.data) {
        setGraphData(json.data);
        addMessage({
          role: "assistant",
          content:
            "🗺️ 대화를 분석하여 지식 그래프를 생성했습니다! 오른쪽 패널에서 확인하세요.\n\n그래프의 노드를 클릭하면 파인만 기법으로 해당 개념의 이해도를 검증할 수 있습니다.",
        });
      }
    } catch (err) {
      addMessage({ role: "assistant", content: "⚠️ 구조화에 실패했습니다." });
    }
    setIsLoading(false);
    setPhase("exploring");
  };

  // ── Phase 4: Feynman ──
  const handleFeynman = async () => {
    if (!feynmanText.trim() || isLoading) return;
    setIsLoading(true);
    try {
      const res = await fetch("/api/concept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phase: "feynman",
          nodeConcept: feynmanNode?.label,
          explanation: feynmanText.trim(),
        }),
      });
      const json = await res.json();
      if (json.data) setFeynmanResult(json.data);
    } catch (err) {
      console.error(err);
    }
    setIsLoading(false);
  };

  // ── IDLE screen ──
  if (phase === "idle" || phase === "curating") {
    return (
      <EntryScreen>
        <div style={{ animation: "none" }}>
          <EntryTitle>OneConcept</EntryTitle>
          <EntrySubtitle>
            학습할 개념을 입력하세요. AI가 로드맵을 만들고,
            <br />
            소크라테스식 대화를 통해 깊은 이해로 안내합니다.
          </EntrySubtitle>
        </div>
        <SearchBox onSubmit={handleCurate}>
          <input
            placeholder="예: Jacobian Matrix, 양자역학, 미분방정식..."
            value={conceptInput}
            onChange={(e) => setConceptInput(e.target.value)}
            autoFocus
          />
          <button type="submit" disabled={isLoading || !conceptInput.trim()}>
            {isLoading ? (
              <>
                <span className="animate-spin">⏳</span> 분석 중...
              </>
            ) : (
              <>
                <Sparkles size={16} /> 시작
              </>
            )}
          </button>
        </SearchBox>

        {/* ── Saved Sessions History ── */}
        {savedSessions.length > 0 && (
          <HistorySection>
            <HistoryHeader>
              <Clock size={13} />
              저장된 학습 세션
            </HistoryHeader>
            {savedSessions.map((session, i) => (
              <SessionCard
                key={session.id}
                $i={i}
                onClick={() => handleLoad(session.id)}
              >
                <div className="sc-icon">
                  <FolderOpen size={18} />
                </div>
                <div className="sc-body">
                  <div className="sc-title">{session.concept}</div>
                  <div className="sc-meta">
                    <span>{formatDate(session.savedAt)}</span>
                    <span>• 대화 {session.messageCount}개</span>
                    {session.hasGraph && (
                      <span className="sc-badge">그래프 ✓</span>
                    )}
                  </div>
                </div>
                <button
                  className="sc-delete"
                  onClick={(e) => handleDelete(e, session.id)}
                  title="삭제"
                >
                  <Trash2 size={14} />
                </button>
              </SessionCard>
            ))}
          </HistorySection>
        )}
      </EntryScreen>
    );
  }

  // ── Feynman mode ──
  if (phase === "feynman" && feynmanNode) {
    return (
      <>
        <PanelHeader>
          <h3>
            <Brain size={14} /> Feynman Session
          </h3>
          <ActionButton
            onClick={() => {
              setPhase("exploring");
              setFeynmanNode(null);
              setFeynmanResult(null);
              setFeynmanText("");
            }}
          >
            <ArrowLeft size={13} /> 대화로 돌아가기
          </ActionButton>
        </PanelHeader>

        {!feynmanResult ? (
          <FeynmanBox>
            <div style={{ marginBottom: 16 }}>
              <div
                style={{
                  fontSize: "1.1rem",
                  fontWeight: 700,
                  color: "#fff",
                  marginBottom: 6,
                }}
              >
                &quot;{feynmanNode.label}&quot;
              </div>
              <div
                style={{
                  fontSize: "0.82rem",
                  color: "rgba(255,255,255,0.45)",
                  lineHeight: 1.6,
                }}
              >
                이 개념을 <b>자신의 언어</b>로 설명해보세요. 마치 이 분야를
                모르는 친구에게 설명하듯이요. AI가 정확성을 평가합니다.
              </div>
            </div>
            <textarea
              placeholder="이 개념은 쉽게 말하면..."
              value={feynmanText}
              onChange={(e) => setFeynmanText(e.target.value)}
              autoFocus
            />
            <FeynmanSubmitBtn
              onClick={handleFeynman}
              disabled={isLoading || !feynmanText.trim()}
            >
              {isLoading ? "분석 중..." : "📝 설명 제출하기"}
            </FeynmanSubmitBtn>
          </FeynmanBox>
        ) : (
          <FeynmanResultBox>
            <ScoreCircle $score={feynmanResult.score || 0}>
              <span>{feynmanResult.score}</span>
            </ScoreCircle>
            <div
              style={{
                textAlign: "center",
                fontSize: "1rem",
                fontWeight: 700,
                color: "#fff",
                marginBottom: 4,
              }}
            >
              {feynmanResult.verdict}
            </div>

            {feynmanResult.strengths?.length > 0 && (
              <div style={{ margin: "16px 0 10px" }}>
                <div
                  style={{
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    color: "#00b894",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    marginBottom: 6,
                  }}
                >
                  ✅ 잘한 점
                </div>
                {feynmanResult.strengths.map((s, i) => (
                  <div
                    key={i}
                    style={{
                      fontSize: "0.82rem",
                      color: "rgba(255,255,255,0.7)",
                      padding: "4px 0",
                      lineHeight: 1.5,
                    }}
                  >
                    • {s}
                  </div>
                ))}
              </div>
            )}

            {feynmanResult.misconceptions?.length > 0 && (
              <div style={{ margin: "14px 0 10px" }}>
                <div
                  style={{
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    color: "#ff7675",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    marginBottom: 6,
                  }}
                >
                  ⚠️ 오개념
                </div>
                {feynmanResult.misconceptions.map((m, i) => (
                  <MisconceptionCard key={i} $sev={m.severity}>
                    <div className="mc-sev">{m.severity}</div>
                    <div className="mc-claim">❌ {m.claim}</div>
                    <div className="mc-fix">✅ {m.correction}</div>
                  </MisconceptionCard>
                ))}
              </div>
            )}

            {feynmanResult.missing?.length > 0 && (
              <div style={{ margin: "14px 0 10px" }}>
                <div
                  style={{
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    color: "#fdcb6e",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    marginBottom: 6,
                  }}
                >
                  📌 누락된 포인트
                </div>
                {feynmanResult.missing.map((m, i) => (
                  <div
                    key={i}
                    style={{
                      fontSize: "0.82rem",
                      color: "rgba(255,255,255,0.6)",
                      padding: "3px 0",
                      lineHeight: 1.5,
                    }}
                  >
                    • {m}
                  </div>
                ))}
              </div>
            )}

            {feynmanResult.feedback && (
              <div
                style={{
                  margin: "14px 0",
                  padding: "14px",
                  borderRadius: 12,
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.06)",
                  fontSize: "0.85rem",
                  color: "rgba(255,255,255,0.7)",
                  lineHeight: 1.7,
                }}
              >
                {feynmanResult.feedback}
              </div>
            )}

            <ActionButton
              onClick={() => {
                setFeynmanResult(null);
                setFeynmanText("");
              }}
              style={{ marginTop: 10, width: "100%", justifyContent: "center" }}
            >
              <RotateCcw size={13} /> 다시 설명하기
            </ActionButton>
          </FeynmanResultBox>
        )}
      </>
    );
  }

  // ── Chat mode (exploring) ──
  return (
    <>
      <PanelHeader>
        <h3>
          <MessageSquare size={14} /> Socratic Chat
        </h3>
        <div style={{ display: "flex", gap: 6 }}>
          {/* Save button */}
          <ActionButton onClick={handleSave} title="세션 저장">
            <Save size={13} /> 저장
          </ActionButton>
          {messages.length >= 4 && !graphData && (
            <ActionButton onClick={handleStructure} disabled={isLoading}>
              <Network size={13} /> 지식 구조화
            </ActionButton>
          )}
          {messages.length >= 4 && graphData && (
            <ActionButton
              onClick={handleStructure}
              disabled={isLoading}
              title="새로운 대화 내용을 반영하여 지식 지도를 다시 그립니다."
            >
              <RotateCcw size={13} /> 그래프 갱신
            </ActionButton>
          )}
          <ActionButton
            onClick={() => {
              resetSession();
            }}
          >
            <RotateCcw size={13} /> 새 세션
          </ActionButton>
        </div>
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

      <ChatInputBar onSubmit={handleChat}>
        <input
          placeholder="개념에 대해 질문하세요..."
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
        />
        <button type="submit" disabled={chatLoading || !inputVal.trim()}>
          <Send size={15} />
        </button>
      </ChatInputBar>

      {/* Save toast notification */}
      {showToast && (
        <SaveToast>
          <Save size={15} /> 세션이 저장되었습니다!
        </SaveToast>
      )}
    </>
  );
}
