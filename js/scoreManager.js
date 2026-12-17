import { LEVELS } from './levels.js';
import { readStorage, writeStorage } from './storage.js';

const STORAGE_KEY = 'scoreHistory';
const MAX_SCORES_PER_LEVEL = 10;

// Leave pre-35 scores in their original mode-specific buckets for the history tab.
export function scoreKey(level, mode, archived = false) {
  if (level === 'memory' || mode === 'memory') return 'memory';
  if (archived && level !== 2) return 'legacy_' + level;
  const key = mode + '_' + level;
  return level === 2 && !archived ? key + '_' + LEVELS[1].count : key;
}

export default class ScoreManager {
  constructor() {
    this.scores = {};
    this.onHighScore = null;
    this.loadScores();
  }

  init() {
    this.loadScores();
  }

  /**
   * Record a game score and check for new high score.
   * @param {number|'memory'} level - Campaign level or the entire memory relay
   * @param {number} numbersFound - count of correctly tapped numbers
   * @param {number} timeSpent - seconds taken
   * @returns {{ isNewHighScore: boolean, previousBest: object|null, currentBest: object|null, rank: number }}
   */
  recordScore(level, numbersFound, timeSpent, mode = 'timed') {
    if (level !== 'memory' && (!LEVELS[level - 1] || !['timed', 'untimed', 'coop_timed', 'coop_untimed'].includes(mode))) {
      return { isNewHighScore: false, previousBest: null, currentBest: null, rank: -1 };
    }

    const key = scoreKey(level, mode);
    const entry = {
      score: numbersFound,
      timeSpent: Math.round(timeSpent * 100) / 100,
      timestamp: Date.now()
    };

    const previousBest = this.getHighScore(level, mode);
    const previousBestCopy = previousBest ? { ...previousBest } : null;

    const scores = this.scores[key] || [];
    scores.push(entry);
    scores.sort(ScoreManager.compareScores);
    this.scores[key] = scores.slice(0, MAX_SCORES_PER_LEVEL);

    const currentBest = this.getHighScore(level, mode);
    const isNewHighScore = ScoreManager.isBetterScore(entry, previousBestCopy);

    const rank = this.getRank(level, entry, mode);

    this.saveScores();

    const isFirstScore = previousBestCopy === null;

    if (isNewHighScore && !isFirstScore && this.onHighScore) {
      this.onHighScore(level, entry, previousBestCopy);
    }

    return { isNewHighScore, previousBest: previousBestCopy, currentBest, rank };
  }

  /**
   * Compare two scores: higher score wins; tie broken by shorter timeSpent.
   * Returns negative if a is better, positive if b is better, 0 if equal.
   */
  static compareScores(a, b) {
    const scoreA = a.score !== undefined ? a.score : a.numbersFound;
    const scoreB = b.score !== undefined ? b.score : b.numbersFound;
    if (scoreA !== scoreB) {
      return scoreB - scoreA;
    }
    return a.timeSpent - b.timeSpent;
  }

  static isBetterScore(a, b) {
    if (!b) return true;
    if (!a) return false;
    return ScoreManager.compareScores(a, b) < 0;
  }

  getHighScore(level, mode = 'timed') {
    const key = scoreKey(level, mode);
    const scores = this.scores[key];
    if (!scores || scores.length === 0) return null;
    return { ...scores[0] };
  }

  getTopScores(level, mode = 'timed') {
    const key = scoreKey(level, mode);
    const scores = this.scores[key];
    if (!scores) return [];
    return scores.map(s => ({ ...s }));
  }

  getRank(level, entry, mode = 'timed') {
    const key = scoreKey(level, mode);
    const scores = this.scores[key];
    if (!scores) return -1;
    for (let i = 0; i < scores.length; i++) {
      if (scores[i].timestamp === entry.timestamp && scores[i].score === entry.score &&
          scores[i].timeSpent === entry.timeSpent) {
        return i + 1;
      }
    }
    return -1;
  }

  saveScores() {
    writeStorage(STORAGE_KEY, this.scores);
  }

  loadScores() {
    this.scores = {};
    const saved = readStorage(STORAGE_KEY, {});
    for (const [key, scores] of Object.entries(saved)) {
      if (!Array.isArray(scores)) continue;
      const dest = key === '1' ? 'legacy_1' : key === '2' ? 'legacy_3' : key;
      this.scores[dest] = scores.filter(s => Number.isFinite(s?.timeSpent) && Number.isFinite(s.score ?? s.numbersFound))
        .map(s => ({ ...s, score: s.score ?? s.numbersFound }));
    }
  }

  reset() {
    this.scores = {};
    this.saveScores();
  }
}
