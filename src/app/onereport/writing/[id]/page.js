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

import styled, { keyframes } from "styled-components";
import { ButtonPrimary, ButtonOutline } from "@/components/styles/SharedStyles";

import { Card, ClickableCard } from "@/components/common/Card";

const fadeInUp = keyframes`
  from { opacity: 0; transform: translateY(40px); }
  to { opacity: 1; transform: translateY(0); }
`;

const WritingWorkspace = styled.div`
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: 30px;
  height: calc(100vh - 180px);
  animation: ${fadeInUp} 0.8s ease-out;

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
  background-color: #0c0c14;
  border: 1px solid rgba(255, 255, 255, 0.06);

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
  background: rgba(255, 255, 255, 0.02);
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
  background-color: #0c0c14;
  border: 1px solid rgba(255, 255, 255, 0.06);

  /* Lexical Editor Styles */
  .editor-shell {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
`;

const ToggleContainer = styled.div`
  position: relative;
  width: 44px;
  height: 24px;
  background: ${(props) =>
    props.$active ? "var(--primary-color)" : "rgba(255, 255, 255, 0.2)"};
  border-radius: 99px;
  cursor: pointer;
  transition: all 0.3s ease;
  flex-shrink: 0;

  &::after {
    content: "";
    position: absolute;
    top: 2px;
    left: 2px;
    width: 20px;
    height: 20px;
    background: white;
    border-radius: 50%;
    transform: ${(props) =>
      props.$active ? "translateX(20px)" : "translateX(0)"};
    transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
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
  const [isInspectionOn, setIsInspectionOn] = useState(false);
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
  const handleAnalyzeText = async () => {
    if (!content || !content.trim()) {
      alert("내용을 입력해주세요.");
      setIsInspectionOn(false); // Reset toggle if empty
      return;
    }

    try {
      setIsRealtimeLoading(true);
      const result = await getRealtimeSuggestions(content, persona);
      const list = Array.isArray(result) ? result : [];
      setRealtimeSuggestions(list.slice(0, 3));
    } catch (e) {
      console.error("Realtime suggestions error:", e);
      setIsInspectionOn(false); // Reset on error
    } finally {
      setIsRealtimeLoading(false);
    }
  };

  const toggleInspection = () => {
    if (isInspectionOn) {
      setIsInspectionOn(false);
      setRealtimeSuggestions([]);
    } else {
      setIsInspectionOn(true);
      handleAnalyzeText();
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

  const handleSave = async () => {
    // draft는 updateReport 대신 upsertDraft로 별도 관리
    // (draft가 없는 새 문서는 draft 없이 저장)
    const { error } = await updateReport(id, {
      title: title || "제목 없는 문서",
      content: content,
      date: new Date().toLocaleDateString(),
    });

    if (error) {
      alert(error);
    } else {
      alert("문서가 저장되었습니다!");
    }
  };

  const handleApplyGuide = (item) => {
    if (editorRef.current && editorRef.current.insertText) {
      editorRef.current.insertText(item.heading);
      // TODO ## 제목, 콘텐츠까지 같이 넣자
    }
  };

  const handleExportPdf = async () => {
    if (!content) {
      alert("내보낼 내용이 없습니다.");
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

    // 제목과 내용 추가
    tempContainer.innerHTML = `
      <h1 style="font-size: 24px; margin-bottom: 30px; text-align: center; color: #111; word-break: break-word;">
        ${sanitizedTitle}
      </h1>
      <div style="font-size: 11pt; line-height: 1.8; white-space: pre-wrap; word-break: break-word; overflow-wrap: break-word; text-align: justify;">
        ${sanitizedContent}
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
      alert("PDF 내보내기에 실패했습니다.");
    } finally {
      document.body.removeChild(tempContainer);
    }
  };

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
        <h3>
          <Sparkles size={18} style={{ color: "#ffbd39" }} />
          AI Writing Guide
        </h3>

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
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "0.75rem",
                        color: isInspectionOn
                          ? "var(--primary-color)"
                          : "var(--text-secondary)",
                      }}
                    >
                      {isInspectionOn ? "ON" : "OFF"}
                    </span>
                    <ToggleContainer
                      $active={isInspectionOn}
                      onClick={toggleInspection}
                    />
                  </div>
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
                  스위치를 ON으로 켜면, AI가 첨삭 포인트를 분석해 드립니다.
                </p>
              ) : (
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 10 }}
                >
                  {realtimeSuggestions.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: "10px 12px",
                        borderRadius: "10px",
                        background: "rgba(255, 255, 255, 0.02)",
                        border: "1px solid rgba(255, 255, 255, 0.06)",
                        fontSize: "0.8rem",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          marginBottom: "4px",
                        }}
                      >
                        <span
                          style={{
                            fontWeight: 600,
                            textTransform: "uppercase",
                            fontSize: "0.72rem",
                          }}
                        >
                          {item.type === "grammar"
                            ? "표현/문법"
                            : item.type === "logic"
                              ? "논리"
                              : "구성"}
                        </span>
                        {item.severity && (
                          <span
                            style={{
                              fontSize: "0.7rem",
                              padding: "2px 8px",
                              borderRadius: "999px",
                              background:
                                item.severity === "high"
                                  ? "rgba(255, 107, 107, 0.18)"
                                  : item.severity === "medium"
                                    ? "rgba(255, 189, 57, 0.18)"
                                    : "rgba(144, 238, 144, 0.18)",
                              color:
                                item.severity === "high"
                                  ? "#ff6b6b"
                                  : item.severity === "medium"
                                    ? "#ffbd39"
                                    : "#9ae6b4",
                            }}
                          >
                            {item.severity === "high"
                              ? "우선 수정"
                              : item.severity === "medium"
                                ? "중요"
                                : "가벼운 제안"}
                          </span>
                        )}
                      </div>
                      {item.original_text && (
                        <div
                          style={{
                            marginBottom: "4px",
                            color: "var(--text-secondary)",
                          }}
                        >
                          <span style={{ opacity: 0.7 }}>원문: </span>
                          <span>&quot;{item.original_text}&quot;</span>
                        </div>
                      )}
                      {item.suggestion && (
                        <div style={{ marginBottom: "4px" }}>
                          <span style={{ opacity: 0.7 }}>제안: </span>
                          <span>&quot;{item.suggestion}&quot;</span>
                        </div>
                      )}
                      {item.reason && (
                        <div
                          style={{
                            marginBottom: "6px",
                            color: "var(--text-secondary)",
                          }}
                        >
                          <span style={{ opacity: 0.7 }}>이유: </span>
                          <span>{item.reason}</span>
                        </div>
                      )}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "flex-end",
                          gap: 6,
                          marginTop: 4,
                        }}
                      >
                        <ButtonOutline
                          style={{
                            padding: "4px 8px",
                            fontSize: "0.75rem",
                            borderRadius: "6px",
                          }}
                        >
                          무시
                        </ButtonOutline>
                        <ButtonPrimary
                          style={{
                            padding: "4px 8px",
                            fontSize: "0.75rem",
                            borderRadius: "6px",
                          }}
                          onClick={() => handleApplySuggestion(item, idx)}
                        >
                          <Check size={12} />
                          적용
                        </ButtonPrimary>
                      </div>
                    </div>
                  ))}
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
