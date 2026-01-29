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
    <div className="research-page">
      <div
        className="search-section"
        style={{ textAlign: "center", marginBottom: "60px" }}
      >
        <h1 style={{ marginBottom: "20px", fontSize: "2.5rem" }}>
          어떤 보고서를 써볼까요?
        </h1>
        <div
          className="search-container"
          style={{ position: "relative", maxWidth: "700px", margin: "0 auto" }}
        >
          <input
            type="text"
            placeholder="주제나 키워드를 입력하면 Gemini가 추천해드려요..."
            className="config-input"
            style={{
              fontSize: "1.2rem",
              paddingLeft: "50px",
              borderRadius: "20px",
              height: "60px",
              boxShadow: "0 0 20px rgba(0, 210, 255, 0.2)",
            }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          />
          <Search
            className="search-icon"
            style={{
              position: "absolute",
              left: "20px",
              top: "20px",
              color: "var(--primary-color)",
            }}
          />
          <button
            className="btn-primary"
            style={{
              position: "absolute",
              right: "10px",
              top: "10px",
              borderRadius: "12px",
            }}
            onClick={handleSearch}
            disabled={loading}
          >
            {loading ? <Loader2 className="animate-spin" size={20} /> : "검색"}
          </button>
        </div>
      </div>

      <div
        className="results-layout"
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 300px",
          gap: "30px",
        }}
      >
        <div className="topic-recommendations">
          <h2 className="section-title">
            <Lightbulb size={24} style={{ color: "#ffbd39" }} />
            추천 주제 (Topic Recommender)
          </h2>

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
              <div
                key={topic.id}
                className="glass-card"
                style={{
                  padding: "25px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  border:
                    activeTopic?.id === topic.id
                      ? "2px solid var(--primary-color)"
                      : "1px solid var(--surface-border)",
                }}
              >
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      display: "flex",
                      gap: "8px",
                      marginBottom: "10px",
                    }}
                  >
                    {topic.tags.map((tag) => (
                      <span
                        key={tag}
                        style={{
                          fontSize: "0.7rem",
                          padding: "2px 8px",
                          borderRadius: "4px",
                          background: "rgba(0, 210, 255, 0.1)",
                          color: "var(--primary-color)",
                        }}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <h3 style={{ marginBottom: "8px" }}>{topic.title}</h3>
                  <p
                    style={{
                      color: "var(--text-secondary)",
                      fontSize: "0.9rem",
                    }}
                  >
                    {topic.description}
                  </p>
                </div>
                <div
                  style={{ display: "flex", gap: "10px", marginLeft: "20px" }}
                >
                  <button
                    className="btn-outline"
                    style={{ padding: "8px 12px" }}
                    onClick={() => onKeep(topic.title)}
                  >
                    <Bookmark size={18} />
                  </button>
                  <button
                    className={
                      activeTopic?.id === topic.id
                        ? "btn-primary"
                        : "btn-outline"
                    }
                    style={{ padding: "8px 16px" }}
                    onClick={() => handleSelectTopic(topic)}
                  >
                    {activeTopic?.id === topic.id ? "선택됨" : "주제 선정"}{" "}
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <aside className="keep-widget">
          <div
            className="glass-card"
            style={{
              padding: "20px",
              height: "100%",
              position: "sticky",
              top: "20px",
            }}
          >
            <h2 className="section-title" style={{ fontSize: "1.1rem" }}>
              <Bookmark size={20} style={{ color: "var(--secondary-color)" }} />
              Keep Widget
            </h2>

            {keepItems.length === 0 && (
              <div
                style={{
                  fontSize: "0.85rem",
                  color: "var(--text-secondary)",
                  textAlign: "center",
                  marginTop: "40px",
                  padding: "20px",
                  border: "1px dashed var(--surface-border)",
                  borderRadius: "12px",
                }}
              >
                <p>
                  마음에 드는 주제나 자료를
                  <br />
                  여기에 보관하세요.
                </p>
              </div>
            )}

            <div
              style={{
                marginTop: "20px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              {keepItems.map((item, idx) => (
                <div
                  key={idx}
                  className="glass-card"
                  style={{
                    padding: "12px",
                    fontSize: "0.85rem",
                    borderLeft: "3px solid var(--primary-color)",
                  }}
                >
                  <strong>{item.subject}</strong>
                  <p>{item.title}</p>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {activeTopic && (
        <div className="draft-trigger-modal" style={{ marginTop: "60px" }}>
          <div
            className="glass-card"
            style={{
              padding: "40px",
              background:
                "linear-gradient(135deg, rgba(0, 210, 255, 0.1), rgba(157, 80, 187, 0.1))",
              textAlign: "center",
            }}
          >
            <Sparkles
              size={40}
              style={{ color: "#ffbd39", marginBottom: "20px" }}
            />
            <h2 style={{ marginBottom: "15px" }}>
              [{activeTopic.title}] 주제를 선정하셨나요?
            </h2>
            <p style={{ color: "var(--text-secondary)", marginBottom: "25px" }}>
              선정된 주제를 바탕으로 AI가 최적의 목차와 초안 가이드를
              생성합니다.
            </p>
            <button
              className="btn-primary"
              style={{ fontSize: "1.1rem", padding: "15px 40px" }}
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
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
