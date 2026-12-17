import { LEVELS, targetNumber } from './levels.js';
import BubbleGenerator from './bubbleGenerator.js';
import MemoryRelay, { RELAY_TOTAL } from './memoryRelay.js';
import ComboManager from './comboManager.js';
import EggManager from './eggManager.js';
import TapEffects from './tapEffects.js';
import { COLOR_SCHEME, MEMORY_COVER, MEMORY_TARGET } from './constants/colors.js';

export default class GameManager {
  constructor(width, height, safeArea) {
    this.width = width;
    this.height = height;
    this.generator = new BubbleGenerator(width, height, { safeArea });
    this.comboManager = new ComboManager();
    this.eggManager = new EggManager();
    this.polygons = [];
    this.tapEffects = new TapEffects();
    this.memory = null;
    this.currentNumber = 1;
    this.totalNumbers = 0;
    this.gameState = 'menu';
    this.startTime = 0;
    this.endTime = 0;
    this.totalPausedDuration = 0;
    this.currentLevel = 1;
    this.polygonCount = 10;
    this.onGameComplete = null;
    this.onError = null;
    this.onCorrectClick = null;
    this.onNeutralTap = null;
    this.onComboUpdate = null;
    this.onComboLevelUp = null;
    this.onComboBreak = null;
    this.onEggTriggered = null;

    this.level = LEVELS[0];
    this.found = 0;
    this.timeLeft = this.level.initial;
    this.timerInterval = null;
    this.clickCount = 0;
    this.errorCount = 0;
    this.gameMode = 'timed';
    
    this.hintCount = 0;
    this.hintedPolygon = null;
    this.onHintUsed = null;
    this.itemManager = null;
    this.skillManager = null;
    this.coinManager = null;
    this.rewardManager = null;
    this.eye = null;
    this.onRewardTriggered = null;
    this.onMilestone = null;

    this.setupComboCallbacks();
  }

  setupComboCallbacks() {
    this.comboManager.onComboUpdate = (count, level) => {
      let coinBonus = 0;
      if (count && count % 5 === 0 && this.comboAwards < this.level.comboAwards) {
        coinBonus = this.skillManager?.getComboCoinBonus(this.comboAwards) || 0;
        this.comboCoins += coinBonus;
        if (coinBonus) this.comboAwards++;
      }
      if (this.onComboUpdate) {
        this.onComboUpdate(count, level, coinBonus, this._lastClickCenter);
      }
    };

    this.comboManager.onComboLevelUp = (level, count) => {
      if (this.onComboLevelUp) {
        this.onComboLevelUp(level, count, this._lastClickCenter);
      }
    };
    
    this.comboManager.onComboBreak = (count, level) => {
      if (this.onComboBreak) {
        this.onComboBreak(count, level);
      }
    };
  }

  loadBoard(count, cells) {
    this.polygons = cells || this.generator.generatePolygons(count, 'normal');
    this.found = 0;
    this.totalNumbers = this.polygons.length;
    this.currentNumber = targetNumber(this.level, 0, this.totalNumbers);
    this.tapEffects.reset();
  }

  clearRoundTimers() {
    this.stopTimer();
    this.eye = null;
    this.remote = false;
    this.shuffle = null;
    this.comboManager.reset();
  }

  initGame(count, level = 1, gameMode = 'timed', cells = null) {
    this.clearRoundTimers();
    this.memory = gameMode === 'memory' ? new MemoryRelay() : null;
    this.polygonCount = this.memory ? this.memory.size : count;
    this.currentLevel = this.memory ? 1 : level;
    this.level = LEVELS[this.currentLevel - 1];
    this.hintsUsed = 0;
    this.hintDropped = false;
    this.comboCoins = 0;
    this.comboAwards = 0;
    this.rescues = 0;
    this.eyeUses = 0;
    this.reveal = 0;
    this.gameMode = gameMode;
    this.isPaused = false;
    this.pauseStartTime = 0;
    this.loadBoard(this.polygonCount, cells);
    this.gameState = 'playing';
    this.startTime = Date.now();
    this.totalPausedDuration = 0;
    this.timeLeft = this.level.initial;
    this.clickCount = 0;
    this.errorCount = 0;
    this.hintCount = this.itemManager ? this.itemManager.getItemCount('hint') : 0;
    this.hintedPolygon = null;
    
    this.eggManager.resetSequence();
    if (this.memory) return;

    this.comboManager.setTimeLimit(this.skillManager?.getComboInterval?.() || 2000);
    this.scheduleEagleEye();
    if (this.gameMode === 'timed') {
      if (this.skillManager) this.timeLeft += this.skillManager.getInitialTimeBonus();
      this.startTimer();
    }
  }

