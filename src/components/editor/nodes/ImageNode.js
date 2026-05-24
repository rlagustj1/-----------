import { DecoratorNode } from "lexical";
import React from "react";
import styled from "styled-components";

const StyledImage = styled.img`
  max-width: 100%;
  border-radius: 4px;
  margin: 10px 0;
  display: block;
`;

export class ImageNode extends DecoratorNode {
  __src;
  __altText;
  __width;
  __height;

  static getType() {
    return "image";
  }

  static clone(node) {
    return new ImageNode(
      node.__src,
      node.__altText,
      node.__width,
      node.__height,
      node.__key
    );
  }

  static importJSON(serializedNode) {
    const { src, altText, width, height } = serializedNode;
    const node = $createImageNode({
      src,
      altText,
      width,
      height,
    });
    return node;
  }

  exportJSON() {
    return {
      src: this.getSrc(),
      altText: this.getAltText(),
      width: this.__width,
      height: this.__height,
      type: "image",
      version: 1,
    };
  }

  constructor(src, altText, width, height, key) {
    super(key);
    this.__src = src;
    this.__altText = altText || "Image";
    this.__width = width || "inherit";
    this.__height = height || "inherit";
  }

  exportDOM() {
    const element = document.createElement("img");
    element.setAttribute("src", this.__src);
    element.setAttribute("alt", this.__altText);
    if (this.__width !== "inherit") element.setAttribute("width", this.__width);
    if (this.__height !== "inherit") element.setAttribute("height", this.__height);
    return { element };
  }

  static importDOM() {
    return {
      img: (node) => ({
        conversion: convertImageElement,
        priority: 0,
      }),
    };
  }

  createDOM(config) {
    const span = document.createElement("span");
    const theme = config.theme;
    const className = theme.image;
    if (className !== undefined) {
      span.className = className;
    }
    return span;
  }

  updateDOM() {
    return false;
  }

  getSrc() {
    return this.__src;
  }

  getAltText() {
    return this.__altText;
  }

  decorate() {
    return (
      <StyledImage
        src={this.__src}
        alt={this.__altText}
        style={{ width: this.__width, height: this.__height }}
      />
    );
  }
}

export function $createImageNode({ src, altText, width, height, key }) {
  return new ImageNode(src, altText, width, height, key);
}

export function $isImageNode(node) {
  return node instanceof ImageNode;
}

function convertImageElement(domNode) {
  if (domNode instanceof HTMLImageElement) {
    const { src, alt, width, height } = domNode;
    const node = $createImageNode({ src, altText: alt, width, height });
    return { node };
  }
  return null;
}
