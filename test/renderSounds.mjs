// Run with Node after changing the audio recipes. No audio codecs are needed.
import { writeFileSync } from 'node:fs';
import { SAMPLE_RATE, soundNames, synthesize } from '../js/audioGenerator.js';

for (const name of soundNames) {
  const samples = synthesize(name);
  const wav = Buffer.alloc(44 + samples.length * 2);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); // PCM
  wav.writeUInt16LE(1, 22); // mono
  wav.writeUInt32LE(SAMPLE_RATE, 24);
  wav.writeUInt32LE(SAMPLE_RATE * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(wav.length - 44, 40);
  samples.forEach((value, i) => wav.writeInt16LE(Math.round(value * 32767), 44 + 2 * i));
  writeFileSync(new URL('../audio/' + name + '.wav', import.meta.url), wav);
}
