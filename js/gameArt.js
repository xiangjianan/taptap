import { COLOR_SCHEME as palette } from './constants/colors.js';

// Canvas artwork uses logical pixels, including on high-DPI WeChat canvases.
const TAU = Math.PI * 2;
const ink = palette.text;
const white = '#FFFFFF';
const lime = palette.secondary;

function paint(ctx, fill, edge, weight) {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = weight;
    ctx.stroke();
  }
}

export function pill(ctx, x, y, w, h, radius, fill, edge, weight = 1) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  paint(ctx, fill, edge, weight);
}

export function buttonFace(ctx, x, y, w, h, color, held, radius = 16) {
  pill(ctx, x, y, w, h, radius, color);
  if (held) pill(ctx, x, y, w, h, radius, 'rgba(14, 20, 55, 0.12)');
  return y + h / 2;
}

export function oval(ctx, x, y, rx, ry, fill, edge, weight = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx / ry, 1);
  ctx.beginPath();
  ctx.arc(0, 0, ry, 0, TAU);
  paint(ctx, fill, edge, weight);
  ctx.restore();
}

function path(ctx, points, fill, edge, weight) {
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  if (fill) ctx.closePath();
  paint(ctx, fill, edge, weight);
}

function curve(ctx, x, y, cx, cy, tx, ty, color, thickness) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(cx, cy, tx, ty);
  paint(ctx, null, color, thickness);
}

export function label(ctx, text, x, y, size, color, maxWidth, weight = 600) {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px "Helvetica Neue", Arial, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (maxWidth) ctx.fillText(text, x, y, maxWidth);
  else ctx.fillText(text, x, y);
}

