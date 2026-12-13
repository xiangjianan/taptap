import { getColorScheme, MEMORY_COVER } from './constants/colors.js';
import { ROUND_SIZES, RELAY_TOTAL, MAX_HEARTS } from './memoryRelay.js';
import TapEffects from './tapEffects.js';
import { prefersReducedMotion } from './visualTheme.js';
import { backdrop, bunny, confetti, icon, ivory, keycap, label, orange, oval, paws, pill, ramp, star, title } from './candyArt.js';

const MODES = [
  { id: 'timed', label: '限时模式', colors: orange, tip: '从 1 开始按顺序点，点对加时，点错扣时' },
  { id: 'untimed', label: '自由模式', colors: ['#32CFA2', '#0DA887', '#078372'], tip: '没有倒计时，慢慢找出 1 到 100' },
  { id: 'memory', label: '记忆接力', colors: ['#AC83FF', '#8350EB', '#6736C5'], tip: '先记住位置，点 1 盖牌，再凭记忆往下找' }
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
    this.levelConfig = {
      1: { count: 10, name: '第一关' },
      2: { count: 100, name: '第二关' }
    };
    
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
    this.eggTriggerDuration = 5.0;
    this.eggCloseButton = null;

    this.gameState = 'menu';
    this.lastNumber = 1;
    this.targetPulse = 0;
    this.displayProgress = 0;

    this.menuAnimation = 0;
    this.mascotWink = 0;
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
    this.rewardNotificationDuration = 2000;
    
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
    this.scoreHistoryData = { 1: [], 2: [], memory: [] };
    this.scoreHistoryTab = 1;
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

  roundRect(ctx, x, y, width, height, radius) {
    if (radius === 0) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + width, y);
      ctx.lineTo(x + width, y + height);
      ctx.lineTo(x, y + height);
      ctx.closePath();
    } else {
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + width - radius, y);
      ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
      ctx.lineTo(x + width, y + height - radius);
      ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
      ctx.lineTo(x + radius, y + height);
      ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
    }
  }

  drawBrutalismRect(ctx, x, y, width, height, fillColor, options = {}) {
    const scheme = this.getScheme();
    const radius = options.radius !== undefined ? options.radius : 18;

    if (options.shadowOffset > 0) {
      ctx.shadowColor = scheme.shadow;
      ctx.shadowBlur = options.shadowOffset * 2;
      ctx.shadowOffsetY = options.shadowOffset;
    }

    ctx.fillStyle = fillColor;
    this.roundRect(ctx, x, y, width, height, radius);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.shadowColor = 'transparent';

    if (options.borderWidth > 0) {
      ctx.strokeStyle = scheme.glassBorder;
      ctx.lineWidth = options.borderWidth;
      this.roundRect(ctx, x, y, width, height, radius);
      ctx.stroke();
    }
  }

  drawMenuButton(ctx, button, hover, held, alpha) {
    const { id, x, y, width: w, height: h, text } = button;
    const primary = id === 'start';
    const cx = x + w / 2;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (!this.reducedMotion) {
      const scale = this.tapFeedback.getButtonScale(id) ?? (hover && !held ? 1.015 : 1);
      ctx.translate(cx, y + h / 2);
      ctx.scale(scale, scale);
      ctx.translate(-cx, -y - h / 2);
    }
    if (primary) {
      const cy = keycap(ctx, x, y, w, h, orange, held, h / 2, 6);
      const size = Math.round(h * 0.37);
      pill(ctx, x + 18, cy - h * 0.34, w - 36, h * 0.32, h * 0.18, ramp(ctx, cy - h * 0.34, h * 0.32, '#FFFFFF4D', '#FFFFFF00'));
      oval(ctx, x + 25, cy - h * 0.18, 5, 3, '#FFEEA7');
      icon(ctx, 'play', cx - size * 2.26, cy, size, 'white');
      label(ctx, text, cx + size * 0.65, cy + 2, size, '#C9420F', w - 90, 900);
      label(ctx, text, cx + size * 0.65, cy, size, 'white', w - 90, 900);
    } else {
      const cy = keycap(ctx, x, y, w, h, button.colors, held, Math.min(h * 0.32, 21));
      const compact = h < 79;
      const size = Math.round(Math.min(w * 0.107, h * 0.26, 18));
      const iconSize = Math.min(compact ? w * 0.245 : 52, h * (compact ? 0.62 : 0.49));
      icon(ctx, button.icon, compact ? x + w * 0.22 : cx, compact ? cy : cy - size * 0.68, iconSize);
      label(ctx, text, compact ? x + w * 0.63 : cx, compact ? cy : cy + h * 0.27,
        size, '#503B4D', w * (compact ? 0.57 : 0.9));
    }
    ctx.restore();
  }

  drawModeSwitcher(ctx, x, y, width, height) {
    Object.assign(this.modeSwitcher, { x, y, width, height });
    const w = width / MODES.length;
    const index = MODES.findIndex(mode => mode.id === this.gameMode);
    const slot = this.modePosition ?? index;
    const cy = y + height / 2;
    const radius = Math.min(height / 2, 22);

    pill(ctx, x, y, width, height, radius, '#FFFDF6', '#E9CBA7', 2);
    pill(ctx, x + 4 + slot * w, y + 4, w - 8, height - 8, radius - 4,
      ramp(ctx, y, height, ...MODES[index].colors), MODES[index].colors[2]);
    MODES.forEach(({ id, label: text }, i) => {
      const active = Math.abs(i - slot) < 0.5;
      const color = active ? 'white' : '#66505C';
      const size = Math.min(17, Math.floor((w - 16) / 5.6));
      const center = x + w * (i + 0.5);
      const dy = id === this.modeSwitcher.clickedSegment ? 2 : 0;
      icon(ctx, id, center - size * 2.1, cy + dy, size * 1.48, color);
      label(ctx, text, center + size * 0.8, cy + dy, size, color);
    });
  }

  isPointInModeSwitcher(x, y) {
    const ms = this.modeSwitcher;
    if (!ms.width || x < ms.x || x >= ms.x + ms.width || y < ms.y || y > ms.y + ms.height) return null;
    return MODES[Math.floor((x - ms.x) * MODES.length / ms.width)].id;
  }

  handleModeSwitcherClick(x, y) {
    const segment = this.isPointInModeSwitcher(x, y);
    if (!segment) return false;
    this.playClickFeedback();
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

  triggerEggEffect() {
    this.eggTriggered = true;
    this.eggTriggerTime = 0;
  }

  showAchievementNotification(achievements) {
    if (!achievements) return;
    for (const achievement of achievements) {
      this.achievementNotifications.push({ achievement, age: 0, animation: 0 });
    }
  }

  hasForegroundPanel() {
    return this.showShop || this.showSkills || this.showAchievements || this.showScoreHistory || this.showInstructions || this.showModal;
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
    const { switcherY, switcherHeight, startY, width } = this.getMenuLayout();
    const gap = startY - switcherY - switcherHeight;
    const y = startY - gap / 2;
    const w = Math.min(width, 286);
    const x = (this.width - w) / 2;
    const alpha = this.reducedMotion ? 1 : notice.animation;
    ctx.save();
    ctx.globalAlpha = alpha;
    pill(ctx, x, y - gap * 0.38, w, gap * 0.76, 14, '#D4F7E9', '#84DAB7');
    icon(ctx, 'trophy', x + 24, y, Math.min(28, gap * 0.66));
    label(ctx, '解锁成就  ·  ' + notice.achievement.name, this.width / 2 + 11, y + 1, 15, '#096851', w - 58);
    ctx.restore();
  }

  showRewardNotification(reward) {
    if (reward) this.rewardNotifications.push({ reward, age: 0 });
  }

  updateRewardNotifications(deltaTime) {
    const drop = this.rewardNotifications[0];
    if (!drop || this.isPaused) return;
    drop.age += deltaTime;
    if (drop.age * 1000 >= this.rewardNotificationDuration) this.rewardNotifications.shift();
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
      ctx.font = 'bold 32px "Arial Black", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ft.text, ft.x, ft.y + ft.offsetY);
      ctx.restore();
    }

    if (this.eggTriggered) this.renderEggEffect(ctx);
  }

  renderEggEffect(ctx) {
    const scheme = this.getScheme();
    const isMobile = this.width < 768;
    const t = this.eggTriggerTime;

    // 仅淡入
    let alpha = Math.min(1, this.eggTriggerTime / 0.3);

    ctx.save();
    const centerX = this.width / 2;
    const centerY = this.height / 2;

    // 柔和的全屏光晕，使用游戏主题色
    const glowAlpha = alpha * 0.25 * (0.8 + Math.sin(t * 3) * 0.2);
    const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, Math.min(this.width, this.height) * 0.6);
    gradient.addColorStop(0, `rgba(99, 102, 241, ${glowAlpha})`);
    gradient.addColorStop(0.4, `rgba(139, 92, 246, ${glowAlpha * 0.5})`);
    gradient.addColorStop(1, `rgba(99, 102, 241, 0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);

    // 环绕粒子：从中心向外扩散，使用主题色
    const particleCount = 16;
    for (let i = 0; i < particleCount; i++) {
      const baseAngle = (i / particleCount) * Math.PI * 2;
      const angle = baseAngle + t * 0.8;
      const expandPhase = Math.min(1, this.eggTriggerTime / 0.3);
      const radius = 30 + expandPhase * (60 + i * 3) + Math.sin(t * 2 + i) * 15;
      const x = centerX + Math.cos(angle) * radius;
      const y = centerY + Math.sin(angle) * radius;
      const size = (2 + Math.sin(t * 4 + i * 1.5) * 1) * alpha;
      const particleAlpha = alpha * (0.5 + Math.sin(t * 3 + i) * 0.3);

      ctx.globalAlpha = particleAlpha;
      ctx.fillStyle = i % 3 === 0 ? scheme.accent : (i % 3 === 1 ? scheme.secondary : scheme.primary);
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0.5, size), 0, Math.PI * 2);
      ctx.fill();
    }

    // 中央卡片式提示
    ctx.globalAlpha = alpha;
    const cardWidth = isMobile ? 260 : 320;
    const cardHeight = isMobile ? 170 : 190;
    const cardX = centerX - cardWidth / 2;
    const cardY = centerY - cardHeight / 2;

    // 卡片背景
    this.drawBrutalismRect(ctx, cardX, cardY, cardWidth, cardHeight, scheme.cardBg, {
      shadowOffset: 6,
      borderWidth: 3
    });

    // 顶部彩色条
    const barColors = [scheme.primary, scheme.secondary, scheme.accent];
    const barWidth = cardWidth / 3;
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = barColors[i];
      ctx.globalAlpha = alpha * 0.8;
      ctx.fillRect(cardX + 3 + i * barWidth, cardY + 3, barWidth, 4);
    }

    ctx.globalAlpha = alpha;

    // 标题
    ctx.fillStyle = scheme.primary;
    ctx.font = `bold ${isMobile ? 16 : 20}px "Arial Black", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('你发现了隐藏彩蛋！', centerX, cardY + cardHeight * 0.16);

    // 正文
    ctx.fillStyle = scheme.text;
    ctx.font = `${isMobile ? 11 : 13}px Arial, sans-serif`;
    ctx.fillText('感谢你花时间游玩这个小游戏', centerX, cardY + cardHeight * 0.34);

    // 开发者署名
    ctx.fillStyle = scheme.textSecondary;
    ctx.font = `${isMobile ? 10 : 12}px Arial, sans-serif`;
    ctx.fillText('—— xiangjianan', centerX, cardY + cardHeight * 0.50);

    // 奖励
    ctx.fillStyle = scheme.buttonSuccess;
    ctx.font = `bold ${isMobile ? 14 : 18}px "Arial Black", Arial, sans-serif`;
    ctx.fillText('+10,000 coins', centerX, cardY + cardHeight * 0.65);

    // 关闭按钮
    const closeBtnWidth = isMobile ? 120 : 140;
    const closeBtnHeight = isMobile ? 32 : 36;
    const closeBtnX = centerX - closeBtnWidth / 2;
    const closeBtnY = cardY + cardHeight - closeBtnHeight - 12;
    this.drawBrutalismRect(ctx, closeBtnX, closeBtnY, closeBtnWidth, closeBtnHeight, scheme.primary, {
      shadowOffset: 3,
      borderWidth: 2
    });
    this.eggCloseButton = { x: closeBtnX, y: closeBtnY, width: closeBtnWidth, height: closeBtnHeight };
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold ${isMobile ? 13 : 15}px Arial, sans-serif`;
    ctx.fillText('我知道了', centerX, closeBtnY + closeBtnHeight / 2);

    ctx.restore();
  }

  initMenu() {
    this.cancelHomePress();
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

    this.buttons = this._buildMenuButtons();
  }

  getMenuLayout() {
    const top = this.safeArea.menuButton ? this.safeArea.top + 4 : this.safeArea.top + 42;
    const available = this.height - top - this.safeArea.bottom;
    const compact = available < 580;
    const width = Math.min(this.width - (this.width < 360 ? 28 : 44), 448);
    const margin = (this.width - width) / 2;
    const switcherHeight = compact ? 46 : 52;
    const startButtonHeight = compact ? 52 : 64;
    const cardGap = compact ? 10 : 14;
    const cardHeight = Math.min(108, Math.max(46, Math.floor(available * 0.14)));
    const tipHeight = compact ? 32 : 46;
    const bottom = compact ? 29 : 48;
    const fixed = switcherHeight + tipHeight + startButtonHeight + cardGap + cardHeight * 2 + bottom;
    const titleScale = Math.min(width / 327, (available - fixed - 24) / 228);
    const space = (available - fixed - titleScale * 228) / 3;
    const titleY = top + space + titleScale * 170;
    const switcherY = titleY + titleScale * 58 + space;
    const startY = switcherY + switcherHeight + tipHeight;
    const cardRow1Y = startY + startButtonHeight + Math.min(space, 32);
    return { titleY, titleScale, switcherY, switcherHeight, margin, width,
      startY, startButtonHeight, cardRow1Y, cardGap, cardHeight, bottom };
  }

  _buildMenuButtons() {
    const { margin, width, startButtonHeight, startY, cardRow1Y, cardGap, cardHeight } = this.getMenuLayout();
    const cardWidth = (width - cardGap) / 2;
    const cards = [
      ['instructions', '游戏规则', 'book', '#E0F4FF', '#9CCCEF', () => this.onShowInstructions()],
      ['skills', '技能', 'lightning', '#E0FBEC', '#90D6B6', () => this.onOpenSkills()],
      ['scoreHistory', '历史最高分', 'star', '#F1E8FF', '#C8B1F2', () => this.onOpenScoreHistory()],
      ['achievements', '成就', 'trophy', '#FFF0D8', '#F7C391', () => this.onOpenAchievements()]
    ];
    return [{
      id: 'start', text: this.gameMode === 'memory' ? '开始接力' : '开始游戏',
      x: margin, y: startY, width, height: startButtonHeight, action: () => this.onStartGame()
    }, ...cards.map(([id, text, icon, base, edge, action], i) => ({
      id, text, icon, colors: ['#FFFFFF', base, edge], action,
      x: margin + (i % 2) * (cardWidth + cardGap), y: cardRow1Y + Math.floor(i / 2) * (cardHeight + cardGap),
      width: cardWidth, height: cardHeight
    }))];
  }

  lightenColor(color, amount) {
    const hex = color.replace('#', '');
    const r = Math.min(255, parseInt(hex.substr(0, 2), 16) + Math.floor(255 * amount));
    const g = Math.min(255, parseInt(hex.substr(2, 2), 16) + Math.floor(255 * amount));
    const b = Math.min(255, parseInt(hex.substr(4, 2), 16) + Math.floor(255 * amount));
    return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }

  initGame(memory = null) {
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
    const panel = this.getPanelLayout(this.showInstructions);
    if (this.isPointInButton(x, y, panel.button)) return panel.button;
    if (this.showSkills) {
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
    if (this.eggTriggered || this.clickedButton) return false;
    if (this.showModal) {
      const button = this.modalButtons.find(b => this.isPointInButton(x, y, b));
      this.homePress = { source: 'modal', button };
      return true;
    }
    if (this.hasForegroundPanel()) {
      if (this.showShop) return false;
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
    this.homePress = { source: 'menu', button, segment, mascot };
    this.modeSwitcher.clickedSegment = segment;
    return true;
  }

  isPressed(button) {
    return this.clickedButton === button.id ||
      (this.homePress?.button?.id === button.id && this.isPointInButton(this.mouseX, this.mouseY, button));
  }

  releaseHomePress(x, y) {
    if (!this.homePress) return false;
    const { source, button, segment, mascot } = this.homePress;
    this.cancelHomePress();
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
    if (mascot && this.isPointInButton(x, y, this.mascotBox)) {
      this.mascotWink = 1;
      this.playClickFeedback();
    }
    if ((button && this.buttons.includes(button) && this.isPointInButton(x, y, button)) ||
        (segment && this.isPointInModeSwitcher(x, y) === segment)) this.handleClick(x, y);
    return true;
  }

  cancelHomePress() {
    this.homePress = null;
    this.modeSwitcher.clickedSegment = null;
  }

  playClickFeedback(playSound = true) {
    if (this.feedbackPoint && !this.feedbackTriggered) {
      this.tapFeedback.emitContact(this.feedbackPoint, 'ui', this.clickedButton);
      this.feedbackTriggered = true;
    }
    if (playSound && this.onPlayClickSound) this.onPlayClickSound();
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
        if (this.onPlayClickSound) this.onPlayClickSound();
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

    if (this.showShop) {
      return this.handleShopClick(x, y);
    }

    if (this.showSkills) {
      return this.handleSkillsClick(x, y);
    }

    if (this.showAchievements || this.showScoreHistory || this.showInstructions) {
      const layout = this.getPanelLayout(this.showInstructions);
      if (this.showScoreHistory) {
        const tab = this.getScoreTabs(layout.x, layout.y, layout.width, layout.mobile)
          .find(item => this.isPointInButton(x, y, item));
        if (tab && this.scoreHistoryTab !== tab.id) {
          this.scoreHistoryTab = tab.id;
          this.scoreHistoryScrollOffset = 0;
          this.scoreHistoryScrollVelocity = 0;
          this.playClickFeedback();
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
        if (button.id === 'hint' && this.hintCount <= 0) return true;
        if (button.id === 'pause') {
          this.playClickFeedback();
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

  onStartGame() {
    this.currentLevel = 1;
    if (this.onGameStart) {
      const count = this.gameMode === 'memory' ? ROUND_SIZES[0] : this.levelConfig[this.currentLevel].count;
      this.onGameStart(count, this.currentLevel, this.gameMode);
    }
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
    this.gameMode = mode;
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
    const direction = this.modalTargetAnimation ? 1 : -1;
    this.modalAnimation = this.reducedMotion ? this.modalTargetAnimation :
      Math.min(1, Math.max(0, this.modalAnimation + direction * deltaTime * 5));
    if (!this.modalAnimation && !this.modalTargetAnimation) this.showModal = false;
  }

  renderModal(ctx) {
    const relay = this.modalType === 'memoryResult';
    const result = relay || this.modalType === 'gameComplete' || this.modalType === 'gameFailed';
    const won = relay ? this.memory.phase === 'won' : this.modalType === 'gameComplete';
    const reset = this.modalType === 'resetConfirm';
    const available = this.height - this.safeArea.top - this.safeArea.bottom;
    const w = Math.min(this.width - 32, 372);
    const h = Math.min(available - 24, reset ? 460 : result ? 356 : 264);
    const scale = reset ? 0 : Math.max(0, Math.min(0.9, (available - h - 24) / 136));
    const cx = this.width / 2;
    const x = cx - w / 2;
    const y = this.safeArea.top + (available + 136 * scale - h) / 2;
    const alpha = this.modalAnimation;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(49, 32, 52, 0.64)';
    ctx.fillRect(0, 0, this.width, this.height);
    if (won && !this.reducedMotion) confetti(ctx, this.width, this.height, this.modalAge);
    if (scale > 0) {
      const mood = won ? 'won' : result ? 'sad' : 'search';
      bunny(ctx, cx, y + 2 + 20 * (1 - alpha), scale, { mood, time: this.reducedMotion ? 0 : this.modalAge });
    }
    keycap(ctx, x, y, w, h, ['#FFFEF8', '#FFF1DC', '#E7BD97'], false, 28, 7);
    if (scale > 0) paws(ctx, cx, y, scale);
    if (result) {
      this.renderResult(ctx, x, y, w, h - 145, won, relay);
    } else if (reset) {
      label(ctx, '重置游戏数据', cx, y + 34, 24, '#B1274A');
      const lines = this.modalMessage.split('\n');
      const step = (h - 196) / lines.length;
      lines.forEach((line, i) => label(ctx, line, cx, y + 65 + i * step, 15, '#573E48', w - 36));
    } else {
      label(ctx, this.modalTitle, cx, y + 49, 28, '#52394A', w - 38, 900);
      label(ctx, this.modalMessage, cx, y + 87, 16, '#815337', w - 36, 500);
    }
    this.renderModalButtons(ctx, x + 20, y + h - 135, w - 40);
    ctx.restore();
  }

  renderResult(ctx, x, y, w, height, won, relay) {
    const cx = this.width / 2;
    const { found, total, time, result, maxCombo, errors } = relay
      ? { found: this.memory.found, total: RELAY_TOTAL, time: this.memory.elapsed, result: this.memoryResult }
      : this.roundStats;
    const { currentBest, previousBest, isNewHighScore } = result;
    const record = isNewHighScore && previousBest;
    let headline = won ? (this.currentLevel === 1 ? '第一关通过！' : '百格通关！') : '时间到啦';
    if (relay) {
      headline = won ? (this.memory.perfectRounds === ROUND_SIZES.length ? '全对通关！' : '接力成功！')
        : '闯到第 ' + this.memory.round + ' 轮';
    }
    const color = relay ? '#7141BA' : won ? '#09765D' : '#A94247';
    ctx.save();
    ctx.lineJoin = 'round';
    if (won || record) {
      for (const d of [-1, 1]) star(ctx, cx + d * Math.min(w * 0.37, 112), y + 36, 11, '#FFD943', '#ED9518', 2);
    }
    label(ctx, headline, cx, y + 37, 27, color, w * 0.67, 900);
    const detail = relay ? '记忆接力  ·  全对 ' + this.memory.perfectRounds + ' 轮'
      : (errors ? '点错 ' + errors + ' 次' : '零失误') + '  ·  最高 ' + maxCombo + ' 连击';
    label(ctx, detail, cx, y + 71, 15, '#7B5861', w - 44, 600);

    const panelY = y + height * 0.43;
    const half = w / 2 - 20;
    pill(ctx, x + 20, panelY, 2 * half, 76, 17, '#FFFFFF', '#F0DCC0', 1.5);
    pill(ctx, cx - 1, panelY + 15, 2, 46, 1, '#F7E8D5');
    const cells = [['找到数字', found + ' / ' + total], ['用时', time.toFixed(2) + ' 秒']];
    cells.forEach(([key, value], i) => {
      const mid = cx + (i - 0.5) * half;
      label(ctx, key, mid, panelY + 21, 14, '#815D56', half - 12, 500);
      label(ctx, value, mid, panelY + 51, 23, '#52394A', half - 12, 900);
    });
    let note = '个人最佳  ' + currentBest.score + ' 个  ·  ' + currentBest.timeSpent.toFixed(2) + ' 秒';
    if (!previousBest) {
      note = won ? '首局就通关！' : '下一局，试试找到第 ' + (found + 1) + ' 个';
    } else if (record) {
      const improvement = previousBest.score === found
        ? '快了 ' + (previousBest.timeSpent - currentBest.timeSpent).toFixed(2) + ' 秒'
        : '多找到 ' + (found - previousBest.score) + ' 个';
      note = '新纪录！' + improvement;
    }
    label(ctx, note, cx, y + height - 17, 15, record ? '#B44A0D' : '#8A542C', w - 36);
    ctx.restore();
  }

  renderModalButtons(ctx, x, y, width) {
    const split = this.modalButtons.length === 3;
    this.modalButtons.forEach((button, index) => {
      const primary = index === 0;
      const danger = button.id === 'confirm';
      const w = !primary && split ? (width - 10) / 2 : width;
      const left = index === 2 ? x + w + 10 : x;
      const top = primary ? y : y + 62;
      const h = primary ? 50 : 47;
      Object.assign(button, { x: left, y: top, width: w, height: h });
      const colors = danger ? ['#FC7487', '#EE3861', '#BA294B'] : primary ? orange : ivory;
      const cy = keycap(ctx, left, top, w, h, colors, this.isPressed(button), 17);
      const text = primary && button.id === 'nextLevel' ? '下一关  ·  找 100' : button.text;
      label(ctx, text, left + w / 2, cy + 1, primary ? 19 : 16, primary || danger ? 'white' : '#704947', w - 14);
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

  renderContent(ctx, gameState, currentNumber, totalNumbers, timeLeft = 5.0, deltaTime = 0.016) {
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    this.gameState = gameState;
    
    this.updateEffects(deltaTime);
    if (gameState === 'playing' && !this.isPaused) {
      const changed = currentNumber !== this.lastNumber;
      this.targetPulse = changed && !this.reducedMotion ? 1 : Math.max(0, this.targetPulse - deltaTime * 5);
      this.lastNumber = currentNumber;
      const progress = Math.min(1, (currentNumber - 1) / totalNumbers);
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

    if (gameState === 'menu') {
      this.renderMenu(ctx);
      if (this.showShop) this.renderShop(ctx);
      else if (this.showSkills) this.renderSkills(ctx);
      else if (this.showAchievements) this.renderAchievements(ctx);
      else if (this.showScoreHistory) this.renderScoreHistory(ctx);
      else if (this.showInstructions) this.renderInstructions(ctx);
      else this.renderButtons(ctx);
    } else {
      this.hoveredButton = null;
      this.renderGameUI(ctx, currentNumber, totalNumbers, timeLeft);
    }
    this.renderEffects(ctx);
    this.renderCoinFlyAnimations(ctx);
    this.renderAchievementNotifications(ctx);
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
    const { titleY, titleScale, switcherY, switcherHeight, margin, width, startY, bottom } = this.getMenuLayout();
    const cx = this.width / 2;
    const mode = MODES.find(m => m.id === this.gameMode);
    backdrop(ctx, this.width, this.height);
    ctx.save();
    ctx.globalAlpha = Math.min(1, this.menuAnimation * 2);
    const time = this.reducedMotion ? 0 : this.shimmerTime;
    title(ctx, cx, titleY, titleScale, time, this.reducedMotion ? 0 : this.mascotWink, (this.modePosition - 1) * 1.6);
    this.mascotBox = { x: cx - 64 * titleScale, y: titleY - 163 * titleScale,
      width: 128 * titleScale, height: 130 * titleScale };
    this.drawModeSwitcher(ctx, margin, switcherY, width, switcherHeight);
    if (!this.achievementNotifications.length || this.hasForegroundPanel()) {
      label(ctx, mode.tip, cx, (switcherY + switcherHeight + startY) / 2, width < 320 ? 13 : 14,
        '#815337', width - 8, 600);
    }
    this.renderCoinsDisplay(ctx);
    label(ctx, 'Inspired by xiangjianan  ·  100% AI Developed', cx,
      this.height - this.safeArea.bottom - bottom / 2, 10, '#95684C', width, 500);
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
  }

  renderHeader(ctx, headerHeight, isMobile, timeLeft) {
    const narrow = this.width < 360;
    const margin = narrow ? 10 : isMobile ? 14 : 24;
    const size = isMobile ? 44 : 52;
    const y = (this.safeArea.top + headerHeight) / 2;
    this.headerButtons = ['menu', 'refresh'].map((id, i) => ({
      id, x: margin + i * (size + 8), y: y - size / 2, width: size, height: size,
      action: i ? this.onRefreshGame : this.onBackToMenu
    }));
    for (const b of this.headerButtons) {
      const cy = keycap(ctx, b.x, b.y, size, size, ivory, this.isPressed(b), 15);
      icon(ctx, b.id, b.x + size / 2, cy, size * 0.68);
    }
    const coinW = narrow ? 72 : isMobile ? 86 : 100;
    const coinX = this.width - margin - coinW;
    this.coinTarget = { x: coinX + 17, y };
    const left = margin + size * 2 + 16;
    const w = Math.min(isMobile ? 140 : 186, coinX - left - 8);
    const cx = Math.min(coinX - 8 - w / 2, Math.max(left + w / 2, this.width / 2));
    const pause = { id: 'pause', x: cx - w / 2, y: y - size / 2, width: w, height: size };
    this.headerButtons.push(pause);
    const timed = this.gameMode === 'timed';
    const colors = this.memory ? MODES[2].colors : !timed || timeLeft > 10 ? MODES[1].colors
      : timeLeft > 5 ? orange : ['#FF8282', '#F63658', '#C92449'];
    const cy = keycap(ctx, pause.x, pause.y, w, size, colors, this.isPressed(pause), 16);
    for (const dx of [11, 18]) pill(ctx, pause.x + dx, cy - 7, 4, 14, 2, 'white');
    if (this.memory) {
      const { round, hearts } = this.memory;
      label(ctx, '第 ' + round + ' / ' + ROUND_SIZES.length + ' 轮', cx + 10, cy - 4, isMobile ? 16 : 19, 'white', w - 34);
      const step = Math.min(15, (w - 34) / ROUND_SIZES.length);
      ROUND_SIZES.forEach((_, i) => {
        const x = cx + 10 + (i - ROUND_SIZES.length / 2) * step;
        pill(ctx, x + 1, cy + 8, step - 2, 4, 2, i < round ? '#FFF3A6' : '#FFFFFF4D');
      });
      for (let i = 0; i < MAX_HEARTS; i++) {
        const spacing = coinW / MAX_HEARTS;
        const pulse = (i === hearts || i === hearts - 1) ? this.heartPulse : 0;
        icon(ctx, 'heart', coinX + spacing * (i + 0.5), y, spacing * (1 + pulse * 0.18), i < hearts ? '#FF5076' : '#E4D7DE');
      }
      return;
    }
    const text = timed ? Math.max(timeLeft, 0).toFixed(1) + 's' : this.levelConfig[this.currentLevel].name;
    const font = timed ? Math.min(w * 0.20, 27) : isMobile ? 18 : 21;
    label(ctx, text, cx + 10, cy + 1, font, 'white', w - 36, 900);
    const drop = this.rewardNotifications[0];
    if (drop) {
      const { type, amount } = drop.reward;
      pill(ctx, coinX, y - 17, coinW, 34, 17, '#FFF3BD', '#E7AC40', 1.5);
      icon(ctx, type === 'time' ? 'timed' : type, coinX + 17, y, 24, '#A76606');
      label(ctx, '+' + amount + (type === 'time' ? '秒' : ''), coinX + coinW / 2 + 12, y, 15, '#7D410E', coinW - 37);
    } else this.drawCoins(ctx, coinX, y, coinW);
  }

  renderMemoryFooter(ctx, y, target) {
    const { phase, size, remaining, healed, clean } = this.memory;
    const cx = this.width / 2;
    if (phase === 'recall') {
      const step = Math.min(31, (this.width - 108) / size);
      const start = cx - (size * step + 84) / 2;
      this.renderTarget(ctx, start, y, 72, '找 ' + target, MODES[2].colors);
      for (let n = 1; n <= size; n++) {
        const x = start + 84 + (n - 0.5) * step;
        const color = n < target ? '#0DA886' : n === target ? MEMORY_COVER.ink : MEMORY_COVER.cell;
        const r = (step - (n === target ? 1 : 4)) / 2;
        oval(ctx, x, y, r, r, color, n === target ? '#4A28A4' : '#FFFFFF');
        label(ctx, n < target ? '✓' : String(n), x, y + 0.5, 13, n <= target ? 'white' : MEMORY_COVER.ink);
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
        bunny(ctx, 0, -22, 0.72, { mood: 'won' });
        keycap(ctx, -112, -24, 224, 60, ivory, false, 24);
        paws(ctx, 0, -24, 0.72);
        label(ctx, healed ? '全对！补回一颗心' : clean ? '全对！' : '过关！', 0, 6, 21, color);
        ctx.restore();
      }
    }
    const w = Math.min(this.width - 24, 368);
    pill(ctx, cx - w / 2, y - 21, w, 42, 18, '#FFFDF8', '#EDD3BE', 1.5);
    icon(ctx, phase === 'reveal' ? 'timed' : 'memory', cx - w / 2 + 24, y, 24, color);
    label(ctx, message, cx + 13, y, this.width < 360 ? 15 : 17, color, w - 60);
  }

  renderTarget(ctx, x, y, width, text, colors) {
    const cy = keycap(ctx, x, y - 21, width, 44, colors, false, 16);
    const lift = Math.sin(Math.PI * this.targetPulse);
    label(ctx, text, x + width / 2, cy + 1 - lift * 2, 21 + 2 * lift, 'white', width - 12, 900);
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
    const found = Math.min(totalNumbers, currentNumber - 1);
    this.renderTarget(ctx, targetX, y, targetWidth, found === totalNumbers ? '完成' : '找 ' + currentNumber, orange);

    const hint = { id: 'hint', x: margin, y: y - 22, width: 46, height: 44 };
    this.headerButtons.push(hint);
    const hasHint = this.hintCount > 0;
    const cy = keycap(ctx, hint.x, hint.y, hint.width, hint.height, hasHint ? MODES[1].colors : ivory,
      hasHint && this.isPressed(hint), 15);
    icon(ctx, 'hint', margin + 21, cy, 32 + (this.reducedMotion ? 0 : 4 * this.hintButtonAnimation));
    pill(ctx, margin + 29, y + 3, 22, 18, 9, hasHint ? '#196554' : '#695866', 'white', 1.5);
    label(ctx, String(this.hintCount), margin + 40, y + 13, 12, 'white', 18);

    const w = Math.min(388, targetX - margin - 76);
    const x = (targetX + margin + 50 - w) / 2;
    const combo = this.comboData.count >= 2 && this.gameState === 'playing';
    const status = this.milestoneFlash?.label || (found + ' / ' + totalNumbers);
    label(ctx, status, x + (combo ? 29 : w / 2), y - 10, 15, '#5A4250', combo ? 58 : w);
    if (combo) this.renderComboDisplay(ctx, x + w, y - 10, w - 62);
    const fill = Math.min(w, w * this.displayProgress);
    pill(ctx, x, y + 8, w, 10, 5, '#EADCCD', '#FFFFFF', 1.5);
    if (fill > 0) {
      pill(ctx, x, y + 8, fill, 10, 5, '#FF922B');
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = '#FFCE67';
      ctx.lineWidth = 5;
      ctx.beginPath();
      for (let i = 0; i < fill + 10; i += 12) {
        ctx.moveTo(x + i, y + 8);
        ctx.lineTo(x + i - 6, y + 18);
      }
      ctx.stroke();
      ctx.restore();
    }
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
    const buttonWidth = mobile ? 180 : 220;
    const button = {
      id: short ? 'instructions_ok' : 'panel_close',
      x: (this.width - buttonWidth) / 2, y: y + height - (mobile ? 70 : 80),
      width: buttonWidth, height: mobile ? 48 : 56
    };
    return { x, y, width, height, button, mobile };
  }

  drawPanel(ctx, layout, name, symbol) {
    const { x, y, width, height, button, mobile } = layout;
    ctx.fillStyle = 'rgba(54, 35, 55, 0.60)';
    ctx.fillRect(0, 0, this.width, this.height);
    keycap(ctx, x, y, width, height, ['#FFFEF8', '#FFF1E2', '#DEB58F'], false, 26, 6);
    const cx = this.width / 2;
    const size = mobile ? 24 : 28;
    const ty = y + (mobile ? 35 : 43);
    icon(ctx, symbol, cx - name.length * size / 2 + 1, ty, 37);
    label(ctx, name, cx + 22, ty, size, '#503B4D', width - 70, 900);
    const cy = keycap(ctx, button.x, button.y, button.width, button.height, orange, this.isPressed(button), 20);
    label(ctx, button.id === 'instructions_ok' ? '知道了' : '返回', cx, cy + 1, 18, 'white');
  }

  getInstructionsLayout() {
    return this.getPanelLayout(true);
  }

  renderInstructions(ctx) {
    const layout = this.getInstructionsLayout();
    const { x, y, width, button } = layout;
    this.drawPanel(ctx, layout, '游戏规则', 'book');
    const cx = this.width / 2;
    const step = (button.y - y - 68) / 15;
    const size = Math.min(15, Math.floor((width - 45) / 19), step * 0.74);
    label(ctx, '从 1 开始，按顺序点数字', cx, y + 67, 16, '#724B40', width - 24);
    const lines = [
      ['开局 10 秒，点对加时，点错扣时。', '2 秒内接着点对，就能连击。'],
      ['不限时，慢慢找。卡住就点小灯泡。'],
      ['记住位置，点 1 盖牌，再按顺序找。', '点错扣一颗心，可以再看 1.5 秒。', '每轮多一个数，全对补一颗心。', '从 4 个找到 10 个，闯过 7 轮就赢。']
    ];
    let top = y + 67 + step * 0.9;
    const left = x + 15;
    MODES.forEach((mode, i) => {
      const height = (lines[i].length + 1.6) * step;
      pill(ctx, left, top, width - 30, height, 14, '#FFFFFF', mode.colors[0], 1.2);
      icon(ctx, mode.id, left + 20, top + step * 0.9, 20, mode.colors[2]);
      label(ctx, mode.label, left + 69, top + step * 0.92, 16, '#553A43');
      ctx.fillStyle = '#674F56';
      ctx.font = '500 ' + size + 'px Arial, sans-serif';
      ctx.textAlign = 'left';
      lines[i].forEach((line, j) => ctx.fillText(line, left + 12, top + (j + 2) * step, width - 54));
      top += height + 0.43 * step;
    });
  }

  renderAchievements(ctx) {
    const panel = this.getPanelLayout();
    this.drawPanel(ctx, panel, '成就', 'trophy');
    this.renderAchievementsList(ctx, panel.x, panel.y, panel.width, panel.height, panel.mobile);
  }

  renderAchievementsList(ctx, modalX, modalY, modalWidth, modalHeight, isMobile) {
    const achievements = this.achievementsData;
    const badges = { speed: 'timed', combo: 'lightning', mode: 'untimed', persistence: 'heart', beginner: 'book' };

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
      pill(ctx, itemX, itemY, itemWidth, itemHeight, 16, unlocked ? '#E4FCF1' : '#FFFFFF', unlocked ? '#7AD0AE' : '#F0D8BF');
      oval(ctx, itemX + 27, cy, 19, 19, unlocked ? '#FFF2BC' : '#F5ECFF');
      if (isHidden) label(ctx, '?', itemX + 27, cy, 22, MEMORY_COVER.ink);
      else {
        const badge = badges[achievement.category] || 'star';
        icon(ctx, unlocked ? 'trophy' : badge, itemX + 27, cy, 30, badge === 'heart' ? '#FF617C' : MEMORY_COVER.ink);
      }
      const status = unlocked ? (achievement.reward ? '+' + achievement.reward.amount + ' 金币' : '已解锁')
        : isHidden || !achievement.target ? '' : achievement.progress + '/' + achievement.target;
      label(ctx, status, left + rowWidth - 33, cy - 15, 12, '#11745A', 66);
      ctx.textAlign = 'left';
      ctx.font = 'bold 16px Arial, sans-serif';
      ctx.fillStyle = '#513948';
      ctx.fillText(isHidden ? '神秘成就' : achievement.name, left, cy - 15, rowWidth - 72);
      ctx.font = '13px Arial, sans-serif';
      ctx.fillStyle = '#725764';
      ctx.fillText(isHidden ? '完成神秘挑战解锁' : achievement.description, left, cy + 6, rowWidth);
      pill(ctx, left, cy + 20, rowWidth, 5, 2.5, '#F2E7DC');
      if (progress || unlocked) pill(ctx, left, cy + 20, rowWidth * (unlocked ? 1 : progress), 5, 2.5, '#14B28E');
    });

    ctx.restore();

    const unlockedCount = achievements.filter(a => a.unlocked).length;
    const totalCount = achievements.length;
    label(ctx, '已解锁  ' + unlockedCount + ' / ' + totalCount, this.width / 2,
      modalY + (isMobile ? 68 : 85), 15, '#77525B');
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
    this.drawPanel(ctx, panel, '历史最高分', 'star');
    this.drawScoreHistoryTabs(ctx, x, y, width, mobile);
    this.renderScoreHistoryList(ctx, x, y, width, height, mobile);
  }

  getScoreTabs(modalX, modalY, modalWidth, isMobile) {
    const margin = isMobile ? 12 : 20;
    const gap = isMobile ? 8 : 12;
    const tabs = [
      { id: 1, label: '第一关' },
      { id: 2, label: '第二关' },
      { id: 'memory', label: '记忆接力' }
    ];
    const width = (modalWidth - 2 * margin - (tabs.length - 1) * gap) / tabs.length;
    return tabs.map((tab, i) => ({
      ...tab, x: modalX + margin + i * (width + gap), y: modalY + (isMobile ? 75 : 90),
      width, height: 44
    }));
  }

  drawScoreHistoryTabs(ctx, modalX, modalY, modalWidth, isMobile) {
    for (const tab of this.getScoreTabs(modalX, modalY, modalWidth, isMobile)) {
      const active = this.scoreHistoryTab === tab.id;
      const colors = tab.id === 'memory' ? MODES[2].colors : orange;
      const cy = keycap(ctx, tab.x, tab.y, tab.width, tab.height, active ? colors : ivory, active, 14);
      label(ctx, tab.label, tab.x + tab.width / 2, cy, isMobile ? 14 : 16, active ? 'white' : '#68475A');
    }
  }

  renderScoreHistoryList(ctx, modalX, modalY, modalWidth, modalHeight, isMobile) {
    const scheme = this.getScheme();
    const scores = this.scoreHistoryData[this.scoreHistoryTab] || [];

    const listStartY = modalY + (isMobile ? 130 : 150);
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
      icon(ctx, 'trophy', this.width / 2, cy - 30, 64);
      label(ctx, '还没有成绩', this.width / 2, cy + 28, 18, '#58394F');
      label(ctx, '完成一局，留下你的第一个纪录', this.width / 2, cy + 56, 14, '#885F60', itemWidth - 12, 500);
    }

    const medals = ['#FBBF24', '#3B82F6', '#10B981'];

    scores.forEach((score, index) => {
      const itemY = listStartY + index * (itemHeight + itemPadding) - this.scoreHistoryScrollOffset;

      if (itemY + itemHeight < listStartY || itemY > listEndY) return;

      const isTop3 = index < 3;
      const bgColor = isTop3 ? 'rgba(255, 252, 245, 0.95)' : scheme.cardBg;

      this.drawBrutalismRect(ctx, itemX, itemY, itemWidth, itemHeight, bgColor, {
        shadowOffset: isTop3 ? 4 : 2,
        borderWidth: isTop3 ? 3 : 2
      });

      // Rank number
      const rankX = itemX + (isMobile ? 14 : 18);
      const rankY = itemY + itemHeight / 2;

      if (isTop3) {
        ctx.beginPath();
        ctx.arc(rankX, rankY, isMobile ? 16 : 18, 0, Math.PI * 2);
        ctx.fillStyle = medals[index];
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
      } else {
        ctx.fillStyle = scheme.textSecondary;
      }
      ctx.font = `bold ${isMobile ? 14 : 16}px Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${index + 1}`, rankX, rankY);

      // Score
      const scoreValue = score.score !== undefined ? score.score : score.numbersFound;
      const infoX = itemX + (isMobile ? 40 : 48);
      ctx.textAlign = 'left';
      ctx.font = `${isMobile ? 16 : 18}px "Arial Black", Arial, sans-serif`;
      ctx.textBaseline = 'middle';
      const scoreLineY = itemY + (isMobile ? 20 : 22);

      // "找到 " + 数量高亮 + " 个"
      ctx.fillStyle = scheme.text;
      const foundPrefix = '找到 ';
      const foundPrefixW = ctx.measureText(foundPrefix).width;
      ctx.fillText(foundPrefix, infoX, scoreLineY);

      ctx.fillStyle = scheme.accent;
      ctx.font = `bold ${isMobile ? 18 : 20}px "Arial Black", Arial, sans-serif`;
      const scoreStr = this.scoreHistoryTab === 'memory' ? `${scoreValue}/${RELAY_TOTAL}` : `${scoreValue}`;
      const scoreW = ctx.measureText(scoreStr).width;
      ctx.fillText(scoreStr, infoX + foundPrefixW, scoreLineY);

      ctx.fillStyle = scheme.text;
      ctx.font = `${isMobile ? 16 : 18}px "Arial Black", Arial, sans-serif`;
      ctx.fillText(' 个', infoX + foundPrefixW + scoreW, scoreLineY);

      // Time spent: "用时 " + 时间高亮 + " 秒"
      const timeLineY = itemY + (isMobile ? 42 : 46);
      ctx.font = `${isMobile ? 12 : 14}px Arial, sans-serif`;
      ctx.fillStyle = scheme.textSecondary;
      const timePrefix = '用时 ';
      const timePrefixW = ctx.measureText(timePrefix).width;
      ctx.fillText(timePrefix, infoX, timeLineY);

      ctx.fillStyle = '#F97316';
      ctx.font = `bold ${isMobile ? 14 : 16}px Arial, sans-serif`;
      const timeStr = score.timeSpent.toFixed(this.scoreHistoryTab === 'memory' ? 2 : 1);
      const timeW = ctx.measureText(timeStr).width;
      ctx.fillText(timeStr, infoX + timePrefixW, timeLineY);

      ctx.fillStyle = scheme.textSecondary;
      ctx.font = `${isMobile ? 12 : 14}px Arial, sans-serif`;
      ctx.fillText(' 秒', infoX + timePrefixW + timeW, timeLineY);

      // Date
      if (score.timestamp) {
        const date = new Date(score.timestamp);
        const dateStr = `${date.getFullYear()}/${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getDate().toString().padStart(2, '0')} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
        ctx.fillStyle = scheme.textSecondary;
        ctx.font = `${isMobile ? 11 : 12}px Arial, sans-serif`;
        ctx.textAlign = 'right';
        ctx.globalAlpha = 0.6;
        ctx.fillText(dateStr, itemX + itemWidth - (isMobile ? 12 : 15), itemY + (isMobile ? 42 : 46));
        ctx.globalAlpha = 1;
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
    const showName = level && available >= 112;
    const text = count + '连击' + (showName ? ' · ' + level.name : '');
    const w = Math.min(available, showName ? 120 : 82);
    const x = right - w;
    const base = level ? '#AB4110' : '#6C419D';
    const fill = level ? '#FFDB63' : '#DECCFF';
    const rise = this.reducedMotion ? 0 : (this.comboData.scale - 1) * 5;
    pill(ctx, x, y - 12, w, 24, 12, fill, '#FFFFFF', 1.5);
    icon(ctx, 'lightning', x + 12, y - rise - 1, 17 + rise);
    label(ctx, text, x + w / 2 + 8, y - 1, 13, base, w - 28);
    if (remaining > 0) pill(ctx, x + 11, y + 7, (w - 22) * remaining, 3, 2, base);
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
      
      const delay = i * 0.08;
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

    if (this.showShop) {
      const isMobile = this.width < 768;
      const modalWidth = isMobile ? this.width - 20 : Math.min(500, this.width - 40);
      const modalHeight = isMobile ? this.height - 80 : this.height - 100;
      const modalX = (this.width - modalWidth) / 2;
      const modalY = (this.height - modalHeight) / 2;

      const closeButtonWidth = isMobile ? 180 : 220;
      const closeButtonHeight = isMobile ? 48 : 56;
      const closeButtonX = (this.width - closeButtonWidth) / 2;
      const closeButtonY = modalY + modalHeight - (isMobile ? 70 : 80);

      if (this.mouseX >= closeButtonX && this.mouseX <= closeButtonX + closeButtonWidth &&
          this.mouseY >= closeButtonY && this.mouseY <= closeButtonY + closeButtonHeight) {
        this.hoveredButton = 'shop_close';
        return;
      }

      const listStartY = modalY + (isMobile ? 90 : 110);
      const listEndY = modalY + modalHeight - (isMobile ? 120 : 140);
      const itemHeight = isMobile ? 100 : 120;
      const itemPadding = isMobile ? 12 : 15;
      const itemWidth = modalWidth - (isMobile ? 20 : 30);
      const itemX = modalX + (isMobile ? 10 : 15);

      if (this.shopProducts && this.mouseY >= listStartY && this.mouseY <= listEndY) {
        for (let i = 0; i < this.shopProducts.length; i++) {
          const product = this.shopProducts[i];
          const itemY = listStartY + i * (itemHeight + itemPadding) - this.shopScrollOffset;

          if (itemY + itemHeight < listStartY || itemY > listEndY) continue;

          const buyButtonWidth = isMobile ? 60 : 80;
          const buyButtonHeight = isMobile ? 32 : 40;
          const buyButtonX = itemX + itemWidth - buyButtonWidth - (isMobile ? 10 : 15);
          const buyButtonY = itemY + (itemHeight - buyButtonHeight) / 2;

          if (this.mouseX >= buyButtonX && this.mouseX <= buyButtonX + buyButtonWidth &&
              this.mouseY >= buyButtonY && this.mouseY <= buyButtonY + buyButtonHeight) {
            if (this.coins >= product.price) {
              this.hoveredButton = `shop_buy_${product.id}`;
              return;
            }
          }
        }
      }
      return;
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

  drawCoins(ctx, x, cy, w) {
    const bump = this.reducedMotion ? 0 : this.coinBoxBounce;
    pill(ctx, x, cy - 16, w, 34, 17, '#FFFDF6', '#EFC171', 1.5);
    icon(ctx, 'coin', x + 17, cy, 28 + bump * 3);
    label(ctx, String(this.coins), x + 31 + (w - 35) / 2, cy + 1, 16, '#784320', w - 39);
  }

  renderCoinsDisplay(ctx) {
    const menu = this.safeArea.menuButton;
    const width = 88;
    this.drawCoins(ctx, menu ? 16 : this.width - width - 16,
      menu ? menu.top + menu.height / 2 : this.safeArea.top + 30, width);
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

  renderShop(ctx) {
    const scheme = this.getScheme();
    const isMobile = this.width < 768;

    ctx.fillStyle = `rgba(0, 0, 0, 0.8)`;
    ctx.fillRect(0, 0, this.width, this.height);

    const topSafeArea = Math.max(this.safeArea.top, isMobile ? 44 : 0);
    const bottomSafeArea = Math.max(this.safeArea.bottom, isMobile ? 34 : 0);
    const modalWidth = isMobile ? this.width - 20 : Math.min(500, this.width - 40);
    const modalHeight = isMobile ? this.height - topSafeArea - bottomSafeArea - 20 : this.height - 100;
    const modalX = (this.width - modalWidth) / 2;
    const modalY = isMobile ? topSafeArea + 10 : (this.height - modalHeight) / 2;

    this.drawBrutalismRect(ctx, modalX, modalY, modalWidth, modalHeight, scheme.cardBg, {
      shadowOffset: 8,
      borderWidth: 0
    });

    const titleY = modalY + (isMobile ? 40 : 50);
    ctx.fillStyle = scheme.text;
    ctx.font = `bold ${isMobile ? 28 : 34}px "Arial Black", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('商店', this.width / 2, titleY);

    const titleWidth = ctx.measureText('商店').width;
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(this.width / 2 - titleWidth / 2 - 20, titleY + 25);
    ctx.lineTo(this.width / 2 + titleWidth / 2 + 20, titleY + 25);
    ctx.stroke();

    if (this.shopProducts) {
      this.renderShopProducts(ctx, modalX, modalY, modalWidth, modalHeight, isMobile);
    }

    const buttonWidth = isMobile ? 180 : 220;
    const buttonHeight = isMobile ? 48 : 56;
    const buttonY = modalY + modalHeight - (isMobile ? 70 : 80);

    const isHovered = this.hoveredButton === 'shop_close';
    const isClicked = this.clickedButton === 'shop_close';

    let fillColor = scheme.buttonPrimary;
    if (isHovered) {
      fillColor = this.lightenColor(scheme.buttonPrimary, 0.15);
    }

    let scale = 1;
    if (isHovered) scale = 1.02;
    if (isClicked) scale = 0.95;

    const scaledWidth = buttonWidth * scale;
    const scaledHeight = buttonHeight * scale;
    const scaledX = (this.width - scaledWidth) / 2;
    const scaledY = buttonY + (buttonHeight - scaledHeight) / 2;

    const shadowOffset = isClicked ? 2 : (isHovered ? 8 : 6);
    this.drawBrutalismRect(ctx, scaledX, scaledY, scaledWidth, scaledHeight, fillColor, {
      shadowOffset: shadowOffset,
      borderWidth: 4
    });

    ctx.fillStyle = scheme.textLight;
    ctx.font = `bold ${isMobile ? 18 : 20}px "Arial Black", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('返回', this.width / 2, scaledY + scaledHeight / 2);

    const coinsY = buttonY - (isMobile ? 20 : 25);
    ctx.fillStyle = scheme.text;
    ctx.font = `bold ${isMobile ? 16 : 18}px "Arial Black", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(`💰 金币: ${this.coins}`, this.width / 2, coinsY);
  }

  renderShopProducts(ctx, modalX, modalY, modalWidth, modalHeight, isMobile) {
    const scheme = this.getScheme();
    const products = this.shopProducts;

    if (!products || products.length === 0) return;

    const listStartY = modalY + (isMobile ? 90 : 110);
    const listEndY = modalY + modalHeight - (isMobile ? 120 : 140);
    const listHeight = listEndY - listStartY;
    const itemHeight = isMobile ? 100 : 120;
    const itemPadding = isMobile ? 12 : 15;
    const itemWidth = modalWidth - (isMobile ? 20 : 30);
    const itemX = modalX + (isMobile ? 10 : 15);

    ctx.save();
    ctx.beginPath();
    ctx.rect(modalX, listStartY, modalWidth, listHeight);
    ctx.clip();

    const totalHeight = products.length * (itemHeight + itemPadding);
    const maxScroll = Math.max(0, totalHeight - listHeight);
    this.shopScrollOffset = Math.max(0, Math.min(this.shopScrollOffset, maxScroll));

    products.forEach((product, index) => {
      const itemY = listStartY + index * (itemHeight + itemPadding) - this.shopScrollOffset;

      if (itemY + itemHeight < listStartY || itemY > listEndY) return;

      const canBuy = this.coins >= product.price;
      const bgColor = scheme.cardBg;

      this.drawBrutalismRect(ctx, itemX, itemY, itemWidth, itemHeight, bgColor, {
        shadowOffset: 2,
        borderWidth: 1
      });

      ctx.font = `bold ${isMobile ? 36 : 44}px Arial, sans-serif`;
      ctx.fillStyle = scheme.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(product.icon, itemX + (isMobile ? 12 : 15), itemY + itemHeight / 2);

      ctx.font = `bold ${isMobile ? 18 : 20}px "Arial Black", Arial, sans-serif`;
      ctx.fillText(product.name, itemX + (isMobile ? 55 : 65), itemY + (isMobile ? 25 : 30));

      ctx.font = `${isMobile ? 12 : 14}px Arial, sans-serif`;
      ctx.fillStyle = scheme.text;
      ctx.fillText(product.description, itemX + (isMobile ? 55 : 65), itemY + (isMobile ? 50 : 55));

      const priceText = `💰 ${product.price}`;
      ctx.font = `bold ${isMobile ? 14 : 16}px "Arial Black", Arial, sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(priceText, itemX + (isMobile ? 55 : 65), itemY + (isMobile ? 75 : 85));

      const buyButtonWidth = isMobile ? 60 : 80;
      const buyButtonHeight = isMobile ? 32 : 40;
      const buyButtonX = itemX + itemWidth - buyButtonWidth - (isMobile ? 10 : 15);
      const buyButtonY = itemY + (itemHeight - buyButtonHeight) / 2;

      const isBuyButtonHovered = this.hoveredButton === `shop_buy_${product.id}`;
      const isBuyButtonClicked = this.clickedButton === `shop_buy_${product.id}`;

      if (canBuy) {
        let buyButtonColor = scheme.buttonPrimary;
        if (isBuyButtonHovered) {
          buyButtonColor = this.lightenColor(scheme.buttonPrimary, 0.15);
        }

        let buyButtonScale = 1;
        if (isBuyButtonHovered) buyButtonScale = 1.02;
        if (isBuyButtonClicked) buyButtonScale = 0.95;

        const scaledBuyWidth = buyButtonWidth * buyButtonScale;
        const scaledBuyHeight = buyButtonHeight * buyButtonScale;
        const scaledBuyX = buyButtonX + (buyButtonWidth - scaledBuyWidth) / 2;
        const scaledBuyY = buyButtonY + (buyButtonHeight - scaledBuyHeight) / 2;

        const buyShadowOffset = isBuyButtonClicked ? 2 : (isBuyButtonHovered ? 6 : 4);
        this.drawBrutalismRect(ctx, scaledBuyX, scaledBuyY, scaledBuyWidth, scaledBuyHeight, buyButtonColor, {
          shadowOffset: buyShadowOffset,
          borderWidth: 1
        });

        ctx.fillStyle = scheme.textLight;
        ctx.font = `bold ${isMobile ? 14 : 16}px "Arial Black", Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('购买', scaledBuyX + scaledBuyWidth / 2, scaledBuyY + scaledBuyHeight / 2);
      } else {
        this.drawBrutalismRect(ctx, buyButtonX, buyButtonY, buyButtonWidth, buyButtonHeight, '#6B7280', {
          shadowOffset: 2,
          borderWidth: 1
        });

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `bold ${isMobile ? 12 : 14}px "Arial Black", Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('金币不足', buyButtonX + buyButtonWidth / 2, buyButtonY + buyButtonHeight / 2);
      }
    });

    ctx.restore();
  }

  // One row model drives layout, touch targets and the lower scroll limit.
  getSkillsLayout() {
    const panel = this.getPanelLayout();
    const { x, y, width, height, mobile } = panel;
    const top = y + (mobile ? 90 : 110);
    const bottom = y + height - (mobile ? 123 : 140);
    const itemHeight = mobile ? 86 : 96;
    const header = mobile ? 42 : 46;
    const titles = { time: '时间技能', combo: '连击技能', assist: '辅助技能', luck: '幸运技能', forgiveness: '容错技能' };
    const products = this.shopProducts || [];
    const sections = [
      ['一次性道具', products.filter(p => p.id !== 'reset_game'), true],
      ...Array.from(this.skillsData || [], ([category, skills]) => [titles[category] || category, skills, false]),
      ['特殊', products.filter(p => p.id === 'reset_game'), true]
    ];
    const rows = [];
    const left = x + 12;
    const w = width - 24;
    const actionWidth = mobile ? 64 : 86;
    let offset = 0;
    for (const [heading, items, product] of sections) {
      if (!items.length) continue;
      rows.push({ heading, y: top + offset - this.skillScrollOffset, h: header });
      offset += header;
      for (const item of items) {
        const rowY = top + offset - this.skillScrollOffset;
        const button = {
          id: (product ? 'shop_buy_' : 'skill_unlock_') + item.id,
          x: left + w - actionWidth - 10, y: rowY + itemHeight / 2 - 22,
          width: actionWidth, height: 44
        };
        const enabled = product ? this.coins >= item.price : item.canUnlock && !item.isUnlocked && this.coins >= (item.cost || 0);
        rows.push({ item, product, button, enabled, x: left, y: rowY, w, h: itemHeight });
        offset += itemHeight + 10;
      }
    }
    return { panel, rows, top, bottom, maxScroll: Math.max(0, offset - (bottom - top)) };
  }

  renderSkills(ctx) {
    const { panel, rows, top, bottom } = this.getSkillsLayout();
    const symbols = { time: 'timed', combo: 'lightning', forgiveness: 'heart', assist: 'memory', luck: 'star' };
    this.drawPanel(ctx, panel, '技能', 'lightning');
    this.drawCoins(ctx, this.width / 2 - 54, panel.button.y - 26, 108);
    ctx.save();
    ctx.beginPath();
    ctx.rect(panel.x, top, panel.width, bottom - top);
    ctx.clip();
    for (const row of rows) {
      const { x, y, w, h, heading, item, button, product, enabled } = row;
      if (y + h < top || y > bottom) continue;
      if (heading) {
        ctx.fillStyle = '#684556';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.font = 'bold 17px Arial, sans-serif';
        ctx.fillText(heading, panel.x + 17, y + h / 2);
        continue;
      }
      const danger = item.id === 'reset_game';
      pill(ctx, x, y, w, h, 15, item.isUnlocked ? '#E2FBEE' : '#FFFFFF', danger ? '#F5AEAE' : '#EDD5C0');
      const name = product ? (danger ? 'refresh' : 'hint') : symbols[item.category] || 'star';
      const cy = y + h / 2;
      icon(ctx, name, x + 25, cy, 33, danger || name === 'heart' ? '#E94968' : '#427AC0');
      const left = x + 47;
      const space = button.x - left - 4;
      ctx.font = 'bold 16px Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = danger ? '#B62941' : '#523944';
      ctx.fillText(item.name, left, cy - 22, space);
      ctx.font = '13px Arial, sans-serif';
      ctx.fillStyle = '#735764';
      ctx.fillText(item.description || '', left, cy + 1, space);
      icon(ctx, 'coin', left + 8, cy + 23, 17);
      ctx.font = 'bold 14px Arial, sans-serif';
      ctx.fillStyle = '#86501E';
      ctx.fillText(String(product ? item.price : item.cost), left + 21, cy + 24, space - 21);
      if (enabled) {
        const by = keycap(ctx, button.x, button.y, button.width, button.height, danger ? ivory : orange, this.isPressed(button), 13);
        label(ctx, product ? (danger ? '查看' : '购买') : '解锁', button.x + button.width / 2, by,
          15, danger ? '#AC283F' : 'white');
      } else {
        const prerequisite = item.prerequisite && this.skillsData.get(item.category)?.find(s => s.id === item.prerequisite);
        const reason = item.isUnlocked ? '已解锁' : prerequisite && !prerequisite.isUnlocked ? '需前置' : '金币不足';
        pill(ctx, button.x, cy - 15, button.width, 30, 12, item.isUnlocked ? '#CAEFDE' : '#F2EDEB');
        label(ctx, reason, button.x + button.width / 2, cy, 13, item.isUnlocked ? '#067D66' : '#745964');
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
    
    this.shopScrollOffset += deltaY;
    this.shopScrollVelocity = deltaY;
    this.shopLastScrollTime = Date.now();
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
    if (!this.showShop || !this.shopIsTouching) return;
    
    const now = Date.now();
    const deltaTime = now - this.shopLastScrollTime;
    const deltaY = this.shopLastTouchY - y;
    this.shopLastTouchY = y;
    this.shopLastScrollTime = now;
    
    const isMobile = this.width < 768;
    const topSafeArea = Math.max(this.safeArea.top, isMobile ? 44 : 0);
    const bottomSafeArea = Math.max(this.safeArea.bottom, isMobile ? 34 : 0);
    const modalHeight = isMobile ? this.height - topSafeArea - bottomSafeArea - 20 : this.height - 100;
    const modalY = isMobile ? topSafeArea + 10 : (this.height - modalHeight) / 2;
    const listStartY = modalY + (isMobile ? 90 : 110);
    const listEndY = modalY + modalHeight - (isMobile ? 120 : 140);

    if (y >= listStartY && y <= listEndY) {
      this.shopScrollOffset += deltaY;
      
      if (deltaTime > 0) {
        this.shopScrollVelocity = deltaY / deltaTime * 16;
      }
      this.shopLastScrollDelta = deltaY;
    }
  }

  handleShopTouchEnd() {
    this.shopIsTouching = false;
  }

  updateShopScrollInertia(deltaTime) {
    if (!this.showShop || this.shopIsTouching) return;
    
    if (Math.abs(this.shopScrollVelocity) > this.shopScrollMinVelocity) {
      const frames = Math.min(3, deltaTime * 60);
      this.shopScrollOffset += this.shopScrollVelocity * frames;
      this.shopScrollVelocity *= Math.pow(this.shopScrollFriction, frames);
    } else {
      this.shopScrollVelocity = 0;
    }
  }

  handleShopClick(x, y) {
    if (!this.showShop) return false;
    
    const isMobile = this.width < 768;
    const buttonWidth = isMobile ? 180 : 220;
    const buttonHeight = isMobile ? 48 : 56;
    const modalHeight = isMobile ? this.height - 80 : this.height - 100;
    const modalY = (this.height - modalHeight) / 2;
    const buttonX = (this.width - buttonWidth) / 2;
    const buttonY = modalY + modalHeight - (isMobile ? 70 : 80);

    if (x >= buttonX && x <= buttonX + buttonWidth &&
        y >= buttonY && y <= buttonY + buttonHeight) {
      this.clickedButton = 'shop_close';
      this.clickAnimation = 1;
      this.playClickFeedback();
      setTimeout(() => {
        this.clickedButton = null;
        this.clickAnimation = 0;
        this.closeShop();
        this.hoveredButton = null;
      }, 150);
      return true;
    }

    if (this.shopProducts) {
      const modalWidth = isMobile ? this.width - 20 : Math.min(500, this.width - 40);
      const modalX = (this.width - modalWidth) / 2;
      const listStartY = modalY + (isMobile ? 90 : 110);
      const listEndY = modalY + modalHeight - (isMobile ? 120 : 140);
      const itemHeight = isMobile ? 100 : 120;
      const itemPadding = isMobile ? 12 : 15;
      const itemWidth = modalWidth - (isMobile ? 20 : 30);
      const itemX = modalX + (isMobile ? 10 : 15);

      if (y >= listStartY && y <= listEndY) {
        for (let i = 0; i < this.shopProducts.length; i++) {
          const product = this.shopProducts[i];
          const itemY = listStartY + i * (itemHeight + itemPadding) - this.shopScrollOffset;

          if (itemY + itemHeight < listStartY || itemY > listEndY) continue;

          const buyButtonWidth = isMobile ? 60 : 80;
          const buyButtonHeight = isMobile ? 32 : 40;
          const buyButtonX = itemX + itemWidth - buyButtonWidth - (isMobile ? 10 : 15);
          const buyButtonY = itemY + (itemHeight - buyButtonHeight) / 2;

          if (y >= buyButtonY && y <= buyButtonY + buyButtonHeight &&
              x >= buyButtonX && x <= buyButtonX + buyButtonWidth) {
            if (this.coins >= product.price) {
              this.clickedButton = `shop_buy_${product.id}`;
              this.clickAnimation = 1;
              setTimeout(() => {
                this.clickedButton = null;
                this.clickAnimation = 0;
                if (this.onShopBuy) {
                  this.onShopBuy(product);
                }
              }, 150);
              return true;
            }
          }
        }
      }
    }

    return true;
  }

  handleSkillsClick(x, y) {
    if (!this.showSkills) return false;
    const { panel, rows, top, bottom } = this.getSkillsLayout();
    const close = this.isPointInButton(x, y, panel.button);
    const row = y >= top && y <= bottom && rows.find(r => r.enabled && this.isPointInButton(x, y, r.button));
    if (!close && !row) return true;
    this.clickedButton = close ? panel.button.id : row.button.id;
    // Skill unlocks play a single sound once the purchase result is known.
    this.playClickFeedback(close || row.product);
    setTimeout(() => {
      this.clickedButton = null;
      if (close) this.closeSkills();
      else if (row.product) this.onShopBuy?.(row.item);
      else this.onSkillUnlock?.(row.item.id);
    }, 150);
    return true;
  }
}
