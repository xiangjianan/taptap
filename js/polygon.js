import { getColorScheme, MEMORY_COVER } from './constants/colors.js';
import { prefersReducedMotion } from './visualTheme.js';

// 缓存颜色方案，避免每帧重复计算
let cachedScheme = null;
let cachedStateColors = null;

function getCachedScheme() {
  if (!cachedScheme) {
    cachedScheme = getColorScheme();
    cachedStateColors = {
      default: cachedScheme.cardBg,
      clicked: cachedScheme.buttonSuccess,
      highlighted: cachedScheme.accent,
      error: cachedScheme.danger,
      border: cachedScheme.borderSubtle,
      textClicked: cachedScheme.textLight,
      textDefault: cachedScheme.text
    };
  }
  return cachedScheme;
}

function getCachedStateColors() {
  if (!cachedStateColors) {
    getCachedScheme();
  }
  return cachedStateColors;
}

// 清除缓存（在主题切换时调用）
export function clearColorCache() {
  cachedScheme = null;
  cachedStateColors = null;
}

export default class Polygon {
  static get NUMBER_COLORS() {
    return getCachedScheme().numberColors;
  }
  
  static get STATE_COLORS() {
    return getCachedStateColors();
  }

  constructor(vertices, number, color) {
    this.reducedMotion = prefersReducedMotion();
    this.vertices = vertices;
    this.number = number;
    this.color = color;
    this.originalColor = color;
    this.isClicked = false;
    this.isHighlighted = false;
    this.isEagleEyeHighlighted = false;
    this.isError = false;
    this.errorAlpha = 0;
    this.scale = 1;
    this.targetScale = 1;
    this.shakeOffset = { x: 0, y: 0 };
    this.shakeTime = 0;
    this.successTime = 0;
    this.isHinted = false;
    this.hintPulse = 0;
    this.hintGlowIntensity = 0;
    this.eagleEyePulse = 0;
    this.eagleEyeGlowIntensity = 0;
    
    // 缓存计算结果
    this._center = null;
    this._area = null;
  }

  getCenter() {
    if (this._center) return this._center;
    // Area centroid keeps labels centered even when a corner has several short edges.
    const v = this.vertices;
    let x = 0, y = 0, area2 = 0;
    for (let i = 0; i < v.length; i++) {
      const a = v[i], b = v[(i + 1) % v.length];
      const cross = a.x * b.y - b.x * a.y;
      area2 += cross;
      x += (a.x + b.x) * cross;
      y += (a.y + b.y) * cross;
    }
    this._area = Math.abs(area2) / 2;
    this._center = area2 ? { x: x / (3 * area2), y: y / (3 * area2) } : v[0];
    return this._center;
  }

  getArea() {
    if (this._area === null) this.getCenter();
    return this._area;
  }

  // Cache the visual inset only. The complete original polygon remains tappable.
  getTile() {
    if (this._tile) return this._tile;
    const center = this.getCenter();
    const side = Math.sqrt(this.getArea());
    const compact = side < 75;
    const inset = compact ? 1.45 : 2.8;
    const radius = compact ? 5 : 13;
    const points = this.vertices.map(p => {
      const dx = center.x - p.x, dy = center.y - p.y;
      const f = Math.min(0.2, inset / Math.max(1, Math.hypot(dx, dy)));
      return { x: p.x + dx * f, y: p.y + dy * f };
    });
    const toward = (p, q) => {
      const dx = q.x - p.x, dy = q.y - p.y;
      const f = Math.min(0.46, radius / Math.max(1, Math.hypot(dx, dy)));
      return { x: p.x + dx * f, y: p.y + dy * f };
    };
    const digits = String(this.number).length;
    let fit = Math.min(48, Math.max(12, side * (digits === 1 ? 0.49 : 0.42)));
    let narrowFit = 12;
    const corners = points.map((p, i) => {
      const next = points[(i + 1) % points.length];
      const prev = points[(i + points.length - 1) % points.length];
      // Project the label's half-width and half-height onto the normal of each edge.
      const dx = next.x - p.x, dy = next.y - p.y;
      const halfWidth = Math.abs(dy) * digits;
      const halfHeight = Math.abs(dx) * 0.4;
      const span = halfWidth * 0.305 + halfHeight;
      const gap = Math.abs((center.x - p.x) * dy - (center.y - p.y) * dx);
      if (span > 0) {
        fit = Math.min(fit, gap / span);
        narrowFit = Math.min(narrowFit, gap / (halfWidth * 0.218 + halfHeight));
      }
      return { a: toward(p, prev), p, b: toward(p, next) };
    });
    // On tiny slanted cells condense the digits before reducing their height.
    const font = Math.max(10, Math.floor(Math.max(fit, narrowFit)));
    let maxWidth = font * digits * (fit < font ? 0.436 : 0.61);
    if (digits >= 3 && narrowFit < 10) maxWidth = 9;
    this._tile = { corners, compact, font, maxWidth };
    return this._tile;
  }

