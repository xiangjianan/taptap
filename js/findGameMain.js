import CoopController from './coopController.js';
import Campaign, { LEVELS } from './levels.js';
import { readStorage, writeStorage } from './storage.js';
import { SCREEN_WIDTH, SCREEN_HEIGHT, getContext, getCanvas, SAFE_AREA } from './render';
import { pill } from './gameArt';
import GameManager from './gameManager';
import UI from './ui';
import SoundManager from './soundManager';

import VibrationManager from './vibrationManager';
import AchievementManager from './achievementManager';
import CoinManager from './coinManager';
import ItemManager from './itemManager';
import ShopManager from './shopManager';
import SkillManager from './skillManager';
import EggManager from './eggManager';
import RewardManager from './rewardManager';
import ShareManager from './shareManager';
import ScoreManager from './scoreManager';
import { CacheManager } from './cacheManager';

// 性能监控工具 - 兼容微信小程序环境
class PerformanceMonitor {
  constructor() {
    this.frameCount = 0;
    this.lastFpsTime = this.now();
    this.fps = 60;
    this.frameTime = 16.67;
    this.lastFrameTime = this.now();
    this.enabled = false;
    this.isSupported = this.checkSupport();
  }

  checkSupport() {
    return typeof performance !== 'undefined' && typeof performance.now === 'function';
  }

  now() {
    if (this.isSupported) {
      return performance.now();
    }
    return Date.now();
  }

  start() {
    this.enabled = true;
  }

  stop() {
    this.enabled = false;
  }

  update() {
    if (!this.enabled || !this.isSupported) return;

    const now = this.now();
    this.frameCount++;
    this.frameTime = now - this.lastFrameTime;
    this.lastFrameTime = now;

    if (now - this.lastFpsTime >= 1000) {
      this.fps = this.frameCount;
      this.frameCount = 0;
      this.lastFpsTime = now;
    }
  }

  getStats() {
    return {
      fps: this.fps,
      frameTime: this.frameTime.toFixed(2),
      memory: (this.isSupported && performance.memory) ? {
        used: (performance.memory.usedJSHeapSize / 1048576).toFixed(2),
        total: (performance.memory.totalJSHeapSize / 1048576).toFixed(2)
      } : null
    };
  }
}

const perfMonitor = new PerformanceMonitor();

let canvas;
let ctx;

export default class FindGameMain {
  constructor() {
    canvas = getCanvas();
    ctx = getContext();

    if (!canvas || !ctx) {
      return;
    }

    this.gameManager = new GameManager(SCREEN_WIDTH, SCREEN_HEIGHT, SAFE_AREA);
    this.ui = new UI(SCREEN_WIDTH, SCREEN_HEIGHT, SAFE_AREA);
    this.soundManager = new SoundManager();

    this.vibrationManager = new VibrationManager();
    this.achievementManager = new AchievementManager();
    this.coinManager = new CoinManager();
    this.itemManager = new ItemManager();
    this.shopManager = new ShopManager();
    this.skillManager = new SkillManager();
    this.eggManager = new EggManager();
    this.rewardManager = new RewardManager();
    this.shareManager = new ShareManager();
    this.scoreManager = new ScoreManager();
    this.aniId = 0;

    // 情绪化计时器视觉效果
    this.vignetteIntensity = 0;       // 当前暗角强度 (0~1)，平滑过渡

    this.soundManager.init();
    this.ui.soundEnabled = readStorage('soundEnabled', true) !== false;
    this.soundManager.setEnabled(this.ui.soundEnabled);
    CacheManager.init();
    this.shareManager.init();

    this.vibrationManager.checkSupport();
    this.shopManager.init(this.coinManager, this.itemManager);

    this.gameManager.setItemManager(this.itemManager);
    this.gameManager.setSkillManager(this.skillManager);
    this.gameManager.setCoinManager(this.coinManager);
    this.gameManager.setEggManager(this.eggManager);
    this.gameManager.setRewardManager(this.rewardManager);
    this.rewardManager.setSkillManager(this.skillManager);
    this.skillManager.setCoinManager(this.coinManager);
    this.achievementManager.setCoinManager(this.coinManager);
    this.eggManager.setCoinManager(this.coinManager);
    this.eggManager.setAchievementManager(this.achievementManager);

    this.campaign = new Campaign();
    this.ui.campaign = this.campaign;

    const savedMode = this.loadGameMode();
    this.ui.setGameMode(savedMode);
    this.gameManager.setGameMode(savedMode);

    this.ui.setCoins(this.coinManager.getCoins());

    this.coop = new CoopController(this);
    this.setupEventListeners();
    this.setupUICallbacks();
    this.setupLifecycleListeners();

    this.ui.initMenu();
    this.coop.launch();

    this.loop = this.loop.bind(this);
    this.startLoop();
  }

