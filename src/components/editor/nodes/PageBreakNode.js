"use client";

import { DecoratorNode } from "lexical";

export class PageBreakNode extends DecoratorNode {
    static getType() {
        return "page-break";
    }

    static clone(node) {
        return new PageBreakNode(node.__key);
    }

    static importJSON() {
        return $createPageBreakNode();
    }

    exportJSON() {
        return {
            type: "page-break",
            version: 1,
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

        // 하단 여백 (현재 페이지 끝)
        const bottomMargin = document.createElement("div");
        bottomMargin.style.cssText = `height: 25mm; background: transparent;`;
        wrapper.appendChild(bottomMargin);

        // 어두운 갭 (페이지 간 구분)
        const gap = document.createElement("div");
        gap.style.cssText = `
      height: 14px;
      background-color: #0c0c14;
      box-shadow: inset 0 2px 6px rgba(0,0,0,0.3), inset 0 -2px 6px rgba(0,0,0,0.3);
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

    // 사용자가 직접 삭제하거나 수정할 수 없도록 설정
    canInsertTextBefore() {
        return false;
    }

    canInsertTextAfter() {
        return false;
    }

    isIsolated() {
        return true;
    }

    // HTML 내보내기 시 빈 요소로 처리 (PDF 등)
    exportDOM() {
        const el = document.createElement("div");
        el.style.pageBreakAfter = "always";
        el.style.height = "0";
        return { element: el };
    }
}

export function $createPageBreakNode() {
    return new PageBreakNode();
}

export function $isPageBreakNode(node) {
    return node instanceof PageBreakNode;
}
