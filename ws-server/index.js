/**
 * y-websocket standalone 서버
 * One Report 실시간 협업용 WebSocket 중계 서버
 *
 * 실행: node ws-server/index.js
 * 기본 포트: 1234 (WS_PORT 환경변수로 변경 가능)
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
  const docName = req.url?.slice(1).split("?")[0] || "default";
  console.log(`[ws-server] Client connected to room: ${docName}`);
  // y-websocket 내부에서 room 이름(= document ID)별로 Y.Doc을 자동 관리
  setupWSConnection(conn, req, {
    // 문서 이름: URL path에서 추출 (/doc/{documentId})
    docName,
    // gc: true → 삭제된 내용 정리 (권장)
    gc: true,
  });
});

server.listen(PORT, HOST, () => {
  console.log(`✅ One Report Yjs WS Server running on ws://${HOST}:${PORT}`);
});