  setupLifecycleListeners() {
    if (typeof wx !== 'undefined') {
      wx.onHide(() => {
        this.soundManager.stopAll();
        this.ui.cancelHomePress();
        if (this.coop.client) {
          this.coop.pause();
          return;
        }
        if (this.gameManager.gameState === 'playing') {
          this.gameManager.pauseTimer();
          this.ui.isPaused = true;
          this.saveGameState();
        }
      });
      
      wx.onShow(options => {
        this.lastFrameTime = Date.now();
        if (this.coop.offer(options?.query?.coop) || this.coop.client || this.ui.showModal) return;
        if (this.gameManager.isTimerPaused()) {
          this.showResumeDialog();
        }
      });
    }
  }

  saveGameState() {
    if (typeof wx === 'undefined' || !wx.setStorageSync) return;
    
    try {
      const state = {
        gameState: this.gameManager.gameState,
        timeLeft: this.gameManager.timeLeft,
        currentNumber: this.gameManager.currentNumber,
        totalNumbers: this.gameManager.totalNumbers,
        currentLevel: this.gameManager.currentLevel,
        gameMode: this.gameManager.gameMode,
        pausedAt: Date.now()
      };
      wx.setStorageSync('savedGameState', JSON.stringify(state));
    } catch (e) {
      // Silent fail
    }
  }

  loadGameState() {
    if (typeof wx === 'undefined' || !wx.getStorageSync) return null;
    
    try {
      const saved = wx.getStorageSync('savedGameState');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      // Silent fail
    }
    return null;
  }

  clearSavedGameState() {
    if (typeof wx === 'undefined' || !wx.removeStorageSync) return;
    
    try {
      wx.removeStorageSync('savedGameState');
    } catch (e) {
      // Silent fail
    }
  }

  showResumeDialog() {
    this.ui.showModalDialog(
      'resume',
      '游戏暂停',
      '休息一下，准备好就继续吧',
      [
        {
          id: 'resume',
          text: '继续游戏',
          action: () => {
            this.ui.hideModalImmediate();
            this.gameManager.resumeTimer();
            this.ui.isPaused = false;
          }
        },
        {
          id: 'restart',
          text: '重新开始',
          action: () => {
            this.ui.hideModalImmediate();
            this.clearSavedGameState();
            this.resetGame();
          }
        },
        ...(this.ui.onInvite && !this.gameManager.memory && !this.gameManager.shuffle
          ? [{ id: 'assist', text: '邀请好友帮忙', action: () => this.ui.onInvite() }] : [])
      ]
    );
  }

