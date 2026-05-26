"use client";

import { useEffect, useRef, useMemo } from "react";
import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";

/**
 * Yjs Y.Doc + WebsocketProvider를 초기화하고 정리하는 커스텀 훅
 *
 * @param {string} documentId  - 문서 고유 ID (Room 이름으로 사용)
 * @param {object} options
 * @param {string} options.wsUrl        - WebSocket 서버 URL (default: ws://localhost:1234)
 * @param {string} options.username     - 현재 사용자 이름 (Awareness에 바인딩)
 * @param {string} options.userColor    - 현재 사용자 커서 색상
 * @param {boolean} options.enabled     - false이면 연결하지 않음 (SSR 등 환경 대응)
 * @returns {{ ydoc: Y.Doc, provider: WebsocketProvider|null }}
 */
const getWsUrl = () => {
  if (typeof window === "undefined") return "ws://localhost:1234";
  
  if (process.env.NEXT_PUBLIC_YJS_WS_URL) {
    return process.env.NEXT_PUBLIC_YJS_WS_URL;
  }
  
  const hostname = window.location.hostname;
  if (hostname === "localhost" || hostname === "127.0.0.1" || hostname.startsWith("192.168.")) {
    return `ws://${hostname}:1234`;
  }
  
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws`;
};

const DEFAULT_WS_URL = getWsUrl();

export function useYjsProvider(documentId, {
  wsUrl = DEFAULT_WS_URL,
  username = "익명",
  userColor = "#6750A4",
  enabled = true,
} = {}) {
  // Y.Doc은 documentId가 바뀌지 않는 한 유지
  const ydoc = useMemo(() => new Y.Doc(), [documentId]);
  const providerRef = useRef(null);

  useEffect(() => {
    if (!enabled || !documentId || typeof window === "undefined") return;

    // WebsocketProvider 생성
    const provider = new WebsocketProvider(wsUrl, documentId, ydoc, {
      connect: true,
      // 재연결 정책: 최대 30초 간격
      maxBackoffTime: 30000,
    });
    providerRef.current = provider;

    // Awareness: 현재 사용자 정보 브로드캐스트
    provider.awareness.setLocalStateField("user", {
      name: username,
      color: userColor,
      clientId: ydoc.clientID,
    });

    // 연결 상태 로깅 (개발 편의)
    provider.on("status", ({ status }) => {
      if (process.env.NODE_ENV === "development") {
        console.log(`[Yjs] WebSocket status: ${status} (doc: ${documentId})`);
      }
    });

    return () => {
      provider.awareness.setLocalState(null); // 오프라인 처리
      provider.disconnect();
      provider.destroy();
      providerRef.current = null;
    };
  }, [documentId, wsUrl, username, userColor, enabled, ydoc]);

  return { ydoc, provider: providerRef.current };
}
