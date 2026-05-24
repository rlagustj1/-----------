"use client";

/**
 * MarkNode — 인라인 주석 래퍼 노드
 *
 * ElementNode를 상속하여 텍스트 범위를 감싸는 래퍼로 동작합니다.
 * data-comment-id 속성을 통해 주석 데이터와 연결되며,
 * 노란 하이라이트 배경색을 시각적으로 표시합니다.
 */

import { ElementNode } from "lexical";

export class MarkNode extends ElementNode {
  /** @type {string} 주석 고유 ID */
  __commentId;

  static getType() {
    return "mark";
  }

  static clone(node) {
    return new MarkNode(node.__commentId, node.__key);
  }

  static importJSON(serializedNode) {
    const node = $createMarkNode(serializedNode.commentId);
    node.setFormat(serializedNode.format);
    node.setIndent(serializedNode.indent);
    node.setDirection(serializedNode.direction);
    return node;
  }

  constructor(commentId, key) {
    super(key);
    this.__commentId = commentId;
  }

  exportJSON() {
    return {
      ...super.exportJSON(),
      commentId: this.__commentId,
      type: "mark",
      version: 1,
    };
  }

  // 인라인 노드로 동작 (텍스트 사이에 삽입)
  isInline() {
    return true;
  }

  getCommentId() {
    return this.__commentId;
  }

  // DOM 생성 — 노란 하이라이트 배경
  createDOM(config) {
    const element = document.createElement("mark");
    element.setAttribute("data-comment-id", this.__commentId);
    element.style.cssText = `
      background-color: rgba(255, 220, 0, 0.35);
      border-bottom: 2px solid rgba(255, 180, 0, 0.7);
      border-radius: 2px;
      cursor: pointer;
      padding: 1px 0;
      transition: background-color 0.15s;
    `;
    return element;
  }

  // DOM 업데이트 — 외부 속성 변경 시 재렌더링 필요 여부
  updateDOM(prevNode, dom) {
    if (prevNode.__commentId !== this.__commentId) {
      dom.setAttribute("data-comment-id", this.__commentId);
    }
    return false;
  }

  // 활성(선택된) 상태 스타일
  setActive(dom, isActive) {
    if (isActive) {
      dom.style.backgroundColor = "rgba(255, 200, 0, 0.6)";
    } else {
      dom.style.backgroundColor = "rgba(255, 220, 0, 0.35)";
    }
  }

  // DOM → Lexical 변환 (importDOM)
  static importDOM() {
    return {
      mark: (node) => ({
        conversion: convertMarkElement,
        priority: 1,
      }),
    };
  }

  exportDOM() {
    const element = document.createElement("mark");
    element.setAttribute("data-comment-id", this.__commentId);
    return { element };
  }

  canBeEmpty() {
    return false;
  }

  canInsertTextBefore() {
    return false;
  }

  canInsertTextAfter() {
    return false;
  }
}

function convertMarkElement(domNode) {
  const commentId = domNode.getAttribute("data-comment-id") || "";
  const node = $createMarkNode(commentId);
  return { node };
}

export function $createMarkNode(commentId) {
  return new MarkNode(commentId);
}

export function $isMarkNode(node) {
  return node instanceof MarkNode;
}
