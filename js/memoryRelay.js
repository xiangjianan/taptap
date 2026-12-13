// 记忆接力只在玩家可以操作或重新看牌时计时。轮间停顿不计入成绩。
export const ROUND_SIZES = [4, 5, 6, 7, 8, 9, 10];
export const RELAY_TOTAL = ROUND_SIZES.reduce((sum, size) => sum + size, 0);
export const MAX_HEARTS = 3;

export default class MemoryRelay {
  constructor() {
    this.round = 1;
    this.hearts = MAX_HEARTS;
    this.found = 0;
    this.perfectRounds = 0;
    this.clean = true;
    this.healed = false;
    this.elapsed = 0;
    this.phase = 'preview';
    this.remaining = 0;
  }

  get size() {
    return ROUND_SIZES[this.round - 1];
  }

  get canTap() {
    return this.phase === 'preview' || this.phase === 'recall';
  }

  correct(lastInRound) {
    this.found++;
    this.phase = 'recall';
    if (!lastInRound) return;

    this.healed = this.clean && this.hearts < MAX_HEARTS;
    if (this.healed) this.hearts++;
    if (this.clean) this.perfectRounds++;
    this.phase = this.round === ROUND_SIZES.length ? 'won' : 'cleared';
    this.remaining = 0.85;
  }

  miss() {
    this.clean = false;
    this.hearts--;
    this.phase = this.hearts ? 'reveal' : 'lost';
    this.remaining = 1.5;
  }

  update(dt) {
    if (this.canTap || this.phase === 'reveal') this.elapsed += dt;
    if (!this.remaining) return;

    this.remaining = Math.max(0, this.remaining - dt);
    if (this.remaining > 0) return;

    if (this.phase === 'reveal') {
      this.phase = 'recall';
    } else if (this.phase === 'cleared') {
      this.round++;
      this.clean = true;
      this.healed = false;
      this.phase = 'preview';
      return 'next';
    } else {
      return this.phase;
    }
  }
}
