import { DecoratorNode } from "lexical";
import React from "react";
import dynamic from "next/dynamic";

const TOCComponent = dynamic(() => import("./TOCComponent"), { ssr: false });

export class TOCNode extends DecoratorNode {
  static getType() {
    return "toc";
  }

  static clone(node) {
    return new TOCNode(node.__key);
  }

  static importJSON(serializedNode) {
    return $createTOCNode();
  }

  exportJSON() {
    return {
      type: "toc",
      version: 1,
    };
  }

  constructor(key) {
    super(key);
  }

  createDOM(config) {
    const div = document.createElement("div");
    div.className = "editor-toc-block";
    return div;
  }

  updateDOM() {
    return false;
  }

  exportDOM(editor) {
    const div = document.createElement("div");
    div.style.background = "#f9f9f9";
    div.style.padding = "16px";
    div.style.borderRadius = "8px";
    div.style.border = "1px solid #e0e0e0";
    div.style.marginBottom = "16px";
    
    const h3 = document.createElement("h3");
    h3.textContent = "목차";
    h3.style.marginTop = "0";
    h3.style.marginBottom = "12px";
    h3.style.fontSize = "16px";
    h3.style.color = "#333";
    div.appendChild(h3);

    const ul = document.createElement("ul");
    ul.style.listStyleType = "none";
    ul.style.paddingLeft = "0";
    ul.style.margin = "0";

    const headings = [];
    editor.getEditorState().read(() => {
      // Dynamic require to prevent errors during server-side import
      const { $getRoot } = require("lexical");
      const { $isHeadingNode } = require("@lexical/rich-text");
      
      const root = $getRoot();
      const traverse = (n) => {
        if ($isHeadingNode(n)) {
          headings.push({
            text: n.getTextContent(),
            tag: n.getTag(),
          });
        }
        if (n.getChildren) {
          n.getChildren().forEach(traverse);
        }
      };
      traverse(root);
    });

    if (headings.length === 0) {
      const emptyLi = document.createElement("li");
      emptyLi.textContent = "작성된 제목이 없습니다.";
      emptyLi.style.color = "#888";
      ul.appendChild(emptyLi);
    } else {
      headings.forEach((heading) => {
        const li = document.createElement("li");
        const level = parseInt(heading.tag.replace("h", ""));
        li.style.paddingLeft = `${(level - 1) * 20}px`;
        li.style.marginBottom = "6px";
        li.style.fontSize = "14px";
        li.style.color = "#555";
        li.textContent = heading.text || "(비어 있는 제목)";
        ul.appendChild(li);
      });
    }

    div.appendChild(ul);
    return { element: div };
  }

  decorate() {
    return <TOCComponent nodeKey={this.getKey()} />;
  }
}

export function $createTOCNode() {
  return new TOCNode();
}

export function $isTOCNode(node) {
  return node instanceof TOCNode;
}
