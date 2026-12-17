/** Run: node test/candyUI.test.mjs */
import assert from 'node:assert/strict';
import GameManager from '../js/gameManager.js';
import ScoreManager from '../js/scoreManager.js';
import UI from '../js/ui.js';
import BubbleGenerator from '../js/bubbleGenerator.js';
import { getColorScheme } from '../js/constants/colors.js';

const center = b => [b.x + b.width / 2, b.y + b.height / 2];
function context() {
  return new Proxy({
    globalAlpha: 1, labels: [],
    fillText(value) { this.labels.push(value); },
    createLinearGradient() { return { addColorStop() {} }; },
    arcTo(...points) { assert.ok(points.every(Number.isFinite)); },
    arc(x, y, radius) { assert.ok(radius >= 0 && Number.isFinite(x + y + radius)); }
  }, { get: (obj, key) => obj[key] ?? (() => {}) });
}

const scheme = getColorScheme();
assert.equal(scheme.numberColors.length, scheme.numberFaces.length);
assert.equal(scheme.numberColors.length, scheme.numberEdges.length);
for (const [w, h, top, bottom] of [[320, 568, 64, 0], [375, 812, 0, 0], [393, 852, 89, 34], [768, 1024, 0, 0], [1024, 768, 0, 0]]) {
  const area = { top, bottom, menuButton: top ? { top: top - 32, height: 32 } : null };
  const ui = new UI(w, h, area);
  const ctx = context();
  const fits = b => {
    assert.ok(b.x >= 0 && b.x + b.width <= w);
    assert.ok(b.y >= top && b.y + b.height <= h - bottom);
    assert.ok(b.height >= 44 && b.width >= 44);
  };
  ui.initMenu();
  assert.equal(new Set(ui.buttons.slice(1).map(b => b.y)).size, 1, 'Secondary actions share one row');
  fits(ui.modeSwitcher);
  const { x, width, y, height } = ui.modeSwitcher;
  const switchY = y + height / 2;
  ui.beginHomePress(x + width * 5 / 6, switchY);
  ui.releaseHomePress(x + width * 5 / 6, switchY);
  assert.equal(ui.gameMode, 'memory', 'A first tap should work before the first draw');
  ui.beginHomePress(x + width / 6, switchY);
  ui.releaseHomePress(x + width / 6, switchY);
  assert.equal(ui.gameMode, 'timed');
  const sounds = [];
  ui.onSoundChange = value => sounds.push(value);
  for (const balance of [0, 999999999, 11200]) {
    ui.setCoins(balance);
    const { coinX, coinWidth, soundX, toolbarY } = ui.getMenuLayout();
    assert.deepEqual(center(ui.soundButton), [soundX, toolbarY]);
    assert.equal(ui.soundButton.x, coinX + coinWidth + 4);
    assert.ok(ui.soundButton.x + ui.soundButton.width < ui.settingsButton.x);
    assert.ok(ui.settingsButton.x + ui.settingsButton.width <= w - 104);
    assert.equal(center(ui.settingsButton)[1], toolbarY);
  }
  const sound = center(ui.soundButton);
  const settings = center(ui.settingsButton);
  ui.beginHomePress(...settings);
  ui.releaseHomePress(...sound);
  assert.equal(ui.showModal, false);
  ui.beginHomePress(...settings);
  ui.releaseHomePress(...settings);
  assert.equal(ui.showModal, true);
  assert.equal(ui.modalType, 'settings');
  ui.hideModalImmediate();
  assert.ok(ui.soundButton.width >= 44 && ui.soundButton.height >= 44);
  assert.ok(sound[0] <= w - 22 && sound[1] >= 22);
  if (area.menuButton) assert.ok(sound[0] + 22 <= w - 104);
  ui.beginHomePress(...sound);
  ui.releaseHomePress(...center(ui.buttons[0]));
  assert.deepEqual(sounds, []);
  ui.beginHomePress(...sound);
  assert.deepEqual(sounds, []);
  ui.releaseHomePress(...sound);
  assert.deepEqual(sounds, [false]);
  ui.beginHomePress(...sound);
  ui.releaseHomePress(...sound);
  assert.deepEqual(sounds, [false, true]);
  ui.render(ctx, 'menu', 1, 10, 10, 1);
  ui.buttons.forEach(fits);
  fits(ui.modeSwitcher);
  fits(ui.mascotBox);
  ui.beginHomePress(...center(ui.mascotBox));
  ui.releaseHomePress(...center(ui.mascotBox));
  assert.ok(ui.mascotWink > 0);
  assert.equal(ui.clickedButton, null);
  ui.updateMenuAnimation(1);
  assert.equal(ui.mascotWink, 0);
  ui.initGame();
  ui.render(ctx, 'playing', 1, 100, 10, 0.02);
  ui.headerButtons.forEach(fits);
  let pauses = 0;
  ui.onTogglePause = () => pauses++;
  const pause = ui.headerButtons.find(b => b.id === 'pause');
  assert.equal(ui.beginHomePress(w / 2, h / 2), false, 'Board still accepts immediate taps');
  ui.beginHomePress(...center(pause));
  ui.releaseHomePress(w / 2, h / 2);
  assert.equal(pauses, 0);
  ui.beginHomePress(...center(pause));
  ui.render(ctx, 'playing', 1, 100, 10, 0.02);
  assert.equal(pauses, 0);
  ui.releaseHomePress(...center(pause));
  assert.equal(pauses, 1, 'HUD hit must survive intervening renders');

  ui.reducedMotion = true;
  ui.roundStats = { found: 10, total: 10, time: 3.2, maxCombo: 10, errors: 0,
    result: { previousBest: { score: 10, timeSpent: 4 }, currentBest: { score: 10, timeSpent: 3.2 }, isNewHighScore: true } };
  ui.showModalDialog('gameComplete', '', '', ['nextLevel', 'playAgain', 'menu'].map(id => ({ id, text: id })));
  ui.updateModalAnimation(0.01);
  assert.equal(ui.modalAnimation, 1);
  ui.renderModal(ctx);
  assert.ok(ctx.labels.includes('新纪录！快了 0.80 秒'));
  ui.modalButtons.forEach(fits);
  const [next, replay, menu] = ui.modalButtons;
  assert.ok(next.y + next.height < replay.y && replay.x + replay.width < menu.x);
  ui.beginHomePress(...center(next));
  ui.releaseHomePress(...center(menu));
  assert.equal(ui.clickedButton, null);

  ui.hideModalImmediate();
  // In reverse order, the missed number is independent of the progress count.
  ui.roundStats = { ...ui.roundStats, found: 1, total: 100, missedNumber: 99 };
  const actions = ['tryAgain', 'review', 'menu'].map(id => ({ id, text: id }));
  ui.showModalDialog('gameFailed', '', '', actions);
  ui.updateModalAnimation(0.01);
  ui.renderModal(ctx);
  assert.ok(ctx.labels.includes('时间到！没找到 99'));
  actions.forEach(fits);
  ui.showMissedNumber({ x: 25, y: 144 });
  ui.updateModalAnimation(0.01);
  const review = context();
  review.fillText = (text, x, y) => review.labels.push([text, x, y]);
  ui.renderModal(review);
  assert.deepEqual(review.labels[0], ['99', 25, 144]);
  assert.equal(ui.modalButtons.length, 1);
  fits(ui.modalButtons[0]);
  ui.modalButtons[0].action();
  assert.equal(ui.modalType, 'gameFailed');
  assert.equal(ui.modalButtons, actions);
  ui.hideModalImmediate();
  ui.triggerEggEffect(10000);
  ui.renderEggEffect(ctx);
  assert.ok(ctx.labels.includes('+10,000'));
  fits(ui.eggCloseButton);
  ui.beginHomePress(...center(ui.eggCloseButton));
  ui.releaseHomePress(0, 0);
  assert.ok(ui.eggTriggered);
  ui.beginHomePress(...center(ui.eggCloseButton));
  ui.releaseHomePress(...center(ui.eggCloseButton));
  assert.equal(ui.eggTriggered, false);

  const generator = new BubbleGenerator(w, h, { safeArea: area });
  for (const count of [10, 100]) {
    for (const cell of generator.generatePolygons(count, 'normal', 18)) {
      assert.ok(cell.containsPoint(cell.getCenter()));
      const geometry = cell.getTile();
      assert.ok(geometry.font >= 10 && geometry.font <= 48);
      cell.isClicked = true;
      assert.equal(cell.getTile(), geometry, 'Tapping must not reshape a cell or resize its label');
    }
  }
}
console.log('Game UI: phone to tablet, mascot, stable cells, press cancellation and record layout passed');

