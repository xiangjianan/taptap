import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { setTimeout as sleep } from 'node:timers/promises';
import { WebSocket } from 'ws';
import { serveRooms } from '../service.mjs';
import CoopController from '../../js/coopController.js';
import UI from '../../js/ui.js';
import GameManager from '../../js/gameManager.js';
import Campaign from '../../js/levels.js';
import SkillManager from '../../js/skillManager.js';
import ShareManager from '../../js/shareManager.js';
import ItemManager from '../../js/itemManager.js';
import CoinManager from '../../js/coinManager.js';
import AchievementManager from '../../js/achievementManager.js';
import ScoreManager from '../../js/scoreManager.js';

function player(w, h, endpoint) {
  const ui = new UI(w, h);
  const g = new GameManager(w, h);
  const itemManager = new ItemManager();
  const skillManager = new SkillManager();
  g.setSkillManager(skillManager);
  g.setItemManager(itemManager);
  const app = {
    ui, gameManager: g, itemManager, skillManager, campaign: new Campaign(),
    shareManager: new ShareManager(), achievementManager: new AchievementManager(),
    coinManager: new CoinManager(), scoreManager: new ScoreManager(),
    soundManager: { playClick() {}, playComplete() {}, playFail() {}, playError() {}, playCoin() {} },
    loadGameMode: () => 'untimed',
    backToMenu: () => { g.reset(); ui.initMenu(); },
    startGame: (n, level) => { g.initGame(n, level, 'timed'); ui.initGame(); }
  };
  app.backToMenu();
  ui.setGameMode('timed');
  const controller = new CoopController(app, endpoint);
  const click = id => ui.modalButtons.find(b => b.id === id).action();
  const tap = number => {
    const { x, y } = g.polygons.find(p => p.number === number).getCenter();
    controller.tap(x, y);
  };
  return { app, g, ui, controller, click, tap };
}

async function until(check) {
  for (let i = 0; i < 250; i++) {
    if (check()) return;
    await sleep(10);
  }
  assert.fail('condition not met: ' + check);
}

test('WeChat socket interface: share, join, recover both seats, cooperate, settle once and play next', async t => {
  const server = createServer();
  serveRooms(server);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  let card;
  globalThis.wx = {
    getStorageSync: () => '', setStorageSync() {},
    shareAppMessage: data => { card = data; },
    getLaunchOptionsSync: () => ({ query: Object.fromEntries(new URLSearchParams(card.query)) }),
    connectSocket({ url }) {
      const socket = new WebSocket(url);
      return {
        onOpen: f => socket.on('open', f), onClose: f => socket.on('close', f),
        onMessage: f => socket.on('message', data => f({ data: data.toString() })),
        onError: f => socket.on('error', f), send: ({ data }) => socket.send(data),
        close: () => socket.close(), drop: () => socket.terminate()
      };
    }
  };
  const endpoint = 'ws://127.0.0.1:' + server.address().port + '/coop';
  const a = player(393, 852, endpoint), b = player(320, 568, endpoint);
  t.after(() => {
    for (const p of [a, b]) { p.controller.close(); p.g.reset(); }
    server.close();
    delete globalThis.wx;
  });
  a.ui.onInvite(1);
  await until(() => a.ui.modalType === 'coopLobby');
  await a.click('share');
  assert.match(card.query, /^coop=[a-f0-9]{48}$/);
  assert.ok(!card.query.includes(a.controller.client.credentials.key));
  b.controller.launch();
  b.click('join');
  await until(() => a.controller.frame.guest);
  a.click('play');
  await until(() => b.ui.coop && a.ui.coop);
  a.controller.hint();
  await until(() => b.g.hintedPolygon?.number === 1);
  b.controller.client.socket.drop();
  await until(() => !a.ui.coop.online);
  await until(() => a.ui.coop.online && b.controller.screen === 'playing');
  assert.equal(a.app.itemManager.getItemCount('hint'), 4);
  assert.equal(b.app.itemManager.getItemCount('hint'), 5);
  a.controller.client.socket.drop();
  await until(() => a.controller.screen === 'paused');
  assert.ok(a.g.isPaused && b.g.isPaused);
  a.click('play');
  await until(() => !a.g.isPaused && !b.g.isPaused);
  b.tap(2);
  await until(() => a.g.errorCount === 1 && b.g.errorCount === 1);
  for (let n = 1; n <= 10; n++) {
    (n % 2 ? a : b).tap(n);
    await until(() => a.g.found === n && b.g.found === n);
  }
  assert.equal(a.ui.coopSummary.bestRelay, 10);
  assert.equal(b.app.achievementManager.getUnlockedCount(), 2);
  assert.equal(a.app.coinManager.getCoins(), 1000);
  assert.equal(b.app.coinManager.getCoins(), 0);
  assert.equal(a.app.campaign.timed.next, 2);
  assert.equal(a.app.campaign.untimed.next, 1);
  assert.equal(b.app.campaign.timed.next, 1);
  assert.equal(a.app.scoreManager.getHighScore(1, 'timed'), null);
  assert.equal(b.app.scoreManager.getHighScore(1, 'coop_timed').score, 10);
  a.click('again');
  await until(() => b.controller.frame.ready.includes('host'));
  assert.equal(a.app.coinManager.getCoins(), 1000);
  assert.equal(a.app.scoreManager.getTopScores(1, 'coop_timed').length, 1);
  b.click('again');
  await until(() => a.g.totalNumbers === 35 && b.g.totalNumbers === 35);
  assert.equal(a.g.found, 0);
  b.controller.cancel();
  await until(() => !a.ui.coop.online);
  a.tap(1);
  await until(() => a.g.found === 1);
  assert.equal(a.g.errorCount, 0);
});
