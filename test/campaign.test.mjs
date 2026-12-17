import assert from 'node:assert/strict';
import Campaign, { LEVELS } from '../js/levels.js';
import GameManager from '../js/gameManager.js';
import ScoreManager, { scoreKey } from '../js/scoreManager.js';
import UI from '../js/ui.js';
import { mapLayout } from '../js/levelMap.js';

const data = new Map();
globalThis.wx = {
  getStorageSync: key => structuredClone(data.get(key)),
  setStorageSync: (key, value) => data.set(key, structuredClone(value))
};

const stats = { time: 43, errors: 0, hintsUsed: 0, maxCombo: 16, comboCoins: 0 };
let campaign = new Campaign();
assert.equal(LEVELS[1].count, 35);
assert.equal(campaign.timed.next, 1);
assert.equal(campaign.complete(2, 'timed', stats), null);
assert.equal(campaign.complete(1, 'timed', { ...stats, errors: 1 }).coins, 1000);
assert.equal(campaign.untimed.next, 1);
assert.equal(campaign.untimed.stars, 0);
assert.equal(campaign.complete(2, 'untimed', stats), null);
assert.equal(campaign.complete(1, 'untimed', { ...stats, hintsUsed: 1 }).coins, 1200);
assert.equal(campaign.complete(1, 'timed', stats).coins, 720);
assert.equal(campaign.complete(1, 'untimed', stats).coins, 520);
assert.equal(campaign.complete(1, 'timed', { ...stats, time: 56, errors: 2 }).coins, 20);
campaign = new Campaign();
assert.equal(campaign.timed.next, 2);
assert.deepEqual(campaign.timed.records[1], { bestTime: 43, errors: 0, maxCombo: 16, stars: 3 });
campaign.reset();
for (const mode of ['timed', 'untimed']) {
  let total = 0;
  for (const level of LEVELS) {
    assert.equal(campaign[mode].next, level.id);
    const reward = campaign.complete(level.id, mode, stats);
    total += reward.coins;
    assert.equal(reward.perfectBonus, level.id === 8 ? 2000 : 0);
  }
  assert.equal(total, 27600);
  assert.equal(new Campaign()[mode].next, null);
  assert.equal(campaign[mode].stars, 24);
  assert.equal(campaign.complete(8, mode, stats).coins, 800);
  const ui = new UI(393, 852);
  ui.campaign = campaign;
  ui.setGameMode(mode);
  ui.initMenu();
  assert.equal(ui.buttons[0].text, '选择关卡');
  ui.buttons[0].action();
  assert.ok(ui.showMap && !ui.mapDetail);
  const play = mapLayout(ui).play;
  ui.handleClick(play.x + 10, play.y + 10);
  assert.equal(ui.hasForegroundPanel(), false);
}
campaign.reset();
assert.equal(new Campaign().timed.stars, 0);
assert.equal(new Campaign().untimed.stars, 0);
console.log('Campaign: independent unlocks, stars, first clears, perfect bonuses, reset and replay passed');

data.set('gameProgress', { version: 2, records: {
  1: { stars: 3, timed: { stars: 3, bestTime: 9 }, untimed: { stars: 1, bestTime: 19 } },
  2: { stars: 2, timed: { stars: 2, bestTime: 77 } },
  3: { stars: 3, untimed: { stars: 3, bestTime: 121 } }
} });
data.set('scoreHistory', JSON.stringify({ timed_2: [{ score: 50, timeSpent: 77 }], untimed_2: [{ score: 30, timeSpent: 58 }] }));
campaign = new Campaign();
assert.equal(campaign.timed.next, 3);
assert.equal(campaign.timed.stars, 5);
assert.equal(campaign.untimed.next, 2);
assert.equal(campaign.untimed.stars, 4);
assert.equal(campaign.untimed.cleared, 2);
assert.ok(campaign.untimed.canPlay(3));
assert.ok(!campaign.untimed.canPlay(4));
assert.equal(campaign.timed.records[2].legacyTime, 77);
assert.equal(campaign.timed.records[2].bestTime, undefined);
assert.equal(campaign.complete(2, 'timed', { ...stats, time: 90 }).coins, 650);
assert.equal(campaign.complete(2, 'untimed', stats).coins, 2200);
assert.equal(new Campaign().untimed.next, 4);
assert.equal(new Campaign().timed.records[2].bestTime, 90);
const archived = new ScoreManager();
assert.equal(archived.getHighScore(2), null);
assert.equal(archived.getHighScore(2, 'untimed'), null);
assert.equal(archived.recordScore(2, 35, 90).previousBest, null);
const migrated = new ScoreManager();
assert.equal(migrated.scores[scoreKey(2, 'timed', true)][0].score, 50);
assert.equal(migrated.scores[scoreKey(2, 'untimed', true)][0].score, 30);
assert.equal(migrated.getHighScore(2).score, 35);
console.log('Migration: mixed clears stay on their original maps. Old 50-cell history stays separate.');