// Thin diagonal cells can pass a simple width/height test even when the ink crosses an edge.
for (const seed of [5, 14, 15, 16]) {
  const gen = new BubbleGenerator(393, 852, { safeArea: { top: 75, bottom: 34 } });
  for (const cell of gen.generatePolygons(100, 'normal', seed)) {
    const { x, y } = cell.getCenter();
    const tile = cell.getTile();
    const font = Math.min(22, tile.font);
    const halfWidth = Math.min(tile.maxWidth / 2, 0.28 * font * String(cell.number).length);
    for (const dx of [-halfWidth, halfWidth]) {
      for (const dy of [-0.36 * font, 0.36 * font]) {
        assert.ok(cell.containsPoint({ x: x + dx, y: y + dy }), 'Estimated ink bounds must fit inside the cell');
      }
    }
  }
}

const realNow = Date.now;
let clock = 10000;
const game = new GameManager(375, 812, { top: 0, bottom: 0 });
try {
  Date.now = () => clock;
  game.initGame(10, 1, 'untimed');
  for (const n of [1, 2]) {
    const p = game.polygons.find(p => p.number === n).getCenter();
    game.handleClick(p.x, p.y);
  }
  clock += 500;
  assert.equal(game.comboManager.getRemainingRatio(), 0.75);
  game.pauseTimer();
  clock += 5000;
  assert.equal(game.comboManager.getRemainingRatio(), 0.75);
  const ctx = context();
  game.render(ctx);
  assert.deepEqual(ctx.labels.sort(), ['1', '2'], 'Pause must hide all unfound numbers');
  game.resumeTimer();
  clock += 1000;
  assert.equal(game.comboManager.getRemainingRatio(), 0.25);
  game.comboManager.onWrongClick();
  assert.equal(game.comboManager.getRemainingRatio(), 0);
} finally {
  game.reset();
  Date.now = realNow;
}
console.log('Combo time bar: pause, resume and wrong taps passed');

