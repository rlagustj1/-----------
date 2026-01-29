import { useState, useRef, Component, type ReactNode, useEffect } from 'react'
import { Save, ChevronLeft, ChevronRight, Layout, FileJson, Loader2, AlertCircle } from 'lucide-react'
import { generateDraft } from '../services/gemini'
import 'react-quill-new/dist/quill.snow.css'
import katex from 'katex'
import 'katex/dist/katex.min.css'

// Direct import for reliability
import ReactQuill from 'react-quill-new';

// Expose katex to window for ReactQuill
// @ts-ignore
window.katex = katex;

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean, error: string }> {
    constructor(props: any) {
        super(props);
        this.state = { hasError: false, error: '' };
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
                <div style={{ padding: '20px', color: '#ff6b6b', textAlign: 'center' }}>
                    <AlertCircle size={32} style={{ display: 'block', margin: '0 auto 10px' }} />
                    <h3>에디터를 불러오는 중 오류가 발생했습니다.</h3>
                    <p style={{ fontSize: '0.9rem', opacity: 0.8 }}>{this.state.error}</p>
                </div>
            )
        }
        return this.props.children;
    }
}

interface WritingProps {
    persona: string
    selectedTopic: any
    draft: any
    setDraft: (draft: any) => void
    onSave: (title: string, content: string) => void
    initialContent?: string
}

export default function Writing({ persona, selectedTopic, draft, setDraft, onSave, initialContent }: WritingProps) {
    const [showSidebar, setShowSidebar] = useState(true)
    const [content, setContent] = useState(initialContent || '')
    const [title, setTitle] = useState(selectedTopic?.title || '')
    const [loading, setLoading] = useState(false)
    const quillRef = useRef<any>(null)

    useEffect(() => {
        setTitle(selectedTopic?.title || '')
    }, [selectedTopic])

    const handleRegenerateDraft = async () => {
        if (!title) return
        setLoading(true)
        const result = await generateDraft(title, persona)
        setDraft(result)
        setLoading(false)
    }

    const handleSave = () => {
        onSave(title || '제목 없는 문서', content)
    }

    // Keyboard shortcut for saving (Ctrl+S / Cmd+S)
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault()
                handleSave()
            }
        }

        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [title, content]) // Dependencies for handleSave closure call

    const modules = {
        toolbar: [
            [{ 'header': [1, 2, 3, false] }],
            ['bold', 'italic', 'underline', 'strike'],
            [{ 'align': [] }],
            [{ 'list': 'ordered' }, { 'list': 'bullet' }],
            ['link', 'image', 'formula'],
            ['clean']
        ]
    }

    const formats = [
        'header',
        'bold', 'italic', 'underline', 'strike',
        'align', 'list', 'bullet',
        'link', 'image', 'formula'
    ]

    return (
        <div className="writing-workspace" style={{ display: 'flex', height: 'calc(100vh - 180px)', margin: '-20px' }}>
            {/* Left Sidebar: AI Guide */}
            <aside className={`ai-guide-sidebar ${showSidebar ? 'open' : 'closed'}`}
                style={{
                    width: showSidebar ? '350px' : '0',
                    overflow: 'hidden',
                    transition: '0.3s',
                    borderRight: showSidebar ? '1px solid var(--surface-border)' : 'none',
                    background: 'rgba(255, 255, 255, 0.02)',
                    backdropFilter: 'blur(10px)',
                    display: 'flex',
                    flexDirection: 'column'
                }}>
                <div style={{ padding: '25px', width: '350px', flex: 1, overflowY: 'auto' }}>
                    <h2 className="section-title" style={{ fontSize: '1.1rem' }}>
                        <Layout size={20} style={{ color: 'var(--primary-color)' }} />
                        AI 전개 가이드
                    </h2>

                    <div className="guide-content" style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginTop: '20px' }}>
                        {!draft && !loading && (
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>자료 찾기 페이지에서 주제를 선정하고 가이드를 생성하세요.</p>
                        )}

                        {loading ? (
                            <div style={{ textAlign: 'center', padding: '40px' }}>
                                <Loader2 className="animate-spin" size={32} style={{ margin: '0 auto' }} />
                                <p style={{ marginTop: '10px' }}>가이드 생성 중...</p>
                            </div>
                        ) : (
                            draft?.outline?.map((item: any, idx: number) => (
                                <div key={idx} className="glass-card" style={{ padding: '15px', fontSize: '0.9rem' }}>
                                    <strong style={{ display: 'block', marginBottom: '8px', color: 'var(--primary-color)' }}>{item.h}</strong>
                                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', lineHeight: '1.4' }}>{item.p}</p>
                                </div>
                            ))
                        )}
                    </div>

                    <button
                        className="btn-outline"
                        style={{ marginTop: '20px', width: '100%', fontSize: '0.9rem' }}
                        onClick={handleRegenerateDraft}
                        disabled={loading || !title}
                    >
                        <FileJson size={16} /> 가이드 다시 생성하기
                    </button>
                </div>
            </aside>

            {/* Main Editor Area */}
            <main style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '0 40px' }}>
                <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '15px', flex: 1 }}>
                        <button
                            className="btn-outline"
                            style={{ padding: '8px', borderRadius: '8px' }}
                            onClick={() => setShowSidebar(!showSidebar)}
                        >
                            {showSidebar ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
                        </button>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="제목을 입력하세요"
                            style={{
                                fontSize: '1.4rem',
                                background: 'transparent',
                                border: 'none',
                                color: 'white',
                                fontWeight: 'bold',
                                width: '100%',
                                outline: 'none'
                            }}
                        />
                    </div>
                    <div style={{ display: 'flex', gap: '12px' }}>
                        <button className="btn-primary" onClick={handleSave}>
                            <Save size={18} /> History로 저장
                        </button>
                    </div>
                </header>

                <div className="editor-container glass-card" style={{ flex: 1, marginBottom: '40px', padding: '20px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                    <style>{`
                        .ql-container { font-family: 'Outfit', sans-serif; font-size: 1.1rem; border: none !important; }
                        .ql-toolbar { border: none !important; border-bottom: 1px solid rgba(255,255,255,0.1) !important; }
                        .ql-editor { color: white; min-height: 200px; }
                        .ql-toolbar button { color: rgba(255,255,255,0.7) !important; }
                        .ql-toolbar button:hover { color: var(--primary-color) !important; }
                        .ql-toolbar button.ql-active { color: var(--primary-color) !important; }
                        .ql-picker { color: rgba(255,255,255,0.7) !important; }
                     `}</style>
                    <ErrorBoundary>
                        <ReactQuill
                            ref={quillRef}
                            theme="snow"
                            value={content}
                            onChange={setContent}
                            modules={modules}
                            formats={formats}
                            placeholder="보고서를 작성하세요... (툴바의 수식 버튼을 눌러 LaTeX 수식을 입력할 수 있습니다)"
                            style={{ height: 'calc(100% - 42px)', display: 'flex', flexDirection: 'column' }}
                        />
                    </ErrorBoundary>
                </div>
            </main>
        </div>
    )
}