  scheduleEagleEye() {
    const limit = this.skillManager?.effect?.('eagle_eye') || 0;
    this.eye = this.eyeUses < limit ? { elapsed: 0, active: false } : null;
  }

  updateEagleEye(dt) {
    if (!this.eye) return;
    const eye = this.eye;
    if (eye.active) {
      eye.elapsed += dt;
      if (eye.elapsed >= 2) {
        this.clearHint();
        this.eye = null;
      }
      return;
    }

    if (this.isTimedMode()) {
      if (this.timeLeft <= 0 || this.timeLeft > 5) return;
    } else {
      eye.elapsed += dt;
      if (eye.elapsed < 10) return;
    }

    const target = this.polygons.find(p => p.number === this.currentNumber);
    if (!target || this.hintedPolygon) return;
    this.hintedPolygon = target;
    target.setHintHighlight(true);
    eye.active = true;
    eye.elapsed = 0;
    this.eyeUses++;
  }

  beginShuffle() {
    this.stopTimer();
    this.comboManager.pause();
    this.shuffle = { start: Date.now(), elapsed: 0, swapped: false };
  }

  updateShuffle(dt) {
    const shuffle = this.shuffle;
    shuffle.elapsed += dt;
    if (!shuffle.swapped && shuffle.elapsed >= 0.3) {
      // One random cycle moves every remaining number and preserves all hit areas.
      const cells = this.polygons.filter(p => !p.isClicked);
      for (let i = cells.length - 1; i > 0; i--) {
        const other = cells[Math.floor(Math.random() * i)];
        const value = cells[i].number;
        cells[i].setNumber(other.number);
        other.setNumber(value);
      }
      shuffle.swapped = true;
    }
    if (shuffle.elapsed >= 0.6) {
      this.totalPausedDuration += Date.now() - shuffle.start;
      this.shuffle = null;
      this.comboManager.resume();
      this.startTimer();
    }
  }

  handleClick(x, y) {
    if (this.gameState !== 'playing' || this.isPaused || this.shuffle) return;
    if (this.isTimedMode()) {
      this.updateTimer();
      if (this.gameState !== 'playing') return;
    }

    if (this.memory && !this.memory.canTap) return;

    // Match the board's camera transform during impact shake.
    x -= this.tapEffects.offset.x;
    y -= this.tapEffects.offset.y;
    for (const polygon of this.polygons) {
      if (polygon.containsPoint({ x, y })) {
        // 观察阶段可以放心看位置，只有点 1 才会开始这一轮。
        if (this.memory?.phase === 'preview' && polygon.number !== 1) {
          if (this.onNeutralTap) this.onNeutralTap();
          return;
        }
        if (polygon.isClicked) {
          this.tapEffects.emitContact({ x, y }, 'repeat');
          if (this.onNeutralTap) this.onNeutralTap();
          return;
        }
        if (polygon.number === this.currentNumber) {
          this.handleCorrectClick(polygon, { x, y });
        } else {
          this.handleWrongClick(polygon, { x, y });
        }

        if (this.memory) return;
        const triggeredEgg = this.eggManager.checkClick(
          polygon.number,
          this.gameMode,
          this.currentLevel,
          this.totalNumbers
        );

        if (triggeredEgg) {
          if (this.onEggTriggered) {
            this.onEggTriggered(triggeredEgg);
          }
        }

        return;
      }
    }
    const bounds = this.getBoardBounds();
    if (x >= bounds.x && x <= bounds.x + bounds.width && y >= bounds.y && y <= bounds.y + bounds.height) {
      this.tapEffects.emitContact({ x, y });
    }
  }

