"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useImperativeHandle,
  forwardRef,
  useMemo,
} from "react";
import {
  $getSelection,
  $isRangeSelection,
  $createTextNode,
  $createParagraphNode,
} from "lexical";
import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";

import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { LinkPlugin } from "@lexical/react/LexicalLinkPlugin";
import { MarkdownShortcutPlugin } from "@lexical/react/LexicalMarkdownShortcutPlugin";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { CollaborationPlugin } from "@lexical/react/LexicalCollaborationPlugin";
import { LexicalCollaboration } from "@lexical/react/LexicalCollaborationContext";
import { TRANSFORMERS } from "@lexical/markdown";
import { ListNode, ListItemNode } from "@lexical/list";
import { LinkNode, AutoLinkNode } from "@lexical/link";
import { CodeNode, CodeHighlightNode } from "@lexical/code";
import { TableNode, TableCellNode, TableRowNode } from "@lexical/table";
import { HeadingNode, QuoteNode } from "@lexical/rich-text";
import { $generateNodesFromDOM } from "@lexical/html";
import {
  $convertFromMarkdownString,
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
import TableOfContentsPlugin from "./plugins/TableOfContentsPlugin";
import { TOCNode } from "./nodes/TOCNode";
import TOCBlockPlugin from "./plugins/TOCBlockPlugin";

const WS_URL =
  typeof window !== "undefined"
    ? process.env.NEXT_PUBLIC_YJS_WS_URL || `ws://${window.location.hostname}:1234`
    : "ws://localhost:1234";

// 사용자별 고유 색상 생성 (HSL 기반)
function getUserColor(userId) {
  if (!userId) return "#6750A4";
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = userId.charCodeAt(i) + ((hash << 5) - hash);
  }
  return `hsl(${Math.abs(hash) % 360}, 60%, 55%)`;
}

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

// EditorCapturePlugin — editor 인스턴스를 부모로 노출
function EditorCapturePlugin({ onCapture }) {
  const [editor] = useLexicalComposerContext();
  useEffect(() => {
    onCapture(editor);
  }, [editor, onCapture]);
  return null;
}

/**
 * OnChangeSnapshotPlugin — Yjs가 동기화하는 에디터 상태 변경을 감지하여
 * 주기적으로 JSON 스냅샷을 부모에게 전달 (자동저장용)
 */
function OnChangeSnapshotPlugin({ onChange, debounceMs = 2000 }) {
  const [editor] = useLexicalComposerContext();
  const timerRef = useRef(null);

  useEffect(() => {
    const unregister = editor.registerUpdateListener(({ editorState, tags }) => {
      // Yjs 내부 업데이트 태그는 스킵하지 않음 — 원격 변경도 저장돼야 함
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        editorState.read(() => {
          const json = JSON.stringify(editorState.toJSON());
          onChange?.(json);
        });
      }, debounceMs);
    });

    return () => {
      unregister();
      clearTimeout(timerRef.current);
    };
  }, [editor, onChange, debounceMs]);

  return null;
}

/**
 * RemoteCursorsPlugin — Awareness에서 원격 사용자 커서 정보를 읽어
 * 화면 상단에 작은 "접속 중" 배지를 렌더링
 */
function RemoteCursorsPlugin({ provider }) {
  const [remoteUsers, setRemoteUsers] = useState([]);

  useEffect(() => {
    if (!provider) return;

    const onChange = () => {
      const states = [...provider.awareness.getStates().values()];
      const users = states
        .filter((s) => s.user && s.user.name)
        .map((s) => ({ name: s.user.name, color: s.user.color }));
      setRemoteUsers(users);
    };

    provider.awareness.on("change", onChange);
    return () => provider.awareness.off("change", onChange);
  }, [provider]);

  if (remoteUsers.length === 0) return null;

  return (
    <RemoteCursorBadges>
      {remoteUsers.map((u, i) => (
        <UserBadge key={i} style={{ borderColor: u.color, color: u.color }}>
          <span
            style={{
              display: "inline-block",
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: u.color,
              marginRight: 4,
            }}
          />
          {u.name}
        </UserBadge>
      ))}
    </RemoteCursorBadges>
  );
}

