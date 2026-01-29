import { useState } from "react";
import {
  Search,
  Lightbulb,
  Bookmark,
  ArrowRight,
  Sparkles,
  Loader2,
} from "lucide-react";
import { getTopicRecommendations, generateDraft } from "../services/gemini";

// Import Styled Components
import {
  ResearchPage,
  SearchSection,
  SearchContainer,
  SearchInput,
  ResultsLayout,
  TopicRecommendation,
  KeepWidget,
  KeepItem,
  DraftTriggerModal,
} from "../styles/ResearchStyles";
import { SectionTitle } from "../styles/AppStyles";
import { ButtonPrimary, ButtonOutline } from "../styles/SharedStyles";

interface Topic {
  id: number;
  title: string;
  description: string;
  tags: string[];
}

interface ResearchProps {
  persona: string;
  setSelectedTopic: (topic: any) => void;
  setDraft: (draft: any) => void;
  setView: (view: string) => void;
  keepItems: { subject: string; title: string }[];
  onKeep: (title: string) => void;
}

export default function Research({
  persona,
  setSelectedTopic,
  setDraft,
  setView,
  keepItems,
  onKeep,
}: ResearchProps) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [draftLoading, setDraftLoading] = useState(false);
  const [recommendations, setRecommendations] = useState<Topic[]>([]);
  const [activeTopic, setActiveTopic] = useState<Topic | null>(null);

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    const results = await getTopicRecommendations(query, persona);
    setRecommendations(results);
    setLoading(false);
  };

  const handleSelectTopic = async (topic: Topic) => {
    setActiveTopic(topic);
    setSelectedTopic(topic);
  };

  const handleGenerateDraft = async () => {
    if (!activeTopic) return;
    setDraftLoading(true);
    const result = await generateDraft(activeTopic.title, persona);
    setDraft(result);
    setDraftLoading(false);
    setView("writing");
  };

  return (
    <ResearchPage>
      <SearchSection>
        <h1>어떤 보고서를 써볼까요?</h1>
        <SearchContainer>
          <SearchInput
            type="text"
            placeholder="주제나 키워드를 입력하면 Gemini가 추천해드려요..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          />
          <Search
            style={{
              position: "absolute",
              left: "20px",
              top: "20px",
              color: "var(--primary-color)",
            }}
          />
          <ButtonPrimary
            style={{
              position: "absolute",
              right: "10px",
              top: "10px",
              borderRadius: "12px",
              height: "40px",
              padding: "0 20px",
            }}
            onClick={handleSearch}
            disabled={loading}
          >
            {loading ? <Loader2 className="animate-spin" size={20} /> : "검색"}
          </ButtonPrimary>
        </SearchContainer>
      </SearchSection>

      <ResultsLayout>
        <div className="topic-recommendations">
          <SectionTitle>
            <Lightbulb size={24} style={{ color: "#ffbd39" }} />
            추천 주제 (Topic Recommender)
          </SectionTitle>

          {recommendations.length === 0 && !loading && (
            <div
              style={{
                padding: "60px",
                textAlign: "center",
                color: "var(--text-secondary)",
              }}
            >
              키워드를 입력하고 검색해 보세요.
            </div>
          )}

          <div
            style={{ display: "flex", flexDirection: "column", gap: "20px" }}
          >
            {recommendations.map((topic) => (
              <TopicRecommendation
                key={topic.id}
                active={activeTopic?.id === topic.id}
              >
                <div className="content">
                  <div className="tags">
                    {topic.tags.map((tag) => (
                      <span key={tag} className="tag">
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <h3>{topic.title}</h3>
                  <p>{topic.description}</p>
                </div>
                <div className="actions">
                  <ButtonOutline
                    style={{ padding: "8px 12px" }}
                    onClick={() => onKeep(topic.title)}
                  >
                    <Bookmark size={18} />
                  </ButtonOutline>
                  <ButtonOutline
                    className={activeTopic?.id === topic.id ? "active" : ""}
                    style={{
                      padding: "8px 16px",
                      background:
                        activeTopic?.id === topic.id
                          ? "var(--primary-color)"
                          : "transparent",
                    }}
                    onClick={() => handleSelectTopic(topic)}
                  >
                    {activeTopic?.id === topic.id ? "선택됨" : "주제 선정"}{" "}
                    <ArrowRight size={16} />
                  </ButtonOutline>
                </div>
              </TopicRecommendation>
            ))}
          </div>
        </div>

        <KeepWidget>
          <SectionTitle style={{ fontSize: "1.1rem" }}>
            <Bookmark size={20} style={{ color: "var(--secondary-color)" }} />
            Keep Widget
          </SectionTitle>

          {keepItems.length === 0 && (
            <div className="empty">
              <p>
                마음에 드는 주제나 자료를
                <br />
                여기에 보관하세요.
              </p>
            </div>
          )}

          <div className="items">
            {keepItems.map((item, idx) => (
              <KeepItem key={idx}>
                <strong>{item.subject}</strong>
                <p>{item.title}</p>
              </KeepItem>
            ))}
          </div>
        </KeepWidget>
      </ResultsLayout>

      {activeTopic && (
        <DraftTriggerModal>
          <Sparkles
            size={40}
            style={{ color: "#ffbd39", marginBottom: "20px" }}
          />
          <h2>[{activeTopic.title}] 주제를 선정하셨나요?</h2>
          <p>
            선정된 주제를 바탕으로 AI가 최적의 목차와 초안 가이드를 생성합니다.
          </p>
          <ButtonPrimary
            style={{
              fontSize: "1.1rem",
              padding: "15px 40px",
              margin: "0 auto",
            }}
            onClick={handleGenerateDraft}
            disabled={draftLoading}
          >
            {draftLoading ? (
              <Loader2
                className="animate-spin"
                style={{ marginRight: "10px" }}
              />
            ) : null}
            전개 방식 및 초안 생성하기
          </ButtonPrimary>
        </DraftTriggerModal>
      )}
    </ResearchPage>
  );
}
