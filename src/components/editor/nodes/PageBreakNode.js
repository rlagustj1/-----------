"use client";

import { DecoratorNode } from "lexical";

export class PageBreakNode extends DecoratorNode {
  __pageNumber;

  constructor(pageNumber, key) {
    super(key);
    this.__pageNumber = pageNumber || 1;
  }

  static getType() {
    return "page-break";
  }

  static clone(node) {
    return new PageBreakNode(node.__pageNumber, node.__key);
  }

  static importJSON(serializedNode) {
    const node = $createPageBreakNode(serializedNode.pageNumber);
    return node;
  }

  exportJSON() {
    return {
      type: "page-break",
      version: 1,
      pageNumber: this.__pageNumber,
    };
  }

  createDOM() {
    const wrapper = document.createElement("div");
    wrapper.style.cssText = `
      margin: 0 -25mm;
      user-select: none;
      pointer-events: none;
      position: relative;
      overflow: hidden;
    `;
    wrapper.setAttribute("contenteditable", "false");
    wrapper.setAttribute("data-lexical-page-break", "true");

    // 하단 여백 (현재 페이지 끝) + 페이지 번호
    const bottomMargin = document.createElement("div");
    bottomMargin.style.cssText = `
      height: 25mm; 
      background: transparent;
      display: flex;
      align-items: center;
      justify-content: center;
      color: rgb(var(--mdui-color-on-surface-variant));
      font-size: 10pt;
      font-weight: 500;
    `;
    // 현재 페이지(이전 페이지)의 끝이므로 1을 빼야 올바른 페이지 번호가 됨
    bottomMargin.textContent = `- ${this.__pageNumber - 1} -`;
    wrapper.appendChild(bottomMargin);

    // 어두운 갭 (페이지 간 구분)
    const gap = document.createElement("div");
    gap.style.cssText = `
      height: 14px;
      background-color: rgb(var(--mdui-color-surface-container));
      box-shadow: inset 0 2px 6px rgba(0,0,0,0.1), inset 0 -2px 6px rgba(0,0,0,0.1);
    `;
    wrapper.appendChild(gap);

    // 상단 여백 (다음 페이지 시작)
    const topMargin = document.createElement("div");
    topMargin.style.cssText = `height: 15mm; background: transparent;`;
    wrapper.appendChild(topMargin);

    return wrapper;
  }

  updateDOM() {
    return false;
  }

  decorate() {
    return null;
  }

  isInline() {
    return false;
  }

  getTextContent() {
    return "\n";
  }

  canInsertTextBefore() {
    return false;
  }

  canInsertTextAfter() {
    return false;
  }

  isIsolated() {
    return true;
  }

  exportDOM() {
    const el = document.createElement("div");
    el.style.pageBreakAfter = "always";
    el.style.height = "0";
    return { element: el };
  }
}

export function $createPageBreakNode(pageNumber) {
  return new PageBreakNode(pageNumber);
}

export function $isPageBreakNode(node) {
  return node instanceof PageBreakNode;
}
