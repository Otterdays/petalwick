// The island is a child's whole progress. These tests use temporary folders only and never touch the family's saves.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { serve } from '../server.mjs'; import { SaveBox } from '../src/ui/save.js';
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'pw-save-'));
const island = (stars) => JSON.stringify({ v: 1, stars, paint: { px: 'AA', who: 'AA' } });
async function server(dir) {
  const saveFile = path.join(dir, 'saves', 'island.json'), s = await serve(0, { quiet: true, saveFile, photoDir: path.join(dir, 'photos') }), u = `http://localhost:${s.address().port}`;
  const origin = { origin: u }; // a browser sends Origin on every POST from the page; Node's fetch does not, so add it
  const get = (p, o = {}) => fetch(u + p, { ...o, headers: { ...origin, ...o.headers } });
  return { s, u, saveFile, get, origin, close: () => { s.close(); s.closeAllConnections(); } };
}
const post = (sv, body, base) => sv.get('/save', { method: 'POST', body, headers: { ...sv.origin, 'X-Save-Base': base } });
const rev = async (sv) => (await (await sv.get('/save')).json()).rev;

test('two windows cannot overwrite each other: the older one is refused', async () => {
  const dir = tmp(), sv = await server(dir);
  try {
    const a = await post(sv, island(37), 'none'); assert.equal(a.status, 200); const revA = (await a.json()).rev;
    const b = await post(sv, island(0), 'none'); assert.equal(b.status, 409, 'a window that never saw the newest save must not write'); assert.equal(await b.text(), 'conflict');
    assert.equal(JSON.parse(fs.readFileSync(sv.saveFile, 'utf8')).stars, 37, 'the newer progress is still there');
    assert.equal(await rev(sv), revA);
    assert.equal((await post(sv, island(40), revA)).status, 200, 'a window with the newest revision may save');
  } finally { sv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});
test('a burst of saves from one window: exactly one lands, nothing is lost silently', async () => {
  const dir = tmp(), sv = await server(dir);
  try {
    const first = await post(sv, island(1), 'none'); const base = (await first.json()).rev;
    const rs = await Promise.all(Array.from({ length: 12 }, (_, k) => post(sv, JSON.stringify({ v: 1, k, pad: 'x'.repeat(300000) }), base)));
    const codes = rs.map((r) => r.status).sort(); assert.equal(codes.filter((c) => c === 200).length, 1, codes.join(',')); assert.ok(codes.every((c) => c === 200 || c === 409), codes.join(','));
    assert.ok(JSON.parse(fs.readFileSync(sv.saveFile, 'utf8')).pad, 'the island file is whole');
  } finally { sv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});
test('a damaged island never replaces the good backup, and is kept beside it', async () => {
  const dir = tmp(), sv = await server(dir);
  try {
    const r1 = (await (await post(sv, island(5), 'none')).json()).rev; await post(sv, island(6), r1); // island 6, backup 5
    fs.writeFileSync(sv.saveFile, '{half'); // the island is damaged on disk
    const got = await (await sv.get('/save')).json(); assert.equal(got.stars, 5, 'the game opens the backup'); assert.equal(got.rev, r1);
    assert.equal((await post(sv, island(7), r1)).status, 200);
    assert.equal(JSON.parse(fs.readFileSync(sv.saveFile + '.bak', 'utf8')).stars, 5, 'the backup still holds the last good save');
    const kept = fs.readdirSync(path.dirname(sv.saveFile)).filter((n) => n.includes('.damaged-')); assert.equal(kept.length, 1, 'the damaged island is kept for a grown-up');
    assert.equal(fs.readFileSync(path.join(path.dirname(sv.saveFile), kept[0]), 'utf8'), '{half');
    assert.equal(JSON.parse(fs.readFileSync(sv.saveFile, 'utf8')).stars, 7);
  } finally { sv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});
test('when nothing can be read the server says so, and writes nothing', async () => {
  const dir = tmp(), sv = await server(dir);
  try {
    fs.mkdirSync(path.dirname(sv.saveFile), { recursive: true }); fs.writeFileSync(sv.saveFile, '{half'); fs.writeFileSync(sv.saveFile + '.bak', '{also half');
    const g = await sv.get('/save'); assert.equal(g.status, 500, 'not "null": a null would look like a new island'); assert.equal((await post(sv, island(1), 'none')).status, 409);
    assert.equal(fs.readFileSync(sv.saveFile, 'utf8'), '{half'); assert.equal(fs.readFileSync(sv.saveFile + '.bak', 'utf8'), '{also half');
  } finally { sv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});
test('a body that is not a save is refused and the island stays', async () => {
  const dir = tmp(), sv = await server(dir);
  try {
    const r = (await (await post(sv, island(9), 'none')).json()).rev;
    for (const bad of ['{}', '[]', 'null', 'hello', '{"v":0}', '{"v":"1"}']) assert.equal((await post(sv, bad, r)).status, 400, bad);
    assert.equal((await post(sv, '{"stars":1}', r)).status, 400, 'no version');
    assert.equal(JSON.parse(await (await sv.get('/save')).text()).stars, 9);
    assert.equal((await sv.get('/save', { method: 'POST', body: island(1), headers: sv.origin })).status, 400, 'no save base named');
  } finally { sv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});

// ------------------------------------------------------------ the page's side, against the real server
const resp = (status, text = '', json) => ({ ok: status >= 200 && status < 300, status, text: async () => text, json: async () => json });
test('the page: opens a save, saves it, and keeps the revision for the next save', async () => {
  const dir = tmp(), sv = await server(dir);
  try {
    const box = new SaveBox({ fetch: sv.get, wait: 1 }), r0 = await box.read(); assert.equal(r0.ok, true); assert.equal(r0.data, null, 'nothing saved yet'); box.allow(r0.base);
    assert.equal(await box.save(() => JSON.parse(island(3))), 'saved'); assert.equal(await box.save(() => JSON.parse(island(4))), 'saved');
    assert.equal(JSON.parse(fs.readFileSync(sv.saveFile, 'utf8')).stars, 4); assert.equal(box.blocked, null);
  } finally { sv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});
test('the page: a second window is told, and its save does not go through', async () => {
  const dir = tmp(), sv = await server(dir);
  try {
    const a = new SaveBox({ fetch: sv.get, wait: 1 }), b = new SaveBox({ fetch: sv.get, wait: 1 }); const shown = []; b.onBlock = (why) => shown.push(why);
    a.allow((await a.read()).base); b.allow((await b.read()).base);
    assert.equal(await a.save(() => JSON.parse(island(20))), 'saved');
    assert.equal(await b.save(() => JSON.parse(island(0))), 'blocked'); assert.deepEqual(shown, ['conflict']); assert.equal(b.blocked, 'conflict');
    assert.equal(JSON.parse(fs.readFileSync(sv.saveFile, 'utf8')).stars, 20);
    assert.equal(await b.save(() => JSON.parse(island(1))), 'blocked', 'it stays blocked');
  } finally { sv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});
test('the page: an unreadable save is never written over, and the family is told', async () => {
  const dir = tmp(), sv = await server(dir);
  try {
    fs.mkdirSync(path.dirname(sv.saveFile), { recursive: true }); fs.writeFileSync(sv.saveFile, '{half');
    const box = new SaveBox({ fetch: sv.get, wait: 1 }), r = await box.read(); assert.equal(r.ok, false); box.block('unreadable');
    assert.equal(await box.save(() => JSON.parse(island(1))), 'blocked'); assert.equal(fs.readFileSync(sv.saveFile, 'utf8'), '{half');
  } finally { sv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});
test('the page: a save the server did not keep is not counted as saved', async () => {
  const box = new SaveBox({ fetch: async (p, o) => (o ? resp(500, 'oops') : resp(200, '', null)), wait: 1 });
  box.allow(null); assert.equal(await box.save(() => ({ v: 1 })), 'retry', 'a 500 must come back as retry, so the game keeps the change dirty');
});
test('the page: a failed read is a block, not a fresh island that overwrites the real one', async () => {
  const seen = []; const box = new SaveBox({ fetch: async (p, o) => { seen.push(o?.method ?? 'GET'); throw new TypeError('fetch failed'); }, tries: 3, wait: 1 });
  const r = await box.read(); assert.equal(r.ok, false); assert.equal(seen.length, 3, 'it tries again first');
  box.block('unreadable'); let made = 0; assert.equal(await box.save(() => { made++; return { v: 1 }; }), 'blocked'); assert.equal(made, 0); assert.ok(seen.every((m) => m === 'GET'), 'nothing was sent');
});
test('the page: a save that failed in the network is retried, and writes never overlap', async () => {
  let fail = true; const log = []; const box = new SaveBox({ fetch: async (p, o) => { if (!o) return resp(200, '', null); log.push('start'); await new Promise((r) => setTimeout(r, 5)); log.push('end'); if (fail) throw new TypeError('offline'); return resp(200, '', { rev: 'R' + log.length }); }, wait: 1 });
  box.allow(null); assert.equal(await box.save(() => ({ v: 1 })), 'retry'); fail = false;
  const both = await Promise.all([box.save(() => ({ v: 1 })), box.save(() => ({ v: 1 }))]); assert.deepEqual(both, ['saved', 'saved']);
  assert.deepEqual(log, ['start', 'end', 'start', 'end', 'start', 'end'], 'one at a time');
});
