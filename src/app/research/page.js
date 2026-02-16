"use client";

import React, { useState } from "react";
import {
  Search as SearchIcon,
  Sparkles,
  BookMarked,
  ArrowRight,
  Loader2,
  ChevronRight,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useAppContent } from "@/components/AppContext";
import { getTopicRecommendations, generateDraft } from "@/lib/gemini";

import styled from "styled-components";
import { ButtonPrimary, ButtonOutline } from "@/components/styles/SharedStyles";

import { Card, ClickableCard } from "@/components/common/Card";

const SearchSection = styled.div`
  text-align: center;
  max-width: 800px;
  margin: 0 auto 60px;
`;

const SearchContainer = styled(Card)`
  display: flex;
  padding: 8px;
  margin-top: 30px;
  border-radius: 16px;

  &:focus-within {
    border-color: var(--primary-color);
    box-shadow: 0 0 20px rgba(0, 210, 255, 0.2);
  }
`;

const SearchInput = styled.input`
  flex: 1;
  background: transparent;
  border: none;
  padding: 15px 25px;
  color: white;
  font-size: 1.1rem;
  outline: none;

  &::placeholder {
    color: var(--text-secondary);
  }
`;

const ResultsLayout = styled.div`
  display: grid;
  grid-template-columns: 1fr 300px;
  gap: 30px;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

const TopicRecommendation = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const KeepWidget = styled(Card)`
  padding: 25px;
  height: fit-content;

  h3 {
    font-size: 1rem;
    margin-bottom: 20px;
    display: flex;
    align-items: center;
    gap: 8px;
  }
`;

const KeepItem = styled.div`
  padding: 12px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.03);
  margin-bottom: 10px;
  font-size: 0.9rem;
  border: 1px solid transparent;
  transition: 0.2s;
  cursor: pointer;

  &:hover {
    background: rgba(255, 255, 255, 0.05);
    border-color: var(--surface-border);
  }

  .subject {
    font-size: 0.75rem;
    color: var(--primary-color);
    font-weight: 600;
    margin-bottom: 4px;
    display: block;
  }
`;



const DraftTriggerModal = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(8px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;

  .content {
    max-width: 500px;
    width: 90%;
    text-align: center;
    animation: slideUp 0.3s ease;
  }

  @keyframes slideUp {
    from {
      transform: translateY(20px);
      opacity: 0;
    }
    to {
      transform: translateY(0);
      opacity: 1;
    }
  }
`;

