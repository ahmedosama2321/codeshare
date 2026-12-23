# CodeShare
Real-time collaborative code editor. Share a link and write code together with live cursors.

**Stack:** Monaco Editor, Yjs (CRDT), WebSockets, Node.js, Express, Vite.

## Features
- Conflict-free editing, live cursors and selections
- Private room links, shared language mode, file download
- Rooms are saved to disk and restored after a restart

## Run
    npm install
    npm run dev      # http://localhost:5173
    npm test
    npm run build && npm start   # production, http://localhost:3000

## How it works
Each client holds a Yjs document. Edits are sent as small updates over a WebSocket; the server relays them and saves the state in `data/`. Every character has a unique ID, so concurrent edits merge to the same result.

## Limitations
No accounts: anyone with a room link can edit it. Code is not executed.
