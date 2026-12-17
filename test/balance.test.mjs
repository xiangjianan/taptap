import assert from 'node:assert/strict';
import CoinManager from '../js/coinManager.js';
import ItemManager from '../js/itemManager.js';
import ShopManager from '../js/shopManager.js';
import SkillManager from '../js/skillManager.js';
import RewardManager from '../js/rewardManager.js';
import GameManager from '../js/gameManager.js';
import AchievementManager from '../js/achievementManager.js';
import EggManager from '../js/eggManager.js';

const store = new Map();
globalThis.window = { localStorage: {
  getItem: key => store.get(key), setItem: (key, value) => store.set(key, String(value))
} };
const coins = new CoinManager();
const items = new ItemManager();
const shop = new ShopManager();
const skills = new SkillManager();
const rewards = new RewardManager();
// Advance the round clock explicitly so a slow test worker cannot change the score.
let now = 10000;
Date.now = () => now;
const game = new GameManager(390, 844);
shop.init(coins, items);
skills.setCoinManager(coins);
rewards.setSkillManager(skills);
game.setItemManager(items);
game.setCoinManager(coins);
game.setSkillManager(skills);
const tap = n => {
  const { x, y } = game.polygons.find(p => p.number === n).getCenter();
  game.handleClick(x, y);
};

assert.equal(coins.getCoins(), 0);
assert.equal(items.getItemCount('hint'), 5);
assert.deepEqual(shop.getAllProducts().map(p => [p.quantity, p.price]), [[1, 200], [5, 900], [10, 1600]]);
assert.equal(shop.buy('hint_1').success, false);
coins.addCoins(900);
assert.ok(shop.buy('hint_5').success);
assert.equal(new ItemManager().getItemCount('hint'), 10);
assert.equal(coins.getCoins(), 0);
store.set('find100.skill_progress', JSON.stringify({ unlockedSkills: ['eagle_eye'], disabled: ['eagle_eye'] }));
const legacy = new SkillManager();
assert.equal(legacy.effect('eagle_eye'), 0);
legacy.toggle('eagle_eye_2');
assert.equal(new SkillManager().effect('eagle_eye'), 3);
legacy.reset();
coins.addCoins(43200);
assert.equal(skills.unlockSkill('lucky_star_2'), false);
assert.equal(skills.getAllSkills().length, 19);
for (const skill of skills.getAllSkills()) {
  assert.ok(skills.unlockSkill(skill.id));
  assert.equal(skills.unlockSkill(skill.id), false);
  if (skill.family === 'combo_coin') {
    game.initGame(100, 3, 'untimed');
    for (let n = 1; n <= 55; n++) tap(n);
    assert.equal(game.comboCoins, { combo_coin_1: 90, combo_coin_2: 300, combo_coin_3: 1000 }[skill.id]);
  }
  if (skill.family === 'time_reward') {
    game.initGame(10, 1, 'timed');
    const expected = skill.id === 'time_reward_1' ? [11, 11, 9, 9] : [13, 13, 13, 9];
    expected.forEach((seconds, i) => {
      game.timeLeft = 4;
      tap(i + 1);
      assert.equal(game.timeLeft, seconds);
    });
    game.stopTimer();
  }
  if (skill.family === 'eagle_eye') {
    const limit = { eagle_eye_1: 1, eagle_eye_2: 3, eagle_eye_3: 5 }[skill.id];
    game.initGame(100, 4, 'untimed');
    for (let n = 1; n <= limit; n++) {
      game.update(9.9);
      assert.equal(game.hintedPolygon, null);
      game.update(0.1);
      assert.equal(game.hintedPolygon.number, n);
      tap(n);
      assert.equal(game.hintedPolygon, null);
    }
    game.update(10);
    assert.equal(game.hintedPolygon, null);
    assert.equal(game.eyeUses, limit);

    game.initGame(100, 3, 'timed');
    for (let n = 1; n <= limit; n++) {
      game.timeLeft = 5.1;
      game.update(10);
      assert.equal(game.hintedPolygon, null);
      game.timeLeft = n === 1 ? 5 : 3.5;
      game.update(0.01);
      assert.equal(game.hintedPolygon.number, n);
      game.update(2);
      game.update(0.1);
      assert.equal(game.hintedPolygon, null);
      assert.equal(game.eyeUses, n);
      tap(n);
    }
    game.timeLeft = 4;
    game.update(0.1);
    assert.equal(game.hintedPolygon, null);
    assert.equal(game.hintsUsed, 0);
    game.stopTimer();
  }
}
assert.equal(new CoinManager().getCoins(), 0);
assert.equal(new SkillManager().getInitialTimeBonus(), 5);
skills.toggle('lucky_star_3');
assert.equal(new SkillManager().getLuckyBonus(), 0);
skills.toggle('lucky_star_3');
assert.equal(skills.getLuckyBonus(), 0.06);
assert.equal(skills.getComboInterval(), 2600);
assert.equal(skills.getComboCoinBonus(), 100);
assert.equal(skills.getErrorTimePenalty(), 2);
console.log('Store: prices, prerequisites, duplicate purchases, tier effects and persisted switches passed');

