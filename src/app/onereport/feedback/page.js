"use client";

import React, { useState, useEffect } from "react";
import {
  Wand2,
  AlertCircle,
  CheckCircle,
  MessageSquareQuote,
  Loader2,
  FolderOpen,
  FileText,
  X,
} from "lucide-react";
import { useAppContent } from "@/components/provider/AppContext";
import { useRouter } from "next/navigation";
import { getFeedback } from "@/lib/openai";
import { getUserReports } from "@/app/onereport/_actions/report";
import TurndownService from "turndown";

import styled from "styled-components";
import { ButtonPrimary, ButtonOutline } from "@/components/styles/SharedStyles";

import { Card, ClickableCard } from "@/components/common/Card";

const FeedbackPage = styled.div`
  /* Standard page layout */
`;

const FeedbackLayout = styled.div`
  display: grid;
  grid-template-columns: 1fr 350px;
  gap: 30px;
  height: calc(
    100vh - 180px
  ); /* 화면 높이에 맞게 제한하여 개별 스크롤 가능하도록 설정 */

  @media (max-width: 1000px) {
    grid-template-columns: 1fr;
    height: auto;
  }
`;

const DocumentPreview = styled(Card)`
  padding: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden; /* 영역을 벗어나지 않게 고정 */

  .header {
    padding: 25px 40px;
    border-bottom: 1px solid var(--surface-border);
    flex-shrink: 0;
  }

  .editor-area {
    flex: 1;
    position: relative;
    overflow: hidden;
  }
`;

const AnalyzingOverlay = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  background: rgba(0, 0, 0, 0.5);
  z-index: 10;
  border-radius: 20px;
  text-align: center;
`;

const commonEditorStyles = `
  padding: 40px;
  font-size: 1.1rem;
  line-height: 2;
  font-family: inherit;
  white-space: pre-wrap;
  word-wrap: break-word;
  box-sizing: border-box;
`;

const InvisibleEditor = styled.textarea`
  ${commonEditorStyles}
  width: 100%;
  height: 100%;
  background: transparent;
  border: none;
  color: ${(props) => (props.$hasFeedbacks ? "transparent" : "white")};
  caret-color: white;
  resize: none;
  outline: none;
  position: absolute;
  inset: 0;
  z-index: 2;
  overflow-y: auto;
  overflow-x: hidden;
`;

const HighlightedContent = styled.div`
  ${commonEditorStyles}
  width: 100%;
  height: 100%;
  position: absolute;
  inset: 0;
  z-index: 1;
  color: ${(props) =>
    props.$isHovering ? "rgba(255, 255, 255, 0.3)" : "white"};
  transition: color 0.3s ease;
  pointer-events: none;
  overflow-y: auto;
  overflow-x: hidden;

  span {
    color: white; /* 하이라이트된 글씨만 온전히 밝게 유지 */
    transition: opacity 0.3s ease;
  }

  &::-webkit-scrollbar {
    display: none;
  }
  -ms-overflow-style: none;
  scrollbar-width: none;
`;

const FeedbackSidebar = styled(Card).attrs({ as: "aside" })`
  padding: 25px;
  height: 100%;
  overflow-y: auto;

  .empty {
    text-align: center;
    margin-top: 100px;
    color: var(--text-secondary);
  }

  .items {
    display: flex;
    flex-direction: column;
    gap: 15px;
    margin-top: 20px;
  }
