import express from 'express';
import { createServer } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const MAX_CLIENTS = 24;
const COLORS = ['#f3cda1', '#a9d5d2', '#d4c0ed', '#f2b5a9', '#c2d9ad'];
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'rooh-world' }));
  app.use(express.static(join(root, 'dist'), { maxAge: '1h', index: false }));
  app.get('*', (_req, res) => res.sendFile(join(root, 'dist/index.html')));
  const server = createServer(app);
  const wss = new WebSocketServer({ noServer: true, maxPayload: 2048 });
  const players = new Map();
  const broadcast = (message, except) => {
    const data = JSON.stringify(message);
    for (const client of wss.clients) if (client !== except && client.readyState === WebSocket.OPEN) client.send(data);
  };
  server.on('upgrade', (req, socket, head) => {
    // Browsers send Origin. Reject cross-origin websocket requests when it is present.
    try {
      const origin = req.headers.origin && new URL(req.headers.origin);
      if (req.url?.split('?')[0] !== '/world-socket' || (origin && origin.host !== req.headers.host) || wss.clients.size >= MAX_CLIENTS) {
        socket.destroy(); return;
      }
    } catch { socket.destroy(); return; }
    wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req));
  });
  wss.on('connection', ws => {
    const id = randomUUID();
    let joined = false;
    let lastMove = 0;
    let lastChat = 0;
    let burstStart = Date.now();
    let messagesInBurst = 0;
    ws.on('error', () => {});
    ws.on('message', data => {
      const now = Date.now();
      if (now - burstStart > 1000) { burstStart = now; messagesInBurst = 0; }
      if (++messagesInBurst > 30) { ws.close(1008, 'Too many messages'); return; }
      let msg;
      try { msg = JSON.parse(data.toString()); } catch { return; }
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'join' && !joined) {
        const name = typeof msg.name === 'string' ? msg.name.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 20) : '';
        const player = { id, name: name || 'زائر', color: COLORS[Math.floor(Math.random() * COLORS.length)], x: (Math.random() - .5) * 4, y: 0, z: (Math.random() - .5) * 4 };
        players.set(id, player); joined = true;
        ws.send(JSON.stringify({ type: 'welcome', id, players: [...players.values()] }));
        broadcast({ type: 'joined', player }, ws);
      } else if (msg.type === 'move' && joined && now - lastMove >= 45) {
        if (![msg.x, msg.y, msg.z].every(n => typeof n === 'number' && Number.isFinite(n))) return;
        lastMove = now;
        const p = players.get(id);
        p.x = clamp(msg.x, -24, 24); p.y = clamp(msg.y, 0, 12); p.z = clamp(msg.z, -24, 24);
        broadcast({ type: 'move', id, x: p.x, y: p.y, z: p.z }, ws);
      } else if (msg.type === 'chat' && joined && now - lastChat >= 1500) {
        const text = typeof msg.text === 'string' ? msg.text.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 160) : '';
        if (!text) return;
        lastChat = now;
        broadcast({ type: 'chat', id, name: players.get(id).name, text });
      }
    });
    ws.on('close', () => {
      if (joined) { players.delete(id); broadcast({ type: 'left', id }); }
    });
  });
  return { server, wss };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.env.PORT || process.env.SERVER_PORT || 3001);
  const { server } = createApp();
  server.listen(port, '0.0.0.0', () => console.log(`Rooh listening on 0.0.0.0:${port}`));
}