  setupEventListeners() {
    let touchStartPos = null;
    let touchMoved = false;
    let lastTouchEnd = -Infinity;
    let suppressHomeClick = false;

    const wechat = typeof wx !== 'undefined' && typeof wx.onTouchStart === 'function';
    const point = (event, touch) => {
      if (wechat) return { x: touch.clientX, y: touch.clientY };
      event.preventDefault();
      const rect = canvas.getBoundingClientRect();
      return { x: touch.clientX - rect.left, y: touch.clientY - rect.top };
    };

    const finishScroll = () => {
      this.ui.handleSkillsTouchEnd();
      this.ui.handleShopTouchEnd();
      this.ui.handleScoreHistoryTouchEnd();
      this.ui.handleTouchEnd();
      touchStartPos = null;
    };
    const cancelTouch = () => {
      this.ui.cancelHomePress();
      finishScroll();
    };

    const handleTouchStart = event => {
      if (!event.touches?.length) return;
      if (event.touches.length > 1) return cancelTouch();
      const { x, y } = point(event, event.touches[0]);
      touchStartPos = { x, y };
      touchMoved = false;
      this.ui.updateMousePosition(x, y);
      if (!this.ui.showModal) {
        if (this.ui.showSkills) this.ui.handleSkillsTouchStart(y);
        else if (this.ui.showShop) this.ui.handleShopTouchStart(y);
        else if (this.ui.showScoreHistory) this.ui.handleScoreHistoryTouchStart(y);
        else this.ui.handleTouchStart(y);
      }
      if (!this.ui.beginHomePress(x, y)) this.handleInput(x, y);
    };

    const handleTouchMove = event => {
      if (!touchStartPos || !event.touches?.length) return;
      const { x, y } = point(event, event.touches[0]);
      if (Math.hypot(x - touchStartPos.x, y - touchStartPos.y) > 10) touchMoved = true;
      this.ui.updateMousePosition(x, y);
      if (this.ui.showModal) return;
      if (this.ui.showSkills) this.ui.handleSkillsTouchMove(y);
      else if (this.ui.showShop) this.ui.handleShopTouchMove(y);
      else if (this.ui.showScoreHistory) this.ui.handleScoreHistoryTouchMove(y);
      else this.ui.handleTouchMove(y);
    };

    const handleTouchEnd = event => {
      lastTouchEnd = Date.now();
      if (!touchStartPos) return;
      const release = event.changedTouches?.[0];
      const { x, y } = release ? point(event, release) : { x: this.ui.mouseX, y: this.ui.mouseY };
      if (this.ui.homePress) {
        if (touchMoved && this.ui.homePress.source === 'panel') this.ui.cancelHomePress();
        else this.ui.releaseHomePress(x, y);
      }
      finishScroll();
    };

    if (wechat) {
      wx.onTouchStart(handleTouchStart);
      wx.onTouchMove(handleTouchMove);
      wx.onTouchEnd(handleTouchEnd);
      if (typeof wx.onTouchCancel === 'function') wx.onTouchCancel(cancelTouch);
    } else {
      if (!canvas || typeof canvas.addEventListener !== 'function') return;
      const handleMouse = (e) => {
        if (e.sourceCapabilities?.firesTouchEvents) return;
        try {
          const rect = canvas.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          
          this.ui.updateMousePosition(x, y);
          
          if (e.type === 'mousedown' && e.button === 0) {
            suppressHomeClick = this.ui.beginHomePress(x, y);
          } else if (e.type === 'mouseup' && e.button === 0) {
            this.ui.releaseHomePress(x, y);
          } else if (e.type === 'click') {
            if (suppressHomeClick || Date.now() - lastTouchEnd < 500) { suppressHomeClick = false; return; }
            this.handleInput(x, y);
          }
        } catch (error) {
          // 静默处理错误
        }
      };
      
      const handleWheel = (e) => {
        try {
          if (this.ui.showShop) {
            e.preventDefault();
            this.ui.handleShopScroll(e.deltaY);
          } else if (this.ui.showSkills) {
            e.preventDefault();
            this.ui.handleSkillsScroll(e.deltaY);
          } else if (this.ui.showAchievements) {
            e.preventDefault();
            this.ui.handleAchievementsScroll(e.deltaY);
          } else if (this.ui.showScoreHistory) {
            e.preventDefault();
            this.ui.handleScoreHistoryScroll(e.deltaY);
          }
        } catch (error) {
          // Ignore wheel events during a panel transition.
        }
      };
      
      canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
      canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
      canvas.addEventListener('touchend', handleTouchEnd, { passive: false });
      canvas.addEventListener('touchcancel', cancelTouch);
      canvas.addEventListener('mousedown', handleMouse);
      window.addEventListener('mouseup', handleMouse);
      window.addEventListener('blur', () => this.ui.cancelHomePress());
      canvas.addEventListener('mousemove', handleMouse);
      canvas.addEventListener('click', handleMouse);
      canvas.addEventListener('wheel', handleWheel, { passive: false });
    }
  }