// All interface icons use a 24-unit grid. The drawing and the touch target are independent.
export function icon(ctx, name, x, y, size, color = ink) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.lineCap = ctx.lineJoin = 'round';
  const stroke = 1.9;
  const line = (...points) => path(ctx, points, null, color, stroke);
  const dot = (px, py, r) => oval(ctx, px, py, r, r, color);
  const ring = (px, py, r) => oval(ctx, px, py, r, r, null, color, stroke);
  switch (name) {
    case 'arrow':
      line(-9, 0, 9, 0);
      line(2, -7, 9, 0, 2, 7);
      break;
    case 'lock':
      pill(ctx, -7, -1, 14, 11, 2, null, color, stroke);
      ctx.beginPath();
      ctx.arc(0, -1, 5, Math.PI, TAU);
      paint(ctx, null, color, stroke);
      dot(0, 4, 1.5);
      break;
    case 'map':
      line(-10, -6, -3, -9, 3, -6, 10, -9, 10, 6, 3, 9, -3, 6, -10, 9, -10, -6);
      line(-3, -9, -3, 6);
      line(3, -6, 3, 9);
      break;
    case 'friends':
      ring(-3, -4, 4);
      ctx.beginPath();
      ctx.arc(-3, 10, 7, Math.PI, TAU);
      paint(ctx, null, color, stroke);
      curve(ctx, 4, -8, 12, -4, 4, 0, color, stroke);
      curve(ctx, 6, 3, 11, 4, 11, 10, color, stroke);
      break;
    case 'menu':
      line(3.5, -8, -4.5, 0, 3.5, 8);
      break;
    case 'refresh':
      ctx.beginPath();
      ctx.arc(0, 0.5, 8.2, 0.12, 5.52);
      paint(ctx, null, color, stroke);
      line(7, -10, 7, -4, 1, -4);
      break;
    case 'pause':
      for (const dx of [-4, 1]) pill(ctx, dx, -6, 3, 12, 1.3, color);
      break;
    case 'timed':
      ring(0, 1.5, 8);
      line(-2, -10.2, 2, -10.2);
      line(0, 1.5, 3.6, -2);
      break;
    case 'untimed':
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-13, -19, -13, 19, 0, 0);
      ctx.bezierCurveTo(13, -19, 13, 19, 0, 0);
      paint(ctx, null, color, 2.3);
      break;
    case 'memory':
      pill(ctx, -9.5, -5.5, 14, 15.5, 3, null, color, stroke);
      ctx.beginPath();
      ctx.moveTo(-4, -9.5);
      ctx.lineTo(6.5, -9.5);
      ctx.arcTo(9.5, -9.5, 9.5, -6.5, 3);
      ctx.lineTo(9.5, 4);
      paint(ctx, null, color, stroke);
      dot(-2.5, 2.25, 2.3);
      break;
    case 'book':
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.quadraticCurveTo(-4, -9, -10, -7.5);
      ctx.lineTo(-10, 7.5);
      ctx.quadraticCurveTo(-4, 6, 0, 9);
      ctx.quadraticCurveTo(4, 6, 10, 7.5);
      ctx.lineTo(10, -7.5);
      ctx.quadraticCurveTo(4, -9, 0, -6);
      ctx.lineTo(0, 9);
      paint(ctx, null, color, stroke);
      break;
    case 'lightning':
      path(ctx, [1, -10, -8, 1.2, -1.5, 1.2, -2.5, 10, 8, -2, 1, -2, 2.5, -10], null, color, 2);
      line(1, -10, 2.5, -10);
      break;
    case 'chart':
      for (const [dx, height] of [[-7, 9], [0, 18], [7, 13]]) {
        pill(ctx, dx - 2.3, 9 - height, 4.6, height, 1.65, null, color, 1.8);
      }
      break;
    case 'trophy':
      ctx.beginPath();
      ctx.moveTo(-6, -9);
      ctx.lineTo(-6, -3);
      ctx.bezierCurveTo(-6, 6.8, 6, 6.8, 6, -3);
      ctx.lineTo(6, -9);
      ctx.closePath();
      paint(ctx, null, color, stroke);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 6, -6);
        ctx.lineTo(s * 10, -6);
        ctx.quadraticCurveTo(s * 10, 0, s * 5.8, 0);
        paint(ctx, null, color, stroke);
      }
      line(0, 4.5, 0, 9);
      line(-4.5, 9.5, 4.5, 9.5);
      break;
    case 'coin':
      oval(ctx, 0, 0, 10, 10, '#FFD550');
      ctx.rotate(0.25);
      pill(ctx, -1.7, -5.5, 3.4, 11, 1.7, '#97500A');
      break;
    case 'hint':
      ctx.beginPath();
      ctx.moveTo(-3.5, 5.5);
      ctx.bezierCurveTo(-3.5, 2, -7, 1.5, -7, -3);
      ctx.bezierCurveTo(-7, -12.4, 7, -12.4, 7, -3);
      ctx.bezierCurveTo(7, 1.5, 3.5, 2, 3.5, 5.5);
      ctx.closePath();
      paint(ctx, null, color, stroke);
      line(-2, -1.5, 0, 0.5, 2, -1.5);
      line(0, 0.5, 0, 5);
      line(-2, 9, 2, 9);
      break;
    case 'heart':
      ctx.beginPath();
      ctx.moveTo(0, 9);
      ctx.bezierCurveTo(-21, -4.5, -6, -15, 0, -6.5);
      ctx.bezierCurveTo(6, -15, 21, -4.5, 0, 9);
      paint(ctx, color);
      break;
    case 'settings': {
      ctx.beginPath();
      for (let tooth = 0; tooth < 8; tooth++) {
        for (const [offset, radius] of [[-0.25, 8], [-0.16, 10.4], [0.16, 10.4], [0.25, 8]]) {
          const angle = tooth * TAU / 8 + offset;
          ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
        }
      }
      ctx.closePath();
      paint(ctx, null, color, stroke);
      ring(0, 0, 3.4);
      break;
    }
    case 'sound':
    case 'muted':
      path(ctx, [-10, -3, -6, -3, -1, -8, -1, 8, -6, 3, -10, 3], color, color, 1.4);
      if (name === 'sound') {
        curve(ctx, 3, -4, 6, 0, 3, 4, color, stroke);
        curve(ctx, 6.5, -7.5, 12.5, 0, 6.5, 7.5, color, stroke);
      } else {
        line(4, -3, 10, 3);
        line(10, -3, 4, 3);
      }
      break;
    case 'check':
      line(-7, 0, -2, 5, 7, -5);
      break;
  }
  ctx.restore();
}