`;

const FeedbackItem = styled(Card)`
  padding: 16px 20px;
  font-size: 0.85rem;
  background: #161b22;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-left: 5px solid
    ${(props) =>
      props.$type === "improve"
        ? "var(--primary-color)"
        : props.$type === "logic"
          ? "#ffbd39"
          : "#ff6b6b"};
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  flex-direction: column;
  gap: 12px;

  &:hover {
    transform: translateY(-2px);
    background: rgba(255, 255, 255, 0.05);
    border-color: rgba(255, 255, 255, 0.2);
  }

  .type-header {
    display: flex;
    align-items: center;
    gap: 6px;
    font-weight: 700;
    font-size: 0.95rem;
    color: #e6edf3;
  }

  .original-text {
    color: #7d8590;
    font-size: 0.9rem;
    text-decoration: line-through;
    word-break: keep-all;
    line-height: 1.5;
  }

  .suggestion {
    background: rgba(31, 111, 235, 0.1);
    border: 1px dashed rgba(47, 129, 247, 0.4);
    border-radius: 6px;
    padding: 12px;
    color: ${(props) => (props.$type === "logic" ? "#8b949e" : "#e6edf3")};
    line-height: 1.5;
    font-size: 0.9rem;
    word-break: keep-all;
  }

  .reason {
    font-size: 0.8rem;
    color: #7d8590;
  }

  .apply-hint {
    margin-top: 4px;
    font-size: 0.85rem;
    color: #e6edf3;
    display: flex;
    align-items: center;
    gap: 6px;
    font-weight: 500;
    padding: 4px 8px;
    border-radius: 6px;
    transition: background 0.2s;
    width: fit-content;

    &:hover {
      background: rgba(255, 255, 255, 0.1);
    }
  }
`;

const SectionTitle = styled.h2`
  font-size: 1.25rem;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 25px;
  font-weight: 600;
`;

const ModalOverlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(5px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
`;

const ModalContent = styled(Card)`
  padding: 30px;
  width: 90%;
  max-width: 500px;
  max-height: 80vh;
  display: flex;
  flex-direction: column;
  /* animation: slideUp 0.3s ease; */

  @keyframes slideUp {
    from {
      transform: translateY(20px);
      opacity: 0;
    }
    to {
      transform: translateY(0);
      opacity: 1;
    }
  }
`;

const DocList = styled.div`
  overflow-y: auto;
  margin: 20px 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const DocItem = styled.div`
  padding: 15px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--surface-border);
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 12px;

  &:hover {
    background: rgba(255, 255, 255, 0.08);
    border-color: var(--primary-color);
  }

  .info {
    flex: 1;
    h4 {
      font-size: 0.95rem;
      margin-bottom: 4px;
    }
    span {
      font-size: 0.75rem;
      color: var(--text-secondary);
    }
  }
