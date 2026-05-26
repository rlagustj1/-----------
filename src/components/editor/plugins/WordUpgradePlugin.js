"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  $getSelection,
  $isRangeSelection,
  SELECTION_CHANGE_COMMAND,
  COMMAND_PRIORITY_LOW,
} from "lexical";
import { mergeRegister } from "@lexical/utils";
import styled from "styled-components";
import { Sparkles, Loader2, X, ArrowUpRight } from "lucide-react";
import { getWordUpgradeSuggestions } from "@/lib/openai";

/* ─── 플러그인 ─── */

export default function WordUpgradePlugin() {
  const [editor] = useLexicalComposerContext();
  const [selectedText, setSelectedText] = useState("");
  const [toolbarPos, setToolbarPos] = useState(null);
  const [suggestions, setSuggestions] = useState(null);
  const [loading, setLoading] = useState(false);
  const [panelPos, setPanelPos] = useState(null);
  const timeoutRef = useRef(null);

  // 선택 변경 감지
  const handleSelectionChange = useCallback(() => {
    // 추천 패널이 열려 있으면 무시
    if (suggestions || loading) return;

    editor.getEditorState().read(() => {
      const selection = $getSelection();

      if ($isRangeSelection(selection) && !selection.isCollapsed()) {
        const text = selection.getTextContent().trim();

        if (text.length >= 1 && text.length <= 60) {
          setSelectedText(text);

          const nativeSel = window.getSelection();
          if (nativeSel && nativeSel.rangeCount > 0) {
            const range = nativeSel.getRangeAt(0);
            const rect = range.getBoundingClientRect();
            setToolbarPos({
              top: rect.top - 46,
              left: rect.left + rect.width / 2,
            });
          }
        } else {
          setSelectedText("");
          setToolbarPos(null);
        }
      } else {
        setSelectedText("");
        setToolbarPos(null);
      }
    });
  }, [editor, suggestions, loading]);

  // 셀렉션 커맨드 등록
  useEffect(() => {
    return mergeRegister(
      editor.registerCommand(
        SELECTION_CHANGE_COMMAND,
        () => {
          clearTimeout(timeoutRef.current);
          timeoutRef.current = setTimeout(handleSelectionChange, 250);
          return false;
        },
        COMMAND_PRIORITY_LOW,
      ),
    );
  }, [editor, handleSelectionChange]);

  // 외부 클릭으로 패널 닫기
  useEffect(() => {
    const handleMouseDown = (e) => {
      if (!e.target.closest("[data-word-upgrade]")) {
        setSuggestions(null);
        setPanelPos(null);
        setLoading(false);
      }
    };
    document.addEventListener("mousedown", handleMouseDown);
    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, []);

  // AI 추천 요청
  const handleUpgrade = async () => {
    if (!selectedText || loading) return;

    setLoading(true);
    setPanelPos({ ...toolbarPos });
    setToolbarPos(null);

    try {
      const results = await getWordUpgradeSuggestions(selectedText);
      setSuggestions(Array.isArray(results) ? results : []);
    } catch (err) {
      console.error("Word upgrade error:", err);
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  };

  // 추천 단어 적용
  const handleApply = (word) => {
    editor.update(() => {
      const selection = $getSelection();
      if ($isRangeSelection(selection)) {
        selection.insertText(word);
      }
    });

    setSuggestions(null);
    setPanelPos(null);
    setToolbarPos(null);
    setSelectedText("");
  };

  // 패널 닫기
  const handleClose = () => {
    setSuggestions(null);
    setPanelPos(null);
    setLoading(false);
  };

  return (
    <>
      {/* 드래그 시 나타나는 추천 버튼 */}
      {toolbarPos && selectedText && !suggestions && !loading && (
        <FloatingToolbar
          data-word-upgrade="true"
          style={{
            top: `${toolbarPos.top}px`,
            left: `${toolbarPos.left}px`,
            transform: "translateX(-50%)",
          }}
        >
          <UpgradeButton onClick={handleUpgrade}>
            <Sparkles size={13} />
            AI 표현 추천
          </UpgradeButton>
        </FloatingToolbar>
      )}

      {/* 추천 결과 패널 */}
      {(loading || suggestions) && panelPos && (
        <SuggestionsPanel
          data-word-upgrade="true"
          style={{
            top: `${panelPos.top}px`,
            left: `${panelPos.left}px`,
            transform: "translateX(-50%)",
          }}
        >
          <PanelHeader>
            <div className="title">
              <Sparkles size={12} />
              <span className="selected-text">
                &quot;{selectedText}&quot;
              </span>{" "}
              대체 추천
            </div>
            <button className="close-btn" onClick={handleClose}>
              <X size={14} />
            </button>
          </PanelHeader>

          {loading ? (
            <LoadingBox>
              <Loader2 size={22} className="spinner" />
              <p>표현을 찾고 있습니다...</p>
            </LoadingBox>
          ) : suggestions && suggestions.length > 0 ? (
            suggestions.map((item, idx) => (
              <SuggestionItem key={idx} onClick={() => handleApply(item.word)}>
                <div className="word-row">
                  <span className="word">{item.word}</span>
                  <ArrowUpRight size={14} className="arrow" />
                </div>
                <div className="reason">{item.reason}</div>
              </SuggestionItem>
            ))
          ) : (
            <p
              style={{
                padding: "16px",
                textAlign: "center",
                color: "rgb(var(--mdui-color-on-surface-variant))",
                fontSize: "0.82rem",
              }}
            >
              추천할 대체 표현이 없습니다.
            </p>
          )}
        </SuggestionsPanel>
      )}
    </>
  );
}

/* ─── 스타일 ─── */

const FloatingToolbar = styled.div`
  position: fixed;
  z-index: 200;
  display: flex;
  align-items: center;
  background: rgb(var(--mdui-color-surface-container-highest));
  border: 1px solid rgb(var(--mdui-color-outline-variant));
  border-radius: 10px;
  padding: 4px;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.25);
  backdrop-filter: blur(16px);
`;

const UpgradeButton = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border: none;
  border-radius: 8px;
  background: rgb(var(--mdui-color-primary));
  color: rgb(var(--mdui-color-on-primary));
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;

  &:hover {
    filter: brightness(1.12);
    transform: scale(1.03);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
  }
`;

const SuggestionsPanel = styled.div`
  position: fixed;
  z-index: 200;
  background: rgb(var(--mdui-color-surface-container-highest));
  border: 1px solid rgb(var(--mdui-color-outline-variant));
  border-radius: 14px;
  padding: 14px;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.2);
  backdrop-filter: blur(20px);
  min-width: 260px;
  max-width: 340px;
`;

const PanelHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgb(var(--mdui-color-outline-variant));

  .title {
    font-size: 0.78rem;
    color: rgb(var(--mdui-color-on-surface-variant));
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .selected-text {
    color: rgb(var(--mdui-color-primary));
    font-weight: 600;
  }

  .close-btn {
    background: transparent;
    border: none;
    color: rgb(var(--mdui-color-on-surface-variant));
    cursor: pointer;
    padding: 2px;
    border-radius: 4px;
    display: flex;
    align-items: center;
    transition: color 0.15s;

    &:hover {
      color: rgb(var(--mdui-color-on-surface));
    }
  }
`;

const SuggestionItem = styled.button`
  display: block;
  width: 100%;
  text-align: left;
  padding: 10px 12px;
  border: 1px solid rgb(var(--mdui-color-outline-variant));
  border-radius: 10px;
  background: rgb(var(--mdui-color-surface-container));
  color: rgb(var(--mdui-color-on-surface));
  cursor: pointer;
  transition: all 0.15s;
  margin-bottom: 6px;
  font-family: inherit;

  &:last-child {
    margin-bottom: 0;
  }

  &:hover {
    background: rgb(var(--mdui-color-surface-container-high));
    border-color: rgb(var(--mdui-color-primary));
    transform: translateX(2px);
  }

  .word-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 4px;
  }

  .word {
    font-weight: 600;
    font-size: 0.92rem;
    color: rgb(var(--mdui-color-primary));
  }

  .arrow {
    color: rgb(var(--mdui-color-outline));
    transition: color 0.15s;
  }

  &:hover .arrow {
    color: rgb(var(--mdui-color-primary));
  }

  .reason {
    font-size: 0.72rem;
    color: rgb(var(--mdui-color-on-surface-variant));
    line-height: 1.45;
  }
`;

const LoadingBox = styled.div`
  padding: 24px;
  text-align: center;
  color: rgb(var(--mdui-color-on-surface-variant));

  p {
    font-size: 0.8rem;
    margin-top: 10px;
  }

  .spinner {
    display: inline-block;
    animation: wuSpin 1s linear infinite;
  }

  @keyframes wuSpin {
    to { transform: rotate(360deg); }
  }
`;
