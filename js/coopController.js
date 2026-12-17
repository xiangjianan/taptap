import { installFriendRank } from './coopRank.js';
import CoopClient, { invitation, roomEndpoint } from './coopClient.js';
import { applyRound, captureBoard, captureRound, makeCells } from './coopState.js';
import { LEVELS } from './levels.js';

const button = (id, text, action) => ({ id, text, action });
const errors = {
  expired: '邀请已失效，请好友重新邀请', full: '房间已满或本局已开始',
  network: '连接失败，请检查网络', busy: '房间已满，请稍后再试',
  closed: '房间已关闭', invalid: '双方版本不一致或关卡数据异常'
};

export default class CoopController {
  constructor(app, endpoint = roomEndpoint()) {
    this.app = app;
    this.game = app.gameManager;
    this.ui = app.ui;
    this.endpoint = endpoint;
    if (!endpoint && typeof wx === 'undefined') return;
    if (endpoint) installFriendRank(this.ui, app.scoreManager);
    this.ui.onInvite = level => {
      if (level != null && !this.app.campaign[this.ui.gameMode]?.canPlay(level)) return;
      if (this.client || !this.canConnect(true)) return;
      if (level != null) {
        this.app.startGame(LEVELS[level - 1].count, level);
        this.game.pauseTimer();
        this.ui.isPaused = true;
      }
      this.host();
    };
  }

  canConnect(host) {
    if (this.endpoint && (!host || typeof wx === 'undefined' || wx.shareAppMessage)) return true;
    const ui = this.ui;
    const previous = ui.showModal ? [ui.modalType, ui.modalTitle, ui.modalMessage, ui.modalButtons] : null;
    ui.showModalDialog('coopError', '暂时无法联机', '当前微信环境不支持联机或分享', [
      button('back', '返回', () => previous ? ui.showModalDialog(...previous) : ui.hideModalImmediate())
    ]);
    return false;
  }

  launch() {
    if (!this.ui.onInvite) return;
    this.offer(invitation());
    if (typeof wx === 'undefined' && typeof window !== 'undefined') {
      window.addEventListener('hashchange', () => this.offer(invitation()));
    }
  }

  offer(room) {
    if (!this.ui.onInvite || typeof room !== 'string' || !/^[a-f0-9]{48}$/.test(room) || room === this.seen) return false;
    if (this.client && !this.settled) return false;
    if (this.settled && this.client) {
      this.close();
      this.app.backToMenu();
    }
    this.seen = room;
    const g = this.game;
    const playing = g.gameState === 'playing';
    if (playing) { g.pauseTimer(); this.ui.isPaused = true; }
    const previous = this.ui.showModal ? [this.ui.modalType, this.ui.modalTitle, this.ui.modalMessage, this.ui.modalButtons] : null;
    this.ui.showModalDialog('coopJoin', '好友邀请你一起玩',
      playing ? '加入后将退出你当前的对局' : '两个人找同一组数字，共享进度和时间', [
        button('join', '加入好友房间', () => {
          if (!this.canConnect(false)) return;
          this.app.backToMenu();
          this.open('guest', { type: 'join', room });
        }),
        button('cancel', '暂不加入', () => {
          this.seen = null;
          if (previous) this.ui.showModalDialog(...previous);
          else if (playing) this.app.showResumeDialog();
          else this.ui.hideModalImmediate();
        })
      ]);
    return true;
  }

  host() {
    const g = this.game;
    if (this.client || !this.endpoint || g.memory || g.shuffle || !g.isPaused || g.gameState !== 'playing') return;
    const skills = this.app.skillManager;
    this.open('host', {
      type: 'create', board: captureBoard(g), state: captureRound(g), stock: g.getHintCount(),
      skills: skills.getAllSkills().filter(s => skills.isUnlocked(s.id) && !skills.disabled.has(s.family)).map(s => s.id)
    });
  }

  open(role, request) {
    this.role = role;
    this.frame = null;
    this.installed = false;
    this.round = 0;
    this.settled = false;
    this.coins = 0;
    this.stock = request.stock;
    this.client = new CoopClient(this.endpoint, msg => this.receive(msg), () => this.connecting(true));
    this.connecting(false);
    this.client.connect(request);
  }

  connecting(retry) {
    if (this.settled) {
      this.client.disconnect();
      this.resultButtons(false);
      return;
    }
    this.screen = '';
    if (this.installed) { this.game.isPaused = true; this.ui.isPaused = true; }
    this.ui.showModalDialog('coopConnect', retry ? '正在重新连接' : '正在连接房间',
      retry ? '连接恢复后会同步最新进度' : '连接成功后再开始计时', [
        button('cancel', this.installed ? '离开房间' : '取消', () => this.cancel())
      ]);
  }

  cancel() {
    const solo = !this.installed && this.role === 'host';
    if (!this.installed) this.seen = null;
    this.close();
    if (solo) this.app.showResumeDialog();
    else this.app.backToMenu();
  }

