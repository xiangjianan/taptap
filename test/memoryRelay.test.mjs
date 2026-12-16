/** Run: node test/memoryRelay.test.mjs */
import assert from 'node:assert/strict';
import GameManager from '../js/gameManager.js';
import ScoreManager from '../js/scoreManager.js';
import UI from '../js/ui.js';

const safeArea = { top: 59, bottom: 34 };
const game = new GameManager(393, 852, safeArea);
const results = [];
game.onGameComplete = time => results.push(['won', game.getProgress(), time]);
game.onGameFailed = () => results.push(['lost', game.getProgress(), game.getCompletionTime()]);
game.setSkillManager({
  getInitialTimeBonus: () => 0,
  effect: family => family === 'eagle_eye' ? 1 : 0,
  getComboCoinBonus: () => assert.fail('Relay must not trigger classic combo bonuses')
});
game.setItemManager({
  getItemCount: () => 5,
  hasItem: () => true,
  useItem: () => assert.fail('Relay must not spend hints')
});
function tap(number) {
  const { x, y } = game.polygons.find(p => p.number === number).getCenter();
  game.handleClick(x, y);
}
function visibleNumbers() {
  const drawn = new Set();
  const ctx = new Proxy({ fillText(text) { drawn.add(Number(text)); } }, {
    get: (obj, key) => obj[key] ?? (() => {})
  });
  game.render(ctx);
  return [...drawn].sort((a, b) => a - b);
}

game.initGame(10, 1, 'memory');
assert.equal(game.getBoardBounds().y, 127);
assert.equal(game.totalNumbers, 4);
assert.equal(game.getTotalProgress(), 49);
assert.equal(game.hasNextLevel(), false);
assert.equal(game.timerInterval, null);
assert.equal(game.eye, null);
assert.equal(game.useHint(), false);
assert.deepEqual(visibleNumbers(), [1, 2, 3, 4]);
game.update(12);
tap(4);
assert.equal(game.memory.hearts, 3);
assert.equal(game.memory.phase, 'preview');
tap(1);
assert.deepEqual(visibleNumbers(), [1]);
tap(1);
assert.equal(game.getProgress(), 1);
tap(3);
assert.equal(game.memory.hearts, 2);
assert.deepEqual(visibleNumbers(), [1, 2, 3, 4]);
tap(2);
tap(3);
assert.equal(game.getErrorCount(), 1);
assert.equal(game.currentNumber, 2);
game.update(0.5);
game.pauseTimer();
assert.deepEqual(visibleNumbers(), [1], 'Pausing must not extend the peek');
game.update(30);
assert.equal(game.memory.remaining, 1);
assert.equal(game.getCompletionTime(), 12.5);
game.resumeTimer();
game.update(1);
assert.deepEqual(visibleNumbers(), [1]);
tap(2);
tap(3);
tap(4);
assert.equal(game.memory.phase, 'cleared');
assert.equal(game.memory.hearts, 2);
assert.equal(game.memory.perfectRounds, 0);
game.update(0.85);
assert.equal(game.getCompletionTime(), 13.5, 'Round transitions must not affect the record');
assert.equal(game.memory.round, 2);
assert.equal(game.currentNumber, 1);
assert.equal(game.getProgress(), 4);
assert.deepEqual(visibleNumbers(), [1, 2, 3, 4, 5]);

for (let size = 5; size <= 10; size++) {
  assert.equal(game.totalNumbers, size);
  assert.equal(game.memory.phase, 'preview');
  for (let n = 1; n <= size; n++) tap(n);
  assert.equal(game.memory.healed, size === 5);
  assert.equal(game.memory.hearts, 3);
  assert.equal(game.memory.perfectRounds, size - 4);
  game.update(1);
}
assert.equal(game.gameState, 'completed');
game.update(30);
assert.deepEqual(results, [['won', 49, 13.5]]);
assert.equal(game.getMaxCombo(), 0);
console.log('Memory relay: concealed numbers, protected preview, pause, recovery and all seven rounds passed');