  traceTile(ctx) {
    const { corners } = this.getTile();
    ctx.beginPath();
    ctx.moveTo(corners[0].a.x, corners[0].a.y);
    for (const { a, p, b } of corners) {
      ctx.lineTo(a.x, a.y);
      ctx.quadraticCurveTo(p.x, p.y, b.x, b.y);
    }
    ctx.closePath();
  }

  containsPoint(point) {
    let inside = false;
    const n = this.vertices.length;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const xi = this.vertices[i].x, yi = this.vertices[i].y;
      const xj = this.vertices[j].x, yj = this.vertices[j].y;
      
      if (((yi > point.y) !== (yj > point.y)) &&
          (point.x < (xj - xi) * (point.y - yi) / (yj - yi) + xi)) {
        inside = !inside;
      }
    }
    return inside;
  }

  highlight() {
    this.isHighlighted = true;
    this.targetScale = 1.08;
  }

  resetHighlight() {
    this.isHighlighted = false;
    this.targetScale = 1;
  }

  setEagleEyeHighlight(enabled) {
    this.isEagleEyeHighlighted = enabled;
    if (enabled) {
      this.targetScale = 1.08;
      this.eagleEyePulse = 0;
      this.eagleEyeGlowIntensity = 0;
    } else {
      this.targetScale = 1;
      this.eagleEyePulse = 0;
      this.eagleEyeGlowIntensity = 0;
    }
  }

  playSuccess() {
    this.successTime = 0;
    this.isError = false;
    this.errorAlpha = 0;
    this.shakeTime = 0;
    this.shakeOffset.x = 0;
    this.shakeOffset.y = 0;
  }

  shake() {
    this.shakeTime = this.reducedMotion ? 0 : 10;
    this.isError = true;
    this.errorAlpha = 0.8;
  }

  setHintHighlight(enabled) {
    this.isHinted = enabled;
    if (enabled) {
      this.hintPulse = 0;
      this.hintGlowIntensity = 0;
    }
  }

  update(deltaTime = 1 / 60) {
    const dt = Number.isFinite(deltaTime) ? Math.max(0, deltaTime) : 0;
    this.successTime = Math.max(0, this.successTime - dt);
    this.scale += (this.targetScale - this.scale) * (1 - Math.exp(-13.4 * dt));
    
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt * 60);
      this.shakeOffset.x = this.shakeTime > 0 ? Math.sin(this.shakeTime * 2.8) * 4 * (this.shakeTime / 10) : 0;
      this.shakeOffset.y = 0;
    } else {
      this.shakeOffset.x = 0;
      this.shakeOffset.y = 0;
    }

    if (this.isError) {
      this.errorAlpha -= dt * 3;
      if (this.errorAlpha <= 0) {
        this.errorAlpha = 0;
        this.isError = false;
      }
    }

    if (this.isHinted) {
      this.hintPulse += dt * 4.8;
      this.hintGlowIntensity = 0.5 + Math.sin(this.hintPulse) * 0.5;
    } else {
      this.hintPulse = 0;
      this.hintGlowIntensity = 0;
    }

    if (this.isEagleEyeHighlighted) {
      this.eagleEyePulse += dt * 4.8;
      this.eagleEyeGlowIntensity = 0.5 + Math.sin(this.eagleEyePulse) * 0.5;
    } else {
      this.eagleEyePulse = 0;
      this.eagleEyeGlowIntensity = 0;
    }
  }

  getTransform() {
    const center = this.getCenter();
    return {
      x: center.x + this.shakeOffset.x,
      y: center.y + this.shakeOffset.y,
      scale: this.scale
    };
  }

  getEdgeBulge() {
    return 0;
  }

  traceShape(ctx) {
    ctx.beginPath();
    ctx.moveTo(this.vertices[0].x, this.vertices[0].y);
    for (let i = 1; i < this.vertices.length; i++) ctx.lineTo(this.vertices[i].x, this.vertices[i].y);
    ctx.closePath();
  }

  renderShape(ctx, appearance = null) {
    const scheme = getCachedScheme();
    const stateColors = cachedStateColors;
    
    const center = this.getCenter();
    const transformX = center.x + this.shakeOffset.x;
    const transformY = center.y + this.shakeOffset.y;
    
    ctx.save();
    ctx.translate(transformX, transformY);
    const scale = this.reducedMotion ? 1 : this.scale;
    ctx.scale(scale, scale);
    ctx.translate(-center.x, -center.y);

    if (!appearance && this.isHinted) {
      ctx.shadowColor = scheme.accent;
      ctx.shadowBlur = 25 * this.hintGlowIntensity;
    } else if (!appearance && this.isEagleEyeHighlighted) {
      ctx.shadowColor = scheme.accent;
      ctx.shadowBlur = 25 * this.eagleEyeGlowIntensity;
    }

    const { compact } = this.getTile();
    const index = (this.number - 1) % scheme.numberColors.length;
    const edge = this.isClicked ? '#069572' : appearance ? appearance.edge : scheme.numberEdges[index];
    this.traceTile(ctx);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = edge;
    ctx.lineWidth = compact ? 2.2 : 4;
    ctx.stroke();

    let fillColor;
    if (this.isClicked) {
      fillColor = appearance ? appearance.clicked : stateColors.clicked;
    } else if (appearance) {
      fillColor = appearance.cell;
    } else if (this.isEagleEyeHighlighted) {
      fillColor = this.interpolateColor(scheme.accent, '#6EE7B7', this.eagleEyeGlowIntensity);
    } else if (this.isHinted) {
      const intensity = this.hintGlowIntensity;
      fillColor = this.interpolateColor(scheme.accent, '#6EE7B7', intensity);
    } else if (this.isHighlighted) {
      fillColor = stateColors.highlighted;
    } else {
      fillColor = scheme.numberFaces[index];
    }
    
    ctx.fillStyle = fillColor;
    ctx.fill();

    if (this.isError) {
      ctx.fillStyle = `rgba(239, 68, 68, ${this.errorAlpha})`;
      ctx.fill();
    }

    ctx.shadowBlur = 0;
    ctx.shadowColor = 'rgba(0, 0, 0, 0)';

    ctx.strokeStyle = this.isClicked ? '#FFFFFF42' : '#FFFFFFC7';
    ctx.lineWidth = compact ? 0.9 : 2;
    ctx.stroke();

    if (!appearance && this.isHinted) {
      ctx.strokeStyle = `rgba(16, 185, 129, ${0.5 + this.hintGlowIntensity * 0.5})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (!appearance && this.isEagleEyeHighlighted) {
      ctx.strokeStyle = `rgba(16, 185, 129, ${0.5 + this.eagleEyeGlowIntensity * 0.5})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    
    ctx.restore();
  }

  interpolateColor(color1, color2, factor) {
    const hex1 = color1.replace('#', '');
    const hex2 = color2.replace('#', '');
    
    const r1 = parseInt(hex1.substr(0, 2), 16);
    const g1 = parseInt(hex1.substr(2, 2), 16);
    const b1 = parseInt(hex1.substr(4, 2), 16);
    
    const r2 = parseInt(hex2.substr(0, 2), 16);
    const g2 = parseInt(hex2.substr(2, 2), 16);
    const b2 = parseInt(hex2.substr(4, 2), 16);
    
    const r = Math.round(r1 + (r2 - r1) * factor);
    const g = Math.round(g1 + (g2 - g1) * factor);
    const b = Math.round(b1 + (b2 - b1) * factor);
    
    return `rgb(${r}, ${g}, ${b})`;
  }

  // 所有盖住的格子使用同一个闭眼图案，不泄露数字的颜色或位数。
  renderCover(ctx) {
    const { x, y } = this.getCenter();
    ctx.save();
    ctx.translate(x, y);
    const scale = Math.min(1.35, Math.sqrt(this.getArea()) / 92);
    ctx.scale(scale, scale);
    ctx.strokeStyle = MEMORY_COVER.ink;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const cx = 11 * side;
      ctx.beginPath();
      ctx.moveTo(cx - 6, -3);
      ctx.quadraticCurveTo(cx, 4, cx + 6, -3);
      ctx.stroke();
      ctx.fillStyle = '#EEACD4';
      ctx.beginPath();
      ctx.arc(cx + side * 7, 5, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(-2, 4);
    ctx.quadraticCurveTo(0, 7, 2, 4);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  renderText(ctx, dense = false) {
    const { x, y } = this.getCenter();
    const tile = this.getTile();
    const font = dense ? Math.min(tile.font, 22) : tile.font;
    ctx.save();
    ctx.translate(x + this.shakeOffset.x, y + this.shakeOffset.y);
    if (!this.reducedMotion && this.scale !== 1) ctx.scale(this.scale, this.scale);
    ctx.font = '800 ' + font + 'px "Arial Rounded MT Bold", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const colors = getCachedScheme().numberColors;
    ctx.fillStyle = this.isClicked ? cachedStateColors.textClicked : colors[(this.number - 1) % colors.length];
    if (!this.isClicked && (this.isHinted || this.isEagleEyeHighlighted)) ctx.fillStyle = '#0A4038';
    ctx.fillText(String(this.number), 0, 0.04 * font, tile.maxWidth);
    ctx.restore();
  }

  render(ctx) {
    this.renderShape(ctx);
    this.renderText(ctx);
  }
}