const ActionCard = styled(Card)`
  padding: 40px;
  text-align: center;
  cursor: pointer;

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

export default function ResearchPage() {
  const router = useRouter();
  const { persona, setSelectedTopic, setDraft, keepItems, setKeepItems, setInitialContent } =
    useAppContent();

  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [topics, setTopics] = useState([]);
  const [selectedForDraft, setSelectedForDraft] = useState(null);
  const [drafting, setDrafting] = useState(false);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    const results = await getTopicRecommendations(query, persona);
    setTopics(results);
    setLoading(false);
  };

  const handleTopicAction = (topic) => {
    setSelectedForDraft(topic);
  };

  const handleConfirmDraft = async () => {
    setDrafting(true);
    const draftResults = await generateDraft(selectedForDraft.title, persona);
    setDraft(draftResults);
    setSelectedTopic(selectedForDraft);
    setInitialContent(""); // Clear any previous content
    setDrafting(false);
    router.push("/writing");
  };

  const onKeep = (title) => {
    const subject = prompt(
      "이 주제를 어떤 과목으로 저장할까요? (예: 사회, 과학)",
      "기타",
    );
    if (subject) {
      setKeepItems((prev) => [...prev, { subject, title }]);
    }
  };

  return (
    <div>
      <SearchSection>
        <SectionTitle
          style={{ justifyContent: "center", fontSize: "2rem", gap: "15px" }}
        >
          <Sparkles size={32} style={{ color: "#ffbd39" }} />
          지적 탐구의 시작
        </SectionTitle>
        <p style={{ color: "var(--text-secondary)", fontSize: "1.1rem" }}>
          관심 있는 키워드나 주제를 입력하세요. AI가 당신만의 독창적인 보고서
          주제를 제안합니다.
        </p>

        <SearchContainer>
          <SearchInput
            placeholder="실험 설계, 역사적 사건, 사회 현상 등..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          />
          <ButtonPrimary onClick={handleSearch} disabled={loading}>
            {loading ? (
              <Loader2 className="animate-spin" size={20} />
            ) : (
              <SearchIcon size={20} />
            )}
            {loading ? "분석 중" : "탐색하기"}
          </ButtonPrimary>
        </SearchContainer>
      </SearchSection>

      <ResultsLayout>
        <section>
          <SectionTitle>
            추천 리서치 주제
            {loading && (
              <span style={{ fontSize: "0.8rem", fontWeight: "400" }}>
                (AI가 최적의 주제를 선별 중입니다...)
              </span>
            )}
          </SectionTitle>

          <TopicRecommendation>
            {topics.length > 0
              ? topics.map((topic) => (
                <ActionCard
                  key={topic.id}
                  onClick={() => handleTopicAction(topic)}
                  style={{ textAlign: "left", padding: "30px" }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      marginBottom: "15px",
                    }}
                  >
                    <div style={{ display: "flex", gap: "8px" }}>
                      {topic.tags.map((tag, i) => (
                        <span
                          key={i}
                          style={{
                            fontSize: "0.7rem",
                            background: "rgba(0, 210, 255, 0.1)",
                            color: "var(--primary-color)",
                            padding: "4px 8px",
                            borderRadius: "4px",
                          }}
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                    <ButtonOutline
                      style={{ padding: "6px" }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onKeep(topic.title);
                      }}
                    >
                      <BookMarked size={16} />
                    </ButtonOutline>
                  </div>
                  <h3 style={{ margin: "0 0 10px 0" }}>{topic.title}</h3>
                  <p>{topic.description}</p>
                  <div
                    style={{
                      marginTop: "20px",
                      display: "flex",
                      alignItems: "center",
                      color: "var(--primary-color)",
                      fontSize: "0.9rem",
                      fontWeight: "600",
                    }}
                  >
                    이 주제로 초안 생성하기 <ChevronRight size={16} />
                  </div>
                </ActionCard>
              ))
              : !loading && (
                <div
                  style={{
                    padding: "100px 0",
                    textAlign: "center",
                    color: "var(--text-secondary)",
                  }}
                >
                  키워드를 입력해 보고서 아이디어를 얻어보세요.
                </div>
              )}
          </TopicRecommendation>
        </section>

        <aside>
          <KeepWidget>
            <h3>
              <BookMarked size={18} style={{ color: "var(--primary-color)" }} />
              아이디어 보관함
            </h3>
            {keepItems.map((item, idx) => (
              <KeepItem
                key={idx}
                onClick={() => handleTopicAction({ title: item.title, id: Date.now() })}
              >
                <span className="subject">{item.subject}</span>
                {item.title}
              </KeepItem>
            ))}
            <p
              style={{
                fontSize: "0.75rem",
                color: "var(--text-secondary)",
                marginTop: "15px",
                textAlign: "center",
              }}
            >
              리서치 중 마음에 드는 주제를 저장하세요.
            </p>
          </KeepWidget>
        </aside>
      </ResultsLayout>

      {selectedForDraft && (
        <DraftTriggerModal>
          <Card className="content" style={{ padding: "50px" }}>
            <Sparkles
              size={48}
              style={{ color: "#ffbd39", marginBottom: "20px" }}
            />
            <h2>선택한 주제로 집필을 시작할까요?</h2>
            <p
              style={{
                color: "var(--text-secondary)",
                marginTop: "15px",
                marginBottom: "30px",
              }}
            >
              "{selectedForDraft.title}"<br />
              AI가 이 주제에 맞는 논리적인 목차와 초안 가이드를 생성합니다.
            </p>
            <div
              style={{ display: "flex", gap: "10px", justifyContent: "center" }}
            >
              <ButtonOutline onClick={() => setSelectedForDraft(null)}>
                취소
              </ButtonOutline>
              <ButtonPrimary onClick={handleConfirmDraft} disabled={drafting}>
                {drafting ? (
                  <Loader2 className="animate-spin" size={20} />
                ) : (
                  <ArrowRight size={20} />
                )}
                {drafting ? "생성 중..." : "집필 시작하기"}
              </ButtonPrimary>
            </div>
          </Card>
        </DraftTriggerModal>
      )}
    </div>
  );
}
