import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { WebSocket } from 'ws';
import { serveRooms } from '../service.mjs';
import { Room } from '../room.mjs';
import GameManager from '../../js/gameManager.js';
import { LEVELS, targetNumber } from '../../js/levels.js';
import { captureRound, captureBoard, makeCells } from '../../js/coopState.js';

function create(level, mode = 'untimed', found = 0) {
  const g = new GameManager(393, 852);
  g.initGame(LEVELS[level - 1].count, level, mode);
  for (let i = 0; i < found; i++) g.handleCorrectClick(g.polygons.find(p => p.number === g.currentNumber));
  g.pauseTimer();
  const data = { type: 'create', state: captureRound(g), board: captureBoard(g), skills: [], stock: 4 };
  g.reset();
  return data;
}

test('two sockets: mid-round, stale simultaneous tap, permissions, pause, reconnect, single win', {timeout: process.env.COOP_TEST_URL ? 30000 : 6000}, async t => {
  const server = createServer();
  let endpoint = process.env.COOP_TEST_URL;
  if (!endpoint) {
    serveRooms(server);
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    endpoint = 'ws://127.0.0.1:' + server.address().port + '/coop';
  }
  const sockets = [];
  t.after(() => { for (const s of sockets) s.terminate(); if (server.listening) server.close(); });
  async function client(request) {
    const s = new WebSocket(endpoint);
    sockets.push(s);
    const messages = [];
    s.on('message', v => messages.push(JSON.parse(v)));
    const send = msg => s.send(JSON.stringify(msg));
    const read = async condition => {
      while (s.readyState === WebSocket.OPEN || messages.length) {
        while (messages.length) {
          const value = messages.shift();
          if (condition(value)) return value;
        }
        if (s.readyState === WebSocket.OPEN) await once(s, 'message');
      }
      throw Error('Room closed before the expected frame arrived');
    };
    await once(s, 'open');
    send(request);
    const hello = await read(() => true);
    return { hello, send, s, frame: check => read(m => m.type === 'frame' && check(m)) };
  }
  const host = await client(create(1, 'timed', 8));
  const room = host.hello.room;
  assert.ok(room);
  const guest = await client({ type: 'join', room });
  assert.deepEqual(guest.hello.board, host.hello.board);
  assert.equal((await client({ type: 'join', room })).hello.reason, 'full');
  assert.equal((await client({ type: 'resume', room, role: 'host', key: guest.hello.key })).hello.reason, 'expired');
  const waiting = await guest.frame(m => m.guest);
  assert.ok(waiting.state.paused);
  host.send({ type: 'play' });
  const live = await guest.frame(m => m.started);
  guest.send({ type: 'hint', rev: live.rev });
  guest.send({ type: 'tap', rev: live.rev, cell: 8 });
  host.send({ type: 'tap', rev: live.rev, cell: 8 });
  const hit = await host.frame(m => m.state.found === 9);
  assert.equal(hit.state.hints, 0);
  host.send({ type: 'tap', rev: live.rev, cell: 9 });
  host.send({ type: 'hint', rev: hit.rev });
  assert.equal((await host.frame(m => m.state.hints === 1)).stock, 3);
  host.send({ type: 'pause' });
  const paused = await guest.frame(m => m.state.paused);
  assert.equal(paused.state.found, 9);
  guest.s.terminate();
  await host.frame(m => !m.guest);
  const other = await client({ type: 'resume', role: 'guest', room, key: guest.hello.key });
  host.send({ type: 'play' });
  const back = await other.frame(m => !m.state.paused);
  other.send({ type: 'tap', rev: back.rev, cell: 9 });
  const end = await host.frame(m => m.state.status === 'completed');
  assert.equal(end.state.errors, 0);
  assert.equal(end.state.found, 10);
  assert.equal(end.guestFound, Number(hit.tap.role === 'guest') + 1);
  assert.deepEqual((await other.frame(m => m.state.status === 'completed')).state, end.state);
});

test('all levels, both modes, different screen sizes, shuffle barrier and expiry', () => {
  for (const mode of ['timed', 'untimed']) for (const level of LEVELS) {
    const data = create(level.id, mode);
    const room = new Room(data);
    try {
      const other = new GameManager(320, 568);
      const cells = makeCells(other, data.board);
      other.polygons = cells;
      assert.deepEqual(captureBoard(other), data.board);
      room.members.guest = {};
      room.handle('host', { type: 'play' });
      for (let n = 0; n < level.count; n++) {
        const g = room.game;
        const cell = g.polygons.findIndex(p => p.number === targetNumber(level, n, level.count));
        room.handle(n % 2 ? 'guest' : 'host', { type: 'tap', cell, rev: room.revision });
        assert.equal(g.found, n + 1);
        if (g.shuffle) {
          const rev = room.revision;
          room.tick(room.lastTick + 650);
          room.handle('guest', { type: 'tap', cell: g.polygons.findIndex(p => !p.isClicked), rev });
          assert.equal(g.found, n + 1);
          assert.equal(g.errorCount, 0);
        }
      }
      assert.equal(room.game.gameState, 'completed');
      assert.equal(room.tick(room.finished + 46000), false);
    } finally { room.close(); }
  }
});

test('invalid boards, timeout, tiered host skills and stale taps cannot grant extra rewards', () => {
  const data = create(3, 'timed');
  assert.throws(() => new Room({ ...data, board: [] }), /invalid/);
  assert.throws(() => new Room({ ...data, state: { ...data.state, found: 100 } }), /invalid/);
  const room = new Room({ ...data, skills: ['combo_coin_1', 'eagle_eye_1', 'forgiveness_3'] });
  try {
    room.members.guest = {};
    room.handle('host', { type: 'play' });
    for (let i = 0; i < 20; i++) {
      const msg = { type: 'tap', cell: i, rev: room.revision };
      room.handle(i % 2 ? 'guest' : 'host', msg);
      room.handle('guest', msg);
    }
    assert.equal(room.bestRelay, 20);
    assert.equal(room.game.comboCoins, 90);
    room.game.timeLeft = 4;
    room.tick(room.lastTick + 100);
    assert.equal(room.game.hintedPolygon.number, 21);
    assert.equal(room.stock, 4);
    room.handle('guest', { type: 'tap', cell: 25, rev: room.revision });
    assert.ok(room.game.timeLeft <= 2);
    assert.equal(room.game.errorCount, 1);
    room.game.timerLastUpdate -= 3000;
    room.handle('host', { type: 'tap', cell: 20, rev: room.revision });
    assert.equal(room.game.gameState, 'failed');
    assert.equal(room.game.found, 20);
  } finally { room.close(); }
});
