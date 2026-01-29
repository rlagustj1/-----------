"use client";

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
import { $getRoot, $insertNodes } from "lexical";

import styled from "styled-components";
import ToolbarPlugin from "./plugins/ToolbarPlugin";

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

const EditorRoot = styled.div`
  position: relative;
  height: 100%;
  display: flex;
  flex-direction: column;
`;

const StyledContentEditable = styled(ContentEditable)`
  min-height: 200px;
  height: 100%;
  padding: 20px 0;
  outline: none;
  font-size: 1.1rem;
  line-height: 1.8;
  color: white;
  overflow-y: auto;

  .editor-placeholder {
    position: absolute;
    top: 70px;
    left: 0;
    color: var(--text-secondary);
    pointer-events: none;
    font-size: 1.1rem;
    line-height: 1.8;
  }

  .editor-paragraph {
    margin: 0 0 8px;
  }

  .editor-heading-h1 {
    font-size: 2rem;
    margin: 20px 0 10px;
  }
  .editor-heading-h2 {
    font-size: 1.5rem;
    margin: 15px 0 8px;
  }
  .editor-heading-h3 {
    font-size: 1.25rem;
    margin: 12px 0 6px;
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
    margin: 8px 0;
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
    border-left: 4px solid var(--surface-border);
    padding-left: 16px;
    color: var(--text-secondary);
    font-style: italic;
    margin: 10px 0;
  }
`;

import React, { useEffect, useRef } from "react";

// Helper component to handle initial value
function InitialValuePlugin({ value }) {
  const [editor] = useLexicalComposerContext();
  const hasInitialized = useRef(false);

  useEffect(() => {
    if (!hasInitialized.current && value) {
      editor.update(() => {
        const parser = new DOMParser();
        const dom = parser.parseFromString(value, "text/html");
        const nodes = $generateNodesFromDOM(editor, dom);
        $getRoot().clear();
        $insertNodes(nodes);
      });
      hasInitialized.current = true;
    }
  }, [editor, value]);

  return null;
}

export default function LexicalEditor({ value, onChange, placeholder }) {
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
    ],
  };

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
        <OnChangePlugin
          onChange={(editorState, editor) => {
            editorState.read(() => {
              const html = $generateHtmlFromNodes(editor);
              if (onChange && html !== value) {
                onChange(html);
              }
            });
          }}
        />
      </EditorRoot>
    </LexicalComposer>
  );
}
