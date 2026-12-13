// Web Audio uses these samples directly. Run node test/renderSounds.mjs to
// refresh the same sounds as packaged WAVs for the native WeChat player.
export const SAMPLE_RATE = 24000;

// Each strike has a short pitch glide and partials that fade before the body.
// Times are in milliseconds. A negative bend approaches the note from below.
const mallet = { attack: 1.6, bend: 0.58, glide: 4, partial: 2.74, brightness: 0.2 };
const wood = { attack: 0.7, bend: 0.48, glide: 3, partial: 3.8, brightness: 0.42 };
const bubble = { attack: 2, bend: -0.48, glide: 14, partial: 2, brightness: 0.15 };
const bell = { attack: 2, bend: 0.018, glide: 6, partial: 3.01, brightness: 0.2 };
const felt = { attack: 4, bend: 0.14, glide: 32, partial: 2, brightness: 0.24 };

function note(voice, start, hz, length, level) {
  return { voice, start, hz, length, level };
}

const clips = {
  // Buttons use a dry wooden tap. Switching and starting have their own gestures.
  tap: [note(wood, 0, 330, 68, 0.61), note(wood, 13, 760, 44, 0.16)],
  select: [note(bubble, 0, 690, 104, 0.53)],
  back: [note(mallet, 0, 415, 74, 0.38), note(wood, 48, 294, 96, 0.48)],
  start: [note(wood, 0, 523, 110, 0.56), note(bubble, 70, 784, 193, 0.53),
    note(bell, 95, 1568, 222, 0.17)],
  mascot: [note(bubble, 0, 880, 128, 0.5), note(bubble, 98, 1175, 94, 0.39),
    note(bubble, 165, 988, 123, 0.42)],
  hint: [note(bell, 0, 784, 180, 0.39), note(bell, 72, 1175, 225, 0.32)],
  neutral: [note(wood, 0, 285, 53, 0.25)],

  // A single, pitched strike for each number, even at combo thresholds.
  click: [note(mallet, 0, 494, 162, 0.7)],
  error: [note(felt, 0, 311, 124, 0.59), note(felt, 72, 208, 170, 0.56)],
  coin: [note(bell, 0, 1175, 103, 0.27), note(bell, 59, 1568, 242, 0.3)],
  round: [note(mallet, 0, 784, 158, 0.58), note(bell, 91, 1046, 315, 0.43)],
  complete: [
    note(mallet, 0, 523, 220, 0.56), note(mallet, 83, 659, 210, 0.52),
    note(mallet, 165, 784, 238, 0.52), note(bell, 283, 1175, 221, 0.36),
    note(bell, 388, 1046, 620, 0.42), note(felt, 388, 523, 540, 0.31),
    note(bell, 452, 1319, 462, 0.19), note(bell, 509, 1568, 463, 0.16)
  ],
  fail: [note(felt, 0, 440, 228, 0.5), note(felt, 132, 392, 215, 0.46),
    note(felt, 276, 294, 360, 0.45)],
  egg: [note(bubble, 0, 587, 145, 0.55), note(bubble, 84, 880, 150, 0.5),
    note(bell, 173, 1175, 228, 0.38), note(bell, 248, 1568, 253, 0.29),
    note(bell, 370, 1319, 420, 0.32), note(bubble, 371, 659, 350, 0.38)]
};

export const soundNames = Object.keys(clips);

export function synthesize(name) {
  const notes = clips[name];
  const duration = Math.max(...notes.map(n => n.start + n.length));
  const samples = new Float32Array(duration * SAMPLE_RATE / 1000);
  for (const { voice, start, hz, length, level } of notes) {
    const { attack, bend, glide, partial, brightness } = voice;
    const offset = start * SAMPLE_RATE / 1000;
    const size = length * SAMPLE_RATE / 1000;
    for (let i = 0; i < size; i++) {
      const t = i * 1000 / SAMPLE_RATE;
      const phase = 2 * Math.PI * hz * (t + bend * glide * (1 - Math.exp(-t / glide))) / 1000;
      const envelope = Math.min(1, t / attack, (length - t) / 9) * Math.exp(-4.9 * t / length);
      let body = Math.sin(phase) + brightness * Math.sin(phase * partial) * Math.exp(-9 * t / length);
      if (voice === wood) {
        // The hard leading edge distinguishes pressing a key from hitting a number.
        body += (0.25 * Math.sin(phase * 5.1) + 0.18 * Math.sin(phase * 6.6)) * Math.exp(-t / 4);
      } else if (voice === bell) {
        body += 0.24 * Math.sin(phase * 2.008) + 0.12 * Math.sin(phase * 0.997);
      }
      samples[offset + i] += level * envelope * body;
    }
  }
  return samples;
}
