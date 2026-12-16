export default class RewardManager {
  setSkillManager(skillManager) {
    this.skillManager = skillManager;
  }

  checkReward({ itemManager, coinManager, gameManager }, random = Math.random) {
    if (gameManager.gameMode !== 'timed') return null;
    const chance = this.skillManager?.getLuckyBonus() || 0;
    if (!chance || random() >= chance) return null;

    // Roll once for the drop, then for its type. Convert unusable prizes to coins.
    const type = random();
    if (type >= 0.9 && !gameManager.hintDropped && itemManager) {
      gameManager.hintDropped = true;
      itemManager.addItem('hint', 1);
      return { type: 'hint', amount: 1 };
    }
    if (type >= 0.5 && type < 0.9 && gameManager.timeLeft <= gameManager.level.cap - 2) {
      gameManager.addTime(2);
      return { type: 'time', amount: 2 };
    }
    coinManager?.addCoins(50);
    return { type: 'coin', amount: 50 };
  }
}
