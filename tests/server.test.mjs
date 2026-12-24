import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http'; import { serve } from '../server.mjs';
test('server: serves the game, refuses everything else', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-srv-')), f = path.join(dir, 'a', 's.json'), s = await serve(0, { quiet: true, saveFile: f, photoDir: path.join(dir, 'photos') }), port = s.address().port, u = `http://localhost:${port}`, o = { origin: u };
  const raw = (p, h = {}, method = 'GET') => new Promise((r) => { const q = http.request({ host: '127.0.0.1', port, path: p, method, headers: { host: `localhost:${port}`, ...h } }, (x) => { x.resume(); r(x.statusCode); }); q.on('error', () => r(0)); q.end(); });
  assert.equal((await fetch(u + '/')).status, 200); assert.equal((await fetch(u + '/src/main.js')).status, 200);
  for (const p of ['/../package.json', '/server.mjs', '/package.json', '/src/..%2f..%2fserver.mjs', '/saves/island.json', '/.claude/launch.json', '/src/missing.js']) assert.equal(await raw(p), 404, p);
  assert.equal(await raw('/', { host: 'evil.example' }), 403, 'DNS rebinding: wrong Host');
  assert.equal(await raw('/save', { host: 'evil.example' }), 403, 'a save cannot be read through a foreign Host name');
  assert.equal(await raw('/save', {}, 'DELETE'), 405); assert.equal(await raw('/', {}, 'PUT'), 405);
  assert.equal((await fetch(u + '/save', { method: 'POST', body: '{"v":1}' })).status, 403, 'no Origin');
  assert.equal((await fetch(u + '/save', { method: 'POST', body: '{"v":1}', headers: { origin: 'http://evil.example' } })).status, 403, 'another page');
  assert.equal((await fetch(u + '/save', { method: 'POST', body: '{"v":1}', headers: { origin: 'null' } })).status, 403, 'sandboxed frame');
  assert.equal((await fetch(u + '/photo', { method: 'POST', body: 'not a png', headers: o })).status, 400);
  assert.equal((await fetch(u + '/photo', { method: 'POST', body: '', headers: o })).status, 400, 'empty photo');
  s.close(); s.closeAllConnections(); fs.rmSync(dir, { recursive: true, force: true });
});
test('photos: two taken in the same second are both kept', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-photo-')), s = await serve(0, { quiet: true, saveFile: path.join(dir, 's.json'), photoDir: path.join(dir, 'photos') }), u = `http://localhost:${s.address().port}`, o = { origin: u };
  const png = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(16)]), real = Math.random; Math.random = () => 0.5; // same clock second, same random part
  try { const a = await (await fetch(u + '/photo', { method: 'POST', body: png, headers: o })).text(), b = await (await fetch(u + '/photo', { method: 'POST', body: Buffer.concat([png, Buffer.from('B')]), headers: o })).text(); assert.notEqual(a, b); assert.equal(fs.readdirSync(path.join(dir, 'photos')).length, 2); }
  finally { Math.random = real; s.close(); s.closeAllConnections(); fs.rmSync(dir, { recursive: true, force: true }); }
});
