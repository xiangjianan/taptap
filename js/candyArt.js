// Shared Canvas artwork. All sizes are logical pixels, including on high-DPI wx canvases.
const TAU = Math.PI * 2;
const ink = '#593749';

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

export function ramp(ctx, y, height, top, bottom) {
  const gradient = ctx.createLinearGradient(0, y, 0, y + height);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  return gradient;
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

export function star(ctx, x, y, r, fill, edge, weight = 1) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    const radius = i % 2 ? r * 0.55 : r;
    ctx.lineTo(x + radius * Math.sin(a), y - radius * Math.cos(a));
  }
  ctx.closePath();
  paint(ctx, fill, edge, weight);
}

export function label(ctx, text, x, y, size, color, maxWidth, weight = 700) {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px "Arial Rounded MT Bold", Arial, "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (maxWidth) ctx.fillText(text, x, y, maxWidth);
  else ctx.fillText(text, x, y);
}

export const orange = ['#FFAA39', '#FF6B14', '#DC480D'];
export const ivory = ['#FFFFFF', '#FFFBF3', '#EACDB7'];

// The bottom edge stays planted as the face moves down. Return the face's center Y.
export function keycap(ctx, x, y, w, h, colors, pressed = false, radius = 17, depth = 4) {
  const down = pressed ? depth * 0.8 : 0;
  const [light, base, lip] = colors;
  const face = h - depth;
  const top = y + down;
  pill(ctx, x, y + depth + 3, w, face, radius, 'rgba(118,62,28,0.085)');
  pill(ctx, x, y + depth, w, face, radius, lip, lip, 1.5);
  pill(ctx, x, top, w, face, radius, ramp(ctx, top, face, light, base), lip, 1.5);
  pill(ctx, x + 1.6, top + 1.6, w - 3.2, face - 3.2, radius - 1.6, null, '#FFFFFF66', 1.6);
  return top + face / 2;
}

