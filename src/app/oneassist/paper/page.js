"use client";

import React, { useState, useRef } from "react";
import styled from "styled-components";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import { useAppContent } from "@/components/provider/AppContext";
import SubscriptionModal from "@/components/SubscriptionModal";
import { PageLayout, Content } from "@/components/common/PageLayout";
import { PageTitle } from "@/components/common/PageTitle";
import { BookOpen, Lock, Save, ArrowLeft } from "lucide-react";
import { alert } from "mdui/functions/alert.js";
import { snackbar } from "mdui/functions/snackbar.js";

const UploadZone = styled.div`
  border: 2px dashed rgba(var(--mdui-color-outline), 0.5);
  border-radius: 20px;
  padding: 60px 40px;
  text-align: center;
  cursor: pointer;
  background: rgb(var(--mdui-color-surface-container-low));
  transition: all 0.2s;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;

  &:hover {
    border-color: rgb(var(--mdui-color-primary));
    background: rgb(var(--mdui-color-surface-container));
  }
`;

const SummaryBox = styled.div`
  margin-top: 24px;
`;

const ContentGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
  margin-top: 24px;
`;

const SectionTitle = styled.h3`
  font-size: 1.2rem;
  font-weight: 700;
  margin-top: 32px;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  color: rgb(var(--mdui-color-on-surface));
`;

const KeywordTag = styled.span`
  background: rgba(var(--mdui-color-primary), 0.1);
  color: rgb(var(--mdui-color-primary));
  padding: 6px 12px;
  border-radius: 16px;
  font-size: 0.9rem;
  margin-right: 8px;
  margin-bottom: 8px;
  display: inline-block;
  border: 1px solid rgba(var(--mdui-color-primary), 0.2);
`;

const DialogContent = styled.div`
  padding: 24px;
  line-height: 1.8;
  color: rgb(var(--mdui-color-on-surface));

  h3 {
    margin-top: 0;
    margin-bottom: 16px;
  }
