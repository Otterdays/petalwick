// Townsfolk and wild animals: everyone stands somewhere sensible, is kind, and costs nothing when nobody is near.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { };
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js'), { Game } = await import('../src/game/game.js'), { Pad } = await import('../src/core/input.js'),
  { ROWS, ROW_W } = await import('../src/gfx/layout.js'), { CRITTERS, buildCritter } = await import('../src/actors/critters.js'), { FOLK_ROW } = await import('../src/game/folk.js'), { DUCK_RING, DUCK_BAYS } = await import('../src/world/life.js');
const { skin, ball, limb } = await import('../src/gfx/skin.js'), { thin } = await import('../src/gfx/thin.js'), { MeshBuilder } = await import('../src/gfx/meshbuilder.js');
const world = new World();
const make = () => {
  const t = { v: 0 }, gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { }, setFixed() { }, addBlob() { }, setMesh() { } };
  const g = new Game({ world, paint: new Paint((x, z) => world.height(x, z)), gfx, sound: { fx() { }, update() { }, beat: () => t.v * 1.73, level: [0, 0, 0, 0] }, input: { rumble() { } } }); g.dress = () => { };
  g.run = (s, each) => { for (let k = 0; k < s * 30; k++) { t.v += 1 / 30; g.update(1 / 30); g.events.length = 0; each?.(); } }; g.child = (x, z) => { const p = g.join(new Pad('c' + g.players.length, 'pad')); p.ui = null; move(p, x, z); return p; }; return g;
};
const move = (p, x, z) => { Object.assign(p, { x, z, y: Math.max(-0.6, world.surface(x, z, 99)), vx: 0, vy: 0, vz: 0 }); Object.assign(p.cam, { tx: x, ty: p.y, tz: z }); p.stampX = 1e9; };
const inWall = (o, r = 0) => world.solids.some((s) => Math.hypot(s.x - o.x, s.z - o.z) < s.R + r && s.y1 > o.y + 0.7 && s.y0 < o.y + 0.5 && world.inside(s, o.x, o.z, r - 0.05));

test('critter models are light, well formed and use only their seven joints', () => {
  for (const kind of Object.keys(CRITTERS)) for (const q of [1, 0.5]) {
    const P = buildCritter(kind, q); assert.equal(CRITTERS[kind].pivots.length, 7); assert.ok(P.count < (q === 1 ? 2800 : 850), `${kind} ${P.count}`); assert.ok(Math.max(...P.index) < P.count);
    const f = new Float32Array(P.data.buffer); for (let k = 0; k < P.count; k++) { assert.ok(P.data[k * 28 + 20] < 7, kind); assert.ok(Number.isFinite(f[k * 7]) && Number.isFinite(f[k * 7 + 1])); }
  }
});
test('everybody starts on dry, open ground, with a bone row of their own', () => {
  const g = make(), rows = g.folk.list.map((n) => n.rig.row); assert.ok(rows.length >= 30); assert.equal(new Set(rows).size, rows.length); assert.ok(rows.every((r) => r >= FOLK_ROW && r < ROWS));
  for (const o of [...g.folk.list, ...g.wild.flock]) { assert.ok(world.height(o.hx, o.hz) > 0.3, `${o.kind || o.does} in the water at ${o.hx},${o.hz}`); assert.ok(!inWall({ x: o.hx, z: o.hz, y: o.y }), `${o.kind || o.does} in a wall at ${o.hx},${o.hz}`); }
  for (const p of world.life.pods) for (let a = 0; a < 6.28; a += 0.3) assert.ok(world.height(p.x + Math.cos(a) * p.r, p.z + Math.sin(a) * p.r) < -2, 'dolphins need deep water'); assert.equal(world.life.pods.length, 3);
  for (const [mid, half] of DUCK_BAYS) for (let a = mid - half; a <= mid + half; a += 0.05) { const L = world.life.lake; assert.ok(world.life.pads.every((q) => Math.hypot(q.x - L.x - Math.cos(a) * DUCK_RING, q.z - L.z - Math.sin(a) * DUCK_RING) > 1.2), `lily pad in the way at ${a}`); assert.ok(world.height(L.x + Math.cos(a) * DUCK_RING, L.z + Math.sin(a) * DUCK_RING) < 0, `the duck pond is dry at ${a}`); }
});
test('three minutes of life with a child in every region: nobody drowns, sticks in a wall, wanders off or breaks', () => {
  const g = make(), spots = [[0, 24], [2, 116], [-112, 96], [120, -86], [160, 54], [-112, -50], [28, -90]], p = g.child(...spots[0]); let worst = 0;
  for (const s of spots) {
    move(p, ...s); g.run(26);
    for (const c of g.wild.flock) { if (c.d > 40 || c.climb != null) continue; assert.ok(world.height(c.x, c.z) > 0.1, `${c.kind} in the water`); assert.ok(!inWall(c), `${c.kind} in a wall ${c.x},${c.z}`); worst = Math.max(worst, Math.hypot(c.x - c.hx, c.z - c.hz)); }
    for (const c of g.wild.all) for (const v of [c.x, c.y, c.z, c.yaw, c.pitch, c.flap, c.turn]) assert.ok(Number.isFinite(v), c.kind);
    for (const n of g.folk.list) assert.ok([n.x, n.y, n.z, n.yaw].every(Number.isFinite)); assert.ok(g.gfx.bones.every(Number.isFinite));
    const f = g.frame(16 / 9); assert.ok(f.critters.reduce((a, c) => a + c.n, 0) > 15, `quiet at ${s}`); for (const c of f.critters) assert.ok(c.data.subarray(0, c.n * 16).every(Number.isFinite), c.mesh);
  }
  assert.ok(worst < 46);
});
test('a pat makes a friend who follows, then goes home', () => {
  const g = make(), c = g.wild.flock.find((q) => q.kind === 'bunny'), p = g.child(c.x + 1, c.z); g.run(0.1); g.wild.pat(p, c); assert.equal(c.fan, p); g.run(2.5);
  const x = p.x; move(p, p.x + 6, p.z + 3); g.run(4); assert.ok(p.x > x && Math.hypot(c.x - p.x, c.z - p.z) < 4, 'came along'); g.run(26); assert.equal(c.fan, null); g.leave(p); g.run(0.2);
});
test('birds swirl up when a child runs through and settle again; everybody may join a parade', () => {
  const g = make(), f = g.wild.flocks[0], A = f.stops[0], p = g.child(A[0] + 8, A[1]); g.run(0.5); f.rest = 99; assert.ok(f.t < 0); move(p, A[0] + 1, A[1]); p.speed = 5; g.wild.fly(f, 1 / 30); assert.ok(f.t >= 0, 'they take off');
  let top = 0; g.run(12, () => { for (const b of f.birds) top = Math.max(top, b.y - world.height(b.x, b.z)); }); assert.ok(top > 4, `only ${top} m up`); assert.ok(f.t < 0 && f.at !== 0, 'landed somewhere new');
  const n = g.folk.list.find((q) => q.does === 'chat'), c = g.wild.flock.find((q) => q.kind === 'deer'); move(p, n.x + 2, n.z); Object.assign(c, { x: p.x + 1, z: p.z + 2, y: p.y }); p.dance = 0; p.danceT = 0; g.run(1.6); assert.equal(n.lead, p); assert.equal(c.lead, p); g.leave(p); assert.equal(n.lead, null); assert.equal(c.lead, null); g.run(2);
});
test('neighbours greet a child, trade a high five and skip out of the way of cars', () => {
  const g = make(), n = g.folk.list.find((q) => q.does === 'chat'), p = g.child(n.x + 1.5, n.z + 1); g.run(1); assert.ok(n.stop > 0, 'hello'); g.folk.five(p, n); assert.ok(n.joy > 0); g.run(4);
  const o = g.cars[0]; Object.assign(o, { x: n.x, z: n.z - 1, y: n.y, speed: 6 }); const d = Math.hypot(n.x - o.x, n.z - o.z); g.folk.update(1 / 30); assert.ok(Math.hypot(n.x - o.x, n.z - o.z) > d);
});

