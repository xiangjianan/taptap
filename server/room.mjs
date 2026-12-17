import { randomBytes } from 'node:crypto';
import GameManager from '../js/gameManager.js';
import SkillManager from '../js/skillManager.js';
import RewardManager from '../js/rewardManager.js';
import { LEVELS } from '../js/levels.js';
import { applyRound, captureBoard, captureRound, makeCells } from '../js/coopState.js';

const token = () => randomBytes(24).toString('hex');
const integer = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const range = (n, max) => Number.isFinite(n) && n >= 0 && n <= max;

function valid({ state: s, board, skills, stock }) {
  if (!s || !integer(s.level, LEVELS.length) || !s.level) return false;
  const level = LEVELS[s.level - 1], n = level.count;
  return ['timed', 'untimed'].includes(s.mode) && s.paused === true && s.status === 'playing' &&
    s.shuffle === null && integer(s.found, n - 1) && integer(s.errors, 100000) &&
    range(s.timeLeft, level.cap) && s.timeLeft > 0 && range(s.elapsed, 86400) &&
    integer(s.combo, s.found) && integer(s.maxCombo, s.found) && range(s.remaining, 1) &&
    integer(s.comboAwards, Math.min(level.comboAwards, Math.floor(s.found / 5), 10)) &&
    integer(s.comboCoins, s.comboAwards * 100) && integer(s.rescues, 3) &&
    integer(s.hints, level.hints) && integer(stock, 1000000) && integer(s.eyeUses, 5) &&
    typeof s.hinted === 'boolean' && typeof s.hintDropped === 'boolean' &&
    (!s.eye || (range(s.eye.elapsed, 10) && typeof s.eye.active === 'boolean')) &&
    Array.isArray(skills) && skills.length <= 32 && skills.every(id => typeof id === 'string') &&
    Array.isArray(s.numbers) && s.numbers.length === n && new Set(s.numbers).size === n &&
    s.numbers.every(i => integer(i, n) && i > 0) &&
    Array.isArray(board) && board.length === n && board.every(v => Array.isArray(v) &&
      v.length >= 6 && v.length <= 64 && v.length % 2 === 0 && v.every(x => integer(x, 10000)));
}

export class Room {
  constructor(data) {
    if (!valid(data)) throw Error('invalid');
    const { state, board, skills, stock } = data;
    this.id = token();
    this.keys = { host: token(), guest: null };
    this.members = { host: null, guest: null };
    this.board = board;
    this.started = false;
    this.revision = 0;
    this.round = 1;
    this.ready = new Set();
    this.guestFound = 0;
    this.relay = 0;
    this.bestRelay = 0;
    this.stock = stock;
    this.coins = 0;
    this.created = this.lastTick = this.lastSent = Date.now();
    const game = this.game = new GameManager(390, 844);
    const perks = new SkillManager();
    perks.unlockedSkills = new Set(skills.filter(id => perks.getSkill(id)));
    game.setSkillManager(perks);
    const rewards = new RewardManager();
    rewards.setSkillManager(perks);
    game.setRewardManager(rewards);
    // Temporary wallet. Only the host applies cumulative changes to local storage.
    game.setCoinManager({ addCoins: amount => { this.coins += amount; } });
    game.setItemManager({
      getItemCount: () => this.stock,
      hasItem: () => this.stock > 0,
      addItem: () => { this.stock++; },
      useItem: () => { this.stock--; return true; }
    });
    game.initGame(board.length, state.level, state.mode, makeCells(game, board));
    game.pauseTimer();
    applyRound(game, state);
    game.startTime = game.pauseStartTime - state.elapsed * 1000;
    game.eye = state.eye ? { elapsed: state.eye.elapsed, active: state.eye.active } : null;
    game.onRewardTriggered = reward => { this.reward = reward; };
  }

  connect(socket, request) {
    let role = 'host';
    if (request.type === 'join') {
      if (this.started || this.keys.guest) throw Error('full');
      role = 'guest';
      this.keys.guest = token();
    } else if (request.type === 'resume') {
      role = request.role;
      if (!['host', 'guest'].includes(role) || !request.key || this.keys[role] !== request.key) throw Error('expired');
    }
    const old = this.members[role];
    this.members[role] = socket;
    old?.close();
    this.sendBoard(role);
    this.publish();
    return role;
  }

  sendBoard(role) {
    this.members[role].send(JSON.stringify({ type: 'joined', room: this.id, role, key: this.keys[role],
      round: this.round, board: this.board, interval: this.game.comboManager.comboTimeLimit }));
  }