data.clear();
data.set('scoreHistory', JSON.stringify({ 1: [{ score: 10, timeSpent: 12 }], 2: [{ score: 75, timeSpent: 50 }] }));
assert.equal(new Campaign().timed.next, 2);
data.set('gameProgress', { level_2: { bestTime: 120, polygonCount: 100 } });
campaign = new Campaign();
assert.equal(campaign.timed.next, 4);
assert.equal(campaign.timed.records[3].legacyTime, 120);
assert.equal(campaign.timed.records[2].legacyTime, undefined);
assert.equal(campaign.complete(3, 'timed', stats).first, false);
const scores = new ScoreManager();
scores.recordScore(3, 100, 126, 'timed');
scores.recordScore(3, 100, 226, 'untimed');
scores.recordScore(2, 35, 54);
const reload = new ScoreManager();
assert.equal(reload.getHighScore(3, 'legacy').score, 75);
assert.equal(reload.getHighScore(3, 'timed').timeSpent, 126);
assert.equal(reload.getHighScore(3, 'untimed').timeSpent, 226);
assert.equal(reload.getHighScore(2).score, 35);
assert.equal(new Campaign().timed.next, 4);
console.log('Migration: old level 2 clears, partial scores and mode-specific top scores passed');

for (const [width, height, top, bottom] of [[320, 568, 64, 0], [393, 852, 89, 34], [768, 1024, 0, 0], [1024, 768, 0, 0]]) {
  const ui = new UI(width, height, { top, bottom });
  ui.campaign = campaign;
  ui.initMenu();
  const started = [];
  const invites = [];
  ui.onInvite = level => invites.push(level);
  ui.onGameStart = (n, level) => started.push([n, level]);
  const press = b => {
    const x = b.x + b.width / 2, y = b.y + b.height / 2;
    ui.beginHomePress(x, y);
    ui.releaseHomePress(x, y);
  };
  const map = ui.buttons.find(b => b.id === 'map');
  assert.ok(map.y >= ui.buttons[0].y + ui.buttons[0].height && map.y + map.height <= ui.buttons[1].y);
  ui.buttons[0].action();
  assert.equal(started.length, 0);
  assert.equal(ui.mapDetail, LEVELS[3]);
  assert.equal(ui.showMap, false);
  assert.ok(ui.hasForegroundPanel());
  const detail = mapLayout(ui);
  assert.deepEqual(detail.buttons.map(b => b.id), ['detailPlay', 'invite', 'detailClose']);
  const sound = ui.soundEnabled;
  press(ui.soundButton);
  assert.equal(ui.soundEnabled, sound);
  assert.equal(ui.mapDetail, LEVELS[3]);
  press(detail.invite);
  assert.deepEqual(invites, [4]);
  assert.equal(started.length, 0);
  press(detail.close);
  assert.equal(ui.hasForegroundPanel(), false);
  map.action();
  const layout = mapLayout(ui);
  press(layout.play);
  assert.equal(ui.mapDetail, LEVELS[3]);
  assert.deepEqual(mapLayout(ui).buttons, detail.buttons);
  press(layout.close);
  assert.ok(ui.showMap && !ui.mapDetail);
  press(layout.nodes[3]);
  assert.deepEqual(mapLayout(ui).buttons, detail.buttons);
  press(layout.enter);
  assert.deepEqual(started.pop(), [100, 4]);
  press(layout.close);
  assert.equal(layout.nodes.length, 8);
  for (const b of layout.buttons) {
    assert.ok(b.x >= 0 && b.y >= top && b.x + b.width <= width && b.y + b.height <= height - bottom);
    assert.ok(b.width >= 44 && b.height >= 44);
  }
  press(layout.nodes[6]);
  assert.equal(ui.mapDetail.id, 7);
  assert.deepEqual(mapLayout(ui).buttons.map(b => b.id), ['detailClose']);
  ui.onStartGame(7);
  assert.equal(started.length, 0);
  press(layout.close);
  press(layout.nodes[1]);
  press(layout.enter);
  assert.deepEqual(started.pop(), [35, 2]);
  press(layout.close);
  press(layout.back);
  ui.mapFrom = 3;
  ui.onSelectMode('untimed');
  assert.equal(ui.mapFrom, null);
  assert.equal(ui.buttons[0].text, '开始闯关');
  assert.equal(ui.mapProgress.cleared, 0);
  assert.equal(ui.mapProgress.stars, 0);
  ui.buttons[0].action();
  assert.equal(started.length, 0);
  assert.equal(ui.mapDetail, LEVELS[0]);
  press(mapLayout(ui).enter);
  assert.deepEqual(started.pop(), [10, 1]);
  ui.onStartGame(4);
  assert.equal(started.length, 0);
  ui.onSelectMode('timed');
  assert.equal(ui.buttons[0].text, '继续闯关');
  assert.equal(campaign.timed.next, 4);
  ui.onSelectMode('memory');
  ui.buttons[0].action();
  assert.equal(ui.mapDetail, null);
  assert.deepEqual(started.pop(), [4, 1]);
}
console.log('Campaign: shared home and map level choices, safe areas, locked previews and replay passed');