export function sparkle(ctx, x, y, r, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  for (let i = 0; i < 4; i++) {
    ctx.quadraticCurveTo(r * 0.09, -r * 0.09, r, 0);
    ctx.rotate(Math.PI / 2);
  }
  ctx.closePath();
  paint(ctx, fill);
  ctx.restore();
}

function disc(ctx, x, y, r, angle, text, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (text === '1') oval(ctx, 0, 0, r, r, color);
  else pill(ctx, -r, -r, r * 2, r * 2, r * 0.35, color);
  label(ctx, text, 0, r * 0.09, r * 1.37, ink, 0, 900);
  ctx.restore();
}

// Origin at the ledge, the visible silhouette spans roughly 170 × 200.
export function bunny(ctx, x, y, scale, { time = 0, wink = 0, mood = 'search', look = 0 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineCap = ctx.lineJoin = 'round';
  const sad = mood === 'sad';
  const won = mood === 'won';
  const jumping = Math.sin(Math.PI * wink);
  const blink = time > 0 && time % 4.9 > 4.76;
  ctx.translate(0, -jumping * 7);
  ctx.rotate((sad ? -0.13 : -0.045) + jumping * 0.1);
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * 32, -95);
    ctx.rotate(s * ((sad ? 1.08 : s === 1 ? 0.22 : 0.36) + jumping * 0.26 + Math.sin(time * 2.5 + s) * 0.03));
    const length = s === 1 ? 113 : 101;
    pill(ctx, -21, -length, 42, length + 25, 21, white);
    pill(ctx, -9, -length + 17, 18, length - 28, 9, '#FFADB5');
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(0, -132);
  ctx.bezierCurveTo(60, -132, 85, -87, 85, -35);
  ctx.bezierCurveTo(85, 12, 48, 28, 0, 28);
  ctx.bezierCurveTo(-48, 28, -85, 12, -85, -35);
  ctx.bezierCurveTo(-85, -87, -60, -132, 0, -132);
  paint(ctx, white);
  for (const s of [-1, 1]) {
    const ex = s * 31, ey = -65;
    oval(ctx, s * 54, -42, 13, 7, '#FFACB8');
    if (blink || won || (s === -1 && wink > 0.13 && wink < 0.88)) {
      curve(ctx, ex - 10, ey + 2, ex, ey - 13, ex + 10, ey + 2, ink, 5.5);
    } else {
      const big = s === 1 && !sad;
      const r = big ? 14 : 8;
      oval(ctx, ex + look, ey, r, r + 4, ink);
      oval(ctx, ex + look + r * 0.27, ey - r * 0.48, r * 0.28, r * 0.28, white);
    }
    if (sad) curve(ctx, ex - s * 8, -87, ex, -81, ex + s * 7, -81, ink, 4);
  }
  if (sad) {
    curve(ctx, -7, -37, 0, -46, 7, -37, ink, 4);
    oval(ctx, 44, -44, 5, 7, '#6199FF');
  } else {
    if (won || jumping > 0.35) {
      oval(ctx, -8, -32, 8, 10, ink);
      oval(ctx, -8, -28, 5, 4, '#FF8B95');
    }
    curve(ctx, -19, -40, -14, -32, -8, -40, ink, 3.5);
    curve(ctx, -8, -40, -3, -32, 3, -40, ink, 3.5);
  }
  if (won) {
    ctx.save();
    ctx.translate(-4, -123);
    ctx.rotate(0.09);
    path(ctx, [-27, 0, -36, -36, -15, -23, 0, -47, 15, -23, 36, -36, 27, 0], '#FFCF48', '#FFCF48', 5);
    sparkle(ctx, 0, -16, 10, white);
    ctx.restore();
  } else if (!sad) {
    ctx.translate(40 + look * 0.7, -71);
    ctx.rotate(-jumping * 0.2);
    path(ctx, [28, 28, 76, 76], null, ink, 16);
    oval(ctx, 0, 0, 37.5, 37.5, 'rgba(149, 200, 255, 0.19)', ink, 8);
    curve(ctx, -27, -13, -21, -26, -8, -29, white, 4.6);
    ctx.save();
    ctx.translate(60, 61);
    ctx.rotate(-0.74);
    pill(ctx, -21, -16, 42, 34, 17, white);
    for (const dx of [-8, 4]) pill(ctx, dx, -15, 2, 12, 1, '#D8DDEE');
    ctx.restore();
  }
  ctx.restore();
}

