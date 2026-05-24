"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useImperativeHandle,
  forwardRef,
} from "react";
import {
  $getSelection,
  $isRangeSelection,
  $createTextNode,
  $createParagraphNode,
} from "lexical";

import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { LinkPlugin } from "@lexical/react/LexicalLinkPlugin";
import { MarkdownShortcutPlugin } from "@lexical/react/LexicalMarkdownShortcutPlugin";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { TRANSFORMERS } from "@lexical/markdown";
import { ListNode, ListItemNode } from "@lexical/list";
import { LinkNode, AutoLinkNode } from "@lexical/link";
import { CodeNode, CodeHighlightNode } from "@lexical/code";
import { TableNode, TableCellNode, TableRowNode } from "@lexical/table";
import { HeadingNode, QuoteNode } from "@lexical/rich-text";
import { $generateHtmlFromNodes, $generateNodesFromDOM } from "@lexical/html";
import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
} from "@lexical/markdown";
import { $getRoot, $insertNodes } from "lexical";

import styled from "styled-components";
import ToolbarPlugin from "./plugins/ToolbarPlugin";
import PaginationPlugin from "./plugins/PaginationPlugin";
import WordUpgradePlugin from "./plugins/WordUpgradePlugin";
import EquationPlugin from "./plugins/EquationPlugin";
import { PageBreakNode } from "./nodes/PageBreakNode";
import { EquationNode } from "./nodes/EquationNode";
import { ImageNode } from "./nodes/ImageNode";
import { MarkNode } from "./nodes/MarkNode";
import ImagePlugin from "./plugins/ImagePlugin";
import CommentPlugin, { REMOVE_COMMENT_COMMAND } from "./plugins/CommentPlugin";

const theme = {
  ltr: "ltr",
  rtl: "rtl",
  placeholder: "editor-placeholder",
  paragraph: "editor-paragraph",
  quote: "editor-quote",
  heading: {
    h1: "editor-heading-h1",
    h2: "editor-heading-h2",
    h3: "editor-heading-h3",
    h4: "editor-heading-h4",
    h5: "editor-heading-h5",
  },
  list: {
    nested: {
      listitem: "editor-nested-listitem",
    },
    ol: "editor-list-ol",
    ul: "editor-list-ul",
    listitem: "editor-listitem",
  },
  link: "editor-link",
  text: {
    bold: "editor-text-bold",
    italic: "editor-text-italic",
    underline: "editor-text-underline",
    strikethrough: "editor-text-strikethrough",
    code: "editor-text-code",
  },
};

// Helper component to handle initial value
function InitialValuePlugin({ value }) {
  const [editor] = useLexicalComposerContext();
  const hasInitialized = useRef(false);

  useEffect(() => {
    if (hasInitialized.current || !value) return;

    // 1순위: Lexical JSON editorState (수식 노드 등 모든 커스텀 노드 포함)
    if (value.startsWith('{"root"')) {
      try {
        const parsed = editor.parseEditorState(value);
        editor.setEditorState(parsed); // update() 밖에서 호출해야 함
        hasInitialized.current = true;
        return;
      } catch (e) {
        console.warn("JSON editorState parse failed, falling back", e);
      }
    }

    // 2순위: 기존 HTML / 마크다운 데이터
    editor.update(() => {
      const isHtml = /<[a-z][\s\S]*>/i.test(value);
      if (isHtml) {
        const parser = new DOMParser();
        const dom = parser.parseFromString(value, "text/html");
        const nodes = $generateNodesFromDOM(editor, dom);
        $getRoot().clear();
        $insertNodes(nodes);
      } else {
        $getRoot().clear();
        $convertFromMarkdownString(value, TRANSFORMERS);
      }
    });
    hasInitialized.current = true;
  }, [editor, value]);

  return null;
}


