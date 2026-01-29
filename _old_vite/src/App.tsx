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
  Sun,
  Moon,
} from "lucide-react";
import { ThemeProvider } from "styled-components";
import GlobalStyle from "./styles/GlobalStyle";
import { lightTheme, darkTheme } from "./styles/Theme";

// Import Styled Components
import {
  DashboardContainer,
  DashboardHeader,
  Brand,
  ActionGrid,
  ActionCard,
  SectionTitle,
  HistoryGrid,
  HistoryCard,
  PersonaConfig,
  ConfigInput,
} from "./styles/AppStyles";
import { ButtonPrimary, ButtonOutline } from "./styles/SharedStyles";

// Import Components
import Research from "./components/Research";
import Writing from "./components/Writing";
import Feedback from "./components/Feedback";

function App() {
  const [view, setView] = useState("dashboard");
  const [persona, setPersona] = useState("");
  const [themeMode, setThemeMode] = useState<"light" | "dark">(() => {
    const saved = localStorage.getItem("theme");
    return (saved as "light" | "dark") || "dark";
  });

  const toggleTheme = () => {
    const nextTheme = themeMode === "light" ? "dark" : "light";
    setThemeMode(nextTheme);
    localStorage.setItem("theme", nextTheme);
  };

  const theme = themeMode === "light" ? lightTheme : darkTheme;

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
            <ActionGrid>
              <ActionCard onClick={() => handleStartWriting()}>
                <div className="icon" style={{ color: "#00d2ff" }}>
                  <Plus size={32} />
                </div>
                <h3>새 노트 작성</h3>
                <p>빈 문서에서 바로 집필을 시작하세요.</p>
              </ActionCard>

              <ActionCard onClick={() => setView("search")}>
                <div className="icon" style={{ color: "#9d50bb" }}>
                  <Search size={32} />
                </div>
                <h3>자료 찾기</h3>
                <p>Gemini AI로 보고서 주제를 추천받고 자료를 수집하세요.</p>
              </ActionCard>

              <ActionCard onClick={() => setView("feedback")}>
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
                  <HistoryCard
                    key={idx}
                    onClick={() => handleOpenDocument(item)}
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
                  </HistoryCard>
                ))}
                <HistoryCard dashed>
                  <span style={{ color: "var(--text-secondary)" }}>
                    모두 보기
                  </span>
                </HistoryCard>
              </HistoryGrid>
            </section>

            <PersonaConfig>
              <SectionTitle>
                <Sparkles size={20} style={{ color: "#ffbd39" }} />
                AI Persona Customizing
              </SectionTitle>
              <p style={{ color: "var(--text-secondary)" }}>
                AI에게 당신의 글쓰기 스타일이나 특정 과목의 요구사항을
                학습시키세요.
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
                <ButtonPrimary>설정 저장</ButtonPrimary>
              </div>
            </PersonaConfig>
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
    <ThemeProvider theme={theme}>
      <GlobalStyle />

      <DashboardContainer>
        <DashboardHeader>
          <Brand onClick={() => setView("dashboard")}>Antigravity</Brand>
          <div style={{ display: "flex", gap: "10px" }}>
            {view !== "dashboard" && (
              <ButtonOutline
                onClick={() => setView("dashboard")}
                style={{ padding: "8px 16px" }}
              >
                <Home size={18} style={{ marginRight: "8px" }} /> 대시보드
              </ButtonOutline>
            )}
            <ButtonOutline onClick={toggleTheme} style={{ padding: "12px" }}>
              {themeMode === "light" ? <Moon size={18} /> : <Sun size={18} />}
            </ButtonOutline>
            <ButtonOutline style={{ padding: "12px" }}>
              <Settings size={18} />
            </ButtonOutline>
          </div>
        </DashboardHeader>

        {renderContent()}
      </DashboardContainer>
    </ThemeProvider>
  );
}

export default App;
