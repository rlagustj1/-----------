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
  History,
} from "lucide-react";
import { useRouter, usePathname, useParams } from "next/navigation";
import { useAppContent } from "@/components/provider/AppContext";
import {
  getReportById,
  createEmptyReport,
  updateReport,
  upsertDraft,
  saveReportRevision,
  getReportRevisions,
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
  // Yjs 마이그레이션: content state 제거 → initialContent만 보관 (Yjs가 단일 소스)
  const [initialContent, setInitialContent] = useState("");
  const [draft, setDraftState] = useState(null); // Local draft state for report
  const [guideTopic, setGuideTopic] = useState("");

  const [isRegenerating, setIsRegenerating] = useState(false);
  const [realtimeSuggestions, setRealtimeSuggestions] = useState([]);
  const [isRealtimeLoading, setIsRealtimeLoading] = useState(false);

  const [isSaving, setIsSaving] = useState(false);

  const editorRef = useRef(null);
  const [isAgentOpen, setIsAgentOpen] = useState(false);
  // 주석 시스템 state
  const [comments, setComments] = useState([]);
  const [activeCommentId, setActiveCommentId] = useState(null);
  const [hasEditorSelection, setHasEditorSelection] = useState(false);
  const [isCommentPanelOpen, setIsCommentPanelOpen] = useState(false);
  
  // 리비전(수정 로그) 시스템 state
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [revisions, setRevisions] = useState([]);
  const [isFetchingRevisions, setIsFetchingRevisions] = useState(false);

  // 리포트를 이미 한 번 로드했는지 추적 (로드된 ID를 저장하여 중복 로드 방지)
  const hasLoaded = useRef(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  useEffect(() => {
    async function initReport() {
      if (status !== "authenticated" || !user?.id || !id) return;
      // 이미 이 ID의 리포트를 로드한 경우 재실행 방지
      if (hasLoaded.current === id) return;

      setIsLoadingReport(true);
      hasLoaded.current = id;

      const { error, data } = await getReportById(id);

      if (error || !data) {
        snackbar({ message: error || "존재하지 않는 리포트입니다." });
        hasLoaded.current = null; // 실패 시 다시 시도할 수 있도록 초기화
        router.replace("/onereport");
      } else {
        setReport(data);
        setTitle(data.title || "");
        // Yjs 부트스트랩용 초기 콘텐츠 (Yjs Doc에 데이터가 없을 때만 사용됨)
        setInitialContent(data.content || "");
        setComments([]); // Yjs yComments 맵을 통해 실시간 동기화됨 (handleCommentsSync 참고)
        // draft가 null인 경우(새 빈 문서)도 정상 처리
        setDraftState(data.draft || null);

        // Guest일 경우 로컬스토리지에 공유 문서 방문 기록 저장 (문서 편집 목록 연동용)
        if (user?.id && data.userId && user.id !== data.userId) {
          try {
            const sharedDocs = JSON.parse(localStorage.getItem("sharedReports") || "[]");
            const newDoc = {
              id: id,
              title: data.title || "제목 없는 문서",
              subject: data.subject || "기타",
              date: new Date().toLocaleDateString(),
              isShared: true,
              userId: data.userId
            };
            const filtered = sharedDocs.filter(d => d.id !== id);
            filtered.unshift(newDoc);
            localStorage.setItem("sharedReports", JSON.stringify(filtered.slice(0, 20)));
          } catch (e) {
            console.error("Failed to save shared document to localStorage", e);
          }
        }
      }
      setIsLoadingReport(false);
    }

    if (id && status === "authenticated") {
      initReport();
    }
  }, [id, status, user?.id, router]);

  // 수동 첨삭 요청 핸들러 — AI에게 에디터의 순수 텍스트를 전달합니다.
  const handleAnalyzeText = React.useCallback(async () => {
    const textContent = editorRef.current?.getTextContent?.() || "";
    if (!textContent.trim()) {
      snackbar({ message: "내용을 입력해주세요." });
      return;
    }

    try {
      setIsRealtimeLoading(true);
      const result = await getFeedback(textContent);
      const list = Array.isArray(result) ? result : [];
      setRealtimeSuggestions(list);
    } catch (e) {
      console.error("Realtime suggestions error:", e);
      snackbar({ message: "AI 첨삭 중 오류가 발생했습니다." });
    } finally {
      setIsRealtimeLoading(false);
    }
  }, []);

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

  const handleGenerateDraftFromTopic = async () => {
    if (!guideTopic.trim() || !id) return;
    setIsRegenerating(true);
    try {
      const newDraft = await generateDraft(guideTopic);
      const { error, data } = await upsertDraft(id, newDraft);
      if (data) {
        setDraftState(data);
      } else {
        console.error("Draft 저장 실패:", error);
        setDraftState(newDraft);
      }
      if (!title || title === "제목 없는 문서" || title === "제목 없는 리포트") {
        setTitle(guideTopic);
      }
    } catch (e) {
      console.error("Draft 생성 오류:", e);
    } finally {
      setIsRegenerating(false);
    }
  };

  // handleSave — Yjs: editorRef.getSnapshot()으로 현재 에디터 JSON을 직접 읽음
  const handleSave = React.useCallback(async () => {
    setIsSaving(true);
    const snapshot = editorRef.current?.getSnapshot?.() || "";
    const { error } = await updateReport(id, {
      title: title || "제목 없는 문서",
      content: snapshot,
      date: new Date().toLocaleDateString(),
    });

    if (error) {
      console.error("Save error:", error);
      snackbar({ message: "저장에 실패했습니다." });
    } else {
      // 수동 저장 성공 시 리비전 스냅샷도 생성
      if (snapshot) {
        await saveReportRevision(id, snapshot);
      }
      snackbar({ message: "성공적으로 저장 및 수정 로그가 생성되었습니다." });
    }
    setIsSaving(false);
  }, [id, title, comments]);

  const handleHistoryOpen = async () => {
    setIsHistoryOpen(true);
    setIsFetchingRevisions(true);
    const { error, data } = await getReportRevisions(id);
    if (error) {
      snackbar({ message: "수정 로그를 불러오는데 실패했습니다." });
    } else {
      setRevisions(data || []);
    }
    setIsFetchingRevisions(false);
  };
  
  const handleRestoreRevision = async (content) => {
    if (confirm("현재 편집 중인 내용이 이 버전으로 덮어씌워집니다. 계속하시겠습니까?")) {
      try {
        if (editorRef.current) {
          const editor = editorRef.current;
          const parsedState = editor.parseEditorState(content);
          editor.setEditorState(parsedState);
        }

        setIsSaving(true);
        const { error } = await updateReport(id, {
          title: title || "제목 없는 문서",
          content: content,
          date: new Date().toLocaleDateString(),
        });
        setIsSaving(false);

        if (error) {
          snackbar({ message: "복구 중 오류가 발생했습니다." });
        } else {
          snackbar({ message: "성공적으로 복구되었습니다." });
          setIsHistoryOpen(false);
        }
      } catch (e) {
        console.error("Restore error:", e);
        snackbar({ message: "버전 복구 적용에 실패했습니다." });
        setIsSaving(false);
      }
    }
  };

  /**
   * onSnapshot — OnChangeSnapshotPlugin에서 2초 디바운스 후 호출됨
   * Yjs 변경(로컬 + 원격 모두 포함)을 DB에 자동 저장
   */
  const handleSnapshot = React.useCallback(async (contentJson) => {
    if (!id) return;
    await updateReport(id, {
      title: title || "제목 없는 문서",
      content: contentJson,
      date: new Date().toLocaleDateString(),
    });
  }, [id, title]);

  const handleApplyGuide = (item) => {
    if (editorRef.current && editorRef.current.insertText) {
      const markdown = `## ${item.heading}\n\n${item.content}\n\n`;
      editorRef.current.insertText(markdown);
    }
  };

  // ── 주석 핸들러 ───────────────────────────────────
  const handleAddComment = React.useCallback((commentId, selectedText) => {
    const newComment = {
      id: commentId,
      selectedText,
      body: "",
      authorName: user?.name || "나",
      createdAt: new Date().toISOString(),
      isResolved: false,
    };
    if (editorRef.current?.syncComment) {
      editorRef.current.syncComment(newComment);
    } else {
      // Fallback for offline mode or before provider init
      setComments((prev) => [...prev, newComment]);
    }
    setIsCommentPanelOpen(true);
  }, [user?.name]);

  const handleRemoveComment = React.useCallback((commentId) => {
    if (editorRef.current?.deleteSharedComment) {
      editorRef.current.deleteSharedComment(commentId);
    } else {
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    }
  }, []);

  const handleResolveComment = React.useCallback((commentId) => {
    const c = comments.find(c => c.id === commentId);
    if (c && editorRef.current?.syncComment) {
      editorRef.current.syncComment({ ...c, isResolved: true });
    } else {
      setComments((prev) => prev.map((c) => (c.id === commentId ? { ...c, isResolved: true } : c)));
    }
  }, [comments]);

  const handleAddCommentBody = React.useCallback((commentId, body) => {
    const c = comments.find(c => c.id === commentId);
    if (c && editorRef.current?.syncComment) {
      editorRef.current.syncComment({ ...c, body });
    } else {
      setComments((prev) => prev.map((c) => (c.id === commentId ? { ...c, body } : c)));
    }
  }, [comments]);

  const handleCommentsSync = React.useCallback((syncedComments) => {
    // Yjs 맵은 순서가 보장되지 않을 수 있으므로 생성 시간 기준으로 정렬
    const sortedComments = [...syncedComments].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    setComments(sortedComments);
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
                    }}
                    placeholder="제목 없는 리포트"
                    variant="outlined"
                    style={{
                      width: "100%",
                    }}
                  ></mdui-text-field>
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

                <AgentToggleBtn
                  $active={isHistoryOpen}
                  onClick={handleHistoryOpen}
                  title="문서 수정 기록 보기"
                  style={{ padding: "8px" }}
                >
                  <History size={16} />
                </AgentToggleBtn>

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

          <mdui-layout-item placement="left" style={{ width: "380px", minWidth: "380px", maxWidth: "380px" }} order="-1">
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
                  <mdui-list style={{ width: "100%", overflow: "hidden" }}>
                    {draft.outline.map((item, idx) => (
                      <mdui-list-item
                        key={idx}
                        headline={item.heading}
                        description={item.content}
                        onClick={() => handleApplyGuide(item)}
                        style={{ marginBottom: 8, borderRadius: 12, whiteSpace: "normal" }}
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
                  <Wand2 size={48} style={{ opacity: 0.3 }} />
                  <p style={{ margin: 0, lineHeight: 1.5, wordBreak: "keep-all" }}>
                    작성할 보고서의 주제를 입력하면<br/>AI가 개요와 목차를 추천해 드립니다.
                  </p>
                  
                  <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 8, marginTop: 16 }}>
                    <mdui-text-field
                      value={guideTopic}
                      onInput={(e) => setGuideTopic(e.target.value)}
                      placeholder="예: 인공지능이 교육에 미치는 영향"
                      variant="outlined"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleGenerateDraftFromTopic();
                      }}
                    ></mdui-text-field>
                    
                    <mdui-button 
                      variant="filled" 
                      onClick={handleGenerateDraftFromTopic}
                      disabled={isRegenerating || !guideTopic.trim()}
                      style={{ marginTop: 8 }}
                    >
                      {isRegenerating ? (
                        <mdui-circular-progress size={18} slot="icon"></mdui-circular-progress>
                      ) : (
                        <Sparkles slot="icon" size={18} />
                      )}
                      {isRegenerating ? "가이드 생성 중..." : "AI 가이드 생성"}
                    </mdui-button>
                  </div>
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
                      editorRef={editorRef}
                      documentId={id}
                      username={user?.name || "익명"}
                      userId={user?.id}
                      initialContent={initialContent}
                      onSnapshot={handleSnapshot}
                      onAddComment={handleAddComment}
                      onRemoveComment={handleRemoveComment}
                      onSelectionChange={setHasEditorSelection}
                      onActiveCommentChange={handleActiveCommentChange}
                      onCommentsSync={handleCommentsSync}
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
      />

      {/* 수정 기록(리비전) 다이얼로그 */}
      <mdui-dialog
        open={isHistoryOpen ? true : undefined}
        onClosed={() => setIsHistoryOpen(false)}
        close-on-overlay-click
        headline="문서 수정 기록"
        style={{ width: "90%", maxWidth: "600px" }}
      >
        <div style={{ maxHeight: "60vh", overflowY: "auto", padding: "8px 0" }}>
          {isFetchingRevisions ? (
            <div style={{ display: "flex", justifyContent: "center", padding: "20px" }}>
              <mdui-circular-progress></mdui-circular-progress>
            </div>
          ) : revisions.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 20px", color: "rgb(var(--mdui-color-on-surface-variant))" }}>
              <History size={48} style={{ opacity: 0.5, marginBottom: "16px" }} />
              <p>저장된 수정 기록이 없습니다.</p>
              <p style={{ fontSize: "0.85rem", opacity: 0.7 }}>'저장하기' 버튼을 누르면 수정 기록이 생성됩니다.</p>
            </div>
          ) : (
            <mdui-list>
              {revisions.map((rev) => (
                <mdui-list-item key={rev.id} style={{ borderBottom: "1px solid rgb(var(--mdui-color-outline-variant))", padding: "12px 0" }}>
                  <div slot="headline">
                    {new Date(rev.createdAt).toLocaleString()}
                  </div>
                  <div slot="description" style={{ fontSize: "0.85rem", opacity: 0.8, marginTop: "4px" }}>
                    수동 저장됨 (ID: {rev.id.slice(-6)})
                  </div>
                  <mdui-button
                    slot="end"
                    variant="tonal"
                    icon="restore"
                    onClick={() => handleRestoreRevision(rev.content)}
                  >
                    이 버전으로 복구
                  </mdui-button>
                </mdui-list-item>
              ))}
            </mdui-list>
          )}
        </div>
        <div slot="action">
          <mdui-button variant="text" onClick={() => setIsHistoryOpen(false)}>닫기</mdui-button>
        </div>
      </mdui-dialog>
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
  overflow: hidden;
  background: transparent;
`;

const SidebarContent = styled.div`
  max-height: calc(100vh - 64px);
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 16px 24px;
  border-right: 1px solid rgb(var(--mdui-color-outline-variant));
  box-sizing: border-box;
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