  handleCorrectClick(polygon, point = polygon.getCenter()) {
    polygon.isClicked = true;
    // The dt-driven success impulse owns the whole visual lifecycle.
    polygon.resetHighlight();

    if (this.hintedPolygon === polygon) {
      this.clearHint();
    }

    this.found++;
    this.currentNumber = targetNumber(this.level, this.found, this.totalNumbers);
    this.clickCount++;

    const center = polygon.getCenter();
    if (this.memory) {
      polygon.playSuccess();
      this.memory.correct(this.currentNumber > this.totalNumbers);
      if (this.onCorrectClick) this.onCorrectClick(center);
      return;
    }

    this.scheduleEagleEye();
    this._lastClickCenter = center;

    const comboLevel = this.comboManager.onCorrectClick();
    const comboCount = this.comboManager.getComboCount();
    polygon.playSuccess(comboCount);
    if (this.level.fade) polygon.successTime = 0.3;
    this.tapEffects.emit(point, comboCount);

    let timeReward = 0;
    if (this.isTimedMode()) {
      const rescue = this.timeLeft < 5 ? this.skillManager?.getTimeBonusPerClick(this.rescues) || 0 : 0;
      if (rescue) this.rescues++;
      timeReward = this.addTime(this.level.bonus + rescue);
    }

    if (this.onCorrectClick) {
      this.onCorrectClick(center, comboLevel, timeReward);
    }

    // 检查奖励触发
    if (this.rewardManager && this.gameMode === 'timed') {
      const reward = this.rewardManager.checkReward({
        itemManager: this.itemManager,
        coinManager: this.coinManager,
        gameManager: this
      });
      
      if (reward && this.onRewardTriggered) {
        this.onRewardTriggered(reward, center);
      }
    }

    if (this.found === this.totalNumbers) {
      this.handleGameComplete();
    } else if (this.level.shuffle && this.found % this.level.shuffle === 0) {
      this.beginShuffle();
    }
  }

  handleWrongClick(polygon, point = polygon.getCenter()) {
    polygon.shake();
    this.tapEffects.emit(point, 0, true);
    this.errorCount++;
    this.clickCount++;
    
    if (this.memory) {
      this.memory.miss();
      if (this.onError) this.onError(polygon.getCenter());
      return;
    }
    this.comboManager.onWrongClick();
    
    let penalty = 0;
    if (this.gameMode === 'timed') {
      const customPenalty = this.skillManager ? this.skillManager.getErrorTimePenalty() : null;
      penalty = Math.min(this.level.penalty, customPenalty ?? Infinity);
      this.timeLeft -= penalty;
      if (this.timeLeft < 0) {
        this.timeLeft = 0;
      }
    }
    
    if (this.onError) {
      const center = polygon.getCenter();
      this.onError(center, penalty);
    }
    if (this.isTimedMode() && this.timeLeft <= 0) this.handleGameFailed();
  }

  handleGameComplete() {
    if (this.gameState !== 'playing') return;
    this.stopTimer();
    this.comboManager.clearComboTimer();
    this.eye = null;
    this.gameState = 'completed';
    this.endTime = Date.now();
    const completionTime = this.getCompletionTime();

    if (this.onGameComplete) {
      this.onGameComplete(completionTime);
    }
  }

  hasNextLevel() {
    return !this.memory && this.currentLevel < LEVELS.length;
  }

  reset() {
    this.tapEffects.reset();
    this.clearRoundTimers();
    this.memory = null;
    this.isPaused = false;
    this.polygons = [];
    this.found = 0;
    this.currentNumber = 1;
    this.gameState = 'menu';
    this.startTime = 0;
    this.endTime = 0;
    this.totalPausedDuration = 0;
    this.timeLeft = this.level.initial;
    this.clickCount = 0;
    this.errorCount = 0;
    this.eggManager.resetSequence();
    this.hintCount = this.itemManager ? this.itemManager.getItemCount('hint') : 0;
    this.hintedPolygon = null;
  }

  getComboCount() {
    return this.comboManager.getComboCount();
  }

  getComboMultiplier() {
    return this.comboManager.getMultiplier();
  }

  getMaxCombo() {
    return this.comboManager.getMaxCombo();
  }

  getComboLevel() {
    return this.comboManager.getCurrentComboLevel();
  }

  setItemManager(itemManager) {
    this.itemManager = itemManager;
  }

  setSkillManager(skillManager) {
    this.skillManager = skillManager;
  }

  setCoinManager(coinManager) {
    this.coinManager = coinManager;
  }

  setEggManager(eggManager) {
    this.eggManager = eggManager;
  }

