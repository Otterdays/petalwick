// What keeps the game standing when something underneath it breaks. No GPU here: a stand-in counts what it is asked to do.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
globalThis.addEventListener ??= () => { };
const { World, joinMeshes } = await import('../src/world/world.js'), { terrainData, revive, REGIONS, ROAD_HALF, N, CELL, HALF, GT } = await import('../src/world/terrain.js'), { Crew, JOBS, gather } = await import('../src/world/crew.js'), { doJob, cargo } = await import('../src/world/jobs.js'), { Paint, PS } = await import('../src/world/paint.js');
const { Guard, nobody } = await import('../src/core/guard.js'), { Game } = await import('../src/game/game.js'), { Pad } = await import('../src/core/input.js'), { ROWS, ROW_W, PLAYERS_MAX, VIEWS_MAX, badge, ATLAS_X, ATLAS_Y } = await import('../src/gfx/layout.js'), { MeshBuilder } = await import('../src/gfx/meshbuilder.js'), { thin } = await import('../src/gfx/thin.js'), { rng } = await import('../src/core/math.js'), detail = await import('../src/gfx/detail.js'), { PLAYERS } = await import('../src/brand.js');
const world = new World();

// ---------------------------------------------------------------- the land
test('the first island has not moved, and neither has one tree of it', () => { // children know them all
  let h = 0; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (Math.hypot(i * CELL - HALF, j * CELL - HALF) <= 190) h = (Math.imul(h, 31) + Math.round(world.T.H[j * N + i] * 1000)) | 0;
  let t = 0, n = 0; for (const p of world.props) if (['blossom', 'swirl', 'pine', 'palm', 'bigshroom', 'bush'].includes(p.type) && Math.hypot(p.x, p.z) < 213) { n++; t = (Math.imul(t, 31) + Math.round(p.x * 1000) + Math.round(p.z * 1000) * 7) | 0; }
  // 536 before the railway came: 56 trees gave way to the track, none has moved
  assert.equal(h, 1486523730, 'the shape'); assert.deepEqual([t, n], [777967847, 480], 'the trees');
});
test('a helper that only gets numbers knows the same land', () => {
  const T = revive(structuredClone(terrainData(world.T))), r = rng(3);
  for (let k = 0; k < 3000; k++) { const x = r() * 1000 - 500, z = r() * 1000 - 500; for (const q of ['height', 'roadDist', 'pathDist', 'paveDist']) assert.equal(T[q](x, z), world.T[q](x, z), q); assert.equal(T.old.height(x, z), world.T.old.height(x, z)); }
});
test('ground patterns average one half, so far away they are simply gone', () => {
  const g = detail.ground(128), w = detail.water(64);
  for (const [px, S] of [[g, 128], [w, 64]]) for (let c = 0; c < 4; c++) { let s = 0, lo = 255, hi = 0; for (let k = c; k < px.length; k += 4) { s += px[k]; lo = Math.min(lo, px[k]); hi = Math.max(hi, px[k]); } assert.ok(Math.abs(s / (S * S) / 255 - 0.5) < 0.02, `channel ${c}: ${s / (S * S) / 255}`); assert.ok(hi - lo > 100, `channel ${c} is flat`); }
});
test('many solids: standing and bumping find the same as asking every one of them', () => {
  const W = Object.create(World.prototype); Object.assign(W, { T: { height: () => 0 }, solids: [], hash: Array.from({ length: 128 * 128 }, () => []) }); const r = rng(8);
  for (let k = 0; k < 20000; k++) { const x = r() * 900 - 450, z = r() * 900 - 450, y0 = r() * 60; W.addSolid(r() < 0.4 ? { x, z, r: 0.3 + r() * 4, y0, y1: y0 + r() * 3 } : { x, z, hx: 0.2 + r() * 12, hz: 0.2 + r() * 4, ry: r() * 6.3, y0, y1: y0 + r() * 3 }); }
  const warn = console.warn; console.warn = () => { }; W.addSolid({ x: NaN, z: 0, r: 1, y0: 0, y1: 1 }); console.warn = warn; assert.equal(W.solids.length, 20000, 'a solid that is nowhere is left out');
  let hits = 0; for (let k = 0; k < 600; k++) { const x = r() * 900 - 450, z = r() * 900 - 450, y = r() * 60; let h = 0; for (const s of W.solids) if (s.y1 > h && s.y1 <= y + 0.6 && W.inside(s, x, z)) h = s.y1; if (h) hits++; assert.equal(W.surface(x, z, y), h);
    const near = new Set(W.near(x, z)); for (const s of W.solids) if (W.inside(s, x, z, 1.45)) assert.ok(near.has(s), 'a car would drive through this'); } assert.ok(hits > 100);
  const t = performance.now(); for (let k = 0; k < 200000; k++) W.surface(r() * 900 - 450, r() * 900 - 450, 30); console.log(`surface with 20000 solids: ${((performance.now() - t) / 200).toFixed(2)} µs`);
});

