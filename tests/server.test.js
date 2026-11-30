import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { WebSocket } from 'ws';
import { createApp } from '../server/index.js';

async function open(url, origin) {
  const ws = new WebSocket(url, origin ? { origin } : undefined);
  ws.queue = [];
  ws.on('message', data => ws.queue.push(JSON.parse(data.toString())));
  await once(ws, 'open');
  return ws;
}
async function next(ws, type) {
  const until = Date.now() + 2500;
  while (Date.now() < until) {
    const index = ws.queue.findIndex(m => m.type === type);
    if (index >= 0) return ws.queue.splice(index, 1)[0];
    await new Promise(r => setTimeout(r, 10));
  }
  throw new Error(`Timed out waiting for ${type}; received ${JSON.stringify(ws.queue)}`);
}

test('world sessions, movement, chat and cleanup work together', async t => {
  const { server, wss } = createApp();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { for (const ws of wss.clients) ws.terminate(); wss.close(); server.close(); });
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;
  assert.deepEqual(await (await fetch(`${base}/api/health`)).json(), { ok: true, service: 'rooh-world' });
  const a = await open(`ws://127.0.0.1:${port}/world-socket`, base);
  a.send(JSON.stringify({ type: 'join', name: '<أمل>' }));
  const welcomeA = await next(a, 'welcome');
  assert.equal(welcomeA.players[0].name, 'أمل');
  const b = await open(`ws://127.0.0.1:${port}/world-socket`, base);
  b.send(JSON.stringify({ type: 'join', name: 'نور' }));
  const welcomeB = await next(b, 'welcome');
  assert.equal(welcomeB.players.length, 2);
  assert.equal((await next(a, 'joined')).player.name, 'نور');
  b.send(JSON.stringify({ type: 'move', x: 99, y: 5, z: -99 }));
  const movement = await next(a, 'move');
  assert.deepEqual([movement.x, movement.y, movement.z], [24, 5, -24]);
  b.send(JSON.stringify({ type: 'chat', text: 'أهلًا <عالم>' }));
  const chat = await next(a, 'chat');
  assert.equal(chat.text, 'أهلًا عالم');
  assert.equal(chat.name, 'نور');
  assert.equal((await next(b, 'chat')).text, chat.text);
  b.close();
  assert.equal((await next(a, 'left')).id, welcomeB.id);
  a.close();
});

test('cross-origin websocket connections are rejected', async t => {
  const { server, wss } = createApp();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { wss.close(); server.close(); });
  const port = server.address().port;
  const socket = new WebSocket(`ws://127.0.0.1:${port}/world-socket`, { origin: 'https://untrusted.example' });
  const [err] = await once(socket, 'error');
  assert.ok(err);
});
