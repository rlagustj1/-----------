"use client";

/**
 * CommentPlugin — 주석 ADD/REMOVE 커맨드 처리 + Selection 감지
 *
 * 등록하는 커맨드:
 *  - ADD_COMMENT_COMMAND  : 현재 Selection 범위를 MarkNode로 래핑
 *  - REMOVE_COMMENT_COMMAND : 특정 commentId의 MarkNode를 언래핑(제거)
 *
 * props:
 *  - onAddComment(commentId, selectedText) : 주석 추가 시 부모에게 알림
 *  - onRemoveComment(commentId)            : 주석 제거 시 부모에게 알림
 *  - onSelectionChange(hasSelection)       : 텍스트 선택 여부 변경 시 알림
 *  - onActiveCommentChange(commentId|null) : 커서가 MarkNode 위에 있을 때 알림
 */

import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  COMMAND_PRIORITY_EDITOR,
  COMMAND_PRIORITY_LOW,
  SELECTION_CHANGE_COMMAND,
  $getSelection,
  $isRangeSelection,
  $isElementNode,
  createCommand,
} from "lexical";
import { $wrapSelectionInMarkNode, $unwrapMarkNode } from "../utils/markUtils";
import { $isMarkNode } from "../nodes/MarkNode";
import { useEffect } from "react";
import { mergeRegister } from "@lexical/utils";

// ── 커맨드 정의 ──────────────────────────────────────
export const ADD_COMMENT_COMMAND = createCommand("ADD_COMMENT_COMMAND");
export const REMOVE_COMMENT_COMMAND = createCommand("REMOVE_COMMENT_COMMAND");

export default function CommentPlugin({
  onAddComment,
  onRemoveComment,
  onSelectionChange,
  onActiveCommentChange,
}) {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    return mergeRegister(
      // ── ADD_COMMENT_COMMAND 핸들러 ───────────────────
      editor.registerCommand(
        ADD_COMMENT_COMMAND,
        (commentId) => {
          editor.update(() => {
            const selection = $getSelection();
            if (!$isRangeSelection(selection) || selection.isCollapsed()) {
              return;
            }

            // 선택된 텍스트를 MarkNode로 래핑
            const selectedText = selection.getTextContent();
            $wrapSelectionInMarkNode(selection, commentId);

            // 부모 컴포넌트에 알림
            if (onAddComment) {
              onAddComment(commentId, selectedText);
            }
          });
          return true;
        },
        COMMAND_PRIORITY_EDITOR
      ),

      // ── REMOVE_COMMENT_COMMAND 핸들러 ─────────────────
      editor.registerCommand(
        REMOVE_COMMENT_COMMAND,
        (commentId) => {
          editor.update(() => {
            // 에디터 전체에서 해당 commentId를 가진 MarkNode를 찾아 언래핑
            const nodeMap = editor._editorState._nodeMap;
            nodeMap.forEach((node) => {
              if ($isMarkNode(node) && node.getCommentId() === commentId) {
                $unwrapMarkNode(node);
              }
            });

            if (onRemoveComment) {
              onRemoveComment(commentId);
            }
          });
          return true;
        },
        COMMAND_PRIORITY_EDITOR
      ),

      // ── SELECTION 변경 감지 ───────────────────────────
      editor.registerCommand(
        SELECTION_CHANGE_COMMAND,
        () => {
          const selection = $getSelection();

          // 1) 텍스트 선택 여부 알림
          if (onSelectionChange) {
            const hasSelection =
              $isRangeSelection(selection) && !selection.isCollapsed();
            onSelectionChange(hasSelection);
          }

          // 2) 커서가 위치한 MarkNode의 commentId 알림
          if (onActiveCommentChange) {
            let activeCommentId = null;
            if ($isRangeSelection(selection)) {
              const anchorNode = selection.anchor.getNode();
              // 부모 체인에서 MarkNode 탐색
              let node = anchorNode;
              while (node !== null) {
                if ($isMarkNode(node)) {
                  activeCommentId = node.getCommentId();
                  break;
                }
                node = $isElementNode(node) ? null : node.getParent();
              }
            }
            onActiveCommentChange(activeCommentId);
          }

          return false; // 다른 커맨드 핸들러도 실행되도록
        },
        COMMAND_PRIORITY_LOW
      )
    );
  }, [editor, onAddComment, onRemoveComment, onSelectionChange, onActiveCommentChange]);

  return null;
}
