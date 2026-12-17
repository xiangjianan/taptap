import Polygon from './polygon.js';
import { targetNumber } from './levels.js';

// Cell indices stay fixed even when level 7 moves numbers. Only send geometry on join.
export function captureBoard(game) {
  const b = game.getBoardBounds();
  return game.polygons.map(p => p.vertices.flatMap(v => [
    Math.round(10000 * (v.x - b.x) / b.width),
    Math.round(10000 * (v.y - b.y) / b.height)
  ]));
}

export function makeCells(game, board) {
  const b = game.getBoardBounds();
  return board.map((coords, index) => {
    const points = [];
    for (let i = 0; i < coords.length; i += 2) {
      points.push({ x: b.x + coords[i] * b.width / 10000, y: b.y + coords[i + 1] * b.height / 10000 });
    }
    return new Polygon(points, index + 1, game.generator.colors[index % game.generator.colors.length]);
  });
}

export function captureRound(g) {
  const combo = g.comboManager;
  return {
    level: g.currentLevel, mode: g.gameMode, numbers: g.polygons.map(p => p.number),
    found: g.found, errors: g.errorCount, timeLeft: g.timeLeft, elapsed: g.getCompletionTime(),
    combo: combo.comboCount, maxCombo: combo.maxCombo, remaining: combo.getRemainingRatio(),
    comboCoins: g.comboCoins, comboAwards: g.comboAwards, rescues: g.rescues,
    hints: g.hintsUsed, hinted: !!g.hintedPolygon, eye: g.eye, eyeUses: g.eyeUses,
    hintDropped: g.hintDropped, shuffle: g.shuffle?.elapsed ?? null,
    status: g.gameState, paused: g.isPaused
  };
}

export function applyRound(g, s) {
  g.found = s.found;
  g.clickCount = s.found + s.errors;
  g.errorCount = s.errors;
  g.timeLeft = s.timeLeft;
  g.gameState = s.status;
  g.isPaused = s.paused;
  g.shuffle = s.shuffle === null ? null : { elapsed: s.shuffle };
  g.hintsUsed = s.hints;
  g.comboCoins = s.comboCoins;
  g.comboAwards = s.comboAwards;
  g.rescues = s.rescues;
  g.eyeUses = s.eyeUses;
  g.hintDropped = s.hintDropped;
  g.currentNumber = targetNumber(g.level, s.found, g.totalNumbers);
  const clicked = new Set();
  for (let i = 0; i < s.found; i++) clicked.add(targetNumber(g.level, i, g.totalNumbers));
  g.hintedPolygon = null;
  g.polygons.forEach((p, i) => {
    if (p.number !== s.numbers[i]) p.setNumber(s.numbers[i]);
    p.isClicked = clicked.has(p.number);
    const hinted = s.hinted && p.number === g.currentNumber;
    if (hinted) g.hintedPolygon = p;
    if (hinted !== p.isHinted) p.setHintHighlight(hinted);
  });
  const combo = g.comboManager;
  combo.comboCount = s.combo;
  combo.maxCombo = s.maxCombo;
  combo.lastComboLevel = combo.getCurrentComboLevel();
  const ms = combo.comboTimeLimit * s.remaining;
  combo.pausedRemaining = (s.paused || g.shuffle) && s.combo ? ms : null;
  combo.deadline = Date.now() + ms;
}