  update(deltaTime = 0.016) {
    if (this.isPaused) return;
    if (this.gameState === 'menu') this.tapEffects.reset();
    this.tapEffects.update(deltaTime);
    for (const polygon of this.polygons) {
      polygon.update(deltaTime);
    }
    
    if (this.memory && this.gameState === 'playing') {
      const event = this.memory.update(deltaTime);
      if (event === 'next') this.loadBoard(this.memory.size);
      if (event === 'won') this.handleGameComplete();
      if (event === 'lost') this.handleGameFailed();
      return;
    }

    if (this.gameState === 'completed' && this.level.fade) this.reveal += deltaTime;
    if (this.remote) {
      // Only interpolate the display. The room owns timeout, shuffle and skill decisions.
      if (!this.shuffle && this.isTimedMode() && this.gameState === 'playing') {
        this.timeLeft = Math.max(0, this.timeLeft - deltaTime);
      }
      return;
    }
    if (this.shuffle) return this.updateShuffle(deltaTime);
    if (this.gameState === 'playing') this.updateEagleEye(deltaTime);

    // 注意：倒计时由 setInterval 在 updateTimer() 中管理
    // 不在此处重复扣减，避免双倍计时问题
    // 仅检查是否超时（用于处理边界情况）
    if (this.gameMode === 'timed' && this.gameState === 'playing' && !this.isPaused) {
      if (this.timeLeft <= 0 && this.gameState !== 'failed') {
        this.handleGameFailed();
      }
    }
  }

  handleGameFailed() {
    if (this.gameState !== 'playing') return;
    this.stopTimer();
    this.comboManager.clearComboTimer();
    this.eye = null;
    this.endTime = Date.now();
    this.gameState = 'failed';
    if (this.onGameFailed) {
      this.onGameFailed();
    }
  }

  getBoardBounds() {
    const covered = this.isPaused || this.memory?.phase === 'recall';
    return { ...this.generator.computeBounds(), radius: 18, color: covered ? MEMORY_COVER.edge : COLOR_SCHEME.board };
  }

  visibleMark(polygon) {
    if (!this.level.fade || !polygon.isClicked) return polygon.isClicked;
    if (this.isPaused) return false;
    if (this.gameState === 'completed') return polygon.reducedMotion || polygon.number <= this.reveal * 175;
    return polygon.successTime > 0;
  }