// Icons use a 48-unit square centered at the origin.
export function icon(ctx, name, x, y, size, color = '#5A4250') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 48, size / 48);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  switch (name) {
    case 'play':
      path(ctx, [-10, -15, 15, 0, -10, 15], color, color, 7);
      break;
    case 'menu':
      path(ctx, [1, -14, -14, 0, 1, 14], null, color, 6);
      path(ctx, [-12, 0, 15, 0], null, color, 6);
      break;
    case 'refresh':
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0.16, 5.39);
      paint(ctx, null, color, 5.5);
      path(ctx, [12, -19, 12, -7, 0, -7], null, color, 5.5);
      break;
    case 'timed':
      oval(ctx, 0, 1, 17, 17, null, color, 4.5);
      path(ctx, [0, -9, 0, 1, 8, 6], null, color, 4.5);
      break;
    case 'untimed':
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-25, -36, -25, 36, 0, 0);
      ctx.bezierCurveTo(25, -36, 25, 36, 0, 0);
      paint(ctx, null, color, 5.5);
      break;
    case 'memory':
      ctx.beginPath();
      ctx.moveTo(-21, 0);
      ctx.quadraticCurveTo(0, -27, 21, 0);
      ctx.quadraticCurveTo(0, 27, -21, 0);
      paint(ctx, null, color, 4.5);
      oval(ctx, 0, 0, 6.5, 6.5, color);
      break;
    case 'book':
      ctx.rotate(-0.16);
      pill(ctx, -17, -18, 34, 39, 6, '#3386E8', '#2857A6', 2);
      pill(ctx, -15, 11, 30, 8, 4, '#FFF5D6', '#2857A6', 1.6);
      pill(ctx, -17, -21, 34, 34, 5, ramp(ctx, -21, 34, '#82DFFF', '#3998FF'), '#2857A6', 2);
      path(ctx, [-10, -19, -10, 11], null, '#2074D7', 2);
      path(ctx, [-6, -12, 11, -12], null, 'white', 3);
      path(ctx, [-6, -6, 6, -6], null, 'white', 3);
      path(ctx, [3, 13, 10, 13, 10, 23, 6.5, 20, 3, 23], '#FF617D', '#BA3D60', 1);
      break;
    case 'lightning':
      ctx.rotate(0.12);
      path(ctx, [0, -21, 14, -21, 6, -5, 18, -5, -6, 22, -3, 4, -16, 4], '#13B891', '#128377', 4);
      path(ctx, [0, -22, 14, -22, 5, -6, 18, -6, -6, 19, -3, 2, -16, 2],
        ramp(ctx, -22, 40, '#B9FF70', '#20E0A9'), '#128377', 2);
      path(ctx, [-8, -3, 2, -17, 7, -17], null, '#F6FFCB', 2.6);
      break;
    case 'star':
      path(ctx, [-10, 5, -14, 21, -5, 18, 0, 23, 5, 18, 14, 21, 10, 5], '#FF748A', '#CA426B', 2);
      oval(ctx, 0, -4, 18, 18, '#BD91FF', '#7045C1', 2.5);
      oval(ctx, 0, -4, 13.8, 13.8, ramp(ctx, -18, 28, '#9867F3', '#7245D6'), '#E6D5FF', 1.8);
      star(ctx, 0, -3, 10.5, '#FFDF55', '#FFF6B3', 1.6);
      break;
    case 'trophy':
      for (const side of [-1, 1]) pill(ctx, 13 * side - 8, -14, 16, 16, 7, '#FFF7DC', '#E5860D', 3);
      pill(ctx, -4, 4, 8, 12, 3, '#FFA820', '#D57012', 2);
      pill(ctx, -14, -20, 28, 29, 13, ramp(ctx, -18, 27, '#FFE667', '#FFA11C'), '#D57012', 2);
      pill(ctx, -16, -21, 32, 6, 3, '#FFE85D', '#D57012', 2);
      star(ctx, 0, -5, 8, '#FFFCE0', '#ED8312');
      pill(ctx, -12, 14, 24, 7, 3, '#986258', '#6E3F40', 2);
      pill(ctx, -5, 15, 10, 4, 1, '#FFDB48');
      break;
    case 'coin':
      oval(ctx, 0, 2, 21, 21, '#F59D09', '#E17B06', 2);
      oval(ctx, 0, -1, 21, 21, '#FFEC6C', '#F5A413', 2);
      oval(ctx, 0, -1, 16, 16, ramp(ctx, -18, 34, '#FFAE12', '#FFD642'), '#EA8F0C', 2);
      star(ctx, 0, -1, 11, '#FFF6A2', '#FFF9C0', 1.5);
      break;
    case 'hint':
      pill(ctx, -7, 10, 14, 11, 5, '#7D82C8', '#464989', 2);
      oval(ctx, 0, -6, 16, 16, ramp(ctx, -20, 30, '#FFF77A', '#FFBD21'), '#CC710D', 2);
      path(ctx, [-5, -4, 0, 2, 5, -4, 0, 2, 0, 9], null, '#EB8813', 2.6);
      curve(ctx, -10, -7, -10, -14, -4, -15, '#FFFFEA', 3);
      pill(ctx, -8, 8, 16, 6, 3, '#D0DDFF', '#464989', 2);
      break;
    case 'heart':
      ctx.beginPath();
      ctx.moveTo(0, 18);
      ctx.bezierCurveTo(-42, -9, -12, -30, 0, -13);
      ctx.bezierCurveTo(12, -30, 42, -9, 0, 18);
      paint(ctx, color, '#A94D7655', 2);
      curve(ctx, -14, -7, -13, -12, -8, -12, '#FFFFFFAF', 4);
      break;
  }
  ctx.restore();
}