game.initGame(4, 1, 'memory');
tap(1);
for (let i = 0; i < 3; i++) {
  tap(4);
  tap(4);
  assert.equal(game.memory.hearts, 2 - i);
  game.update(1.5);
}
assert.equal(game.gameState, 'failed');
game.update(100);
assert.deepEqual(results[1], ['lost', 1, 3]);
game.initGame(4, 1, 'memory');
tap(1);
tap(3);
game.initGame(4, 1, 'memory');
game.update(2);
assert.equal(game.memory.phase, 'preview');
assert.equal(game.memory.hearts, 3);
assert.equal(game.getProgress(), 0);
game.reset();
game.update(10);
assert.equal(game.memory, null);
assert.equal(results.length, 2);

game.initGame(10, 1, 'timed');
assert.ok(game.timerInterval);
assert.ok(game.eye);
game.initGame(10, 1, 'memory');
assert.equal(game.timerInterval, null);
assert.equal(game.eye, null);
game.setSkillManager(null);
game.initGame(100, 3, 'untimed');
assert.equal(game.memory, null);
assert.equal(visibleNumbers().length, 100);
tap(1);
assert.equal(game.getComboCount(), 1);
game.reset();
console.log('Memory relay: single failure, retry, timers and classic mode isolation passed');

const legacy = { 1: [{ score: 10, timeSpent: 9 }], 2: [{ score: 91, timeSpent: 168 }] };
const store = new Map([['scoreHistory', JSON.stringify(legacy)]]);
globalThis.wx = {
  getStorageSync: key => store.get(key),
  setStorageSync: (key, value) => store.set(key, value)
};
try {
  const scores = new ScoreManager();
  assert.deepEqual(scores.getTopScores('memory'), []);
  for (let n = 1; n <= 12; n++) scores.recordScore('memory', n, 3);
  scores.recordScore('memory', 49, 45);
  scores.recordScore('memory', 49, 40);
  const loaded = new ScoreManager();
  assert.deepEqual(loaded.getTopScores(1, 'legacy'), legacy[1]);
  assert.deepEqual(loaded.getTopScores(3, 'legacy'), legacy[2]);
  assert.equal(loaded.getTopScores('memory').length, 10);
  assert.equal(loaded.getHighScore('memory').timeSpent, 40);
  loaded.reset();
  assert.equal(new ScoreManager().getHighScore('memory'), null);
} finally {
  delete globalThis.wx;
}
console.log('Scores: WeChat storage, legacy records, top ten, ties and reset passed');

for (const [width, height] of [[320, 568], [375, 667], [393, 852], [768, 1024], [1024, 768]]) {
  const ui = new UI(width, height, safeArea);
  ui.initMenu();
  const { switcherY, switcherHeight, width: menuWidth } = ui.getMenuLayout();
  const start = ui.buttons[0];
  assert.ok(start.y >= switcherY + switcherHeight + 8);
  assert.ok(ui.buttons[1].y >= start.y + start.height + 8);
  assert.ok(ui.buttons.at(-1).y + ui.buttons.at(-1).height <= height - safeArea.bottom);
  assert.equal(ui.modeSwitcher.x, start.x);
  assert.equal(ui.modeSwitcher.width, menuWidth);
  assert.equal(ui.modeSwitcher.y, switcherY);
  assert.equal(ui.modeSwitcher.height, switcherHeight);
  const x = start.x + menuWidth * 5 / 6;
  ui.beginHomePress(x, switcherY + 20);
  assert.equal(ui.gameMode, 'timed');
  ui.releaseHomePress(start.x + 5, switcherY + 20);
  assert.equal(ui.gameMode, 'timed');
  ui.beginHomePress(x, switcherY + 20);
  ui.releaseHomePress(x, switcherY + 20);
  assert.equal(ui.gameMode, 'memory');
  assert.equal(ui.buttons[0].text, '开始接力');
}
console.log('Menu: small phone through tablet, memory selection and release cancellation passed');
