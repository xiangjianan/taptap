import { readStorage, writeStorage } from './storage.js';

export const LEVELS = [
  { name: '小试牛刀', count: 10, rule: '从 1 找到 10', first: 1000, replay: 20 },
  { name: '渐入佳境', count: 35, rule: '从 1 找到 35', first: 1500, replay: 150 },
  { name: '百里挑一', count: 100, rule: '从 1 找到 100', first: 2000, replay: 400 },
  { name: '踏雪无痕', count: 100, rule: '从 1 找到 100，点过的格子会褪色', fade: true, first: 2500, replay: 500 },
  { name: '时光倒流', count: 100, rule: '从 100 倒数到 1', reverse: true, first: 2500, replay: 500 },
  { name: '左右开弓', count: 100, rule: '两头交替找，1 → 100 → 2 → 99 …', alternate: true, first: 3000, replay: 600 },
  { name: '瞬息万变', count: 100, rule: '从 1 到 100，每找到 20 个就洗牌', shuffle: 20, first: 3500, replay: 700 },
  { name: '终极挑战', count: 100, rule: '1 → 100 → 2 → 99 … 点过后褪色', alternate: true, fade: true, first: 4000, replay: 800 }
].map((level, index) => ({
  ...level, id: index + 1, initial: 15, bonus: index < 4 ? 5 : 4,
  cap: index < 4 ? 30 : 25, penalty: Math.min(5, index + 3),
  hints: Math.min(3, index + 1), comboAwards: index === 0 ? 0 : index === 1 ? 1 : Infinity
}));

export function targetNumber(level, found, total) {
  if (found >= total) return total + 1;
  if (level.reverse) return total - found;
  if (level.alternate) return found % 2 ? total - (found - 1) / 2 : found / 2 + 1;
  return found + 1;
}

class ModeProgress {
  constructor(records = {}) {
    this.records = records;
  }

  get next() {
    return LEVELS.find(l => !this.records[l.id]?.stars)?.id ?? null;
  }

  get cleared() {
    return LEVELS.filter(l => this.records[l.id]?.stars).length;
  }

  get stars() {
    return LEVELS.reduce((total, l) => total + (this.records[l.id]?.stars || 0), 0);
  }

  canPlay(id) {
    // A shared-map save may contain a later clear in this mode but no earlier ones.
    return !!LEVELS[id - 1] && (id === this.next || !!this.records[id]?.stars);
  }

  complete(id, { time, errors, hintsUsed, maxCombo, comboCoins = 0, coop = false }) {
    const level = LEVELS[id - 1];
    const old = this.records[id] || {};
    const previous = old.stars || 0;
    const first = !previous;
    const stars = errors ? 1 : hintsUsed ? 2 : 3;
    const best = coop ? old.coop || {} : old;
    const stats = {
      bestTime: Math.min(best.bestTime ?? Infinity, time),
      errors: Math.min(best.errors ?? Infinity, errors),
      maxCombo: Math.max(best.maxCombo || 0, maxCombo)
    };
    this.records[id] = { ...old, stars: Math.max(previous, stars), ...(coop ? { coop: stats } : stats) };
    const starBonus = (previous < 2 && stars >= 2 ? 200 : 0) + (previous < 3 && stars === 3 ? 500 : 0);
    const perfectBonus = previous < 3 && this.stars === LEVELS.length * 3 ? 2000 : 0;
    const base = first ? level.first : level.replay;
    return { first, stars, base, starBonus, perfectBonus, comboCoins,
      coins: base + starBonus + perfectBonus + comboCoins };
  }
}

const MODES = ['timed', 'untimed'];

export default class Campaign {
  constructor() {
    const saved = readStorage('gameProgress', {});
    this.timed = new ModeProgress(saved.timed);
    this.untimed = new ModeProgress(saved.untimed);
    if (saved.version !== 3) {
      // Only the two-level release lacked a mode. Keep its unlocks on one map.
      const legacyMode = readStorage('gameMode') === 'untimed' ? 'untimed' : 'timed';
      if (saved.version === 2) this.importSharedMap(saved.records || {}, legacyMode);
      else this.importClassic(saved, legacyMode);
      this.save();
    }
  }

  importSharedMap(records, legacyMode) {
    for (const { id } of LEVELS) {
      const old = records[id];
      if (!old) continue;
      for (const mode of MODES) {
        const best = old[mode];
        if (!best?.stars) continue;
        // A 50-cell clear still counts, but its statistics don't describe a 35-cell run.
        this[mode].records[id] = id === 2
          ? { stars: best.stars, legacyTime: best.bestTime }
          : { ...best };
      }
      if (!this[legacyMode].records[id] && (old.legacyTime != null || (!old.timed && !old.untimed && old.stars))) {
        this[legacyMode].records[id] = { stars: 1, legacyTime: old.legacyTime };
      }
    }
  }

  importClassic(saved, mode) {
    const history = readStorage('scoreHistory', {});
    const records = this[mode].records;
    for (const old of [1, 2]) {
      const id = old === 1 ? 1 : 3;
      const scores = history[old] || history['legacy_' + id];
      const best = Array.isArray(scores) && scores.find(s => (s?.score ?? s?.numbersFound) === LEVELS[id - 1].count);
      const oldTime = saved['level_' + old]?.bestTime ?? best?.timeSpent;
      if (!Number.isFinite(oldTime)) continue;
      for (let i = 1; i <= id; i++) {
        if (!records[i]) records[i] = { stars: 1 };
      }
      records[id].legacyTime = oldTime;
    }
  }

  complete(id, mode, stats) {
    if (!MODES.includes(mode) || !this[mode].canPlay(id)) return null;
    const result = this[mode].complete(id, stats);
    this.save();
    return result;
  }

  save() {
    writeStorage('gameProgress', { version: 3, timed: this.timed.records, untimed: this.untimed.records });
  }

  reset() {
    this.timed.records = {};
    this.untimed.records = {};
    this.save();
  }
}