// ---------------------------------------------------------------- the helpers
const small = [{ kind: 'mesh', c0: 0, c1: 12 }, { kind: 'mesh', c0: 12, c1: 17 }, { kind: 'mesh', c0: 17, c1: 32 }, { kind: 'bake', v0: 0, v1: 900 }, { kind: 'bake', v0: 900, v1: 1100 }, { kind: 'bake', v0: 1100, v1: GT }];
let whole; const wholeOnce = () => whole ??= { mesh: doJob(() => world, { kind: 'mesh' }), bake: doJob(() => world, { kind: 'bake' }) };
test('the island made in strips is the island made in one go', () => {
  const parts = small.map((j) => doJob(() => world, j)), { mesh, bake } = wholeOnce(), g = gather([...small, { kind: 'ground' }, { kind: 'water' }], [...parts, 1, 2], joinMeshes); assert.deepEqual(g.patterns, { ground: 1, water: 2 });
  assert.equal(g.mesh.verts, mesh.verts); assert.equal(g.mesh.index.length, mesh.index.length); assert.equal(g.mesh.chunks.length, mesh.chunks.length); assert.ok(Buffer.from(g.px.buffer).equals(Buffer.from(bake.px.buffer)), 'the picture'); assert.ok(Buffer.from(g.mask.buffer).equals(Buffer.from(bake.mask.buffer)), 'the mask');
  for (const c of g.mesh.chunks) for (const l of c.lods) { assert.equal(l.count % 3, 0); assert.ok(l.first + l.count <= g.mesh.index.length && l.ground <= l.count); } let top = 0; for (const i of g.mesh.index) if (i > top) top = i; assert.equal(top, mesh.verts - 1);
  const sum = (M) => { let all = 0; for (const c of M.chunks) { let s = 0; for (const l of c.lods) for (let k = 0; k < l.count; k += 97) { const v = M.index[l.first + k] * 24; s = (Math.imul(s, 31) + M.data[v + 1] + M.data[v + 9] * 7 + M.data[v + 17]) | 0; } all = (all + s) | 0; } return all; }; // whatever the order of the chunks
  assert.equal(sum(g.mesh), sum(mesh));
  // the jobs the game really uses cover everything once
  for (const [kind, a, b, end] of [['mesh', 'c0', 'c1', 32], ['bake', 'v0', 'v1', GT]]) { let at = 0; for (const j of JOBS.filter((q) => q.kind === kind)) { assert.equal(j[a], at); at = j[b]; } assert.equal(at, end); }
});
/** helpers that do sums. ill: how helper k behaves */
const staff = (ill = {}) => { let k = 0; return () => { const me = ill[k++]; if (me === 'absent') throw new Error('no workers here'); const w = { dead: false, terminate() { w.dead = true; }, postMessage(m) { if (m.lesson) { if (me === 'deaf') throw new Error('cannot be cloned'); return; } if (me === 'silent') return; setTimeout(() => { if (w.dead) return; if (me === 'throws') w.onmessage({ data: { id: m.id, error: 'boom' } }); else if (me === 'crashes') w.onerror({ message: 'crash' }); else w.onmessage({ data: { id: m.id, done: m.job * 10 } }); }, 1); } }; return w; }; };
test('helpers fall ill in every way, and the work is always done', async () => {
  const jobs = Array.from({ length: 9 }, (_, k) => k), want = jobs.map((k) => k * 10), quiet = { log() { }, patience: 30 };
  for (const [name, ill] of Object.entries({ well: {}, throws: { 0: 'throws' }, crashes: { 1: 'crashes' }, silent: { 0: 'silent', 1: 'silent' }, absent: { 0: 'absent', 1: 'absent', 2: 'absent' }, deaf: { 0: 'deaf', 1: 'throws', 2: 'crashes' } })) {
    let own = 0, last = 0; const c = new Crew({ make: staff(ill), local: (j) => { own++; return j * 10; }, onStep: (s) => { assert.ok(s >= last); last = s; }, ...quiet }); c.teach({}); assert.deepEqual(await c.all(jobs), want, name); assert.equal(last, 1); assert.equal(own > 0, ['absent', 'deaf'].includes(name), `${name}: the page did ${own}`); assert.equal(c.hands.length, 0, 'everybody goes home');
  }
  await assert.rejects(new Crew({ make: staff({ 0: 'absent', 1: 'absent', 2: 'absent' }), local: () => { throw new Error('no way'); }, ...quiet }).all(jobs), /no way/);
  assert.equal(cargo(new Uint8Array(3)).length, 1); assert.equal(cargo({ a: new Uint8Array(3), b: 5, c: new Float32Array(2) }).length, 2);
});