const skills = new UI(375, 812);
skills.showSkills = true;
skills.coins = 1000;
skills.shopProducts = [{ id: 'hint', price: 20 }];
skills.skillsData = new Map([['time', Array.from({ length: 8 }, (_, id) => ({ id, canUnlock: true, cost: 100 }))]]);
const buy = skills.getSkillsLayout().rows.find(row => row.product).button;
assert.ok(buy.height >= 44);
skills.beginHomePress(...center(buy));
skills.handleSkillsScroll(96);
skills.releaseHomePress(...center(buy));
assert.equal(skills.clickedButton, null, 'A different row under the finger must not be purchased');
skills.handleSkillsScroll(10000);
const { bottom, rows } = skills.getSkillsLayout();
assert.ok(rows.at(-1).y + rows.at(-1).h <= bottom);
console.log('Skills: shared scroll and purchase hit boxes passed');

const lucky = new UI(320, 568, { top: 64, bottom: 0 });
lucky.setGameMode('timed');
lucky.initGame();
const renderRewards = (dt, total = 10) => {
  const ctx = context();
  lucky.render(ctx, 'playing', 2, total, 18, dt);
  return ctx.labels;
};
const tile = { x: 26, y: 160 };
lucky.showRewardNotification({ type: 'time', amount: 3 }, tile);
const first = renderRewards(0.1);
assert.ok(first.includes('幸运之星') && first.includes('加时 +3秒') && first.includes('额外 +3秒'));
lucky.showRewardNotification({ type: 'hint', amount: 1 }, { x: 245, y: 398 });
const second = renderRewards(0.1);
assert.ok(second.includes('提示 +1') && !second.includes('加时 +3秒'), 'Latest drop takes over the header immediately');
assert.ok(second.includes('额外 +3秒'), 'The first tile pop still finishes independently');
lucky.isPaused = true;
renderRewards(5);
lucky.isPaused = false;
assert.ok(renderRewards(0.1).includes('额外 +3秒'));
assert.deepEqual(renderRewards(0.8).filter(s => s === '提示 +1'), ['提示 +1']);
assert.ok(!renderRewards(1.1).includes('幸运之星'));
lucky.reducedMotion = true;
for (let n = 1; n <= 15; n++) lucky.showRewardNotification({ type: 'coin', amount: n }, tile);
assert.ok(lucky.rewardNotifications.length <= 3);
assert.deepEqual(renderRewards(0.1, 100).filter(s => s.startsWith('金币 +')), ['金币 +15'],
  'Dense boards only show the reward text once, in the header');
lucky.initGame();
assert.ok(!renderRewards(0.1).includes('幸运之星'));
console.log('Lucky star: immediate rewards, pause, dense boards and restart passed');

const scores = new ScoreManager();
scores.recordScore(3, 20, 90);
const recordUI = new UI(393, 852);
recordUI.roundStats = {
  found: 25, total: 100, time: 100.17, errors: 0, maxCombo: 5,
  result: scores.recordScore(3, 25, 100.17)
};
assert.equal(scores.getHighScore(3).score, 25);
const recordContext = context();
recordUI.renderResult(recordContext, false, false);
assert.ok(recordContext.labels.includes('新纪录！找到 25 个，比原纪录多 5 个'));
