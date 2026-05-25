"use client";

import React, { useState } from "react";
import katex from "katex";
import styled from "styled-components";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { EDIT_EQUATION_COMMAND } from "../plugins/EquationPlugin";
import { Edit2 } from "lucide-react";

export default function KatexRenderer({ equation, inline, nodeKey }) {
  const [editor] = useLexicalComposerContext();
  const [isHovered, setIsHovered] = useState(false);

  const handleDoubleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    editor.dispatchCommand(EDIT_EQUATION_COMMAND, nodeKey);
  };

  let html;
  try {
    html = katex.renderToString(equation, {
      displayMode: !inline,
      throwOnError: true,
      strict: false,
    });
  } catch (e) {
    console.error("KaTeX rendering error:", e);
    return (
      <ErrorContainer
        onDoubleClick={handleDoubleClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        title="수식을 더블클릭하여 편집하세요"
      >
        <span
          style={{
            color: "rgb(var(--mdui-color-error))",
            fontFamily: "monospace",
            fontSize: "0.85em",
          }}
        >
          {inline ? `$${equation}$` : `$$${equation}$$`}
        </span>
        {isHovered && (
          <EditBadge>
            <Edit2 size={10} /> 수식 수정
          </EditBadge>
        )}
      </ErrorContainer>
    );
  }

  return (
    <EquationContainer
      $inline={inline}
      onDoubleClick={handleDoubleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      title="수식을 더블클릭하여 편집하세요"
    >
      <span dangerouslySetInnerHTML={{ __html: html }} />
      {isHovered && (
        <EditBadge>
          <Edit2 size={10} /> 수식 편집
        </EditBadge>
      )}
    </EquationContainer>
  );
}

const EquationContainer = styled.span`
  display: ${(props) => (props.$inline ? "inline-flex" : "flex")};
  align-items: center;
  justify-content: center;
  position: relative;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 6px;
  padding: ${(props) => (props.$inline ? "2px 8px" : "12px 24px")};
  margin: ${(props) => (props.$inline ? "0 4px" : "12px 0")};
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  user-select: none;
  vertical-align: middle;

  &:hover {
    background: rgba(var(--mdui-color-primary), 0.08);
    border-color: rgba(var(--mdui-color-primary), 0.3);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
  }

  .katex {
    color: rgb(var(--mdui-color-on-surface));
    font-size: 1.05em;
  }
`;

const ErrorContainer = styled(EquationContainer)`
  background: transparent;
  border-color: transparent;

  &:hover {
    background: rgba(var(--mdui-color-error), 0.08);
    border-color: rgba(var(--mdui-color-error), 0.3);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
  }
`;

const EditBadge = styled.span`
  position: absolute;
  top: -10px;
  right: 6px;
  background: rgb(var(--mdui-color-primary));
  color: rgb(var(--mdui-color-on-primary));
  font-size: 0.65rem;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 4px;
  display: flex;
  align-items: center;
  gap: 4px;
  box-shadow: var(--mdui-elevation-level1);
  pointer-events: none;
  z-index: 10;
  font-family: inherit;
`;