// ---------------------------------------------------------------- the Bloom Map
test('a save is quick because it remembers, and never remembers wrongly', () => {
  const P = new Paint(() => 5), r = rng(12); for (let k = 0; k < 40; k++) P.stamp(r() * 900 - 450, r() * 900 - 450, 9, [r(), r(), r()], k % 5);
  const same = () => { const s = P.save(), Q = new Paint(() => 5); assert.ok(Q.load(JSON.parse(JSON.stringify(s)))); for (let q = 0; q < PS * PS; q++) if (P.px[q * 4 + 3] || P.who[q]) for (let c = 0; c < 4; c++) assert.equal(Q.px[q * 4 + c], P.px[q * 4 + c]); assert.deepEqual(Buffer.from(Q.who), Buffer.from(P.who)); return s; };
  const a = same(); for (let k = 0; k < 300; k++) P.tidy(); assert.deepEqual(P.save(), a, 'nothing changed');
  P.step(0.2); P.stamp(100, 100, 5, [1, 0, 0], 4); same(); P.px[(50 * PS + 60) * 4 + 3] = 77; P.who[50 * PS + 60] = 1; same(); // even when somebody writes into it by hand
  let packed = 0; const real = globalThis.btoa; globalThis.btoa = (s) => { packed++; return real(s); }; P.save(); assert.equal(packed, 0, 'nothing is packed twice'); P.stamp(-300, -300, 3, [0, 1, 0], 0); P.save(); globalThis.btoa = real; assert.ok(packed >= 1 && packed <= 4, `${packed} squares for one step`);
  P.px.fill(0); P.who.fill(0); assert.deepEqual(P.save().tiles, {}, 'a new dream'); assert.equal(P.stamp(NaN, 0, 5, [1, 1, 1], 0), 0);
});

