"use client";

import React, { useState, useEffect } from "react";
import {
  Search as SearchIcon,
  Sparkles,
  BookMarked,
  ArrowRight,
  Loader2,
  ChevronRight,
  Check,
  BookOpen,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useAppContent } from "@/components/provider/AppContext";
import { createEmptyReport } from "@/app/onereport/_actions/report";
import { createIdea } from "@/app/onereport/_actions/idea";
import { getTopicRecommendations, generateDraft } from "@/lib/openai";
import { SUBJECTS } from "@/lib/constants";
import { alert } from "mdui/functions/alert.js";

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
    /* animation: slideUp 0.3s ease; */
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
  padding: 30px 32px;
  text-align: left;
  cursor: pointer;

  h3 {
    font-size: 1.35rem;
    margin-bottom: 10px;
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

const SubjectGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-bottom: 20px;
  max-height: 320px;
  overflow-y: auto;
  padding-right: 4px;

  /* 커스텀 스크롤바 */
  &::-webkit-scrollbar {
    width: 4px;
  }
  &::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.1);
    border-radius: 4px;
  }

  @media (max-width: 700px) {
    grid-template-columns: repeat(2, 1fr);
  }
  @media (max-width: 480px) {
    grid-template-columns: 1fr;
  }
`;

const SubjectItem = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 10px 16px;
  background: ${(props) =>
    props.$active ? "rgba(0, 210, 255, 0.12)" : "rgba(255, 255, 255, 0.03)"};
  border: 1px solid
    ${(props) =>
      props.$active ? "var(--primary-color)" : "rgba(255, 255, 255, 0.08)"};
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s ease;
  user-select: none;
  font-size: 0.9rem;
  font-weight: ${(props) => (props.$active ? "600" : "400")};
  color: ${(props) =>
    props.$active ? "var(--primary-color)" : "var(--text-secondary)"};

  &:hover {
    background: ${(props) =>
      props.$active ? "rgba(0, 210, 255, 0.15)" : "rgba(255, 255, 255, 0.06)"};
    border-color: ${(props) =>
      props.$active ? "var(--primary-color)" : "rgba(255, 255, 255, 0.2)"};
    color: white;
  }
`;