// Plugin to expose editor to parent via ref
const LexicalEditor = forwardRef(function LexicalEditor(
  {
    // 협업 관련 props
    documentId,
    username = "익명",
    userId,
    // 초기 데이터 (Yjs 부트스트랩용 — 문서가 처음 생성될 때만 사용)
    initialContent,
    // 자동저장 콜백 (Yjs change → JSON snapshot)
    onSnapshot,
    // 주석 시스템 props
    onAddComment,
    onRemoveComment,
    onSelectionChange,
    onActiveCommentChange,
    placeholder,
  },
  ref,
) {
  const [editorInstance, setEditorInstance] = useState(null);
  const userColor = useMemo(() => getUserColor(userId || username), [userId, username]);

  // Y.Doc — documentId가 바뀔 때만 새로 생성
  const ydoc = useMemo(() => new Y.Doc(), [documentId]);
  const [provider, setProvider] = useState(null);

  // WebsocketProvider 초기화 (클라이언트 전용)
  useEffect(() => {
    if (!documentId || typeof window === "undefined") return;

    const wsProvider = new WebsocketProvider(WS_URL, documentId, ydoc, {
      connect: true,
      maxBackoffTime: 30000,
    });

    // Awareness — 현재 사용자 정보 브로드캐스트
    wsProvider.awareness.setLocalStateField("user", {
      name: username,
      color: userColor,
      clientId: ydoc.clientID,
    });

    wsProvider.on("status", ({ status }) => {
      if (process.env.NODE_ENV === "development") {
        console.log(`[Yjs] ${status} — doc: ${documentId}`);
      }
    });

    setProvider(wsProvider);

    return () => {
      wsProvider.awareness.setLocalState(null);
      wsProvider.disconnect();
      wsProvider.destroy();
      setProvider(null);
    };
  }, [documentId, ydoc, username, userColor]);

  const initialConfig = {
    // CollaborationPlugin 사용 시 editorState는 null로 설정
    editorState: null,
    namespace: `onereport-${documentId || "default"}`,
    theme,
    onError: (error) => {
      console.error("[LexicalEditor]", error);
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
      TOCNode,
    ],
  };

  const handleEditorCapture = React.useCallback((editor) => {
    setEditorInstance(editor);
  }, []);

  /**
   * CollaborationPlugin providerFactory — 이 콜백은 LexicalComposer 마운트 시 한 번 호출되고,
   * 반환된 provider가 에디터와 Yjs를 연결합니다.
   */
  const providerFactory = React.useCallback(
    (id, yjsDocMap) => {
      // ydoc을 맵에 등록 (CollaborationPlugin 내부에서 필요)
      yjsDocMap.set(id, ydoc);
      return provider;
    },
    [ydoc, provider],
  );

  /**
   * initialEditorState — 서버에서 불러온 기존 JSON을 Yjs에 부트스트랩
   * Yjs Doc에 이미 데이터가 있으면(다른 클라이언트가 먼저 연결된 경우) 무시됨
   */
  const bootstrapEditorState = React.useCallback(
    (editor) => {
      if (!initialContent) return;

      // Yjs에 이미 콘텐츠가 있으면 덮어쓰지 않음
      const yText = ydoc.getText("lexical");
      if (yText.length > 0) return;

      // 기존 Lexical JSON 파싱
      if (initialContent.startsWith('{"root"')) {
        try {
          const parsed = editor.parseEditorState(initialContent);
          editor.setEditorState(parsed);
          return;
        } catch (e) {
          console.warn("[Yjs Bootstrap] JSON parse failed, falling back", e);
        }
      }

      // HTML / 마크다운 폴백
      editor.update(() => {
        const isHtml = /<[a-z][\s\S]*>/i.test(initialContent);
        if (isHtml) {
          const parser = new DOMParser();
          const dom = parser.parseFromString(initialContent, "text/html");
          const nodes = $generateNodesFromDOM(editor, dom);
          $getRoot().clear();
          $insertNodes(nodes);
        } else {
          $getRoot().clear();
          $convertFromMarkdownString(initialContent, TRANSFORMERS);
        }
      });
    },
    [initialContent, ydoc],
  );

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
      // 현재 에디터 상태를 JSON 스냅샷으로 반환 (수동 저장용)
      getSnapshot: () => {
        if (!editorInstance) return null;
        return JSON.stringify(editorInstance.getEditorState().toJSON());
      },
    }),
    [editorInstance],
  );

  // Provider가 아직 초기화되지 않았으면 CollaborationPlugin을 붙이지 않음
  const isProviderReady = !!provider;

  return (
    <LexicalComposer initialConfig={initialConfig}>
      <LexicalCollaboration>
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
        <PaginationPlugin />
        <WordUpgradePlugin />
        <EquationPlugin />
        <ImagePlugin />
        <TOCBlockPlugin />
        <TableOfContentsPlugin />
        <CommentPlugin
          onAddComment={onAddComment}
          onRemoveComment={onRemoveComment}
          onSelectionChange={onSelectionChange}
          onActiveCommentChange={onActiveCommentChange}
        />
        <EditorCapturePlugin onCapture={handleEditorCapture} />

        {/* Yjs 실시간 협업 — provider가 준비된 후에만 마운트 */}
        {isProviderReady && (
          <CollaborationPlugin
            id={documentId}
            providerFactory={providerFactory}
            shouldBootstrap={!!initialContent}
            initialEditorState={bootstrapEditorState}
            username={username}
            cursorColor={userColor}
            cursorsContainerRef={null}
          />
        )}

        {/* 원격 커서/접속자 배지 */}
        <RemoteCursorsPlugin provider={provider} />

        {/* 자동저장 — Yjs 포함 모든 변경사항 → JSON 스냅샷 → DB */}
        {onSnapshot && (
          <OnChangeSnapshotPlugin onChange={onSnapshot} debounceMs={2000} />
        )}
        </EditorRoot>
      </LexicalCollaboration>
    </LexicalComposer>
  );
});

export default LexicalEditor;

// ── Styled Components ──────────────────────────────────────────────

const EditorRoot = styled.div`
  position: relative;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  display: block;
  padding-bottom: 60px;
  background-color: #0c0c14;
`;

const RemoteCursorBadges = styled.div`
  position: sticky;
  top: 0;
  z-index: 100;
  display: flex;
  gap: 6px;
  padding: 6px 12px;
  background: rgba(12, 12, 20, 0.85);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  flex-wrap: wrap;
`;

const UserBadge = styled.span`
  display: inline-flex;
  align-items: center;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 99px;
  border: 1.5px solid;
  background: rgba(255, 255, 255, 0.04);
  font-weight: 500;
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

  /* Yjs 원격 커서 스타일 */
  .yjs-cursor {
    position: relative;
    border-left: 2px solid var(--yjs-cursor-color, #6750a4);
    border-right: none;
    border-top: none;
    border-bottom: none;
    word-break: normal;
    pointer-events: none;
  }

  .yjs-cursor > div {
    position: absolute;
    top: -18px;
    left: -1px;
    background: var(--yjs-cursor-color, #6750a4);
    color: white;
    font-size: 10px;
    line-height: 1.4;
    padding: 1px 6px;
    border-radius: 4px 4px 4px 0;
    white-space: nowrap;
    user-select: none;
    pointer-events: none;
  }
`;