// ---------------------------------------------------------------- one thing breaks, the others play on
test('guard: naps, comes back, and sleeps in the end; in the tests nothing is hidden', () => {
  const log = [], G = new Guard({ strict: false, log: (...a) => log.push(a) }); let ok = 0; const bad = () => { throw new Error('x'); };
  assert.equal(G.run('a', bad), undefined); assert.ok(G.asleep('a')); G.run('a', () => ok++); assert.equal(ok, 0); assert.equal(G.run('b', () => 7), 7);
  G.tick(3); G.run('a', () => ok++); assert.equal(ok, 1); G.run('a', bad); G.tick(3); assert.ok(G.asleep('a')); G.tick(20); G.run('a', bad); G.tick(1e6); assert.ok(G.asleep('a')); assert.equal(log.length, 3); assert.deepEqual(G.list(), ['a ×3']);
  for (let k = 0; k < 50; k++) G.keep('c', bad); assert.equal(G.keep('c', () => 1), 1, 'never naps'); assert.equal(log.length, 8, 'and does not fill the log');
  assert.throws(() => new Guard({ log() { } }).run('a', bad)); const n = nobody(); n.x = 3; assert.equal(n.x, 3); assert.equal(n.update(1), undefined);
});
const make = () => { const t = { v: 0 }, gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { }, setFixed() { }, addBlob() { }, setMesh() { } }, g = new Game({ world, paint: new Paint((x, z) => world.height(x, z)), gfx, sound: { fx() { }, update() { }, beat: () => t.v * 1.73, level: [0, 0, 0, 0] }, input: { rumble() { } } }); g.dress = () => { }; g.guard.strict = false; g.guard.log = () => { }; return g; };
test('a farm that throws, an isle that throws, a ride that throws: the children play on', () => {
  const g = make(), pad = new Pad('a', 'pad'), p = g.join(pad); p.ui = null; const step = (s) => { for (let t = 0; t < s; t += 1 / 30) { g.update(1 / 30); g.events.length = 0; g.frame(16 / 9); } }; step(0.5);
  g.farm.update = g.acts.draw = g.wild.frame = () => { throw new Error('broken'); }; const isle = g.isles.all[0], other = g.isles.all[1]; let seen = 0; isle.update = () => { throw new Error('broken isle'); }; other.update = () => { seen++; };
  const z0 = p.z; pad.y = 1; step(1.5); pad.y = 0; assert.ok(Math.abs(p.z - z0) > 2, 'the child still walks'); assert.ok(seen > 30, 'the next isle is awake'); assert.ok(g.guard.asleep('farm') && g.guard.asleep(`isle ${isle.isle.id}`) && !g.guard.asleep('isles'));
  p.board('ride'); p.host = { carry() { p.x = NaN; }, unride() { throw new Error('stuck'); } }; step(0.2); assert.equal(p.mode, 'foot', 'helped up'); assert.ok(Math.hypot(p.x, p.z) < 400 && p.y > -1 && Number.isFinite(p.cam.eye[0])); step(1); assert.ok(Number.isFinite(p.x + p.y + p.z));
  p.board('ride'); p.host = { carry() { }, unride() { throw new Error('stuck'); } }; g.unride(p); assert.equal(p.mode, 'foot', 'hopping off always works'); assert.ok(JSON.stringify(g.save()).length > 100);
});

