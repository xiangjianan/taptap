import { scoreKey } from './scoreManager.js';
import { LEVELS } from './levels.js';
import { mapLayout, renderLevelDetail, renderMap, stars } from './levelMap.js';
import { getColorScheme, MEMORY_COVER } from './constants/colors.js';
import { ROUND_SIZES, RELAY_TOTAL, MAX_HEARTS } from './memoryRelay.js';
import TapEffects from './tapEffects.js';
import { prefersReducedMotion } from './visualTheme.js';
import { bunny, buttonFace, confetti, icon, label, oval, pill, poster, sparkle } from './gameArt.js';

const { text: ink, textSecondary: muted, primary: blue, background: cloud, border: line } = getColorScheme();
const white = '#FFFFFF';
const REWARD_STYLES = {
  time: { color: '#71F2CA', name: '加时', icon: 'timed' },
  hint: { color: '#D5FB62', name: '提示', icon: 'hint' },
  coin: { color: '#FFD550', name: '金币', icon: 'coin' }
};
const REWARD_POP_DURATION = 0.85;
const MODES = [
  { id: 'timed', label: '限时模式', color: blue, tip: '从 1 开始按顺序点，点对加时，点错扣时' },
  { id: 'untimed', label: '自由模式', color: '#007969', tip: '没有倒计时，慢慢找出 1 到 100' },
  { id: 'memory', label: '记忆接力', color: MEMORY_COVER.ink, tip: '先记住位置，点 1 盖牌，再凭记忆往下找' }
];

export default class UI {
  constructor(width, height, safeArea) {
    this.width = width;
    this.height = height;
    this.safeArea = safeArea || { top: 0, bottom: 0, left: 0, right: 0 };
    this.buttons = [];
    this.showInstructions = false;
    this.onBackToMenu = null;
    this.onRefreshGame = null;
    this.currentLevel = 1;
    this.campaign = null;
    this.showMap = false;
    this.mapDetail = null;
    this.mapAge = 0;
    this.hintsUsed = 0;

    this.showModal = false;
    this.modalType = null;
    this.modalTitle = '';
    this.modalMessage = '';
    this.modalButtons = [];
    this.modalAnimation = 0;
    this.modalTargetAnimation = 1;
    this.modalAge = 0;
    
    this.mouseX = 0;
    this.mouseY = 0;
    this.hoveredButton = null;
    this.clickedButton = null;
    this.clickAnimation = 0;
    this.onPlayClickSound = null;
    
    this.floatingTexts = [];
    this.tapFeedback = new TapEffects();
    this.feedbackPoint = null;
    this.feedbackTriggered = false;
    this.homePress = null;
    this.coinFlyAnimations = [];
    this.coinBoxBounce = 0;
    this.flashAlpha = 0;
    this.flashTargetAlpha = 0;
    this.milestoneFlash = null;
    this.shakeOffset = { x: 0, y: 0 };
    this.shakeTime = 0;

    this.eggTriggered = false;
    this.eggTriggerTime = 0;
    this.eggReward = '';
    this.eggCloseButton = null;

    this.gameState = 'menu';
    this.lastNumber = 1;
    this.targetPulse = 0;
    this.displayProgress = 0;

    this.menuAnimation = 0;
    this.mascotWink = 0;
    this.soundEnabled = true;
    this.modePosition = null;
    
    this.gameMode = 'timed';
    this.headerButtons = null;
    this.onShare = null;

    this.modeSwitcher = {
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      animation: 0,
      targetAnimation: 1,
      hoveredSegment: null,
      clickedSegment: null
    };
    
    this.achievementNotifications = [];
    this.achievementNotificationDuration = 3000;
    
    // 奖励通知
    this.rewardNotifications = [];
    
    this.showAchievements = false;
    this.achievementsData = null;
    this.achievementScrollOffset = 0;
    this.touchStartY = 0;
    this.lastTouchY = 0;
    this.isTouching = false;
    
    this.scrollVelocity = 0;
    this.scrollFriction = 0.95;
    this.scrollMinVelocity = 0.5;
    this.lastScrollDelta = 0;
    this.lastScrollTime = 0;
    
    this.comboData = { count: 0, level: null, scale: 1, remaining: 0 };
    this.comboParticles = [];
    
    this.hintCount = 0;
    this.onUseHint = null;
    this.hintButtonAnimation = 0;
    
    this.showSkills = false;
    this.skillsData = null;
    this.onOpenSkills = null;
    this.skillScrollOffset = 0;
    this.skillTouchStartY = 0;
    this.skillLastTouchY = 0;
    this.skillIsTouching = false;
    this.skillScrollVelocity = 0;
    this.skillScrollFriction = 0.95;
    this.skillScrollMinVelocity = 0.5;
    this.skillLastScrollDelta = 0;
    this.skillLastScrollTime = 0;
    
    this.coins = 0;
    this.onOpenShop = null;
    this.onTogglePause = null;
    this.isPaused = false;
    
    this.showShop = false;
    this.shopScrollOffset = 0;
    this.shopTouchStartY = 0;
    this.shopLastTouchY = 0;
    this.shopIsTouching = false;
    this.shopScrollVelocity = 0;
    this.shopScrollFriction = 0.95;
    this.shopScrollMinVelocity = 0.5;
    this.shopLastScrollDelta = 0;
    this.shopLastScrollTime = 0;
    this.shopProducts = null;

    this.shimmerTime = 0;

    // Score history
    this.showScoreHistory = false;
    this.scoreHistoryData = {};
    this.scoreMode = 'timed';
    this.showOldScores = false;
    this.scoreLevel = 1;
    this.scoreHistoryScrollOffset = 0;
    this.scoreHistoryTouchStartY = 0;
    this.scoreHistoryLastTouchY = 0;
    this.scoreHistoryIsTouching = false;
    this.scoreHistoryScrollVelocity = 0;
    this.scoreHistoryLastScrollDelta = 0;
    this.scoreHistoryLastScrollTime = 0;
    this.onOpenScoreHistory = null;

    // Dynamic background state
    this.bgPhase = 0;
    this.reducedMotion = prefersReducedMotion();
    this.bgParticles = [];
    this.bgComboIntensity = 0;
  }

  getScheme() {
    return getColorScheme();
  }

  get mapProgress() {
    return this.campaign?.[this.gameMode];
  }

  get levelPanelOpen() {
    return this.showMap || !!this.mapDetail;
  }

  get activeMode() {
    return MODES.find(m => m.id === this.gameMode) || MODES[0];
  }

