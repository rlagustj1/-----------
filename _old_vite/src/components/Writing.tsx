import { useState, useRef, Component, type ReactNode, useEffect } from "react";
import {
  Save,
  ChevronLeft,
  ChevronRight,
  Layout,
  FileJson,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { generateDraft } from "../services/gemini";
import "react-quill-new/dist/quill.snow.css";
import katex from "katex";
import "katex/dist/katex.min.css";

// Direct import for reliability
import ReactQuill from "react-quill-new";

// Import Styled Components
import {
  WritingWorkspace,
  AiGuideSidebar,
  GuideItem,
  EditorArea,
  EditorHeader,
  EditorContainer,
} from "../styles/WritingStyles";
import { SectionTitle } from "../styles/AppStyles";
import { ButtonPrimary, ButtonOutline } from "../styles/SharedStyles";

// Expose katex to window for ReactQuill
// @ts-expect-error - Global katex for Quill
window.katex = katex;

class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: "" };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error: error.toString() };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("Editor Error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: "20px", color: "#ff6b6b", textAlign: "center" }}>
          <AlertCircle
            size={32}
            style={{ display: "block", margin: "0 auto 10px" }}
          />
          <h3>에디터를 불러오는 중 오류가 발생했습니다.</h3>
          <p style={{ fontSize: "0.9rem", opacity: 0.8 }}>{this.state.error}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

interface WritingProps {
  persona: string;
  selectedTopic: any;
  draft: any;
  setDraft: (draft: any) => void;
  onSave: (title: string, content: string) => void;
  initialContent?: string;
}

export default function Writing({
  persona,
  selectedTopic,
  draft,
  setDraft,
  onSave,
  initialContent,
}: WritingProps) {
  const [showSidebar, setShowSidebar] = useState(true);
  const [content, setContent] = useState(initialContent || "");
  const [title, setTitle] = useState(selectedTopic?.title || "");
  const [loading, setLoading] = useState(false);
  const quillRef = useRef<any>(null);

  useEffect(() => {
    setTitle(selectedTopic?.title || "");
  }, [selectedTopic]);

  const handleRegenerateDraft = async () => {
    if (!title) return;
    setLoading(true);
    const result = await generateDraft(title, persona);
    setDraft(result);
    setLoading(false);
  };

  const handleSave = () => {
    onSave(title || "제목 없는 문서", content);
  };

  // Keyboard shortcut for saving (Ctrl+S / Cmd+S)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        handleSave();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [title, content]); // Dependencies for handleSave closure call

  const modules = {
    toolbar: [
      [{ header: [1, 2, 3, false] }],
      ["bold", "italic", "underline", "strike"],
      [{ align: [] }],
      [{ list: "ordered" }, { list: "bullet" }],
      ["link", "image", "formula"],
      ["clean"],
    ],
  };

  const formats = [
    "header",
    "bold",
    "italic",
    "underline",
    "strike",
    "align",
    "list",
    "bullet",
    "link",
    "image",
    "formula",
  ];

  return (
    <WritingWorkspace>
      {/* Left Sidebar: AI Guide */}
      <AiGuideSidebar isOpen={showSidebar}>
        <div className="inner">
          <SectionTitle style={{ fontSize: "1.1rem" }}>
            <Layout size={20} style={{ color: "var(--primary-color)" }} />
            AI 전개 가이드
          </SectionTitle>

          <div className="guide-content">
            {!draft && !loading && (
              <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
                자료 찾기 페이지에서 주제를 선정하고 가이드를 생성하세요.
              </p>
            )}

            {loading ? (
              <div style={{ textAlign: "center", padding: "40px" }}>
                <Loader2
                  className="animate-spin"
                  size={32}
                  style={{ margin: "0 auto" }}
                />
                <p style={{ marginTop: "10px" }}>가이드 생성 중...</p>
              </div>
            ) : (
              draft?.outline?.map((item: any, idx: number) => (
                <GuideItem key={idx}>
                  <strong>{item.h}</strong>
                  <p>{item.p}</p>
                </GuideItem>
              ))
            )}
          </div>

          <ButtonOutline
            style={{ marginTop: "20px", width: "100%", fontSize: "0.9rem" }}
            onClick={handleRegenerateDraft}
            disabled={loading || !title}
          >
            <FileJson size={16} /> 가이드 다시 생성하기
          </ButtonOutline>
        </div>
      </AiGuideSidebar>

      {/* Main Editor Area */}
      <EditorArea>
        <EditorHeader>
          <div className="left">
            <ButtonOutline
              style={{ padding: "8px", borderRadius: "8px" }}
              onClick={() => setShowSidebar(!showSidebar)}
            >
              {showSidebar ? (
                <ChevronLeft size={20} />
              ) : (
                <ChevronRight size={20} />
              )}
            </ButtonOutline>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="제목을 입력하세요"
            />
          </div>
          <div style={{ display: "flex", gap: "12px" }}>
            <ButtonPrimary onClick={handleSave}>
              <Save size={18} /> History로 저장
            </ButtonPrimary>
          </div>
        </EditorHeader>

        <EditorContainer>
          <ErrorBoundary>
            <ReactQuill
              ref={quillRef}
              theme="snow"
              value={content}
              onChange={setContent}
              modules={modules}
              formats={formats}
              placeholder="보고서를 작성하세요... (툴바의 수식 버튼을 눌러 LaTeX 수식을 입력할 수 있습니다)"
              style={{
                height: "calc(100% - 42px)",
                display: "flex",
                flexDirection: "column",
              }}
            />
          </ErrorBoundary>
        </EditorContainer>
      </EditorArea>
    </WritingWorkspace>
  );
}
