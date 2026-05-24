"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import dynamic from "next/dynamic";
import {
  Sparkles,
  Save,
  RotateCcw,
  Loader2,
  BookOpen,
  Info,
  Check,
  CheckCircle2,
  Wand2,
  AlertCircle,
  Download,
  BrainCircuit,
  MessageSquarePlus,
  Printer,
} from "lucide-react";
import { useRouter, usePathname, useParams } from "next/navigation";
import { useAppContent } from "@/components/provider/AppContext";
import {
  getReportById,
  createEmptyReport,
  updateReport,
  upsertDraft,
} from "@/app/onereport/_actions/report";
import { generateDraft, getFeedback } from "@/lib/openai";

import { alert } from "mdui/functions/alert.js";
import { snackbar } from "mdui/functions/snackbar.js";

import styled, { keyframes } from "styled-components";
import { ColorTokens } from "@/components/styles/SharedStyles";
import { PageLayout } from "@/components/common/PageLayout";
import AgentSidebar from "@/components/agent/AgentSidebar";
import CommentPanel from "@/components/editor/CommentPanel";

// Lexical Editor Dynamic Import
const LexicalEditor = dynamic(
  () => import("@/components/editor/LexicalEditor"),
  {
    ssr: false,
    loading: () => (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100%",
        }}
      >
        <mdui-circular-progress></mdui-circular-progress>
      </div>
    ),
  },
);