// EditorCapturePlugin을 컴포넌트 외부에 정의하여 불필요한 리마운트 방지
function EditorCapturePlugin({ onCapture }) {
  const [editor] = useLexicalComposerContext();
  useEffect(() => {
    onCapture(editor);
  }, [editor, onCapture]);
  return null;
}

// Plugin to expose editor to parent via ref
const LexicalEditor = forwardRef(function LexicalEditor(
  {
    value,
    onChange,
    placeholder,
    // 주석 시스템 props
    onAddComment,
    onRemoveComment,
    onSelectionChange,
    onActiveCommentChange,
  },
  ref,
) {
  const [editorInstance, setEditorInstance] = useState(null);

  const initialConfig = {
    namespace: "MyEditor",
    theme,
    onError: (error) => {
      console.error(error);
    },
    nodes: [
      ListNode,
      ListItemNode,
      LinkNode,
      AutoLinkNode,
      CodeNode,
      CodeHighlightNode,
      TableNode,
      TableCellNode,
      TableRowNode,
      HeadingNode,
      QuoteNode,
      PageBreakNode,
      EquationNode,
      ImageNode,
      MarkNode,
    ],
  };

  const handleEditorCapture = React.useCallback((editor) => {
    setEditorInstance(editor);
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      insertText: (text) => {
        if (editorInstance) {
          editorInstance.update(() => {
            const selection = $getSelection();
            if ($isRangeSelection(selection)) {
              selection.insertText(text);
            } else {
              const root = $getRoot();
              const p = $createParagraphNode();
              p.append($createTextNode(text));
              root.append(p);
            }
          });
        }
      },
      replaceText: (original, replacement) => {
        if (editorInstance) {
          editorInstance.update(() => {
            const root = $getRoot();
            const textNodes = root.getAllTextNodes();
            for (const node of textNodes) {
              const textContent = node.getTextContent();
              if (textContent.includes(original)) {
                const newText = textContent.replace(original, replacement);
                node.setTextContent(newText);
                return;
              }
            }
          });
        }
      },
      highlightAndScrollToText: (targetText) => {
        if (!editorInstance || !targetText) return;

        const cleanTarget = targetText.trim();
        // 분절된 마크다운을 대비하기 위해 검색 단어를 8글자로 짧게 잡아 선두 부분을 찾습니다.
        const searchStr =
          cleanTarget.length > 8 ? cleanTarget.substring(0, 8) : cleanTarget;
        if (!searchStr) return;

        editorInstance.update(() => {
          const root = $getRoot();
          const textNodes = root.getAllTextNodes();

          let foundNode = null;
          let foundIndex = -1;

          for (const node of textNodes) {
            const textContent = node.getTextContent();
            let index = textContent.indexOf(cleanTarget);

            if (index !== -1) {
              foundNode = node;
              foundIndex = index;
              break;
            }

            // 전체 일치 실패 시 선두 부분(8자) 검색
            index = textContent.indexOf(searchStr);
            if (index !== -1) {
              foundNode = node;
              foundIndex = index;
              break;
            }
          }

          if (foundNode && foundIndex !== -1) {
            const textContent = foundNode.getTextContent();
            let selectLength = cleanTarget.length;
            if (foundIndex + selectLength > textContent.length) {
              selectLength = textContent.length - foundIndex;
            }

            foundNode.select(foundIndex, foundIndex + selectLength);
            editorInstance.focus();

            setTimeout(() => {
              const domElement = editorInstance.getElementByKey(
                foundNode.getKey(),
              );
              if (domElement) {
                domElement.scrollIntoView({
                  behavior: "smooth",
                  block: "center",
                });
              } else {
                const parent = foundNode.getParent();
                if (parent) {
                  const parentDom = editorInstance.getElementByKey(
                    parent.getKey(),
                  );
                  if (parentDom) {
                    parentDom.scrollIntoView({
                      behavior: "smooth",
                      block: "center",
                    });
                  }
                }
              }
            }, 30);
          }
        });
      },
      // 주석 제거 — REMOVE_COMMENT_COMMAND 발동
      removeComment: (commentId) => {
        if (editorInstance) {
          editorInstance.dispatchCommand(REMOVE_COMMENT_COMMAND, commentId);
        }
      },
    }),
    [editorInstance],
  );

  return (
    <LexicalComposer initialConfig={initialConfig}>
      <EditorRoot>
        <ToolbarPlugin />
        <RichTextPlugin
          contentEditable={<StyledContentEditable />}
          placeholder={<div className="editor-placeholder">{placeholder}</div>}
          ErrorBoundary={LexicalErrorBoundary}
        />
        <HistoryPlugin />
        <ListPlugin />
        <LinkPlugin />
        <MarkdownShortcutPlugin transformers={TRANSFORMERS} />
        <InitialValuePlugin value={value} />
        <PaginationPlugin />
        <WordUpgradePlugin />
        <EquationPlugin />
        <ImagePlugin />
        <CommentPlugin
          onAddComment={onAddComment}
          onRemoveComment={onRemoveComment}
          onSelectionChange={onSelectionChange}
          onActiveCommentChange={onActiveCommentChange}
        />
        <EditorCapturePlugin onCapture={handleEditorCapture} />
        <OnChangePlugin
          onChange={(editorState) => {
            // JSON editorState로 저장 — EquationNode 등 커스텀 노드도 완벽 보존
            const json = JSON.stringify(editorState.toJSON());
            if (onChange && json !== value) {
              onChange(json);
            }
          }}
        />
      </EditorRoot>
    </LexicalComposer>
  );
});

