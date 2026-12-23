# CodeShare

A real-time collaborative code editor. Share a link and write code together, with live cursors and no merge conflicts.

## Features

- **Live collaboration:** every keystroke appears for everyone in the room
- **Conflict-free editing:** concurrent changes merge automatically (CRDT)
- **Presence:** named, colored cursors and selections
- **Private room links:** each link is a separate document
- **Languages:** JavaScript, TypeScript, Python, C++, Java
- **Auto-save and download:** rooms are saved on the server and can be exported as files

## Tech Stack

| Layer | Technology |
|---|---|
| Editor | Monaco Editor |
| Sync | Yjs, y-websocket, y-monaco |
| Server | Node.js, Express, ws |
| Build | Vite |

## Getting Started

Requires Node.js 22.

```bash
git clone https://github.com/ahmedosama2321/codeshare.git
cd codeshare
npm install
npm run dev
```

Open http://localhost:5173, copy the invite link, and open it in a second window.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the server and Vite in development mode |
| `npm test` | Run the sync test |
| `npm run build` | Build the frontend |
| `npm start` | Serve the production build on port 3000 |

## How It Works

Each client keeps a Yjs document. Edits are sent as small binary updates over a WebSocket, and the server relays them to everyone in the same room. Every character has a unique ID, so all clients converge to the same text even when they type at the same moment.

## Project Structure

```
server.js            HTTP + WebSocket server and persistence
index.html           App layout
src/main.js          Editor, sync, and presence
src/style.css        Styles
test/sync.test.js    Two-client sync test
Dockerfile           Production image
```

## Configuration

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | Server port |
| `DATA_DIR` | `data` | Where rooms are saved |

## Limitations

- No accounts: anyone with a room link can edit it
- Code is edited, not executed
- Saved rooms need a persistent disk to survive redeploys

## Author

**Ahmed Osama**, Computer Science & AI student at Pharos University in Alexandria.
[GitHub](https://github.com/ahmedosama2321)