// ---------------------------------------------------------------- the renderer, with a stand-in for the GPU
const fakeCanvas = () => {
  const count = { program: 0, draws: [], uploads: 0, instanced: [] }, on = {}; let lost = false, id = 1;
  const special = {
    getExtension: (n) => (n === 'WEBGL_multi_draw' ? { multiDrawElementsWEBGL: (...a) => count.draws.push(a) } : n.includes('timer') ? null : { TEXTURE_MAX_ANISOTROPY_EXT: 1 }), isContextLost: () => lost, getProgramParameter: (p, k) => (k === 'ACTIVE_UNIFORMS' ? 0 : true), getUniformBlockIndex: () => 0, getShaderInfoLog: () => '', getProgramInfoLog: () => '',
    createProgram: () => { count.program++; return { id: id++ }; }, bufferData: (t, d) => { count.uploads += d?.byteLength ?? 0; }, drawElementsInstanced: (m, n, type, o, inst) => count.instanced.push({ n, type, inst }),
  };
  const gl = new Proxy(special, { get: (t, k) => t[k] ?? (typeof k === 'string' && /^[A-Z_0-9]+$/.test(k) ? (/^(TEXTURE\d*)$/.test(k) ? 100 + (+k.slice(7) || 0) : k) : /^create/.test(String(k)) ? () => ({ id: id++ }) : () => undefined) });
  return { width: 640, height: 360, count, on, getContext: () => gl, addEventListener: (n, f) => { on[n] = f; }, lose() { lost = true; on.webglcontextlost({ preventDefault() { count.kept = true; } }); }, giveBack() { lost = false; return on.webglcontextrestored(); } };
};
const ink = () => new Proxy({}, { get: (t, k) => t[k] ?? (() => ({ addColorStop() { } })), set: (t, k, v) => { t[k] = v; return true; } });
const doc = (f) => async () => { globalThis.document = { createElement: () => ({ getContext: ink }) }; try { await f(); } finally { delete globalThis.document; } };
const { Renderer, environment } = await import('../src/gfx/renderer.js'), { SUN } = await import('../src/world/terrain.js');
const cube = () => new MeshBuilder().box(0, 0, 0, 1, 1, 1).packRigged();
const ready = (R) => { const { mesh, bake } = wholeOnce(), P = new Paint(() => 5); R.setWorld(mesh, bake.px, bake.mask, world.T, { ground: new Uint8Array(detail.DETAIL ** 2 * 4), water: new Uint8Array(detail.WATER ** 2 * 4) }); R.setPaint(P.px, PS); return P; };
const views = (n) => Array.from({ length: n }, (_, k) => ({ x: (k % 3) / 3, y: k > 2 ? 0.5 : 0, w: 1 / 3, h: 0.5, eye: [0, 9, 40], yaw: 3.1, pitch: -0.2, fr: [-0.5, 0.5, -0.47, 0.47], focus: [0, 20], meadow: 50, reach: 22, who: k, ui: [], solo: -1, cut: [0, 6, 30, 1] }));
const frame = (n, draws = []) => ({ time: 1, env: environment(0.25, SUN), views: views(n), draws, critters: [], beams: [], bow: 0, who: Array.from({ length: PLAYERS_MAX }, (_, k) => [k, 5, 0, 1]) });
test('five children, five pictures; every badge has its own place in the atlas', doc(() => {
  const c = fakeCanvas(), R = new Renderer(c); assert.equal(R.render(frame(1)), false, 'nothing to draw yet, and no fuss'); ready(R); assert.equal(R.render(frame(5)), true); assert.ok(PLAYERS.length <= PLAYERS_MAX);
  assert.equal(R.frameData[40 + 4 * 4], 4, 'the flowers know the fifth child'); const f = frame(VIEWS_MAX + 3), warn = console.warn; let said = 0; console.warn = () => { said++; }; R.render(f); R.render(frame(VIEWS_MAX + 3)); console.warn = warn; assert.equal(f.views.length, VIEWS_MAX); assert.equal(said, 1, 'said once');
  const cells = PLAYERS.map((_, k) => badge(k)); assert.equal(new Set(cells).size, PLAYERS.length); assert.ok(cells.every((k) => k < ATLAS_X * ATLAS_Y && ![12, 13, 14, 15].includes(k)));
}));
test('limits: more rows, corners, lamps and shadows than there is room for never throw', doc(() => {
  const c = fakeCanvas(), R = new Renderer(c), warn = console.warn; ready(R); console.warn = () => { }; try {
    R.setMesh('thing', cube()); const rows = Array.from({ length: 71 }, (_, k) => k % ROWS); c.count.instanced.length = 0; R.render(frame(1, [{ mesh: 'thing', rows, spots: rows.map(() => [0, 5, 20]), r: 2 }])); assert.deepEqual(c.count.instanced.filter((q) => q.n === 30).map((q) => q.inst), [32, 32, 7], 'long lists are cut up');
    const m = new MeshBuilder(); for (let k = 0; k < 3400; k++) m.box(k % 100, 0, k / 100, 0.5, 0.5, 0.5); const P = m.packRigged(); assert.ok(P.count > 65536 && P.index instanceof Uint32Array); let top = 0; for (const i of P.index) if (i > top) top = i; assert.equal(top, P.count - 1); R.setMesh('hugeL', P); assert.equal(R.meshes.hugeL.type, 'UNSIGNED_INT'); assert.equal(R.meshes.hugeT.type, 'UNSIGNED_SHORT'); assert.ok(thin(P, 0.01).index.length === P.index.length, 'the figurine keeps every triangle, too');
    R.setFixed(Array.from({ length: 5000 }, () => ({ x: 0, y: 0, z: 0, size: 1, col: [1, 1, 1], life: 0, shape: 0 }))); assert.equal(R.fixedN, 5000); for (let k = 0; k < 9000; k++) R.spawn(0, 0, 0, 0, 0, 0, {}); for (let k = 0; k < 2000; k++) R.addBlob(0, 0, 0, [0, 1, 0], 1, 1); assert.equal(R.render(frame(2)), true); assert.equal(R.blobN, 0);
  } finally { console.warn = warn; }
}));
test('the GPU goes away and comes back: everything is sent again, nobody notices', doc(async () => {
  const c = fakeCanvas(), R = new Renderer(c); let P = ready(R), lost = 0, found = 0; R.onLost = () => { lost++; }; R.onFound = () => { found++; }; R.onRestore = async () => { ready(R); };
  R.setMesh('thing', cube()); R.setMesh('thingL', cube()); R.setCritter('beeL', cube(), Array.from({ length: 7 }, () => [0, 0, 0])); const face = R.faceTexture({ width: 1 }, null), tex = face.tex; R.setFixed([{ x: 1, y: 2, z: 3, size: 1, col: [1, 1, 1], life: 0, shape: 0 }]); const programs = c.count.program; assert.ok(R.render(frame(5)));
  c.lose(); assert.ok(c.count.kept, 'the browser is asked to give it back'); assert.equal(lost, 1); assert.equal(R.render(frame(5)), false);
  R.updatePaint(P.px, 0, 0, 3, 3); R.setMesh('new', cube()); const f2 = R.faceTexture({ width: 2 }, null); R.setFixed([]); R.addBlob(0, 0, 0, [0, 1, 0], 1, 1); // the game goes on meanwhile
  await c.giveBack(); assert.equal(found, 1); assert.equal(c.count.program, programs * 2); for (const n of ['thing', 'thingL', 'thingT', 'new', '_beeL', '_beeT']) assert.ok(R.meshes[n], n); assert.ok(R.critters.beeL && R.critters.beeT); assert.notEqual(face.tex, tex); assert.ok(f2.tex); assert.equal(R.fixedN, 0); assert.ok(R.render(frame(5))); // and a second time
  c.lose(); await c.giveBack(); assert.ok(R.render(frame(3)));
}));

