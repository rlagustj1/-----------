"use client";

import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { useCallback, useEffect, useState, useRef } from "react";
import {
  CAN_REDO_COMMAND,
  CAN_UNDO_COMMAND,
  REDO_COMMAND,
  UNDO_COMMAND,
  SELECTION_CHANGE_COMMAND,
  FORMAT_TEXT_COMMAND,
  FORMAT_ELEMENT_COMMAND,
  KEY_DOWN_COMMAND,
  COMMAND_PRIORITY_NORMAL,
  $getSelection,
  $isRangeSelection,
  $createParagraphNode,
} from "lexical";
import { mergeRegister } from "@lexical/utils";
import { $createHeadingNode, $isHeadingNode } from "@lexical/rich-text";
import { $setBlocksType } from "@lexical/selection";
import { $patchStyleText, $getSelectionStyleValueForProperty } from "@lexical/selection";
import { Sigma, Image as ImageIcon, MessageSquarePlus, List } from "lucide-react";
import { INSERT_EQUATION_COMMAND } from "./EquationPlugin";
import { INSERT_IMAGE_COMMAND } from "./ImagePlugin";
import { ADD_COMMENT_COMMAND } from "./CommentPlugin";
import { INSERT_TOC_BLOCK_COMMAND } from "./TOCBlockPlugin";
import styled from "styled-components";

const FONT_FAMILY_OPTIONS = [
  // ── 한글 고딕/산세리프 ──
  { label: "Pretendard", value: "Pretendard, sans-serif" },
  { label: "Noto Sans KR", value: "'Noto Sans KR', sans-serif" },
  { label: "나눔고딕", value: "'Nanum Gothic', sans-serif" },
  { label: "주아체", value: "'Jua', sans-serif" },
  { label: "둥글레", value: "'Dongle', sans-serif" },
  { label: "고운돋움", value: "'Gowun Dodum', sans-serif" },
  // ── 한글 명조/세리프 ──
  { label: "Noto Serif KR", value: "'Noto Serif KR', serif" },
  { label: "나눔명조", value: "'Nanum Myeongjo', serif" },
  { label: "고운바탕", value: "'Gowun Batang', serif" },
  // ── 한글 손글씨 ──
  { label: "나눔손글씨 붓", value: "'Nanum Brush Script', cursive" },
  { label: "나눔손글씨 펜", value: "'Nanum Pen Script', cursive" },
  { label: "Single Day", value: "'Single Day', cursive" },
  // ── 코드/고정폭 ──
  { label: "나눔고딕코딩", value: "'Nanum Gothic Coding', monospace" },
  { label: "Monospace", value: "monospace" },
  // ── 영문 ──
  { label: "Georgia (Serif)", value: "Georgia, serif" },
  { label: "Times New Roman", value: "'Times New Roman', Times, serif" },
];

const FONT_SIZE_OPTIONS = [
  "8px", "9px", "10px", "11px", "12px", "14px", "16px", "18px", "20px", "24px", "30px", "36px", "48px", "60px", "72px"
];

const COLORS = [
  "#000000", "#545454", "#737373", "#A3A3A3",
  "#D4D4D4", "#F5F5F5", "#FFFFFF", "#EF4444",
  "#F97316", "#F59E0B", "#10B981", "#06B6D4",
  "#3B82F6", "#6366F1", "#8B5CF6", "#D946EF"
];

