"use client";

import { DecoratorNode } from "lexical";
import React from "react";
import katex from "katex";
import KatexRenderer from "./KatexRenderer";

export class EquationNode extends DecoratorNode {
  __equation;
  __inline;

  static getType() {
    return "equation";
  }

  static clone(node) {
    return new EquationNode(node.__equation, node.__inline, node.__key);
  }

  constructor(equation, inline = true, key) {
    super(key);
    this.__equation = equation;
    this.__inline = inline;
  }

  static importJSON(serializedNode) {
    const { equation, inline } = serializedNode;
    return $createEquationNode(equation, inline);
  }

  exportJSON() {
    return {
      type: "equation",
      version: 1,
      equation: this.__equation,
      inline: this.__inline,
    };
  }

  exportDOM() {
    const element = document.createElement(this.__inline ? "span" : "div");
    element.className = "editor-equation";
    element.setAttribute("data-lexical-equation", "true");
    element.setAttribute("data-equation", this.__equation);
    element.setAttribute("data-inline", String(this.__inline));
    katex.render(this.__equation, element, {
      displayMode: !this.__inline,
      throwOnError: false,
      strict: false,
    });
    return { element };
  }

  static importDOM() {
    return {
      span: (domNode) => {
        if (!domNode.hasAttribute("data-lexical-equation")) return null;
        return {
          conversion: (element) => {
            const equation = element.getAttribute("data-equation") || "";
            const inline = element.getAttribute("data-inline") === "true";
            const node = $createEquationNode(equation, inline);
            return { node };
          },
          priority: 1,
        };
      },
      div: (domNode) => {
        if (!domNode.hasAttribute("data-lexical-equation")) return null;
        return {
          conversion: (element) => {
            const equation = element.getAttribute("data-equation") || "";
            const inline = element.getAttribute("data-inline") === "true";
            const node = $createEquationNode(equation, inline);
            return { node };
          },
          priority: 1,
        };
      },
    };
  }

  createDOM() {
    return document.createElement(this.__inline ? "span" : "div");
  }

  updateDOM(prevNode) {
    return prevNode.__inline !== this.__inline;
  }

  getTextContent() {
    return this.__inline
      ? `$${this.__equation}$`
      : `$$\n${this.__equation}\n$$`;
  }

  isInline() {
    return this.__inline;
  }

  getEquation() {
    return this.__equation;
  }

  setEquation(equation) {
    const writable = this.getWritable();
    writable.__equation = equation;
  }

  setInline(inline) {
    const writable = this.getWritable();
    writable.__inline = inline;
  }

  decorate(editor, target) {
    return (
      <KatexRenderer
        equation={this.__equation}
        inline={this.__inline}
        nodeKey={this.getKey()}
      />
    );
  }
}

export function $createEquationNode(equation = "", inline = true) {
  return new EquationNode(equation, inline);
}

export function $isEquationNode(node) {
  return node instanceof EquationNode;
}