// Advance the round clock explicitly so a slow test worker cannot change the score.
let now = 10000;
Date.now = () => now;
const game = new GameManager(375, 812);
const tap = n => {
  const p = game.polygons.find(p => p.number === n);
  const { x, y } = p.getCenter();
  game.handleClick(x, y);
  return p;
};
let completions = 0;
game.onGameComplete = () => completions++;
for (const level of LEVELS) {
  game.initGame(level.count, level.id, 'timed');
  assert.equal(game.timeLeft, 15);
  const order = Array.from({ length: level.count }, (_, i) => i + 1);
  if (level.id === 5) order.reverse();
  if ([6, 8].includes(level.id)) {
    for (let i = 0; i < 50; i++) order.splice(2 * i + 1, 0, order.pop());
  }
  let shuffles = 0;
  for (const [i, target] of order.entries()) {
    assert.equal(game.getProgress(), i);
    assert.equal(game.currentNumber, target);
    now += 100;
    const cell = tap(target);
    if (!i) {
      assert.equal(game.timeLeft, 14.9 + level.bonus);
      assert.ok(game.visibleMark(cell));
      game.update(0.31);
      assert.equal(game.visibleMark(cell), !level.fade);
      tap(target);
      assert.equal(game.getErrorCount(), 0);
    }
    if (game.shuffle) {
      const old = game.polygons.map(p => p.number);
      assert.equal(game.timerInterval, null);
      const remaining = game.timeLeft;
      tap(game.currentNumber);
      assert.equal(game.getProgress(), i + 1);
      game.pauseTimer();
      now += 10000;
      game.update(10);
      game.resumeTimer();
      assert.equal(game.timerInterval, null);
      now += 400;
      game.update(0.4);
      game.polygons.forEach((p, j) => assert.equal(p.number === old[j], p.isClicked));
      now += 250;
      game.update(0.25);
      assert.ok(game.timerInterval);
      assert.equal(game.timeLeft, remaining);
      shuffles++;
    }
    assert.ok(game.timeLeft <= level.cap);
  }
  assert.equal(shuffles, level.id === 7 ? 4 : 0);
  assert.equal(completions, level.id);
  assert.equal(game.gameState, 'completed');
  assert.equal(game.hasNextLevel(), level.id < 8);
  assert.equal(game.getProgress(), level.count);
  assert.equal(game.getCompletionTime(), level.count / 10);
  assert.equal(game.timerInterval, null);
  game.update(0.75);
  assert.ok(game.polygons.every(p => game.visibleMark(p)));
  game.handleGameComplete();
  assert.equal(completions, level.id);
}
game.reset();
console.log('Boards: all 645 targets, fading, reverse, alternation, paused shuffles and single settlement passed');