  setupUICallbacks() {
    this.ui.onGameStart = (count, level, gameMode) => {
      this.startGame(count, level, gameMode);
    };

    this.ui.onGameReset = () => {
      this.resetGame();
    };

    this.ui.onBackToMenu = () => {
      if (this.coop.client) {
        if (this.coop.role === 'host') this.coop.pause();
        else this.coop.cancel();
        return;
      }
      this.backToMenu();
    };
    
    this.ui.onNextLevel = (level) => {
      this.startNextLevel(level);
    };

    this.ui.onPlayClickSound = action => {
      this.soundManager.playUiClick(action);
      this.vibrationManager.vibrateShort();
    };



    this.ui.onAchievementsOpen = () => {
      this.openAchievements();
    };

    this.ui.onAchievementsClose = () => {
      this.closeAchievements();
    };
    
    this.ui.onSoundChange = enabled => {
      this.soundManager.setEnabled(enabled);
      writeStorage('soundEnabled', enabled);
    };

    this.ui.onModeChange = (mode) => {
      writeStorage('gameMode', mode);
    };
    
    this.ui.onOpenShop = () => {
      this.openShop();
    };
    
    this.ui.onShopBuy = (product) => {
      this.handleShopBuy(product);
    };
    
    this.ui.onOpenSkills = () => {
      this.openSkills();
    };
    
    this.ui.onResetRequest = () => this.confirmReset();
    this.ui.onSkillToggle = id => {
      this.skillManager.toggle(id);
      this.ui.setSkillsData(this.skillManager.getSkillProgress());
    };

    this.ui.onSkillUnlock = (skillId) => {
      this.handleSkillUnlock(skillId);
    };
    
    this.ui.onTogglePause = () => {
      if (this.coop.client) return this.coop.pause();
      this.gameManager.updateTimer();
      if (this.gameManager.gameState !== 'playing') return;
      if (this.gameManager.currentNumber > this.gameManager.totalNumbers || this.gameManager.memory?.phase === 'lost') return;
      if (this.gameManager.pauseTimer()) {
        this.ui.isPaused = true;
        this.showResumeDialog();
      }
    };

    this.ui.onRefreshGame = () => {
      this.resetGame();
    };

    this.ui.onShare = () => {
      this.shareManager.shareAppMessage();
    };

    this.coinManager.onCoinChanged = coins => {
      this.ui.setCoins(coins);
    };
    
    this.itemManager.onItemChanged = (itemId, count) => {
      if (itemId === 'hint' && this.gameManager) {
        this.gameManager.hintCount = count;
        this.ui.setHintCount(count);
      }
    };
    
    this.gameManager.onGameComplete = (time) => {
      this.handleGameComplete(time);
    };
    
    this.gameManager.onGameFailed = () => {
      this.handleGameFailed();
    };
    
    this.gameManager.onNeutralTap = () => {
      this.soundManager.playUiClick('neutral');
    };

    this.gameManager.onError = (center, penalty) => {
      // A penalty that ends a timed run already has its own result melody.
      if (!this.gameManager.isTimedMode() || this.gameManager.getTimeLeft() > 0) this.soundManager.playError();
      this.vibrationManager.vibrateError();
      if (this.gameManager.memory) return;
      if (this.gameManager.isTimedMode()) {
        if (penalty > 0) {
          this.ui.showFloatingText(center.x, center.y, `-${penalty}秒`, '#EF4444', 'tap');
        } else {
          this.ui.showFloatingText(center.x, center.y, '错误', '#EF4444', 'tap');
        }
      } else {
        this.ui.showFloatingText(center.x, center.y, '错误', '#EF4444', 'tap');
      }
    };
    
    this.gameManager.onCorrectClick = (center, comboLevel, timeReward) => {
      if (this.gameManager.memory) {
        if (this.gameManager.memory.phase === 'cleared') this.soundManager.playRound();
        else this.soundManager.playClick(this.gameManager.currentNumber - 1);
        if (this.gameManager.memory.canTap) this.vibrationManager.vibrateCorrect();
        else this.vibrationManager.vibrateMedium();
        return;
      }
      const comboCount = this.gameManager.getComboCount();
      this.soundManager.playClick(comboCount);
      // Level-up callback already sends the stronger haptic. Don't overwrite it
      // with a light pulse or issue several conflicting requests in the same tap.
      if (!comboLevel || comboCount !== comboLevel.threshold) {
        this.vibrationManager.vibrateCorrect();
      }

      if (this.gameManager.isTimedMode()) {
        if (timeReward > 0) {
          // Leave the center of small cells clear for the lucky-star spark.
          const lift = this.gameManager.totalNumbers > 10 ? 18 : 6;
          const x = Math.max(48, Math.min(this.ui.width - 48, center.x));
          this.ui.showFloatingText(x, center.y - lift, `+${timeReward}秒`, '#FBBF24', 'tap');
        }
      } else {
        if (comboCount > 3) {
          this.ui.showFloatingText(center.x, center.y, `正确 ${comboCount}连击`, '#FBBF24', 'tap');
        } else {
          this.ui.showFloatingText(center.x, center.y, '正确', '#FBBF24', 'tap');
        }
      }
    };
    
    this.gameManager.onComboUpdate = (count, level, coinBonus, center) => {
      this.ui.updateCombo(count, level, center);

      if (coinBonus > 0) {
        this.ui.showFloatingText(center.x, center.y + 26, '通关 +' + coinBonus, '#BB6A00', 'tap');
        this.soundManager.playCoin();
      }

      const comboThresholds = [5, 10, 20];
      if (comboThresholds.includes(count) && this.gameManager.currentLevel === 3) {
        const unlockedAchievements = this.achievementManager.checkAchievement('combo', {
          count: count,
          level: this.gameManager.currentLevel
        });

        if (unlockedAchievements.length > 0) {
          this.ui.showAchievementNotification(unlockedAchievements);
          for (const a of unlockedAchievements) {
            if (a.reward && a.reward.type === 'coins' && a.reward.amount > 0) {
              this.ui.showCoinFlyEffect(a.reward.amount, center);
              this.soundManager.playCoin();
            }
          }
        }
        // 清除 pendingNotifications，避免后续重复提示
        this.achievementManager.getPendingNotifications();
      }
    };

    this.gameManager.onComboLevelUp = (level, count, center) => {
      this.ui.onComboLevelUp(level, count, center);
      this.vibrationManager.vibrateCombo(level.vibration);
    };
    
    this.gameManager.onComboBreak = (count, level) => {
      this.ui.onComboBreak(count, level);
    };

    this.gameManager.onEggTriggered = (egg) => {
      this.handleEggTriggered(egg);
    };

    this.gameManager.onRewardTriggered = (reward, center) => {
      this.ui.showRewardNotification(reward, center);
      this.soundManager.playCoin();
    };

    this.gameManager.onMilestone = (milestone) => {
      this.ui.showMilestoneEffect(milestone);
    };

    this.ui.onUseHint = () => {
      this.useHint();
    };

    this.ui.onOpenScoreHistory = () => {
      this.openScoreHistory();
    };

    this.scoreManager.onHighScore = level => {
      if (level !== 'memory') this.vibrationManager.vibrateCombo(2);
    };

    this.gameManager.onHintUsed = (count) => {
      this.ui.setHintCount(count);
      this.ui.triggerHintButtonAnimation();
    };
  }

