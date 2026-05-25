"use client";

import React, { useEffect, useState } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getRoot } from "lexical";
import { $isHeadingNode } from "@lexical/rich-text";
import styled from "styled-components";
import { List, ChevronUp, ChevronDown } from "lucide-react";

export default function TableOfContentsPlugin() {
  const [editor] = useLexicalComposerContext();
  const [headings, setHeadings] = useState([]);
  const [isOpen, setIsOpen] = useState(true);

  useEffect(() => {
    return editor.registerUpdateListener(({ editorState }) => {
      editorState.read(() => {
        const root = $getRoot();
        const headingNodes = [];
        
        const traverse = (node) => {
          if ($isHeadingNode(node)) {
            headingNodes.push({
              key: node.getKey(),
              text: node.getTextContent(),
              tag: node.getTag(), // "h1", "h2", etc.
            });
          }
          if (node.getChildren) {
            node.getChildren().forEach(traverse);
          }
        };
        
        traverse(root);
        setHeadings(headingNodes);
      });
    });
  }, [editor]);

  const scrollToNode = (key) => {
    editor.getEditorState().read(() => {
      const element = editor.getElementByKey(key);
      if (element) {
        // block: "start" 보다는 약간 여백을 두기 위해 center를 쓰거나 css scroll-margin-top 활용
        element.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  };

  if (headings.length === 0) return null;

  return (
    <TOCContainer $isOpen={isOpen} className="toc-panel">
      <TOCHeader onClick={() => setIsOpen(!isOpen)}>
        <List size={16} />
        <span style={{ fontWeight: 600, fontSize: "0.85rem" }}>문서 목차</span>
        <div style={{ marginLeft: "auto", display: "flex" }}>
          {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
      </TOCHeader>
      
      <TOCContent $isOpen={isOpen}>
        <div style={{ padding: "4px 0", background: "transparent", display: "flex", flexDirection: "column" }}>
          {headings.map((heading) => {
            const level = parseInt(heading.tag.replace("h", ""));
            // 들여쓰기 계산 (h1: 0, h2: 12px, h3: 24px ...)
            const paddingLeft = `${(level - 1) * 12 + 16}px`;
            
            return (
              <TOCItem
                key={heading.key}
                style={{ paddingLeft }}
                onClick={() => scrollToNode(heading.key)}
              >
                {heading.text || "(비어 있는 제목)"}
              </TOCItem>
            );
          })}
        </div>
      </TOCContent>
    </TOCContainer>
  );
}

const TOCContainer = styled.div`
  position: absolute;
  top: 80px;
  right: 24px;
  width: 240px;
  background: rgb(var(--mdui-color-surface-container-high));
  border: 1px solid rgb(var(--mdui-color-outline-variant));
  border-radius: 12px;
  box-shadow: var(--mdui-elevation-level2);
  z-index: 50;
  overflow: hidden;
  opacity: ${({ $isOpen }) => ($isOpen ? 1 : 0.6)};
  transition: all 0.2s ease-in-out;

  &:hover {
    opacity: 1;
    box-shadow: var(--mdui-elevation-level3);
  }
  
  @media print {
    display: none !important;
  }
`;

const TOCHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  cursor: pointer;
  background: rgb(var(--mdui-color-surface-container-highest));
  color: rgb(var(--mdui-color-on-surface));
  user-select: none;
  
  &:hover {
    background: rgb(var(--mdui-color-surface-container-highest));
    opacity: 0.9;
  }
`;

const TOCContent = styled.div`
  max-height: ${({ $isOpen }) => ($isOpen ? "400px" : "0px")};
  overflow-y: auto;
  transition: max-height 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  
  /* 스크롤바 커스텀 */
  &::-webkit-scrollbar {
    width: 4px;
  }
  &::-webkit-scrollbar-thumb {
    background: rgb(var(--mdui-color-outline-variant));
    border-radius: 4px;
  }
`;

const TOCItem = styled.div`
  padding: 6px 16px;
  font-size: 0.8rem;
  color: rgb(var(--mdui-color-on-surface-variant));
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background 0.15s, color 0.15s;

  &:hover {
    background: rgb(var(--mdui-color-primary-container));
    color: rgb(var(--mdui-color-on-primary-container));
  }
`;
