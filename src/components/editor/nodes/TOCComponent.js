"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getRoot, $getNodeByKey } from "lexical";
import { $isHeadingNode } from "@lexical/rich-text";
import { useLexicalNodeSelection } from "@lexical/react/useLexicalNodeSelection";
import styled from "styled-components";
import { RefreshCw, X } from "lucide-react";

export default function TOCComponent({ nodeKey }) {
  const [editor] = useLexicalComposerContext();
  const [headings, setHeadings] = useState([]);
  const [isSelected, setSelected, clearSelection] = useLexicalNodeSelection(nodeKey);
  const [isHovered, setIsHovered] = useState(false);

  const fetchHeadings = useCallback(() => {
    editor.getEditorState().read(() => {
      const root = $getRoot();
      const headingNodes = [];
      const traverse = (n) => {
        if ($isHeadingNode(n)) {
          headingNodes.push({
            key: n.getKey(),
            text: n.getTextContent(),
            tag: n.getTag(),
          });
        }
        if (n.getChildren) {
          n.getChildren().forEach(traverse);
        }
      };
      traverse(root);
      setHeadings(headingNodes);
    });
  }, [editor]);

  // Initial fetch
  useEffect(() => {
    fetchHeadings();
  }, [fetchHeadings]);

  const handleDelete = () => {
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if (node) {
        node.remove();
      }
    });
  };

  const scrollToNode = (key) => {
    editor.getEditorState().read(() => {
      const element = editor.getElementByKey(key);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  };

  const showControls = isSelected || isHovered;

  return (
    <Container
      $isSelected={isSelected}
      onClick={(e) => {
        e.stopPropagation();
        clearSelection();
        setSelected(true);
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      contentEditable={false}
    >
      <Controls $show={showControls}>
        <IconButton onClick={(e) => { e.stopPropagation(); fetchHeadings(); }} title="목차 업데이트">
          <RefreshCw size={14} />
        </IconButton>
        <IconButton onClick={(e) => { e.stopPropagation(); handleDelete(); }} title="목차 삭제">
          <X size={14} />
        </IconButton>
      </Controls>
      
      {headings.length === 0 ? (
        <EmptyState>문서에 제목이 없습니다. 제목을 작성하고 목차를 업데이트해보세요.</EmptyState>
      ) : (
        <TOCList>
          {headings.map((heading) => {
            const level = parseInt(heading.tag.replace("h", ""));
            const paddingLeft = `${(level - 1) * 20}px`;
            
            return (
              <TOCItem
                key={heading.key}
                style={{ paddingLeft }}
                onClick={() => scrollToNode(heading.key)}
              >
                <span className="text">{heading.text || "(비어 있는 제목)"}</span>
              </TOCItem>
            );
          })}
        </TOCList>
      )}
    </Container>
  );
}

const Container = styled.div`
  position: relative;
  background: transparent;
  border: 1px dashed ${({ $isSelected }) => 
    $isSelected ? "rgb(var(--mdui-color-primary))" : "transparent"};
  border-radius: 4px;
  margin: 16px 0;
  padding: 8px 12px;
  user-select: none;
  transition: border-color 0.2s;

  &:hover {
    border-color: ${({ $isSelected }) => 
      $isSelected ? "rgb(var(--mdui-color-primary))" : "rgb(var(--mdui-color-outline))"};
  }
`;

const Controls = styled.div`
  position: absolute;
  top: -16px;
  left: -16px;
  display: flex;
  gap: 2px;
  background: rgb(var(--mdui-color-surface-container-high));
  border: 1px solid rgb(var(--mdui-color-outline-variant));
  border-radius: 6px;
  padding: 4px;
  box-shadow: var(--mdui-elevation-level1);
  opacity: ${({ $show }) => ($show ? 1 : 0)};
  pointer-events: ${({ $show }) => ($show ? "auto" : "none")};
  transition: opacity 0.2s;
  z-index: 10;
`;

const IconButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 4px;
  border: none;
  background: transparent;
  color: rgb(var(--mdui-color-on-surface));
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: rgb(var(--mdui-color-surface-container-highest));
  }
`;

const EmptyState = styled.div`
  font-size: 11pt;
  color: rgb(var(--mdui-color-on-surface-variant));
  padding: 4px 0;
  font-style: italic;
`;

const TOCList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const TOCItem = styled.div`
  display: flex;
  align-items: center;
  font-size: 11pt;
  color: rgb(var(--mdui-color-on-surface-variant));
  cursor: pointer;
  line-height: 1.5;
  transition: color 0.15s;

  .text {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &:hover {
    color: rgb(var(--mdui-color-on-surface));
    text-decoration: underline;
  }
`;