  handleResetGame() {
    this.achievementManager.reset();
    this.coinManager.reset();
    this.skillManager.reset();
    this.itemManager.reset();
    this.scoreManager.reset();

    this.campaign.reset();
    this.clearSavedGameState();
    writeStorage('gameMode', 'timed');
    this.ui.setGameMode('timed');
    this.ui.achievementNotifications = [];
    this.ui.mapFrom = null;
    this.eggManager.reset();

    this.ui.setCoins(this.coinManager.getCoins());
    this.ui.setSkillsData(this.skillManager.getSkillProgress());
    this.ui.setHintCount(this.itemManager.getItemCount('hint'));
    this.ui.achievementsData = this.achievementManager.getAllAchievements();
    this.ui.initMenu();
  }

  handleEggTriggered(egg) {
    this.soundManager.playEgg();
    this.vibrationManager.vibrateCorrect();
    this.ui.triggerEggEffect(egg.reward.amount);

    this.ui.achievementsData = this.achievementManager.getAllAchievements();

    if (this.achievementManager.hasPendingNotifications()) {
      const unlockedAchievements = this.achievementManager.getPendingNotifications();
      this.ui.showAchievementNotification(unlockedAchievements);
      for (const a of unlockedAchievements) {
        if (a.reward && a.reward.type === 'coins' && a.reward.amount > 0) {
          this.ui.showCoinFlyEffect(a.reward.amount, { x: this.ui.width / 2, y: this.ui.height / 2 });
        }
      }
    }
  }

  handleInput(x, y) {
    if (this.ui.showModal) {
      if (this.ui.handleClick(x, y)) return;
      return;
    }

    if (this.ui.handleClick(x, y)) return;

    if (this.gameManager.gameState === 'playing') {
      if (this.coop.client) this.coop.tap(x, y);
      else this.gameManager.handleClick(x, y);
    }
  }

  startGame(count, level, gameMode = null) {
    const mode = gameMode || this.ui.getGameMode();
    if (mode !== 'memory') {
      if (!this.campaign[mode]?.canPlay(level)) return;
      count = LEVELS[level - 1].count;
    }
    this.ui.currentLevel = level;
    this.vignetteIntensity = 0;
    this.ui.setGameMode(mode);
    this.gameManager.initGame(count, level, mode);
    this.ui.setHintCount(this.gameManager.getHintCount());
    this.ui.initGame(this.gameManager.memory);
  }

  startNextLevel(level) {
    this.startGame(LEVELS[level - 1].count, level);
  }

  resetGame() {
    this.startGame(this.gameManager.polygonCount, this.gameManager.currentLevel);
  }

