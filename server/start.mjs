import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { serveRooms } from './service.mjs';

const preview = process.env.NODE_ENV !== 'production' && process.argv.includes('--preview');
let script;
if (preview) {
  const { build } = await import('esbuild');
  const result = await build({ entryPoints: [fileURLToPath(new URL('../game.js', import.meta.url))],
    bundle: true, write: false, target: 'es2020' });
  script = result.outputFiles[0].text;
}
const server = createServer((req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.url === '/health') return res.end('ok');
  if (preview && req.url === '/game.js') return res.writeHead(200, { 'Content-Type': 'text/javascript' }).end(script);
  if (preview && req.url === '/') return res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(
    '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>数一数噻 · 好友助力</title>' +
    '<style>:root{--sat:env(safe-area-inset-top);--sab:env(safe-area-inset-bottom)}body{margin:0;overflow:hidden}</style>' +
    '<body><script>window.find100Preview=true</script><script src="/game.js"></script>');
  res.writeHead(404).end();
});
serveRooms(server);
const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 4386);
server.listen(port, host, () => console.log('http://' + host + ':' + server.address().port));
