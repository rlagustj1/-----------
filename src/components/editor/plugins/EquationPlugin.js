"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  $getSelection,
  $isRangeSelection,
  $createParagraphNode,
  COMMAND_PRIORITY_EDITOR,
  createCommand,
} from "lexical";
import styled, { keyframes } from "styled-components";
import { X, Sigma, CheckCircle2, AlertCircle } from "lucide-react";
import { $createEquationNode } from "../nodes/EquationNode";

import katex from "katex";

// Export command so ToolbarPlugin can dispatch it
export const INSERT_EQUATION_COMMAND = createCommand("INSERT_EQUATION");

// Quick-access LaTeX symbol templates
const SYMBOL_PRESETS = [
  { label: "분수", latex: "\\frac{a}{b}", display: "a/b" },
  { label: "제곱근", latex: "\\sqrt{x}", display: "√x" },
  { label: "합계", latex: "\\sum_{i=1}^{n} x_i", display: "Σ" },
  { label: "적분", latex: "\\int_{a}^{b} f(x)\\,dx", display: "∫" },
  { label: "극한", latex: "\\lim_{x \\to \\infty} f(x)", display: "lim" },
  { label: "행렬", latex: "\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}", display: "[]" },
  { label: "이차방정식", latex: "x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}", display: "±" },
  { label: "편미분", latex: "\\frac{\\partial f}{\\partial x}", display: "∂" },
  { label: "지수", latex: "e^{i\\pi} + 1 = 0", display: "eπ" },
  { label: "벡터", latex: "\\vec{v} = \\langle a, b, c \\rangle", display: "→" },
  { label: "각도", latex: "\\theta, \\phi, \\alpha, \\beta", display: "θ" },
  { label: "무한대", latex: "\\infty", display: "∞" },
];

function EquationModal({ onClose, onInsert }) {
  const [latex, setLatex] = useState("");
  const [isBlock, setIsBlock] = useState(false);
  const [previewError, setPreviewError] = useState(false);
  const textareaRef = useRef(null);

  // Focus textarea on mount
  useEffect(() => {
    setTimeout(() => textareaRef.current?.focus(), 80);
  }, []);

  // Close on Escape
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        handleInsert();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [latex, isBlock]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleInsert = () => {
    if (!latex.trim()) return;
    onInsert(latex.trim(), !isBlock);
    onClose();
  };

  const applyPreset = (preset) => {
    setLatex((prev) => {
      const cur = textareaRef.current;
      if (cur) {
        const start = cur.selectionStart;
        const end = cur.selectionEnd;
        const next = prev.slice(0, start) + preset.latex + prev.slice(end);
        // Re-focus and set cursor after insert
        setTimeout(() => {
          cur.focus();
          cur.setSelectionRange(
            start + preset.latex.length,
            start + preset.latex.length
          );
        }, 0);
        return next;
      }
      return prev + preset.latex;
    });
  };

  // Validate preview rendering
  const renderPreview = () => {
    if (!latex.trim()) return null;
    try {
      const html = katex.renderToString(latex, {
        displayMode: isBlock,
        throwOnError: true,
        strict: false,
      });
      return <span dangerouslySetInnerHTML={{ __html: html }} />;
    } catch {
      setPreviewError(true);
      return (
        <span style={{ color: "rgb(var(--mdui-color-error))", fontFamily: "monospace" }}>
          {latex}
        </span>
      );
    }
  };

  return (
    <Overlay onClick={(e) => e.target === e.currentTarget && onClose()}>
      <Modal>
        {/* ── Header ── */}
        <ModalHeader>
          <HeaderLeft>
            <Sigma size={18} style={{ color: "var(--primary-color)" }} />
            <span>수식 삽입</span>
          </HeaderLeft>
          <CloseBtn onClick={onClose} title="닫기 (Esc)">
            <X size={18} />
          </CloseBtn>
        </ModalHeader>

        {/* ── Mode toggle ── */}
        <ModeRow>
          <ModeBtn $active={!isBlock} onClick={() => setIsBlock(false)}>
            인라인 수식 <code style={{ fontSize: "0.7rem" }}>$...$</code>
          </ModeBtn>
          <ModeBtn $active={isBlock} onClick={() => setIsBlock(true)}>
            블록 수식 <code style={{ fontSize: "0.7rem" }}>$$...$$</code>
          </ModeBtn>
        </ModeRow>

        {/* ── Quick presets ── */}
        <SectionLabel>빠른 삽입</SectionLabel>
        <PresetGrid>
          {SYMBOL_PRESETS.map((p) => (
            <PresetBtn key={p.label} onClick={() => applyPreset(p)} title={p.latex}>
              <span className="display">{p.display}</span>
              <span className="label">{p.label}</span>
            </PresetBtn>
          ))}
        </PresetGrid>

        {/* ── LaTeX Input ── */}
        <SectionLabel>LaTeX 입력</SectionLabel>
        <LatexTextarea
          ref={textareaRef}
          value={latex}
          onChange={(e) => {
            setLatex(e.target.value);
            setPreviewError(false);
          }}
          placeholder={
            isBlock
              ? "예: \\int_{a}^{b} f(x)\\,dx"
              : "예: E = mc^2"
          }
          rows={3}
          spellCheck={false}
        />

        {/* ── Live Preview ── */}
        <SectionLabel>
          미리보기
          {previewError && (
            <span style={{ color: "rgb(var(--mdui-color-error))", marginLeft: 6, fontSize: "0.75rem" }}>
              <AlertCircle size={12} style={{ verticalAlign: "middle", marginRight: 2 }} />
              구문 오류
            </span>
          )}
        </SectionLabel>
        <PreviewBox $hasError={previewError}>
          {latex.trim() ? (
            renderPreview()
          ) : (
            <PreviewPlaceholder>수식을 입력하면 여기서 미리볼 수 있습니다</PreviewPlaceholder>
          )}
        </PreviewBox>

        {/* ── Actions ── */}
        <ActionRow>
          <HintText>Ctrl+Enter로 삽입</HintText>
          <BtnGroup>
            <CancelBtn onClick={onClose}>취소</CancelBtn>
            <InsertBtn onClick={handleInsert} disabled={!latex.trim()}>
              <CheckCircle2 size={15} />
              삽입하기
            </InsertBtn>
          </BtnGroup>
        </ActionRow>
      </Modal>
    </Overlay>
  );
}

