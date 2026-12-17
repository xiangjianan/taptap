import { LEVELS } from './levels.js';
import { COLOR_SCHEME } from './constants/colors.js';
import { bunny, buttonFace, icon, label, oval, pill, sparkle } from './gameArt.js';

const { text: ink, textSecondary: muted, secondary: lime, background: paper } = COLOR_SCHEME;
const white = '#FFFFFF';

function star(ctx, x, y, r, color) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI * (i / 5 - 0.5);
    const d = i % 2 ? r * 0.54 : r;
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function stars(ctx, x, y, count, size) {
  for (let i = 0; i < 3; i++) {
    star(ctx, x + (i - 1) * size * 2.25, y + (i === 1 ? -2 : 0), size,
      count > i ? '#FFB51C' : '#D7DBE9');
  }
}

function face(ui, ctx, button, title, color, textColor = white) {
  const { x, y, width, height } = button;
  const cy = buttonFace(ctx, x, y, width, height, color, ui.isPressed(button), height / 2);
  label(ctx, title, x + width / 2, cy, 17, textColor, width - 16);
}

// Both painting and release hit-testing use these logical, safe-area coordinates.
export function mapLayout(ui) {
  const { width, height, safeArea, mapProgress } = ui;
  const cx = width / 2;
  const w = Math.min(456, width - 32);
  const x = cx - w / 2;
  const top = safeArea.top + 8;
  const bottom = height - safeArea.bottom - 14;
  const compact = bottom - top < 610;
  const start = top + (compact ? 90 : 116);
  const back = { id: 'mapBack', x, y: top, width: 44, height: 44 };
  const play = { id: 'mapPlay', x, y: bottom - (compact ? 48 : 56), width: w, height: compact ? 48 : 56 };
  const dy = (play.y - start - (compact ? 14 : 30)) / Math.ceil(LEVELS.length / 2);
  const radius = Math.min(37, dy * 0.30, w * 0.1);
  const nodes = LEVELS.map((level, i) => {
    const side = i % 4 === 0 || i % 4 === 3 ? -1 : 1;
    const px = cx + side * w * 0.224;
    const py = start + (Math.floor(i / 2) + 0.5) * dy - 9;
    return { id: 'level' + level.id, level, px, py, side, x: px - w * 0.2, y: py - dy / 2 + 9,
      width: w * 0.4, height: dy };
  });
  const detailHeight = Math.min(416, bottom - top);
  const box = { x, y: (bottom + top - detailHeight) / 2, width: w, height: detailHeight };
  const close = { id: 'detailClose', x: x + 20, y: box.y + detailHeight - 64, width: w - 40, height: 46 };
  const enter = { ...close, id: 'detailPlay', y: close.y - 55 };
  const invite = ui.onInvite ? { ...enter, id: 'invite', width: (enter.width - 10) / 2 } : null;
  if (invite) {
    enter.width = invite.width;
    invite.x = enter.x + enter.width + 10;
  }
  const buttons = ui.mapDetail
    ? mapProgress.canPlay(ui.mapDetail.id) ? [enter, invite, close].filter(Boolean) : [close]
    : [back, play, ...nodes];
  return { top, start, compact, cx, w, x, radius, back, play, nodes, buttons, box, enter, invite, close };
}