  backToMenu() {
    this.gameManager.reset();
    this.ui.initMenu();
  }

  finishMemoryRelay() {
    const relay = this.gameManager.memory;
    const result = this.scoreManager.recordScore('memory', relay.found, relay.elapsed);
    if (relay.phase === 'won') this.soundManager.playComplete();
    else this.soundManager.playFail();

    this.ui.memoryResult = result;
    this.ui.showModalDialog('memoryResult', '记忆接力', '', [
      {
        id: 'playAgain',
        text: '再来一局',
        action: () => {
          this.ui.hideModalImmediate();
          this.resetGame();
        }
      },
      {
        id: 'menu',
        text: '返回首页',
        action: () => {
          this.ui.hideModalImmediate();
          this.backToMenu();
        }
      }
    ]);
  }

  getRoundStats(time, result) {
    return {
      time, result,
      found: this.gameManager.getProgress(),
      total: this.gameManager.getTotalProgress(),
      maxCombo: this.gameManager.getMaxCombo(),
      hintsUsed: this.gameManager.hintsUsed,
      comboCoins: this.gameManager.comboCoins,
      errors: this.gameManager.getErrorCount()
    };
  }

  handleGameComplete(time) {
    if (this.gameManager.memory) return this.finishMemoryRelay();
    this.soundManager.playComplete();

    const level = this.gameManager.currentLevel;
    const numbersFound = this.gameManager.totalNumbers;
    const scoreResult = this.scoreManager.recordScore(level, numbersFound, time, this.gameManager.gameMode);
    const stats = this.getRoundStats(time, scoreResult);
    stats.reward = this.campaign.complete(level, this.gameManager.gameMode, stats);
    this.coinManager.addCoins(stats.reward.coins);
    if (stats.reward.first) this.ui.mapFrom = level;

    const next = this.campaign[this.gameManager.gameMode].next;

    const achievementData = {
      level: this.gameManager.currentLevel,
      time: time,
      errors: this.gameManager.getErrorCount(),
      totalNumbers: this.gameManager.totalNumbers,
      mode: this.gameManager.getGameMode()
    };

    const unlockedAchievements = [
      ...this.achievementManager.checkAchievement('level_complete', achievementData),
      ...this.achievementManager.checkAchievement('game_complete', achievementData)
    ];

    if (unlockedAchievements.length > 0) {
      this.ui.showAchievementNotification(unlockedAchievements);
      for (const a of unlockedAchievements) {
        if (a.reward && a.reward.type === 'coins' && a.reward.amount > 0) {
          this.ui.showCoinFlyEffect(a.reward.amount, { x: this.ui.width / 2, y: this.ui.height / 2 });
        }
      }
    }

    // 清除 pendingNotifications，避免后续重复提示
    this.achievementManager.getPendingNotifications();

    this.ui.roundStats = stats;

    const buttons = [
      {
        id: 'playAgain',
        text: '再玩一次',
        action: () => {
          this.ui.hideModalImmediate();
          this.resetGame();
        }
      },
      {
        id: 'menu',
        text: '返回首页',
        action: () => {
          this.ui.hideModalImmediate();
          this.backToMenu();
        }
      }
    ];

    buttons.unshift({
      id: next ? 'nextLevel' : 'map',
      subtitle: next ? LEVELS[next - 1].rule : null,
      text: next ? (level + 1 === next ? '下一关' : '继续闯关') + '  ·  ' + LEVELS[next - 1].name : '闯关地图',
      action: () => {
        this.ui.hideModalImmediate();
        if (next) this.startNextLevel(next);
        else {
          this.backToMenu();
          this.ui.openMap();
        }
      }
    });

    this.ui.showModalDialog(
      'gameComplete',
      '恭喜通关！',
      '',
      buttons
    );
  }

  handleGameFailed() {
    if (this.gameManager.memory) return this.finishMemoryRelay();
    this.soundManager.playFail();
    const progress = this.gameManager.getProgress();
    const time = this.gameManager.getCompletionTime();
    const level = this.gameManager.currentLevel;
    const scoreResult = this.scoreManager.recordScore(level, progress, time, this.gameManager.gameMode);

    this.achievementManager.checkAchievement('game_fail', {
      level: this.gameManager.currentLevel,
      progress: progress,
      total: this.gameManager.getTotalProgress()
    });

    const missedNumber = this.gameManager.currentNumber;
    const target = this.gameManager.polygons.find(p => p.number === missedNumber);
    this.ui.roundStats = { ...this.getRoundStats(time, scoreResult), missedNumber };

    this.ui.showModalDialog(
      'gameFailed',
      '再接再厉！',
      '',
      [
        {
          id: 'tryAgain',
          text: '再试一次',
          action: () => {
            this.ui.hideModalImmediate();
            this.resetGame();
          }
        },
        {
          id: 'review',
          text: '查看位置',
          action: () => this.ui.showMissedNumber(target.getCenter())
        },
        {
          id: 'menu',
          text: '返回首页',
          action: () => {
            this.ui.hideModalImmediate();
            this.backToMenu();
          }
        }
      ]
    );
  }

