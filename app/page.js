"use client";

import React from "react";
import { Plus, Search, FileText, Sparkles, Wand2, History } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAppContent } from "@/components/AppContext";
import styled from "styled-components";
import { GlassCard, ButtonPrimary } from "@/components/styles/SharedStyles";

const ActionGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 25px;
  margin-bottom: 60px;
`;

const ActionCard = styled(GlassCard)`
  padding: 40px;
  text-align: center;
  cursor: pointer;

  .icon {
    margin-bottom: 20px;
    display: flex;
    justify-content: center;
    transition: transform 0.3s ease;
  }

  &:hover .icon {
    transform: scale(1.1) translateY(-5px);
  }

  h3 {
    font-size: 1.5rem;
    margin-bottom: 12px;
  }

  p {
    color: var(--text-secondary);
    font-size: 0.95rem;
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

const HistoryGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 20px;
`;

const HistoryCard = styled(GlassCard)`
  padding: 25px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  ${(props) =>
    props.dashed &&
    `
    border: 2px dashed var(--surface-border);
    background: transparent;
    justify-content: center;
    align-items: center;
    opacity: 0.6;
    &:hover { border-style: solid; opacity: 1; }
  `}

  h4 {
    font-size: 1.1rem;
    margin-bottom: 8px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    width: 100%;
  }

  .date {
    font-size: 0.8rem;
    color: var(--text-secondary);
  }
`;

const PersonaConfig = styled(GlassCard)`
  margin-top: 60px;
  padding: 40px;
`;

const ConfigInput = styled.textarea`
  width: 100%;
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid var(--surface-border);
  border-radius: 12px;
  padding: 15px;
  color: white;
  font-family: inherit;
  font-size: 1rem;
  margin-top: 20px;
  resize: vertical;
  min-height: 100px;
  outline: none;
  transition: border-color 0.3s;

  &:focus {
    border-color: var(--primary-color);
  }
`;

export default function Dashboard() {
  const router = useRouter();
  const {
    persona,
    setPersona,
    recentHistory,
    setSelectedTopic,
    setInitialContent,
  } = useAppContent();

  const handleStartWriting = () => {
    setSelectedTopic({ title: "" });
    setInitialContent("");
    router.push("/writing");
  };

  const handleOpenDocument = (doc) => {
    setSelectedTopic({ title: doc.title });
    setInitialContent(doc.content || "");
    router.push("/writing");
  };

  return (
    <>
      <ActionGrid>
        <ActionCard onClick={handleStartWriting}>
          <div className="icon" style={{ color: "#00d2ff" }}>
            <Plus size={32} />
          </div>
          <h3>새 노트 작성</h3>
          <p>빈 문서에서 바로 집필을 시작하세요.</p>
        </ActionCard>

        <ActionCard onClick={() => router.push("/research")}>
          <div className="icon" style={{ color: "#9d50bb" }}>
            <Search size={32} />
          </div>
          <h3>자료 찾기</h3>
          <p>Gemini AI로 보고서 주제를 추천받고 자료를 수집하세요.</p>
        </ActionCard>

        <ActionCard onClick={() => router.push("/feedback")}>
          <div className="icon" style={{ color: "#00f2fe" }}>
            <Wand2 size={32} />
          </div>
          <h3>AI 첨삭하기</h3>
          <p>작성된 글의 논리와 문장을 AI가 검토합니다.</p>
        </ActionCard>
      </ActionGrid>

      <section style={{ marginBottom: "40px" }}>
        <SectionTitle>
          <History size={20} />
          최근 작업 문서
        </SectionTitle>
        <HistoryGrid>
          {recentHistory.map((item, idx) => (
            <HistoryCard key={idx} onClick={() => handleOpenDocument(item)}>
              <FileText
                size={24}
                style={{
                  color: "var(--primary-color)",
                  marginBottom: "10px",
                }}
              />
              <h4>{item.title}</h4>
              <span className="date">{item.date}</span>
            </HistoryCard>
          ))}
          <HistoryCard dashed>
            <span style={{ color: "var(--text-secondary)" }}>모두 보기</span>
          </HistoryCard>
        </HistoryGrid>
      </section>

      <PersonaConfig>
        <SectionTitle>
          <Sparkles size={20} style={{ color: "#ffbd39" }} />
          AI Persona Customizing
        </SectionTitle>
        <p style={{ color: "var(--text-secondary)" }}>
          AI에게 당신의 글쓰기 스타일이나 특정 과목의 요구사항을 학습시키세요.
        </p>
        <ConfigInput
          placeholder='예: "저는 팩트 위주의 간결한 문장을 선호합니다.", "생명과학 보고서 양식에 맞춰줘."'
          value={persona}
          onChange={(e) => setPersona(e.target.value)}
        />
        <div
          style={{
            marginTop: "15px",
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          <ButtonPrimary onClick={() => alert("설정이 저장되었습니다.")}>
            설정 저장
          </ButtonPrimary>
        </div>
      </PersonaConfig>
    </>
  );
}
