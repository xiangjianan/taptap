import { readStorage, writeStorage } from './storage.js';

export default class EggManager {
  constructor() {
    this.eggs = new Map();
    this.triggeredEggs = new Set();
    this.coinManager = null;
    this.achievementManager = null;
    this.reverseSequence = [];
    this.initEggs();
    this.loadTriggeredEggs();
  }

  initEggs() {
    this.eggs.set('reverse_king', {
      id: 'reverse_king',
      name: '倒序之王',
      description: '在自由模式第一关按倒序点击10到1',
      condition: 'reverse_sequence',
      reward: { type: 'coins', amount: 1500 },
      achievementId: 'EGG001',
      achievementName: '倒序之王',
      achievementDescription: '发现逆向思维彩蛋',
      achievementIcon: '🔄',
      achievementReward: { type: 'coins', amount: 1500 },
      achievementHidden: true
    });
  }

  init() {
    this.loadTriggeredEggs();
  }

  resetSequence() {
    this.reverseSequence = [];
  }

  checkClick(number, gameMode, level, totalNumbers) {
    
    if (gameMode !== 'untimed' || level !== 1 || totalNumbers !== 10) {
      this.reverseSequence = [];
      return null;
    }

    const expectedNumber = 10 - this.reverseSequence.length;

    if (number === expectedNumber) {
      this.reverseSequence.push(number);

      if (this.reverseSequence.length === 10) {
        return this.triggerEgg('reverse_king');
      }
    } else if (!this.reverseSequence.includes(number)) {
      this.reverseSequence = [];
    }

    return null;
  }

  triggerEgg(eggId) {
    if (this.triggeredEggs.has(eggId)) {
      return null;
    }

    const egg = this.eggs.get(eggId);
    if (!egg) return null;

    this.triggeredEggs.add(eggId);
    this.saveTriggeredEggs();

    if (egg.achievementId && this.achievementManager) {
      this.achievementManager.unlockHiddenAchievement(
        egg.achievementId,
        egg.achievementName || egg.name,
        egg.achievementDescription || egg.description,
        egg.achievementIcon || '🥚',
        egg.achievementReward || egg.reward,
        egg.achievementHidden !== false
      );
    }

    return egg;
  }

  isEggTriggered(eggId) {
    return this.triggeredEggs.has(eggId);
  }

  saveTriggeredEggs() {
    writeStorage('triggered_eggs', Array.from(this.triggeredEggs));
  }

  loadTriggeredEggs() {
    const saved = readStorage('triggered_eggs');
    if (Array.isArray(saved)) this.triggeredEggs = new Set(saved);
  }

  reset() {
    this.triggeredEggs.clear();
    this.reverseSequence = [];
    this.saveTriggeredEggs();
  }

  setCoinManager(coinManager) {
    this.coinManager = coinManager;
  }

  setAchievementManager(achievementManager) {
    this.achievementManager = achievementManager;
  }

  getEgg(eggId) {
    return this.eggs.get(eggId);
  }

  getAllEggs() {
    return Array.from(this.eggs.values());
  }
}
