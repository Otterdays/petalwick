// The 1 km world: causeways to the far isles, solids that might block them, and the edges of the sky.
// A car is steered by a simple loop (aim at a point a few metres ahead on the path); a child walks the same way.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { };
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js'), { Game } = await import('../src/game/game.js');
const { Pad } = await import('../src/core/input.js'), { EDGE, TOP } = await import('../src/world/terrain.js'), { ROWS, ROW_W } = await import('../src/gfx/layout.js');
const { ISLES } = await import('../src/world/isles/land.js');
const world = new World(), PATHS = world.T.paths.filter((p) => p.way);

const make = () => {
  const gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { }, setFixed() { }, addBlob() { }, setMesh() { } }, t = { v: 0 };
  const sound = { fx() { }, update() { }, beat: () => t.v * 1.73, level: [0, 0, 0, 0] }, input = { rumble() { } };
  const g = new Game({ world, paint: new Paint((x, z) => world.height(x, z)), gfx, sound, input }); g.dress = () => { }; g.clock = t;
  g.tick = (dt) => { t.v += dt; g.update(dt); g.events.length = 0; };
  return g;
};
const finite = (...a) => a.every((v) => Number.isFinite(v));
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); // paths are [x, z, h]; bodies are {x, y, z}
const at = (o) => [o.x, o.z];

test('the causeways: six paths, one per far isle, each from the ring road to its isle', () => {
  assert.equal(PATHS.length, ISLES.length, 'one path per isle');
  for (const [k, P] of PATHS.entries()) {
    const I = ISLES[k], a = P[0], b = P[P.length - 1];
    assert.ok(P.every((p) => finite(p[0], p[1], p[2])), `path ${k} has NaN`);
    const ring = world.T.roadDist(a[0], a[1]);
    assert.ok(ring < 2, `path ${k} starts on the ring road (${ring.toFixed(1)} m away)`);
    assert.ok(Math.hypot(b[0] - I.x, b[1] - I.z) < I.r + 20, `path ${k} ends on its isle`);
    for (let q = 1; q < P.length; q++) assert.ok(dist(P[q], P[q - 1]) < 4, `path ${k} has a gap at ${q}`);
  }
});

test('the causeways never dip into the sea', () => {
  for (const [k, P] of PATHS.entries()) for (const p of P) assert.ok(world.height(p[0], p[1]) > 0.5, `path ${k} at ${p[0].toFixed(0)},${p[1].toFixed(0)} is under water`);
});

test('no prop solid blocks a causeway (tall solids the car or child would bump into)', () => {
  const bad = [];
  for (const [k, P] of PATHS.entries()) for (let q = 0; q < P.length; q++) {
    const [x, z] = P[q], h = world.height(x, z);
    for (const s of world.near(x, z)) if (!s.soft && world.inside(s, x, z, 1.0) && s.y0 < h + 1.3 && s.y1 > h + 0.6) bad.push(`path ${k} @ ${x.toFixed(0)},${z.toFixed(0)} blocked by ${s.y0.toFixed(1)}..${s.y1.toFixed(1)}`);
  }
  assert.equal(bad.length, 0, bad.slice(0, 8).join('\n'));
});

// steer a body along a list of [x, z, h] points: aim ~8 m ahead, turn at a fixed rate, push out of walls
function drive(g, pts, { speed = 9, turn = 2.2, dt = 1 / 30, budget = 6000 } = {}) {
  const o = { x: pts[0][0], y: world.height(...pts[0]), z: pts[0][1], yaw: Math.atan2(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]) }, last = pts.length - 1; let idx = 0, worst = 0, minH = 1e9;
  for (let k = 0; k < budget; k++) {
    while (idx < last && dist(pts[idx], at(o)) < 4) idx++;
    if (idx >= last - 1 && dist(pts[last], at(o)) < 4) return { ok: true, steps: k, worst, minH };
    const T = pts[Math.min(idx + 4, last)], want = Math.atan2(T[0] - o.x, T[1] - o.z);
    let d = Math.atan2(Math.sin(want - o.yaw), Math.cos(want - o.yaw)); o.yaw += Math.max(-turn * dt, Math.min(turn * dt, d));
    o.x += Math.sin(o.yaw) * speed * dt; o.z += Math.cos(o.yaw) * speed * dt; world.push(o, 1.45, 1.4); // as Game.updateCars does
    o.y = world.surface(o.x, o.z, o.y); minH = Math.min(minH, o.y);
    let near = 1e9; for (const p of pts) near = Math.min(near, dist(p, at(o))); worst = Math.max(worst, near);
    if (!finite(o.x, o.y, o.z)) return { ok: false, why: 'NaN' };
  }
  return { ok: false, why: 'stuck', idx, of: last, worst, minH };
}

test('a car drives each causeway out to its isle and back, without getting stuck or falling in the sea', () => {
  const g = make(); assert.ok(g.cars.length > 0);
  for (const [k, P] of PATHS.entries()) for (const way of [P, P.slice().reverse()]) {
    const r = drive(g, way);
    assert.ok(r.ok, `car on path ${k}: ${r.why} ${r.idx ?? ''}/${r.of ?? ''}`);
    assert.ok(r.minH > -0.5, `car in the sea on path ${k}: ${r.minH}`);
    assert.ok(r.worst < 5, `car wandered ${r.worst.toFixed(1)} m off path ${k}`);
  }
});

test('boundaries: a child, a pony and a car stay inside the edge and under the ceiling', () => {
  const g = make(), p = g.join(new Pad('b', 'pad')); p.ui = null;
  // child: beyond the edge, and above the sky
  Object.assign(p, { x: EDGE + 40, z: 0, y: 40, vy: 0, grounded: false, mode: 'foot', comet: null });
  g.tick(1 / 30); assert.ok(Math.hypot(p.x, p.z) <= EDGE + 1e-6, `child past the edge: ${Math.hypot(p.x, p.z)}`);
  Object.assign(p, { x: 0, z: 0, y: TOP - 1, vy: 40, grounded: false, comet: null });
  for (let k = 0; k < 10; k++) g.tick(1 / 30);
  assert.ok(p.y <= TOP + 1e-6, `child above TOP: ${p.y}`);
  // pony and car
  const pony = g.ponies[0], car = g.cars[0];
  pony.x = EDGE + 40; pony.z = 0; pony.vy = 0; car.x = 0; car.z = -EDGE - 40;
  g.tick(1 / 30); assert.ok(Math.hypot(pony.x, pony.z) <= EDGE, 'pony past the edge'); assert.ok(Math.hypot(car.x, car.z) <= EDGE, 'car past the edge');
  pony.y = TOP - 1; pony.vy = 60; car.y = TOP - 1; car.vy = 60; car.grounded = false; pony.grounded = false;
  for (let k = 0; k < 10; k++) g.tick(1 / 30);
  assert.ok(pony.y <= TOP + 1e-6, `pony above TOP: ${pony.y}`); assert.ok(car.y <= TOP + 1e-6, `car above TOP: ${car.y}`);
});
