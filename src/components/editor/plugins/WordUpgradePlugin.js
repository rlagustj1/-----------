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
import { getWordUpgradeSuggestions } from "@/lib/gemini";

/* ─── 스타일 ─── */

const FloatingToolbar = styled.div`
  position: fixed;
  z-index: 200;
  display: flex;
  align-items: center;
  background: rgba(12, 12, 22, 0.96);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  padding: 4px;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(16px);
  animation: wuFadeIn 0.18s ease;

  @keyframes wuFadeIn {
    from {
      opacity: 0;
      transform: translateX(-50%) translateY(6px);
    }
    to {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }
  }
`;

const UpgradeButton = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border: none;
  border-radius: 8px;
  background: linear-gradient(135deg, #00d2ff, #7b2ff7);
  color: white;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;

  &:hover {
    filter: brightness(1.15);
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
  background: rgba(12, 12, 22, 0.97);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 14px;
  padding: 14px;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(20px);
  min-width: 260px;
  max-width: 340px;
  animation: wuFadeIn 0.2s ease;
`;

const PanelHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);

  .title {
    font-size: 0.78rem;
    color: var(--text-secondary);
    display: flex;
    align-items: center;
    gap: 5px;
  }

  .selected-text {
    color: var(--primary-color);
    font-weight: 600;
  }

  .close-btn {
    background: transparent;
    border: none;
    color: var(--text-secondary);
    cursor: pointer;
    padding: 2px;
    border-radius: 4px;
    display: flex;
    align-items: center;
    transition: color 0.15s;

    &:hover {
      color: white;
    }
  }
`;

const SuggestionItem = styled.button`
  display: block;
  width: 100%;
  text-align: left;
  padding: 10px 12px;
  border: 1px solid rgba(255, 255, 255, 0.04);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.02);
  color: white;
  cursor: pointer;
  transition: all 0.15s;
  margin-bottom: 6px;
  font-family: inherit;

  &:last-child {
    margin-bottom: 0;
  }

  &:hover {
    background: rgba(0, 210, 255, 0.08);
    border-color: rgba(0, 210, 255, 0.25);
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
    color: var(--primary-color);
  }

  .arrow {
    color: rgba(255, 255, 255, 0.2);
    transition: color 0.15s;
  }

  &:hover .arrow {
    color: var(--primary-color);
  }

  .reason {
    font-size: 0.72rem;
    color: var(--text-secondary);
    line-height: 1.45;
  }
`;

const LoadingBox = styled.div`
  padding: 24px;
  text-align: center;
  color: var(--text-secondary);

  p {
    font-size: 0.8rem;
    margin-top: 10px;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  .spinner {
    animation: spin 1s linear infinite;
    display: inline-block;
  }
`;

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
                COMMAND_PRIORITY_LOW
            )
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
                            <span className="selected-text">"{selectedText}"</span> 대체 추천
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
                                color: "var(--text-secondary)",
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