// ---------------------------------------------------------------- saves
test('a week of days is kept beside the island, and helps when the island and its backup are both damaged', async () => {
  const { serve } = await import('../server.mjs'), { SaveBox } = await import('../src/ui/save.js'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-days-')), saveFile = path.join(dir, 'saves', 'island.json'), days = path.join(dir, 'saves', 'days'), s = await serve(0, { quiet: true, saveFile, photoDir: dir }), u = `http://localhost:${s.address().port}`, get = (p, o = {}) => fetch(u + p, { ...o, headers: { origin: u, ...o.headers } });
  try {
    fs.mkdirSync(days, { recursive: true }); for (let k = 1; k <= 9; k++) fs.writeFileSync(path.join(days, `island-2026-01-0${k}.json`), JSON.stringify({ v: 2, stars: k })); fs.writeFileSync(path.join(days, 'notes.txt'), 'mine');
    const box = new SaveBox({ fetch: get, wait: 1 }), r = await box.read(); assert.equal(r.data.stars, 9, 'no island at all: the newest day'); box.allow(r.base);
    assert.equal(await box.save(() => ({ v: 2, stars: 20 })), 'saved'); assert.equal(await box.save(() => ({ v: 2, stars: 21 })), 'saved'); assert.equal(await box.save(() => ({ v: 2, stars: 22 })), 'saved');
    const kept = fs.readdirSync(days).filter((n) => n.startsWith('island-')).sort(); assert.equal(kept.length, 7, kept.join()); assert.equal(JSON.parse(fs.readFileSync(path.join(days, kept.at(-1)), 'utf8')).stars, 20, 'the first save of the day, once'); assert.ok(fs.existsSync(path.join(days, 'notes.txt')));
    fs.writeFileSync(saveFile, '{half'); fs.writeFileSync(saveFile + '.bak', ''); assert.equal((await (await get('/save')).json()).stars, 20);
    const err = console.error; console.error = () => { }; assert.equal(await box.save(() => { throw new Error('cannot pack'); }), 'retry', 'a game that cannot be packed sends nothing'); console.error = err;
  } finally { s.close(); s.closeAllConnections(); fs.rmSync(dir, { recursive: true, force: true }); }
});
