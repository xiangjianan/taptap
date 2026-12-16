import { readStorage, writeStorage } from './storage.js';

export default class CoinManager {
  constructor() {
    this.coins = Math.max(0, parseInt(readStorage('coins'), 10) || 0);
    this.onCoinChanged = null;
  }

  addCoins(amount) {
    if (amount > 0) this.change(amount);
  }

  spendCoins(amount) {
    if (amount <= 0 || !this.hasEnoughCoins(amount)) return false;
    this.change(-amount);
    return true;
  }

  change(amount) {
    this.coins += amount;
    // Only purchases and rewards update the wallet, never each combo tap.
    writeStorage('coins', this.coins);
    this.onCoinChanged?.(this.coins, Math.abs(amount), amount > 0 ? 'add' : 'spend');
  }

  getCoins() {
    return this.coins;
  }

  hasEnoughCoins(amount) {
    return this.coins >= amount;
  }

  reset() {
    this.change(-this.coins);
  }
}
