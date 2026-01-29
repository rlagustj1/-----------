import { useState, useEffect } from "react";
import {
  Plus,
  Search,
  FileText,
  Settings,
  History,
  Sparkles,
  Wand2,
  Home,
} from "lucide-react";
import "./App.css";

// Import Components
import Research from "./components/Research";
import Writing from "./components/Writing";
import Feedback from "./components/Feedback";

function App() {
  const [view, setView] = useState("dashboard");
  const [persona, setPersona] = useState("");
  const [selectedTopic, setSelectedTopic] = useState<any>(null);
  const [draft, setDraft] = useState<any>(null);
  const [initialContent, setInitialContent] = useState("");
  const [keepItems, setKeepItems] = useState<
    { subject: string; title: string }[]
  >(() => {
    const saved = localStorage.getItem("keepItems");
    return saved
      ? JSON.parse(saved)
      : [{ subject: "생명과학", title: "CRISPR 유전자 가위의 윤리" }];
  });

  useEffect(() => {
    localStorage.setItem("keepItems", JSON.stringify(keepItems));
  }, [keepItems]);

  const handleKeep = (title: string) => {
    const subject = prompt(
      "이 주제를 어떤 과목으로 저장할까요? (예: 사회, 과학)",
      "기타",
    );
    if (subject) {
      setKeepItems((prev) => [...prev, { subject, title }]);
    }
  };

  const [recentHistory, setRecentHistory] = useState<
    { title: string; date: string; content?: string }[]
  >([
    {
      title: "인공지능의 윤리적 쟁점",
      date: "2024.03.20",
      content:
        "<h1>인공지능의 윤리적 쟁점</h1><p>AI의 발전과 함께 대두되는...</p>",
    },
    { title: "기후 변화와 미세 플라스틱", date: "2024.03.18" },
    { title: "조선 정조의 개혁 정치", date: "2024.03.15" },
  ]);

  const handleSaveDocument = (title: string, content: string) => {
    const newDoc = {
      title: title || "제목 없는 문서",
      date: new Date().toLocaleDateString(),
      content: content,
    };
    setRecentHistory((prev) => [newDoc, ...prev]);
    alert("문서가 저장되었습니다!");
    setView("dashboard");
  };

  const handleOpenDocument = (doc: any) => {
    setSelectedTopic({ title: doc.title });
    setInitialContent(doc.content || "");
    setView("writing");
  };

  const handleStartWriting = (topic?: any) => {
    if (topic) setSelectedTopic(topic);
    else setSelectedTopic({ title: "" });
    setInitialContent(""); // Reset content for new note
    setView("writing");
  };

  const renderContent = () => {
    switch (view) {
      case "dashboard":
        return (
          <>
            <section className="action-grid">
              <div
                className="glass-card action-card"
                onClick={() => handleStartWriting()}
              >
                <div className="icon" style={{ color: "#00d2ff" }}>
                  <Plus size={32} />
                </div>
                <h3>새 노트 작성</h3>
                <p>빈 문서에서 바로 집필을 시작하세요.</p>
              </div>

              <div
                className="glass-card action-card"
                onClick={() => setView("search")}
              >
                <div className="icon" style={{ color: "#9d50bb" }}>
                  <Search size={32} />
                </div>
                <h3>자료 찾기</h3>
                <p>Gemini AI로 보고서 주제를 추천받고 자료를 수집하세요.</p>
              </div>

              <div
                className="glass-card action-card"
                onClick={() => setView("feedback")}
              >
                <div className="icon" style={{ color: "#00f2fe" }}>
                  <Wand2 size={32} />
                </div>
                <h3>AI 첨삭하기</h3>
                <p>작성된 글의 논리와 문장을 AI가 검토합니다.</p>
              </div>
            </section>

            <section style={{ marginBottom: "40px" }}>
              <h2 className="section-title">
                <History size={20} />
                최근 작업 문서
              </h2>
              <div className="history-grid">
                {recentHistory.map((item, idx) => (
                  <div
                    key={idx}
                    className="glass-card history-card"
                    onClick={() => handleOpenDocument(item)}
                    style={{ cursor: "pointer" }}
                  >
                    <FileText
                      size={24}
                      style={{
                        color: "var(--primary-color)",
                        marginBottom: "10px",
                      }}
                    />
                    <h4>{item.title}</h4>
                    <span className="date">{item.date}</span>
                  </div>
                ))}
                <div
                  className="glass-card history-card"
                  style={{
                    justifyContent: "center",
                    alignItems: "center",
                    borderStyle: "dashed",
                    cursor: "pointer",
                  }}
                >
                  <span style={{ color: "var(--text-secondary)" }}>
                    모두 보기
                  </span>
                </div>
              </div>
            </section>

            <section className="glass-card persona-config">
              <h2 className="section-title">
                <Sparkles size={20} style={{ color: "#ffbd39" }} />
                AI Persona Customizing
              </h2>
              <p style={{ color: "var(--text-secondary)" }}>
                AI에게 당신의 글쓰기 스타일이나 특정 과목의 요구사항을
                학습시키세요.
              </p>
              <textarea
                className="config-input"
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
                <button className="btn-primary">설정 저장</button>
              </div>
            </section>
          </>
        );
      case "search":
        return (
          <Research
            persona={persona}
            setSelectedTopic={setSelectedTopic}
            setDraft={setDraft}
            setView={setView}
            keepItems={keepItems}
            onKeep={handleKeep}
          />
        );
      case "writing":
        return (
          <Writing
            persona={persona}
            selectedTopic={selectedTopic}
            draft={draft}
            setDraft={setDraft}
            onSave={handleSaveDocument}
            initialContent={initialContent}
          />
        );
      case "feedback":
        return <Feedback persona={persona} />;
      default:
        return <div>Page Not Found</div>;
    }
  };

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div
          className="brand"
          onClick={() => setView("dashboard")}
          style={{ cursor: "pointer" }}
        >
          Antigravity
        </div>
        <div style={{ display: "flex", gap: "15px" }}>
          {view !== "dashboard" && (
            <button
              className="btn-outline"
              onClick={() => setView("dashboard")}
              style={{ padding: "8px 16px" }}
            >
              <Home size={18} style={{ marginRight: "8px" }} /> 대시보드
            </button>
          )}
          <button className="btn-outline">
            <Settings size={18} />
          </button>
        </div>
      </header>

      {renderContent()}
    </div>
  );
}

export default App;
