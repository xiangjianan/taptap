/** Run: node test/audioFeedback.test.mjs */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SAMPLE_RATE, soundNames, synthesize } from '../js/audioGenerator.js';
import SoundManager from '../js/soundManager.js';

for (const name of soundNames) {
  const pcm = synthesize(name);
  assert.ok(pcm.length <= SAMPLE_RATE * 1.1);
  assert.ok(pcm.every(x => Number.isFinite(x) && Math.abs(x) < 1), name + ' clips');
  assert.ok(pcm.some(x => Math.abs(x) > 0.15), name + ' is silent');
  assert.ok(pcm[0] === 0 && Math.abs(pcm.at(-1)) < 0.001, name + ' has an abrupt edge');
  const wav = await readFile(new URL('../audio/' + name + '.wav', import.meta.url));
  assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
  assert.equal(wav.readUInt32LE(24), SAMPLE_RATE);
  assert.equal(wav.length, 44 + pcm.length * 2);
  assert.ok(pcm.every((x, i) => Math.abs(Math.round(x * 32767) - wav.readInt16LE(44 + i * 2)) <= 1),
    'Rebuild ' + name + '.wav with node test/renderSounds.mjs');
}

const contexts = [];
globalThis.wx = {
  createInnerAudioContext() {
    const context = {
      plays: 0, stops: 0, disposed: false, playbackRate: 1, paused: true,
      play() { this.plays++; this.paused = false; }, stop() { this.stops++; this.paused = true; },
      destroy() { this.disposed = true; },
      onError(callback) { this.error = callback; }, onCanplay() {}
    };
    contexts.push(context);
    return context;
  }
};
const manager = new SoundManager();
manager.init();
const allocated = contexts.length;
for (let i = 1; i <= 100; i++) manager.playClick(i);
assert.equal(contexts.length, allocated, 'Rapid taps must reuse wx audio contexts');
assert.equal(manager.sounds.click.plays, 100);
assert.equal(manager.sounds.impact, undefined, 'Original clicks have no added bass channel');
assert.equal(manager.sounds.click.src, 'audio/click.wav');
manager.playClick(1);
assert.equal(manager.sounds.click.playbackRate, 1.06, 'Original combo pitch curve is restored');
manager.setEnabled(false);
assert.ok(manager.sounds.click.paused, 'Mute must stop the current native clip');
manager.playClick(101);
assert.equal(manager.sounds.click.plays, 101, 'Muted effects must stay silent');
manager.setVolume(0.4);
assert.equal(manager.sounds.click.volume, 0.4, 'Original volume behavior is restored');
manager.setEnabled(true);
manager.playClick(1);
assert.equal(manager.sounds.click.plays, 102);
const click = manager.sounds.click;
click.error();
assert.ok(click.disposed, 'Failed click channel must be released');
assert.equal(manager.sounds.click, null);
manager.playClick(3);
assert.equal(manager.sounds.tap.plays, 1, 'A failed clip falls back to a loaded tap without allocating');
assert.equal(contexts.length, allocated);
manager.playUiClick('start');
assert.equal(manager.sounds.start.plays, 1);
manager.playCoin();
manager.playCoin();
assert.equal(manager.sounds.coin.plays, 1, 'Simultaneous rewards share one sound');
manager.destroy();
assert.ok(contexts.every(context => context.disposed));

// Web Audio may be advertised but not support writing an AudioBuffer.
globalThis.wx.createWebAudioContext = () => ({ createBuffer() { throw Error('Unsupported'); } });
const fallback = new SoundManager();
fallback.init();
fallback.playUiClick('memory');
assert.equal(fallback.sounds.select.plays, 1);
assert.equal(fallback.sounds.select.playbackRate, 1.27);
fallback.destroy();
delete globalThis.wx;

// Exercise both Web Audio paths with one-shot sources and reusable PCM buffers.
for (const runtime of ['browser', 'wx']) {
  const nodes = [];
  const master = { gain: {}, connect() {} };
  const ctx = {
    state: 'suspended', destination: {},
    resume() { this.state = 'running'; },
    close() { this.state = 'closed'; },
    createGain() { return master; },
    createBuffer(channels, length, rate) {
      assert.equal(channels, 1);
      assert.equal(rate, SAMPLE_RATE);
      const pcm = new Float32Array(length);
      return { getChannelData: () => pcm };
    },
    createBufferSource() {
      const source = {
        playbackRate: {}, connect(node) { assert.equal(node, master); },
        start() { this.started = true; }, stop() { this.stopped = true; }
      };
      nodes.push(source);
      return source;
    }
  };
  if (runtime === 'browser') globalThis.window = { AudioContext: function () { return ctx; } };
  else globalThis.wx = { createWebAudioContext: () => ctx };
  try {
    const sound = new SoundManager();
    sound.init();
    assert.equal(nodes.length, 0);
    sound.playClick(1);
    assert.equal(nodes.length, 1);
    assert.equal(ctx.state, 'running');
    assert.equal(nodes[0].playbackRate.value, 1.06);
    sound.playClick(15);
    assert.equal(nodes.length, 2, 'Milestone must not add a chime or bass');
    assert.equal(nodes[0].buffer, nodes[1].buffer);
    assert.ok(!nodes[0].stopped, 'Fast taps must allow short tails to finish');
    for (let i = 0; i < 100; i++) sound.playClick(i);
    assert.equal(nodes.at(-1).playbackRate.value, 2.5);
    assert.ok(nodes.every(n => n.started));
    assert.equal(nodes.filter(n => !n.stopped).length, 6);
    nodes.at(-1).onended();
    assert.equal(sound.voices.size, 5);
    sound.playUiClick('start');
    assert.equal(sound.voices.size, 1);
    sound.setVolume(0.3);
    assert.equal(master.gain.value, 0.3);
    sound.setEnabled(false);
    assert.ok(nodes.at(-1).stopped);
    const count = nodes.length;
    sound.playError();
    sound.playFail();
    sound.playUiClick('skills');
    sound.playComplete();
    sound.playClick(1);
    assert.equal(nodes.length, count, 'Mute must cover all playback paths');
    sound.setEnabled(true);
    for (const actions of [['timed', 'untimed', 'memory'], ['instructions', 'skills', 'scoreHistory', 'achievements']]) {
      const pitches = actions.map(action => {
        sound.playUiClick(action);
        return nodes.at(-1).playbackRate.value;
      });
      assert.equal(new Set(pitches).size, actions.length);
      assert.deepEqual(pitches, [...pitches].sort((a, b) => a - b));
    }
    sound.destroy();
    assert.equal(ctx.state, 'closed');
    assert.equal(sound.voices.size, 0);
  } finally {
    delete globalThis.wx;
    delete globalThis.window;
  }
}
console.log('Audio: WAV parity, native reuse, browser and wx Web Audio, home cues, bounded voices, mute and cleanup passed');