  close() {
    const client = this.client;
    this.client = null;
    client?.leave();
    this.ui.coop = null;
    this.ui.hideModalImmediate();
    this.frame = null;
    this.board = null;
    if (this.role === 'guest') {
      this.ui.setGameMode(this.app.loadGameMode());
      this.game.setGameMode(this.ui.gameMode);
    }
  }

  receive(msg) {
    if (msg.type === 'error') {
      const solo = !this.installed && this.role === 'host';
      this.seen = null;
      this.close();
      this.ui.showModalDialog('coopError', '暂时无法联机', errors[msg.reason] || errors.network, [
        button('back', solo ? '返回当前关卡' : '返回首页', () => {
          if (solo) this.app.showResumeDialog();
          else this.app.backToMenu();
        })
      ]);
      return;
    }
    if (msg.type === 'joined') {
      if (msg.round !== this.round) {
        this.round = msg.round;
        this.installed = false;
        this.settled = false;
      }
      this.room = msg.room;
      this.board = msg.board;
      this.interval = msg.interval;
      return;
    }
    if (msg.type !== 'frame') return;
    const previous = this.frame;
    this.frame = msg;
    if (!msg.started) return this.lobby();
    if (this.settled) return this.resultButtons(msg.host && msg.guest);
    const { state: s, tap } = msg;
    const g = this.game, ui = this.ui;
    if (!this.installed) {
      this.installed = true;
      if (this.role === 'guest' || this.round > 1) {
        ui.setGameMode(s.mode);
        ui.currentLevel = s.level;
        g.initGame(this.board.length, s.level, s.mode, makeCells(g, this.board));
        g.stopTimer();
        ui.initGame();
      }
      g.comboManager.setTimeLimit(this.interval);
      g.remote = true;
    }
    const comboChanged = s.combo !== g.getComboCount();
    applyRound(g, s);
    ui.isPaused = s.paused;
    const host = this.role === 'host';
    const mine = host ? s.found - msg.guestFound : msg.guestFound;
    ui.coop = { host, mine, other: s.found - mine, online: host ? msg.guest : msg.host };
    if (comboChanged) ui.updateCombo(s.combo, g.comboManager.lastComboLevel);
    if (host) {
      if (this.stock > msg.stock) this.app.itemManager.useItem('hint', this.stock - msg.stock);
      if (this.stock < msg.stock) this.app.itemManager.addItem('hint', msg.stock - this.stock);
      if (msg.coins > this.coins) this.app.coinManager.addCoins(msg.coins - this.coins);
      this.coins = msg.coins;
      this.stock = msg.stock;
    }
    if (tap) this.showTap(tap);
    if (s.status !== 'playing') return this.finish();
    if (s.paused) return this.pauseScreen();
    if (this.screen !== 'playing') {
      ui.hideModalImmediate();
      this.screen = 'playing';
    }
    if (host && previous?.guest !== msg.guest) {
      ui.showFloatingText(ui.width / 2, ui.safeArea.top + 76, msg.guest ? '好友已回来' : '好友已离开，你可以继续', '#354BFF', 'tap');
    }
  }

  lobby() {
    const { guest, host, state } = this.frame;
    const ready = guest && host;
    const tag = ready ? 'ready' : 'waiting';
    if (this.screen === tag) return;
    this.screen = tag;
    const owner = this.role === 'host';
    const buttons = [];
    if (owner && ready) buttons.push(button('play', '一起开始', () => this.client.send({ type: 'play' })));
    if (owner && !ready) {
      const invite = button('share', typeof wx !== 'undefined' ? '邀请微信好友' : '复制邀请链接', async () => {
        const copied = await this.app.shareManager.inviteFriend(this.room, state.level, state.found, this.board.length);
        if (copied) invite.text = '链接已复制，再次复制';
      });
      invite.immediate = true;
      buttons.push(invite);
      if (typeof window !== 'undefined' && window.find100Preview) {
        buttons.push({ ...button('second', '打开好友端', () => window.open('/#coop=' + this.room, '_blank', 'popup,width=390,height=800,noopener')), immediate: true });
      }
    }
    buttons.push(button('cancel', owner ? '取消邀请' : '离开房间', () => this.cancel()));
    const title = owner ? (ready ? '好友已就位' : '等好友一起玩') : '等待房主开始';
    const detail = '第 ' + state.level + ' 关  ·  ' + state.found + ' / ' + this.board.length +
      (state.mode === 'timed' ? '  ·  剩余 ' + Math.ceil(state.timeLeft) + ' 秒' : '  ·  自由模式');
    this.ui.showModalDialog('coopLobby', title, detail, buttons);
  }

