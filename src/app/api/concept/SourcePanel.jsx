"use client";

import React from "react";
import {
  PanelHeader,
  PanelBody,
  ResourceCard,
  RoadmapStep,
  TagList,
  Tag,
  PhaseBadge,
  EmptyState,
} from "../../oneconcept/_components/ConceptStyles";
import {
  BookOpen,
  Video,
  FileText,
  ScrollText,
  MapPin,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import useConceptStore from "../../oneconcept/_components/ConceptStore";

const typeIcons = {
  video: <Video size={13} />,
  article: <FileText size={13} />,
  paper: <ScrollText size={13} />,
};

export default function SourcePanel() {
  const curation = useConceptStore((s) => s.curation);
  const setPendingUserMessage = useConceptStore((s) => s.setPendingUserMessage);
  const setPendingConcept = useConceptStore((s) => s.setPendingConcept);

  const handleResourceClick = (res, e) => {
    // 🚀 EFFICIENCY: Ctrl(Cmd) + Click => "Study This" mode
    // Instead of opening the link, this feeds the resource context directly into the Chat AI.
    if (e && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      // Trigger chat with this resource as context
      setPendingUserMessage(
        `📌 선택한 자료 [${res.title}]를 집중적으로 공부하고 싶어요.\n이 자료의 핵심 내용을 바탕으로 저를 가이드해주세요.`,
      );
      return;
    }

    let target = "";

    // 🛡️ Smart Search Strategy:
    // AI generated URLs (even valid-looking ones) often lead to 404/Unauthorized pages.
    // To guarantee 100% availability, we use SEARCH based on the title.

    if (res.type === "video") {
      // 1. VIDEOS -> YouTube Search
      target = `https://www.youtube.com/results?search_query=${encodeURIComponent(res.title)}`;
    } else if (res.type === "paper") {
      // 2. PAPERS -> DBpia Search (Korean Academic)
      target = `https://www.dbpia.co.kr/search/topSearch?searchOption=all&query=${encodeURIComponent(res.title)}`;
    } else {
      // 3. ARTICLES / OTHERS -> Google Search
      // This avoids broken blog links (e.g. Tistory 404s).
      target = `https://www.google.com/search?q=${encodeURIComponent(res.title)}`;
    }

    if (target) window.open(target, "_blank");
  };

  const handlePrerequisiteClick = (tag) => {
    setPendingConcept(tag);
  };

  if (!curation) {
    return (
      <>
        <PanelHeader>
          <h3>
            <BookOpen size={14} /> Source
          </h3>
        </PanelHeader>
        <EmptyState>
          <Sparkles size={36} />
          <span>
            학습할 개념을 입력하면
            <br />
            큐레이션된 자료가 여기에 표시됩니다
          </span>
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <PanelHeader>
        <h3>
          <BookOpen size={14} /> Source
        </h3>
        <PhaseBadge $bg="rgba(108,92,231,0.15)" $color="#a29bfe">
          Phase 1
        </PhaseBadge>
      </PanelHeader>
      <PanelBody>
        {/* Definition */}
        <div style={{ marginBottom: 20 }}>
          <div
            style={{
              fontSize: "0.72rem",
              fontWeight: 700,
              color: "rgba(255,255,255,0.35)",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              marginBottom: 8,
            }}
          >
            정의
          </div>
          <div
            style={{
              fontSize: "0.88rem",
              color: "rgba(255,255,255,0.7)",
              lineHeight: 1.7,
            }}
          >
            {curation.definition}
          </div>
        </div>

        {/* Prerequisites */}
        {curation.prerequisites?.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <div
              style={{
                fontSize: "0.72rem",
                fontWeight: 700,
                color: "rgba(255,255,255,0.35)",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                marginBottom: 8,
              }}
            >
              선수 지식
            </div>
            <TagList>
              {curation.prerequisites.map((p, i) => (
                <Tag
                  key={i}
                  onClick={() => handlePrerequisiteClick(p)}
                  style={{ cursor: "pointer" }}
                  title="클릭하여 이 개념 학습 시작 (현재 세션 자동 저장)"
                >
                  {p}
                </Tag>
              ))}
            </TagList>
          </div>
        )}

        {/* Keywords */}
        {curation.keywords?.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <div
              style={{
                fontSize: "0.72rem",
                fontWeight: 700,
                color: "rgba(255,255,255,0.35)",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                marginBottom: 8,
              }}
            >
              핵심 키워드
            </div>
            <TagList>
              {curation.keywords.map((k, i) => (
                <Tag
                  key={i}
                  style={{
                    background: "rgba(0,206,201,0.1)",
                    color: "#00cec9",
                    borderColor: "rgba(0,206,201,0.2)",
                  }}
                >
                  {k}
                </Tag>
              ))}
            </TagList>
          </div>
        )}

        {/* Roadmap */}
        {curation.roadmap?.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <div
              style={{
                fontSize: "0.72rem",
                fontWeight: 700,
                color: "rgba(255,255,255,0.35)",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                marginBottom: 10,
              }}
            >
              <MapPin
                size={12}
                style={{
                  display: "inline",
                  verticalAlign: "middle",
                  marginRight: 4,
                }}
              />
              학습 로드맵
            </div>
            {curation.roadmap.map((step, i) => (
              <RoadmapStep key={i} $i={i}>
                <div className="step-num">{step.step || i + 1}</div>
                <div className="step-body">
                  <div className="step-title">{step.title}</div>
                  <div className="step-desc">{step.description}</div>
                  {step.duration && (
                    <div className="step-time">⏱ {step.duration}</div>
                  )}
                </div>
              </RoadmapStep>
            ))}
          </div>
        )}

        {/* Resources */}
        {curation.resources?.length > 0 && (
          <div>
            <div
              style={{
                fontSize: "0.72rem",
                fontWeight: 700,
                color: "rgba(255,255,255,0.35)",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                marginBottom: 10,
              }}
            >
              추천 자료
            </div>
            {curation.resources.map((res, i) => (
              <ResourceCard
                key={i}
                $i={i}
                $type={res.type}
                onClick={(e) => handleResourceClick(res, e)}
                style={{ cursor: "pointer" }}
                title="클릭: 열기 / Ctrl+클릭: 이 자료로 공부하기"
              >
                <div className="rc-type">
                  {typeIcons[res.type]} {res.type}
                  <ExternalLink
                    size={10}
                    style={{ marginLeft: "auto", opacity: 0.5 }}
                  />
                </div>
                <div className="rc-title">{res.title}</div>
                <div className="rc-guide">{res.guide}</div>
              </ResourceCard>
            ))}
          </div>
        )}
      </PanelBody>
    </>
  );
}