  update(deltaTime) {
    this.gameManager.update(deltaTime);
    this.ui.updateModalAnimation(deltaTime);
  }

  renderGameBackground(ctx) {
    const bgState = this.ui.getBackgroundState();
    const intensity = bgState.comboIntensity;

    // A subtle change in the paper tone marks long streaks without tinting the numbers.
    const phase = bgState.phase;
    const shift = Math.min(1, Math.max(0, intensity / 2));
    const gradient = ctx.createLinearGradient(0, 0, SCREEN_WIDTH * (0.7 + Math.sin(phase) * 0.3), SCREEN_HEIGHT);
    gradient.addColorStop(0, '#F6F7FC');
    gradient.addColorStop(0.56, 'rgb(' + Math.round(241 - 6 * shift) + ', 243, 251)');
    gradient.addColorStop(1, 'rgb(' + Math.round(243 - 17 * shift) + ', 246, 250)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

    // Background particles
    const particles = bgState.particles;
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.5, p.size), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  renderEmotionalTimerEffects(ctx, deltaTime) {
    const gm = this.gameManager;
    if (gm.gameState !== 'playing') {
      // 非游戏中：快速消退暗角
      this.vignetteIntensity = Math.max(0, this.vignetteIntensity - deltaTime * 3);
      if (this.vignetteIntensity < 0.01) {
        this.vignetteIntensity = 0;
        return;
      }
    } else if (gm.gameMode !== 'timed') {
      return;
    }

    if (gm.gameState === 'playing' && gm.gameMode === 'timed') {
      const timeLeft = gm.timeLeft;

      // --- 危险暗角 ---
      if (timeLeft < 5) {
        const ratio = timeLeft / 5;  // 1→0
        const target = Math.pow(1 - ratio, 0.6);  // 非线性：5秒→0, 4秒→0.38, 3秒→0.54, 0秒→1
        this.vignetteIntensity += (target - this.vignetteIntensity) * Math.min(1, deltaTime * 6);
      } else {
        this.vignetteIntensity = Math.max(0, this.vignetteIntensity - deltaTime * 2);
      }


    }

    // 绘制危险暗角
    if (this.vignetteIntensity > 0.01) {
      const alpha = this.vignetteIntensity * 0.45;
      const cx = SCREEN_WIDTH / 2;
      const cy = SCREEN_HEIGHT / 2;
      const maxR = Math.sqrt(cx * cx + cy * cy);

      const vignette = ctx.createRadialGradient(cx, cy, maxR * 0.2, cx, cy, maxR);
      vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vignette.addColorStop(0.4, `rgba(0, 0, 0, ${alpha * 0.2})`);
      vignette.addColorStop(0.7, `rgba(0, 0, 0, ${alpha * 0.5})`);
      vignette.addColorStop(1, `rgba(0, 0, 0, ${alpha})`);
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

      // 低时间时加一层红色叠加
      if (this.vignetteIntensity > 0.3) {
        const redAlpha = (this.vignetteIntensity - 0.3) * 0.25;
        ctx.fillStyle = `rgba(220, 38, 38, ${redAlpha})`;
        ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);
      }
    }

  }

  renderGameAreaBorder(ctx) {
    const { x, y, width, height, radius, color } = this.gameManager.getBoardBounds();
    pill(ctx, x - 3, y - 3, width + 6, height + 6, radius + 3, color);
  }