  render(ctx) {
    const { x: clipX, y: clipY, width: clipW, height: clipH, radius: clipRadius, color } = this.getBoardBounds();

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(clipX + clipRadius, clipY);
    ctx.lineTo(clipX + clipW - clipRadius, clipY);
    ctx.quadraticCurveTo(clipX + clipW, clipY, clipX + clipW, clipY + clipRadius);
    ctx.lineTo(clipX + clipW, clipY + clipH - clipRadius);
    ctx.quadraticCurveTo(clipX + clipW, clipY + clipH, clipX + clipW - clipRadius, clipY + clipH);
    ctx.lineTo(clipX + clipRadius, clipY + clipH);
    ctx.quadraticCurveTo(clipX, clipY + clipH, clipX, clipY + clipH - clipRadius);
    ctx.lineTo(clipX, clipY + clipRadius);
    ctx.quadraticCurveTo(clipX, clipY, clipX + clipRadius, clipY);
    ctx.closePath();
    ctx.clip();

    ctx.fillStyle = color;
    ctx.fillRect(clipX, clipY, clipW, clipH);

    ctx.save();
    ctx.translate(this.tapEffects.offset.x, this.tapEffects.offset.y);
    const covered = this.isPaused || this.memory?.phase === 'recall';
    // 观察和回看时标出起点或漏掉的数字。盖住时所有未点击格必须完全一致。
    for (const polygon of this.polygons) {
      const target = this.memory && polygon.number === this.currentNumber;
      polygon.renderShape(ctx, covered ? MEMORY_COVER : target ? MEMORY_TARGET : null, this.visibleMark(polygon));
    }
    this.tapEffects.render(ctx);
    // 再绘制所有文字（顶层），确保文字不被其他图形的线条遮挡
    for (const polygon of this.polygons) {
      if (covered && !this.visibleMark(polygon)) polygon.renderCover(ctx);
      else {
        if (this.shuffle && !polygon.isClicked && !polygon.reducedMotion) {
          ctx.globalAlpha = Math.abs(this.shuffle.elapsed / 0.3 - 1);
        }
        polygon.renderText(ctx, this.totalNumbers > 30, this.visibleMark(polygon));
        if (this.shuffle) ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
    this.tapEffects.renderAccents(ctx, { x: clipX, y: clipY, width: clipW, height: clipH });

    ctx.restore();
  }

  getCompletionTime() {
    if (this.memory) return this.memory.elapsed;
    if (this.startTime === 0) return 0;
    const endTime = this.gameState === 'playing' ? Date.now() : this.endTime;
    const paused = this.totalPausedDuration + (this.isPaused ? Date.now() - this.pauseStartTime : 0);
    return (endTime - this.startTime - paused) / 1000;
  }

  getProgress() {
    return this.memory ? this.memory.found : this.found;
  }

  checkMilestone() {
    if (!this.onMilestone || this.totalNumbers <= 10) return;

    const progress = this.getProgress();

    const milestones = [
      { pct: 0.25, label: '25%', color: '#3B82F6' },
      { pct: 0.5,  label: '半程', color: '#F97316' },
      { pct: 0.75, label: '75%', color: '#8B5CF6' }
    ];

    for (const m of milestones) {
      const target = Math.round(m.pct * this.totalNumbers);
      if (progress === target) {
        this.onMilestone(m);
        break;
      }
    }
  }

  getTotalProgress() {
    return this.memory ? RELAY_TOTAL : this.totalNumbers;
  }

  startTimer() {
    if (this.gameMode !== 'timed') return;
    this.stopTimer();
    this.timerStartTime = Date.now();
    this.timerLastUpdate = this.timerStartTime;
    this.isPaused = false;
    
    this.timerInterval = setInterval(() => {
      this.updateTimer();
    }, 100);
  }

  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  updateTimer() {
    if (!this.timerInterval || this.isPaused || this.shuffle) return;
    const now = Date.now();
    const elapsed = Math.max(0, now - this.timerLastUpdate) / 1000;
    this.timerLastUpdate = now;
    
    this.timeLeft = Math.max(0, this.timeLeft - elapsed);
    
    if (this.timeLeft <= 0) {
      this.handleGameFailed();
    }
  }

  pauseTimer() {
    if (this.gameState !== 'playing' || this.isPaused) return false;
    this.isPaused = true;
    this.pauseStartTime = Date.now();
    this.comboManager.pause();
    if (this.gameMode === 'timed') {
      this.stopTimer();
    }
    return true;
  }

  resumeTimer() {
    if (!this.isPaused) return false;
    this.isPaused = false;
    const duration = Date.now() - this.pauseStartTime;
    this.totalPausedDuration += duration;
    if (this.shuffle) {
      this.shuffle.start += duration;
      return true;
    }
    this.comboManager.resume();
    if (this.gameMode === 'timed') {
      this.timerLastUpdate = Date.now();
      this.startTimer();
    }
    return true;
  }

  togglePause() {
    if (this.isPaused) {
      return this.resumeTimer();
    } else {
      return this.pauseTimer();
    }
  }

  isTimerPaused() {
    return this.isPaused;
  }

  getTimeLeft() {
    return this.timeLeft;
  }

  getClickCount() {
    return this.clickCount;
  }

  getErrorCount() {
    return this.errorCount;
  }

  getGameMode() {
    return this.gameMode;
  }

  setGameMode(mode) {
    this.gameMode = mode;
  }

  isTimedMode() {
    return this.gameMode === 'timed';
  }

  setRewardManager(rewardManager) {
    this.rewardManager = rewardManager;
  }

  addTime(seconds) {
    const before = this.timeLeft;
    this.timeLeft = Math.min(this.level.cap, this.timeLeft + seconds);
    return Math.round((this.timeLeft - before) * 10) / 10;
  }

  useHint() {
    if (this.memory || this.isPaused || this.shuffle || this.gameState !== 'playing') return false;
    if (this.currentNumber > this.totalNumbers) return false;

    // 如果已有提示高亮的目标，不消耗提示次数
    if (this.hintedPolygon) {
      // 已有提示，检查目标是否仍是当前数字
      if (this.hintedPolygon.number === this.currentNumber && !this.hintedPolygon.isClicked) {
        // 目标未变，不消耗提示
        return true;
      }
      // 目标已失效，清除旧提示
      this.clearHint();
    }

    if (this.hintsUsed >= this.level.hints) return false;
    if (!this.itemManager || !this.itemManager.hasItem('hint', 1)) return false;

    const targetPolygon = this.polygons.find(p => p.number === this.currentNumber && !p.isClicked);
    if (!targetPolygon) return false;

    if (this.itemManager.useItem('hint', 1) === false) return false;
    this.eye = null;
    this.hintsUsed++;
    this.hintCount = this.itemManager.getItemCount('hint');
    this.hintedPolygon = targetPolygon;
    targetPolygon.setHintHighlight(true);

    if (this.onHintUsed) {
      this.onHintUsed(this.hintCount);
    }

    return true;
  }

  clearHint() {
    if (this.hintedPolygon) {
      this.hintedPolygon.setHintHighlight(false);
      this.hintedPolygon = null;
    }
  }

  getHintCount() {
    return this.hintCount;
  }
}
