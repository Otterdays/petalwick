import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { }; // Input registers key listeners in the browser
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js'), { Game, WAKE } = await import('../src/game/game.js'), { Pad, BTN } = await import('../src/core/input.js'), { REGIONS, EDGE } = await import('../src/world/terrain.js'), { ROWS, ROW_W } = await import('../src/gfx/layout.js'), { rng } = await import('../src/core/math.js');
const world = new World();
const make = () => { // the real game with a silent, blind stand-in for the GPU and speakers
  const paint = new Paint((x, z) => world.height(x, z)), gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { }, setFixed() { }, addBlob() { }, setMesh() { } }, t = { v: 0 }, sound = { fx() { }, update() { }, beat: () => t.v * 1.73, level: [0, 0, 0, 0] }, input = { rumble() { } };
  const g = new Game({ world, paint, gfx, sound, input }); g.dress = () => { }; g.clock = t; return g;
};
const step = (g, dt) => { g.clock.v += dt; g.update(dt); g.events.length = 0; return g.frame(16 / 9); };

test('ten minutes of five children mashing buttons', () => {
  const g = make(), r = rng(5), names = Object.keys(BTN).filter((n) => n !== 'menu' && n !== 'map'); const pads = [0, 1, 2, 3, 4].map((k) => { const p = new Pad('t' + k, 'pad'); const q = g.join(p); q.ui = null; return p; }), seen = new Set(), modes = new Set(); let merged = 0;
  const N = 10 * 60 * 20; for (let k = 0; k < N; k++) {
    const dt = r() < 0.02 ? 0.05 : 0.03 + r() * 0.02; for (const p of pads) { if (r() < 0.03) { const a = r() * 6.28, m = r(); p.x = Math.cos(a) * m; p.y = Math.sin(a) * m; p.cx = r() < 0.3 ? r() * 2 - 1 : 0; } for (const n of names) p.press(n, r() < (p.on[n] ? 0.85 : 0.02), dt); }
    if (k % 160 === 0) { const p = g.players[(k / 160) % 5], W = world.wheel, spots = [...world.ponySpots, ...world.carSpots, ...world.clouds.map((c) => [c[0], c[2]]), [W.x + 1, W.z + 2], [-112, -100], [215, 0], [0, -140], [122, -98], ...world.npcSpots], [x, z] = spots[Math.floor(r() * spots.length)]; g.unride(p); p.comet = null; p.x = x; p.z = z; p.y = Math.max(-0.6, world.surface(x, z, 99)); }
    const f = step(g, dt); if (g.views.merged) merged++;
    for (const p of g.players) { modes.add(p.mode); if (p.region >= 0) seen.add(p.region); assert.ok([p.x, p.y, p.z, p.yaw, ...p.cam.eye].every(Number.isFinite), `NaN at ${k}`); assert.ok(Math.hypot(p.x, p.z) < EDGE + 2, 'left the world'); if (p.mode === 'foot' && !p.comet) assert.ok(p.y > Math.max(-0.7, world.height(p.x, p.z)) - 0.6, `under the ground at ${k}: ${p.y} ${world.height(p.x, p.z)}`); }
    if (k % 50 === 0) { assert.ok(g.gfx.bones.every(Number.isFinite), 'bad bone'); assert.ok(f.views.every((v) => v.fr.every(Number.isFinite) && v.eye.every(Number.isFinite))); }
  }
  console.log(`modes ${[...modes]} regions ${seen.size} merged ${(merged / N * 100).toFixed(0)}% awake ${g.awake.filter(Boolean).length} gifts ${g.gifts} stars ${g.starTotal}`); for (const m of ['foot', 'pony', 'car', 'wheel']) assert.ok(modes.has(m), m); assert.ok(seen.size >= 7);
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

const run = (g, sec, each) => { for (let t = 0; t < sec; t += 1 / 30) { step(g, 1 / 30); each?.(); } }; // step first, so a tap is seen once
const tap = (pad, n) => { pad.press(n, false, 0.03); pad.press(n, true, 0.03); };
const hold = (pad, n, v = true) => pad.press(n, v, 0.03);
const place = (p, x, z) => { p.x = x; p.z = z; p.y = Math.max(-0.6, world.surface(x, z, 99)); p.vx = p.vy = p.vz = 0; Object.assign(p.cam, { tx: x, ty: p.y, tz: z }); };
const solo = () => { const g = make(), pad = new Pad('s', 'pad'), p = g.join(pad); p.ui = null; return { g, p, pad }; };

test('parade: neighbours follow a dancer who walks, and go home when it ends', () => {
  const { g, p, pad } = solo(), n = g.npcs[0], mine = g.puffs[0], theirs = g.puffs[1]; theirs.pal = 3; place(p, n.x + 2, n.z); place2(mine, p); place2(theirs, p);
  tap(pad, 'dance'); run(g, 0.2, () => hold(pad, 'dance')); hold(pad, 'dance', false); assert.equal(p.march, undefined, 'a moment of dancing first'); run(g, 1.5);
  assert.ok(p.march, 'the parade forms'); assert.equal(n.lead, p); assert.equal(mine.lead, p); assert.equal(theirs.lead, undefined, 'another child keeps their Puffkin');
  const from = [p.x, p.z]; run(g, 2, () => { pad.x = 1; }); pad.x = 0; assert.ok(Math.hypot(p.x - from[0], p.z - from[1]) > 6); run(g, 2);
  assert.ok(Math.hypot(n.x - n.hx, n.z - n.hz) > 3, 'the neighbour came along'); assert.ok(Math.hypot(n.x - p.x, n.z - p.z) < 14);
  tap(pad, 'back'); step(g, 1 / 30); hold(pad, 'back', false); assert.equal(p.march, null); assert.equal(n.lead, null); run(g, 16); assert.ok(Math.hypot(n.x - n.hx, n.z - n.hz) < 0.3, 'home again');
});
function place2(c, p) { c.x = c.hx = c.gx = p.x + 1.5; c.z = c.hz = c.gz = p.z + 1; c.y = p.y; c.t = 99; }

test('leaving the game never strands a follower', () => {
  const { g, p, pad } = solo(), n = g.npcs[0]; place(p, n.x + 2, n.z); tap(pad, 'dance'); run(g, 1.6, () => hold(pad, 'dance')); assert.equal(n.lead, p); g.leave(p); assert.equal(n.lead, null);
});

test('two friends dancing together tie a ribbon of bloom between them', () => {
  const g = make(), pads = [new Pad('a', 'pad'), new Pad('b', 'pad')], [a, b] = pads.map((q) => { const p = g.join(q); p.ui = null; return p; }); place(a, 40, 40); place(b, 45, 40);
  for (const q of pads) tap(q, 'dance'); run(g, 3, () => pads.forEach((q) => hold(q, 'dance'))); assert.equal(g.together.links, 1); assert.ok(g.paint.amount(42.5, 40) > 0);
  place(b, 70, 40); run(g, 1.5); assert.equal(g.together.links, 0);
});

test('a jump is forgiving, lands with a bend, and wings catch a fall gently', () => {
  const { g, p, pad } = solo(); place(p, 40, 40); run(g, 0.3);
  tap(pad, 'jump'); step(g, 1 / 30); assert.ok(p.vy > 5); hold(pad, 'jump', false);
  let bent = 0; for (let k = 0; k < 60; k++) { step(g, 1 / 30); bent = Math.max(bent, p.squash || 0); } assert.ok(p.grounded && bent > 0.2, 'knees bend on landing');
  p.y += 12; p.grounded = false; p.coyote = 0; p.vy = -14; tap(pad, 'jump'); step(g, 1 / 30); run(g, 1, () => hold(pad, 'jump')); assert.ok(p.gliding && p.vy > -2.4 && p.vy < -1, `gliding at ${p.vy}`);
});

test('hopping into a saddle and off again is a small arc, not a jump cut', () => {
  const { g, p, pad } = solo(), o = g.ponies[0]; place(p, o.x + 2, o.z); run(g, 0.2); tap(pad, 'use'); step(g, 1 / 30); assert.equal(p.mode, 'pony'); assert.ok(Math.hypot(p.x - o.x, p.z - o.z) > 0.5, 'still on the way up'); hold(pad, 'use', false); run(g, 0.5); assert.ok(Math.hypot(p.x - o.x, p.z - o.z) < 1e-6);
  tap(pad, 'back'); step(g, 1 / 30); assert.equal(p.mode, 'foot'); assert.ok(p.vy > 2);
});

test('a car nosed into a wall backs out by itself', () => {
  const { g, p, pad } = solo(), o = g.cars[0]; o.x = 0; o.z = 24; o.y = world.height(0, 24); o.yaw = Math.PI; place(p, 2, 24); run(g, 0.2); tap(pad, 'use'); run(g, 0.5, () => hold(pad, 'use', false)); assert.equal(p.mode, 'car');
  let back = false; run(g, 6, () => { p.cam.yaw = Math.PI; p.cam.manual = 1; pad.y = -1; back ||= o.speed < -2; }); assert.ok(back, `never reversed, at ${o.x.toFixed(1)},${o.z.toFixed(1)}`);
});
