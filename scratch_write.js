const fs = require('fs');
const path = require('path');

const code = `"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  $getSelection,
  $isRangeSelection,
  $createParagraphNode,
  $getNodeByKey,
  COMMAND_PRIORITY_EDITOR,
  createCommand,
} from "lexical";
import styled from "styled-components";
import { AlertCircle } from "lucide-react";
import { $createEquationNode, $isEquationNode } from "../nodes/EquationNode";

import katex from "katex";

// Export command so ToolbarPlugin can dispatch it
export const INSERT_EQUATION_COMMAND = createCommand("INSERT_EQUATION");
export const EDIT_EQUATION_COMMAND = createCommand("EDIT_EQUATION");

// Quick-access LaTeX symbol templates
const SYMBOL_PRESETS = [
  { label: "분수", latex: "\\\\frac{a}{b}", display: "a/b" },
  { label: "제곱근", latex: "\\\\sqrt{x}", display: "√x" },
  { label: "합계", latex: "\\\\sum_{i=1}^{n} x_i", display: "Σ" },
  { label: "적분", latex: "\\\\int_{a}^{b} f(x)\\\\,dx", display: "∫" },
  { label: "극한", latex: "\\\\lim_{x \\\\to \\\\infty} f(x)", display: "lim" },
  { label: "행렬", latex: "\\\\begin{pmatrix} a & b \\\\\\\\ c & d \\\\end{pmatrix}", display: "[]" },
  { label: "이차방정식", latex: "x = \\\\frac{-b \\\\pm \\\\sqrt{b^2-4ac}}{2a}", display: "±" },
  { label: "편미분", latex: "\\\\frac{\\\\partial f}{\\\\partial x}", display: "∂" },
  { label: "지수", latex: "e^{i\\\\pi} + 1 = 0", display: "eπ" },
  { label: "벡터", latex: "\\\\vec{v} = \\\\langle a, b, c \\\\rangle", display: "→" },
  { label: "각도", latex: "\\\\theta, \\\\phi, \\\\alpha, \\\\beta", display: "θ" },
  { label: "무한대", latex: "\\\\infty", display: "∞" },
];

function EquationModal({ onClose, onInsert, initialLatex = "", initialInline = true, isEditing = false }) {
  const [latex, setLatex] = useState(initialLatex);
  const [isBlock, setIsBlock] = useState(!initialInline);
  const textareaRef = useRef(null);
  const dialogRef = useRef(null);

  const handleInsert = () => {
    if (!latex.trim()) return;
    onInsert(latex.trim(), !isBlock);
    onClose();
  };

  // Bind mdui-dialog close event to React onClose state
  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    const handleClose = () => {
      onClose();
    };

    dialogEl.addEventListener("close", handleClose);
    return () => {
      dialogEl.removeEventListener("close", handleClose);
    };
  }, [onClose]);

  // Focus text-field on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      textareaRef.current?.focus();
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  // Save on Ctrl+Enter
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        handleInsert();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [latex, isBlock]); // eslint-disable-line react-hooks/exhaustive-deps

  const applyPreset = (preset) => {
    setLatex((prev) => {
      const cur = textareaRef.current;
      if (cur) {
        // Safe navigation to Shadow DOM's inner textarea/input
        const textareaEl = cur.shadowRoot?.querySelector("textarea") || cur.shadowRoot?.querySelector("input") || cur;
        const start = textareaEl.selectionStart ?? prev.length;
        const end = textareaEl.selectionEnd ?? prev.length;
        const next = prev.slice(0, start) + preset.latex + prev.slice(end);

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

  let previewHtml = null;
  let hasError = false;
  if (latex.trim()) {
    try {
      previewHtml = katex.renderToString(latex, {
        displayMode: isBlock,
        throwOnError: true,
        strict: false,
      });
    } catch {
      hasError = true;
    }
  }

  return (
    <mdui-dialog
      ref={dialogRef}
      open
      close-on-esc
      close-on-overlay-click
      headline={isEditing ? "수식 수정" : "수식 삽입"}
      style={{
        "--shape-corner": "var(--mdui-shape-corner-extra-large, 28px)",
      }}
    >
      {/* Headline icon using custom slot */}
      <mdui-icon slot="icon" name="functions" style={{ color: "rgb(var(--mdui-color-primary))" }}></mdui-icon>

      {/* Main Form Fields */}
      <div style={{ display: "flex", flexDirection: "column", gap: "16px", marginTop: "8px" }}>
        
        {/* Mode Toggle (Segmented Button Group) */}
        <mdui-segmented-button-group
          value={isBlock ? "block" : "inline"}
          onInput={(e) => setIsBlock(e.target.value === "block")}
          style={{ width: "100%" }}
        >
          <mdui-segmented-button value="inline">인라인 수식 ($...$)</mdui-segmented-button>
          <mdui-segmented-button value="block">블록 수식 ($$...$$)</mdui-segmented-button>
        </mdui-segmented-button-group>

        {/* Quick Presets Grid */}
        <div>
          <SectionLabel style={{ marginBottom: "8px" }}>빠른 삽입</SectionLabel>
          <PresetGrid>
            {SYMBOL_PRESETS.map((p) => (
              <PresetCard key={p.label} onClick={() => applyPreset(p)} title={p.latex}>
                <span className="display">{p.display}</span>
                <span className="label">{p.label}</span>
              </PresetCard>
            ))}
          </PresetGrid>
        </div>

        {/* LaTeX Code Field (mdui-text-field) */}
        <div>
          <mdui-text-field
            ref={textareaRef}
            variant="outlined"
            label="LaTeX 수식 입력"
            rows="3"
            value={latex}
            onInput={(e) => setLatex(e.target.value)}
            placeholder={
              isBlock
                ? "예: \\\\int_{a}^{b} f(x)\\\\,dx"
                : "예: E = mc^2"
            }
            style={{ width: "100%" }}
            spellCheck={false}
          ></mdui-text-field>
        </div>

        {/* Real-time Render Preview */}
        <div>
          <SectionLabel style={{ marginBottom: "8px" }}>
            미리보기
            {hasError && (
              <span style={{ color: "rgb(var(--mdui-color-error))", marginLeft: 6, fontSize: "0.75rem", display: "inline-flex", alignItems: "center", gap: "2px" }}>
                <AlertCircle size={12} />
                구문 오류
              </span>
            )}
          </SectionLabel>
          <PreviewBox $hasError={hasError}>
            {latex.trim() ? (
              hasError ? (
                <span style={{ color: "rgb(var(--mdui-color-error))", fontFamily: "monospace" }}>
                  {latex}
                </span>
              ) : (
                <span dangerouslySetInnerHTML={{ __html: previewHtml }} />
              )
            ) : (
              <PreviewPlaceholder>수식을 입력하면 여기서 미리볼 수 있습니다</PreviewPlaceholder>
            )}
          </PreviewBox>
        </div>

        {/* Action Hint text */}
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <HintText>Ctrl+Enter로 즉시 {isEditing ? "수정" : "삽입"}</HintText>
        </div>
      </div>

      {/* Action Buttons slot inside dialog */}
      <mdui-button slot="action" variant="text" onClick={onClose}>취소</mdui-button>
      <mdui-button
        slot="action"
        variant="filled"
        onClick={handleInsert}
        disabled={!latex.trim() ? true : undefined}
      >
        {isEditing ? "수정하기" : "삽입하기"}
      </mdui-button>
    </mdui-dialog>
  );
}

/* ─────────────────────────────────────────
   Plugin (registered inside LexicalComposer)
   ───────────────────────────────────────── */
export default function EquationPlugin() {
  const [editor] = useLexicalComposerContext();
  const [modalOpen, setModalOpen] = useState(false);
  const [editNodeKey, setEditNodeKey] = useState(null);
  const [initialLatex, setInitialLatex] = useState("");
  const [initialInline, setInitialInline] = useState(true);

  // Listen for the commands dispatched by the toolbar button or KatexRenderer
  useEffect(() => {
    const unregisterInsert = editor.registerCommand(
      INSERT_EQUATION_COMMAND,
      () => {
        setEditNodeKey(null);
        setInitialLatex("");
        setInitialInline(true);
        setModalOpen(true);
        return true;
      },
      COMMAND_PRIORITY_EDITOR
    );

    const unregisterEdit = editor.registerCommand(
      EDIT_EQUATION_COMMAND,
      (nodeKey) => {
        editor.getEditorState().read(() => {
          const node = $getNodeByKey(nodeKey);
          if ($isEquationNode(node)) {
            setEditNodeKey(nodeKey);
            setInitialLatex(node.getEquation());
            setInitialInline(node.isInline());
            setModalOpen(true);
          }
        });
        return true;
      },
      COMMAND_PRIORITY_EDITOR
    );

    return () => {
      unregisterInsert();
      unregisterEdit();
    };
  }, [editor]);

  const handleInsertOrUpdate = useCallback(
    (latex, inline) => {
      editor.update(() => {
        if (editNodeKey) {
          const node = $getNodeByKey(editNodeKey);
          if ($isEquationNode(node)) {
            node.setEquation(latex);
            node.setInline(inline);
          }
        } else {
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
        }
      });
    },
    [editor, editNodeKey]
  );

  return modalOpen ? (
    <EquationModal
      onClose={() => setModalOpen(false)}
      onInsert={handleInsertOrUpdate}
      initialLatex={initialLatex}
      initialInline={initialInline}
      isEditing={!!editNodeKey}
    />
  ) : null;
}

/* ─────────────────────────────────────────
   Styled Components
   ───────────────────────────────────────── */
const SectionLabel = styled.div\`
  font-size: 0.74rem;
  font-weight: 600;
  color: rgb(var(--mdui-color-on-surface-variant));
  opacity: 0.7;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  display: flex;
  align-items: center;
  margin-top: 2px;
\`;

const PresetGrid = styled.div\`
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 6px;

  @media (max-width: 480px) {
    grid-template-columns: repeat(4, 1fr);
  }
\`;

const PresetCard = styled.div\`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 8px 4px 6px;
  border: 1px solid var(--mdui-color-outline-variant);
  border-radius: 10px;
  background: rgb(var(--mdui-color-surface-container-lowest));
  cursor: pointer;
  transition: all 0.15s;
  gap: 3px;

  .display {
    font-size: 1rem;
    color: rgb(var(--mdui-color-primary));
    line-height: 1;
  }

  .label {
    font-size: 0.62rem;
    color: rgb(var(--mdui-color-on-surface-variant));
    white-space: nowrap;
  }

  &:hover {
    background: rgba(var(--mdui-color-primary), 0.08);
    border-color: rgb(var(--mdui-color-primary));
    transform: translateY(-1px);
  }
\`;

const PreviewBox = styled.div\`
  min-height: 60px;
  padding: 14px 16px;
  background: rgb(var(--mdui-color-surface-container-lowest));
  border: 1px solid \${(p) => (p.$hasError ? "rgb(var(--mdui-color-error))" : "var(--mdui-color-outline-variant)")};
  border-radius: 10px;
  color: rgb(var(--mdui-color-on-surface));
  display: flex;
  align-items: center;
  justify-content: center;
  overflow-x: auto;

  /* KaTeX overrides */
  .katex {
    color: rgb(var(--mdui-color-on-surface));
    font-size: 1.1em;
  }
\`;

const PreviewPlaceholder = styled.span\`
  color: rgb(var(--mdui-color-on-surface-variant));
  opacity: 0.5;
  font-size: 0.82rem;
  font-style: italic;
\`;

const HintText = styled.span\`
  font-size: 0.72rem;
  color: rgb(var(--mdui-color-on-surface-variant));
  opacity: 0.6;
\`;`;

const targetPath = path.join(__dirname, 'src', 'components', 'editor', 'plugins', 'EquationPlugin.js');
fs.writeFileSync(targetPath, code, 'utf8');
console.log("SUCCESSFULLY OVERWRITTEN");
