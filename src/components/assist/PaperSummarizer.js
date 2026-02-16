"use client";

import React, { useState, useRef } from "react";
import styled from "styled-components";
import { Upload, FileText, Loader2, Link as LinkIcon, BookOpen } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  height: 100%;
`;

const UploadZone = styled.div`
  border: 2px dashed rgba(255, 255, 255, 0.15);
  border-radius: 20px;
  padding: 40px;
  text-align: center;
  cursor: pointer;
  background: rgba(255, 255, 255, 0.02);
  transition: all 0.2s;

  &:hover {
    border-color: #00cec9;
    background: rgba(0, 206, 201, 0.05);
  }
`;

const SummaryBox = styled.div`
  flex: 1;
  background: rgba(20, 20, 28, 0.6);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 24px;
  padding: 30px;
  overflow-y: auto;
  line-height: 1.8;
  font-size: 1.05rem;
  color: rgba(255, 255, 255, 0.9);

  h1, h2, h3 { color: #00cec9; margin-top: 1.5em; margin-bottom: 0.5em; }
  ul, ol { padding-left: 20px; }
  li { margin-bottom: 8px; }
  strong { color: #fff; }
  
  /* LaTeX styling within markdown */
  .katex { font-size: 1.1em; }
`;

export default function PaperSummarizer() {
    const [loading, setLoading] = useState(false);
    const [summary, setSummary] = useState(null);
    const fileInputRef = useRef(null);

    const handleUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setLoading(true);
        setSummary(null);

        const formData = new FormData();
        formData.append("file", file);
        formData.append("mode", "summary"); // Hint to the backend

        try {
            const res = await fetch("/api/assist/upload", {
                method: "POST",
                body: formData,
            });
            const data = await res.json();
            if (data.error) throw new Error(data.error);
            setSummary(data.analysis);
        } catch (err) {
            alert("요약 실패: " + err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Container>
            <div style={{ marginBottom: 10 }}>
                <h2 style={{ fontSize: "1.2rem", fontWeight: 700, color: "#00cec9", marginBottom: 4 }}>
                    Paper Summarizer
                </h2>
                <p style={{ fontSize: "0.85rem", color: "rgba(255,255,255,0.5)" }}>
                    논문 PDF를 업로드하면 핵심 내용을 요약하고 구조화하여 정리해줍니다.
                </p>
            </div>

            {!summary && (
                <UploadZone onClick={() => fileInputRef.current?.click()}>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf"
                        onChange={handleUpload}
                        style={{ display: "none" }}
                    />
                    {loading ? (
                        <>
                            <Loader2 size={40} className="animate-spin" color="#00cec9" style={{ marginBottom: 16 }} />
                            <h3 style={{ margin: 0, color: "#fff" }}>논문을 읽고 요약하는 중...</h3>
                        </>
                    ) : (
                        <>
                            <BookOpen size={40} color="#00cec9" style={{ marginBottom: 16 }} />
                            <h3 style={{ margin: 0, color: "#fff", marginBottom: 8 }}>PDF 논문 업로드</h3>
                            <p style={{ margin: 0, color: "rgba(255,255,255,0.5)" }}>클릭하여 파일을 선택하세요</p>
                        </>
                    )}
                </UploadZone>
            )}

            {summary && (
                <SummaryBox>
                    <ReactMarkdown
                        remarkPlugins={[remarkMath]}
                        rehypePlugins={[rehypeKatex]}
                    >
                        {summary}
                    </ReactMarkdown>
                    <div style={{ marginTop: 40, textAlign: "center" }}>
                        <button
                            onClick={() => setSummary(null)}
                            style={{
                                background: "rgba(255,255,255,0.1)",
                                border: "none",
                                padding: "10px 20px",
                                borderRadius: 10,
                                color: "#fff",
                                cursor: "pointer"
                            }}
                        >
                            다른 논문 요약하기
                        </button>
                    </div>
                </SummaryBox>
            )}
        </Container>
    );
}