export default function WritingPage() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, status } = useAppContent();

  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [isLoadingReport, setIsLoadingReport] = useState(true);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [draft, setDraftState] = useState(null); // Local draft state for report

  const [isRegenerating, setIsRegenerating] = useState(false);
  const [realtimeSuggestions, setRealtimeSuggestions] = useState([]);
  const [isRealtimeLoading, setIsRealtimeLoading] = useState(false);

  const [isDirty, setIsDirty] = useState(false);
  const saveTimer = useRef(null);

  const editorRef = useRef(null);
  const [isAgentOpen, setIsAgentOpen] = useState(false);
  // 주석 시스템 state
  const [comments, setComments] = useState([]);
  const [activeCommentId, setActiveCommentId] = useState(null);
  const [hasEditorSelection, setHasEditorSelection] = useState(false);
  const [isCommentPanelOpen, setIsCommentPanelOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  // 리포트를 이미 한 번 로드했는지 추적 → 탭 포커스 등으로 재실행 방지
  const hasLoaded = useRef(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  useEffect(() => {
    async function initReport() {
      if (status !== "authenticated" || !user?.id || !id) return;
      // 이미 로드한 경우 재실행 방지 (탭 전환 등 대응)
      if (hasLoaded.current) return;

      setIsLoadingReport(true);
      hasLoaded.current = true;

      const { error, data } = await getReportById(id);

      if (error || !data) {
        // ID가 없거나 잘못된 경우 새로운 리포트 생성
        const { error: createError, data: newReport } = await createEmptyReport(
          user.id,
        );
        if (newReport) {
          router.replace(`/onereport/writing/${newReport.id}`);
        } else {
          hasLoaded.current = false; // 생성 실패 시 재시도 허용
        }
      } else {
        setReport(data);
        setTitle(data.title || "");
        setContent(data.content || "");
        setComments(data.comments || []); // DB에서 주석 데이터 로드
        // draft가 null인 경우(새 빈 문서)도 정상 처리
        setDraftState(data.draft || null);
      }
      setIsLoadingReport(false);
    }

    if (id && status === "authenticated") {
      initReport();
    }
  }, [id, status, user?.id, router]);

  // 수동 첨삭 요청 핸들러
  const handleAnalyzeText = React.useCallback(async () => {
    if (!content || !content.trim()) {
      snackbar({ message: "내용을 입력해주세요." });
      return;
    }

    try {
      setIsRealtimeLoading(true);
      const result = await getFeedback(content);
      const list = Array.isArray(result) ? result : [];
      setRealtimeSuggestions(list);
    } catch (e) {
      console.error("Realtime suggestions error:", e);
    } finally {
      setIsRealtimeLoading(false);
    }
  }, [content]);

  const handleRegenerateDraft = async () => {
    if (!title || !id) return;
    setIsRegenerating(true);
    try {
      // 1. AI로 새 초안 생성
      const newDraft = await generateDraft(title);
      // 2. DB에 저장 (draft가 없던 새 문서도 처음 생성됨)
      const { error, data } = await upsertDraft(id, newDraft);
      if (data) {
        setDraftState(data); // DB 저장 후 로컬 상태 갱신
      } else {
        console.error("Draft 저장 실패:", error);
        setDraftState(newDraft); // 저장 실패해도 로컬에는 반영
      }
    } catch (e) {
      console.error("Draft 재생성 오류:", e);
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleSave = React.useCallback(async () => {
    setIsSaving(true);
    // draft는 updateReport 대신 upsertDraft로 별도 관리
    // (draft가 없는 새 문서는 draft 없이 저장)
    const { error } = await updateReport(id, {
      title: title || "제목 없는 문서",
      content: content,
      comments: comments, // 주석 데이터 저장
      date: new Date().toLocaleDateString(),
    });

    if (error) {
      console.error("Save error:", error);
      snackbar({ message: "저장에 실패했습니다." });
    } else {
      setIsDirty(false);
      snackbar({ message: "성공적으로 저장되었습니다." });
    }
    setIsSaving(false);
  }, [id, title, content, comments]);

  // Auto-save logic
  useEffect(() => {
    if (isDirty) {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        handleSave();
      }, 2000);
    }
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [isDirty, handleSave]);

  const handleApplyGuide = (item) => {
    if (editorRef.current && editorRef.current.insertText) {
      const markdown = `## ${item.heading}\n\n${item.content}\n\n`;
      editorRef.current.insertText(markdown);
    }
  };

  // ── 주석 핸들러 ───────────────────────────────────
  const handleAddComment = React.useCallback((commentId, selectedText) => {
    setComments((prev) => [
      ...prev,
      {
        id: commentId,
        selectedText,
        body: "",
        authorName: user?.name || "나",
        createdAt: new Date().toISOString(),
        isResolved: false,
      },
    ]);
    setIsCommentPanelOpen(true);
    setIsDirty(true);
  }, [user?.name]);

  const handleRemoveComment = React.useCallback((commentId) => {
    setComments((prev) => prev.filter((c) => c.id !== commentId));
    setIsDirty(true);
  }, []);

  const handleResolveComment = React.useCallback((commentId) => {
    setComments((prev) =>
      prev.map((c) => (c.id === commentId ? { ...c, isResolved: true } : c))
    );
    setIsDirty(true);
  }, []);

  const handleAddCommentBody = React.useCallback((commentId, body) => {
    setComments((prev) =>
      prev.map((c) => (c.id === commentId ? { ...c, body } : c))
    );
    setIsDirty(true);
  }, []);

  // 주석 카드 클릭 → 에디터 내 해당 MarkNode로 스크롤
  const handleCommentCardClick = React.useCallback((commentId) => {
    const el = document.querySelector(`[data-comment-id="${commentId}"]`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    setActiveCommentId(commentId);
  }, []);

  const handleActiveCommentChange = React.useCallback((commentId) => {
    setActiveCommentId(commentId);
    if (commentId) {
      setIsCommentPanelOpen(true);
    }
  }, []);

  const handlePrint = () => {
    window.print();
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "S")) {
        e.preventDefault();
        handleSave();
      }
      // Ctrl+I / Cmd+I — AI 에이전트 사이드바 토글
      if ((e.ctrlKey || e.metaKey) && (e.key === "i" || e.key === "I")) {
        e.preventDefault();
        setIsAgentOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleSave]);

  const handleApplySuggestion = (item, idx) => {
    if (editorRef.current && editorRef.current.replaceText) {
      if (item.text && item.suggestion) {
        editorRef.current.replaceText(item.text, item.suggestion);
        // Remove the applied suggestion from the list
        setRealtimeSuggestions((prev) => prev.filter((_, i) => i !== idx));
      }
    }
  };

  if (status === "loading" || !user || isLoadingReport) return null;

  return (
    <PageLayout key={pathname} className="print-block">
      <style>{`
        @page {
          margin: 0;
          size: A4 portrait;
        }

        @media print {
          /* 글로벌 네비게이션, 툴바, 상단 바, 사이드바 숨김 */
          nav,
          .editor-toolbar,
          mdui-top-app-bar,
          mdui-layout-item[placement="left"] {
            display: none !important;
          }

          /* 레이아웃 및 크기 제약 해제 */
          .print-block {
            display: block !important;
            height: auto !important;
            max-height: none !important;
            overflow: visible !important;
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
          }

          /* 에디터 카드 스타일 제거 */
          mdui-card {
            background: transparent !important;
            box-shadow: none !important;
            border: none !important;
            padding: 0 !important;
          }

          /* 프린트 텍스트 색상 및 배경 */
          body {
            background: white !important;
            color: black !important;
          }
        }
      `}</style>
      <Content className="print-block">
        <mdui-layout className="print-block">
          <mdui-top-app-bar variant="flat" style={{ display: "flex" }}>
            <div
              style={{
                flex: 1,
                display: "flex",
                gap: 16,
                alignItems: "center",
              }}
            >
              <mdui-top-app-bar-title style={{ flex: 1 }}>
                <div style={{ position: "relative", flex: 1, display: "flex", alignItems: "center" }}>
                  <mdui-text-field
                    value={title}
                    onInput={(e) => {
                      setTitle(e.target.value);
                      setIsDirty(true);
                    }}
                    placeholder="제목 없는 리포트"
                    variant="outlined"
                    style={{
                      width: "100%",
                    }}
                  ></mdui-text-field>
                  {isDirty && (
                    <div 
                      style={{ 
                        position: "absolute", 
                        right: "-12px", 
                        top: "50%", 
                        transform: "translateY(-50%)",
                        width: "8px", 
                        height: "8px", 
                        borderRadius: "50%", 
                        backgroundColor: "rgb(var(--mdui-color-primary))",
                        boxShadow: "0 0 8px rgb(var(--mdui-color-primary))"
                      }} 
                    />
                  )}
                </div>
              </mdui-top-app-bar-title>

              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <mdui-button variant="tonal" onClick={handlePrint}>
                  <Printer slot="icon" size={18} />
                  인쇄하기
                </mdui-button>
                <mdui-button
                  variant="filled"
                  onClick={handleSave}
                  disabled={isSaving}
                >
                  <Save slot="icon" size={18} />
                  {isSaving ? "저장 중..." : "저장하기"}
                </mdui-button>

                {comments.length > 0 && (
                  <AgentToggleBtn
                    $active={isCommentPanelOpen}
                    onClick={() => setIsCommentPanelOpen((prev) => !prev)}
                    title="주석 목록 열기/닫기"
                    style={{ padding: "8px" }}
                  >
                    <MessageSquarePlus size={16} />
                  </AgentToggleBtn>
                )}

                <AgentToggleBtn
                  $active={isAgentOpen}
                  onClick={() => setIsAgentOpen((prev) => !prev)}
                  title="AI 리서치 에이전트 (Ctrl+I)"
                >
                  <BrainCircuit size={18} />
                  AI 리서치
                </AgentToggleBtn>
              </div>
            </div>
          </mdui-top-app-bar>

          <mdui-layout-item placement="left" width="380" order="-1">
            <SidebarContent>
              {/* 실시간 첨삭 섹션 */}
              <mdui-card
                variant="outlined"
                style={{
                  padding: "8px 16px",
                  display: "flex",
                  gap: 8,
                  flexDirection: "column",
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span style={{ fontWeight: 600 }}>AI 첨삭</span>

                  {isRealtimeLoading ? (
                    <mdui-circular-progress size={24}></mdui-circular-progress>
                  ) : (
                    <mdui-button size="filled" onClick={handleAnalyzeText}>
                      <Sparkles slot="icon" size={14} />
                      분석
                    </mdui-button>
                  )}
                </div>

                {realtimeSuggestions.length !== 0 && !isRealtimeLoading && (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 12,
                    }}
                  >
                    {realtimeSuggestions.map((item, idx) => {
                      const isLogicOrStructure =
                        item.type === "logic" || item.type === "structure";
                      let headerText = "맞춤법";
                      let accentColor = "rgb(var(--mdui-color-error))";
                      if (item.type === "logic") {
                        headerText = "논리 보완";
                        accentColor = "rgb(var(--mdui-color-tertiary))";
                      } else if (item.type === "improve") {
                        headerText = "표현 개선";
                        accentColor = "rgb(var(--mdui-color-primary))";
                      }

                      return (
                        <>
                          <SuggestionCard key={idx} $color={accentColor}>
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 4,
                                color: accentColor,
                              }}
                            >
                              <CheckCircle2 size={16} />

                              <span
                                style={{
                                  fontWeight: 700,
                                  fontSize: "0.9rem",
                                }}
                              >
                                {headerText}
                              </span>
                            </div>

                            <div
                              style={{
                                background:
                                  "rgb(var(--mdui-color-surface-container-high))",
                                padding: 10,
                                borderRadius: 8,
                                fontSize: "0.85rem",
                              }}
                            >
                              {item.text && (
                                <div
                                  style={{
                                    color:
                                      "rgb(var(--mdui-color-on-surface-variant))",
                                    marginBottom: item.suggestion ? 8 : 0,
                                    textDecoration: item.suggestion
                                      ? "line-through"
                                      : "none",
                                  }}
                                >
                                  기존: &quot;{item.text}&quot;
                                </div>
                              )}

                              {item.suggestion && (
                                <div
                                  style={{
                                    color: "rgb(var(--mdui-color-on-surface))",
                                  }}
                                >
                                  제안: {item.suggestion}
                                </div>
                              )}
                            </div>

                            {item.reason && (
                              <div
                                style={{
                                  fontSize: "0.8rem",
                                  color:
                                    "rgb(var(--mdui-color-on-surface-variant))",
                                }}
                              >
                                {item.reason}
                              </div>
                            )}

                            <div
                              style={{
                                display: "flex",
                                justifyContent: "end",
                                alignItems: "center",
                              }}
                            >
                              <mdui-button
                                variant="text"
                                size="small"
                                onClick={() =>
                                  setRealtimeSuggestions((prev) =>
                                    prev.filter((_, i) => i !== idx),
                                  )
                                }
                              >
                                무시
                              </mdui-button>
                              {item.suggestion ? (
                                <mdui-button
                                  variant="tonal"
                                  size="small"
                                  onClick={() =>
                                    handleApplySuggestion(item, idx)
                                  }
                                >
                                  적용하기
                                </mdui-button>
                              ) : (
                                <mdui-button variant="tonal" disabled>
                                  직접 수정 필요
                                </mdui-button>
                              )}
                            </div>
                          </SuggestionCard>

                          {idx !== realtimeSuggestions.length - 1 && (
                            <mdui-divider />
                          )}
                        </>
                      );
                    })}
                  </div>
                )}
              </mdui-card>

              {draft && draft.outline && Array.isArray(draft.outline) ? (
                <>
                  {/* 메타 정보 */}
                  <mdui-card
                    variant="outlined"
                    style={{ padding: 16, flexShrink: 0 }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 12,
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 600,
                          color: "rgb(var(--mdui-color-primary))",
                        }}
                      >
                        가이드 개요
                      </span>
                      {draft.difficulty && (
                        <mdui-chip style={{ fontSize: "0.75rem" }}>
                          난이도 {draft.difficulty}
                        </mdui-chip>
                      )}
                    </div>

                    <div
                      style={{
                        fontSize: "0.85rem",
                        display: "flex",
                        flexDirection: "column",
                        gap: 8,
                      }}
                    >
                      {draft.estimatedLength && (
                        <div>
                          <strong>예상 분량:</strong> {draft.estimatedLength}
                        </div>
                      )}
                      {Array.isArray(draft.evaluationPoints) && (
                        <div>
                          <strong>평가 포인트:</strong>
                          <ul style={{ margin: "4px 0", paddingLeft: 16 }}>
                            {draft.evaluationPoints.slice(0, 3).map((p, i) => (
                              <li key={i}>{p}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </mdui-card>

                  {/* 목차 리스트 */}
                  <mdui-list>
                    {draft.outline.map((item, idx) => (
                      <mdui-list-item
                        key={idx}
                        headline={item.heading}
                        description={item.content}
                        onClick={() => handleApplyGuide(item)}
                        style={{ marginBottom: 8, borderRadius: 12 }}
                      >
                        <Check slot="end-icon" size={16} />
                      </mdui-list-item>
                    ))}
                  </mdui-list>

                  <mdui-button
                    variant="outlined"
                    full-width
                    onClick={handleRegenerateDraft}
                    disabled={isRegenerating}
                  >
                    {isRegenerating ? (
                      <mdui-circular-progress
                        size={18}
                        slot="icon"
                      ></mdui-circular-progress>
                    ) : (
                      <RotateCcw slot="icon" size={18} />
                    )}
                    {isRegenerating ? "다시 구성 중..." : "목차 다시 만들기"}
                  </mdui-button>
                </>
              ) : (
                <div
                  style={{
                    textAlign: "center",
                    padding: "40px 16px",
                    color: "rgb(var(--mdui-color-on-surface-variant))",
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 16,
                    justifyContent: "center",
                  }}
                >
                  <Info size={48} style={{ opacity: 0.3 }} />
                  <p>가이드가 아직 준비되지 않았습니다.</p>
                </div>
              )}
            </SidebarContent>
          </mdui-layout-item>

          <mdui-layout-item
            className="print-block"
            style={{ flex: "1", minWidth: "0", height: "calc(100vh - 64px)" }}
          >
            <div style={{ display: "flex", width: "100%", height: "100%" }}>
              <EditorArea className="print-block" style={{ height: "100%" }}>
                <mdui-card
                  className="print-block"
                  variant="filled"
                  style={{
                    flex: "1",
                    padding: "0",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                    background: "rgb(var(--mdui-color-surface-container-low))",
                    height: "100%",
                  }}
                >
                  <div
                    className="editor-shell print-block"
                    style={{
                      flex: 1,
                      display: "flex",
                      flexDirection: "column",
                      height: "100%",
                    }}
                  >
                    <LexicalEditor
                      ref={editorRef}
                      value={content}
                      onChange={(val) => {
                        setContent(val);
                        setIsDirty(true);
                      }}
                      onAddComment={handleAddComment}
                      onRemoveComment={handleRemoveComment}
                      onSelectionChange={setHasEditorSelection}
                      onActiveCommentChange={handleActiveCommentChange}
                    />
                  </div>
                </mdui-card>
              </EditorArea>

              {/* 주석 패널 — 에디터 우측 사이드바 (표준 Flexbox 사용) */}
              {comments.length > 0 && isCommentPanelOpen && (
                <div style={{ width: 280, flexShrink: 0, height: "100%" }}>
                  <CommentPanelWrapper>
                    <CommentPanel
                      comments={comments}
                      activeCommentId={activeCommentId}
                      onResolve={handleResolveComment}
                      onDelete={(id) => {
                        if (editorRef.current?.removeComment) {
                          editorRef.current.removeComment(id);
                        }
                        handleRemoveComment(id);
                      }}
                      onCommentClick={handleCommentCardClick}
                      onAddCommentBody={handleAddCommentBody}
                      onClose={() => setIsCommentPanelOpen(false)}
                    />
                  </CommentPanelWrapper>
                </div>
              )}
            </div>
          </mdui-layout-item>
        </mdui-layout>
      </Content>

      {/* AI 리서치 에이전트 사이드바 */}
      <AgentSidebar
        isOpen={isAgentOpen}
        onClose={() => setIsAgentOpen(false)}
        onOpen={() => setIsAgentOpen(true)}
        editorRef={editorRef}
        currentDocument={content}
      />
    </PageLayout>
  );
}

// AI 에이전트 토글 버튼
const AgentToggleBtn = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 10px;
  border: 1px solid
    ${({ $active }) =>
      $active ? "rgb(var(--mdui-color-primary))" : "var(--mdui-color-outline-variant)"};
  background: ${({ $active }) =>
    $active ? "rgb(var(--mdui-color-primary-container))" : "transparent"};
  color: ${({ $active }) =>
    $active
      ? "rgb(var(--mdui-color-on-primary-container))"
      : "rgb(var(--mdui-color-on-surface-variant))"};
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.18s;
  white-space: nowrap;

  &:hover {
    background: rgb(var(--mdui-color-primary-container));
    border-color: rgb(var(--mdui-color-primary));
    color: rgb(var(--mdui-color-on-primary-container));
  }
`;

const Content = styled.div`
  width: 100%;
  flex: 1;
  display: flex;
  height: calc(100vh - 64px);
`;

const EditorArea = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 16px 24px;
  gap: 24px;
  overflow-y: auto;
  background: transparent;
`;

const SidebarContent = styled.div`
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow-y: auto;
  padding: 16px 24px;
  border-right: 1px solid rgb(var(--mdui-color-outline-variant));
`;

const SuggestionCard = styled.div`
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const CommentPanelWrapper = styled.div`
  width: 100%;
  height: 100%;
  background: rgb(var(--mdui-color-surface));
  border-left: 1px solid rgb(var(--mdui-color-outline-variant));
  display: flex;
  flex-direction: column;
`;
