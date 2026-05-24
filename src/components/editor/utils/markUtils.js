"use client";

/**
 * markUtils.js — MarkNode 래핑/언래핑 유틸리티
 *
 * $wrapSelectionInMarkNode : RangeSelection을 MarkNode로 감싼다
 * $unwrapMarkNode          : MarkNode를 제거하고 자식 노드를 부모에 직접 연결
 */

import { $isRangeSelection, $createTextNode } from "lexical";
import { $createMarkNode, $isMarkNode } from "../nodes/MarkNode";

/**
 * 현재 RangeSelection을 MarkNode로 래핑합니다.
 * @param {RangeSelection} selection
 * @param {string} commentId
 */
export function $wrapSelectionInMarkNode(selection, commentId) {
  if (!$isRangeSelection(selection) || selection.isCollapsed()) return;

  const nodes = selection.extract();
  if (nodes.length === 0) return;

  const markNode = $createMarkNode(commentId);

  // 첫 번째 노드 앞에 MarkNode를 삽입
  const firstNode = nodes[0];
  firstNode.insertBefore(markNode);

  // 선택된 모든 노드를 MarkNode 안으로 이동
  nodes.forEach((node) => {
    markNode.append(node);
  });
}

/**
 * MarkNode를 제거하고 자식 노드들을 MarkNode의 부모 위치에 직접 놓습니다.
 * @param {MarkNode} markNode
 */
export function $unwrapMarkNode(markNode) {
  if (!$isMarkNode(markNode)) return;

  const children = markNode.getChildren();
  const parent = markNode.getParent();
  if (!parent) return;

  // 자식 노드들을 MarkNode 자리에 순서대로 삽입
  let ref = markNode;
  children.forEach((child) => {
    ref.insertAfter(child);
    ref = child;
  });

  markNode.remove();
}