  showTap(tap) {
    const g = this.game, p = g.polygons[tap.cell], center = p.getCenter();
    const friend = tap.role !== this.role;
    if (tap.correct) {
      p.playSuccess(g.getComboCount());
      if (g.level.fade) p.successTime = 0.3;
      this.app.soundManager.playClick(g.getComboCount());
      if (tap.reward && this.role === 'host') this.ui.showRewardNotification(tap.reward, center);
    } else {
      p.shake();
      this.app.soundManager.playError();
    }
    const color = friend ? '#D63376' : '#354BFF';
    g.tapEffects.emit(center, g.getComboCount(), !tap.correct, color);
    const seconds = tap.seconds ? (tap.seconds > 0 ? '+' : '') + tap.seconds + '秒' : '';
    const relay = tap.correct && this.frame.relay >= 5 && this.frame.relay % 5 === 0;
    const text = relay ? '默契接力 ×' + this.frame.relay : seconds || (tap.correct ? '' : '点错了');
    if (text) {
      const x = Math.max(54, Math.min(this.ui.width - 54, center.x));
      this.ui.showFloatingText(x, center.y - 18, text, tap.correct ? color : '#D93050', 'tap');
    }
  }

  tap(x, y) {
    const g = this.game;
    if (!this.installed || g.isPaused || g.shuffle || !this.frame) return;
    const point = { x: x - g.tapEffects.offset.x, y: y - g.tapEffects.offset.y };
    const cell = g.polygons.findIndex(p => p.containsPoint(point));
    if (cell >= 0 && !g.polygons[cell].isClicked) {
      this.client.send({ type: 'tap', cell, rev: this.frame.rev });
    }
  }

  hint() {
    if (this.role === 'host' && this.frame?.started) this.client.send({ type: 'hint', rev: this.frame.rev });
  }

  pause() {
    if (this.role === 'host' && this.frame?.started) this.client.send({ type: 'pause' });
  }

  pauseScreen() {
    if (this.screen === 'paused') return;
    this.screen = 'paused';
    const owner = this.role === 'host';
    const buttons = [button('leave', owner ? '结束本局' : '离开房间', () => this.cancel())];
    if (owner) buttons.unshift(button('play', '继续游戏', () => this.client.send({ type: 'play' })));
    this.ui.showModalDialog('coopPause', '合作暂停', owner ? '双方计时已暂停' : '等待房主继续游戏', buttons);
  }

  finish() {
    const { state: s } = this.frame;
    const { host, mine, other } = this.ui.coop;
    const won = s.status === 'completed';
    const { campaign, soundManager, coinManager } = this.app;
    const ui = this.ui;
    if (won) soundManager.playComplete();
    else soundManager.playFail();
    const { bestRelay } = this.frame;
    const { achievementManager, scoreManager } = this.app;
    if (host || mine > 0) scoreManager.recordScore(s.level, s.found, s.elapsed, 'coop_' + s.mode);
    if (won && mine && other) {
      const unlocked = achievementManager.checkAchievement('coop_win', { bestRelay });
      if (unlocked.length) ui.showAchievementNotification(unlocked);
      achievementManager.getPendingNotifications();
    }
    let reward;
    if (host && won) {
      reward = campaign.complete(s.level, s.mode, { time: s.elapsed, errors: s.errors,
        hintsUsed: s.hints, maxCombo: s.maxCombo, comboCoins: s.comboCoins, coop: true });
      if (reward) coinManager.addCoins(reward.coins);
    }
    this.settled = true;
    ui.floatingTexts = [];
    this.screen = 'result';
    ui.showModalDialog('coopResult', won ? '合作通关！' : '时间到啦',
      '我找到 ' + mine + ' 个  ·  好友找到 ' + other + ' 个', []);
    ui.coopSummary = { ...s, bestRelay, coins: reward?.coins, total: LEVELS[s.level - 1].count };
    this.resultButtons(this.frame.host && this.frame.guest);
  }

  resultButtons(online) {
    const leave = map => {
      this.close();
      this.app.backToMenu();
      if (map) this.ui.openMap();
    };
    const buttons = [button('menu', '返回首页', () => leave(false))];
    const s = this.ui.coopSummary;
    const next = s.status === 'completed' && s.level < LEVELS.length ? s.level + 1 : s.level;
    const host = this.role === 'host';
    if (host) buttons.unshift(button('map', '闯关地图', () => leave(true)));
    if (online && (!host || this.app.campaign[s.mode].canPlay(next))) {
      const waiting = this.frame.ready.includes(this.role);
      const title = next === s.level ? '一起再试一次' : '一起挑战第 ' + next + ' 关';
      buttons.unshift(button('again', waiting ? '等待好友确认…' : title, () => {
        if (!waiting) this.client?.send({ type: 'again', rev: this.frame.rev });
      }));
    }
    if (buttons.length !== this.ui.modalButtons.length ||
        buttons.some((b, i) => b.text !== this.ui.modalButtons[i].text)) this.ui.modalButtons = buttons;
  }
}