for (const [id, n, limit, max] of [[1, 10, 1, 0], [2, 35, 2, 100], [3, 100, 3, 1000]]) {
  game.initGame(n, id, 'timed');
  assert.equal(game.timeLeft, 20);
  assert.equal(game.comboManager.comboTimeLimit, 2600);
  const original = game.getHintCount();
  for (let i = 1; i <= limit; i++) {
    assert.ok(game.useHint());
    assert.ok(game.useHint());
    assert.equal(game.getHintCount(), original - i);
    tap(i);
  }
  assert.equal(game.useHint(), false);
  for (let i = limit + 1; i <= n; i++) tap(i);
  assert.equal(game.comboCoins, max);
  assert.equal(game.timeLeft, 30);
  assert.equal(coins.getCoins(), 0, 'Combo awards stay pending until campaign settlement');
}
game.initGame(100, 6, 'timed');
for (const [i, n] of [1, 100, 2, 99].entries()) {
  game.timeLeft = 4;
  tap(n);
  assert.equal(game.timeLeft, i < 3 ? 12 : 8);
}
tap(17);
assert.equal(game.timeLeft, 6);
assert.equal(game.getComboCount(), 0);
assert.equal(game.getErrorCount(), 1);
assert.ok(game.useHint());
assert.equal(game.hintedPolygon.number, 3);
game.timeLeft = 1;
tap(17);
assert.equal(game.gameState, 'failed');
assert.equal(game.timerInterval, null);
skills.toggle('forgiveness_3');
game.initGame(10, 1, 'timed');
tap(3);
assert.equal(game.timeLeft, 17);
console.log('Balance: limited hints, capped timer, rescues, penalties, failure and combo rewards passed');

game.initGame(100, 4, 'untimed');
for (let n = 1; n <= 5; n++) {
  game.update(9.9);
  assert.equal(game.hintedPolygon, null);
  game.pauseTimer();
  game.update(8);
  game.resumeTimer();
  game.update(0.11);
  const target = game.hintedPolygon;
  assert.equal(target.number, n);
  assert.ok(target.isHinted);
  assert.ok(game.useHint());
  game.update(2);
  assert.equal(target.isHinted, false);
  assert.equal(game.hintedPolygon, null);
  assert.equal(game.eye, null);
  tap(n);
}
assert.equal(game.eye, null);
assert.equal(game.hintsUsed, 0);
const managers = { gameManager: game, coinManager: coins, itemManager: items };
assert.equal(rewards.checkReward(managers, () => 0), null);
game.initGame(100, 3, 'timed');
const roll = (...draws) => rewards.checkReward(managers, () => draws.shift());
assert.equal(roll(0.06, 0), null);
assert.equal(roll(0.059, 0.49).amount, 50);
assert.equal(roll(0.03, 0.5).amount, 2);
assert.equal(game.timeLeft, 22);
assert.equal(roll(0.03, 0.9).type, 'hint');
assert.equal(roll(0.03, 0.99).type, 'coin');
game.timeLeft = 30;
assert.equal(roll(0.03, 0.6).type, 'coin');
assert.equal(game.timeLeft, 30);
game.initGame(10, 1, 'timed');
now += 20001;
tap(1);
assert.equal(game.gameState, 'failed', 'No bonus when the timer already expired between ticks');
game.reset();
console.log('Eagle eye: pause, exact target, duration, tier limits. Lucky Star: one roll, probabilities and drop caps passed');

const achievements = new AchievementManager();
achievements.setCoinManager(coins);
const eggs = new EggManager();
eggs.setAchievementManager(achievements);
const balance = coins.getCoins();
for (let i = 0; i < 2; i++) {
  for (let n = 10; n > 0; n--) eggs.checkClick(n, 'untimed', 1, 10);
}
assert.equal(coins.getCoins(), balance + 1500);
assert.ok(new EggManager().isEggTriggered('reverse_king'));
assert.ok(new AchievementManager().unlockedAchievements.has('EGG001'));
console.log('Easter egg: one award, persisted trigger and hidden achievement passed');
