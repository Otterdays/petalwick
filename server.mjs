// Tiny local server. Listens on this computer only (127.0.0.1): nothing here is reachable from the network or internet.
import http from 'node:http'; import fs from 'node:fs/promises'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.dirname(fileURLToPath(import.meta.url)), TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
const PUBLIC = [/^\/index\.html$/, /^\/src\/[\w\-/]+\.(js|css)$/, /^\/assets\/[\w\-/]+\.(svg|png)$/, /^\/tools\/[\w-]+\.html$/];
const SAVE = path.join(ROOT, 'saves', 'island.json'), MAX = 12e6;
const body = (req) => new Promise((ok, no) => { const c = []; let n = 0; req.on('data', (d) => { n += d.length; if (n > MAX) { no(new Error('too big')); req.destroy(); } else c.push(d); }); req.on('end', () => ok(Buffer.concat(c))); req.on('error', no); });

/** Browser processes re-parent themselves on Windows, so "is the game still open?" is answered by a held-open connection. */
export function serve(port = 5317, { quiet = false, saveFile = SAVE, photoDir = path.join(ROOT, 'photos') } = {}) {
  let open = 0; const srv = http.createServer(async (req, res) => {
    const send = (code, type, data) => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' }); res.end(data); };
    try {
      const here = [`localhost:${srv.address().port}`, `127.0.0.1:${srv.address().port}`]; if (!here.includes(req.headers.host)) return send(403, 'text/plain', 'local only');
      const url = new URL(req.url, 'http://localhost'), p = url.pathname === '/' ? '/index.html' : url.pathname;
      if (req.method === 'POST') { // only our own page may write
        if (!here.some((h) => req.headers.origin === `http://${h}`)) return send(403, 'text/plain', 'no');
        const data = await body(req);
        if (p === '/save') { JSON.parse(data); await fs.mkdir(path.dirname(saveFile), { recursive: true }); await fs.writeFile(saveFile + '.tmp', data); try { await fs.copyFile(saveFile, saveFile + '.bak'); } catch { } await fs.rename(saveFile + '.tmp', saveFile); return send(200, 'text/plain', 'ok'); }
        if (p === '/photo') { if (data.readUInt32BE(0) !== 0x89504e47) return send(400, 'text/plain', 'png only'); const d = photoDir; await fs.mkdir(d, { recursive: true }); const n = `petalwick-${new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19)}-${Math.floor(Math.random() * 900 + 100)}.png`; await fs.writeFile(path.join(d, n), data); return send(200, 'text/plain', n); }
        if (p === '/quit') { send(200, 'text/plain', 'bye'); srv.emit('petalwick-quit'); return; }
        return send(404, 'text/plain', 'no');
      }
      if (p === '/alive') { res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' }); res.write(': hello\n\n'); open++; srv.emit('petalwick-open', open); res.on('close', () => { open--; srv.emit('petalwick-open', open); }); return; }
      if (p === '/save') { for (const f of [saveFile, saveFile + '.bak']) { try { const s = await fs.readFile(f, 'utf8'); JSON.parse(s); return send(200, 'application/json', s); } catch { } } return send(200, 'application/json', 'null'); }
      if (!PUBLIC.some((r) => r.test(p))) return send(404, 'text/plain', 'not found');
      send(200, TYPES[path.extname(p)] || 'application/octet-stream', await fs.readFile(path.join(ROOT, p)));
    } catch (e) { if (!res.headersSent) send(e.code === 'ENOENT' ? 404 : 500, 'text/plain', 'oops'); }
  });
  return new Promise((ok, no) => { srv.once('error', no); srv.listen(port, '127.0.0.1', () => { if (!quiet) console.log(`Petalwick is blooming at http://localhost:${srv.address().port}`); ok(srv); }); });
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) serve(Number(process.env.PORT) || 5317);
