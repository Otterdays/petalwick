import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { }; // Input registers key listeners in the browser
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js'), { Game, WAKE } = await import('../src/game/game.js'), { Pad, BTN } = await import('../src/core/input.js'), { REGIONS } = await import('../src/world/terrain.js'), { ROWS, ROW_W } = await import('../src/gfx/layout.js'), { rng } = await import('../src/core/math.js');
const world = new World();
const make = () => { // the real game with a silent, blind stand-in for the GPU and speakers
  const paint = new Paint((x, z) => world.height(x, z)), gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { }, setFixed() { }, addBlob() { }, setMesh() { } }, t = { v: 0 }, sound = { fx() { }, update() { }, beat: () => t.v * 1.73, level: [0, 0, 0, 0] }, input = { rumble() { } };
  const g = new Game({ world, paint, gfx, sound, input }); g.dress = () => { }; g.clock = t; return g;
};
const step = (g, dt) => { g.clock.v += dt; g.update(dt); g.events.length = 0; return g.frame(16 / 9); };

test('ten minutes of four children mashing buttons', () => {
  const g = make(), r = rng(5), names = Object.keys(BTN).filter((n) => n !== 'menu' && n !== 'map'); const pads = [0, 1, 2, 3].map((k) => { const p = new Pad('t' + k, 'pad'); const q = g.join(p); q.ui = null; return p; }), seen = new Set(), modes = new Set(); let merged = 0;
  const N = 10 * 60 * 20; for (let k = 0; k < N; k++) {
    const dt = r() < 0.02 ? 0.05 : 0.03 + r() * 0.02; for (const p of pads) { if (r() < 0.03) { const a = r() * 6.28, m = r(); p.x = Math.cos(a) * m; p.y = Math.sin(a) * m; p.cx = r() < 0.3 ? r() * 2 - 1 : 0; } for (const n of names) p.press(n, r() < (p.on[n] ? 0.85 : 0.02), dt); }
    if (k % 160 === 0) { const p = g.players[(k / 160) % 4], W = world.wheel, spots = [...world.ponySpots, ...world.carSpots, ...world.clouds.map((c) => [c[0], c[2]]), [W.x + 1, W.z + 2], [-112, -100], [215, 0], [0, -140], [122, -98], ...world.npcSpots], [x, z] = spots[Math.floor(r() * spots.length)]; g.unride(p); p.comet = null; p.x = x; p.z = z; p.y = Math.max(-0.6, world.surface(x, z, 99)); }
    const f = step(g, dt); if (g.views.merged) merged++;
    for (const p of g.players) { modes.add(p.mode); if (p.region >= 0) seen.add(p.region); assert.ok([p.x, p.y, p.z, p.yaw, ...p.cam.eye].every(Number.isFinite), `NaN at ${k}`); assert.ok(Math.hypot(p.x, p.z) < 236, 'left the world'); if (p.mode === 'foot' && !p.comet) assert.ok(p.y > Math.max(-0.7, world.height(p.x, p.z)) - 0.6, `under the ground at ${k}: ${p.y} ${world.height(p.x, p.z)}`); }
    if (k % 50 === 0) { assert.ok(g.gfx.bones.every(Number.isFinite), 'bad bone'); assert.ok(f.views.every((v) => v.fr.every(Number.isFinite) && v.eye.every(Number.isFinite))); }
  }
  console.log(`modes ${[...modes]} regions ${seen.size} merged ${(merged / N * 100).toFixed(0)}% awake ${g.awake.filter(Boolean).length} gifts ${g.gifts} stars ${g.starTotal}`); for (const m of ['foot', 'pony', 'car', 'wheel']) assert.ok(modes.has(m), m); assert.equal(seen.size, 7);
});
test('a lone child can wake every region, and it survives a save', () => {
  const g = make(), p = g.join(new Pad('a', 'pad')); p.ui = null;
  for (const [k, R] of REGIONS.entries()) { for (let a = 0; a < 40; a += 0.12) { const d = Math.sqrt(a / 40) * R.r; g.paint.stamp(R.x + Math.cos(a * 4) * d, R.z + Math.sin(a * 4) * d, 3.3, p.brand.color, 0); if (g.paint.progress(k) >= WAKE) break; } assert.ok(g.ready(k), `${R.id} only ${g.paint.progress(k)}`); g.wake(k, p); for (let t = 0; t < 6; t += 0.05) step(g, 0.05); assert.ok(g.paint.progress(k) > 0.8, `${R.id} wave ${g.paint.progress(k)}`); }
  assert.ok(g.awake.every(Boolean)); p.look = { ...p.look, hair: 'bob' }; g.stars = 7; const s = JSON.parse(JSON.stringify(g.save())), h = make(); assert.ok(h.load(s)); assert.ok(h.awake.every(Boolean)); assert.equal(h.stars, 7); assert.equal(h.join(new Pad('b', 'pad')).look.hair, 'bob'); assert.ok(h.paint.progress(0) > 0.8);
  for (const bad of [null, {}, { v: 1, paint: { px: '', who: '' } }]) assert.equal(make().load(bad), false); h.newDream(); assert.equal(h.paint.progress(0), 0);
});
test('Together View: tiles line up into one picture', () => {
  for (const n of [2, 4]) { const g = make(); for (let k = 0; k < n; k++) g.join(new Pad('p' + k, 'pad')).ui = null; for (let t = 0; t < 3; t += 0.033) step(g, 0.033); assert.ok(g.views.merged, 'friends side by side share a view'); g.views.t = 0.99999; g.views.e = 1; const v = g.views.build(g.players, 16 / 9); assert.equal(v.length, n); for (const q of v) { assert.ok(Math.abs(q.yaw - v[0].yaw) < 1e-6 && q.eye.every((e, i) => Math.abs(e - v[0].eye[i]) < 1e-6)); } assert.ok(Math.abs(v[0].fr[1] - v[1].fr[0]) < 1e-6, 'seam'); }
});