// The two paws straddle the upper edge of the title or the result sheet.
export function bunny(ctx, x, y, scale, { time = 0, wink = 0, mood = 'search', look = 0 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const fur = '#FFFDF4';
  const outline = '#723F3D';
  const sad = mood === 'sad';
  const won = mood === 'won';
  const wave = Math.sin(Math.PI * wink);
  ctx.translate(0, -wave * 7);
  ctx.rotate((sad ? -0.1 : -0.04) + wave * 0.12);
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * 23, -64);
    ctx.rotate(s * (sad ? 1.17 : (s < 0 ? 0.35 : 0.22) + wave * 0.38 + 0.033 * Math.sin(time * 2.8)));
    oval(ctx, 0, -29, 16, 38, fur, outline, 3.5);
    oval(ctx, 0, -29, 8.4, 28, '#FFABB3');
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(0, -84);
  ctx.bezierCurveTo(39, -84, 54, -64, 58, -36);
  ctx.bezierCurveTo(64, 1, 29, 9, 0, 9);
  ctx.bezierCurveTo(-29, 9, -64, 1, -58, -36);
  ctx.bezierCurveTo(-54, -64, -39, -84, 0, -84);
  paint(ctx, ramp(ctx, -44, 52, fur, '#FFE1C5'), outline, 3.5);
  for (const s of [-1, 1]) {
    oval(ctx, s * 38, -25, 10, 5.8, '#FFB3AC');
    for (let i = -1; i <= 1; i++) {
      const px = s * 38 + i * 4;
      path(ctx, [px + 1, -27, px - 1, -24], null, '#F17F83', 1.6);
    }
    const ex = s * 23, ey = -41;
    if (won || (s < 0 && wink > 0.12 && wink < 0.9) || (time > 0 && time % 4.6 > 4.45)) {
      curve(ctx, ex - 7, ey, ex, ey - 10, ex + 7, ey, ink, 4);
    } else {
      const radius = !sad && s === 1 ? 10.5 : 6.2;
      oval(ctx, ex + look, ey, radius, radius + 2, '#402537');
      oval(ctx, ex + look - radius * 0.28, ey - radius * 0.43, radius * 0.36, radius * 0.36, 'white');
      oval(ctx, ex + look + 1.9, ey + 3.9, 1.5, 1.5, '#FFCA9C');
    }
    if (sad) curve(ctx, ex + s * 7, -56, ex, -55, ex - s * 4, -61, outline, 3);
  }
  if (sad) {
    curve(ctx, -6, -23, 0, -32, 6, -23, ink, 3);
    oval(ctx, 27, -26, 4, 6, '#84DCF9', '#4281BD', 1.5);
  } else {
    if (won || wave > 0.4) {
      oval(ctx, 0, -23, 6.3, 7, '#CF5469', ink, 2.5);
      oval(ctx, 0, -20, 4.1, 2, '#FFA4AB');
    }
    curve(ctx, -8, -31, -5, -24, 0, -30, ink, 3);
    curve(ctx, 0, -30, 5, -24, 8, -31, ink, 3);
  }
  if (won) {
    path(ctx, [-17, -78, -24, -103, -9, -94, 0, -111, 10, -94, 24, -103, 17, -78], '#FFD544', outline, 3);
    pill(ctx, -19, -83, 38, 8, 4, '#FFB024', outline, 2.5);
    oval(ctx, 0, -92, 4, 5, '#FF6392', '#C26042', 1.6);
  } else if (!sad) {
    const lens = 21 + wave * 2;
    path(ctx, [41, -23, 68, 5], null, ink, 15);
    path(ctx, [41, -23, 68, 5], null, '#FFA72F', 9);
    path(ctx, [50, -16, 66, 1], null, '#FFE58C', 3);
    oval(ctx, 26, -43, lens, lens, '#8DE9FF25', ink, 10);
    oval(ctx, 26, -43, lens, lens, null, '#26B3DA', 5);
    curve(ctx, 9, -51, 14, -60, 24, -60, 'white', 3.8);
    curve(ctx, 40, -37, 38, -31, 34, -29, 'white', 2.4);
  }
  ctx.restore();
}

export function paws(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  for (const s of [-1, 1]) {
    const px = s * 47;
    oval(ctx, px, 2, 14, 11, '#FFF9EA', '#723F3D', 3);
    for (const dx of [-3, 3]) pill(ctx, px + dx - 1, 6, 2, 6, 1, '#CA906A');
  }
  ctx.restore();
}

