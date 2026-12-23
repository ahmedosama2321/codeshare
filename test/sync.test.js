import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as Y from 'yjs';
import WebSocket from 'ws';
import { WebsocketProvider } from 'y-websocket';
import { createServer } from '../server.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test('two clients converge and the room is saved', async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-'));
  const server = createServer({ dataDir });
  await new Promise((r) => server.listen(0, r));
  const url = `ws://localhost:${server.address().port}/ws`;
  const clients = [new Y.Doc(), new Y.Doc()].map((doc) => ({
    doc,
    provider: new WebsocketProvider(url, 'test-room', doc, { WebSocketPolyfill: WebSocket, disableBc: true }),
  }));
  const [a, b] = clients.map((c) => c.doc.getText('code'));
  await wait(400);
  a.insert(0, 'cat');
  await wait(400);
  a.insert(0, 'the ');
  b.insert(3, 's');
  await wait(400);
  assert.equal(a.toString(), 'the cats');
  assert.equal(b.toString(), 'the cats');
  clients.forEach((c) => c.provider.destroy());
  await wait(400);
  assert.ok(fs.existsSync(path.join(dataDir, 'test-room.bin')));
  server.close();
});