export default function ResearchPage() {
  const router = useRouter();
  const { user, status, persona, keepItems, setKeepItems } = useAppContent();

  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [topics, setTopics] = useState([]);
  const [selectedForDraft, setSelectedForDraft] = useState(null);
  const [drafting, setDrafting] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState("기타");
  const [topicToKeep, setTopicToKeep] = useState(null);
  const [keepSubject, setKeepSubject] = useState("사회");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  if (status === "loading" || !user) return null;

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
    if (!user || !selectedForDraft) return;
    setDrafting(true);

    let draftResults;

    // 1. 이미 데이터가 충분한 아이디어(Draft)인 경우 AI 호출 건너뜀
    // (DB에서 불러온 아이디어는 outline이 객체 배열 형태임)
    if (
      selectedForDraft.difficulty &&
      Array.isArray(selectedForDraft.outline) &&
      selectedForDraft.outline.length > 0 &&
      typeof selectedForDraft.outline[0] === "object"
    ) {
      console.log("Using existing draft data for:", selectedForDraft.title);
      draftResults = {
        ...selectedForDraft,
        // createEmptyReport가 기대하는 {h, p} 형식으로 변환
        outline: selectedForDraft.outline.map((item) => ({
          h: item.heading || item.h,
          p: item.content || item.p || "",
        })),
      };
    } else {
      // 2. 검색 결과에서 바로 생성하는 경우 (데이터가 부족하므로 AI 호출)
      console.log("Generating new draft for:", selectedForDraft.title);
      draftResults = await generateDraft(selectedForDraft.title, persona);
    }

    // 3. DB에 리포트 생성
    const { error, data: newReport } = await createEmptyReport(
      user.id || user.email,
      {
        title: selectedForDraft.title,
        subject: selectedSubject,
        draft: draftResults,
      },
    );

    setDrafting(false);

    if (newReport) {
      // 3. 생성된 리포트 페이지로 이동
      router.push(`/onereport/writing/${newReport.id}`);
    } else {
      alert({
        headline: "오류",
        description: error || "문서 생성에 실패했습니다.",
        confirmText: "확인",
      });
    }
  };

  const onKeep = (title) => {
    setTopicToKeep(title);
  };

  const handleConfirmKeep = async () => {
    if (!user?.id || !topicToKeep) return;

    // 1. 추천 목록에서 해당 주제의 상세 데이터 찾기
    const topicData = topics.find((t) => t.title === topicToKeep);

    if (topicData) {
      // 2. DB에 저장
      const { error, data: newIdea } = await createIdea(user.id, {
        title: topicData.title,
        subject: keepSubject,
        difficulty: topicData.difficulty,
        estimatedLength: topicData.estimatedLength,
        evaluationPoints: topicData.evaluationPoints,
        tips: topicData.tips,
        outline: topicData.outline || [],
      });

      if (error) {
        alert({
          headline: "오류",
          description: "아이디어 저장 실패: " + error,
          confirmText: "확인",
        });
      } else if (newIdea) {
        // 3. 로컬 상태 업데이트
        setKeepItems([newIdea, ...keepItems]);
      }
    }

    setTopicToKeep(null);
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
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        marginBottom: "12px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "6px",
                        }}
                      >
                        {/* 태그 뱃지 */}
                        {topic.tags?.map((tag, i) => (
                          <span
                            key={i}
                            style={{
                              fontSize: "0.7rem",
                              background: "rgba(0, 210, 255, 0.08)",
                              color: "var(--primary-color)",
                              padding: "4px 8px",
                              borderRadius: "999px",
                            }}
                          >
                            #{tag}
                          </span>
                        ))}
                        {/* 과목/난이도 뱃지 */}
                        {topic.subject && (
                          <span
                            style={{
                              fontSize: "0.7rem",
                              background: "rgba(255, 189, 57, 0.12)",
                              color: "#ffbd39",
                              padding: "4px 10px",
                              borderRadius: "999px",
                              fontWeight: 600,
                            }}
                          >
                            {topic.subject}
                          </span>
                        )}
                        {topic.difficulty && (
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
                            난이도 {topic.difficulty}
                          </span>
                        )}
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
                    <h3 style={{ margin: "0 0 8px 0" }}>{topic.title}</h3>
                    <p style={{ marginBottom: topic.reason ? "10px" : "0" }}>
                      {topic.description}
                    </p>
                    {/* 추천 이유 */}
                    {topic.reason && (
                      <p
                        style={{
                          margin: "0 0 10px 0",
                          fontSize: "0.85rem",
                          color: "var(--text-secondary)",
                          lineHeight: 1.5,
                        }}
                      >
                        <span
                          style={{
                            fontWeight: 600,
                            color: "var(--primary-color)",
                            marginRight: "6px",
                          }}
                        >
                          추천 이유
                        </span>
                        {topic.reason}
                      </p>
                    )}
                    {/* 간단 목차 미리보기 */}
                    {Array.isArray(topic.outline) &&
                      topic.outline.length > 0 && (
                        <div
                          style={{
                            marginTop: "6px",
                            padding: "10px 12px",
                            borderRadius: "10px",
                            background: "rgba(255, 255, 255, 0.02)",
                            border: "1px solid rgba(255, 255, 255, 0.04)",
                          }}
                        >
                          <div
                            style={{
                              fontSize: "0.8rem",
                              color: "var(--text-secondary)",
                              marginBottom: "4px",
                              fontWeight: 500,
                            }}
                          >
                            간단 목차 미리보기
                          </div>
                          <ul
                            style={{
                              margin: 0,
                              paddingLeft: "18px",
                              fontSize: "0.85rem",
                              color: "var(--text-secondary)",
                            }}
                          >
                            {topic.outline.slice(0, 3).map((item, idx) => (
                              <li key={idx}>{item.h || item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    <div
                      style={{
                        marginTop: "18px",
                        display: "flex",
                        alignItems: "center",
                        gap: "16px",
                        flexWrap: "wrap",
                      }}
                    >
                      <span
                        style={{
                          display: "flex",
                          alignItems: "center",
                          color: "var(--primary-color)",
                          fontSize: "0.9rem",
                          fontWeight: "600",
                        }}
                      >
                        이 주제로 초안 생성하기 <ChevronRight size={16} />
                      </span>
                      <span
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                          color: "#a29bfe",
                          fontSize: "0.85rem",
                          fontWeight: "600",
                          cursor: "pointer",
                          padding: "6px 14px",
                          borderRadius: "8px",
                          background: "rgba(162, 155, 254, 0.08)",
                          border: "1px solid rgba(162, 155, 254, 0.15)",
                          transition: "all 0.2s",
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          const keyword =
                            topic.tags?.[0] || topic.title.split(" ")[0];
                          router.push(
                            `/oneconcept?q=${encodeURIComponent(keyword)}`,
                          );
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background =
                            "rgba(162, 155, 254, 0.15)";
                          e.currentTarget.style.borderColor =
                            "rgba(162, 155, 254, 0.3)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background =
                            "rgba(162, 155, 254, 0.08)";
                          e.currentTarget.style.borderColor =
                            "rgba(162, 155, 254, 0.15)";
                        }}
                      >
                        <BookOpen size={14} />
                        개념 공부하기
                      </span>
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
                key={item.id || idx}
                onClick={() => handleTopicAction(item)}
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
              &quot;{selectedForDraft.title}&quot;
              <br />
              AI가 이 주제에 맞는 논리적인 목차와 초안 가이드를 생성합니다.
            </p>

            <div style={{ marginBottom: "30px", textAlign: "left" }}>
              <label
                style={{
                  display: "block",
                  marginBottom: "15px",
                  color: "var(--text-secondary)",
                  fontSize: "0.95rem",
                  fontWeight: "600",
                }}
              >
                과목 선택 (히스토리 자동 분류용)
              </label>
              <SubjectGrid>
                {SUBJECTS.map((sub) => (
                  <SubjectItem
                    key={sub}
                    $active={selectedSubject === sub}
                    onClick={() => setSelectedSubject(sub)}
                  >
                    {sub}
                  </SubjectItem>
                ))}
              </SubjectGrid>
            </div>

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
      {topicToKeep && (
        <DraftTriggerModal>
          <Card className="content" style={{ padding: "50px" }}>
            <BookMarked
              size={48}
              style={{ color: "var(--primary-color)", marginBottom: "20px" }}
            />
            <h2>이 주제를 보관함에 저장할까요?</h2>
            <p
              style={{
                color: "var(--text-secondary)",
                marginTop: "15px",
                marginBottom: "30px",
              }}
            >
              &quot;{topicToKeep}&quot;
              <br />
              나중에 아이디어 보관함에서 다시 확인할 수 있습니다.
            </p>

            <div style={{ marginBottom: "30px", textAlign: "left" }}>
              <label
                style={{
                  display: "block",
                  marginBottom: "15px",
                  color: "var(--text-secondary)",
                  fontSize: "0.95rem",
                  fontWeight: "600",
                }}
              >
                과목 선택
              </label>
              <SubjectGrid>
                {SUBJECTS.map((sub) => (
                  <SubjectItem
                    key={sub}
                    $active={keepSubject === sub}
                    onClick={() => setKeepSubject(sub)}
                  >
                    {sub}
                  </SubjectItem>
                ))}
              </SubjectGrid>
            </div>

            <div
              style={{ display: "flex", gap: "10px", justifyContent: "center" }}
            >
              <ButtonOutline onClick={() => setTopicToKeep(null)}>
                취소
              </ButtonOutline>
              <ButtonPrimary onClick={handleConfirmKeep}>
                <Check size={20} />
                보관함에 저장
              </ButtonPrimary>
            </div>
          </Card>
        </DraftTriggerModal>
      )}
    </div>
  );
}