// Flat title art, drawn in the same coordinate space as the animated character.
export function poster(ctx, cx, baseY, scale, time, wink, look, mood = 'search', extra = 0) {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);
  ctx.lineCap = ctx.lineJoin = 'round';
  const drift = Math.sin(time * 1.9);
  const home = mood === 'search';
  if (home) {
    ctx.save();
    ctx.translate(-2, -274 - extra);
    const titleSize = scale < 0.82 ? 1.17 : 1;
    ctx.scale(titleSize, titleSize);
    ctx.rotate(-0.06);
    ctx.transform?.(1, 0, -0.095, 1, 0, 0);
    for (let i = 0; i < 4; i++) {
      const letter = '数一数噻'[i];
      const px = (i - 1.5) * 66;
      label(ctx, letter, px, 0, 64, white, 0, 900);
      ctx.lineWidth = i === 3 ? 0.85 : 1.5;
      ctx.strokeStyle = white;
      ctx.strokeText(letter, px, 0);
    }
    curve(ctx, -116, 43, -69, 32, -21, 39, lime, 5.6);
    sparkle(ctx, 147, -34, 11, lime);
    ctx.restore();
  }
  const detailColor = mood === 'sad' ? '#CDD1FF' : lime;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash?.([4, 7]);
  ctx.beginPath();
  ctx.moveTo(-212, -40);
  ctx.bezierCurveTo(-177, -134, -127, -134, -149, -85);
  ctx.bezierCurveTo(-172, -37, -64, -46, 34, -85);
  ctx.bezierCurveTo(138, -132, 129, -169, 207, -119);
  ctx.stroke();
  ctx.restore();
  if (home) {
    disc(ctx, -123, -81 + drift * 4 - extra * 0.12, 28, -0.29 + drift * 0.04, '1', lime);
    disc(ctx, 118, -139 - drift * 4 - extra * 0.4, 24, 0.28 - drift * 0.04, '2', '#FFB7CF');
  }
  sparkle(ctx, -116, -166 - drift * 3 - extra * 0.53, 15, white);
  sparkle(ctx, 137, -53 + drift * 3, 13, detailColor);
  sparkle(ctx, 153, -67 + drift * 3, 5, white);
  bunny(ctx, 0, 0, 1, { time, wink, look, mood });
  if (home) {
    path(ctx, [83, -94, 94, -104], null, lime, 4);
    path(ctx, [89, -80, 104, -82], null, lime, 4);
  }
  ctx.restore();
}

export function confetti(ctx, width, height, age) {
  if (age >= 2.3) return;
  const colors = [lime, '#FFA8CF', '#3FD6BF', '#A7B7FF', '#FF985B'];
  ctx.save();
  ctx.globalAlpha *= Math.min(1, (2.3 - age) * 2);
  for (let i = 0; i < 48; i++) {
    const t = age - (i % 11) * 0.053;
    if (t < 0) continue;
    const x = (i * 0.618 % 1) * width + Math.sin(t * 3.5 + i) * 26;
    const y = height * (t * (0.42 + (i % 7) * 0.06) + 0.14 * t * t);
    if (y > height + 10) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 5 + i);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(-3, -6, 6, 12 * Math.cos(i + 6 * t));
    ctx.restore();
  }
  ctx.restore();
}
