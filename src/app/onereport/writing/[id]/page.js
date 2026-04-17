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
} from "lucide-react";
import { useRouter, usePathname, useParams } from "next/navigation";
import { useAppContent } from "@/components/provider/AppContext";
import {
  getReportById,
  createEmptyReport,
  updateReport,
  upsertDraft,
} from "@/app/onereport/_actions/report";
import { generateDraft, getRealtimeSuggestions } from "@/lib/openai";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { alert } from "mdui/functions/alert.js";
import { snackbar } from "mdui/functions/snackbar.js";

import styled, { keyframes } from "styled-components";
import { ColorTokens } from "@/components/styles/SharedStyles";
import { PageLayout } from "@/components/common/PageLayout";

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
  const { user, status, persona } = useAppContent();

  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [isLoadingReport, setIsLoadingReport] = useState(true);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [draft, setDraftState] = useState(null); // Local draft state for report

  const [isRegenerating, setIsRegenerating] = useState(false);
  const [realtimeSuggestions, setRealtimeSuggestions] = useState([]);
  const [isRealtimeLoading, setIsRealtimeLoading] = useState(false);

  const editorRef = useRef(null);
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
      const result = await getRealtimeSuggestions(content, persona);
      const list = Array.isArray(result) ? result : [];
      setRealtimeSuggestions(list.slice(0, 3));
    } catch (e) {
      console.error("Realtime suggestions error:", e);
    } finally {
      setIsRealtimeLoading(false);
    }
  }, [content, persona]);

  const handleRegenerateDraft = async () => {
    if (!title || !id) return;
    setIsRegenerating(true);
    try {
      // 1. AI로 새 초안 생성
      const newDraft = await generateDraft(title, persona);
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
    // draft는 updateReport 대신 upsertDraft로 별도 관리
    // (draft가 없는 새 문서는 draft 없이 저장)
    const { error } = await updateReport(id, {
      title: title || "제목 없는 문서",
      content: content,
      date: new Date().toLocaleDateString(),
    });

    if (error) {
      alert({
        headline: "오류",
        description:
          typeof error === "string"
            ? error
            : error.message || "알 수 없는 오류가 발생했습니다.",
        confirmText: "확인",
      });
    } else {
      snackbar({ message: "문서가 저장되었습니다!" });
    }
  }, [id, title, content]);

  const handleApplyGuide = (item) => {
    if (editorRef.current && editorRef.current.insertText) {
      // 마크다운 형식으로 삽입
      const markdown = `## ${item.heading}\n\n${item.content}\n\n`;
      // LexicalEditor의 insertText는 Selection이 있으면 그곳에, 없으면 끝에 삽입함
      editorRef.current.insertText(markdown);
    }
  };

  const handleExportPdf = async () => {
    if (!content) {
      snackbar({ message: "내보낼 내용이 없습니다." });
      return;
    }

    // PDF 생성을 위한 임시 컨테이너 생성
    const tempContainer = document.createElement("div");
    tempContainer.style.position = "absolute";
    tempContainer.style.top = "-9999px";
    tempContainer.style.left = "0";
    tempContainer.style.width = "210mm"; // A4 너비
    tempContainer.style.minHeight = "297mm"; // A4 높이
    tempContainer.style.padding = "20mm";
    tempContainer.style.backgroundColor = "#ffffff";
    tempContainer.style.color = "#000000";
    tempContainer.style.fontFamily = "sans-serif";
    tempContainer.style.boxSizing = "border-box"; // 패딩 포함 너비 계산

    // XSS 방지: script 태그 제거
    const sanitizedContent = content.replace(
      /<script[^>]*>[\s\S]*?<\/script>/gi,
      "",
    );
    const sanitizedTitle = (title || "제목 없는 문서")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    // 간단한 마크다운 -> HTML 변환 (PDF용)
    const renderMarkdownToHtml = (md) => {
      return md
        .replace(
          /^# (.*$)/gm,
          '<h1 style="font-size: 20pt; margin-top: 20px;">$1</h1>',
        )
        .replace(
          /^## (.*$)/gm,
          '<h2 style="font-size: 16pt; margin-top: 15px;">$1</h2>',
        )
        .replace(
          /^### (.*$)/gm,
          '<h3 style="font-size: 14pt; margin-top: 10px;">$1</h3>',
        )
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.*?)\*/g, "<em>$1</em>")
        .replace(/^\- (.*$)/gm, "<li>$1</li>")
        .replace(/\n\n/g, "</p><p>")
        .replace(/\n/g, "<br>");
    };

    const htmlContent = renderMarkdownToHtml(sanitizedContent);

    // 제목과 내용 추가
    tempContainer.innerHTML = `
      <h1 style="font-size: 24px; margin-bottom: 30px; text-align: center; color: #111; word-break: break-word;">
        ${sanitizedTitle}
      </h1>
      <div style="font-size: 11pt; line-height: 1.8; word-break: break-word; overflow-wrap: break-word; text-align: justify;">
        <p>${htmlContent}</p>
      </div>
    `;

    document.body.appendChild(tempContainer);

    try {
      const canvas = await html2canvas(tempContainer, {
        scale: 2, // 해상도 향상
        useCORS: true,
        logging: false,
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      const pageHeight = pdf.internal.pageSize.getHeight();
      let heightLeft = pdfHeight;
      let position = 0;

      pdf.addImage(imgData, "PNG", 0, position, pdfWidth, pdfHeight);
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position = heightLeft - pdfHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, pdfWidth, pdfHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`${title || "report"}.pdf`);
    } catch (err) {
      console.error("PDF export failed:", err);
      alert({
        headline: "오류",
        description: "PDF 내보내기에 실패했습니다.",
        confirmText: "확인",
      });
    } finally {
      document.body.removeChild(tempContainer);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "S")) {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleSave]);

  const handleApplySuggestion = (item, idx) => {
    if (editorRef.current && editorRef.current.replaceText) {
      if (item.original_text && item.suggestion) {
        editorRef.current.replaceText(item.original_text, item.suggestion);
        // Remove the applied suggestion from the list
        setRealtimeSuggestions((prev) => prev.filter((_, i) => i !== idx));
      }
    }
  };

  if (status === "loading" || !user || isLoadingReport) return null;

  return (
    <PageLayout key={pathname}>
      <Content>
        <mdui-layout>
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
                <mdui-text-field
                  value={title}
                  onInput={(e) => setTitle(e.target.value)}
                  placeholder="제목 없는 리포트"
                  variant="outlined"
                  style={{
                    width: "100%",
                  }}
                ></mdui-text-field>
              </mdui-top-app-bar-title>

              <mdui-button variant="outlined" onClick={handleExportPdf}>
                PDF 내보내기
              </mdui-button>
              <mdui-button variant="filled" onClick={handleSave}>
                <Save slot="icon" size={18} />
                저장하기
              </mdui-button>
            </div>
          </mdui-top-app-bar>

          <mdui-layout-item placement="left" width="380" order="-1">
            <SidebarContent>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: 8,
                }}
              >
                <span style={{ fontSize: "1.1rem", fontWeight: 700 }}>
                  AI Writing Guide
                </span>
              </div>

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

                {realtimeSuggestions.length !== 0}
                {!isRealtimeLoading}

                {(realtimeSuggestions.length !== 0 || !isRealtimeLoading) && (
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
                        headerText = "논리/근거";
                        accentColor = "rgb(var(--mdui-color-tertiary))";
                      } else if (item.type === "structure") {
                        headerText = "단락 구성";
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

                            {item.suggestion && (
                              <div
                                style={{
                                  background:
                                    "rgb(var(--mdui-color-surface-container-high))",
                                  padding: 10,
                                  borderRadius: 8,
                                  fontSize: "0.85rem",
                                }}
                              >
                                {item.original_text && (
                                  <div
                                    style={{
                                      color:
                                        "rgb(var(--mdui-color-on-surface-variant))",
                                      marginBottom: 8,
                                    }}
                                  >
                                    {item.original_text}
                                  </div>
                                )}

                                {item.suggestion}
                              </div>
                            )}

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
                              {!isLogicOrStructure ? (
                                <mdui-button
                                  variant="tonal"
                                  size="small"
                                  onClick={() =>
                                    handleApplySuggestion(item, idx)
                                  }
                                >
                                  <Wand2 slot="icon" size={14} />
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
            style={{ flex: "1", minWidth: "0", height: "calc(100vh - 64px)" }}
          >
            <EditorArea style={{ height: "100%" }}>
              <mdui-card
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
                  className="editor-shell"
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
                    onChange={setContent}
                  />
                </div>
              </mdui-card>
            </EditorArea>
          </mdui-layout-item>
        </mdui-layout>
      </Content>
    </PageLayout>
  );
}

const Content = styled.div`
  width: 100%;
  flex: 1;
  padding: 0 24px;
  padding-top: 16px;
  display: flex;
`;

const EditorArea = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 16px 0;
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
  padding-right: 32px;
  width: 380px;
`;

const SuggestionCard = styled.div`
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
`;