`;

export default function PaperSummarizerPage() {
  const { assistHistory, setAssistHistory, plan } = useAppContent();
  const [loading, setLoading] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [summaryData, setSummaryData] = useState(null);
  const [selectedSection, setSelectedSection] = useState(null); // { title, content }
  const fileInputRef = useRef(null);
  const dialogRef = useRef(null);

  // -- Handlers (Copied & Adapted) --
  const handleSaveSummary = () => {
    if (!summaryData) return;

    const newEntry = {
      id: Date.now(),
      type: "paper_summary",
      title: summaryData.title || "Untitled Summary",
      date: new Date().toLocaleDateString(),
      data: summaryData,
    };

    const updatedHistory = [newEntry, ...(assistHistory || [])];
    setAssistHistory(updatedHistory);
    snackbar({ message: "논문 분석 결과가 저장되었습니다!" });
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setSummaryData(null);
    setSelectedSection(null);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("mode", "summary");

    try {
      const res = await fetch("/api/assist/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `업로드 실패: ${res.status}`);
      }

      const data = await res.json();
      if (data.error) throw new Error(data.error);

      let parsedAnalysis = data.analysis;
      try {
        if (
          typeof data.analysis === "string" &&
          data.analysis.trim().startsWith("{")
        ) {
          parsedAnalysis = JSON.parse(data.analysis);
        }
      } catch (e) {
        console.warn("Failed to parse", e);
      }
      setSummaryData(parsedAnalysis);
    } catch (err) {
      console.error(err);
      alert({
        headline: "오류",
        description: "요약 실패: " + err.message,
        confirmText: "확인",
      });
    } finally {
      setLoading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const openDialog = (title, content) => {
    if (plan === "free") {
      setShowUpgradeModal(true);
      return;
    }
    setSelectedSection({ title, content });
    setTimeout(() => {
      dialogRef.current.open = true;
    }, 0);
  };

  const closeDialog = () => {
    if (dialogRef.current) {
      dialogRef.current.open = false;
    }
    setSelectedSection(null);
  };

  const renderContent = () => {
    if (!summaryData) return null;

    if (
      typeof summaryData === "object" &&
      summaryData.title &&
      summaryData.key_contents
    ) {
      const getSummary = (key) => {
        const item = summaryData.key_contents[key];
        return typeof item === "object" ? item.summary : item;
      };

      const getDetail = (key) => {
        const item = summaryData.key_contents[key];
        return typeof item === "object" ? item.detail : item;
      };

      return (
        <SummaryBox>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 24,
            }}
          >
            <h2 style={{ fontSize: "1.5rem", fontWeight: 700, margin: 0 }}>
              {summaryData.title}
            </h2>
            <mdui-button variant="tonal" onClick={handleSaveSummary}>
              <mdui-icon slot="icon" name="save--outlined" /> 결과 저장
            </mdui-button>
          </div>

          <mdui-card
            variant="filled"
            style={{ padding: "24px", width: "100%" }}
          >
            <h3
              style={{ marginTop: 0, color: "rgb(var(--mdui-color-primary))" }}
            >
              ✨ 핵심 요약
            </h3>
            <p style={{ lineHeight: 1.6 }}>{summaryData.summary}</p>
          </mdui-card>

          <SectionTitle>📄 주요 내용 (클릭하여 상세 보기)</SectionTitle>
          <ContentGrid>
            {[
              { key: "purpose", title: "🎯 연구 목적" },
              { key: "method", title: "🔬 연구 방법" },
              { key: "result", title: "📊 연구 결과" },
              { key: "conclusion", title: "💡 결론" },
            ].map(({ key, title }) => (
              <mdui-card
                key={key}
                clickable
                variant="outlined"
                style={{ padding: "20px", cursor: "pointer" }}
                onClick={() => openDialog(title, getDetail(key))}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: 12,
                  }}
                >
                  <h4
                    style={{ margin: 0, fontSize: "1.1rem", fontWeight: 600 }}
                  >
                    {title}
                  </h4>
                  {plan === "free" && (
                    <Lock size={16} style={{ opacity: 0.5 }} />
                  )}
                </div>
                <p
                  style={{
                    margin: 0,
                    fontSize: "0.95rem",
                    opacity: 0.8,
                    lineHeight: 1.5,
                  }}
                >
                  {getSummary(key)}
                </p>
              </mdui-card>
            ))}
          </ContentGrid>

          <SectionTitle>🔑 핵심 키워드</SectionTitle>
          <div style={{ display: "flex", flexWrap: "wrap" }}>
            {summaryData.keywords?.map((kw, i) => (
              <KeywordTag key={i}>#{kw}</KeywordTag>
            ))}
          </div>

          <SectionTitle>🎓 수행평가 활용 포인트</SectionTitle>
          <mdui-card
            variant="filled"
            style={{
              padding: "24px",
              width: "100%",
              backgroundColor: "rgba(var(--mdui-color-error), 0.05)",
              color: "rgb(var(--mdui-color-on-surface))",
            }}
          >
            <h4 style={{ marginTop: 0, color: "rgb(var(--mdui-color-error))" }}>
              📌 활용 제안
            </h4>
            <p>{summaryData.application_point}</p>
          </mdui-card>

          <div style={{ marginTop: 40, textAlign: "center" }}>
            <mdui-button variant="text" onClick={() => setSummaryData(null)}>
              <ArrowLeft size={18} style={{ marginRight: 8 }} /> 다른 논문
              요약하기
            </mdui-button>
          </div>
        </SummaryBox>
      );
    }

    return (
      <SummaryBox>
        <mdui-card
          variant="outlined"
          style={{ padding: "30px", width: "100%" }}
        >
          <div className="markdown-body">
            <ReactMarkdown
              remarkPlugins={[remarkMath]}
              rehypePlugins={[rehypeKatex]}
            >
              {typeof summaryData === "string"
                ? summaryData
                : JSON.stringify(summaryData)}
            </ReactMarkdown>
          </div>
        </mdui-card>
        <div style={{ marginTop: 40, textAlign: "center" }}>
          <mdui-button variant="text" onClick={() => setSummaryData(null)}>
            <ArrowLeft size={18} style={{ marginRight: 8 }} /> 다른 논문
            요약하기
          </mdui-button>
        </div>
      </SummaryBox>
    );
  };

  return (
    <PageLayout>
      <Content>
        <PageTitle>논문 요약 (Paper Summarizer)</PageTitle>

        {!summaryData && !loading && (
          <div style={{ maxWidth: "600px", margin: "0 auto" }}>
            <UploadZone onClick={() => fileInputRef.current?.click()}>
              <mdui-icon
                name="book--outlined"
                style={{
                  fontSize: 48,
                  color: "rgb(var(--mdui-color-primary))",
                }}
              />
              <div>
                <h3 style={{ margin: "0 0 8px 0" }}>PDF 논문 업로드</h3>
                <p style={{ margin: 0, opacity: 0.6 }}>
                  클릭하여 파일을 선택하세요
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf"
                onChange={handleUpload}
                style={{ display: "none" }}
              />
            </UploadZone>
          </div>
        )}

        {loading && (
          <div style={{ maxWidth: "600px", margin: "0 auto" }}>
            <UploadZone style={{ cursor: "default" }}>
              <mdui-circular-progress />
              <div>
                <h3 style={{ margin: "0 0 8px 0" }}>
                  논문을 읽고 상세하게 분석하는 중...
                </h3>
                <p style={{ margin: 0, opacity: 0.6 }}>잠시만 기다려주세요</p>
              </div>
            </UploadZone>
          </div>
        )}

        {renderContent()}

        <mdui-dialog
          ref={dialogRef}
          close-on-overlay-click
          headline={selectedSection?.title}
        >
          <DialogContent>
            <ReactMarkdown
              remarkPlugins={[remarkMath]}
              rehypePlugins={[rehypeKatex]}
            >
              {selectedSection?.content || ""}
            </ReactMarkdown>
          </DialogContent>
          <mdui-button slot="action" variant="text" onClick={closeDialog}>
            닫기
          </mdui-button>
        </mdui-dialog>

        {showUpgradeModal && (
          <SubscriptionModal onClose={() => setShowUpgradeModal(false)} />
        )}
      </Content>
    </PageLayout>
  );
}