export default function ToolbarPlugin() {
  const [editor] = useLexicalComposerContext();
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [isStrikethrough, setIsStrikethrough] = useState(false);
  const [fontFamily, setFontFamily] = useState("Pretendard, sans-serif");
  const [fontSize, setFontSize] = useState("11pt");
  const [blockType, setBlockType] = useState("paragraph");
  const [hasSelection, setHasSelection] = useState(false);
  const fileInputRef = useRef(null);

  const handleImageUpload = (event) => {
    const files = event.target.files;
    if (files !== null && files.length > 0) {
      const file = files[0];
      const reader = new FileReader();
      reader.onload = (e) => {
        editor.dispatchCommand(INSERT_IMAGE_COMMAND, {
          src: e.target.result,
          altText: file.name,
        });
      };
      reader.readAsDataURL(file);
    }
    // reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const updateToolbar = useCallback(() => {
    const selection = $getSelection();
    if ($isRangeSelection(selection)) {
      setIsBold(selection.hasFormat("bold"));
      setIsItalic(selection.hasFormat("italic"));
      setIsUnderline(selection.hasFormat("underline"));
      setIsStrikethrough(selection.hasFormat("strikethrough"));

      setFontFamily($getSelectionStyleValueForProperty(selection, "font-family", "Pretendard, sans-serif"));
      setFontSize($getSelectionStyleValueForProperty(selection, "font-size", "11pt"));

      // 텍스트 선택 여부 감지
      setHasSelection(!selection.isCollapsed());
      
      const anchorNode = selection.anchor.getNode();
      const element = anchorNode.getKey() === "root" ? anchorNode : anchorNode.getTopLevelElementOrThrow();
      const elementKey = element.getKey();
      const elementDOM = editor.getElementByKey(elementKey);
      
      if (elementDOM !== null) {
        if ($isHeadingNode(element)) {
          setBlockType(element.getTag());
        } else {
          setBlockType(element.getType());
        }
      }
    }
  }, [editor]);

  useEffect(() => {
    return mergeRegister(
      editor.registerUpdateListener(({ editorState }) => {
        editorState.read(() => {
          updateToolbar();
        });
      }),
      editor.registerCommand(
        SELECTION_CHANGE_COMMAND,
        (_payload, _newEditor) => {
          updateToolbar();
          return false;
        },
        1,
      ),
      editor.registerCommand(
        CAN_UNDO_COMMAND,
        (payload) => {
          setCanUndo(payload);
          return false;
        },
        1,
      ),
      editor.registerCommand(
        CAN_REDO_COMMAND,
        (payload) => {
          setCanRedo(payload);
          return false;
        },
        1,
      ),
      editor.registerCommand(
        KEY_DOWN_COMMAND,
        (event) => {
          if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'o') {
            event.preventDefault();
            editor.dispatchCommand(INSERT_EQUATION_COMMAND, undefined);
            return true;
          }
          if (event.ctrlKey && event.altKey) {
            const key = event.key;
            if (key >= '1' && key <= '6') {
              event.preventDefault();
              editor.update(() => {
                const selection = $getSelection();
                if ($isRangeSelection(selection)) {
                  $setBlocksType(selection, () => $createHeadingNode(`h${key}`));
                }
              });
              return true;
            } else if (key === '0') {
              event.preventDefault();
              editor.update(() => {
                const selection = $getSelection();
                if ($isRangeSelection(selection)) {
                  $setBlocksType(selection, () => $createParagraphNode());
                }
              });
              return true;
            }
          }
          return false;
        },
        COMMAND_PRIORITY_NORMAL,
      ),
    );
  }, [editor, updateToolbar]);

  const applyStyle = (styles) => {
    editor.update(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) {
        $patchStyleText(selection, styles);
      }
    });
  };

  const formatHeading = (headingType) => {
    if (blockType !== headingType) {
      editor.update(() => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) {
          $setBlocksType(selection, () => $createHeadingNode(headingType));
        }
      });
    }
  };

  return (
    <Toolbar className="editor-toolbar">
      <div className="toolbar-group">
        <mdui-button-icon
          disabled={!canUndo ? true : undefined}
          onClick={() => editor.dispatchCommand(UNDO_COMMAND, undefined)}
          icon="undo--outlined"
        ></mdui-button-icon>
        <mdui-button-icon
          disabled={!canRedo ? true : undefined}
          onClick={() => editor.dispatchCommand(REDO_COMMAND, undefined)}
          icon="redo--outlined"
        ></mdui-button-icon>
      </div>

      <mdui-divider vertical></mdui-divider>

      <div className="toolbar-group">
        <mdui-select
          value={fontFamily}
          onChange={(e) => applyStyle({ "font-family": e.target.value })}
          style={{ width: "130px" }}
        >
          {FONT_FAMILY_OPTIONS.map((opt) => (
            <mdui-menu-item key={opt.value} value={opt.value}>
              {opt.label}
            </mdui-menu-item>
          ))}
        </mdui-select>

        <mdui-select
          value={fontSize}
          onChange={(e) => applyStyle({ "font-size": e.target.value })}
          style={{ width: "80px" }}
        >
          {FONT_SIZE_OPTIONS.map((size) => (
            <mdui-menu-item key={size} value={size}>
              {size}
            </mdui-menu-item>
          ))}
        </mdui-select>
      </div>

      <mdui-divider vertical></mdui-divider>

      <div className="toolbar-group">
        <mdui-button-icon
          variant={isBold ? "filled" : undefined}
          onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, "bold")}
          icon="format_bold--outlined"
        ></mdui-button-icon>
        <mdui-button-icon
          variant={isItalic ? "filled" : undefined}
          onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, "italic")}
          icon="format_italic--outlined"
        ></mdui-button-icon>
        <mdui-button-icon
          variant={isUnderline ? "filled" : undefined}
          onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, "underline")}
          icon="format_underlined--outlined"
        ></mdui-button-icon>
        <mdui-button-icon
          variant={isStrikethrough ? "filled" : undefined}
          onClick={() =>
            editor.dispatchCommand(FORMAT_TEXT_COMMAND, "strikethrough")
          }
          icon="format_strikethrough--outlined"
        ></mdui-button-icon>
      </div>

      <mdui-divider vertical></mdui-divider>

      <div className="toolbar-group">
        <mdui-dropdown>
          <mdui-button-icon slot="trigger" icon="format_color_text--outlined"></mdui-button-icon>
          <mdui-menu>
            <ColorGrid>
              {COLORS.map((color) => (
                <ColorButton
                  key={color}
                  style={{ backgroundColor: color }}
                  onClick={() => applyStyle({ color })}
                />
              ))}
            </ColorGrid>
          </mdui-menu>
        </mdui-dropdown>

        <mdui-dropdown>
          <mdui-button-icon slot="trigger" icon="format_color_fill--outlined"></mdui-button-icon>
          <mdui-menu>
            <ColorGrid>
              <ColorButton
                style={{ backgroundColor: "transparent", border: "1px dashed #888" }}
                onClick={() => applyStyle({ "background-color": "transparent" })}
              />
              {COLORS.map((color) => (
                <ColorButton
                  key={color}
                  style={{ backgroundColor: color }}
                  onClick={() => applyStyle({ "background-color": color })}
                />
              ))}
            </ColorGrid>
          </mdui-menu>
        </mdui-dropdown>
      </div>

      <mdui-divider vertical></mdui-divider>

      <div className="toolbar-group">
        <mdui-select
          value={blockType.startsWith("h") ? blockType : "paragraph"}
          onChange={(e) => {
            const val = e.target.value;
            if (val === "paragraph") {
               editor.update(() => {
                const selection = $getSelection();
                if ($isRangeSelection(selection)) {
                  $setBlocksType(selection, () => $createParagraphNode());
                }
              });
            } else {
              formatHeading(val);
            }
          }}
          style={{ width: "120px" }}
        >
          <mdui-menu-item value="paragraph">Normal</mdui-menu-item>
          <mdui-menu-item value="h1">Heading 1</mdui-menu-item>
          <mdui-menu-item value="h2">Heading 2</mdui-menu-item>
          <mdui-menu-item value="h3">Heading 3</mdui-menu-item>
          <mdui-menu-item value="h4">Heading 4</mdui-menu-item>
          <mdui-menu-item value="h5">Heading 5</mdui-menu-item>
          <mdui-menu-item value="h6">Heading 6</mdui-menu-item>
        </mdui-select>
      </div>

      <mdui-divider vertical></mdui-divider>

      <div className="toolbar-group">
        <mdui-button-icon
          onClick={() => editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, "left")}
          icon="format_align_left--outlined"
        ></mdui-button-icon>
        <mdui-button-icon
          onClick={() => editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, "center")}
          icon="format_align_center--outlined"
        ></mdui-button-icon>
        <mdui-button-icon
          onClick={() => editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, "right")}
          icon="format_align_right--outlined"
        ></mdui-button-icon>
        <mdui-button-icon
          onClick={() => editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, "justify")}
          icon="format_align_justify--outlined"
        ></mdui-button-icon>
      </div>

      <mdui-divider vertical></mdui-divider>

      <div className="toolbar-group">
        <input
          type="file"
          accept="image/*"
          ref={fileInputRef}
          onChange={handleImageUpload}
          style={{ display: "none" }}
        />
        <mdui-button-icon
          onClick={() => fileInputRef.current?.click()}
          title="사진 삽입"
        >
          <ImageIcon size={18} />
        </mdui-button-icon>
        <mdui-button-icon
          onClick={() => editor.dispatchCommand(INSERT_EQUATION_COMMAND, undefined)}
          title="수식 삽입 (Ctrl+O)"
        >
          <Sigma size={18} />
        </mdui-button-icon>
        <mdui-button-icon
          onClick={() => editor.dispatchCommand(INSERT_TOC_BLOCK_COMMAND, undefined)}
          title="문서 내 목차 블록 삽입"
        >
          <List size={18} />
        </mdui-button-icon>
      </div>

      <mdui-divider vertical></mdui-divider>

      {/* 주석 달기 버튼 — 텍스트를 선택했을 때만 활성화 */}
      <div className="toolbar-group">
        <mdui-button-icon
          disabled={!hasSelection ? true : undefined}
          onMouseDown={(e) => e.preventDefault()}
          onPointerDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.preventDefault();
            const commentId = `comment-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
            editor.dispatchCommand(ADD_COMMENT_COMMAND, commentId);
          }}
          title="주석 달기 (텍스트 선택 후 클릭)"
        >
          <MessageSquarePlus size={18} />
        </mdui-button-icon>
      </div>
    </Toolbar>
  );
}

const Toolbar = styled.div`
  display: flex;
  background: rgb(var(--mdui-color-surface-container));
  padding: 8px 16px;
  border-bottom: 1px solid rgb(var(--mdui-color-outline-variant));
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  position: sticky;
  top: 0;
  z-index: 10;

  .toolbar-group {
    display: flex;
    align-items: center;
    gap: 4px;
  }
`;

const ColorGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  padding: 12px;
`;

const ColorButton = styled.button`
  width: 24px;
  height: 24px;
  border-radius: 4px;
  border: 1px solid rgb(var(--mdui-color-outline-variant));
  cursor: pointer;
  padding: 0;
  transition: transform 0.1s;

  &:hover {
    transform: scale(1.1);
    box-shadow: var(--mdui-elevation-level1);
  }
`;