test('a seamless skin is closed, faces outward and never loses a thin tip', () => {
  for (const q of [1, 0.5]) {
    const m = new MeshBuilder(q); skin(m, [ball(0, 0, 0, 0.2), limb([0.1, 0, 0], [0.6, 0.1, 0], 0.08, 0.004, { bone: 1 })]); const edges = new Set(), at = (k) => m.p.slice(k * 3, k * 3 + 3);
    for (let t = 0; t < m.i.length; t += 3) {
      const [a, b, c] = m.i.slice(t, t + 3), A = at(a), u = at(b).map((v, i) => v - A[i]), w = at(c).map((v, i) => v - A[i]), N = m.n.slice(a * 3, a * 3 + 3);
      assert.ok((u[1] * w[2] - u[2] * w[1]) * N[0] + (u[2] * w[0] - u[0] * w[2]) * N[1] + (u[0] * w[1] - u[1] * w[0]) * N[2] > -1e-6, 'inside out'); for (const e of [[a, b], [b, c], [c, a]]) edges.add(e.join());
    }
    for (const e of edges) assert.ok(edges.has(e.split(',').reverse().join()), 'a hole'); assert.ok(Math.max(...m.p.filter((_, k) => k % 3 === 0)) > 0.58, 'the tip is missing');
    for (let k = 0; k < m.count; k++) if (m.p[k * 3] < -0.05) assert.equal(m.b[k * 5], 0, 'a shape without a joint stays on the one it was given');
  }
});
test('figurines keep the shape of the model with far fewer triangles', () => {
  const P = buildCritter('deer', 1), T = thin(P, 0.05), box = (q) => { const f = new Float32Array(q.data.buffer), r = [9, -9]; for (let k = 0; k < q.count; k++) { r[0] = Math.min(r[0], f[k * 7 + 1]); r[1] = Math.max(r[1], f[k * 7 + 1]); } return r; };
  assert.ok(T.index.length < P.index.length * 0.6, `${T.index.length} of ${P.index.length}`); assert.ok(Math.max(...T.index) < T.count); box(P).forEach((v, k) => assert.ok(Math.abs(v - box(T)[k]) < 0.06));
});
