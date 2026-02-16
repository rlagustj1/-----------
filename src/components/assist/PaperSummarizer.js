"use client";

import React, { useState, useRef } from "react";
import styled from "styled-components";
import { Upload, FileText, Loader2, Link as LinkIcon, BookOpen, Save, Lock } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import { useAppContent } from "../AppContext";
import SubscriptionModal from "../SubscriptionModal";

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

const ContentGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-top: 20px;
  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
`;

const ContentCard = styled.div`
  background: rgba(255, 255, 255, 0.05);
  border-radius: 16px;
  padding: 20px;
  border: 1px solid rgba(255, 255, 255, 0.1);

  h3 {
    margin: 0 0 12px 0;
    font-size: 1.1rem;
    color: #00cec9;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  p {
    font-size: 0.95rem;
    color: rgba(255, 255, 255, 0.8);
    margin: 0;
    line-height: 1.6;
  }
`;

const KeywordTag = styled.span`
  background: rgba(0, 206, 201, 0.1);
  color: #00cec9;
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 0.85rem;
  margin-right: 8px;
  margin-bottom: 8px;
  display: inline-block;
  border: 1px solid rgba(0, 206, 201, 0.2);
`;

const SectionTitle = styled.h2`
  color: #fff;
  font-size: 1.4rem;
  margin-bottom: 20px;
  border-bottom: 2px solid rgba(255, 255, 255, 0.1);
  padding-bottom: 10px;
`;

const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(5px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.2s ease-out;

  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
`;

const ModalContent = styled.div`
  background: #1e1e24;
  border: 1px solid rgba(0, 206, 201, 0.3);
  border-radius: 20px;
  width: 90%;
  max-width: 600px;
  max-height: 80vh;
  padding: 30px;
  position: relative;
  overflow-y: auto;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
  animation: slideUp 0.3s ease-out;

  @keyframes slideUp {
    from { transform: translateY(20px); opacity: 0; }
    to { transform: translateY(0); opacity: 1; }
  }

  h2 {
    color: #00cec9;
    margin-top: 0;
    font-size: 1.5rem;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    padding-bottom: 15px;
    margin-bottom: 20px;
  }

  p {
    color: rgba(255, 255, 255, 0.9);
    line-height: 1.8;
    font-size: 1.05rem;
    white-space: pre-wrap;
  }
`;

const CloseButton = styled.button`
  position: absolute;
  top: 20px;
  right: 20px;
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.5);
  font-size: 1.5rem;
  cursor: pointer;
  transition: color 0.2s;

  &:hover {
    color: #fff;
  }
`;

