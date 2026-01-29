"use client";

import React, { useState } from "react";
import {
  Wand2,
  AlertCircle,
  CheckCircle,
  MessageSquareQuote,
  Loader2,
} from "lucide-react";
import { useAppContent } from "@/components/AppContext";
import { getFeedback } from "@/lib/gemini";

import styled from "styled-components";
import { ButtonPrimary } from "@/components/styles/SharedStyles";

import { Card, ClickableCard } from "@/components/common/Card";

const FeedbackPage = styled.div`
  /* Standard page layout */
`;

const FeedbackLayout = styled.div`
  display: grid;
  grid-template-columns: 1fr 350px;
  gap: 30px;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

const DocumentPreview = styled(Card)`
  padding: 0;
  min-height: 600px;
  display: flex;
  flex-direction: column;

  .header {
    padding: 40px;
    border-bottom: 1px solid var(--surface-border);
  }

  .editor-area {
    flex: 1;
    position: relative;
    padding: 40px;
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

const InvisibleEditor = styled.textarea`
  width: 100%;
  height: 100%;
  background: transparent;
  border: none;
  color: white;
  font-size: 1.1rem;
  line-height: 2;
  font-family: inherit;
  resize: none;
  outline: none;
  position: ${(props) => (props.isHidden ? "absolute" : "relative")};
  z-index: ${(props) => (props.isHidden ? 1 : 2)};
  opacity: ${(props) => (props.isHidden ? 0 : 1)};
`;

const HighlightedContent = styled.div`
  font-size: 1.1rem;
  line-height: 2;
  white-space: pre-wrap;
  position: relative;
  z-index: 2;
  cursor: text;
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
  padding: 15px;
  font-size: 0.85rem;
  border-left: 4px solid
    ${(props) =>
      props.type === "improve"
        ? "var(--primary-color)"
        : props.type === "logic"
          ? "var(--secondary-color)"
          : "#ff6464"};

  .type-header {
    display: flex;
    align-items: center;
    gap: 5px;
    margin-bottom: 8px;
    font-weight: 600;
  }

  .original-text {
    color: var(--text-secondary);
    margin-bottom: 8px;
  }

  .suggestion {
    color: white;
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

export default function AiFeedbackPage() {
  const { persona } = useAppContent();
  const [analyzing, setAnalyzing] = useState(false);
  const [feedbacks, setFeedbacks] = useState([]);
  const [content, setContent] = useState(
    '최근 인공지능 기술의 급격한 발전으로 인한 창작 생태계의 변화가 두드러지고 있다.\n\n현행법상 저작물의 정의인 "인간의 사상 또는 감정을 표현한 창작물" 조항에 따르면 AI의 단독 창작물은 보호받기 어렵다.\n\n이에 따른 각 국가 및 기술의대응 전략은 상이하게 나타난다...',
  );

  const handleStartAnalysis = async () => {
    if (!content.trim()) return;
    setAnalyzing(true);
    const results = await getFeedback(content, persona);
    setFeedbacks(results);
    setAnalyzing(false);
  };

  const highlightContent = (text) => {
    let highlighted = text;
    feedbacks.forEach((fb) => {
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

      highlighted = highlighted.replace(
        regex,
        `<span style="background: ${color}; border-bottom: 2px solid ${borderColor}; padding: 2px 0;">$1</span>`,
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
        <ButtonPrimary onClick={handleStartAnalysis} disabled={analyzing}>
          {analyzing ? (
            <Loader2 className="animate-spin" size={18} />
          ) : (
            <Wand2 size={18} />
          )}
          {analyzing ? "분석 중..." : "첨삭 시작"}
        </ButtonPrimary>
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
              isHidden={feedbacks.length > 0}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="여기에 분석할 내용을 입력하세요..."
            />

            {feedbacks.length > 0 && !analyzing && (
              <HighlightedContent
                dangerouslySetInnerHTML={{ __html: highlightContent(content) }}
                onClick={() => setFeedbacks([])} // Click to re-edit
              />
            )}

            {feedbacks.length > 0 && (
              <p
                style={{
                  marginTop: "20px",
                  fontSize: "0.8rem",
                  color: "var(--text-secondary)",
                }}
              >
                * 하이라이트된 텍스트를 클릭하면 다시 편집할 수 있습니다.
              </p>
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
            {feedbacks.map((item, idx) => (
              <FeedbackItem key={idx} type={item.type}>
                <div className="type-header">
                  <CheckCircle size={14} />
                  {item.type === "improve"
                    ? "표현 개선"
                    : item.type === "logic"
                      ? "논리 보완"
                      : "맞춤법"}
                </div>
                <p className="original-text">원문: "{item.text}"</p>
                <p className="suggestion">
                  <strong>AI 제안:</strong> {item.suggestion}
                </p>
              </FeedbackItem>
            ))}
          </div>
        </FeedbackSidebar>
      </FeedbackLayout>
    </FeedbackPage>
  );
}
