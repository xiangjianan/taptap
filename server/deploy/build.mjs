import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

// Bundle only the room service and its runtime dependencies. The deployed file
// doesn't rely on Node's automatic ES module detection or ship the web preview.
await build({
  absWorkingDir: fileURLToPath(new URL('..', import.meta.url)),
  entryPoints: ['start.mjs'],
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  define: { 'process.env.NODE_ENV': '"production"' },
  external: ['esbuild', 'bufferutil', 'utf-8-validate'],
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
  outfile: '../dist/rooms.mjs'
});