  render(deltaTime = 0.016) {
    if (this.gameManager.gameState !== 'menu') this.renderGameBackground(ctx);

    if (this.gameManager.gameState === 'playing' || this.gameManager.gameState === 'completed' || this.gameManager.gameState === 'failed') {
      this.renderGameAreaBorder(ctx);
      this.gameManager.render(ctx);
    }

    this.ui.comboData.remaining = this.gameManager.comboManager.getRemainingRatio();
    this.ui.hintsUsed = this.gameManager.hintsUsed || 0;
    this.ui.shuffling = !!this.gameManager.shuffle;
    this.ui.render(
      ctx,
      this.gameManager.gameState,
      this.gameManager.currentNumber,
      this.gameManager.totalNumbers,
      this.gameManager.getTimeLeft(),
      deltaTime,
      this.gameManager.getProgress()
    );

    if (!this.ui.showModal) this.renderEmotionalTimerEffects(ctx, deltaTime);
  }

  loop() {
    const now = Date.now();
    const deltaTime = this.lastFrameTime ? (now - this.lastFrameTime) / 1000 : 0.016;
    this.lastFrameTime = now;
    
    // 更新性能监控
    perfMonitor.update();
    
    this.update(deltaTime);
    this.render(deltaTime);
    this.aniId = requestAnimationFrame(this.loop);
  }

  startLoop() {
    this.lastFrameTime = Date.now();
    this.aniId = requestAnimationFrame(this.loop);
  }

  loadGameMode() {
    const mode = readStorage('gameMode');
    return ['timed', 'untimed', 'memory'].includes(mode) ? mode : 'timed';
  }

  openAchievements() {
    this.ui.achievementsData = this.achievementManager.getAllAchievements()
      .filter(a => a.category !== 'coop' || a.unlocked || this.coop.endpoint);
  }

  closeAchievements() {
    this.ui.showAchievements = false;
  }

  useHint() {
    if (this.coop.client) this.coop.hint();
    else this.gameManager.useHint();
  }

  openShop() {
    this.ui.shopProducts = this.shopManager.getAllProducts();
    this.ui.showShop = true;
  }

  confirmReset() {
    this.ui.showModalDialog('resetConfirm', '重置游戏数据',
      '重置后会清除以下数据\n\n金币和技能\n提示库存和成就\n所有关卡进度和历史战绩\n\n重置后无法恢复，确定继续吗？',
      [
        { id: 'cancel', text: '取消', action: () => this.ui.hideModalImmediate() },
        { id: 'confirm', text: '确认重置', action: () => this.handleResetGame() }
      ]);
  }

  handleShopBuy(product) {
    const result = this.shopManager.buy(product.id);

    if (result.success) {
      this.soundManager.playUiClick('unlock');
      this.ui.setSkillsData(this.skillManager.getSkillProgress());
      this.ui.showFloatingText(this.ui.width / 2, this.ui.height / 2, '提示 +' + result.itemsAdded, '#10B981', 'skills');
    } else {
      this.soundManager.playError();
      if (result.reason === 'not_enough_coins') {
        this.ui.showFloatingText(this.ui.width / 2, this.ui.height / 2, '金币不足!', '#EF4444');
      }
    }
  }

  openSkills() {
    this.ui.setHintCount(this.itemManager.getItemCount('hint'));
    this.ui.skillsData = this.skillManager.getSkillProgress();
    this.ui.shopProducts = this.shopManager.getAllProducts();
    this.ui.skillScrollOffset = 0;
    this.ui.skillScrollVelocity = 0;
    this.ui.skillIsTouching = false;
    this.ui.showSkills = true;
  }

  openScoreHistory() {
    this.ui.scoreHistoryData = this.scoreManager.scores;
    this.ui.showScoreHistory = true;
    this.ui.scoreMode = this.ui.gameMode;
    this.ui.scoreLevel = this.ui.lastScoreLevel();
    this.ui.showOldScores = false;
    this.ui.showCoopScores = false;
    this.ui.scoreHistoryScrollOffset = 0;
    this.ui.scoreHistoryScrollVelocity = 0;
    this.ui.scoreHistoryIsTouching = false;
  }

  handleSkillUnlock(skillId) {
    const skill = this.skillManager.getSkill(skillId);
    if (!skill) return;

    const result = this.skillManager.unlockSkill(skillId);

    if (result) {
      this.soundManager.playUiClick('unlock');
      this.ui.showFloatingText(this.ui.width / 2, this.ui.height / 2, `解锁 ${skill.name}!`, '#10B981', 'skills');
      this.ui.skillsData = this.skillManager.getSkillProgress();
    } else {
      this.soundManager.playError();
      this.ui.showFloatingText(this.ui.width / 2, this.ui.height / 2, '金币不足!', '#EF4444', 'skills');
    }
  }

  getBestTime(mode, level) {
    return this.campaign[mode]?.records[level]?.bestTime ?? null;
  }
}