export default LexicalEditor;

const EditorRoot = styled.div`
  position: relative;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  display: block;
  padding-bottom: 60px;
  background-color: #0c0c14;
`;

const StyledContentEditable = styled(ContentEditable)`
  display: block;
  width: 210mm;
  min-height: 297mm;
  height: fit-content;
  margin: 30px auto;

  background-color: rgba(255, 255, 255, 0.03);
  color: #f0f0f0;
  padding: 15mm 25mm 25mm 25mm;
  outline: none;
  font-size: 11pt;
  line-height: 1.6;
  border-radius: 2px;
  border: 1px solid rgba(255, 255, 255, 0.06);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.4);
  box-sizing: border-box;

  .editor-placeholder {
    position: absolute;
    top: 15mm;
    left: 25mm;
    color: rgba(255, 255, 255, 0.3);
    pointer-events: none;
    font-size: 11pt;
  }

  .editor-paragraph {
    margin: 0 0 12px;
  }

  .editor-heading-h1 {
    font-size: 24pt;
    margin: 20px 0 10px;
    color: #ffffff;
    font-weight: 700;
  }
  .editor-heading-h2 {
    font-size: 18pt;
    margin: 15px 0 8px;
    color: #f0f0f0;
    font-weight: 600;
  }
  .editor-heading-h3 {
    font-size: 14pt;
    margin: 12px 0 6px;
    color: #e0e0e0;
    font-weight: 600;
  }

  .editor-list-ul {
    margin: 0 0 0 20px;
    list-style-type: disc;
  }
  .editor-list-ol {
    margin: 0 0 0 20px;
    list-style-type: decimal;
  }
  .editor-listitem {
    margin: 4px 0;
  }

  .editor-text-bold {
    font-weight: bold;
  }
  .editor-text-italic {
    font-style: italic;
  }
  .editor-text-underline {
    text-decoration: underline;
  }
  .editor-text-strikethrough {
    text-decoration: line-through;
  }

  .editor-quote {
    border-left: 4px solid var(--primary-color);
    color: var(--text-secondary);
    font-style: italic;
    background: rgba(255, 255, 255, 0.03);
    padding: 8px 16px;
    border-radius: 4px;
    margin: 10px 0;
  }
`;
