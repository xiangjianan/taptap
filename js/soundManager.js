import { SAMPLE_RATE, synthesize } from './audioGenerator.js';

// Match the left-to-right order of the selector and the four home shortcuts.
const UI_SOUNDS = {
  timed: ['select', 0.85], untimed: ['select', 1.01], memory: ['select', 1.27],
  instructions: ['tap', 1], skills: ['tap', 1.12], scoreHistory: ['tap', 1.26], achievements: ['tap', 1.5],
  start: ['start'], nextLevel: ['start', 1.12], playAgain: ['start'], tryAgain: ['start'],
  refresh: ['start', 0.9], restart: ['start', 0.9], resume: ['select'],
  menu: ['back'], instructions_ok: ['back'], panel_close: ['back'], cancel: ['back'],
  pause: ['tap', 0.8], tab: ['select'], mascot: ['mascot'], soundOn: ['select', 1.15],
  hint: ['hint'], unlock: ['coin'], neutral: ['neutral']
};

const MAX_VOICES = 6;

// WeChat can invalidate a player during interruption or while changing scenes.
function stop(player) {
  try { player?.stop(); } catch (e) { /* already inactive */ }
}

function dispose(clip) {
  try { clip?.destroy(); } catch (e) { /* already released */ }
}

export default class SoundManager {
  constructor() {
    this.enabled = true;
    this.volume = 0.5;
    this.context = null;
    this.master = null;
    this.buffers = new Map();
    this.voices = new Set();
    this.sounds = {};
    this.lastCoin = -Infinity;
    this.native = false;
  }

  init() {
    if (typeof wx === 'undefined' || this.context || this.native) return;
    if (typeof wx.createWebAudioContext === 'function') {
      try {
        this.context = wx.createWebAudioContext();
        this.bufferFor('tap');
        this.bufferFor('click');
        return;
      } catch (e) {
        this.closeContext();
      }
    }
    this.initNative();
  }

  // Older WeChat players reuse one packaged clip per effect. Preload the
  // frequent controls and only allocate the less common sounds on demand.
  initNative() {
    if (typeof wx === 'undefined' || typeof wx.createInnerAudioContext !== 'function') return;
    this.native = true;
    for (const name of ['tap', 'start', 'select', 'click', 'error']) this.nativeClip(name);
  }

  nativeClip(name) {
    if (name in this.sounds) return this.sounds[name];
    let clip;
    const discard = () => {
      if (this.sounds[name] !== clip) return;
      this.sounds[name] = null;
      dispose(clip);
    };
    try {
      clip = wx.createInnerAudioContext();
      this.sounds[name] = clip;
      clip.onError?.(discard);
      clip.volume = this.volume;
      clip.src = 'audio/' + name + '.wav';
    } catch (e) {
      discard();
    }
    return this.sounds[name];
  }

  bufferFor(name) {
    if (!this.buffers.has(name)) {
      const samples = synthesize(name);
      const buffer = this.context.createBuffer(1, samples.length, SAMPLE_RATE);
      buffer.getChannelData(0).set(samples);
      this.buffers.set(name, buffer);
    }
    return this.buffers.get(name);
  }

  playBuffer(name, rate) {
    // Create / resume browser audio inside the original user gesture.
    if (!this.context && typeof window !== 'undefined') {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (Audio) this.context = new Audio({ latencyHint: 'interactive' });
    }
    const ctx = this.context;
    if (!ctx) return;
    if (!this.master) {
      this.master = ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(ctx.destination);
    }

    // A buffer can be reused. Its playback source is always one-shot.
    const source = ctx.createBufferSource();
    source.buffer = this.bufferFor(name);
    source.playbackRate.value = rate;
    source.connect(this.master);
    source.onended = () => this.voices.delete(source);
    if (this.voices.size >= MAX_VOICES) {
      const oldest = this.voices.values().next().value;
      this.voices.delete(oldest);
      stop(oldest);
    }
    source.start(0);
    this.voices.add(source);
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume?.()?.catch?.(() => {});
  }

  play(name, rate = 1) {
    if (!this.enabled || !this.volume) return;
    if (!this.native) {
      try {
        this.playBuffer(name, rate);
        return;
      } catch (e) {
        // Some WeChat builds expose a partial Web Audio implementation.
        this.closeContext();
        this.initNative();
      }
    }
    if (!this.native) return;
    const clip = this.nativeClip(name) || this.sounds.tap;
    if (!clip) return;
    if (clip.paused === false) stop(clip);
    if (clip.playbackRate !== undefined) {
      try { clip.playbackRate = rate; } catch (e) { /* use the original pitch */ }
    }
    try { clip.play(); } catch (e) { /* playback interrupted */ }
  }

  playUiClick(action) {
    const [name, rate] = UI_SOUNDS[action] || ['tap'];
    if (name === 'start' || action === 'menu') this.stopAll();
    this.play(name, rate);
  }

  playClick(comboCount = 0) {
    this.play('click', Math.min(1 + comboCount * 0.06, 2.5));
  }

  playError() { this.play('error'); }
  playRound() { this.play('round'); }
  playComplete() { this.play('complete'); }
  playFail() { this.play('fail'); }
  playEgg() { this.play('egg'); }

  playCoin() {
    // Skill bonuses, achievements and random drops may all reward the same tap.
    const now = Date.now();
    if (!this.enabled || now - this.lastCoin < 650) return;
    this.lastCoin = now;
    this.play('coin');
  }

  stopAll() {
    for (const source of this.voices) stop(source);
    this.voices.clear();
    for (const clip of Object.values(this.sounds)) stop(clip);
    this.lastCoin = -Infinity;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) this.stopAll();
  }

  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.master) this.master.gain.value = this.volume;
    for (const clip of Object.values(this.sounds)) {
      if (clip) clip.volume = this.volume;
    }
  }

  closeContext() {
    this.buffers.clear();
    this.voices.clear();
    try { this.context?.close?.()?.catch?.(() => {}); } catch (e) { /* already closed */ }
    this.context = null;
    this.master = null;
  }

  destroy() {
    this.stopAll();
    this.closeContext();
    for (const clip of Object.values(this.sounds)) dispose(clip);
    this.sounds = {};
    this.native = false;
  }
}
