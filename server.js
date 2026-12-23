import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { WebSocketServer } from 'ws';
import * as Y from 'yjs';
import { setupWSConnection, setPersistence } from '@y/websocket-server/utils';

const ROOM = /^\/ws\/([a-z0-9-]{1,40})$/;

export function createServer({ dataDir = process.env.DATA_DIR || 'data' } = {}) {
  fs.mkdirSync(dataDir, { recursive: true });
  const file = (room) => path.join(dataDir, `${room}.bin`);
  const save = (room, doc) => {
    fs.writeFileSync(file(room) + '.tmp', Y.encodeStateAsUpdate(doc));
    fs.renameSync(file(room) + '.tmp', file(room));
  };
  const pending = new Map();
  const flush = (room) => {
    const job = pending.get(room);
    if (!job) return;
    clearTimeout(job.timer);
    pending.delete(room);
    save(room, job.doc);
  };

  setPersistence({
    bindState(room, doc) {
      if (fs.existsSync(file(room))) Y.applyUpdate(doc, fs.readFileSync(file(room)));
      doc.on('update', () => {
        if (pending.has(room)) return;
        pending.set(room, { doc, timer: setTimeout(() => flush(room), 1000) });
      });
    },
    async writeState(room, doc) { flush(room); save(room, doc); },
  });

  const app = express();
  app.get('/health', (_req, res) => res.json({ ok: true }));
  app.use(express.static(new URL('./dist', import.meta.url).pathname));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true, maxPayload: 2 * 1024 * 1024 });
  server.on('upgrade', (req, socket, head) => {
    const match = ROOM.exec(req.url.split('?')[0]);
    if (!match) return socket.destroy();
    wss.handleUpgrade(req, socket, head, (ws) => setupWSConnection(ws, req, { docName: match[1] }));
  });
  server.flushAll = () => [...pending.keys()].forEach(flush);
  return server;
}

if (import.meta.filename === process.argv[1]) {
  const server = createServer();
  const port = process.env.PORT || 3000;
  server.listen(port, () => console.log(`CodeShare on http://localhost:${port}`));
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { server.flushAll(); process.exit(0); });
}
