"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAppContent } from "@/components/provider/AppContext";
import { createEmptyReport } from "@/app/onereport/_actions/report";
import { createIdea } from "@/app/onereport/_actions/idea";
import { getTopicRecommendations, generateDraft } from "@/lib/openai";
import { SUBJECTS } from "@/lib/constants";
import { alert } from "mdui/functions/alert.js";
import styled, { css, keyframes } from "styled-components";

export default function ResearchPage() {
  const router = useRouter();
  const { user, status, keepItems, setKeepItems } = useAppContent();

  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [topics, setTopics] = useState([]);
  const [selectedForDraft, setSelectedForDraft] = useState(null);
  const [drafting, setDrafting] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState("기타");
  const [topicToKeep, setTopicToKeep] = useState(null);
  const [keepSubject, setKeepSubject] = useState("사회");

  const draftDialogRef = useRef(null);
  const keepDialogRef = useRef(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  // Dialog open/close sync
  useEffect(() => {
    if (selectedForDraft && draftDialogRef.current) {
      draftDialogRef.current.open = true;
    }
  }, [selectedForDraft]);

  useEffect(() => {
    if (topicToKeep && keepDialogRef.current) {
      keepDialogRef.current.open = true;
    }
  }, [topicToKeep]);

  if (status === "loading" || !user) return null;

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    const results = await getTopicRecommendations(query);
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

    if (
      selectedForDraft.difficulty &&
      Array.isArray(selectedForDraft.outline) &&
      selectedForDraft.outline.length > 0 &&
      typeof selectedForDraft.outline[0] === "object"
    ) {
      draftResults = {
        ...selectedForDraft,
        outline: selectedForDraft.outline.map((item) => ({
          h: item.heading || item.h,
          p: item.content || item.p || "",
        })),
      };
    } else {
      draftResults = await generateDraft(selectedForDraft.title);
    }

    const { error, data: newReport } = await createEmptyReport({
      title: selectedForDraft.title,
      subject: selectedSubject,
      draft: draftResults,
    });

    setDrafting(false);

    if (newReport) {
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

    const topicData = topics.find((t) => t.title === topicToKeep);

    if (topicData) {
      const { error, data: newIdea } = await createIdea({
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
        setKeepItems([newIdea, ...keepItems]);
      }
    }

    setTopicToKeep(null);
    if (keepDialogRef.current) keepDialogRef.current.open = false;
  };

  const closeDraftDialog = () => {
    setSelectedForDraft(null);
    if (draftDialogRef.current) draftDialogRef.current.open = false;
  };

  const closeKeepDialog = () => {
    setTopicToKeep(null);
    if (keepDialogRef.current) keepDialogRef.current.open = false;
  };

  return (
    <PageContainer>
      {/* ─── Hero Search Section ─── */}
      <HeroSection>
        <HeroIcon>
          <mdui-icon name="auto_awesome--outlined" />
        </HeroIcon>
        <HeroTitle>지적 탐구의 시작</HeroTitle>
        <HeroSubtitle>
          관심 있는 키워드나 주제를 입력하세요.
          <br />
          AI가 당신만의 독창적인 보고서 주제를 제안합니다.
        </HeroSubtitle>

        <SearchBar>
          <SearchLeading>
            {loading ? (
              <mdui-circular-progress />
            ) : (
              <mdui-icon name="search--outlined" />
            )}
          </SearchLeading>
          <SearchInput
            placeholder="실험 설계, 역사적 사건, 사회 현상 등..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          />
          <mdui-button
            variant="tonal"
            onClick={handleSearch}
            disabled={loading || undefined}
            style={{ marginRight: "8px" }}
          >
            <mdui-icon slot="icon" name="search--outlined" />
            {loading ? "분석 중" : "탐색하기"}
          </mdui-button>
        </SearchBar>
      </HeroSection>

      {/* ─── Results Layout: Main + Sidebar ─── */}
      <ResultsLayout>
        {/* ─── Main: Topic Recommendations ─── */}
        <MainColumn>
          <SectionHeader>
            <mdui-icon
              name="lightbulb--outlined"
              style={{ color: "rgb(var(--mdui-color-primary))" }}
            />
            <SectionTitle>추천 리서치 주제</SectionTitle>
            {loading && (
              <LoadingHint>AI가 최적의 주제를 선별 중입니다...</LoadingHint>
            )}
          </SectionHeader>

          <TopicList>
            {topics.length > 0
              ? topics.map((topic) => (
                  <TopicCard
                    key={topic.id}
                    variant="outlined"
                    clickable
                    onClick={() => handleTopicAction(topic)}
                    suppressHydrationWarning
                  >
                    {/* ─ Tags Row ─ */}
                    <CardHeader>
                      <ChipRow>
                        {topic.tags?.map((tag, i) => (
                          <mdui-chip
                            key={i}
                            variant="outlined"
                            style={{ pointerEvents: "none" }}
                          >
                            #{tag}
                          </mdui-chip>
                        ))}
                        {topic.subject && (
                          <mdui-chip
                            variant="outlined"
                            elevated
                            style={{ pointerEvents: "none" }}
                          >
                            {topic.subject}
                          </mdui-chip>
                        )}
                        {topic.difficulty && (
                          <mdui-chip
                            variant="outlined"
                            style={{ pointerEvents: "none" }}
                          >
                            <mdui-icon
                              slot="icon"
                              name="signal_cellular_alt--outlined"
                            />
                            난이도 {topic.difficulty}
                          </mdui-chip>
                        )}
                      </ChipRow>

                      <mdui-button-icon
                        icon="bookmark_add--outlined"
                        onClick={(e) => {
                          e.stopPropagation();
                          onKeep(topic.title);
                        }}
                      />
                    </CardHeader>

                    {/* ─ Title & Description ─ */}
                    <CardTitle>{topic.title}</CardTitle>
                    <CardDesc>{topic.description}</CardDesc>

                    {/* ─ Reason ─ */}
                    {topic.reason && (
                      <ReasonBox>
                        <mdui-icon
                          name="info--outlined"
                          style={{
                            fontSize: "18px",
                            color: "rgb(var(--mdui-color-primary))",
                            flexShrink: 0,
                          }}
                        />
                        <ReasonText>
                          <ReasonLabel>추천 이유</ReasonLabel>
                          {topic.reason}
                        </ReasonText>
                      </ReasonBox>
                    )}

                    {/* ─ Outline Preview ─ */}
                    {Array.isArray(topic.outline) &&
                      topic.outline.length > 0 && (
                        <OutlineBox>
                          <OutlineTitle>
                            <mdui-icon
                              name="format_list_bulleted--outlined"
                              style={{ fontSize: "16px" }}
                            />
                            간단 목차 미리보기
                          </OutlineTitle>
                          <OutlineList>
                            {topic.outline.slice(0, 3).map((item, idx) => (
                              <li key={idx}>{item.h || item}</li>
                            ))}
                          </OutlineList>
                        </OutlineBox>
                      )}

                    {/* ─ Action Row ─ */}
                    <ActionRow>
                      <mdui-button variant="text">
                        이 주제로 초안 생성하기
                        <mdui-icon
                          slot="end-icon"
                          name="chevron_right--outlined"
                        />
                      </mdui-button>
                      <mdui-button
                        variant="tonal"
                        onClick={(e) => {
                          e.stopPropagation();
                          const keyword =
                            topic.tags?.[0] || topic.title.split(" ")[0];
                          router.push(
                            `/oneconcept?q=${encodeURIComponent(keyword)}`,
                          );
                        }}
                      >
                        <mdui-icon
                          slot="icon"
                          name="menu_book--outlined"
                        />
                        개념 공부하기
                      </mdui-button>
                    </ActionRow>
                  </TopicCard>
                ))
              : !loading && (
                  <EmptyState>
                    <mdui-icon
                      name="manage_search--outlined"
                      style={{
                        fontSize: "64px",
                        color: "rgb(var(--mdui-color-outline-variant))",
                      }}
                    />
                    <EmptyText>
                      키워드를 입력해 보고서 아이디어를 얻어보세요.
                    </EmptyText>
                  </EmptyState>
                )}
          </TopicList>
        </MainColumn>

        {/* ─── Sidebar: Keep Widget ─── */}
        <Sidebar>
          <KeepCard variant="outlined" suppressHydrationWarning>
            <KeepHeader>
              <mdui-icon
                name="bookmarks--outlined"
                style={{ color: "rgb(var(--mdui-color-primary))" }}
              />
              아이디어 보관함
            </KeepHeader>

            <mdui-divider />

            {keepItems.length > 0 ? (
              <KeepList>
                {keepItems.map((item, idx) => (
                  <KeepItem
                    key={item.id || idx}
                    onClick={() => handleTopicAction(item)}
                  >
                    <KeepSubjectBadge>{item.subject}</KeepSubjectBadge>
                    <KeepTitle>{item.title}</KeepTitle>
                  </KeepItem>
                ))}
              </KeepList>
            ) : (
              <KeepEmptyHint>
                <mdui-icon
                  name="bookmark_add--outlined"
                  style={{
                    fontSize: "32px",
                    color: "rgb(var(--mdui-color-outline-variant))",
                  }}
                />
                리서치 중 마음에 드는 주제를 저장하세요.
              </KeepEmptyHint>
            )}
          </KeepCard>
        </Sidebar>
      </ResultsLayout>

      {/* ─── Draft Confirmation Dialog ─── */}
      {selectedForDraft && (
        <mdui-dialog
          ref={draftDialogRef}
          headline="집필을 시작할까요?"
          close-on-overlay-click
          onClosed={closeDraftDialog}
        >
          <mdui-icon
            slot="headline"
            name="edit_note--outlined"
            style={{
              fontSize: "28px",
              marginRight: "8px",
              verticalAlign: "middle",
            }}
          />

          <DialogBody>
            <DialogTopicTitle>
              &quot;{selectedForDraft.title}&quot;
            </DialogTopicTitle>
            <DialogDescription>
              AI가 이 주제에 맞는 논리적인 목차와 초안 가이드를 생성합니다.
            </DialogDescription>

            <SubjectSection>
              <SubjectLabel>
                <mdui-icon name="category--outlined" style={{ fontSize: "18px" }} />
                과목 선택 (히스토리 자동 분류용)
              </SubjectLabel>
              <SubjectGrid>
                {SUBJECTS.map((sub) => (
                  <mdui-chip
                    key={sub}
                    variant="filter"
                    selected={selectedSubject === sub || undefined}
                    onClick={() => setSelectedSubject(sub)}
                    selectable
                  >
                    {sub}
                  </mdui-chip>
                ))}
              </SubjectGrid>
            </SubjectSection>
          </DialogBody>

          <mdui-button
            slot="action"
            variant="text"
            onClick={closeDraftDialog}
          >
            취소
          </mdui-button>
          <mdui-button
            slot="action"
            variant="filled"
            onClick={handleConfirmDraft}
            disabled={drafting || undefined}
            loading={drafting || undefined}
          >
            <mdui-icon slot="icon" name="arrow_forward--outlined" />
            {drafting ? "생성 중..." : "집필 시작하기"}
          </mdui-button>
        </mdui-dialog>
      )}

      {/* ─── Keep Confirmation Dialog ─── */}
      {topicToKeep && (
        <mdui-dialog
          ref={keepDialogRef}
          headline="보관함에 저장"
          close-on-overlay-click
          onClosed={closeKeepDialog}
        >
          <mdui-icon
            slot="headline"
            name="bookmark_add--outlined"
            style={{
              fontSize: "28px",
              marginRight: "8px",
              verticalAlign: "middle",
            }}
          />

          <DialogBody>
            <DialogTopicTitle>&quot;{topicToKeep}&quot;</DialogTopicTitle>
            <DialogDescription>
              나중에 아이디어 보관함에서 다시 확인할 수 있습니다.
            </DialogDescription>

            <SubjectSection>
              <SubjectLabel>
                <mdui-icon name="category--outlined" style={{ fontSize: "18px" }} />
                과목 선택
              </SubjectLabel>
              <SubjectGrid>
                {SUBJECTS.map((sub) => (
                  <mdui-chip
                    key={sub}
                    variant="filter"
                    selected={keepSubject === sub || undefined}
                    onClick={() => setKeepSubject(sub)}
                    selectable
                  >
                    {sub}
                  </mdui-chip>
                ))}
              </SubjectGrid>
            </SubjectSection>
          </DialogBody>

          <mdui-button
            slot="action"
            variant="text"
            onClick={closeKeepDialog}
          >
            취소
          </mdui-button>
          <mdui-button
            slot="action"
            variant="filled"
            onClick={handleConfirmKeep}
          >
            <mdui-icon slot="icon" name="check--outlined" />
            보관함에 저장
          </mdui-button>
        </mdui-dialog>
      )}
    </PageContainer>
  );
}

/* ════════════════════════════════════════════════════════════
   Styled Components — M3 Design Tokens
   ════════════════════════════════════════════════════════════ */

const fadeIn = keyframes`
  from { opacity: 0; transform: translateY(12px); }
  to   { opacity: 1; transform: translateY(0); }
`;

const PageContainer = styled.div`
  max-width: 1128px;
  margin: 0 auto;
  padding: 0 24px 64px;
  animation: ${fadeIn} 0.4s cubic-bezier(0.2, 0, 0, 1);
`;

/* ── Hero Section ── */
const HeroSection = styled.section`
  text-align: center;
  padding: 64px 0 48px;
  max-width: 720px;
  margin: 0 auto;
`;

const HeroIcon = styled.div`
  margin-bottom: 16px;

  mdui-icon {
    font-size: 40px;
    color: rgb(var(--mdui-color-tertiary));
  }
`;

const HeroTitle = styled.h1`
  font-size: 36px;
  font-weight: 300;
  margin-bottom: 12px;
  color: rgb(var(--mdui-color-on-surface));
`;

const HeroSubtitle = styled.p`
  font-size: 16px;
  font-weight: 400;
  color: rgb(var(--mdui-color-on-surface-variant));
  line-height: 1.6;
`;

/* ── Search Bar (M3 pill style) ── */
const SearchBar = styled.div`
  display: flex;
  align-items: center;
  height: 56px;
  margin-top: 32px;
  background: rgb(var(--mdui-color-surface-container-high));
  border-radius: 28px;
  padding: 0 8px 0 20px;
  transition: all 0.3s cubic-bezier(0.2, 0, 0, 1);
  box-shadow: var(--mdui-shadow-0);

  &:focus-within {
    box-shadow: var(--mdui-shadow-2);
    background: rgb(var(--mdui-color-surface-container-highest));
  }

  &:hover {
    background: rgb(var(--mdui-color-surface-container-highest));
  }
`;

const SearchLeading = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 8px;
  color: rgb(var(--mdui-color-on-surface-variant));

  mdui-icon {
    font-size: 24px;
  }

  mdui-circular-progress {
    width: 24px;
    height: 24px;
  }
`;

const SearchInput = styled.input`
  flex: 1;
  border: none;
  background: transparent;
  outline: none;
  height: 100%;
  padding: 0 8px;
  font-size: 16px;
  font-weight: 400;
  color: rgb(var(--mdui-color-on-surface));
  font-family: inherit;

  &::placeholder {
    color: rgb(var(--mdui-color-on-surface-variant));
  }
`;

/* ── Results Layout (2-column) ── */
const ResultsLayout = styled.div`
  display: grid;
  grid-template-columns: 1fr 300px;
  gap: 32px;
  align-items: start;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

const MainColumn = styled.section``;

const Sidebar = styled.aside`
  position: sticky;
  top: 72px;

  @media (max-width: 900px) {
    position: static;
  }
`;

/* ── Section Header ── */
const SectionHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 24px;

  mdui-icon {
    font-size: 24px;
  }
`;

const SectionTitle = styled.h2`
  font-size: 20px;
  font-weight: 500;
  color: rgb(var(--mdui-color-on-surface));
`;

const LoadingHint = styled.span`
  font-size: 13px;
  font-weight: 400;
  color: rgb(var(--mdui-color-on-surface-variant));
  margin-left: auto;
`;

/* ── Topic Card ── */
const TopicList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const TopicCard = styled("mdui-card")`
  padding: 28px 28px 20px;
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const CardHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 8px;
`;

const ChipRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

const CardTitle = styled.h3`
  font-size: 22px;
  font-weight: 500;
  color: rgb(var(--mdui-color-on-surface));
  margin-bottom: 4px;
`;

const CardDesc = styled.p`
  font-size: 14px;
  font-weight: 400;
  color: rgb(var(--mdui-color-on-surface-variant));
  line-height: 1.6;
  margin-bottom: 8px;
`;

/* Reason */
const ReasonBox = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 12px;
  background: rgba(var(--mdui-color-primary), 0.06);
  margin-bottom: 8px;
`;

const ReasonText = styled.div`
  font-size: 13px;
  color: rgb(var(--mdui-color-on-surface-variant));
  line-height: 1.55;
`;

const ReasonLabel = styled.span`
  font-weight: 600;
  color: rgb(var(--mdui-color-primary));
  margin-right: 6px;
`;

/* Outline */
const OutlineBox = styled.div`
  padding: 12px 14px;
  border-radius: 12px;
  background: rgb(var(--mdui-color-surface-container));
  margin-bottom: 4px;
`;

const OutlineTitle = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 500;
  color: rgb(var(--mdui-color-on-surface-variant));
  margin-bottom: 6px;
`;

const OutlineList = styled.ul`
  margin: 0;
  padding-left: 20px;
  font-size: 13px;
  color: rgb(var(--mdui-color-on-surface-variant));
  line-height: 1.6;
`;

/* Action Row */
const ActionRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  flex-wrap: wrap;
`;

/* ── Empty State ── */
const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 96px 0;
`;

const EmptyText = styled.p`
  font-size: 15px;
  color: rgb(var(--mdui-color-on-surface-variant));
`;

/* ── Keep Widget ── */
const KeepCard = styled("mdui-card")`
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const KeepHeader = styled.h3`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 20px 20px 16px;
  font-size: 16px;
  font-weight: 500;
  color: rgb(var(--mdui-color-on-surface));

  mdui-icon {
    font-size: 22px;
  }
`;

const KeepList = styled.div`
  display: flex;
  flex-direction: column;
  padding: 8px;
  gap: 4px;
`;

const KeepItem = styled.div`
  padding: 12px 14px;
  border-radius: 12px;
  cursor: pointer;
  transition: background 0.2s;
  color: rgb(var(--mdui-color-on-surface));

  &:hover {
    background: rgba(var(--mdui-color-on-surface), 0.08);
  }
`;

const KeepSubjectBadge = styled.span`
  display: inline-block;
  font-size: 11px;
  font-weight: 600;
  color: rgb(var(--mdui-color-primary));
  margin-bottom: 4px;
`;

const KeepTitle = styled.div`
  font-size: 14px;
  font-weight: 400;
  line-height: 1.4;
`;

const KeepEmptyHint = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 32px 16px;
  text-align: center;
  font-size: 13px;
  color: rgb(var(--mdui-color-on-surface-variant));
`;

/* ── Dialog Body ── */
const DialogBody = styled.div`
  padding: 0 4px;
`;

const DialogTopicTitle = styled.p`
  font-size: 17px;
  font-weight: 500;
  color: rgb(var(--mdui-color-on-surface));
  margin-bottom: 8px;
`;

const DialogDescription = styled.p`
  font-size: 14px;
  color: rgb(var(--mdui-color-on-surface-variant));
  line-height: 1.5;
  margin-bottom: 24px;
`;

const SubjectSection = styled.div``;

const SubjectLabel = styled.label`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 500;
  color: rgb(var(--mdui-color-on-surface-variant));
  margin-bottom: 12px;
`;

const SubjectGrid = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  max-height: 240px;
  overflow-y: auto;

  &::-webkit-scrollbar {
    width: 4px;
  }
  &::-webkit-scrollbar-thumb {
    background: rgba(var(--mdui-color-on-surface), 0.12);
    border-radius: 4px;
  }
`;
