"use client";

import React, { useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

/**
 * LaTeX가 포함된 텍스트를 렌더링합니다.
 * 지원하는 패턴:
 *   $$...$$ → 블록(display) 수식
 *   $...$   → 인라인 수식
 *   \[...\] → 블록 수식
 *   \(...\) → 인라인 수식
 */
const renderLatex = (latex, displayMode) => {
    try {
        return katex.renderToString(latex, {
            displayMode,
            throwOnError: false,
            trust: true,
            strict: false,
        });
    } catch {
        return latex;
    }
};

const LatexRenderer = ({ text, style }) => {
    const rendered = useMemo(() => {
        if (!text) return [];

        const parts = [];
        // 정규식: $$...$$, \[...\], $...$, \(...\) 순으로 매칭
        const regex = /\$\$([\s\S]*?)\$\$|\\\[([\s\S]*?)\\\]|\$([^$\n]+?)\$|\\\(([\s\S]*?)\\\)/g;

        let lastIndex = 0;
        let match;

        while ((match = regex.exec(text)) !== null) {
            // 매치 이전의 일반 텍스트
            if (match.index > lastIndex) {
                parts.push({
                    type: "text",
                    content: text.slice(lastIndex, match.index),
                });
            }

            // 블록 수식: $$...$$ 또는 \[...\]
            if (match[1] !== undefined || match[2] !== undefined) {
                const latex = match[1] || match[2];
                parts.push({
                    type: "block-math",
                    content: renderLatex(latex.trim(), true),
                });
            }
            // 인라인 수식: $...$ 또는 \(...\)
            else if (match[3] !== undefined || match[4] !== undefined) {
                const latex = match[3] || match[4];
                parts.push({
                    type: "inline-math",
                    content: renderLatex(latex.trim(), false),
                });
            }

            lastIndex = match.index + match[0].length;
        }

        // 남은 텍스트
        if (lastIndex < text.length) {
            parts.push({
                type: "text",
                content: text.slice(lastIndex),
            });
        }

        return parts;
    }, [text]);

    return (
        <span style={style}>
            {rendered.map((part, i) => {
                if (part.type === "text") {
                    return <span key={i}>{part.content}</span>;
                }
                if (part.type === "block-math") {
                    return (
                        <div
                            key={i}
                            style={{
                                margin: "10px 0",
                                overflowX: "auto",
                                textAlign: "center",
                            }}
                            dangerouslySetInnerHTML={{ __html: part.content }}
                        />
                    );
                }
                if (part.type === "inline-math") {
                    return (
                        <span
                            key={i}
                            dangerouslySetInnerHTML={{ __html: part.content }}
                        />
                    );
                }
                return null;
            })}
        </span>
    );
};

export default LatexRenderer;