/* ─────────────────────────────────────────
   Plugin (registered inside LexicalComposer)
───────────────────────────────────────── */
export default function EquationPlugin() {
  const [editor] = useLexicalComposerContext();
  const [modalOpen, setModalOpen] = useState(false);

  // Listen for the command dispatched by the toolbar button
  useEffect(() => {
    return editor.registerCommand(
      INSERT_EQUATION_COMMAND,
      () => {
        setModalOpen(true);
        return true;
      },
      COMMAND_PRIORITY_EDITOR
    );
  }, [editor]);

  const handleInsert = useCallback(
    (latex, inline) => {
      editor.update(() => {
        const selection = $getSelection();
        const equationNode = $createEquationNode(latex, inline);

        if ($isRangeSelection(selection)) {
          if (inline) {
            selection.insertNodes([equationNode]);
          } else {
            // Block equations: insert in their own paragraph
            const para = $createParagraphNode();
            para.append(equationNode);
            selection.insertNodes([para]);
          }
        }
      });
    },
    [editor]
  );

  return modalOpen ? (
    <EquationModal
      onClose={() => setModalOpen(false)}
      onInsert={handleInsert}
    />
  ) : null;
}

/* ─────────────────────────────────────────
   Styled Components
───────────────────────────────────────── */
const fadeIn = keyframes`
  from { opacity: 0; transform: scale(0.96) translateY(6px); }
  to   { opacity: 1; transform: scale(1) translateY(0); }
`;

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
`;

const Modal = styled.div`
  background: #12121f;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 18px;
  padding: 24px;
  width: 100%;
  max-width: 540px;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.7);
  animation: ${fadeIn} 0.2s ease;
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-height: 90vh;
  overflow-y: auto;
`;

const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;

  span {
    font-size: 1rem;
    font-weight: 700;
    color: #ffffff;
  }
`;

const HeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const CloseBtn = styled.button`
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.4);
  cursor: pointer;
  padding: 4px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  transition: color 0.15s;
  &:hover { color: #fff; }
`;

const ModeRow = styled.div`
  display: flex;
  gap: 8px;
  background: rgba(255, 255, 255, 0.04);
  border-radius: 10px;
  padding: 4px;
`;

const ModeBtn = styled.button`
  flex: 1;
  padding: 7px 12px;
  border: none;
  border-radius: 8px;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.18s;
  background: ${(p) => (p.$active ? "rgba(0,210,255,0.15)" : "transparent")};
  color: ${(p) => (p.$active ? "var(--primary-color)" : "rgba(255,255,255,0.4)")};
  border: 1px solid ${(p) => (p.$active ? "rgba(0,210,255,0.3)" : "transparent")};

  code {
    opacity: 0.6;
    margin-left: 4px;
  }

  &:hover {
    color: var(--primary-color);
  }
`;

const SectionLabel = styled.div`
  font-size: 0.74rem;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.38);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  display: flex;
  align-items: center;
  margin-top: 2px;
`;

const PresetGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 6px;

  @media (max-width: 480px) {
    grid-template-columns: repeat(4, 1fr);
  }
`;

const PresetBtn = styled.button`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 8px 4px 6px;
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.03);
  cursor: pointer;
  transition: all 0.15s;
  gap: 3px;

  .display {
    font-size: 1rem;
    color: var(--primary-color);
    line-height: 1;
  }

  .label {
    font-size: 0.62rem;
    color: rgba(255, 255, 255, 0.38);
    white-space: nowrap;
  }

  &:hover {
    background: rgba(0, 210, 255, 0.08);
    border-color: rgba(0, 210, 255, 0.25);
    transform: translateY(-1px);
  }
`;

const LatexTextarea = styled.textarea`
  width: 100%;
  padding: 12px 14px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: #e0e0e0;
  font-family: "Fira Code", "Consolas", monospace;
  font-size: 0.88rem;
  line-height: 1.6;
  resize: vertical;
  outline: none;
  box-sizing: border-box;
  transition: border-color 0.18s;

  &:focus {
    border-color: rgba(0, 210, 255, 0.45);
    background: rgba(0, 210, 255, 0.04);
  }

  &::placeholder {
    color: rgba(255, 255, 255, 0.22);
    font-family: "Pretendard", sans-serif;
    font-size: 0.82rem;
  }
`;

const PreviewBox = styled.div`
  min-height: 60px;
  padding: 14px 16px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid ${(p) => (p.$hasError ? "rgba(var(--mdui-color-error), 0.4)" : "rgba(255,255,255,0.07)")};
  border-radius: 10px;
  color: #f0f0f0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow-x: auto;

  /* KaTeX overrides for dark theme */
  .katex {
    color: #f0f0f0;
    font-size: 1.1em;
  }
`;

const PreviewPlaceholder = styled.span`
  color: rgba(255, 255, 255, 0.2);
  font-size: 0.82rem;
  font-style: italic;
`;

const ActionRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 4px;
`;

const HintText = styled.span`
  font-size: 0.72rem;
  color: rgba(255, 255, 255, 0.25);
`;

const BtnGroup = styled.div`
  display: flex;
  gap: 8px;
`;

const CancelBtn = styled.button`
  padding: 9px 18px;
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  color: rgba(255, 255, 255, 0.55);
  font-size: 0.85rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s;
  &:hover {
    border-color: rgba(255,255,255,0.3);
    color: #fff;
  }
`;

const InsertBtn = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 9px 20px;
  background: linear-gradient(135deg, #00d2ff, #7b2ff7);
  border: none;
  border-radius: 10px;
  color: #fff;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.18s;
  box-shadow: 0 4px 14px rgba(0, 210, 255, 0.25);

  &:hover:not(:disabled) {
    filter: brightness(1.12);
    transform: translateY(-1px);
    box-shadow: 0 6px 20px rgba(0, 210, 255, 0.38);
  }

  &:disabled {
    opacity: 0.35;
    cursor: not-allowed;
    transform: none;
  }
`;
