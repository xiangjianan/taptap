import { readStorage, writeStorage } from './storage.js';

// Keep the original purchase IDs. Each family has one switch and one active tier.
const families = [
  ['time_control', '时间掌控', 'time', [1000, 2000], [2, 5], n => '开局增加 ' + n + ' 秒'],
  ['time_reward', '时间奖励', 'time', [1500, 3000], [2, 4], n => '剩余不足 5 秒，点对额外 +' + n + ' 秒'],
  ['combo_boost', '连击增益', 'combo', [1200, 2200, 3600], [2200, 2400, 2600], n => '连击间隔延长到 ' + n / 1000 + ' 秒'],
  ['combo_coin', '连击金币', 'combo', [800, 1500, 2400], [30, 60, 100], n => '每 5 连击 +' + n + ' 金币，通关结算'],
  ['eagle_eye', '鹰眼', 'assist', [2000, 3500, 5000], [1, 3, 5], n => '目标高亮 2 秒，每局最多 ' + n + ' 次'],
  ['lucky_star', '幸运之星', 'luck', [1000, 2000, 3500], [0.02, 0.04, 0.06], n => '限时点对有 ' + Math.round(n * 100) + '% 概率获得奖励'],
  ['forgiveness', '宽容之心', 'forgiveness', [1000, 2200, 3800], [4, 3, 2], n => '点错最多扣 ' + n + ' 秒']
];

const limits = { time_reward: [2, 3], combo_coin: [3, 5, 10] };
const notes = {
  eagle_eye: '限时剩余 5 秒内，自由卡住 10 秒',
  lucky_star: '提示每局最多掉落 1 个'
};

export default class SkillManager {
  constructor() {
    this.skills = new Map();
    this.coinManager = null;
    for (const [family, title, category, prices, values, describe] of families) {
      let prerequisite = null;
      prices.forEach((cost, i) => {
        const tier = prices.length === 1 ? '' : [' I', ' II', ' III'][i];
        const id = tier ? family + '_' + (i + 1) : family;
        const limit = limits[family]?.[i];
        const note = family === 'time_reward' ? '每局最多 ' + limit + ' 次'
          : family === 'combo_coin' ? '第 2 关限 1 次，百格限 ' + limit + ' 次' : notes[family];
        this.skills.set(id, {
          id, family, category, cost, prerequisite, name: title + tier,
          value: values[i], description: describe(values[i]), note, limit
        });
        prerequisite = id;
      });
    }
    const data = readStorage('skill_progress', {});
    this.unlockedSkills = new Set(Array.isArray(data.unlockedSkills) ? data.unlockedSkills : []);
    // The original purchase cost 5500, equivalent to tiers I and II together.
    if (this.unlockedSkills.delete('eagle_eye')) {
      this.unlockedSkills.add('eagle_eye_1');
      this.unlockedSkills.add('eagle_eye_2');
    }
    this.disabled = new Set(Array.isArray(data.disabled) ? data.disabled : []);
  }

  setCoinManager(coinManager) {
    this.coinManager = coinManager;
  }

  getSkill(id) {
    return this.skills.get(id);
  }

  getAllSkills() {
    return Array.from(this.skills.values());
  }

  isUnlocked(id) {
    return this.unlockedSkills.has(id);
  }

  canUnlock(id) {
    const skill = this.skills.get(id);
    return !!skill && !this.isUnlocked(id) &&
      (!skill.prerequisite || this.isUnlocked(skill.prerequisite)) &&
      !!this.coinManager?.hasEnoughCoins(skill.cost);
  }

  unlockSkill(id) {
    if (!this.canUnlock(id) || !this.coinManager.spendCoins(this.getSkill(id).cost)) return false;
    this.unlockedSkills.add(id);
    this.saveProgress();
    return true;
  }

  highest(family) {
    let highest;
    for (const skill of this.skills.values()) {
      if (skill.family === family && this.isUnlocked(skill.id)) highest = skill;
    }
    return highest;
  }

  toggle(id) {
    const family = this.getSkill(id)?.family;
    if (!this.isUnlocked(id) || !family) return;
    if (this.disabled.has(family)) this.disabled.delete(family);
    else this.disabled.add(family);
    this.saveProgress();
  }

  effect(family, used = 0) {
    if (this.disabled.has(family)) return 0;
    const skill = this.highest(family);
    return !skill || used >= (skill.limit ?? Infinity) ? 0 : skill.value;
  }

  getSkillProgress() {
    const groups = new Map();
    for (const skill of this.skills.values()) {
      if (!groups.has(skill.category)) groups.set(skill.category, []);
      groups.get(skill.category).push({
        ...skill, canUnlock: this.canUnlock(skill.id), isUnlocked: this.isUnlocked(skill.id),
        switchable: this.highest(skill.family) === skill, active: !this.disabled.has(skill.family)
      });
    }
    return groups;
  }

  getInitialTimeBonus() { return this.effect('time_control'); }
  getTimeBonusPerClick(used) { return this.effect('time_reward', used); }
  getComboInterval() { return this.effect('combo_boost') || 2000; }
  getComboCoinBonus(used) { return this.effect('combo_coin', used); }
  getLuckyBonus() { return this.effect('lucky_star'); }
  getErrorTimePenalty() { return this.effect('forgiveness') || null; }

  saveProgress() {
    writeStorage('skill_progress', {
      unlockedSkills: Array.from(this.unlockedSkills), disabled: Array.from(this.disabled)
    });
  }

  reset() {
    this.unlockedSkills.clear();
    this.disabled.clear();
    this.saveProgress();
  }
}
