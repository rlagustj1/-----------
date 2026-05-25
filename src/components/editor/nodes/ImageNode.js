import { DecoratorNode } from "lexical";
import React, { Suspense } from "react";

const ImageComponent = React.lazy(() => import("./ImageComponent"));

export class ImageNode extends DecoratorNode {
  __src;
  __altText;
  __width;
  __height;
  __alignment;

  static getType() {
    return "image";
  }

  static clone(node) {
    return new ImageNode(
      node.__src,
      node.__altText,
      node.__width,
      node.__height,
      node.__alignment,
      node.__key
    );
  }

  static importJSON(serializedNode) {
    const { src, altText, width, height, alignment } = serializedNode;
    const node = $createImageNode({
      src,
      altText,
      width,
      height,
      alignment,
    });
    return node;
  }

  exportJSON() {
    return {
      src: this.getSrc(),
      altText: this.getAltText(),
      width: this.__width,
      height: this.__height,
      alignment: this.__alignment,
      type: "image",
      version: 1,
    };
  }

  constructor(src, altText, width, height, alignment, key) {
    super(key);
    this.__src = src;
    this.__altText = altText || "Image";
    this.__width = width || "inherit";
    this.__height = height || "inherit";
    this.__alignment = alignment || "center";
  }

  exportDOM() {
    const element = document.createElement("img");
    element.setAttribute("src", this.__src);
    element.setAttribute("alt", this.__altText);
    if (this.__width !== "inherit") element.setAttribute("width", this.__width);
    if (this.__height !== "inherit") element.setAttribute("height", this.__height);
    element.style.display = "block";
    if (this.__alignment === "left") {
      element.style.margin = "10px auto 10px 0";
    } else if (this.__alignment === "right") {
      element.style.margin = "10px 0 10px auto";
    } else {
      element.style.margin = "10px auto";
    }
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

  setWidth(width) {
    const writable = this.getWritable();
    writable.__width = width;
  }
  
  setAlignment(alignment) {
    const writable = this.getWritable();
    writable.__alignment = alignment;
  }

  decorate() {
    return (
      <Suspense fallback={null}>
        <ImageComponent
          src={this.__src}
          altText={this.__altText}
          width={this.__width}
          height={this.__height}
          alignment={this.__alignment}
          nodeKey={this.getKey()}
        />
      </Suspense>
    );
  }
}

export function $createImageNode({ src, altText, width, height, alignment, key }) {
  return new ImageNode(src, altText, width, height, alignment, key);
}

export function $isImageNode(node) {
  return node instanceof ImageNode;
}

function convertImageElement(domNode) {
  if (domNode instanceof HTMLImageElement) {
    const { src, alt, width, height } = domNode;
    const node = $createImageNode({ src, altText: alt, width, height, alignment: "center" });
    return { node };
  }
  return null;
}
