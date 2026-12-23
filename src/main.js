import * as monaco from 'monaco-editor';
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import TsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker';
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { MonacoBinding } from 'y-monaco';
import './style.css';

self.MonacoEnvironment = {
  getWorker: (_id, label) => (label === 'javascript' || label === 'typescript' ? new TsWorker() : new EditorWorker()),
};

const $ = (id) => document.getElementById(id);
let room = location.hash.slice(1);
if (!/^[a-z0-9-]{1,40}$/.test(room)) {
  room = crypto.getRandomValues(new Uint32Array(2)).join('-');
  history.replaceState(null, '', `#${room}`);
}
addEventListener('hashchange', () => location.reload());
$('room').textContent = `Room ${room}`;

const doc = new Y.Doc();
const wsUrl = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
const provider = new WebsocketProvider(wsUrl, room, doc);
const meta = doc.getMap('meta');

const editor = monaco.editor.create($('editor'), {
  theme: 'vs-dark', automaticLayout: true, fontSize: 15, minimap: { enabled: false },
});
const model = editor.getModel();
model.setEOL(monaco.editor.EndOfLineSequence.LF); // same offsets on Windows and Linux
new MonacoBinding(doc.getText('code'), model, new Set([editor]), provider.awareness);

const applyLanguage = () => {
  const lang = meta.get('language') || 'javascript';
  $('language').value = lang;
  monaco.editor.setModelLanguage(model, lang);
};
meta.observe(applyLanguage);
applyLanguage();
$('language').onchange = (e) => meta.set('language', e.target.value);

// Colors come from the client id, so a remote user cannot inject CSS through them.
const color = (id) => `hsl(${(id * 137) % 360} 80% 65%)`;
const readName = () => { try { return localStorage.getItem('name'); } catch { return null; } };
$('name').value = readName() || `Guest ${doc.clientID % 1000}`;
const announce = () => provider.awareness.setLocalStateField('user', { name: $('name').value });
$('name').oninput = () => {
  announce();
  try { localStorage.setItem('name', $('name').value); } catch {}
};
announce();

const cursorStyles = document.head.appendChild(document.createElement('style'));
const renderUsers = () => {
  let css = '';
  const items = [...provider.awareness.getStates()].map(([id, state]) => {
    const name = String(state.user?.name || 'Guest').slice(0, 20);
    const li = document.createElement('li');
    li.textContent = id === doc.clientID ? `${name} (you)` : name;
    li.style.borderColor = color(id);
    const safe = name.replace(/[^\p{L}\p{N} _.-]/gu, '');
    css += `.yRemoteSelection-${id}{background:hsl(${(id * 137) % 360} 80% 65% / .25)}
.yRemoteSelectionHead-${id}{border-color:${color(id)}}
.yRemoteSelectionHead-${id}::after{content:"${safe}";background:${color(id)}}`;
    return li;
  });
  $('users').replaceChildren(...items);
  cursorStyles.textContent = css;
};
provider.awareness.on('change', renderUsers);
renderUsers();

provider.on('status', ({ status }) => {
  $('status').textContent = status === 'connected' ? 'Connected' : 'Reconnecting';
  $('status').className = status;
});

$('share').onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    $('share').textContent = 'Link copied';
  } catch {
    $('share').textContent = 'Copy from address bar';
  }
  setTimeout(() => ($('share').textContent = 'Copy invite link'), 2000);
};
$('download').onclick = () => {
  const ext = { javascript: 'js', typescript: 'ts', python: 'py', cpp: 'cpp', java: 'java' }[model.getLanguageId()] || 'txt';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([model.getValue()], { type: 'text/plain' }));
  a.download = `${room}.${ext}`;
  a.click();
  URL.revokeObjectURL(a.href);
};