const tiles = [
  ['#68D6FF', '#3284FD', '#2550AD'], ['#FF9596', '#FF525C', '#BD3556'],
  ['#63EDBF', '#13BE9D', '#0C867F'], ['#FFE471', '#FFAE14', '#DB7508']
];

export function title(ctx, x, y, scale, time, wink, look) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const [i, [px, py, r]] of [[-113, -106, 15], [102, -126, 10], [128, -77, 14], [-78, -139, 6]].entries()) {
    ctx.save();
    ctx.translate(px, py + Math.sin(i + time * 2) * 3);
    ctx.rotate(Math.sin(i * 4 + time) * 0.3 - 0.15);
    star(ctx, 0, 0, r, '#FFD540', '#EB941B', 2.3);
    ctx.restore();
  }
  for (const [i, [px, py, angle]] of [[-146, -66, -1], [-104, -146, 0.4], [81, -92, -0.5], [146, -114, 1]].entries()) {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle + Math.sin(time * 1.5 + i) * 0.15);
    pill(ctx, -3, -7, 6, 14, 3, tiles[i % 3][1]);
    ctx.restore();
  }
  bunny(ctx, 0, -35, 1, { time, wink, look });
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.translate((i - 1.5) * 78, i === 0 || i === 3 ? 6 : -3);
    ctx.rotate([-0.145, 0.04, -0.06, 0.13][i]);
    const [top, base, lip] = tiles[i];
    pill(ctx, -42, -40, 84, 88, 23, '#F1C9A794');
    pill(ctx, -42, -43, 84, 87, 23, 'white');
    keycap(ctx, -37, -38, 74, 77, tiles[i], false, 18, 6);
    pill(ctx, -33, -34, 65, 30, 14, ramp(ctx, -34, 30, top, base + '00'));
    curve(ctx, -29, -21, -28, -30, -18, -30, '#FFFFFFCB', 4);
    const c = '数一数噻'[i];
    label(ctx, c, 0, 1, 48, lip, 63, 1000);
    ctx.strokeStyle = lip;
    ctx.lineWidth = 2.5;
    ctx.strokeText(c, 0, 1);
    label(ctx, c, 0, -2, 48, 'white', 63, 1000);
    ctx.strokeStyle = 'white';
    ctx.lineWidth = 1.4;
    ctx.strokeText(c, 0, -2);
    ctx.restore();
  }
  paws(ctx, 0, -42, 0.91);
  ctx.restore();
}

export function backdrop(ctx, w, h) {
  ctx.fillStyle = ramp(ctx, 0, h, '#FFF1CE', '#FFF9EF');
  ctx.fillRect(0, 0, w, h);
  const step = Math.max(24, Math.round(w / 22));
  ctx.fillStyle = '#E9AD5B36';
  ctx.beginPath();
  for (let y = 0; y < h; y += step) {
    for (let x = (y / step % 2) * step / 2; x < w; x += step) {
      ctx.moveTo(x + 1.4, y);
      ctx.arc(x, y, 1.4, 0, TAU);
    }
  }
  ctx.fill();
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s < 0 ? w : 0, h);
    ctx.scale(s, 1);
    const depth = Math.min(h * 0.29, 290);
    ctx.beginPath();
    ctx.moveTo(0, -depth);
    ctx.bezierCurveTo(w * 0.26, -depth, w * 0.18, -depth * 0.45, w * 0.46, -depth * 0.36);
    ctx.quadraticCurveTo(w * 0.85, -depth * 0.28, w, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    paint(ctx, s < 0 ? '#FFE4B1' : '#FFDBBD');
    ctx.restore();
  }
}

// One short shower behind the result sheet. No per-frame random positions or timers.
export function confetti(ctx, width, height, age) {
  if (age >= 2.3) return;
  const colors = ['#FFE460', '#FFA6CC', '#57EAD5', '#88CCFF', '#FF9658'];
  ctx.save();
  ctx.globalAlpha *= Math.min(1, (2.3 - age) * 2);
  for (let i = 0; i < 56; i++) {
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