`;

export default function AiFeedbackPage() {
  const router = useRouter();
  const { user, status, persona } = useAppContent();
  const [analyzing, setAnalyzing] = useState(false);
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [feedbacks, setFeedbacks] = useState([]);
  const [docHistory, setDocHistory] = useState([]);
  const [content, setContent] = useState("");
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const highlightRef = React.useRef(null);

  React.useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  React.useEffect(() => {
    async function fetchDocs() {
      if (status !== "authenticated" || !user) return;
      const { data } = await getUserReports(user.id || user.email);
      if (data) setDocHistory(data);
    }
    if (status === "authenticated") fetchDocs();
  }, [status, user]);

  if (status === "loading" || !user) return null;

  const handleStartAnalysis = async () => {
    if (!content.trim()) return;
    setAnalyzing(true);
    const results = await getFeedback(content, persona);
    setFeedbacks(results);
    setAnalyzing(false);
  };

  const handleLoadDoc = (doc) => {
    const rawContent = doc.content || "";
    // 호환성 처리: 기존 데이터가 HTML인 경우에만 마크다운으로 변환
    const isHtml = /<[a-z][\s\S]*>/i.test(rawContent);

    if (isHtml) {
      const turndownService = new TurndownService();
      const markdown = turndownService.turndown(rawContent);
      setContent(markdown);
    } else {
      // 이미 마크다운인 경우 그대로 사용
      setContent(rawContent);
    }
    setFeedbacks([]);
    setShowLoadModal(false);
  };

  const handleApplySuggestion = (index) => {
    const item = feedbacks[index];
    // Replace the first occurrence of the original text with the suggestion
    const newContent = content.replace(item.text, item.suggestion);
    setContent(newContent);

    // Remove the applied feedback from the list
    const newFeedbacks = [...feedbacks];
    newFeedbacks.splice(index, 1);
    setFeedbacks(newFeedbacks);
  };

  const handleMouseEnter = (idx) => {
    setHoveredIndex(idx);
    setTimeout(() => {
      const el = document.getElementById(`fb-highlight-${idx}`);
      if (el && highlightRef.current) {
        const container = highlightRef.current;
        const targetTop = el.offsetTop;
        const containerHalfHeight = container.clientHeight / 2;
        const scrollPos = Math.max(0, targetTop - containerHalfHeight);

        container.scrollTo({ top: scrollPos, behavior: "smooth" });

        const textarea = document.getElementById("invisible-editor");
        if (textarea) {
          textarea.scrollTo({ top: scrollPos, behavior: "smooth" });
        }
      }
    }, 50);
  };

  const highlightContent = (text) => {
    let highlighted = text;
    feedbacks.forEach((fb, idx) => {
      const color =
        fb.type === "improve"
          ? "rgba(0, 210, 255, 0.3)"
          : fb.type === "logic"
            ? "rgba(157, 80, 187, 0.3)"
            : "rgba(255, 100, 100, 0.3)";
      const borderColor =
        fb.type === "improve"
          ? "var(--primary-color)"
          : fb.type === "logic"
            ? "var(--secondary-color)"
            : "#ff6464";

      // Escape special characters for regex
      const escapedText = fb.text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`(${escapedText})`, "g");

      const isHovered = hoveredIndex === idx;
      const isDimmed = hoveredIndex !== null && hoveredIndex !== idx;
      const opacityStyle = isDimmed ? "opacity: 0.3;" : "opacity: 1;";
      const hoverStyle = isHovered
        ? "box-shadow: 0 0 0 3px rgba(255,255,255,0.4); z-index: 10; position: relative;"
        : "";

      highlighted = highlighted.replace(
        regex,
        `<span id="fb-highlight-${idx}" style="background: ${color}; border-bottom: 2px solid ${borderColor}; padding: 2px 4px; border-radius: 4px; transition: all 0.3s ease; ${opacityStyle} ${hoverStyle}">$1</span>`,
      );
    });
    return highlighted;
  };

  return (
    <FeedbackPage>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "30px",
        }}
      >
        <h2 style={{ fontSize: "1.8rem" }}>AI Feedback Loop</h2>
        <div style={{ display: "flex", gap: "10px" }}>
          <ButtonOutline onClick={() => setShowLoadModal(true)}>
            <FolderOpen size={18} />
            문서 불러오기
          </ButtonOutline>
          <ButtonPrimary onClick={handleStartAnalysis} disabled={analyzing}>
            {analyzing ? (
              <Loader2 className="animate-spin" size={18} />
            ) : (
              <Wand2 size={18} />
            )}
            {analyzing ? "분석 중..." : "첨삭 시작"}
          </ButtonPrimary>
        </div>
      </header>

      <FeedbackLayout>
        <DocumentPreview>
          <div className="header">
            <h2 style={{ marginBottom: "10px" }}>문서 편집 및 분석</h2>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
              아래 영역에 분석할 글을 붙여넣으세요.
            </p>
          </div>

          <div className="editor-area">
            {analyzing ? (
              <AnalyzingOverlay>
                <div>
                  <Loader2
                    className="animate-spin"
                    size={48}
                    style={{
                      color: "var(--primary-color)",
                      margin: "0 auto 15px",
                    }}
                  />
                  <p>AI가 글을 꼼꼼히 읽고 있습니다...</p>
                </div>
              </AnalyzingOverlay>
            ) : null}

            <InvisibleEditor
              id="invisible-editor"
              $hasFeedbacks={feedbacks.length > 0}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="여기에 분석할 내용을 입력하세요..."
              spellCheck="false"
              onScroll={(e) => {
                if (highlightRef.current) {
                  highlightRef.current.scrollTop = e.target.scrollTop;
                  highlightRef.current.scrollLeft = e.target.scrollLeft;
                }
              }}
            />

            {feedbacks.length > 0 && !analyzing && (
              <HighlightedContent
                ref={highlightRef}
                $isHovering={hoveredIndex !== null}
                dangerouslySetInnerHTML={{ __html: highlightContent(content) }}
              />
            )}
          </div>
        </DocumentPreview>

        <FeedbackSidebar>
          <SectionTitle style={{ fontSize: "1.1rem" }}>
            <MessageSquareQuote
              size={20}
              style={{ color: "var(--primary-color)" }}
            />
            AI 검토 결과
          </SectionTitle>

          {feedbacks.length === 0 && !analyzing && (
            <div className="empty">
              <AlertCircle
                size={40}
                style={{ margin: "0 auto 15px", opacity: 0.5 }}
              />
              <p>
                상단의 [첨삭 시작] 버튼을 눌러
                <br />
                AI의 피드백을 받아보세요.
              </p>
            </div>
          )}

          <div className="items">
            {feedbacks.map((item, idx) => {
              const isLogicOrStructure =
                item.type === "logic" || item.type === "structure";

              let headerText = "맞춤법";
              let accentColor = "#ff6b6b";
              if (item.type === "logic") {
                headerText = "논리 보완";
                accentColor = "#ffbd39";
              } else if (item.type === "improve") {
                headerText = "표현 개선";
                accentColor = "var(--primary-color)";
              }

              return (
                <FeedbackItem
                  key={idx}
                  $type={item.type}
                  onMouseEnter={() => handleMouseEnter(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  <div className="type-header">
                    <CheckCircle size={14} color={accentColor} />
                    {headerText}
                  </div>
                  <div className="original-text">
                    기존: &quot;{item.text}&quot;
                  </div>
                  <div className="suggestion">{item.suggestion}</div>

                  {item.reason && (
                    <div className="reason">💡 {item.reason}</div>
                  )}

                  {!isLogicOrStructure ? (
                    <div
                      className="apply-hint"
                      onClick={() => handleApplySuggestion(idx)}
                    >
                      <Wand2 size={12} />
                      클릭하여 본문에 바로 적용
                    </div>
                  ) : (
                    <div
                      className="apply-hint"
                      style={{
                        color: "#ffbd39",
                        cursor: "default",
                        background: "transparent",
                      }}
                    >
                      <AlertCircle size={12} />
                      추천 제안 (직접 수정 필요)
                    </div>
                  )}
                </FeedbackItem>
              );
            })}
          </div>
        </FeedbackSidebar>
      </FeedbackLayout>

      {showLoadModal && (
        <ModalOverlay onClick={() => setShowLoadModal(false)}>
          <ModalContent onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
              }}
            >
              <h3 style={{ fontSize: "1.2rem", fontWeight: "600" }}>
                내 문서 불러오기
              </h3>
              <button
                onClick={() => setShowLoadModal(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "white",
                  cursor: "pointer",
                }}
              >
                <X size={20} />
              </button>
            </div>

            <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
              첨삭을 진행할 문서를 선택하세요.
            </p>

            <DocList>
              {docHistory.length > 0 ? (
                docHistory.map((doc, idx) => (
                  <DocItem
                    key={doc.id || idx}
                    onClick={() => handleLoadDoc(doc)}
                  >
                    <FileText size={20} color="var(--primary-color)" />
                    <div className="info">
                      <h4>{doc.title}</h4>
                      <span>
                        {doc.date} · {doc.subject || "기타"}
                      </span>
                    </div>
                  </DocItem>
                ))
              ) : (
                <div
                  style={{
                    textAlign: "center",
                    padding: "40px",
                    color: "var(--text-secondary)",
                  }}
                >
                  저장된 문서가 없습니다.
                </div>
              )}
            </DocList>

            <ButtonPrimary onClick={() => setShowLoadModal(false)}>
              닫기
            </ButtonPrimary>
          </ModalContent>
        </ModalOverlay>
      )}
    </FeedbackPage>
  );
}