export default function PaperSummarizer() {
    const { assistHistory, setAssistHistory, plan } = useAppContent();
    const [loading, setLoading] = useState(false);
    const [showUpgradeModal, setShowUpgradeModal] = useState(false);
    const [summaryData, setSummaryData] = useState(null);
    const [selectedSection, setSelectedSection] = useState(null); // { title, content }
    const fileInputRef = useRef(null);

    const handleSaveSummary = () => {
        if (!summaryData) return;

        const newEntry = {
            id: Date.now(),
            type: 'paper_summary',
            title: summaryData.title || "Untitled Summary",
            date: new Date().toLocaleDateString(),
            data: summaryData
        };

        const updatedHistory = [newEntry, ...(assistHistory || [])];
        setAssistHistory(updatedHistory);
        alert("논문 분석 결과가 저장되었습니다!");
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
                if (typeof data.analysis === 'string' && data.analysis.trim().startsWith('{')) {
                    parsedAnalysis = JSON.parse(data.analysis);
                }
            } catch (e) {
                console.warn("Failed to parse", e);
            }
            setSummaryData(parsedAnalysis);
        } catch (err) {
            console.error(err);
            alert("요약 실패: " + err.message);
        } finally {
            setLoading(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        }
    };

    const openModal = (title, content) => {
        if (plan === 'free') {
            setShowUpgradeModal(true);
            return;
        }
        setSelectedSection({ title, content });
    };

    const renderContent = () => {
        if (!summaryData) return null;

        // Check if it's our structured object
        if (typeof summaryData === 'object' && summaryData.title && summaryData.key_contents) {
            // Helper to safely get summary text (backward compat or new schema)
            const getSummary = (key) => {
                const item = summaryData.key_contents[key];
                return typeof item === 'object' ? item.summary : item;
            };

            const getDetail = (key) => {
                const item = summaryData.key_contents[key];
                return typeof item === 'object' ? item.detail : item; // Fallback to same text if no detail
            };

            return (
                <SummaryBox>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, borderBottom: '2px solid rgba(255, 255, 255, 0.1)', paddingBottom: 10 }}>
                        <h2 style={{ color: '#fff', fontSize: '1.4rem', margin: 0 }}>{summaryData.title}</h2>
                        <button
                            onClick={handleSaveSummary}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                background: 'rgba(0, 206, 201, 0.1)',
                                border: '1px solid rgba(0, 206, 201, 0.3)',
                                borderRadius: 8,
                                padding: '8px 16px',
                                color: '#00cec9',
                                cursor: 'pointer',
                                fontSize: '0.9rem',
                                transition: 'all 0.2s'
                            }}
                            onMouseOver={(e) => e.currentTarget.style.background = 'rgba(0, 206, 201, 0.2)'}
                            onMouseOut={(e) => e.currentTarget.style.background = 'rgba(0, 206, 201, 0.1)'}
                        >
                            <Save size={16} />
                            결과 저장
                        </button>
                    </div>

                    <ContentCard style={{ background: 'rgba(0, 206, 201, 0.05)', borderColor: '#00cec9' }}>
                        <h3>✨ 핵심 요약</h3>
                        <p>{summaryData.summary}</p>
                    </ContentCard>

                    <h3 style={{ marginTop: 30, color: '#fff' }}>📄 주요 내용 (클릭하여 상세 보기)</h3>
                    <ContentGrid>
                        <ContentCard
                            onClick={() => openModal('🎯 연구 목적', getDetail('purpose'))}
                            style={{ cursor: 'pointer', transition: 'transform 0.2s, background 0.2s', position: 'relative' }}
                            className="hover-card"
                        >
                            <h3>
                                🎯 연구 목적
                                {plan === 'free' && <Lock size={14} style={{ marginLeft: 'auto', opacity: 0.5 }} />}
                            </h3>
                            <p>{getSummary('purpose')}</p>
                        </ContentCard>
                        <ContentCard
                            onClick={() => openModal('🔬 연구 방법', getDetail('method'))}
                            style={{ cursor: 'pointer', transition: 'transform 0.2s, background 0.2s', position: 'relative' }}
                            className="hover-card"
                        >
                            <h3>
                                🔬 연구 방법
                                {plan === 'free' && <Lock size={14} style={{ marginLeft: 'auto', opacity: 0.5 }} />}
                            </h3>
                            <p>{getSummary('method')}</p>
                        </ContentCard>
                        <ContentCard
                            onClick={() => openModal('📊 연구 결과', getDetail('result'))}
                            style={{ cursor: 'pointer', transition: 'transform 0.2s, background 0.2s', position: 'relative' }}
                            className="hover-card"
                        >
                            <h3>
                                📊 연구 결과
                                {plan === 'free' && <Lock size={14} style={{ marginLeft: 'auto', opacity: 0.5 }} />}
                            </h3>
                            <p>{getSummary('result')}</p>
                        </ContentCard>
                        <ContentCard
                            onClick={() => openModal('💡 결론', getDetail('conclusion'))}
                            style={{ cursor: 'pointer', transition: 'transform 0.2s, background 0.2s', position: 'relative' }}
                            className="hover-card"
                        >
                            <h3>
                                💡 결론
                                {plan === 'free' && <Lock size={14} style={{ marginLeft: 'auto', opacity: 0.5 }} />}
                            </h3>
                            <p>{getSummary('conclusion')}</p>
                        </ContentCard>
                    </ContentGrid>
                    <style jsx>{`
                        .hover-card:hover {
                            background: rgba(255, 255, 255, 0.08) !important;
                            transform: translateY(-5px);
                        }
                    `}</style>

                    <h3 style={{ marginTop: 30, color: '#fff' }}>🔑 핵심 키워드</h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                        {summaryData.keywords.map((kw, i) => (
                            <KeywordTag key={i}>#{kw}</KeywordTag>
                        ))}
                    </div>

                    <h3 style={{ marginTop: 30, color: '#fff' }}>🎓 수행평가 활용 포인트</h3>
                    <ContentCard style={{ background: 'linear-gradient(45deg, rgba(255, 107, 107, 0.1), rgba(255, 107, 107, 0.05))', borderColor: '#ff6b6b' }}>
                        <h3 style={{ color: '#ff6b6b' }}>📌 활용 제안</h3>
                        <p>{summaryData.application_point}</p>
                    </ContentCard>

                    <div style={{ marginTop: 40, textAlign: "center" }}>
                        <button
                            onClick={() => setSummaryData(null)}
                            style={{
                                background: "rgba(255,255,255,0.1)",
                                border: "none",
                                padding: "12px 24px",
                                borderRadius: 12,
                                color: "#fff",
                                cursor: "pointer",
                                fontSize: "1rem",
                                transition: "0.2s"
                            }}
                        >
                            다른 논문 요약하기
                        </button>
                    </div>
                </SummaryBox>
            );
        }

        // Fallback for Markdown or unstructured text
        return (
            <SummaryBox>
                <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                    {typeof summaryData === 'string' ? summaryData : JSON.stringify(summaryData)}
                </ReactMarkdown>
                <div style={{ marginTop: 40, textAlign: "center" }}>
                    <button
                        onClick={() => setSummaryData(null)}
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
        );
    };

    return (
        <Container>
            <div style={{ marginBottom: 10, textAlign: 'left' }}>
                <h2 style={{ fontSize: "1.2rem", fontWeight: 700, color: "#00cec9", marginBottom: 4 }}>
                    Paper Summarizer
                </h2>
                <p style={{ fontSize: "0.85rem", color: "rgba(255,255,255,0.5)" }}>
                    논문 PDF를 업로드하면 핵심 내용을 요약하고 구조화하여 정리해줍니다.
                </p>
            </div>

            {!summaryData && !loading && (
                <UploadZone onClick={() => fileInputRef.current?.click()}>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf"
                        onChange={handleUpload}
                        style={{ display: "none" }}
                    />
                    <BookOpen size={40} color="#00cec9" style={{ marginBottom: 16 }} />
                    <h3 style={{ margin: "0 0 8px 0", color: "#fff" }}>PDF 논문 업로드</h3>
                    <p style={{ margin: 0, color: "rgba(255,255,255,0.5)" }}>클릭하여 파일을 선택하세요</p>
                </UploadZone>
            )}

            {loading && (
                <UploadZone style={{ cursor: 'default' }}>
                    <Loader2 size={40} className="animate-spin" color="#00cec9" style={{ marginBottom: 16 }} />
                    <h3 style={{ margin: 0, color: "#fff" }}>논문을 읽고 상세하게 분석하는 중...</h3>
                    <p style={{ marginTop: 8, color: "rgba(255,255,255,0.5)" }}>잠시만 기다려주세요</p>
                </UploadZone>
            )}

            {renderContent()}

            {selectedSection && (
                <ModalOverlay onClick={() => setSelectedSection(null)}>
                    <ModalContent onClick={e => e.stopPropagation()}>
                        <CloseButton onClick={() => setSelectedSection(null)}>&times;</CloseButton>
                        <h2>{selectedSection.title}</h2>
                        <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                            {selectedSection.content}
                        </ReactMarkdown>
                    </ModalContent>
                </ModalOverlay>
            )}

            {showUpgradeModal && <SubscriptionModal onClose={() => setShowUpgradeModal(false)} />}
        </Container>
    );
}


