"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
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

import styled from "styled-components";
import { ButtonPrimary, ButtonOutline } from "@/components/styles/SharedStyles";

import { Card } from "@/components/common/Card";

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
  const pathname = usePathname();
  const { user, status, persona } = useAppContent();

  const { id } = useParams();
  // const [report, setReport] = useState(null); 삭제됨 (미사용)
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
        console.error("New report creation error (if any):", createError);
        if (newReport) {
          router.replace(`/onereport/writing/${newReport.id}`);
        } else {
          hasLoaded.current = false; // 생성 실패 시 재시도 허용
        }
      } else {
        // setReport(data); 삭제됨 (미사용)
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
  const handleAnalyzeText = async () => {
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
  };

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

  const handleSave = useCallback(async () => {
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
    <WritingWorkspace key={pathname}>
      <AiGuideSidebar>
        <h3>AI Writing Guide</h3>

        {draft && draft.outline && Array.isArray(draft.outline) ? (
          <>
            {/* 실시간 첨삭 섹션 - 가장 위에 배치 */}
            <div
              style={{
                marginBottom: "18px",
                padding: "12px 14px",
                borderRadius: "12px",
                background: "rgba(255, 255, 255, 0.02)",
                border: "1px solid rgba(255, 255, 255, 0.06)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "10px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <AlertCircle size={14} style={{ color: "#ff6b6b" }} />
                  <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                    실시간 첨삭 (최대 3개 제안)
                  </span>
                </div>
                {isRealtimeLoading ? (
                  <span
                    style={{
                      fontSize: "0.7rem",
                      color: "var(--text-secondary)",
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Loader2 className="animate-spin" size={12} />
                    분석 중...
                  </span>
                ) : (
                  <ButtonOutline
                    onClick={handleAnalyzeText}
                    style={{
                      fontSize: "0.75rem",
                      padding: "4px 10px",
                      height: "auto",
                      minHeight: "28px",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <Sparkles size={12} style={{ marginRight: 4 }} />
                    분석하기
                  </ButtonOutline>
                )}
              </div>

              {realtimeSuggestions.length === 0 && !isRealtimeLoading ? (
                <p
                  style={{
                    fontSize: "0.8rem",
                    color: "var(--text-secondary)",
                    margin: 0,
                  }}
                >
                  버튼을 누르면, AI가 첨삭 포인트를 분석해 드립니다.
                </p>
              ) : (
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 10 }}
                >
                  {realtimeSuggestions.map((item, idx) => {
                    const isLogicOrStructure =
                      item.type === "logic" || item.type === "structure";

                    let headerText = "맞춤법";
                    let accentColor = "#ff6b6b";
                    if (item.type === "logic") {
                      headerText = "논리/근거";
                      accentColor = "#ffbd39";
                    } else if (item.type === "structure") {
                      headerText = "단락 구성";
                      accentColor = "#4dabf7";
                    }

                    return (
                      <div
                        key={idx}
                        onMouseEnter={() => {
                          if (
                            item.original_text &&
                            editorRef.current?.highlightAndScrollToText
                          ) {
                            editorRef.current.highlightAndScrollToText(
                              item.original_text,
                            );
                          }
                        }}
                        style={{
                          padding: "16px 20px",
                          borderRadius: "12px",
                          background: "#161b22", // 어두운 배경
                          border: "1px solid rgba(255, 255, 255, 0.08)",
                          borderLeft: `5px solid ${accentColor}`,
                          fontSize: "0.85rem",
                          transition: "all 0.2s ease-in-out",
                          cursor: "pointer",
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                        }}
                      >
                        {/* 헤더 */}
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                          }}
                        >
                          <CheckCircle2 size={16} color={accentColor} />
                          <span
                            style={{
                              fontWeight: 700,
                              fontSize: "0.95rem",
                              color: "#e6edf3",
                            }}
                          >
                            {headerText}
                          </span>
                        </div>

                        {/* 기존 원문 (취소선) */}
                        {item.original_text && (
                          <div
                            style={{
                              color: "#7d8590",
                              fontSize: "0.9rem",
                              textDecoration: "line-through",
                              wordBreak: "keep-all",
                              lineHeight: 1.5,
                            }}
                          >
                            기존: &quot;{item.original_text}&quot;
                          </div>
                        )}

                        {/* 추천 대치어 (점선 박스) */}
                        {item.suggestion && (
                          <div
                            style={{
                              background: "rgba(31, 111, 235, 0.1)", // 은은한 파란색 배경 (사진과 유사)
                              border: "1px dashed rgba(47, 129, 247, 0.4)",
                              borderRadius: "6px",
                              padding: "12px",
                              color: isLogicOrStructure ? "#8b949e" : "#e6edf3",
                              lineHeight: "1.5",
                              fontSize: "0.9rem",
                              wordBreak: "keep-all",
                            }}
                          >
                            {item.suggestion}
                          </div>
                        )}

                        {/* 도움말 */}
                        {item.reason && (
                          <div style={{ fontSize: "0.8rem", color: "#7d8590" }}>
                            💡 {item.reason}
                          </div>
                        )}

                        {/* 본문 적용 액션 (논리/구조가 아닐 때만) */}
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginTop: "4px",
                          }}
                        >
                          <ButtonOutline
                            style={{
                              padding: "4px 8px",
                              fontSize: "0.75rem",
                              borderRadius: "6px",
                              borderColor: "transparent",
                              background: "rgba(255, 255, 255, 0.05)",
                              color: "#8b949e",
                            }}
                            onClick={() =>
                              setRealtimeSuggestions((prev) =>
                                prev.filter((_, i) => i !== idx),
                              )
                            }
                          >
                            무시
                          </ButtonOutline>

                          {!isLogicOrStructure ? (
                            <div
                              onClick={() => handleApplySuggestion(item, idx)}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "6px",
                                color: "#e6edf3",
                                fontSize: "0.85rem",
                                fontWeight: 500,
                                cursor: "pointer",
                                padding: "4px 8px",
                                borderRadius: "6px",
                                transition: "background 0.2s",
                              }}
                              onMouseOver={(e) =>
                                (e.currentTarget.style.background =
                                  "rgba(255,255,255,0.1)")
                              }
                              onMouseOut={(e) =>
                                (e.currentTarget.style.background =
                                  "transparent")
                              }
                            >
                              <Wand2 size={15} />
                              클릭하여 본문에 바로 적용
                            </div>
                          ) : (
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "6px",
                                color: "#ffbd39",
                                fontSize: "0.8rem",
                              }}
                            >
                              <Info size={14} />
                              추천 제안 (직접 수정 필요)
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 초안 메타 정보 영역: 난이도 / 예상 분량 / 평가 포인트 / 팁 */}
            <div
              style={{
                marginBottom: "18px",
                padding: "12px 14px",
                borderRadius: "12px",
                background: "rgba(255, 255, 255, 0.02)",
                border: "1px solid rgba(255, 255, 255, 0.06)",
                fontSize: "0.8rem",
                color: "var(--text-secondary)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "8px",
                }}
              >
                <span
                  style={{ fontWeight: 600, color: "var(--primary-color)" }}
                >
                  이 주제의 난이도 & 안내
                </span>
                {draft.difficulty && (
                  <span
                    style={{
                      fontSize: "0.7rem",
                      background: "rgba(144, 238, 144, 0.12)",
                      color: "#9ae6b4",
                      padding: "4px 10px",
                      borderRadius: "999px",
                      fontWeight: 600,
                    }}
                  >
                    난이도 {draft.difficulty}
                  </span>
                )}
              </div>

              {draft.estimatedLength && (
                <div style={{ marginBottom: "8px" }}>
                  <span style={{ fontWeight: 500, marginRight: 6 }}>
                    예상 분량
                  </span>
                  <span>{draft.estimatedLength}</span>
                </div>
              )}

              {Array.isArray(draft.evaluationPoints) &&
                draft.evaluationPoints.length > 0 && (
                  <div style={{ marginBottom: "6px" }}>
                    <div style={{ fontWeight: 500, marginBottom: "3px" }}>
                      평가 포인트
                    </div>
                    <ul style={{ margin: 0, paddingLeft: "18px" }}>
                      {draft.evaluationPoints.slice(0, 3).map((p, idx) => (
                        <li key={idx} style={{ marginBottom: "2px" }}>
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

              {draft.tips &&
                Array.isArray(draft.tips) &&
                draft.tips.length > 0 && (
                  <div>
                    <div style={{ fontWeight: 500, marginBottom: "3px" }}>
                      집필 팁
                    </div>
                    <ul style={{ margin: 0, paddingLeft: "18px" }}>
                      {draft.tips.slice(0, 3).map((t, idx) => (
                        <li key={idx} style={{ marginBottom: "2px" }}>
                          {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
            </div>

            <div style={{ flex: 1 }}>
              {draft.outline.map((item, idx) => (
                <GuideItem key={idx} onClick={() => handleApplyGuide(item)}>
                  <h4>{item.heading}</h4>
                  <p>{item.content}</p>
                  <div className="apply-overlay">
                    <Check size={12} />
                    적용하기
                  </div>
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
          <div style={{ display: "flex", gap: "10px", flexShrink: 0 }}>
            <ButtonOutline
              onClick={handleExportPdf}
              style={{ whiteSpace: "nowrap" }}
            >
              <Download size={18} />
              PDF 내보내기
            </ButtonOutline>
            <ButtonOutline
              onClick={() => router.push("/")}
              style={{ whiteSpace: "nowrap" }}
            >
              나가기
            </ButtonOutline>
            <ButtonPrimary
              onClick={handleSave}
              style={{ whiteSpace: "nowrap" }}
            >
              <Save size={18} />
              저장하기
            </ButtonPrimary>
          </div>
        </EditorHeader>

        <EditorContainer>
          <LexicalEditor
            ref={editorRef}
            value={content}
            onChange={setContent}
            placeholder=""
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
  cursor: pointer;
  padding: 12px;
  border-radius: 12px;
  border: 1px solid transparent;
  transition: all 0.2s;
  position: relative;
  overflow: hidden;

  &:hover {
    background: rgba(0, 210, 255, 0.05);
    border-color: rgba(0, 210, 255, 0.2);

    .apply-overlay {
      opacity: 1;
    }
  }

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

  .apply-overlay {
    position: absolute;
    top: 10px;
    right: 10px;
    background: var(--primary-color);
    color: white;
    padding: 4px 8px;
    border-radius: 6px;
    font-size: 0.7rem;
    font-weight: 600;
    display: flex;
    align-items: center;
    gap: 4px;
    opacity: 0;
    transition: opacity 0.2s;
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
    flex: 1;
    margin-right: 20px;
    outline: none;

    &::placeholder {
      opacity: 0.3;
    }
  }
`;

const EditorContainer = styled(Card)`
  flex: 1;
  margin-bottom: 40px;
  padding: 0; /* 패딩 제거 (내부 스크롤 사용) */
  overflow: hidden; /* 내부 EditorRoot가 스크롤 처리 */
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
