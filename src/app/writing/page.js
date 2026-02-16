"use client";

import React, { useState, useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import {
  Sparkles,
  Save,
  RotateCcw,
  Loader2,
  BookOpen,
  Info,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useAppContent } from "@/components/AppContext";
import { generateDraft } from "@/lib/gemini";

import styled from "styled-components";
import { ButtonPrimary, ButtonOutline } from "@/components/styles/SharedStyles";

import { Card, ClickableCard } from "@/components/common/Card";

const WritingWorkspace = styled.div`
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: 30px;
  height: calc(100vh - 180px);

  @media (max-width: 1000px) {
    grid-template-columns: 1fr;
    height: auto;
  }
`;

const AiGuideSidebar = styled(Card)`
  padding: 25px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;

  h3 {
    font-size: 1.1rem;
    margin-bottom: 20px;
    display: flex;
    align-items: center;
    gap: 8px;
  }
`;

const GuideItem = styled.div`
  margin-bottom: 25px;

  h4 {
    font-size: 0.95rem;
    color: var(--primary-color);
    margin-bottom: 8px;
    font-weight: 600;
  }

  p {
    font-size: 0.85rem;
    color: var(--text-secondary);
    line-height: 1.6;
  }
`;

const EditorArea = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  height: 100%;
`;

const EditorHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;

  input {
    background: transparent;
    border: none;
    font-size: 1.5rem;
    font-weight: 700;
    color: white;
    width: 70%;
    outline: none;

    &::placeholder {
      opacity: 0.3;
    }
  }
`;

const EditorContainer = styled(Card)`
  flex: 1;
  margin-bottom: 40px;
  padding: 20px;
  overflow: hidden;
  display: flex;
  flex-direction: column;

  /* Lexical Editor Styles */
  .editor-shell {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
`;

// Lexical Editor Dynamic Import
const LexicalEditor = dynamic(
  () => import("@/components/editor/LexicalEditor"),
  {
    ssr: false,
    loading: () => <div style={{ padding: "40px" }}>에디터 로딩 중...</div>,
  },
);

export default function WritingPage() {
  const router = useRouter();
  const {
    persona,
    selectedTopic,
    draft,
    setDraft,
    initialContent,
    setRecentHistory,
  } = useAppContent();

  const [title, setTitle] = useState(selectedTopic?.title || "");
  const [content, setContent] = useState(initialContent || "");
  const [isRegenerating, setIsRegenerating] = useState(false);

  useEffect(() => {
    if (selectedTopic) {
      setTitle(selectedTopic.title || "");
    }
  }, [selectedTopic]);

  const handleRegenerateDraft = async () => {
    if (!selectedTopic?.title) return;
    setIsRegenerating(true);
    const newDraft = await generateDraft(selectedTopic.title, persona);
    setDraft(newDraft);
    setIsRegenerating(false);
  };

  const handleSave = () => {
    const newDoc = {
      title: title || "제목 없는 문서",
      date: new Date().toLocaleDateString(),
      content: content,
      draft: draft,
    };
    setRecentHistory((prev) => [newDoc, ...prev]);
    alert("문서가 저장되었습니다!");
    router.push("/");
  };

  return (
    <WritingWorkspace>
      <AiGuideSidebar>
        <h3>
          <Sparkles size={18} style={{ color: "#ffbd39" }} />
          AI Writing Guide
        </h3>

        {draft && draft.outline && Array.isArray(draft.outline) ? (
          <>
            <div style={{ flex: 1 }}>
              {draft.outline.map((item, idx) => (
                <GuideItem key={idx}>
                  <h4>{item.h}</h4>
                  <p>{item.p}</p>
                </GuideItem>
              ))}
            </div>
            <ButtonOutline
              style={{ marginTop: "20px", width: "100%", fontSize: "0.85rem" }}
              onClick={handleRegenerateDraft}
              disabled={isRegenerating}
            >
              {isRegenerating ? (
                <Loader2 className="animate-spin" size={14} />
              ) : (
                <RotateCcw size={14} />
              )}
              {isRegenerating ? "다시 구성 중..." : "목차 다시 만들기"}
            </ButtonOutline>
          </>
        ) : (
          <div
            style={{
              padding: "40px 0",
              textAlign: "center",
              color: "var(--text-secondary)",
              fontSize: "0.9rem",
            }}
          >
            <Info size={32} style={{ margin: "0 auto 15px", opacity: 0.5 }} />
            <p>
              리서치 탭에서 주제를 선정하거나
              <br />
              집필을 시작하면 AI 가이드가 제공됩니다.
            </p>
          </div>
        )}
      </AiGuideSidebar>

      <EditorArea>
        <EditorHeader>
          <input
            placeholder="문서 제목을 입력하세요"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <div style={{ display: "flex", gap: "10px" }}>
            <ButtonOutline onClick={() => router.push("/")}>
              나가기
            </ButtonOutline>
            <ButtonPrimary onClick={handleSave}>
              <Save size={18} />
              저장하기
            </ButtonPrimary>
          </div>
        </EditorHeader>

        <EditorContainer>
          <LexicalEditor
            value={content}
            onChange={setContent}
            placeholder="여기에 내용을 작성하세요."
          />
        </EditorContainer>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            color: "var(--text-secondary)",
            fontSize: "0.85rem",
          }}
        >
          <BookOpen size={16} />
          <span>
            팁: 서론에는 연구 동기를, 결론에는 본인의 생각을 담아보세요.
          </span>
        </div>
      </EditorArea>
    </WritingWorkspace>
  );
}