export function renderMap(ctx, ui) {
  const layout = mapLayout(ui);
  const { top, start, compact, cx, w, x, radius: r, back, play, nodes } = layout;
  const { mapProgress, width, height, activeMode } = ui;
  const { cleared, next } = mapProgress;
  const color = activeMode.color;
  const time = ui.reducedMotion ? 0 : ui.shimmerTime;
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, height);
  pill(ctx, 0, start - 4, width, height - start + 40, 30, paper);
  const cy = top + 22;
  oval(ctx, back.x + 22, cy, 21, 21, ui.isPressed(back) ? 'rgba(255,255,255,0.32)' : 'rgba(255,255,255,0.15)');
  icon(ctx, 'menu', back.x + 22, cy, 22, white);
  label(ctx, '闯关地图', cx, cy, 23, white, w - 155, 800);
  star(ctx, x + w - 68, cy, 11, '#FFD550');
  label(ctx, mapProgress.stars + ' / ' + LEVELS.length * 3, x + w - 27, cy, 15, white, 54);
  const progressY = top + (compact ? 60 : 73);
  label(ctx, activeMode.label, x + 32, progressY, 14, white);
  const track = w - 168;
  pill(ctx, x + 76, progressY - 4, track, 8, 4, 'rgba(255,255,255,0.26)');
  if (cleared) pill(ctx, x + 76, progressY - 4, track * cleared / LEVELS.length, 8, 4, lime);
  label(ctx, '通关 ' + cleared + ' / ' + LEVELS.length, x + w - 40, progressY, 14, white);
  ctx.lineCap = 'round';
  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[i - 1], b = nodes[i];
    const open = !!mapProgress.records[a.level.id] && mapProgress.canPlay(b.level.id);
    ctx.beginPath();
    ctx.moveTo(a.px, a.py);
    if (a.side === b.side) {
      const bend = a.px + a.side * w * 0.245;
      ctx.bezierCurveTo(bend, a.py, bend, b.py, b.px, b.py);
    } else ctx.lineTo(b.px, b.py);
    ctx.lineWidth = open ? 5 : 4;
    ctx.strokeStyle = open ? color : '#CDD2E5';
    ctx.setLineDash?.(open ? [] : [3, 9]);
    ctx.stroke();
  }
  ctx.setLineDash?.([]);
  for (const node of nodes) {
    const { px, py, side, level } = node;
    const record = mapProgress.records[level.id];
    const current = next === level.id;
    const locked = !record && !current;
    const size = r * (ui.isPressed(node) ? 0.92 : 1);
    if (current) {
      oval(ctx, px, py, r + 6, r + 6, lime);
      sparkle(ctx, px + side * 1.6 * r, py - r * 0.52, 7, '#FFAD3B');
    }
    oval(ctx, px, py, size, size, current ? color : record ? '#D6F7E8' : '#E5E8F3',
      current ? null : record ? '#50CCA0' : '#D4D8E6', 2);
    label(ctx, String(level.id).padStart(2, '0'), px, py + 1, r * 0.82,
      current ? white : record ? '#00654C' : muted, r * 1.56, 800);
    if (locked) {
      const lx = px + r * 0.79, ly = py - r * 0.62;
      oval(ctx, lx, ly, 11, 11, white);
      icon(ctx, 'lock', lx, ly, 15, muted);
    }
    if (record) {
      const size = Math.min(10, r * 0.32);
      pill(ctx, px - size * 3.7, py - r - size * 0.55, size * 7.4, size * 2.4, 12, white);
      stars(ctx, px, py - r + size * 0.65, record.stars, size);
    }
    label(ctx, level.name, px, py + r + 16, compact ? 14 : 16,
      locked ? muted : current ? color : ink, w * 0.36, current ? 800 : 600);
  }
  const target = nodes[(next || LEVELS.length) - 1];
  const origin = nodes[ui.mapFrom - 1] || target;
  const t = ui.reducedMotion || target === origin ? 1 : Math.min(1, ui.mapAge / 0.55);
  const bx = origin.px + (target.px - origin.px) * t;
  const by = origin.py + (target.py - origin.py) * t - 20 * Math.sin(Math.PI * t);
  bunny(ctx, bx - (origin.side * (1 - t) + target.side * t) * (r + 27), by + 14 - 4 * Math.abs(Math.sin(time * 3)),
    Math.min(0.26, r / 113), { time, mood: next ? 'search' : 'won' });
  face(ui, ctx, play, next ? '挑战第 ' + next + ' 关  ·  ' + target.level.name : '全部通关  ·  返回首页', color);
  if (ui.mapDetail) renderLevelDetail(ctx, ui, layout);
  ctx.restore();
}

export function renderLevelDetail(ctx, ui, { cx, box, close, enter, invite } = mapLayout(ui)) {
  const { x, y, width: w, height: h } = box;
  const { mapDetail: level, mapProgress, activeMode } = ui;
  const record = mapProgress.records[level.id];
  const open = mapProgress.canPlay(level.id);
  ctx.save();
  ctx.fillStyle = 'rgba(14, 18, 48, 0.55)';
  ctx.fillRect(0, 0, ui.width, ui.height);
  pill(ctx, x, y, w, h, 28, white);
  const line = (h - 138) / 9;
  const text = (value, row, size, color = muted) => label(ctx, value, cx, y + line * row, size, color, w - 36);
  text('第 ' + level.id + ' 关  ·  ' + activeMode.label, 1, 14, activeMode.color);
  text(level.name, 2.13, 25, ink);
  text(level.rule, 3.36, 16, ink);
  const timer = activeMode.id === 'timed' ? '点对 +' + level.bonus + ' 秒，点错 −' + level.penalty + ' 秒  ·  ' : '不限时  ·  ';
  text(timer + '提示上限 ' + level.hints + ' 次', 4.2, 13);
  pill(ctx, x + 24, y + 4.86 * line, w - 48, 1, 0, '#E4E6F1');
  if (open) {
    stars(ctx, cx, y + 5.84 * line, record?.stars || 0, 15);
    let summary = '零失误得两星，且不用提示可得三星';
    if (record?.bestTime != null) {
      summary = '最快 ' + record.bestTime.toFixed(2) + ' 秒  ·  最少失误 ' + record.errors + '  ·  ' + record.maxCombo + ' 连击';
    } else if (record?.legacyTime != null) {
      summary = (level.id === 2 ? '旧版 50 格最佳 ' : '旧版最佳 ') + record.legacyTime.toFixed(2) + ' 秒';
    }
    if (record?.coop) {
      summary = (record.bestTime != null ? '单人 ' + record.bestTime.toFixed(2) + ' 秒  ·  ' : '') +
        '双人最快 ' + record.coop.bestTime.toFixed(2) + ' 秒';
    }
    text(summary, 6.93, 14);
    text((record ? '重玩 +' + level.replay : '首通 +' + level.first) + ' 金币', 8.1, 16, '#007969');
    face(ui, ctx, enter, record ? '重新挑战' : '开始挑战', activeMode.color);
    if (invite) face(ui, ctx, invite, '邀请好友', lime, ink);
  } else {
    icon(ctx, 'lock', cx, y + 6.33 * line, 30, muted);
    text('请先通过第 ' + mapProgress.next + ' 关', 7.6, 16, ink);
    text('首通 +' + level.first + ' 金币', 8.82, 15, '#007969');
  }
  face(ui, ctx, close, ui.showMap ? '返回地图' : '返回首页', paper, ink);
  ctx.restore();
}