  drawMenuButton(ctx, button, hover, held, alpha) {
    const { id, x, y, width: w, height: h, text } = button;
    const cx = x + w / 2, cy = y + h / 2;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (!this.reducedMotion) {
      const scale = this.tapFeedback.getButtonScale(id) ?? (held ? 0.969 : 1);
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);
      ctx.translate(-cx, -cy);
    }
    if (id === 'map') {
      const color = this.activeMode.color;
      if (held) pill(ctx, x, y, w, h, h / 2, cloud);
      icon(ctx, 'map', cx - 67, cy, 20, color);
      label(ctx, text, cx + 3, cy, 15, color, w - 70);
      icon(ctx, 'arrow', cx + 72, cy, 17, color);
    } else if (id === 'start') {
      buttonFace(ctx, x, y, w, h, this.activeMode.color, held, h / 2);
      label(ctx, text, cx - 15, cy, h < 58 ? 18 : 20, white, w - 70, 700);
      icon(ctx, 'arrow', cx + (h < 58 ? 42 : 48), cy, 23, white);
    } else {
      const color = hover || held ? this.activeMode.color : ink;
      if (held) oval(ctx, cx, cy - 11, 21, 21, cloud);
      icon(ctx, button.icon, cx, cy - 11, h < 60 ? 23 : 25, color);
      label(ctx, text, cx, cy + 17, w < 76 ? 13 : 14, color, w - 3, 500);
    }
    ctx.restore();
  }

  drawModeSwitcher(ctx) {
    const { x, y, width, height, clickedSegment, hoveredSegment } = this.modeSwitcher;
    const w = width / MODES.length;
    const slot = this.modePosition ?? MODES.indexOf(this.activeMode);
    const cy = y + height / 2;
    const size = Math.min(16, Math.floor((w - 16) / 6.25));
    const drawTab = ({ id, label: text }, i, selected = false) => {
      const color = selected ? white : clickedSegment === id || hoveredSegment === id ? ink : muted;
      const cx = x + w * (i + 0.5);
      const ty = cy + (id === clickedSegment ? 1 : 0);
      icon(ctx, id, cx - size * 2.17, ty, size * 1.26, color);
      label(ctx, text, cx + size * 0.77, ty, size, color, 4.15 * size, selected ? 700 : 500);
    };
    pill(ctx, x, y, width, height, height / 2, '#EFF1F7');
    MODES.forEach((mode, i) => {
      if (i !== slot) drawTab(mode, i);
    });
    // Clip the white labels to the sliding selection, including during rapid reversals.
    ctx.save();
    pill(ctx, x + 4 + slot * w, y + 4, w - 8, height - 8, height / 2, ink);
    ctx.clip();
    MODES.forEach((mode, i) => {
      if (Math.abs(i - slot) < 1) drawTab(mode, i, true);
    });
    ctx.restore();
  }

  isPointInModeSwitcher(x, y) {
    const ms = this.modeSwitcher;
    if (!ms.width || x < ms.x || x >= ms.x + ms.width || y < ms.y || y > ms.y + ms.height) return null;
    return MODES[Math.floor((x - ms.x) * MODES.length / ms.width)].id;
  }

  handleModeSwitcherClick(x, y) {
    const segment = this.isPointInModeSwitcher(x, y);
    if (!segment) return false;
    this.playClickFeedback(segment === this.gameMode ? 'tap' : segment);
    if (segment !== this.gameMode) this.onSelectMode(segment);
    return true;
  }

  updateModeSwitcherHover(x, y) {
    this.modeSwitcher.hoveredSegment = this.isPointInModeSwitcher(x, y);
  }

  showFloatingText(x, y, text, color, source = null) {
    // Tap feedback stays compact and bounded during fast play.
    if (source === 'tap') {
      const tapTexts = this.floatingTexts.filter(ft => ft.source === 'tap');
      if (tapTexts.length >= 6) {
        this.floatingTexts.splice(this.floatingTexts.indexOf(tapTexts[0]), 1);
      }
    }
    this.floatingTexts.push({
      x, y, text, color,
      alpha: 1,
      offsetY: 0,
      life: 1.0,
      source
    });
  }

  triggerFlash() {
    this.flashAlpha = 0.5;
  }

  triggerShake() {
    this.shakeTime = 0;
    this.shakeOffset = { x: 0, y: 0 };
  }

  triggerEggEffect(amount) {
    this.eggTriggered = true;
    this.eggReward = '+' + String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    this.eggTriggerTime = 0;
  }

  showAchievementNotification(achievements) {
    if (!achievements) return;
    for (const achievement of achievements) {
      this.achievementNotifications.push({ achievement, age: 0, animation: 0 });
    }
  }

  hasForegroundPanel() {
    return this.levelPanelOpen || this.showShop || this.showSkills || this.showAchievements || this.showScoreHistory || this.showInstructions || this.showModal;
  }

  updateAchievementNotifications(deltaTime) {
    const notification = this.achievementNotifications[0];
    // Keep celebrations queued while players are finding numbers or reading panels.
    if (!notification || this.gameState === 'playing' || this.hasForegroundPanel()) return;
    notification.age += deltaTime;
    const duration = this.achievementNotificationDuration / 1000;
    notification.animation = Math.max(0, Math.min(1, notification.age / 0.18, (duration - notification.age) / 0.18));
    if (notification.age >= duration) this.achievementNotifications.shift();
  }

  renderAchievementNotifications(ctx) {
    const notice = this.achievementNotifications[0];
    if (!notice || this.gameState !== 'menu' || this.hasForegroundPanel()) return;
    const { switcherY, switcherHeight, startY, width, margin } = this.getMenuLayout();
    const gap = startY - switcherY - switcherHeight;
    const y = startY - gap / 2;
    const w = Math.min(width, 286);
    const x = margin + (width - w) / 2;
    const alpha = this.reducedMotion ? 1 : notice.animation;
    ctx.save();
    ctx.globalAlpha = alpha;
    pill(ctx, x, y - gap * 0.38, w, gap * 0.76, 14, '#D4F7E9', '#84DAB7');
    icon(ctx, 'trophy', x + 24, y, Math.min(28, gap * 0.66));
    label(ctx, '解锁成就  ·  ' + notice.achievement.name, x + w / 2 + 11, y + 1, 15, '#096851', w - 58);
    ctx.restore();
  }

  showRewardNotification(reward, center) {
    if (!reward) return;
    const { type, amount } = reward;
    const value = '+' + amount + (type === 'time' ? '秒' : '');
    // The newest drop owns the header. Earlier pops finish at their own tiles.
    this.rewardNotifications.unshift({ type, value, center, age: 0, ...REWARD_STYLES[type] });
    if (this.rewardNotifications.length > 3) this.rewardNotifications.pop();
  }

  updateRewardNotifications(deltaTime) {
    if (this.isPaused) return;
    for (let i = this.rewardNotifications.length - 1; i >= 0; i--) {
      const drop = this.rewardNotifications[i];
      drop.age += deltaTime;
      if (drop.age >= (i === 0 ? 2 : REWARD_POP_DURATION)) this.rewardNotifications.splice(i, 1);
    }
  }

  renderRewardPops(ctx, totalNumbers, footerHeight) {
    if (this.isPaused || this.gameState !== 'playing' || this.showModal) return;
    const compact = totalNumbers > 10;
    for (let i = this.rewardNotifications.length - 1; i >= 0; i--) {
      const { center, age, color, value, name, icon: symbol } = this.rewardNotifications[i];
      if (!center || age >= REWARD_POP_DURATION) continue;
      const t = age / REWARD_POP_DURATION;
      const x = compact ? center.x : Math.max(55, Math.min(this.width - 55, center.x));
      // Start below the ordinary +seconds text, then lift into the cleared tile.
      const y = compact ? center.y : Math.min(this.height - footerHeight - 14,
        center.y + 26 - (this.reducedMotion ? 0 : 34 * t));
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = Math.min(1, (1 - t) * 4);
      if (!this.reducedMotion) {
        const pop = Math.sin(Math.PI * Math.min(1, age / 0.26));
        ctx.scale(1 + pop * 0.08, 1 + pop * 0.08);
        for (let j = 0; j < 6; j++) {
          const angle = (j + 0.5) * Math.PI / 3;
          sparkle(ctx, Math.cos(angle) * ((compact ? 18 : 49) + 26 * t), Math.sin(angle) * (26 + 22 * t),
            (j % 2 ? 6 : 9) * (1 - t), j % 2 ? '#FFBD16' : blue);
        }
      }
      if (compact) {
        oval(ctx, 0, 0, 11, 11, ink, color, 2);
        sparkle(ctx, 0, 0, 9, color);
      } else {
        pill(ctx, -49, -15, 98, 30, 15, ink, color, 2);
        icon(ctx, symbol, -32, 0, 20, color);
        label(ctx, symbol === 'timed' ? '额外 ' + value : name + ' ' + value, 11, 0, 16, color, 64, 700);
      }
      ctx.restore();
    }
  }

  renderRewardHighlight(ctx, type, button) {
    const drop = this.rewardNotifications.find(d => d.type === type);
    if (!drop || drop.age >= REWARD_POP_DURATION) return;
    const t = drop.age / REWARD_POP_DURATION;
    const { x, y, width, height } = button;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - t) * 3);
    const pad = this.reducedMotion ? 0 : 3 * Math.sin(Math.PI * t);
    pill(ctx, x - pad, y - pad, width + pad * 2, height + pad * 2, height, drop.color);
    ctx.restore();
  }

  updateEffects(deltaTime) {
    this.tapFeedback.update(deltaTime);
    this.shimmerTime += deltaTime;
    this.updateComboEffects(deltaTime);
    this.updateCoinFlyAnimations(deltaTime);
    this.updateMilestoneFlash(deltaTime);
    this.updateScrollInertia(deltaTime);
    this.updateHintButtonAnimation(deltaTime);
    this.updateSkillsScrollInertia(deltaTime);
    this.updateScoreHistoryScrollInertia(deltaTime);
    this.updateEggEffect(deltaTime);
    this.updateRewardNotifications(deltaTime);
    this.updateDynamicBackground(deltaTime);

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= deltaTime * 1.5;
      ft.offsetY -= deltaTime * 100;
      ft.alpha = Math.max(0, ft.life);

      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }

    if (this.flashAlpha > 0) {
      this.flashAlpha -= deltaTime * 3;
      if (this.flashAlpha < 0) {
        this.flashAlpha = 0;
      }
    }

    this.shakeTime = 0;
    this.shakeOffset.x = 0;
    this.shakeOffset.y = 0;
  }

  updateEggEffect(deltaTime) {
    if (!this.eggTriggered) return;

    this.eggTriggerTime += deltaTime;
    // 不再自动关闭，等用户点击关闭
  }

  updateDynamicBackground(deltaTime) {
    if (this.reducedMotion) { this.bgParticles = []; return; }
    const comboCount = this.comboData.count || 0;
    const targetIntensity = comboCount >= 15 ? 2 : (comboCount >= 8 ? 1 : 0);

    // Smooth transition
    if (this.bgComboIntensity < targetIntensity) {
      this.bgComboIntensity = Math.min(targetIntensity, this.bgComboIntensity + deltaTime * 3);
    } else if (this.bgComboIntensity > targetIntensity) {
      this.bgComboIntensity = Math.max(targetIntensity, this.bgComboIntensity - deltaTime * 2);
    }

    // Phase offset for flowing gradient
    if (this.bgComboIntensity > 0.5) {
      this.bgPhase += deltaTime * this.bgComboIntensity * 0.8;
    }

    // Background particles for extreme combo
    if (this.bgComboIntensity >= 1.5) {
      // Spawn particles
      const spawnRate = this.bgComboIntensity >= 2 ? 3 : 1;
      for (let i = 0; i < spawnRate; i++) {
        if (this.bgParticles.length < 40 && Math.random() < deltaTime * 10) {
          const comboLevel = this.comboData.level;
          const colors = comboLevel
            ? [comboLevel.color, '#FBBF24', '#3B82F6']
            : ['#FBBF24', '#3B82F6', '#10B981'];
          this.bgParticles.push({
            x: Math.random() * this.width,
            y: this.height + 10,
            vx: (Math.random() - 0.5) * 30,
            vy: -(80 + Math.random() * 120),
            size: Math.random() * 4 + 2,
            color: colors[Math.floor(Math.random() * colors.length)],
            alpha: 0.4 + Math.random() * 0.3,
            life: 1
          });
        }
      }
    }

    // Update particles
    for (let i = this.bgParticles.length - 1; i >= 0; i--) {
      const p = this.bgParticles[i];
      p.x += p.vx * deltaTime;
      p.y += p.vy * deltaTime;
      p.life -= deltaTime * 0.5;
      p.alpha = Math.max(0, p.life * 0.5);

      if (p.life <= 0 || p.y < -20) {
        this.bgParticles.splice(i, 1);
      }
    }
  }

  getBackgroundState() {
    return {
      comboIntensity: this.bgComboIntensity,
      phase: this.bgPhase,
      particles: this.bgParticles,
      comboLevel: this.comboData.level
    };
  }

  renderEffects(ctx) {
    if (this.flashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 0, 0, ${this.flashAlpha})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    for (const ft of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = ft.alpha;
      ctx.fillStyle = ft.color;
      ctx.font = (this.coop && ft.source === 'tap' ? 'bold 16px' : 'bold 32px') + ' "Arial Black", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ft.text, ft.x, ft.y + ft.offsetY);
      ctx.restore();
    }
  }

  renderEggEffect(ctx) {
    const age = this.reducedMotion ? 0 : this.eggTriggerTime;
    const cx = this.width / 2;
    const width = Math.min(this.width - 32, 360);
    const x = cx - width / 2;
    const height = 274;
    const y = (this.height + this.safeArea.top - this.safeArea.bottom - height) / 2;
    ctx.save();
    ctx.globalAlpha = this.reducedMotion ? 1 : Math.min(1, age * 5);
    ctx.fillStyle = 'rgba(14, 18, 48, 0.57)';
    ctx.fillRect(0, 0, this.width, this.height);
    if (!this.reducedMotion) confetti(ctx, this.width, this.height, age);
    const scale = Math.min(0.52, Math.max(0, (y - this.safeArea.top) / 205));
    if (scale > 0) bunny(ctx, cx, y + 8, scale, { mood: 'won', time: age });
    pill(ctx, x, y, width, height, 28, white);
    label(ctx, '你发现了隐藏彩蛋！', cx, y + 40, 22, ink, width - 32, 700);
    label(ctx, '感谢你花时间游玩这个小游戏', cx, y + 79, 15, ink, width - 36, 400);
    label(ctx, '—— xiangjianan', cx, y + 106, 14, muted, width - 40, 400);
    icon(ctx, 'coin', cx - 57, y + 158, 30);
    label(ctx, this.eggReward, cx + 17, y + 159, 27, this.activeMode.color, width - 88, 700);
    const button = { id: 'egg_close', x: x + 20, y: y + height - 68, width: width - 40, height: 48 };
    this.eggCloseButton = button;
    const by = buttonFace(ctx, button.x, button.y, button.width, button.height, this.activeMode.color,
      this.isPressed(button), 24);
    label(ctx, '我知道了', cx, by, 17, white);
    ctx.restore();
  }

  initMenu() {
    this.cancelHomePress();
    this.showMap = false;
    this.mapDetail = null;
    this.rewardNotifications = [];
    this.gameState = 'menu';
    this.showInstructions = false;
    this.memory = null;
    this.memoryResult = null;
    this.roundStats = null;
    this.comboData.count = 0;
    this.floatingTexts = this.floatingTexts.filter(text => text.source !== 'tap');
    this.isPaused = false;
    this.comboParticles = [];
    this.bgComboIntensity = 0;
    this.bgParticles = [];
    this.showModal = false;
    this.modalAnimation = 0;
    this.modalTargetAnimation = 0;
    this.menuAnimation = 0;
    this.showAchievements = false;
    this.showShop = false;
    this.showSkills = false;
    this.showScoreHistory = false;

    // Install hit targets before the first animation frame, including after restarting.
    const layout = this.getMenuLayout();
    const { margin, switcherY, width, switcherHeight, heroX, edge, scale } = layout;
    Object.assign(this.modeSwitcher, { x: margin, y: switcherY, width, height: switcherHeight });
    this.mascotBox = { x: heroX - 85 * scale, y: edge - 205 * scale, width: 170 * scale, height: 205 * scale };
    this.modePosition = MODES.indexOf(this.activeMode);
    this.buttons = this._buildMenuButtons(layout);
  }

  get soundButton() {
    const { soundX, toolbarY } = this.getMenuLayout();
    return { x: soundX - 22, y: toolbarY - 22, width: 44, height: 44 };
  }

  get settingsButton() {
    const { settingsX, toolbarY } = this.getMenuLayout();
    return { x: settingsX - 22, y: toolbarY - 22, width: 44, height: 44 };
  }

  getMenuLayout() {
    const { top, bottom, menuButton } = this.safeArea;
    const wide = this.width >= 880 && this.width / this.height > 1.14;
    const split = wide ? Math.round(this.width / 2) : 0;
    const width = Math.min(this.width - split - (this.width < 360 ? 32 : 48), 420);
    const margin = (this.width + split - width) / 2;
    const headerBottom = menuButton ? top + 6 : top + 66;
    const available = this.height - headerBottom - bottom;
    const compact = available < 580;
    const switcherHeight = compact ? 48 : 54;
    const startButtonHeight = compact ? 54 : 64;
    const navHeight = compact ? 54 : 64;
    const tipHeight = compact ? 43 : 58;
    const block = switcherHeight + tipHeight + startButtonHeight + navHeight;
    const gap = Math.min(68, Math.max(48, (available - block) * 0.145));
    const padding = compact ? 21 : 37;
    const inset = compact ? 23 : 37;
    const edge = wide ? this.height : this.height - bottom - padding - block - gap - inset;
    const switcherY = wide ? (this.height - block - gap) / 2 : edge + inset;
    const startY = switcherY + switcherHeight + tipHeight;
    const navY = startY + startButtonHeight + gap;
    const heroWidth = split || this.width;
    const scale = Math.max(0.28, Math.min(heroWidth / 375, (edge - headerBottom - 10) / 340, 1.85));
    const extra = Math.max(0, (edge - headerBottom - 10) / scale - 340) * 0.56;
    const heroX = heroWidth / 2;
    const toolbarY = menuButton ? menuButton.top + menuButton.height / 2 : top + 38;
    const coinX = 20;
    const toolbarRight = menuButton?.left ?? this.width - 104;
    const coinWidth = Math.min(100, 30 + String(this.coins).length * 10, toolbarRight - coinX - 98);
    const soundX = coinX + coinWidth + 4 + 22;
    const settingsX = soundX + 46;
    return { wide, split, width, margin, edge, heroX, scale, extra, toolbarY, coinX, coinWidth, soundX, settingsX,
      switcherY, switcherHeight, startY, startButtonHeight, navY, navHeight };
  }

  _buildMenuButtons(layout = this.getMenuLayout()) {
    const { margin, width, startButtonHeight, startY, navY, navHeight } = layout;
    const links = [
      ['instructions', '玩法', 'book', () => this.onShowInstructions()],
      ['skills', '技能', 'lightning', () => this.onOpenSkills()],
      ['scoreHistory', '战绩', 'chart', () => this.onOpenScoreHistory()],
      ['achievements', '成就', 'trophy', () => this.onOpenAchievements()]
    ];
    const step = (width + 8) / links.length;
    const next = this.mapProgress ? this.mapProgress.next : 1;
    const buttons = [{
      id: 'start', text: this.gameMode === 'memory' ? '开始接力' : !next ? '选择关卡' : next === 1 ? '开始闯关' : '继续闯关',
      x: margin, y: startY, width, height: startButtonHeight, action: () => this.selectNextLevel()
    }, ...links.map(([id, text, symbol, action], i) => ({
      id, text, icon: symbol, action,
      x: margin + i * step, y: navY, width: step - 8, height: navHeight
    }))];
    if (this.mapProgress && this.gameMode !== 'memory') {
      buttons.push({
        id: 'map', text: '闯关地图  ' + this.mapProgress.cleared + ' / ' + LEVELS.length,
        x: margin + (width - 200) / 2, y: (startY + startButtonHeight + navY - 44) / 2,
        width: 200, height: 44, action: () => this.openMap()
      });
    }
    return buttons;
  }

  openMap() {
    this.showMap = true;
    this.mapDetail = null;
    this.mapAge = 0;
  }

  selectNextLevel() {
    if (this.gameMode === 'memory' || !this.mapProgress) return this.onStartGame();
    const next = this.mapProgress.next;
    if (next) this.mapDetail = LEVELS[next - 1];
    else if (this.showMap) this.showMap = false;
    else this.openMap();
  }

  handleMapClick(x, y) {
    const button = this.panelButtonAt(x, y);
    if (!button) return true;
    this.playClickFeedback(button.level ? 'tab' : button.id === 'detailPlay' || button.id === 'mapPlay' ? 'start' : 'menu');
    if (button.level) this.mapDetail = button.level;
    else if (button.id === 'invite') this.onInvite(this.mapDetail.id);
    else if (button.id === 'detailClose') this.mapDetail = null;
    else if (button.id === 'mapBack') this.showMap = false;
    else if (button.id === 'mapPlay') this.selectNextLevel();
    else if (button.id === 'detailPlay') this.onStartGame(this.mapDetail.id);
    return true;
  }

  initGame(memory = null) {
    this.showMap = false;
    this.mapDetail = null;
    this.hintsUsed = 0;
    this.cancelHomePress();
    this.gameState = 'playing';
    this.memory = memory;
    this.memoryResult = null;
    this.roundStats = null;
    this.headerButtons = null;
    this.rewardNotifications = [];
    this.milestoneFlash = null;
    this.lastNumber = 1;
    this.targetPulse = 0;
    this.displayProgress = 0;
    this.lastHearts = MAX_HEARTS;
    this.heartPulse = 0;
    this.floatingTexts = [];
    this.coinFlyAnimations = [];
    this.isPaused = false;
    this.bgComboIntensity = 0;
    this.bgParticles = [];
    this.buttons = [];
    this.modeSwitcher.x = 0;
    this.modeSwitcher.y = 0;
    this.modeSwitcher.width = 0;
    this.modeSwitcher.height = 0;
    this.hintButtonAnimation = 0;
    this.comboData = { count: 0, level: null, scale: 1, remaining: 0 };
    this.comboParticles = [];
  }

  panelButtonAt(x, y) {
    if (this.levelPanelOpen) return mapLayout(this).buttons.find(b => this.isPointInButton(x, y, b));
    const panel = this.getPanelLayout(this.showInstructions);
    if (this.isPointInButton(x, y, panel.button)) return panel.button;
    if (this.showSkills || this.showShop) {
      const { rows, top, bottom } = this.getSkillsLayout();
      if (y >= top && y <= bottom) return rows.find(r => r.enabled && this.isPointInButton(x, y, r.button))?.button;
    }
    if (this.showScoreHistory) {
      return this.getScoreTabs(panel.x, panel.y, panel.width, panel.mobile).find(tab => this.isPointInButton(x, y, tab));
    }
    return null;
  }

  // Home, HUD and dialogs commit on release. Number cells still respond on touchstart.
  beginHomePress(x, y) {
    if (this.clickedButton) return false;
    if (this.eggTriggered) {
      const button = this.eggCloseButton;
      this.homePress = { source: 'egg', button: button && this.isPointInButton(x, y, button) ? button : null };
      return true;
    }
    if (this.showModal) {
      const button = this.modalButtons.find(b => this.isPointInButton(x, y, b));
      this.homePress = { source: 'modal', button };
      return true;
    }
    if (this.hasForegroundPanel()) {
      this.homePress = { source: 'panel', button: this.panelButtonAt(x, y) };
      return true;
    }
    if (this.gameState === 'playing') {
      const button = this.headerButtons?.find(b => this.isPointInButton(x, y, b));
      if (!button) return false;
      this.homePress = { source: 'hud', button };
      return true;
    }
    if (this.gameState !== 'menu') return false;
    const button = this.buttons.find(b => this.isPointInButton(x, y, b));
    const segment = this.isPointInModeSwitcher(x, y);
    const mascot = this.mascotBox && this.isPointInButton(x, y, this.mascotBox);
    const sound = this.isPointInButton(x, y, this.soundButton);
    const settings = this.isPointInButton(x, y, this.settingsButton);
    this.homePress = { source: 'menu', button, segment, mascot, sound, settings };
    this.modeSwitcher.clickedSegment = segment;
    return true;
  }

  isPressed(button) {
    return this.clickedButton === button.id ||
      (this.homePress?.button?.id === button.id && this.isPointInButton(this.mouseX, this.mouseY, button));
  }

  releaseHomePress(x, y) {
    if (!this.homePress) return false;
    const { source, button, segment, mascot, sound, settings } = this.homePress;
    this.cancelHomePress();
    if (source === 'egg') {
      if (button && this.eggTriggered && this.isPointInButton(x, y, button)) this.handleClick(x, y);
      return true;
    }
    if (source === 'modal') {
      if (button && this.showModal && this.modalButtons.includes(button) && this.isPointInButton(x, y, button)) this.handleClick(x, y);
      return true;
    }
    if (source === 'panel') {
      if (!this.showModal && button && this.panelButtonAt(x, y)?.id === button.id) this.handleClick(x, y);
      return true;
    }
    if (this.hasForegroundPanel() || this.eggTriggered) return true;
    if (source === 'hud') {
      const current = this.headerButtons?.find(b => b.id === button.id);
      if (current && this.gameState === 'playing' && this.isPointInButton(x, y, current)) this.handleClick(x, y);
      return true;
    }
    if (this.gameState !== 'menu') return true;
    if (settings && this.isPointInButton(x, y, this.settingsButton)) {
      this.playClickFeedback('tab');
      this.showSettings();
      return true;
    }
    if (sound && this.isPointInButton(x, y, this.soundButton)) {
      this.soundEnabled = !this.soundEnabled;
      this.onSoundChange?.(this.soundEnabled);
      if (this.soundEnabled) this.playClickFeedback('soundOn');
      return true;
    }
    if (mascot && this.isPointInButton(x, y, this.mascotBox)) {
      this.mascotWink = 1;
      this.playClickFeedback('mascot');
    }
    if ((button && this.buttons.includes(button) && this.isPointInButton(x, y, button)) ||
        (segment && this.isPointInModeSwitcher(x, y) === segment)) this.handleClick(x, y);
    return true;
  }

  cancelHomePress() {
    this.homePress = null;
    this.modeSwitcher.clickedSegment = null;
  }

  playClickFeedback(sound = this.clickedButton || 'tap') {
    if (this.feedbackPoint && !this.feedbackTriggered) {
      this.tapFeedback.emitContact(this.feedbackPoint, 'ui', this.clickedButton);
      this.feedbackTriggered = true;
    }
    if (sound) this.onPlayClickSound?.(sound);
  }

  handleClick(x, y) {
    // Consume pending UI actions so a second tap cannot fall through to the board.
    if (this.clickedButton) return true;
    this.feedbackPoint = { x, y };
    this.feedbackTriggered = false;
    try {
      const handled = this.handleClickAction(x, y);
      if (handled && this.clickedButton && !this.feedbackTriggered) this.playClickFeedback();
      return handled;
    } finally {
      this.feedbackPoint = null;
    }
  }

  handleClickAction(x, y) {
    if (this.clickedButton) return false;

    // 彩蛋弹框关闭按钮
    if (this.eggTriggered && this.eggCloseButton) {
      const btn = this.eggCloseButton;
      if (x >= btn.x && x <= btn.x + btn.width &&
          y >= btn.y && y <= btn.y + btn.height) {
        this.playClickFeedback('panel_close');
        this.eggTriggered = false;
        this.eggTriggerTime = 0;
        this.eggCloseButton = null;
        return true;
      }
      // 点击卡片其他区域不做任何事
      return true;
    }


    if (this.showModal) {
      return this.handleModalClick(x, y);
    }

    if (this.levelPanelOpen) return this.handleMapClick(x, y);
    if (this.showShop || this.showSkills) {
      return this.handleSkillsClick(x, y);
    }

    if (this.showAchievements || this.showScoreHistory || this.showInstructions) {
      const layout = this.getPanelLayout(this.showInstructions);
      if (this.showScoreHistory) {
        const tab = this.getScoreTabs(layout.x, layout.y, layout.width, layout.mobile)
          .find(item => this.isPointInButton(x, y, item));
        if (tab) {
          if (tab.id === 'friends') {
            this.onFriends?.(this.scoreMode, this.scoreLevel);
            return true;
          }
          if (tab.step) {
            const index = this.scoreLevel - 1 + tab.step;
            this.scoreLevel = 1 + (index + LEVELS.length) % LEVELS.length;
          } else if (tab.id === 'coop') {
            this.showCoopScores = !this.showCoopScores;
          } else if (tab.id !== 'legacy' && tab.id !== this.scoreMode) {
            this.scoreMode = tab.id;
            this.scoreLevel = this.lastScoreLevel();
          }
          if (!tab.step && tab.id !== 'coop') this.showCoopScores = false;
          this.showOldScores = tab.id === 'legacy';
          this.scoreHistoryScrollOffset = 0;
          this.scoreHistoryScrollVelocity = 0;
          this.playClickFeedback('tab');
        }
      }
      if (this.isPointInButton(x, y, layout.button)) {
        this.clickedButton = layout.button.id;
        this.playClickFeedback();
        setTimeout(() => {
          this.clickedButton = null;
          this.hoveredButton = null;
          if (this.showAchievements) this.onCloseAchievements();
          else if (this.showScoreHistory) this.showScoreHistory = false;
          else this.showInstructions = false;
        }, 150);
      }
      return true;
    }

    if (this.handleModeSwitcherClick(x, y)) {
      return true;
    }
    
    const allButtons = [...this.buttons];
    if (this.headerButtons && this.gameState !== 'menu') {
      allButtons.push(...this.headerButtons);
    }
    
    for (const button of allButtons) {
      if (this.isPointInButton(x, y, button)) {
        if (button.id === 'hint' && (!this.hintCount || this.hintsUsed >= LEVELS[this.currentLevel - 1].hints)) {
          this.showFloatingText(this.width / 2, button.y - 24, this.hintCount ? '本局提示已用完' : '暂无提示', muted, 'tap');
          return true;
        }
        if (button.id === 'pause') {
          this.playClickFeedback('pause');
          if (this.onTogglePause) this.onTogglePause();
          return true;
        }
        this.clickedButton = button.id;
        this.clickAnimation = 1;
        this.playClickFeedback();
        setTimeout(() => {
          this.clickedButton = null;
          this.clickAnimation = 0;
          if (this.hasForegroundPanel()) return;
          if (button.id === 'hint') this.onUseHint?.();
          else button.action?.();
        }, 150);
        return true;
      }
    }
    return false;
  }

  onStartGame(level = this.mapProgress ? this.mapProgress.next : 1) {
    if (this.gameMode === 'memory') return this.onGameStart?.(ROUND_SIZES[0], 1, 'memory');
    if (!level) return this.openMap();
    if (this.mapProgress && !this.mapProgress.canPlay(level)) return;
    this.onGameStart?.(LEVELS[level - 1].count, level, this.gameMode);
  }

  onShowInstructions() {
    this.showInstructions = true;
  }

  onOpenAchievements() {
    this.showAchievements = true;
    this.achievementScrollOffset = 0;
    if (this.onAchievementsOpen) {
      this.onAchievementsOpen();
    }
  }
  
  onCloseAchievements() {
    this.showAchievements = false;
    if (this.onAchievementsClose) {
      this.onAchievementsClose();
    }
  }

  onSelectMode(mode) {
    this.setGameMode(mode);
    this.refreshMenuButtons();
    if (this.onModeChange) {
      this.onModeChange(mode);
    }
  }

  refreshMenuButtons() {
    this.buttons = this._buildMenuButtons();
  }

  onToggleMode() {
    const current = MODES.findIndex(mode => mode.id === this.gameMode);
    this.onSelectMode(MODES[(current + 1) % MODES.length].id);
  }

  setGameMode(mode) {
    if (mode !== this.gameMode) {
      this.mapFrom = null;
      this.mapDetail = null;
    }
    this.gameMode = mode;
  }

  getGameMode() {
    return this.gameMode;
  }

  setHintCount(count) {
    this.hintCount = count;
  }

  setCoins(coins) {
    this.coins = coins;
  }

  setSkillsData(skillsData) {
    this.skillsData = skillsData;
  }

  updateHintButtonAnimation(deltaTime) {
    if (this.hintButtonAnimation > 0) {
      this.hintButtonAnimation = Math.max(0, this.hintButtonAnimation - deltaTime * 5);
    }
  }

  triggerHintButtonAnimation() {
    this.hintButtonAnimation = 1;
  }


  showModalDialog(type, title, message, buttons) {
    this.cancelHomePress();
    this.modalType = type;
    this.modalTitle = title;
    this.modalMessage = message;
    this.modalButtons = buttons;
    this.showModal = true;
    this.modalAnimation = 0;
    this.modalTargetAnimation = 1;
    this.modalAge = 0;
  }

  hideModal() {
    this.modalTargetAnimation = 0;
  }

  hideModalImmediate() {
    this.showModal = false;
    this.modalAnimation = 0;
    this.modalTargetAnimation = 0;
  }

  updateModalAnimation(deltaTime) {
    if (!this.showModal) return;
    this.modalAge += deltaTime;
    if (this.modalType === 'gameComplete' && LEVELS[this.currentLevel - 1].fade &&
        !this.reducedMotion && this.modalAge < 0.72) return;
    const direction = this.modalTargetAnimation ? 1 : -1;
    this.modalAnimation = this.reducedMotion ? this.modalTargetAnimation :
      Math.min(1, Math.max(0, this.modalAnimation + direction * deltaTime * 5));
    if (!this.modalAnimation && !this.modalTargetAnimation) this.showModal = false;
  }

  showMissedNumber(center) {
    const buttons = this.modalButtons;
    this.missedCenter = center;
    this.showModalDialog('missedNumber', '', '', [{
      id: 'backToResult',
      text: '返回结算',
      action: () => this.showModalDialog('gameFailed', '再接再厉！', '', buttons)
    }]);
  }

  renderMissedNumber(ctx) {
    const { x, y } = this.missedCenter;
    const radius = Math.min(26, x - 3, this.width - x - 3);
    ctx.fillStyle = 'rgba(14, 18, 48, 0.62)';
    ctx.fillRect(0, 0, this.width, this.height);
    oval(ctx, x, y, radius, radius, '#FFD550', white, 3);
    label(ctx, String(this.roundStats.missedNumber), x, y, radius, ink, radius * 1.7, 800);
    const width = Math.min(this.width - 48, 360);
    this.renderModalButtons(ctx, (this.width - width) / 2, this.height - this.safeArea.bottom - 60, width);
  }

  renderModal(ctx) {
    if (!this.modalAnimation) return;
    const relay = this.modalType === 'memoryResult';
    const result = relay || this.modalType === 'gameComplete' || this.modalType === 'gameFailed';
    ctx.save();
    ctx.globalAlpha = this.modalAnimation;
    if (this.modalType === 'missedNumber') {
      this.renderMissedNumber(ctx);
    } else if (result) {
      this.renderResult(ctx, relay ? this.memory.phase === 'won' : this.modalType === 'gameComplete', relay);
    } else {
      const reset = this.modalType === 'resetConfirm';
      const available = this.height - this.safeArea.top - this.safeArea.bottom;
      const w = Math.min(this.width - 32, 372);
      const coopResult = this.modalType === 'coopResult';
      const rank = this.modalType === 'coopRank';
      const h = Math.min(available - 24, rank ? 448 : reset ? 460 : coopResult ? 374 : 294);
      const cx = this.width / 2;
      const x = cx - w / 2;
      const y = this.safeArea.top + (available - h) / 2;
      ctx.fillStyle = 'rgba(14, 18, 48, 0.57)';
      ctx.fillRect(0, 0, this.width, this.height);
      pill(ctx, x, y, w, h, 28, white);
      if (rank) {
        label(ctx, this.modalTitle, cx, y + 34, 21, ink, w - 36);
        label(ctx, this.modalMessage, cx, y + 66, 14, muted, w - 36);
        ctx.drawImage(this.rankCanvas, x + 18, y + 82, w - 36, h - 227);
      } else if (reset) {
        label(ctx, '重置游戏数据', cx, y + 36, 22, '#BA1E42');
        const lines = this.modalMessage.split('\n');
        const step = (h - 208) / lines.length;
        lines.forEach((text, i) => label(ctx, text, cx, y + 73 + i * step, 15, ink, w - 40, 500));
      } else {
        const color = this.activeMode.color;
        oval(ctx, cx, y + 44, 24, 24, color);
        const symbol = this.modalType === 'settings' ? 'settings' : this.modalType.startsWith('coop') ? 'friends' : 'pause';
        icon(ctx, symbol, cx, y + 44, 26, white);
        label(ctx, this.modalTitle, cx, y + 99, 25, ink, w - 38, 700);
        label(ctx, this.modalMessage, cx, y + 131, 15, muted, w - 36, 400);
        if (coopResult) {
          const s = this.coopSummary;
          label(ctx, s.found + ' / ' + s.total + '  ·  ' + s.elapsed.toFixed(2) + ' 秒  ·  最高 ' + s.maxCombo + ' 连击',
            cx, y + 165, 16, ink, w - 32);
          const relay = s.bestRelay >= 2 ? '默契接力 ×' + s.bestRelay : '第 ' + s.level + ' 关';
          label(ctx, relay + '  ·  ' + (s.coins ? '通关 +' + s.coins + ' 金币' : LEVELS[s.level - 1].name),
            cx, y + 201, 18, color, w - 32);
        }
      }
      this.renderModalButtons(ctx, x + 20, y + h - 133, w - 40);
    }
    ctx.restore();
  }

  renderResult(ctx, won, relay) {
    const { found, total, time, result, maxCombo, errors } = relay
      ? { found: this.memory.found, total: RELAY_TOTAL, time: this.memory.elapsed, result: this.memoryResult }
      : this.roundStats;
    const { currentBest, previousBest, isNewHighScore } = result;
    const record = isNewHighScore && previousBest;
    const reward = this.roundStats?.reward;
    let headline = won ? (this.mapProgress?.next === null && reward?.first ? '全部通关！' : '第 ' + this.currentLevel + ' 关通过！')
      : '时间到！没找到 ' + this.roundStats?.missedNumber;
    if (relay) {
      headline = won ? (this.memory.perfectRounds === ROUND_SIZES.length ? '全对通关！' : '接力成功！')
        : '闯到第 ' + this.memory.round + ' 轮';
    }
    const detail = relay ? '记忆接力  ·  全对 ' + this.memory.perfectRounds + ' 轮'
      : (errors ? '点错 ' + errors + ' 次' : '零失误') + '  ·  最高 ' + maxCombo + ' 连击';
    let note = '个人最佳  ' + currentBest.score + ' 个  ·  ' + currentBest.timeSpent.toFixed(2) + ' 秒';
    if (!previousBest) {
      note = won ? '首局就通关！' : '下一局，试试找到第 ' + (found + 1) + ' 个';
    } else if (record) {
      const improvement = previousBest.score === found
        ? '快了 ' + (previousBest.timeSpent - currentBest.timeSpent).toFixed(2) + ' 秒'
        : '找到 ' + found + ' 个，比原纪录多 ' + (found - previousBest.score) + ' 个';
      note = '新纪录！' + improvement;
    }

    const cx = this.width / 2;
    const top = this.safeArea.top;
    const available = this.height - top - this.safeArea.bottom;
    const width = Math.min(this.width - (this.width < 360 ? 32 : 48), 420);
    const sheet = Math.min(available - 125, Math.max(306, Math.min(456, available * 0.51)));
    const edge = top + available - sheet;
    const heroHeight = edge - top;
    const scale = Math.min(this.width / 375, heroHeight / 354, 1.55);
    const headingY = top + (heroHeight - 200 * scale) * 0.52;
    ctx.fillStyle = this.activeMode.color;
    ctx.fillRect(0, 0, this.width, edge + 38);
    if (won && !this.reducedMotion) confetti(ctx, this.width, edge, this.modalAge);
    const age = this.reducedMotion ? 0 : this.modalAge;
    poster(ctx, cx, edge, scale, age, 0, 0, won ? 'won' : 'sad');
    label(ctx, headline, cx, headingY, Math.max(25, Math.min(45, heroHeight * 0.15)), white, width, 800);
    pill(ctx, 0, edge, this.width, this.height - edge + 40, 34, white);

    const actionsY = top + available - 112 - Math.max(18, sheet * 0.097);
    const statsHeight = actionsY - edge;
    const metricY = edge + statsHeight * (reward ? 0.26 : 0.33);
    const half = width / 2;
    pill(ctx, cx - 0.5, metricY - 31, 1, 56, 0, line);
    const cells = [['找到数字', found + ' / ' + total], ['用时 (秒)', time.toFixed(2)]];
    cells.forEach(([key, value], i) => {
      const x = cx + (i - 0.5) * half;
      label(ctx, key, x, metricY - 24, 14, muted, half - 12, 500);
      label(ctx, value, x, metricY + 12, width < 318 ? 30 : 36, ink, half - 12, 700);
    });
    if (reward) {
      const offset = edge + statsHeight * 0.55;
      const bonuses = (reward.starBonus ? '  星级 +' + reward.starBonus : '') +
        (reward.comboCoins ? '  连击 +' + reward.comboCoins : '') +
        (reward.perfectBonus ? '  满星 +' + reward.perfectBonus : '');
      stars(ctx, cx - 72, offset, reward.stars, 13);
      icon(ctx, 'coin', cx - 9, offset, 21);
      label(ctx, (reward.first ? '首通 ' : '重玩 ') + '+' + reward.coins, cx + 57, offset, 17, ink, 107);
      const subline = bonuses ? '基础 +' + reward.base + bonuses : note;
      label(ctx, subline, cx, edge + statsHeight * 0.71, 14, muted, width, 500);
      label(ctx, record && bonuses ? note : detail + '  ·  提示 ' + this.roundStats.hintsUsed + ' 次',
        cx, edge + statsHeight * 0.87, 14, record && bonuses ? this.activeMode.color : ink, width);
    } else {
      label(ctx, detail, cx, edge + statsHeight * 0.65, 16, ink, width);
      label(ctx, note, cx, edge + statsHeight * 0.81, 15, record ? this.activeMode.color : muted, width, record ? 700 : 400);
    }
    this.renderModalButtons(ctx, cx - half, actionsY, width);
  }

  renderModalButtons(ctx, x, y, width) {
    const split = this.modalButtons.length === 3;
    this.modalButtons.forEach((button, index) => {
      const primary = index === 0;
      const danger = button.id === 'confirm' || button.id === 'reset';
      const w = !primary && split ? (width - 12) / 2 : width;
      const left = index === 2 ? x + w + 12 : x;
      const top = this.modalButtons.length === 1 && this.modalType.startsWith('coop') ? y + 32 : primary ? y : y + 64;
      const h = primary ? 54 : 48;
      Object.assign(button, { x: left, y: top, width: w, height: h });
      const fill = danger ? '#FDE9EF' : primary ? this.activeMode.color : cloud;
      const cy = buttonFace(ctx, left, top, w, h, fill, this.isPressed(button), h / 2);
      if (button.subtitle) {
        label(ctx, button.text, left + w / 2, cy - 9, 17, white, w - 18, 700);
        label(ctx, button.subtitle, left + w / 2, cy + 11, 13, white, w - 24, 400);
      } else {
        label(ctx, button.text, left + w / 2, cy, primary ? 18 : 16, danger ? '#B81A3C' : primary ? white : ink, w - 18);
      }
    });
  }

  handleModalClick(x, y) {
    if (this.clickedButton) return false;
    if (!this.modalButtons || this.modalButtons.length === 0) {
      return false;
    }

    for (const button of this.modalButtons) {
      if (x >= button.x && x <= button.x + button.width &&
          y >= button.y && y <= button.y + button.height) {
        if (button.immediate) {
          this.playClickFeedback('tab');
          button.action();
          return true;
        }
        this.clickedButton = button.id;
        this.clickAnimation = 1;
        this.playClickFeedback();
        setTimeout(() => {
          this.clickedButton = null;
          this.clickAnimation = 0;
          if (this.showModal && this.modalButtons.includes(button)) button.action?.();
        }, 150);
        return true;
      }
    }

    return false;
  }

  render(ctx, ...args) {
    this.renderContent(ctx, ...args);
    // UI feedback stays visible above shop, help and confirmation overlays.
    this.tapFeedback.render(ctx);
  }

  renderContent(ctx, gameState, currentNumber, totalNumbers, timeLeft = 15, deltaTime = 0.016, found = currentNumber - 1) {
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    this.gameState = gameState;
    this.found = found;

    this.updateEffects(deltaTime);
    if (gameState === 'playing' && !this.isPaused) {
      const changed = currentNumber !== this.lastNumber;
      this.targetPulse = changed && !this.reducedMotion ? 1 : Math.max(0, this.targetPulse - deltaTime * 5);
      this.lastNumber = currentNumber;
      const progress = Math.min(1, found / totalNumbers);
      this.displayProgress += (progress - this.displayProgress) * (this.reducedMotion ? 1 : 1 - Math.exp(-19 * deltaTime));
      if (this.memory) {
        this.heartPulse = this.lastHearts !== this.memory.hearts && !this.reducedMotion
          ? 1 : Math.max(0, this.heartPulse - deltaTime * 3);
        this.lastHearts = this.memory.hearts;
      }
    }
    this.updateMenuAnimation(deltaTime);
    this.updateAchievementNotifications(deltaTime);
    this.updateShopScrollInertia(deltaTime);

    if (gameState === 'menu' && this.showMap) {
      this.mapAge += deltaTime;
      if (this.mapAge > 0.55) this.mapFrom = null;
      renderMap(ctx, this);
    } else if (gameState === 'menu') {
      this.renderMenu(ctx);
      if (this.showShop || this.showSkills) this.renderSkills(ctx);
      else if (this.showAchievements) this.renderAchievements(ctx);
      else if (this.showScoreHistory) this.renderScoreHistory(ctx);
      else if (this.showInstructions) this.renderInstructions(ctx);
      else this.renderButtons(ctx);
      if (this.mapDetail) renderLevelDetail(ctx, this);
    } else {
      this.hoveredButton = null;
      this.renderGameUI(ctx, currentNumber, totalNumbers, timeLeft);
    }
    this.renderEffects(ctx);
    this.renderCoinFlyAnimations(ctx);
    this.renderAchievementNotifications(ctx);
    if (this.eggTriggered) this.renderEggEffect(ctx);
    if (this.showModal) this.renderModal(ctx);
  }

  updateMenuAnimation(deltaTime) {
    if (this.gameState !== 'menu') return;
    this.menuAnimation = this.reducedMotion ? 1 : Math.min(1, this.menuAnimation + deltaTime * 4);
    this.mascotWink = Math.max(0, this.mascotWink - deltaTime * 1.8);
    const index = MODES.findIndex(mode => mode.id === this.gameMode);
    if (this.reducedMotion || this.modePosition == null || Math.abs(index - this.modePosition) < 0.005) {
      this.modePosition = index;
    } else {
      this.modePosition += (index - this.modePosition) * (1 - Math.exp(-deltaTime * 22));
    }
  }

  renderMenu(ctx) {
    const { wide, split, edge, heroX, scale, extra, toolbarY, coinX, coinWidth, soundX, settingsX, switcherY, switcherHeight, margin, width, startY, startButtonHeight, navY } = this.getMenuLayout();
    const cx = margin + width / 2;
    const mode = this.activeMode;
    ctx.save();
    ctx.fillStyle = white;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.fillStyle = mode.color;
    ctx.fillRect(0, 0, split || this.width, wide ? this.height : edge + 40);
    ctx.globalAlpha = Math.min(1, this.menuAnimation * 2);
    const time = this.reducedMotion ? 0 : this.shimmerTime;
    poster(ctx, heroX, edge, scale, time, this.reducedMotion ? 0 : this.mascotWink, (this.modePosition - 1) * 3, 'search', extra);
    if (!wide) pill(ctx, 0, edge, this.width, this.height - edge + 44, 34, white);
    if (this.homePress?.sound) oval(ctx, soundX, toolbarY, 21, 21, 'rgba(255, 255, 255, 0.18)');
    icon(ctx, this.soundEnabled ? 'sound' : 'muted', soundX, toolbarY, 23, white);
    if (this.homePress?.settings) oval(ctx, settingsX, toolbarY, 21, 21, 'rgba(255, 255, 255, 0.18)');
    icon(ctx, 'settings', settingsX, toolbarY, 23, white);
    this.drawCoins(ctx, coinX, toolbarY, coinWidth, white);
    this.drawModeSwitcher(ctx);
    if (!this.achievementNotifications.length || this.hasForegroundPanel()) {
      const next = this.mapProgress?.next;
      const tip = !this.mapProgress || mode.id === 'memory' ? mode.tip : next
        ? '第 ' + next + ' 关  ·  ' + LEVELS[next - 1].rule
        : '全部通关  ·  已收集 ' + this.mapProgress.stars + ' / ' + LEVELS.length * 3 + ' 颗星';
      label(ctx, tip, cx, (switcherY + switcherHeight + startY) / 2, width < 320 ? 13 : 14,
        muted, width - 6, 400);
    }
    const divider = (startY + startButtonHeight + navY) / 2;
    if (this.mapProgress && mode.id !== 'memory') {
      const side = (width - 200) / 2;
      pill(ctx, margin, divider, side, 1, 0, line);
      pill(ctx, margin + width - side, divider, side, 1, 0, line);
    } else pill(ctx, margin, divider, width, 1, 0, line);
    ctx.restore();
  }

  renderGameUI(ctx, currentNumber, totalNumbers, timeLeft) {
    const isMobile = this.width < 768;
    const topSafeArea = Math.max(this.safeArea.top, isMobile ? 44 : 0);
    const bottomSafeArea = Math.max(this.safeArea.bottom, isMobile ? 34 : 0);
    const headerHeight = isMobile ? Math.max(100, topSafeArea + 56) : 130;
    const footerHeight = isMobile ? Math.max(80, bottomSafeArea + 46) : 60;
    
    this.renderHeader(ctx, headerHeight, isMobile, timeLeft);
    
    this.renderFooter(ctx, footerHeight, isMobile, currentNumber, totalNumbers);
    this.renderRewardPops(ctx, totalNumbers, footerHeight);
  }

  renderHeader(ctx, headerHeight, isMobile, timeLeft) {
    const margin = this.width < 360 ? 10 : isMobile ? 15 : 24;
    const size = isMobile ? 44 : 50;
    const y = (this.safeArea.top + headerHeight) / 2 + 1;
    const guest = this.coop && !this.coop.host;
    this.headerButtons = (this.coop ? ['menu'] : ['menu', 'refresh']).map((id, i) => ({
      id, x: margin + i * (size + 8), y: y - size / 2, width: size, height: size,
      action: i ? this.onRefreshGame : this.onBackToMenu
    }));
    for (const b of this.headerButtons) {
      buttonFace(ctx, b.x, b.y, size, size, white, this.isPressed(b), size / 2);
      icon(ctx, b.id, b.x + size / 2, y, isMobile ? 22 : 25);
    }
    const coinW = this.width < 360 ? 72 : isMobile ? 86 : 100;
    const coinX = this.width - margin - coinW;
    this.coinTarget = { x: coinX + 12, y };
    const left = margin + size * 2 + 14;
    const w = Math.min(isMobile ? 146 : 180, coinX - left - 4);
    const cx = Math.max(left + w / 2, this.width / 2);
    const pause = { id: 'pause', x: cx - w / 2, y: y - size / 2, width: w, height: size };
    if (!guest) this.headerButtons.push(pause);
    const timed = this.gameMode === 'timed';
    const color = timed && timeLeft <= 5 ? this.getScheme().danger : ink;
    this.renderRewardHighlight(ctx, 'time', pause);
    if (this.isPressed(pause)) pill(ctx, pause.x, pause.y, w, size, size / 2, '#E3E6F3');
    const text = this.memory ? '第 ' + this.memory.round + ' / ' + ROUND_SIZES.length + ' 轮'
      : timed ? Math.max(0, timeLeft).toFixed(1) + 's' : '第' + this.currentLevel + '关';
    const font = timed ? Math.min(w * 0.21, 30) : isMobile ? 17 : 20;
    const offset = this.memory ? -4 : 0;
    const labelWidth = Math.min(w - 32, timed ? text.length * font * 0.57 : font * (this.memory ? 4.6 : 3));
    if (!guest) icon(ctx, 'pause', cx - labelWidth / 2 - 4, y + offset, timed ? 23 : 20, this.activeMode.color);
    label(ctx, text, cx + 10, y + offset, font, color, labelWidth, 700);
    if (this.memory) {
      const { round, hearts } = this.memory;
      const step = Math.min(14, (w - 26) / ROUND_SIZES.length);
      ROUND_SIZES.forEach((_, i) => {
        const x = cx + (i - ROUND_SIZES.length / 2) * step;
        pill(ctx, x + 1, y + 10, step - 2, 3.5, 2, i < round ? MEMORY_COVER.ink : '#DADCEC');
      });
      for (let i = 0; i < MAX_HEARTS; i++) {
        const spacing = coinW / MAX_HEARTS;
        const pulse = (i === hearts || i === hearts - 1) ? this.heartPulse : 0;
        icon(ctx, 'heart', coinX + spacing * (i + 0.5), y, spacing * (1 + pulse * 0.18), i < hearts ? '#FF5076' : '#D8DBE8');
      }
      return;
    }
    if (this.coop) {
      const { mine, other, online } = this.coop;
      const x = margin + size + 25;
      icon(ctx, 'friends', x, y, 24, this.activeMode.color);
      oval(ctx, x + 11, y - 9, 4, 4, online ? '#06A377' : muted);
      const mid = coinX + coinW / 2;
      label(ctx, '我  ' + mine, mid, y - 10, 14, this.activeMode.color, coinW);
      label(ctx, (online ? '好友  ' : '离线  ') + other, mid, y + 10, 14, online ? '#BF2669' : muted, coinW);
      return;
    }
    const drop = this.rewardNotifications[0];
    if (drop) {
      const mid = coinX + coinW / 2;
      pill(ctx, coinX, y - 22, coinW, 44, 15, ink);
      sparkle(ctx, mid - 25, y - 10, 6, drop.color);
      label(ctx, '幸运之星', mid + 6, y - 10, 11, white, coinW - 24);
      label(ctx, drop.name + ' ' + drop.value, mid, y + 9, 16, drop.color, coinW - 10, 700);
    } else this.drawCoins(ctx, coinX, y, coinW);
  }

  renderMemoryFooter(ctx, y, target) {
    const { phase, size, remaining, healed, clean } = this.memory;
    const cx = this.width / 2;
    if (phase === 'recall') {
      const step = Math.min(31, (this.width - 108) / size);
      const start = cx - (size * step + 84) / 2;
      this.renderTarget(ctx, start, y, 72, '找 ' + target);
      for (let n = 1; n <= size; n++) {
        const x = start + 84 + (n - 0.5) * step;
        const color = n < target ? '#0DA886' : n === target ? MEMORY_COVER.ink : MEMORY_COVER.cell;
        const r = (step - (n === target ? 1 : 4)) / 2;
        oval(ctx, x, y, r, r, color, n === target ? '#4A28A4' : '#FFFFFF');
        if (n < target) icon(ctx, 'check', x, y, Math.min(19, step - 6), white);
        else label(ctx, String(n), x, y + 0.5, 13, n === target ? white : MEMORY_COVER.ink);
      }
      return;
    }

    let message, color = MEMORY_COVER.ink;
    if (phase === 'preview') {
      message = '记住 ' + size + ' 个位置，点 1 后数字隐藏';
    } else if (phase === 'reveal') {
      color = '#A74439';
      message = '再看一眼，' + remaining.toFixed(1) + ' 秒后继续找 ' + target;
    } else if (phase === 'lost') {
      color = '#BE334D';
      message = '爱心用完了，刚才要找的是 ' + target;
    } else {
      color = '#08785C';
      message = phase === 'won' ? '接力完成！' : '下一轮，记住 ' + (size + 1) + ' 个位置';
      // Only celebrate between boards, while input is locked.
      if (!this.showModal && !this.isPaused) {
        const scale = this.reducedMotion ? 1 : Math.min(1, (0.85 - remaining) * 7 + 0.8);
        ctx.save();
        ctx.translate(cx, this.height / 2);
        ctx.scale(scale, scale);
        pill(ctx, -116, -50, 232, 100, 30, ink);
        bunny(ctx, 0, -20, 0.37, { mood: 'won' });
        pill(ctx, -108, -20, 216, 59, 24, ink);
        label(ctx, healed ? '全对！补回一颗心' : clean ? '全对！' : '过关！', 0, 10, 21, white);
        ctx.restore();
      }
    }
    const w = Math.min(this.width - 24, 368);
    pill(ctx, cx - w / 2, y - 21, w, 42, 21, white);
    icon(ctx, phase === 'reveal' ? 'timed' : 'memory', cx - w / 2 + 24, y, 24, color);
    label(ctx, message, cx + 13, y, this.width < 360 ? 15 : 17, color, w - 60);
  }

  renderTarget(ctx, x, y, width, text) {
    pill(ctx, x, y - 22, width, 44, 22, this.activeMode.color);
    const lift = Math.sin(Math.PI * this.targetPulse);
    label(ctx, text, x + width / 2, y - lift * 2, 19 + 2 * lift, white, width - 14, 700);
  }

  renderFooter(ctx, footerHeight, isMobile, currentNumber, totalNumbers) {
    const y = this.height - (footerHeight + this.safeArea.bottom) / 2 + 1;
    if (this.memory) {
      this.renderMemoryFooter(ctx, y, currentNumber);
      return;
    }
    const margin = isMobile ? 14 : 24;
    const targetWidth = isMobile ? 82 : 104;
    const targetX = this.width - targetWidth - margin;
    const found = Math.min(totalNumbers, this.found);
    this.renderTarget(ctx, targetX, y, targetWidth, this.shuffling ? '洗牌中' : found === totalNumbers ? '完成' : '找 ' + currentNumber);

    const limit = LEVELS[this.currentLevel - 1].hints;
    const hint = { id: 'hint', x: margin, y: y - 22, width: 78, height: 44 };
    if (this.coop && !this.coop.host) {
      label(ctx, '协助中', margin + 39, y - 8, 16, this.activeMode.color);
      label(ctx, '房主可提示', margin + 39, y + 11, 11, muted);
    } else this.renderHintButton(ctx, hint, limit);
    const w = Math.min(420, targetX - margin - hint.width - 16);
    const x = (targetX + margin + hint.width - w) / 2;
    const combo = this.comboData.count >= 2 && this.gameState === 'playing';
    const status = this.milestoneFlash?.label || (found + ' / ' + totalNumbers);
    label(ctx, status, x + (combo ? 28 : w / 2), y - 8, 15, ink, combo ? 56 : w);
    if (combo) this.renderComboDisplay(ctx, x + w, y - 8, w - 60);
    const fill = Math.min(w, w * this.displayProgress);
    pill(ctx, x, y + 10, w, 6, 3, '#DCDFEB');
    if (fill > 0) pill(ctx, x, y + 10, fill, 6, 3, this.activeMode.color);
  }

  renderHintButton(ctx, hint, limit) {
    const margin = hint.x, y = hint.y + 22;
    this.headerButtons.push(hint);
    const hasHint = this.hintCount > 0 && this.hintsUsed < limit;
    buttonFace(ctx, hint.x, hint.y, hint.width, hint.height, white, hasHint && this.isPressed(hint), 22);
    this.renderRewardHighlight(ctx, 'hint', hint);
    icon(ctx, 'hint', margin + 17, y, 22 + (this.reducedMotion ? 0 : 4 * this.hintButtonAnimation), hasHint ? ink : muted);
    label(ctx, (limit - this.hintsUsed) + '/' + limit, margin + 50, y - 7, 15, hasHint ? ink : muted, 40);
    label(ctx, '库存 ' + this.hintCount, margin + 50, y + 9, 10, muted, 42);
  }

  // Drawing and hit testing use the same safe-area bounds, including the wx capsule.
  getPanelLayout(short = false) {
    const mobile = this.width < 768;
    const top = mobile ? Math.max(44, this.safeArea.top) + 10 : 40;
    const bottom = mobile ? Math.max(34, this.safeArea.bottom) + 10 : 40;
    const space = this.height - top - bottom;
    const width = short ? Math.min(412, this.width - 28) : Math.min(500, this.width - 20);
    const height = short ? Math.min(520, space) : space;
    const x = (this.width - width) / 2;
    const y = top + (space - height) / 2;
    const buttonWidth = width - 40;
    const button = {
      id: short ? 'instructions_ok' : 'panel_close',
      x: (this.width - buttonWidth) / 2, y: y + height - (mobile ? 70 : 80),
      width: buttonWidth, height: mobile ? 48 : 56
    };
    return { x, y, width, height, button, mobile };
  }

  drawPanel(ctx, layout, name, symbol) {
    const { x, y, width, height, button, mobile } = layout;
    ctx.fillStyle = 'rgba(14, 18, 48, 0.57)';
    ctx.fillRect(0, 0, this.width, this.height);
    pill(ctx, x, y, width, height, 26, white);
    const cx = this.width / 2;
    const size = mobile ? 22 : 26;
    const ty = y + (mobile ? 37 : 43);
    icon(ctx, symbol, cx - name.length * size / 2 - 4, ty, size + 3, this.activeMode.color);
    label(ctx, name, cx + 17, ty, size, ink, width - 70, 700);
    const cy = buttonFace(ctx, button.x, button.y, button.width, button.height,
      this.activeMode.color, this.isPressed(button), button.height / 2);
    label(ctx, button.id === 'instructions_ok' ? '知道了' : '返回', cx, cy, 17, white);
  }

  getInstructionsLayout() {
    return this.getPanelLayout(true);
  }

  renderInstructions(ctx) {
    const layout = this.getInstructionsLayout();
    const { x, y, width, button } = layout;
    this.drawPanel(ctx, layout, '游戏规则', 'book');
    const cx = this.width / 2;
    const step = (button.y - y - 84) / 14;
    const size = Math.min(15, Math.floor((width - 40) / 18), step * 0.78);
    label(ctx, '跟着底部目标找数字，通关解锁下一关', cx, y + 68, 15, muted, width - 24, 400);
    const rules = [
      ['开局 15 秒，点对加时，点错扣时。', '2 秒内连击，第 2 关起可用连击金币。'],
      ['不限时，两个模式各自闯关、领星。', '零失误得两星，且不用提示可得三星。'],
      ['记住位置，点 1 盖牌，再按顺序找。', '点错扣一颗心，可以再看 1.5 秒。', '从 4 到 10 共 7 轮，全对补一颗心。']
    ];
    let top = y + 84 + step * 0.75;
    const left = x + 23;
    MODES.forEach((mode, i) => {
      icon(ctx, mode.id, left + 10, top, 20, mode.color);
      label(ctx, mode.label, left + 60, top, 16, mode.color);
      ctx.fillStyle = ink;
      ctx.font = '400 ' + size + 'px Arial, sans-serif';
      ctx.textAlign = 'left';
      rules[i].forEach((text, j) => ctx.fillText(text, left, top + (j + 1.15) * step, width - 46));
      top += (rules[i].length + 2.05) * step;
      if (i < MODES.length - 1) pill(ctx, left, top - 0.98 * step, width - 46, 1, 0, line);
    });
    label(ctx, 'Inspired by xiangjianan · 100% AI Developed', cx, button.y + button.height + 11,
      10, muted, width - 44, 400);
  }

  renderAchievements(ctx) {
    const panel = this.getPanelLayout();
    this.drawPanel(ctx, panel, '成就', 'trophy');
    this.renderAchievementsList(ctx, panel.x, panel.y, panel.width, panel.height, panel.mobile);
  }

  renderAchievementsList(ctx, modalX, modalY, modalWidth, modalHeight, isMobile) {
    const achievements = this.achievementsData;
    const badges = { coop: 'friends', speed: 'timed', combo: 'lightning', mode: 'untimed', persistence: 'heart', beginner: 'book' };

    if (!achievements || achievements.length === 0) return;

    const listStartY = modalY + (isMobile ? 90 : 110);
    const listEndY = modalY + modalHeight - (isMobile ? 90 : 100);
    const listHeight = listEndY - listStartY;
    const itemHeight = isMobile ? 70 : 80;
    const itemPadding = isMobile ? 8 : 10;
    const itemWidth = modalWidth - (isMobile ? 20 : 30);
    const itemX = modalX + (isMobile ? 10 : 15);

    ctx.save();
    ctx.beginPath();
    ctx.rect(modalX, listStartY, modalWidth, listHeight);
    ctx.clip();

    const totalHeight = achievements.length * (itemHeight + itemPadding);
    const maxScroll = Math.max(0, totalHeight - listHeight);
    this.achievementScrollOffset = Math.max(0, Math.min(this.achievementScrollOffset, maxScroll));

    achievements.forEach((achievement, index) => {
      const itemY = listStartY + index * (itemHeight + itemPadding) - this.achievementScrollOffset;

      if (itemY + itemHeight < listStartY || itemY > listEndY) return;

      const isHidden = achievement.hidden && !achievement.unlocked;
      const unlocked = achievement.unlocked;
      const progress = !isHidden && achievement.target ? Math.min(1, achievement.progress / achievement.target) : 0;
      const left = itemX + 54;
      const rowWidth = itemWidth - 68;
      const cy = itemY + itemHeight / 2;
      pill(ctx, itemX, itemY, itemWidth, itemHeight, 16, unlocked ? '#E4F9F2' : cloud);
      oval(ctx, itemX + 27, cy, 19, 19, white);
      if (isHidden) label(ctx, '?', itemX + 27, cy, 22, MEMORY_COVER.ink);
      else {
        const badge = badges[achievement.category] || 'trophy';
        icon(ctx, unlocked ? 'trophy' : badge, itemX + 27, cy, 24, unlocked ? '#08775D' : badge === 'heart' ? '#F34B70' : this.activeMode.color);
      }
      const status = unlocked ? (achievement.reward ? '+' + achievement.reward.amount + ' 金币' : '已解锁')
        : isHidden || !achievement.target ? '' : achievement.progress + '/' + achievement.target;
      label(ctx, status, left + rowWidth - 33, cy - 15, 12, '#11745A', 66);
      ctx.textAlign = 'left';
      ctx.font = 'bold 16px Arial, sans-serif';
      ctx.fillStyle = ink;
      ctx.fillText(isHidden ? '神秘成就' : achievement.name, left, cy - 15, rowWidth - 72);
      ctx.font = '13px Arial, sans-serif';
      ctx.fillStyle = muted;
      ctx.fillText(isHidden ? '完成神秘挑战解锁' : achievement.description, left, cy + 6, rowWidth);
      pill(ctx, left, cy + 20, rowWidth, 5, 2.5, line);
      if (progress || unlocked) pill(ctx, left, cy + 20, rowWidth * (unlocked ? 1 : progress), 5, 2.5, this.activeMode.color);
    });

    ctx.restore();

    const unlockedCount = achievements.filter(a => a.unlocked).length;
    const totalCount = achievements.length;
    label(ctx, '已解锁  ' + unlockedCount + ' / ' + totalCount, this.width / 2,
      modalY + (isMobile ? 68 : 85), 15, muted);
  }

  handleAchievementsScroll(deltaY) {
    if (!this.showAchievements) return;
    
    this.achievementScrollOffset += deltaY;
    this.scrollVelocity = deltaY;
    this.lastScrollTime = Date.now();
  }

  handleTouchStart(y) {
    if (this.showShop) {
      this.handleShopTouchStart(y);
      return;
    }
    if (!this.showAchievements) return;
    this.touchStartY = y;
    this.lastTouchY = y;
    this.isTouching = true;
    this.scrollVelocity = 0;
    this.lastScrollDelta = 0;
  }

  handleTouchMove(y) {
    if (this.showShop) {
      this.handleShopTouchMove(y);
      return;
    }
    if (!this.showAchievements || !this.isTouching) return;
    
    const now = Date.now();
    const deltaTime = now - this.lastScrollTime;
    const deltaY = this.lastTouchY - y;
    this.lastTouchY = y;
    this.lastScrollTime = now;
    
    const isMobile = this.width < 768;
    const topSafeArea = Math.max(this.safeArea.top, isMobile ? 44 : 0);
    const bottomSafeArea = Math.max(this.safeArea.bottom, isMobile ? 34 : 0);
    const modalHeight = isMobile ? this.height - topSafeArea - bottomSafeArea - 20 : this.height - 80;
    const modalY = isMobile ? topSafeArea + 10 : (this.height - modalHeight) / 2;
    const listStartY = modalY + (isMobile ? 90 : 110);
    const listEndY = modalY + modalHeight - (isMobile ? 90 : 100);

    if (y >= listStartY && y <= listEndY) {
      this.achievementScrollOffset += deltaY;
      
      if (deltaTime > 0) {
        this.scrollVelocity = deltaY / deltaTime * 16;
      }
      this.lastScrollDelta = deltaY;
    }
  }

  handleTouchEnd() {
    if (this.showShop) {
      this.handleShopTouchEnd();
      return;
    }
    this.isTouching = false;
  }

  updateScrollInertia(deltaTime) {
    if (!this.showAchievements || this.isTouching) return;

    if (Math.abs(this.scrollVelocity) > this.scrollMinVelocity) {
      const frames = Math.min(3, deltaTime * 60);
      this.achievementScrollOffset += this.scrollVelocity * frames;
      this.scrollVelocity *= Math.pow(this.scrollFriction, frames);
    } else {
      this.scrollVelocity = 0;
    }
  }

  // ── Score History ──

  handleScoreHistoryScroll(deltaY) {
    if (!this.showScoreHistory) return;
    this.scoreHistoryScrollOffset += deltaY;
    this.scoreHistoryScrollVelocity = deltaY;
    this.scoreHistoryLastScrollTime = Date.now();
  }

  handleScoreHistoryTouchStart(y) {
    if (!this.showScoreHistory) return;
    this.scoreHistoryTouchStartY = y;
    this.scoreHistoryLastTouchY = y;
    this.scoreHistoryIsTouching = true;
    this.scoreHistoryScrollVelocity = 0;
    this.scoreHistoryLastScrollDelta = 0;
  }

  handleScoreHistoryTouchMove(y) {
    if (!this.showScoreHistory || !this.scoreHistoryIsTouching) return;

    const now = Date.now();
    const deltaY = this.scoreHistoryLastTouchY - y;
    this.scoreHistoryLastTouchY = y;

    const isMobile = this.width < 768;
    const topSafeArea = Math.max(this.safeArea.top, isMobile ? 44 : 0);
    const bottomSafeArea = Math.max(this.safeArea.bottom, isMobile ? 34 : 0);
    const modalHeight = isMobile ? this.height - topSafeArea - bottomSafeArea - 20 : this.height - 80;
    const modalY = isMobile ? topSafeArea + 10 : (this.height - modalHeight) / 2;
    const listStartY = modalY + (isMobile ? 130 : 150);
    const listEndY = modalY + modalHeight - (isMobile ? 80 : 90);

    if (y >= listStartY && y <= listEndY) {
      this.scoreHistoryScrollOffset += deltaY;
      this.scoreHistoryScrollVelocity = deltaY;
      this.scoreHistoryLastScrollTime = now;
    }
  }

  handleScoreHistoryTouchEnd() {
    this.scoreHistoryIsTouching = false;
  }

  updateScoreHistoryScrollInertia(deltaTime) {
    if (!this.showScoreHistory || this.scoreHistoryIsTouching) return;

    if (Math.abs(this.scoreHistoryScrollVelocity) > 0.5) {
      const frames = Math.min(3, deltaTime * 60);
      this.scoreHistoryScrollOffset += this.scoreHistoryScrollVelocity * frames;
      this.scoreHistoryScrollVelocity *= Math.pow(0.95, frames);
    } else {
      this.scoreHistoryScrollVelocity = 0;
    }
  }

  truncateText(text, max) {
    if (!text) return '';
    if (text.length <= max) return text;
    return text.substring(0, max) + '...';
  }

  renderScoreHistory(ctx) {
    const panel = this.getPanelLayout();
    const { x, y, width, height, mobile } = panel;
    this.drawPanel(ctx, panel, '历史最高分', 'chart');
    this.drawScoreHistoryTabs(ctx, x, y, width, mobile);
    this.renderScoreHistoryList(ctx, x, y, width, height, mobile);
  }

  lastScoreLevel() {
    const progress = this.campaign?.[this.scoreMode];
    if (!progress) return 1;
    for (let id = LEVELS.length; id > 1; id--) {
      if (progress.records[id] || this.scoreHistoryData[scoreKey(id, this.scoreMode)]?.length) return id;
    }
    return 1;
  }

  getScoreTabs(modalX, modalY, modalWidth, isMobile) {
    const margin = isMobile ? 12 : 20;
    const gap = 6;
    const tabs = MODES.map(m => ({ id: m.id, label: m.label }));
    if (this.scoreMode !== 'memory' && (this.onInvite || this.showCoopScores ||
        this.scoreHistoryData[scoreKey(this.scoreLevel, 'coop_' + this.scoreMode)]?.length)) {
      tabs.push({ id: 'coop', label: '双人' });
      if (this.onFriends) tabs.push({ id: 'friends', label: '好友榜' });
    }
    if (this.scoreMode !== 'memory' && this.scoreHistoryData[scoreKey(this.scoreLevel, this.scoreMode, true)]?.length) {
      tabs.push({ id: 'legacy', label: this.scoreLevel === 2 ? '旧版50格' : '旧版' });
    }
    const width = (modalWidth - 2 * margin - (tabs.length - 1) * gap) / tabs.length;
    const y = modalY + (isMobile ? 70 : 86);
    const buttons = tabs.map((tab, i) => ({
      ...tab, x: modalX + margin + i * (width + gap), y, width, height: 44
    }));
    if (this.scoreMode !== 'memory') {
      buttons.push({ id: 'prevScore', x: modalX + margin, y: y + 48, width: 52, height: 44, step: -1 });
      buttons.push({ id: 'nextScore', x: modalX + modalWidth - margin - 52, y: y + 48, width: 52, height: 44, step: 1 });
    }
    return buttons;
  }

  drawScoreHistoryTabs(ctx, modalX, modalY, modalWidth, isMobile) {
    for (const tab of this.getScoreTabs(modalX, modalY, modalWidth, isMobile)) {
      if (tab.step) {
        icon(ctx, tab.step > 0 ? 'arrow' : 'menu', tab.x + 26, tab.y + 22, 20, ink);
        if (tab.step > 0) {
          const name = this.showOldScores && this.scoreLevel === 2 ? (this.scoreMode === 'timed' ? '限时 50 格' : '自由 50 格')
            : LEVELS[this.scoreLevel - 1].name;
          const prefix = this.showCoopScores ? (this.scoreMode === 'timed' ? '限时双人' : '自由双人') + '  ·  ' : '';
          label(ctx, prefix + '第 ' + this.scoreLevel + ' 关  ·  ' + name, this.width / 2, tab.y + 22, 16, ink, modalWidth - 125);
        }
        continue;
      }
      const active = (this.showOldScores ? 'legacy' : this.showCoopScores ? 'coop' : this.scoreMode) === tab.id;
      const cy = buttonFace(ctx, tab.x, tab.y, tab.width, tab.height, active ? ink : cloud, false, 22);
      label(ctx, tab.label, tab.x + tab.width / 2, cy, isMobile ? 14 : 16, active ? white : muted, tab.width - 8);
    }
  }

  renderScoreHistoryList(ctx, modalX, modalY, modalWidth, modalHeight, isMobile) {
    const key = scoreKey(this.scoreLevel, (this.showCoopScores ? 'coop_' : '') + this.scoreMode, this.showOldScores);
    const scores = this.scoreHistoryData[key] || [];
    const listStartY = modalY + (isMobile ? 126 : 142) + (this.scoreMode === 'memory' ? 0 : 42);
    const listEndY = modalY + modalHeight - (isMobile ? 80 : 90);
    const listHeight = listEndY - listStartY;
    const itemHeight = isMobile ? 60 : 68;
    const itemPadding = isMobile ? 6 : 8;
    const itemWidth = modalWidth - (isMobile ? 20 : 30);
    const itemX = modalX + (isMobile ? 10 : 15);

    ctx.save();
    ctx.beginPath();
    ctx.rect(modalX, listStartY, modalWidth, listHeight);
    ctx.clip();

    const totalHeight = scores.length * (itemHeight + itemPadding);
    const maxScroll = Math.max(0, totalHeight - listHeight);
    this.scoreHistoryScrollOffset = Math.max(0, Math.min(this.scoreHistoryScrollOffset, maxScroll));

    if (scores.length === 0) {
      const cy = listStartY + listHeight / 2;
      icon(ctx, 'trophy', this.width / 2, cy - 24, 56, this.activeMode.color);
      label(ctx, '还没有成绩', this.width / 2, cy + 28, 18, ink);
      label(ctx, '完成一局，留下你的第一个纪录', this.width / 2, cy + 56, 14, muted, itemWidth - 12, 500);
    }

    scores.forEach((score, index) => {
      const y = listStartY + index * (itemHeight + itemPadding) - this.scoreHistoryScrollOffset;
      if (y + itemHeight < listStartY || y > listEndY) return;
      const cy = y + itemHeight / 2;
      const best = index === 0;
      const memory = this.scoreMode === 'memory';
      const color = memory ? MEMORY_COVER.ink : this.activeMode.color;
      if (best) pill(ctx, itemX, y, itemWidth, itemHeight, 16, cloud);
      else pill(ctx, itemX + 12, y + itemHeight, itemWidth - 24, 1, 0, line);
      if (best) icon(ctx, 'trophy', itemX + 25, cy, 26, color);
      else label(ctx, String(index + 1), itemX + 25, cy, 16, muted);
      const found = score.score ?? score.numbersFound;
      const scoreStr = memory ? found + '/' + RELAY_TOTAL : found + ' 个';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = ink;
      ctx.font = 'bold 18px Arial, sans-serif';
      ctx.fillText(scoreStr, itemX + 52, cy - 10, itemWidth - 70);
      ctx.font = '14px Arial, sans-serif';
      ctx.fillStyle = best ? color : muted;
      ctx.fillText('用时 ' + score.timeSpent.toFixed(2) + ' 秒', itemX + 52, cy + 12, itemWidth - 150);
      if (score.timestamp) {
        const date = new Date(score.timestamp);
        const two = n => String(n).padStart(2, '0');
        const day = date.getFullYear() + '/' + two(date.getMonth() + 1) + '/' + two(date.getDate());
        ctx.fillStyle = muted;
        ctx.textAlign = 'right';
        ctx.font = '13px Arial, sans-serif';
        ctx.fillText(day, itemX + itemWidth - 12, cy - 10);
        ctx.fillText(two(date.getHours()) + ':' + two(date.getMinutes()), itemX + itemWidth - 12, cy + 12);
      }
    });

    ctx.restore();
  }

  updateCombo(count, level) {
    this.comboData.count = count;
    this.comboData.level = level;
    this.comboData.scale = this.reducedMotion || !count ? 1 :
      Math.max(this.comboData.scale, count > 3 ? 1.4 : 1.2);
  }

  onComboLevelUp() {
    if (!this.reducedMotion) this.comboData.scale = 1.6;
  }

  onComboBreak() {
    this.updateCombo(0, null);
  }

  createComboParticles() {
    // Click and combo particle bursts are disabled.
    this.comboParticles = [];
  }

  showCoinFlyEffect(amount, center) {
    if (this.reducedMotion) return;
    const isMobile = this.width < 768;
    const startX = center ? center.x : this.width / 2;
    const startY = center ? center.y : (isMobile ? 200 : 250);

    const { x: endX, y: endY } = this.coinTarget || { x: this.width - 70, y: this.safeArea.top + 30 };
    const particleCount = Math.min(amount / 5, 6);
    for (let i = 0; i < particleCount; i++) {
      this.coinFlyAnimations.push({
        startX: startX + (Math.random() - 0.5) * 30,
        startY: startY + (Math.random() - 0.5) * 30,
        endX: endX,
        endY: endY,
        progress: 0,
        delay: i * 0.08,
        amount: i === 0 ? amount : 0,
        scale: 1
      });
    }
  }

  updateCoinFlyAnimations(deltaTime) {
    for (let i = this.coinFlyAnimations.length - 1; i >= 0; i--) {
      const anim = this.coinFlyAnimations[i];
      if (anim.delay > 0) {
        anim.delay -= deltaTime;
        continue;
      }
      anim.progress += deltaTime * 2.5;

      const t = Math.min(1, anim.progress);
      anim.scale = t < 0.5 ? 1 + t * 0.6 : 1.3 * (1 - (t - 0.5) * 1.6);

      if (anim.progress >= 1) {
        this.coinBoxBounce = 1;
        this.coinFlyAnimations.splice(i, 1);
      }
    }

    if (this.coinBoxBounce > 0) {
      this.coinBoxBounce = Math.max(0, this.coinBoxBounce - deltaTime * 5);
    }
  }

  renderCoinFlyAnimations(ctx) {
    for (const anim of this.coinFlyAnimations) {
      if (anim.delay > 0) continue;

      const t = Math.min(1, anim.progress);
      // 缓动函数
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

      const x = anim.startX + (anim.endX - anim.startX) * ease;
      // 弧线：中间向上凸起
      const arcHeight = -80;
      const baseY = anim.startY + (anim.endY - anim.startY) * ease;
      const y = baseY + arcHeight * Math.sin(t * Math.PI);

      const scale = anim.scale;
      const alpha = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      icon(ctx, 'coin', 0, 0, 22);
      ctx.restore();

      // 显示金额（只在第一个粒子上）
      if (anim.amount > 0 && t < 0.6) {
        ctx.save();
        ctx.globalAlpha = 1 - t / 0.6;
        ctx.fillStyle = '#FBBF24';
        ctx.font = 'bold 14px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`+${anim.amount}`, anim.startX, anim.startY - 20 - t * 30);
        ctx.restore();
      }
    }
  }

  updateComboEffects(deltaTime) {
    this.comboData.scale = Math.max(1, this.comboData.scale - deltaTime * 2);
  }

  renderComboDisplay(ctx, right, y, available) {
    const { count, level, remaining } = this.comboData;
    const showName = level && available >= 113;
    const text = count + ' 连击' + (showName ? ' · ' + level.name : '');
    const w = Math.min(available, showName ? 116 : 81);
    const x = right - w;
    const rise = this.reducedMotion ? 0 : (this.comboData.scale - 1) * 4;
    const accent = level ? this.getScheme().secondary : '#DFE4FF';
    pill(ctx, x, y - 12, w, 24, 12, accent);
    if (w >= 67) icon(ctx, 'lightning', x + 12, y - rise, 15 + rise, ink);
    label(ctx, text, x + w / 2 + (w >= 67 ? 8 : 0), y, 13, ink, w - (w >= 67 ? 26 : 8), 700);
    if (remaining > 0) pill(ctx, x + 10, y + 9, (w - 20) * remaining, 2, 1, ink);
  }

  flashScreen(color, intensity) {
    this.flashAlpha = intensity;
    this.flashColor = color;
  }

  showMilestoneEffect(milestone) {
    this.milestoneFlash = {
      label: milestone.label,
      color: milestone.color,
      progress: 0,
      duration: 1.2
    };
  }

  updateMilestoneFlash(deltaTime) {
    if (!this.milestoneFlash) return;
    this.milestoneFlash.progress += deltaTime;
    if (this.milestoneFlash.progress >= this.milestoneFlash.duration) {
      this.milestoneFlash = null;
    }
  }

  renderButtons(ctx) {
    for (let i = 0; i < this.buttons.length; i++) {
      const button = this.buttons[i];
      const isHovered = this.hoveredButton === button.id;
      const isClicked = this.isPressed(button);
      
      const delay = button.id === 'map' ? 0.04 : i * 0.08;
      const alpha = Math.min(1, Math.max(0, (this.menuAnimation - delay) * 3));
      
      if (alpha <= 0) continue;
      
      this.drawMenuButton(ctx, button, isHovered, isClicked, alpha);
    }
  }

  updateMousePosition(x, y) {
    this.mouseX = x;
    this.mouseY = y;
    this.updateModeSwitcherHover(x, y);
    this.updateHoveredButton();
  }

  updateHoveredButton() {
    this.hoveredButton = null;

    if (this.showModal && this.modalButtons) {
      for (const button of this.modalButtons) {
        if (this.mouseX >= button.x && this.mouseX <= button.x + button.width &&
            this.mouseY >= button.y && this.mouseY <= button.y + button.height) {
          this.hoveredButton = button.id;
          return;
        }
      }
      return;
    }

    const allButtons = [...this.buttons];

    if (this.headerButtons && this.gameState !== 'menu') {
      allButtons.push(...this.headerButtons);
    }

    if (this.hasForegroundPanel()) {
      this.hoveredButton = this.panelButtonAt(this.mouseX, this.mouseY)?.id || null;
      return;
    }

    if (!this.hoveredButton) {
      for (const button of allButtons) {
        if (this.isPointInButton(this.mouseX, this.mouseY, button)) {
          this.hoveredButton = button.id;
          break;
        }
      }
    }
  }

  isPointInButton(x, y, button) {
    return x >= button.x && x <= button.x + button.width &&
           y >= button.y && y <= button.y + button.height;
  }

  drawCoins(ctx, x, cy, w, color = ink) {
    const bump = this.reducedMotion ? 0 : this.coinBoxBounce;
    icon(ctx, 'coin', x + 13, cy, 24 + bump * 3);
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = 'bold 17px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(String(this.coins), x + 30, cy + 0.5, w - 30);
  }

  openShop() {
    this.showShop = true;
    this.shopScrollOffset = 0;
    this.shopScrollVelocity = 0;
    if (this.onOpenShop) {
      this.onOpenShop();
    }
  }

  closeShop() {
    this.showShop = false;
    this.initMenu();
  }

  openSkills() {
    if (this.onOpenSkills) {
      this.onOpenSkills();
    }
  }

  closeSkills() {
    this.showSkills = false;
    this.skillsData = null;
    this.skillScrollOffset = 0;
    this.skillScrollVelocity = 0;
    this.skillIsTouching = false;
    this.initMenu();
    this.menuAnimation = 1;

    this.floatingTexts = this.floatingTexts.filter(ft => ft.source !== 'skills');
  }

  // One row model drives layout, touch targets and the lower scroll limit.
  getSkillsLayout() {
    const panel = this.getPanelLayout();
    const { x, y, width, height, mobile } = panel;
    const top = y + (mobile ? 90 : 110);
    const bottom = y + height - (mobile ? 123 : 140);
    const itemHeight = mobile ? 86 : 96;
    const header = mobile ? 42 : 46;
    const titles = { time: '时间技能 · 限时', combo: '连击技能', assist: '辅助技能', luck: '幸运技能 · 限时', forgiveness: '容错技能 · 限时' };
    // The standalone shop uses the same item rows and controls as the skills panel.
    const products = this.shopProducts || [];
    const data = this.showShop ? [] : this.skillsData || [];
    const scroll = this.showShop ? this.shopScrollOffset : this.skillScrollOffset;
    const sections = [
      ['提示道具   ·   库存 ' + this.hintCount, products, true],
      ...Array.from(data, ([category, skills]) => [titles[category] || category, skills, false])
    ];
    const rows = [];
    const left = x + 12;
    const w = width - 24;
    const actionWidth = mobile ? 64 : 86;
    let offset = 0;
    for (const [heading, items, product] of sections) {
      if (!items.length) continue;
      rows.push({ heading, y: top + offset - scroll, h: header });
      offset += header;
      for (const item of items) {
        const rowHeight = itemHeight + (item.note ? 20 : 0);
        const rowY = top + offset - scroll;
        const button = {
          id: (product ? 'shop_buy_' : 'skill_unlock_') + item.id,
          x: left + w - actionWidth - 10, y: rowY + rowHeight / 2 - 22,
          width: actionWidth, height: 44
        };
        const enabled = product ? this.coins >= item.price : item.switchable || item.canUnlock && !item.isUnlocked && this.coins >= (item.cost || 0);
        rows.push({ item, product, button, enabled, x: left, y: rowY, w, h: rowHeight });
        offset += rowHeight + 10;
      }
    }
    return { panel, rows, top, bottom, maxScroll: Math.max(0, offset - (bottom - top)) };
  }

  renderSkills(ctx) {
    const { panel, rows, top, bottom } = this.getSkillsLayout();
    const symbols = { time: 'timed', combo: 'lightning', forgiveness: 'heart', assist: 'memory', luck: 'trophy' };
    this.drawPanel(ctx, panel, this.showShop ? '商店' : '技能', this.showShop ? 'hint' : 'lightning');
    label(ctx, '记忆接力不使用技能和道具', this.width / 2, panel.y + (panel.mobile ? 64 : 70), 12, muted);
    this.drawCoins(ctx, this.width / 2 - 48, panel.button.y - 26, 105);
    ctx.save();
    ctx.beginPath();
    ctx.rect(panel.x, top, panel.width, bottom - top);
    ctx.clip();
    for (const row of rows) {
      const { x, y, w, h, heading, item, button, product, enabled } = row;
      if (y + h < top || y > bottom) continue;
      if (heading) {
        ctx.fillStyle = ink;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.font = 'bold 17px Arial, sans-serif';
        ctx.fillText(heading, panel.x + 17, y + h / 2);
        continue;
      }
      pill(ctx, x, y, w, h, 15, item.isUnlocked && item.active ? '#E7F9F2' : cloud);
      const name = product ? 'hint' : symbols[item.category] || 'trophy';
      const cy = y + h / 2;
      icon(ctx, name, x + 25, cy, 26, name === 'heart' ? '#E94968' : this.activeMode.color);
      const left = x + 47;
      const space = button.x - left - 4;
      ctx.font = 'bold 16px Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = ink;
      ctx.fillText(item.name, left, cy - (item.note ? 33 : 22), space);
      ctx.font = '13px Arial, sans-serif';
      ctx.fillStyle = muted;
      ctx.fillText(item.description || '', left, cy + (item.note ? -11 : 1), space);
      if (item.note) ctx.fillText(item.note, left, cy + 8, space);
      const priceY = cy + (item.note ? 32 : 23);
      if (!item.isUnlocked) icon(ctx, 'coin', left + 8, priceY, 17);
      ctx.font = 'bold 14px Arial, sans-serif';
      ctx.fillStyle = ink;
      if (item.isUnlocked) {
        ctx.fillStyle = muted;
        ctx.fillText(item.switchable ? (item.active ? '已启用' : '已关闭') : '已升级', left, priceY, space);
      } else ctx.fillText(String(product ? item.price : item.cost), left + 21, priceY, space - 21);
      if (item.switchable) {
        const cx = button.x + button.width / 2;
        pill(ctx, cx - 25, cy - 15, 50, 30, 15, item.active ? '#008269' : '#98A1B7');
        oval(ctx, cx + (item.active ? 10 : -10), cy, 11, 11, white);
      } else if (enabled) {
        const by = buttonFace(ctx, button.x, button.y, button.width, button.height,
          this.activeMode.color, this.isPressed(button), 22);
        label(ctx, product ? '购买' : '解锁', button.x + button.width / 2, by, 15, white);
      } else {
        const prerequisite = item.prerequisite && this.skillsData.get(item.category)?.find(s => s.id === item.prerequisite);
        const reason = item.isUnlocked ? '已解锁' : prerequisite && !prerequisite.isUnlocked ? '需前置' : '金币不足';
        pill(ctx, button.x, cy - 15, button.width, 30, 12, item.isUnlocked ? '#CAEFDE' : line);
        label(ctx, reason, button.x + button.width / 2, cy, 13, item.isUnlocked ? '#067D66' : muted);
      }
    }
    ctx.restore();
  }

  handleSkillsScroll(deltaY) {
    if (!this.showSkills) return;

    this.skillScrollOffset += deltaY;
    this.skillScrollVelocity = deltaY;
    this.skillLastScrollTime = Date.now();
    this.limitSkillsScroll();
  }

  handleSkillsTouchStart(y) {
    if (!this.showSkills) return;

    this.skillTouchStartY = y;
    this.skillLastTouchY = y;
    this.skillIsTouching = true;
    this.skillScrollVelocity = 0;
    this.skillLastScrollDelta = 0;
  }

  handleSkillsTouchMove(y) {
    if (!this.showSkills || !this.skillIsTouching || this.showModal) return;

    const now = Date.now();
    const deltaTime = now - this.skillLastScrollTime;
    const deltaY = this.skillLastTouchY - y;
    this.skillLastTouchY = y;
    this.skillLastScrollTime = now;

    this.skillScrollOffset += deltaY;
    this.limitSkillsScroll();

    if (deltaTime > 0) {
      this.skillScrollVelocity = deltaY / deltaTime * 16;
    }
    this.skillLastScrollDelta = deltaY;
  }

  handleSkillsTouchEnd() {
    this.skillIsTouching = false;
  }

  updateSkillsScrollInertia(deltaTime) {
    if (!this.showSkills || this.skillIsTouching || this.showModal) return;
    
    if (Math.abs(this.skillScrollVelocity) > this.skillScrollMinVelocity) {
      const frames = Math.min(3, deltaTime * 60);
      this.skillScrollOffset += this.skillScrollVelocity * frames;
      this.skillScrollVelocity *= Math.pow(this.skillScrollFriction, frames);
    } else {
      this.skillScrollVelocity = 0;
      return;
    }
    this.limitSkillsScroll();
  }

  limitSkillsScroll() {
    if (!this.skillsData) return;
    this.skillScrollOffset = Math.max(0, Math.min(this.skillScrollOffset, this.getSkillsLayout().maxScroll));
  }

  handleShopScroll(deltaY) {
    if (!this.showShop) return;
    
    this.scrollShopBy(deltaY);
    this.shopScrollVelocity = deltaY;
    this.shopLastScrollTime = Date.now();
  }

  scrollShopBy(deltaY) {
    const { maxScroll } = this.getSkillsLayout();
    this.shopScrollOffset = Math.max(0, Math.min(this.shopScrollOffset + deltaY, maxScroll));
  }

  handleShopTouchStart(y) {
    if (!this.showShop) return;
    this.shopTouchStartY = y;
    this.shopLastTouchY = y;
    this.shopIsTouching = true;
    this.shopScrollVelocity = 0;
    this.shopLastScrollDelta = 0;
  }

  handleShopTouchMove(y) {
    if (!this.showShop || !this.shopIsTouching || this.showModal) return;
    const now = Date.now();
    const deltaTime = now - this.shopLastScrollTime;
    const deltaY = this.shopLastTouchY - y;
    this.shopLastTouchY = y;
    this.shopLastScrollTime = now;
    this.scrollShopBy(deltaY);
    if (deltaTime > 0) this.shopScrollVelocity = deltaY / deltaTime * 16;
    this.shopLastScrollDelta = deltaY;
  }

  handleShopTouchEnd() {
    this.shopIsTouching = false;
  }

  updateShopScrollInertia(deltaTime) {
    if (!this.showShop || this.shopIsTouching || this.showModal) return;
    
    if (Math.abs(this.shopScrollVelocity) > this.shopScrollMinVelocity) {
      const frames = Math.min(3, deltaTime * 60);
      this.scrollShopBy(this.shopScrollVelocity * frames);
      this.shopScrollVelocity *= Math.pow(this.shopScrollFriction, frames);
    } else {
      this.shopScrollVelocity = 0;
    }
  }

  showSettings() {
    this.showModalDialog('settings', '游戏设置', '音效和本地游戏数据', [
      { id: 'sound', text: this.soundEnabled ? '关闭音效' : '开启音效', action: () => {
        this.soundEnabled = !this.soundEnabled;
        this.onSoundChange?.(this.soundEnabled);
        this.hideModalImmediate();
      } },
      { id: 'cancel', text: '返回', action: () => this.hideModalImmediate() },
      { id: 'reset', text: '重置游戏数据', action: () => this.onResetRequest?.() }
    ]);
  }

  handleSkillsClick(x, y) {
    if (!this.showSkills && !this.showShop) return false;
    const { panel, rows, top, bottom } = this.getSkillsLayout();
    const close = this.isPointInButton(x, y, panel.button);
    const row = y >= top && y <= bottom && rows.find(r => r.enabled && this.isPointInButton(x, y, r.button));
    if (!close && !row) return true;
    this.clickedButton = close ? panel.button.id : row.button.id;
    // Purchases play a single confirmation once the result is known.
    this.playClickFeedback(close ? 'panel_close' : row.item.switchable ? 'tab' : false);
    setTimeout(() => {
      this.clickedButton = null;
      if (close && this.showShop) this.closeShop();
      else if (close) this.closeSkills();
      else if (row.product) this.onShopBuy?.(row.item);
      else if (row.item.switchable) this.onSkillToggle?.(row.item.id);
      else this.onSkillUnlock?.(row.item.id);
    }, 150);
    return true;
  }
}
