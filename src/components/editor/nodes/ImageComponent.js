import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { useLexicalNodeSelection } from "@lexical/react/useLexicalNodeSelection";
import { mergeRegister } from "@lexical/utils";
import {
  $getNodeByKey,
  $getSelection,
  $isNodeSelection,
  CLICK_COMMAND,
  COMMAND_PRIORITY_LOW,
  KEY_BACKSPACE_COMMAND,
  KEY_DELETE_COMMAND,
} from "lexical";
import React, { useCallback, useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { AlignLeft, AlignCenter, AlignRight, Scaling } from "lucide-react";
import { $isImageNode } from "./ImageNode";

const ImageWrapper = styled.div`
  position: relative;
  display: flex;
  justify-content: ${(props) =>
    props.$alignment === "left"
      ? "flex-start"
      : props.$alignment === "right"
      ? "flex-end"
      : "center"};
  margin: 10px 0;
  user-select: none;
`;

const StyledImage = styled.img`
  max-width: 100%;
  border-radius: 4px;
  display: block;
  outline: ${(props) => (props.$isSelected ? "3px solid var(--mdui-color-primary, #6750a4)" : "none")};
  cursor: pointer;
  transition: outline 0.1s ease-in-out;
`;

const FloatingToolbar = styled.div`
  position: absolute;
  top: -48px;
  left: 50%;
  transform: translateX(-50%);
  background-color: var(--mdui-color-surface-container, #f5f5f5);
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 8px;
  z-index: 10;
  border: 1px solid var(--mdui-color-outline-variant, #e0e0e0);
`;

const IconButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 8px;
  border: none;
  background: ${(props) =>
    props.$active ? "var(--mdui-color-secondary-container, #e8def8)" : "transparent"};
  color: ${(props) =>
    props.$active
      ? "var(--mdui-color-on-secondary-container, #1d192b)"
      : "var(--mdui-color-on-surface-variant, #49454f)"};
  cursor: pointer;
  transition: background 0.2s;

  &:hover {
    background: ${(props) =>
      props.$active ? "var(--mdui-color-secondary-container, #e8def8)" : "rgba(0,0,0,0.05)"};
  }
`;

const Slider = styled.input`
  accent-color: var(--mdui-color-primary, #6750a4);
  width: 100px;
  margin: 0 8px;
`;

export default function ImageComponent({
  src,
  altText,
  nodeKey,
  width,
  height,
  alignment,
}) {
  const [editor] = useLexicalComposerContext();
  const [isSelected, setSelected, clearSelection] = useLexicalNodeSelection(nodeKey);
  const imageRef = useRef(null);
  const wrapperRef = useRef(null);

  const onDelete = useCallback(
    (payload) => {
      if (isSelected && $isNodeSelection($getSelection())) {
        const event = payload;
        event.preventDefault();
        const node = $getNodeByKey(nodeKey);
        if ($isImageNode(node)) {
          node.remove();
        }
      }
      return false;
    },
    [isSelected, nodeKey]
  );

  useEffect(() => {
    return mergeRegister(
      editor.registerCommand(
        CLICK_COMMAND,
        (event) => {
          if (imageRef.current && imageRef.current.contains(event.target)) {
            clearSelection();
            setSelected(true);
            return true;
          }
          return false;
        },
        COMMAND_PRIORITY_LOW
      ),
      editor.registerCommand(KEY_DELETE_COMMAND, onDelete, COMMAND_PRIORITY_LOW),
      editor.registerCommand(KEY_BACKSPACE_COMMAND, onDelete, COMMAND_PRIORITY_LOW)
    );
  }, [clearSelection, editor, isSelected, nodeKey, onDelete, setSelected]);

  const setAlignment = (newAlignment) => {
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if ($isImageNode(node)) {
        node.setAlignment(newAlignment);
      }
    });
  };

  const handleResizeChange = (e) => {
    const newWidth = e.target.value;
    editor.update(() => {
      const node = $getNodeByKey(nodeKey);
      if ($isImageNode(node)) {
        node.setWidth(`${newWidth}%`);
      }
    });
  };

  // Convert width to percentage for slider if it's in px or inherit
  let sliderValue = 100;
  if (width && width.endsWith("%")) {
    sliderValue = parseInt(width.replace("%", ""), 10);
  } else if (width && width !== "inherit") {
    // Basic fallback, won't handle px to % perfectly without container width
    sliderValue = 50; 
  }

  return (
    <ImageWrapper ref={wrapperRef} $alignment={alignment}>
      {isSelected && (
        <FloatingToolbar>
          <IconButton
            $active={alignment === "left"}
            onClick={() => setAlignment("left")}
            title="왼쪽 정렬"
          >
            <AlignLeft size={18} />
          </IconButton>
          <IconButton
            $active={alignment === "center"}
            onClick={() => setAlignment("center")}
            title="가운데 정렬"
          >
            <AlignCenter size={18} />
          </IconButton>
          <IconButton
            $active={alignment === "right"}
            onClick={() => setAlignment("right")}
            title="오른쪽 정렬"
          >
            <AlignRight size={18} />
          </IconButton>
          
          <div style={{ width: "1px", height: "20px", backgroundColor: "var(--mdui-color-outline-variant, #ccc)", margin: "0 4px" }}></div>
          
          <Scaling size={18} color="var(--mdui-color-on-surface-variant, #49454f)" style={{ marginLeft: '4px' }} />
          <Slider
            type="range"
            min="10"
            max="100"
            value={sliderValue}
            onChange={handleResizeChange}
            title="크기 조절"
          />
        </FloatingToolbar>
      )}
      <StyledImage
        ref={imageRef}
        src={src}
        alt={altText}
        $isSelected={isSelected}
        style={{
          width: width === "inherit" ? "auto" : width,
          height: height === "inherit" ? "auto" : height,
        }}
      />
    </ImageWrapper>
  );
}
