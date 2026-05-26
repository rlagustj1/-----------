/**
 * y-websocket standalone 서버
 * One Report 실시간 협업용 WebSocket 중계 서버
 *
 * 실행: node ws-server/index.js
 * 기본 포트: 1234 (WS_PORT 환경변수로 변경 가능)
 *
 * Nginx를 통해 /ws 경로로 프록시될 때 URL이 /ws/{docId} 형태로 전달됨.
 * req.url에서 /ws prefix를 제거하여 올바른 docName을 추출합니다.
 */

const http = require("http");
const { WebSocketServer } = require("ws");
const { setupWSConnection } = require("y-websocket/bin/utils");

const PORT = parseInt(process.env.WS_PORT || "1234", 10);
const HOST = process.env.WS_HOST || "0.0.0.0";

const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("One Report Yjs WebSocket Server\n");
});

const wss = new WebSocketServer({ server });

wss.on("connection", (conn, req) => {
  // URL에서 path만 추출 (쿼리스트링 제거)
  const rawPath = req.url?.split("?")[0] || "/";
  // Nginx /ws prefix 제거 후 앞뒤 슬래시 제거
  const docName =
    rawPath
      .replace(/^\/+/, "")   // 앞 슬래시 제거
      .replace(/^ws\//, "")  // Nginx /ws prefix 제거
      || "default";

  console.log(`[ws-server] Client connected to room: ${docName}`);

  // y-websocket 내부에서 room 이름(= document ID)별로 Y.Doc을 자동 관리
  setupWSConnection(conn, req, {
    docName,
    gc: true, // 삭제된 내용 정리 (권장)
  });
});

server.listen(PORT, HOST, () => {
  console.log(`✅ One Report Yjs WS Server running on ws://${HOST}:${PORT}`);
});