  again(role) {
    if (!this.members.host || !this.members.guest || this.ready.has(role)) return;
    this.ready.add(role);
    if (this.ready.size < 2) return this.publish();
    const g = this.game;
    const next = g.currentLevel + Number(g.gameState === 'completed' && g.hasNextLevel());
    g.initGame(LEVELS[next - 1].count, next, g.gameMode);
    this.board = captureBoard(g);
    this.lastTick = Date.now();
    this.finished = null;
    this.round++;
    this.revision++;
    this.ready.clear();
    this.relay = this.bestRelay = this.guestFound = 0;
    this.lastRole = null;
    this.sendBoard('host');
    this.sendBoard('guest');
    this.publish();
  }

  disconnect(role, explicit) {
    this.members[role] = null;
    this.ready.delete(role);
    if (explicit) this.keys[role] = null;
    if (role === 'host') {
      this.hostLost = Date.now();
      if (this.game.pauseTimer()) this.revision++;
    } else if (!this.started && !explicit) {
      this.guestLost = Date.now();
    }
    this.publish();
  }

  handle(role, msg) {
    const g = this.game;
    if (g.gameState !== 'playing') {
      if (msg.type === 'again' && msg.rev === this.revision) this.again(role);
      return;
    }
    if (msg.type === 'pause' && role === 'host' && this.started) {
      g.updateTimer();
      if (g.pauseTimer()) this.revision++;
      return this.publish();
    }
    if (msg.type === 'play' && role === 'host' && g.isPaused && (this.started || this.members.guest)) {
      this.started = true;
      this.lastTick = Date.now();
      this.revision++;
      g.resumeTimer();
      return this.publish();
    }
    // Reject old taps before evaluating correctness, including a tap sent before a shuffle.
    if (!this.started || g.isPaused || g.shuffle || msg.rev !== this.revision) return;
    g.updateTimer();
    if (g.gameState !== 'playing') return this.publish();
    if (msg.type === 'hint' && role === 'host') {
      if (g.useHint()) this.publish();
      return;
    }
    if (msg.type !== 'tap' || !integer(msg.cell, g.totalNumbers - 1)) return;
    const cell = g.polygons[msg.cell];
    if (cell.isClicked) return;
    const correct = cell.number === g.currentNumber;
    const before = g.timeLeft;
    this.reward = null;
    if (correct) {
      if (role === 'guest') this.guestFound++;
      this.relay = g.getComboCount() && this.lastRole !== role ? this.relay + 1 : 1;
      this.lastRole = role;
      this.bestRelay = Math.max(this.bestRelay, this.relay);
      g.handleCorrectClick(cell);
    } else g.handleWrongClick(cell);
    this.revision++;
    this.publish({ cell: msg.cell, role, correct, seconds: Math.round((g.timeLeft - before) * 10) / 10, reward: this.reward });
  }

  tick(now) {
    const g = this.game;
    if (!this.members.host && now - this.hostLost > 45000) return false;
    if (!this.started && now - this.created > 300000) return false;
    if (now - this.created > 7200000) return false;
    if (!this.started && !this.members.guest && now - this.guestLost > 15000) this.keys.guest = null;
    if (this.finished) {
      if (now - this.finished >= 45000) return false;
      if (now - this.lastSent >= 5000) this.publish();
      return true;
    }
    const shuffle = !!g.shuffle, hint = !!g.hintedPolygon;
    if (!g.isPaused) g.update((now - this.lastTick) / 1000);
    this.lastTick = now;
    if (shuffle !== !!g.shuffle) this.revision++;
    if (g.gameState !== 'playing' || shuffle !== !!g.shuffle || hint !== !!g.hintedPolygon ||
        now - this.lastSent >= (g.isPaused ? 5000 : 500)) this.publish();
    return true;
  }

  publish(tap = null) {
    this.lastSent = Date.now();
    if (this.game.gameState !== 'playing') this.finished ||= this.lastSent;
    const frame = { type: 'frame', rev: this.revision, started: this.started,
      host: !!this.members.host, guest: !!this.members.guest, guestFound: this.guestFound,
      ready: [...this.ready], state: captureRound(this.game), relay: this.relay, bestRelay: this.bestRelay, tap };
    for (const [role, socket] of Object.entries(this.members)) {
      if (socket?.readyState !== 1) continue;
      if (socket.bufferedAmount > 128 * 1024) { socket.terminate(); continue; }
      socket.send(JSON.stringify(role === 'host' ? { ...frame, stock: this.stock, coins: this.coins } : frame));
    }
  }

  close() {
    this.game.clearRoundTimers();
    for (const socket of Object.values(this.members)) {
      if (socket?.readyState === 1) {
        if (!this.finished) socket.send(JSON.stringify({ type: 'error', reason: 'closed' }));
        socket.close();
      }
    }
  }
}
