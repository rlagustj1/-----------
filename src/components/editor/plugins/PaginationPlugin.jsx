"use client";

import { useEffect, useRef } from "react";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getRoot, $getNodeByKey } from "lexical";
import {
    $createPageBreakNode,
    $isPageBreakNode,
} from "../nodes/PageBreakNode";

// A4 페이지 치수 (mm)
const A4_HEIGHT_MM = 297;
const TOP_PADDING_MM = 15;
const BOTTOM_PADDING_MM = 25;
const USABLE_HEIGHT_MM = A4_HEIGHT_MM - TOP_PADDING_MM - BOTTOM_PADDING_MM; // 257mm

// mm → px 변환 (CSS 기준 96 DPI)
const MM_TO_PX = 96 / 25.4;
const PAGE_CONTENT_HEIGHT_PX = USABLE_HEIGHT_MM * MM_TO_PX; // ~968px

export default function PaginationPlugin() {
    const [editor] = useLexicalComposerContext();
    const isRecalculating = useRef(false);
    const timeoutRef = useRef(null);
    const rafRef = useRef(null);

    useEffect(() => {
        const recalculate = () => {
            if (isRecalculating.current) return;

            // 1단계: 현재 노드 정보 읽기
            let contentNodeKeys = [];
            let existingBreakKeys = [];

            editor.getEditorState().read(() => {
                const root = $getRoot();
                root.getChildren().forEach((child) => {
                    if ($isPageBreakNode(child)) {
                        existingBreakKeys.push(child.getKey());
                    } else {
                        contentNodeKeys.push(child.getKey());
                    }
                });
            });

            // 2단계: DOM 요소 높이 측정
            const breakBeforeKeys = [];
            let accumulatedHeight = 0;

            for (const key of contentNodeKeys) {
                const element = editor.getElementByKey(key);
                if (!element) continue;

                const style = window.getComputedStyle(element);
                const marginTop = parseFloat(style.marginTop) || 0;
                const marginBottom = parseFloat(style.marginBottom) || 0;
                const nodeHeight = element.offsetHeight + marginTop + marginBottom;

                // 이 노드를 추가하면 페이지를 초과하는 경우
                if (
                    accumulatedHeight + nodeHeight > PAGE_CONTENT_HEIGHT_PX &&
                    accumulatedHeight > 0
                ) {
                    breakBeforeKeys.push(key);
                    accumulatedHeight = nodeHeight; // 다음 페이지에서 다시 시작
                } else {
                    accumulatedHeight += nodeHeight;
                }
            }

            // 3단계: 변경이 필요한지 확인
            let needsUpdate = false;

            if (breakBeforeKeys.length !== existingBreakKeys.length) {
                needsUpdate = true;
            } else if (breakBeforeKeys.length > 0) {
                // 위치가 바뀌었는지 확인
                needsUpdate = true; // 단순화: 항상 다시 계산
            } else if (existingBreakKeys.length > 0) {
                needsUpdate = true; // 기존 break가 있으나 새로운 것은 없음 → 제거 필요
            }

            if (!needsUpdate) return;

            // 4단계: 에디터 업데이트
            isRecalculating.current = true;

            editor.update(
                () => {
                    // 기존 페이지 브레이크 제거
                    const root = $getRoot();
                    root.getChildren().forEach((child) => {
                        if ($isPageBreakNode(child)) {
                            child.remove();
                        }
                    });

                    // 새 페이지 브레이크 삽입
                    for (const key of breakBeforeKeys) {
                        const node = $getNodeByKey(key);
                        if (node) {
                            const pageBreak = $createPageBreakNode();
                            node.insertBefore(pageBreak);
                        }
                    }
                },
                { tag: "pagination" }
            );

            // 재계산 잠금 해제 (DOM 업데이트 후)
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    isRecalculating.current = false;
                });
            });
        };

        const scheduleRecalculation = () => {
            clearTimeout(timeoutRef.current);
            cancelAnimationFrame(rafRef.current);

            timeoutRef.current = setTimeout(() => {
                rafRef.current = requestAnimationFrame(() => {
                    requestAnimationFrame(recalculate);
                });
            }, 200);
        };

        // 에디터 업데이트 감지
        const unregister = editor.registerUpdateListener(({ tags }) => {
            // 자체 업데이트(pagination)는 무시하여 무한 루프 방지
            if (tags.has("pagination")) return;
            scheduleRecalculation();
        });

        // 초기 계산
        scheduleRecalculation();

        // 윈도우 리사이즈 대응
        const handleResize = () => scheduleRecalculation();
        window.addEventListener("resize", handleResize);

        return () => {
            unregister();
            clearTimeout(timeoutRef.current);
            cancelAnimationFrame(rafRef.current);
            window.removeEventListener("resize", handleResize);
        };
    }, [editor]);

    return null;
}
