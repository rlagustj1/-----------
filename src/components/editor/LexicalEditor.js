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

/**
 * WebSocket 서버 URL 결정 함수
 * - 환경 변수 NEXT_PUBLIC_YJS_WS_URL이 있으면 우선 사용
 * - 로컬 개발 환경(localhost/127.0.0.1/사설 IP): ws://hostname:1234 로 직접 연결
 * - 프로덕션 환경(Cloudflare/Nginx 프록시): /ws 경로를 통해 프록시 연결
 */
function getWsUrl() {
  if (typeof window === "undefined") return "ws://localhost:1234";

  if (process.env.NEXT_PUBLIC_YJS_WS_URL) {
    return process.env.NEXT_PUBLIC_YJS_WS_URL;
  }

  const hostname = window.location.hostname;
  if (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.startsWith("192.168.")
  ) {
    return `ws://${hostname}:1234`;
  }

  // 프로덕션(Nginx /ws 경로로 프록시)
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws`;
}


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

  const onChangeRef = useRef(onChange);
  
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const unregister = editor.registerUpdateListener(({ editorState, tags }) => {
      // Yjs 내부 업데이트 태그는 스킵하지 않음 — 원격 변경도 저장돼야 함
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        editorState.read(() => {
          const json = JSON.stringify(editorState.toJSON());
          onChangeRef.current?.(json);
        });
      }, debounceMs);
    });

    return () => {
      unregister();
      clearTimeout(timerRef.current);
    };
  }, [editor, debounceMs]);

  useEffect(() => {
    return () => clearTimeout(timerRef.current);
  }, []);

  return null;
}

/**
 * EditorReadonlyPlugin — 웹소켓 동기화가 끝나기 전 사용자가 로컬에서 텍스트를 수정하면
 * 이후 Yjs가 원격 상태를 덮어쓸 때 노드 ID 충돌(could not find element node)이 발생하므로
 * 동기화가 완료될 때까지 에디터를 읽기 전용으로 만듭니다.
 */
function EditorReadonlyPlugin({ isReadonly }) {
  const [editor] = useLexicalComposerContext();
  useEffect(() => {
    editor.setEditable(!isReadonly);
  }, [editor, isReadonly]);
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
export default function LexicalEditor({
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
    onCommentsSync,
    placeholder,
    editorRef,
}) {
  const [editorInstance, setEditorInstance] = useState(null);
  const userColor = useMemo(() => getUserColor(userId || username), [userId, username]);

  const [provider, setProvider] = useState(null);
  const [isSynced, setIsSynced] = useState(false);
  const yCommentsRef = useRef(null);



  const initialConfig = useMemo(
    () => ({
      namespace: "OneReportEditor",
      theme,
      onError: (error) => console.error(error),
      // Yjs 협업 에디터는 초기 상태를 비워두고 플러그인에서 동기화/부트스트랩 해야 함
      editorState: null,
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
    }),
    [],
  );

  const providerFactory = React.useCallback(
    (id, yjsDocMap) => {
      const doc = new Y.Doc();
      yjsDocMap.set(id, doc);

      const wsProvider = new WebsocketProvider(getWsUrl(), id, doc, {
        connect: true,
        maxBackoffTime: 30000,
      });

      wsProvider.awareness.setLocalStateField("user", {
        name: username,
        color: userColor,
        clientId: doc.clientID,
      });

      wsProvider.on("status", ({ status }) => {
        if (process.env.NODE_ENV === "development") {
          console.log(`[Yjs] ${status} — doc: ${id}`);
        }
      });

      wsProvider.on("sync", (synced) => {
        setIsSynced(synced);
      });

      // 주석 공유 맵 설정 및 관찰
      const yComments = doc.getMap("comments");
      yCommentsRef.current = yComments;
      yComments.observe(() => {
        if (onCommentsSync) {
          const allComments = Array.from(yComments.values());
          onCommentsSync(allComments);
        }
      });

      // Avoid React cascading render error while storing provider ref
      setTimeout(() => {
        setProvider(wsProvider);
        // 초기 로드 시 한 번 푸시
        if (onCommentsSync) {
          const allComments = Array.from(yComments.values());
          onCommentsSync(allComments);
        }
      }, 0);

      return wsProvider;
    },
    [username, userColor, onCommentsSync],
  );

  const bootstrapEditorState = React.useCallback(
    (editor) => {
      if (!initialContent) return;

      if (initialContent.startsWith('{"root"')) {
        try {
          const parsed = editor.parseEditorState(initialContent);
          editor.setEditorState(parsed);
        } catch (e) {
          console.warn("[Yjs Bootstrap] JSON parse failed", e);
        }
      } else {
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
      }
    },
    [initialContent],
  );

  useImperativeHandle(
    editorRef,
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
      // 현재 에디터 텍스트 추출 (AI 분석용)
      getTextContent: () => {
        if (!editorInstance) return "";
        let text = "";
        editorInstance.getEditorState().read(() => {
          text = $getRoot().getTextContent();
        });
        return text;
      },
      // Yjs 기반 주석 공유 메서드
      syncComment: (comment) => {
        if (!yCommentsRef.current) return;
        yCommentsRef.current.set(comment.id, comment);
      },
      deleteSharedComment: (commentId) => {
        if (!yCommentsRef.current) return;
        yCommentsRef.current.delete(commentId);
      },
    }),
    [editorInstance],
  );

  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // 웹소켓 연결이 3초 이상 지연되면 오프라인 모드(로컬 폴백)로 강제 전환
  useEffect(() => {
    if (isSynced) return;
    const timer = setTimeout(() => {
      setIsOfflineMode(true);
      console.warn("[Yjs] Websocket connection timeout. Falling back to offline mode.");
    }, 3000);
    return () => clearTimeout(timer);
  }, [isSynced]);

  const isProviderReady = (!!provider && isSynced) || isOfflineMode;

  const handleEditorCapture = React.useCallback((editor) => {
    setEditorInstance(editor);
  }, []);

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
        
        {/* 오프라인 대기 중이거나 웹소켓이 아직 연결되지 않은 경우 에디터를 읽기 전용으로 만들어 사용자 입력을 차단 */}
        <EditorReadonlyPlugin isReadonly={!isProviderReady} />
        {!isProviderReady && (
          <LoadingOverlay>
            <div className="spinner" />
            <p>실시간 동기화 연결 중...</p>
          </LoadingOverlay>
        )}
        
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

        {/* Yjs 실시간 협업 — 컴포넌트 마운트 시 즉시 연결 */}
        <CollaborationPlugin
          id={documentId}
          providerFactory={providerFactory}
          shouldBootstrap={true}
          initialEditorState={bootstrapEditorState}
          username={username}
          cursorColor={userColor}
          cursorsContainerRef={null}
        />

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
}

// ── Styled Components ──────────────────────────────────────────────

const EditorRoot = styled.div`
  position: relative;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  display: block;
  padding-bottom: 60px;
  background-color: rgb(var(--mdui-color-surface-container));
`;

const LoadingOverlay = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  background: rgba(var(--mdui-color-surface), 0.7);
  backdrop-filter: blur(2px);
  z-index: 50;
  color: rgb(var(--mdui-color-on-surface-variant));
  font-size: 0.9rem;

  .spinner {
    width: 30px;
    height: 30px;
    border: 3px solid rgb(var(--mdui-color-outline-variant));
    border-top-color: rgb(var(--mdui-color-primary));
    border-radius: 50%;
    animation: spin 1s linear infinite;
    margin-bottom: 10px;
  }

  @keyframes spin {
    to { transform: rotate(360deg); }
  }
`;

const RemoteCursorBadges = styled.div`
  position: sticky;
  top: 0;
  z-index: 100;
  display: flex;
  gap: 6px;
  padding: 6px 12px;
  background: rgba(var(--mdui-color-surface-container), 0.85);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid rgb(var(--mdui-color-outline-variant));
  flex-wrap: wrap;
`;

const UserBadge = styled.span`
  display: inline-flex;
  align-items: center;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 99px;
  border: 1.5px solid;
  background: rgb(var(--mdui-color-surface-container-high));
  font-weight: 500;
`;

const StyledContentEditable = styled(ContentEditable)`
  display: block;
  width: 210mm;
  min-height: 297mm;
  height: fit-content;
  margin: 30px auto;

  background-color: rgb(var(--mdui-color-surface));
  color: rgb(var(--mdui-color-on-surface));
  padding: 15mm 25mm 25mm 25mm;
  outline: none;
  font-size: 11pt;
  line-height: 1.6;
  border-radius: 2px;
  border: 1px solid rgb(var(--mdui-color-outline-variant));
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  box-sizing: border-box;

  .editor-placeholder {
    position: absolute;
    top: 15mm;
    left: 25mm;
    color: rgb(var(--mdui-color-on-surface-variant));
    pointer-events: none;
    font-size: 11pt;
  }

  .editor-paragraph {
    margin: 0 0 12px;
  }

  .editor-heading-h1 {
    font-size: 24pt;
    margin: 20px 0 10px;
    color: rgb(var(--mdui-color-on-surface));
    font-weight: 700;
  }
  .editor-heading-h2 {
    font-size: 18pt;
    margin: 15px 0 8px;
    color: rgb(var(--mdui-color-on-surface));
    font-weight: 600;
  }
  .editor-heading-h3 {
    font-size: 14pt;
    margin: 12px 0 6px;
    color: rgb(var(--mdui-color-on-surface));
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
    border-left: 4px solid rgb(var(--mdui-color-primary));
    color: rgb(var(--mdui-color-on-surface-variant));
    font-style: italic;
    background: rgb(var(--mdui-color-surface-container-high));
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
