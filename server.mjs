// Tiny local server. Listens on this computer only (127.0.0.1): nothing here is reachable from the network or internet.
import http from 'node:http'; import fs from 'node:fs/promises'; import { randomUUID } from 'node:crypto'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.dirname(fileURLToPath(import.meta.url)), TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
const PUBLIC = [/^\/index\.html$/, /^\/src\/[\w\-/]+\.(js|css)$/, /^\/assets\/[\w\-/]+\.(svg|png)$/, /^\/tools\/[\w-]+\.html$/];
const SAVE = path.join(ROOT, 'saves', 'island.json'), MAX = 12e6;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const body = (req) => new Promise((ok, no) => { const c = []; let n = 0; req.on('data', (d) => { n += d.length; if (n > MAX) { const e = new Error('too big'); e.status = 413; no(e); req.destroy(); } else c.push(d); }); req.on('end', () => ok(Buffer.concat(c))); req.on('error', no); });
const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const parseSave = (text) => { try { const o = JSON.parse(text); return isObj(o) ? o : null; } catch { return null; } };

const DAYS = 7, daysOf = (saveFile) => path.join(path.dirname(saveFile), 'days');
const days = async (saveFile) => (await fs.readdir(daysOf(saveFile)).catch(() => [])).filter((n) => /^island-\d{4}-\d\d-\d\d\.json$/.test(n)).sort().reverse().map((n) => path.join(daysOf(saveFile), n));
/** Once a day the island as it was is laid aside, for a whole week: a second net under the backup, and a way back for a grown-up. Never a reason for a save to fail. */
async function keepDay(saveFile, text) {
  try {
    const d = new Date(), name = `island-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`, have = await days(saveFile); if (have.some((f) => path.basename(f) === name)) return;
    await writeAtomic(path.join(daysOf(saveFile), name), text); for (const f of have.slice(DAYS - 1)) await fs.rm(f, { force: true });
  } catch { }
}
/** The save the game may open: the island, else its backup, else the newest day that can be read. state 'none' = never saved; 'damaged' = files exist but none can be read. */
export async function readSave(saveFile) {
  let found = false, islandBad = false;
  for (const f of [saveFile, saveFile + '.bak', ...await days(saveFile)]) {
    let text; try { text = await fs.readFile(f, 'utf8'); } catch (e) { if (e.code === 'ENOENT') continue; throw e; }
    found = true; const obj = parseSave(text); if (obj) return { state: 'ok', fromIsland: f === saveFile, islandBad, text, obj };
    if (f === saveFile) islandBad = true;
  }
  return { state: found ? 'damaged' : 'none', islandBad };
}

let tmpSeq = 0;
/** Write a side file, flush it to disk, then swap it in. A crash or power cut leaves the old file or the new one, never half of each. */
async function writeAtomic(file, text) {
  await fs.mkdir(path.dirname(file), { recursive: true }); const tmp = `${file}.${process.pid}-${++tmpSeq}.tmp`, fh = await fs.open(tmp, 'w');
  try { await fh.writeFile(text); await fh.sync(); } finally { await fh.close(); }
  for (let k = 0; ; k++) { // Windows refuses the swap while antivirus or a sync tool holds the old file: wait and try again
    try { return await fs.rename(tmp, file); } catch (e) { if (k >= 5 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) { await fs.rm(tmp, { force: true }).catch(() => { }); throw e; } await sleep(120 * (k + 1)); }
  }
}

/** Saves and photos take turns, so two windows (or a double-click) can never interleave their writes. */
let queue = Promise.resolve();
const turn = (job) => { const r = queue.then(job); queue = r.catch(() => { }); return r; };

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
        if (p === '/save') return await turn(async () => {
          const obj = parseSave(data.toString('utf8')); if (!obj || !Number.isInteger(obj.v) || obj.v < 1) return send(400, 'text/plain', 'not a save');
          const cur = await readSave(saveFile); if (cur.state === 'damaged') return send(409, 'text/plain', 'damaged');
          const base = req.headers['x-save-base']; if (base === undefined) return send(400, 'text/plain', 'say which save you are changing');
          // the window must have the newest save; an older window is refused rather than overwriting newer progress
          const have = cur.state === 'ok' ? cur.obj.rev ?? null : null, want = base === 'none' ? null : base; if (want !== have) return send(409, 'text/plain', 'conflict');
          if (cur.fromIsland) { await writeAtomic(saveFile + '.bak', cur.text); await keepDay(saveFile, cur.text); } // only a readable island becomes the backup
          else if (cur.islandBad) await fs.rename(saveFile, `${saveFile}.damaged-${Date.now()}`); // keep the unreadable island beside the backup
          obj.rev = randomUUID(); await writeAtomic(saveFile, JSON.stringify(obj)); return send(200, 'application/json', JSON.stringify({ rev: obj.rev }));
        });
        if (p === '/photo') { if (data.length < 8 || data.readUInt32BE(0) !== 0x89504e47) return send(400, 'text/plain', 'png only'); return await turn(async () => {
          await fs.mkdir(photoDir, { recursive: true }); const stamp = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19), rnd = Math.floor(Math.random() * 900 + 100);
          for (let k = 0; k < 50; k++) { const n = `petalwick-${stamp}-${rnd}${k ? '-' + k : ''}.png`; try { await fs.writeFile(path.join(photoDir, n), data, { flag: 'wx' }); return send(200, 'text/plain', n); } catch (e) { if (e.code !== 'EEXIST') throw e; } }
          return send(500, 'text/plain', 'no free name');
        }); }
        if (p === '/quit') { send(200, 'text/plain', 'bye'); srv.emit('petalwick-quit'); return; }
        return send(404, 'text/plain', 'no');
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'text/plain', 'no');
      if (p === '/alive') { res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' }); res.write(': hello\n\n'); open++; srv.emit('petalwick-open', open); res.on('close', () => { open--; srv.emit('petalwick-open', open); }); return; }
      if (p === '/save') return await turn(async () => { const cur = await readSave(saveFile); if (cur.state === 'none') return send(200, 'application/json', 'null'); if (cur.state === 'damaged') return send(500, 'application/json', '{"error":"damaged"}'); return send(200, 'application/json', cur.text); }); // read between writes, never during one
      if (!PUBLIC.some((r) => r.test(p))) return send(404, 'text/plain', 'not found');
      let file; try { file = await fs.readFile(path.join(ROOT, p)); } catch (e) { if (e.code === 'ENOENT') return send(404, 'text/plain', 'not found'); throw e; }
      send(200, TYPES[path.extname(p)] || 'application/octet-stream', file);
    } catch (e) { if (!res.headersSent) send(e.status || 500, 'text/plain', e.status ? e.message : 'oops'); }
  });
  return new Promise((ok, no) => { srv.once('error', no); srv.listen(port, '127.0.0.1', () => { if (!quiet) console.log(`Petalwick is blooming at http://localhost:${srv.address().port}`); ok(srv); }); });
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) serve(Number(process.env.PORT) || 5317);
