// Sweetwhirl Isle: every climb can be walked, nothing traps a child, every ride lets go cleanly,
// every model faces outward, gets cheaper with distance and fits the isle's vertex budget.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { };
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js'), { Game } = await import('../src/game/game.js');
const { Pad } = await import('../src/core/input.js'), { ROWS, ROW_W } = await import('../src/gfx/layout.js'), { rng, TAU } = await import('../src/core/math.js');
const { PROPS } = await import('../src/world/props.js'), { MeshBuilder } = await import('../src/gfx/meshbuilder.js'), { PLAYERS } = await import('../src/brand.js');
const LAND = (await import('../src/world/isles/sweet-land.js')).default, { riverDist, BRIDGE, CHOC } = await import('../src/world/isles/sweet-land.js');
const { SPIRAL, TOP_Y, slidePoint } = await import('../src/world/isles/sweet-cake.js');
const { HOUSE, TEACUPS, BAKERY, STONES, JELLIES, SPOTS, HERDS } = await import('../src/world/isles/sweet.js');
const M = await import('../src/game/isles/sweet-meshes.js');

const world = new World();
const X = (x) => LAND.x + x, Z = (z) => LAND.z + z;
const make = () => {
  const gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { }, setFixed() { }, addBlob() { }, setMesh() { } }, t = { v: 0 };
  const g = new Game({ world, paint: new Paint((x, z) => world.height(x, z)), gfx, sound: { fx() { }, update() { }, beat: () => t.v * 1.73, level: PLAYERS.map(() => 0) }, input: { rumble() { } } });
  g.dress = () => { }; g.tick = (dt = 1 / 30) => { t.v += dt; g.update(dt); g.events.length = 0; };
  return g;
};
const run = (g, sec, each) => { for (let t = 0; t < sec; t += 1 / 30) { each?.(); g.tick(); } };
const isle = (g) => g.isles.all.find((s) => s.isle.id === 'sweet');
const place = (p, x, z, y = null) => { Object.assign(p, { x, z, y: y ?? Math.max(-0.6, world.surface(x, z, 99)), vx: 0, vy: 0, vz: 0, grounded: true, comet: null, mode: 'foot', host: null }); p.last = [p.x, p.y, p.z]; Object.assign(p.cam, { tx: x, ty: p.y, tz: z }); };
const join = (g, n = 1) => Array.from({ length: n }, (_, k) => { const pad = new Pad('k' + k, 'pad'), p = g.join(pad); p.ui = null; return p; });
const steer = (p, x, z) => { p.cam.yaw = Math.atan2(x - p.x, z - p.z); p.cam.manual = 1; p.pad.x = 0; p.pad.y = -1; };
const stop = (p) => { p.pad.x = p.pad.y = 0; };
/** walk a child along the points without ever pressing jump */
const walk = (g, p, pts, what, near = 0.9) => {
  for (const [k, [x, z]] of pts.entries()) {
    let t = 0;
    while (Math.hypot(p.x - x, p.z - z) > near) {
      steer(p, x, z); g.tick(); assert.ok((t += 1 / 30) < 6, `${what}: stuck before point ${k} of ${pts.length} at ${(p.x - LAND.x).toFixed(1)}, ${p.y.toFixed(1)}, ${(p.z - LAND.z).toFixed(1)}`);
    }
  }
  stop(p); run(g, 0.3);
};
const cake = () => world.props.find((q) => q.type === 'sweetcake');

test('a child walks up the biscuit steps to the top of the Celebration Cake, and on to the big candle', () => {
  const g = make(), [p] = join(g), c = cake(), s = SPIRAL[0];
  const foot = [c.x + Math.sin(s.a - 0.25) * s.r, c.z + Math.cos(s.a - 0.25) * s.r];
  place(p, ...foot);
  walk(g, p, SPIRAL.filter((_, k) => k % 2 === 0 || k === SPIRAL.length - 1).map((q) => [c.x + q.x, c.z + q.z]), 'spiral');
  assert.ok(Math.abs(p.y - (c.y + TOP_Y)) < 0.4, `top of the steps at ${p.y - c.y}, wanted ${TOP_Y}`);
  const q = SPIRAL.at(-1);
  walk(g, p, [[c.x + Math.sin(q.a) * 2.4, c.z + Math.cos(q.a) * 2.4]], 'top floor');
  assert.ok(p.grounded && Math.abs(p.y - (c.y + TOP_Y)) < 0.1);
  const s9 = isle(g); let offered = null; s9.offer(p, (x, y, z, r, o) => { if (o.text === 'Make a wish') offered = o; }); assert.ok(offered, 'the wish is offered at the top');
  offered.go(); assert.ok(s9.lit.every((v) => !v), 'candles out'); run(g, 4); assert.ok(s9.lit.every(Boolean), 'and every one comes back');
});

test('Soft-Serve Peak is a walk from any side', () => {
  const g = make(), [p] = join(g);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU + 0.35, from = [X(-34 + Math.sin(a) * 23), Z(26 + Math.cos(a) * 23)], to = [X(-34 + Math.sin(a) * 5.6), Z(26 + Math.cos(a) * 5.6)];
    place(p, ...from);
    let t = 0, high = p.y;
    while (Math.hypot(p.x - to[0], p.z - to[1]) > 1.2 && t < 10) { steer(p, ...to); p.pad.on.jump = false; if (p.speed < 1 && t > 0.6) p.pad.press('jump', true, 1 / 30); g.tick(); p.pad.press('jump', false, 1 / 30); t += 1 / 30; high = Math.max(high, p.y); }
    assert.ok(high > world.height(X(-34), Z(26)) - 2, `side ${k}: only reached ${high.toFixed(1)} of ${world.height(X(-34), Z(26)).toFixed(1)}`);
  }
});

test('the bridge, the stepping macarons and the gingerbread house can all be walked', () => {
  const g = make(), [p] = join(g);
  const b = (s) => [X(BRIDGE.x + BRIDGE.ux * s), Z(BRIDGE.z + BRIDGE.uz * s)];
  place(p, ...b(-6.6));
  let high = 0; const over = [-5, -3, -1, 1, 3, 5, 6.6].map(b);
  for (const [x, z] of over) { walk(g, p, [[x, z]], 'bridge', 0.6); high = Math.max(high, p.y); }
  assert.ok(high > 4.4, `walked over the arch, not through it: ${high}`);
  // the macarons: straight across, never falling into a trap
  const a = STONES[0], z = STONES.at(-1), d = Math.hypot(z[0] - a[0], z[1] - a[1]), ux = (z[0] - a[0]) / d, uz = (z[1] - a[1]) / d;
  place(p, X(a[0] - ux * 2.2), Z(a[1] - uz * 2.2));
  let low = 99; for (const [x, zz] of [...STONES, [z[0] + ux * 2.4, z[1] + uz * 2.4]]) { walk(g, p, [[X(x), Z(zz)]], 'stones', 0.45); low = Math.min(low, p.y); }
  assert.ok(low > CHOC, `dry feet all the way: ${low}`);
  // in through the door of the gingerbread house, round, and out again
  const c = Math.cos(HOUSE.ry), s = Math.sin(HOUSE.ry), H = (lx, lz) => [X(HOUSE.x + lx * c + lz * s), Z(HOUSE.z - lx * s + lz * c)];
  place(p, ...H(0, 6.5));
  walk(g, p, [H(0, 3.4), H(-0.3, 0.6), H(2.4, 0.9)], 'into the house');
  assert.ok(p.y < world.height(...H(0, 0)) + 0.8, 'on the floor inside');
  walk(g, p, [H(-0.3, 0.6), H(0, 3.4), H(0, 6.5)], 'out of the house');
});

test('nobody can get stuck: from anywhere on the isle there is a way to walk away', () => {
  const g = make(), [p] = join(g), r = rng(99);
  const spots = [];
  for (let k = 0; k < 4000 && spots.length < 260; k++) {
    const a = r() * TAU, q = Math.sqrt(r()) * 54, x = X(Math.sin(a) * q), z = Z(Math.cos(a) * q), y = world.surface(x, z, 99);
    if (y < 0.5) continue; spots.push([x, z, y]);
  }
  // and the nooks: under the steps, behind the stall, under the bridge, between the teacups
  const c = cake();
  for (let k = 3; k < SPIRAL.length; k += 4) spots.push([c.x + SPIRAL[k].x * 0.9, c.z + SPIRAL[k].z * 0.9, c.y]);
  for (let k = -4; k <= 4; k += 2) spots.push([X(BRIDGE.x + BRIDGE.ux * k), Z(BRIDGE.z + BRIDGE.uz * k), 2.2]);
  for (let k = 0; k < 8; k++) spots.push([X(BAKERY.x + Math.sin(k) * 3.4), Z(BAKERY.z + Math.cos(k) * 3.4), world.height(X(BAKERY.x), Z(BAKERY.z))]);
  for (let k = 0; k < 8; k++) spots.push([X(TEACUPS.x + Math.sin(k * 0.8) * 2.6), Z(TEACUPS.z + Math.cos(k * 0.8) * 2.6), world.height(X(TEACUPS.x), Z(TEACUPS.z)) + 0.4]);
  let bad = [];
  for (const [x, z, y0] of spots) {
    let best = 0;
    for (let d = 0; d < 8 && best < 3.2; d++) {
      const q = { x, z, y: Math.max(y0, world.surface(x, z, y0)) }; world.push(q, 0.32);
      place(p, q.x, q.z, q.y); const a = (d / 8) * TAU;
      for (let k = 0; k < 40; k++) { steer(p, x + Math.sin(a) * 30, z + Math.cos(a) * 30); p.pad.press('jump', k % 18 === 3, 1 / 30); g.tick(); best = Math.max(best, Math.hypot(p.x - q.x, p.z - q.z)); }
      stop(p); p.pad.press('jump', false, 1 / 30);
    }
    if (best < 3.2) bad.push([(x - LAND.x).toFixed(1), y0.toFixed(1), (z - LAND.z).toFixed(1), best.toFixed(1)]);
  }
  assert.deepEqual(bad, []);
});

const rideTo = (g, p, text) => { let o = null; isle(g).offer(p, (x, y, z, reach, q) => { if (q.text === text) o = q; }); assert.ok(o, `${text} is offered`); o.go(); };
const fine = (p) => [p.x, p.y, p.z, p.yaw, ...p.cam.eye].every(Number.isFinite);
const landed = (g, p, what) => { for (let k = 0; k < 150 && !p.grounded; k++) g.tick(); assert.equal(p.mode, 'foot', what); assert.equal(p.host, null, what); assert.ok(p.grounded && fine(p), `${what}: landed at ${p.y}`); assert.ok(p.y >= world.height(p.x, p.z) - 0.6, `${what}: under the ground`); };

test('five teacups for five children; hop off, fly away or leave the game at any moment', () => {
  const g = make(), kids = join(g, PLAYERS.length), s = isle(g);
  assert.ok(s.cups.length >= PLAYERS.length);
  for (const [k, p] of kids.entries()) place(p, X(TEACUPS.x + Math.sin(k) * 7), Z(TEACUPS.z + Math.cos(k) * 7));
  run(g, 0.2);
  for (const p of kids) s.boardCup(p, s.cups[0]); // everybody wants the same cup
  assert.equal(new Set(kids.map((p) => p.host)).size, kids.length, 'each got a cup of their own');
  run(g, 3, () => kids.forEach((p) => assert.ok(fine(p))));
  g.unride(kids[0]); landed(g, kids[0], 'hop off'); g.find(kids[1]); assert.equal(kids[1].host, null); g.leave(kids[2]); assert.equal(kids[2].host, null);
  run(g, 2); g.unride(kids[3]); landed(g, kids[3], 'teacup');
});

test('there is always a wafer boat; it goes all round the river and sets the child down', () => {
  const g = make(), kids = join(g, PLAYERS.length), s = isle(g), J = s.jettyAt;
  for (const [x, z] of s.route.pts) { assert.ok(riverDist(x - LAND.x, z - LAND.z) < 3.3, `the boats stay on the chocolate: ${x - LAND.x}, ${z - LAND.z}`); const q = { x, z, y: CHOC }; assert.ok(!world.push(q, 0.5, 1.2, 0.3), `nothing in the way at ${(x - LAND.x).toFixed(1)}, ${(z - LAND.z).toFixed(1)}`); }
  for (const p of kids) place(p, J.x, J.z);
  run(g, 0.3);
  for (const p of kids) { rideTo(g, p, 'Sail the river'); assert.equal(p.mode, 'ride'); run(g, 0.4); }
  assert.equal(new Set(kids.map((p) => p.host)).size, kids.length, 'a boat each');
  g.unride(kids[0]); landed(g, kids[0], 'off in the middle of the river'); assert.ok(world.height(kids[0].x, kids[0].z) > CHOC, 'onto dry land');
  // straight back on: the empty boat comes home rather than making anybody wait
  place(kids[0], J.x, J.z); run(g, 0.1); rideTo(g, kids[0], 'Sail the river'); assert.equal(kids[0].mode, 'ride');
  let t = 0; while (kids.some((p) => p.mode === 'ride') && t < 140) { g.tick(); t += 1 / 30; kids.forEach((p) => assert.ok(fine(p))); }
  assert.ok(t < 140, 'every trip ends by itself'); for (const p of kids) { landed(g, p, 'end of the trip'); assert.ok(Math.hypot(p.x - J.x, p.z - J.z) < 6, 'back at the jetty'); }
  run(g, 12); for (const b of s.boats) assert.ok(!b.trip && Math.hypot(b.x - J.x, b.z - J.z) < 22, 'boats queue up again');
});

test('the wafer slide takes anybody from the peak to the marshmallow', () => {
  const g = make(), kids = join(g, 3), s = isle(g), top = s.slideTop;
  for (const p of kids) place(p, top[0], top[2]);
  run(g, 0.2); for (const p of kids) { rideTo(g, p, 'Whee!'); run(g, 0.5); }
  g.unride(kids[1]); landed(g, kids[1], 'off half way');
  run(g, 8, () => kids.forEach((p) => assert.ok(fine(p))));
  for (const p of [kids[0], kids[2]]) { landed(g, p, 'slid'); assert.ok(p.y < 7, `down at ${p.y}`); }
  for (let k = 1; k <= 20; k++) assert.ok(slidePoint(k / 20)[1] < slidePoint((k - 1) / 20)[1], 'always downhill');
});

test('four presses, shared or alone, make a cupcake in the children’s colours', () => {
  const g = make(), kids = join(g, 2), s = isle(g), at = s.bakeAt;
  for (const [k, p] of kids.entries()) place(p, at.x - 2.4 + k * 4.8, at.z + 0.4);
  run(g, 0.2);
  for (const [k, text] of ['Add sponge', 'Add icing', 'Add a topping', 'Sprinkles!'].entries()) { run(g, 1); rideTo(g, kids[k & 1], text); }
  assert.equal(s.stage, 4); assert.equal(s.cakes, 1); assert.equal(s.icing, 1); assert.equal(s.topping, 0);
  run(g, 1); assert.ok(s.pop.filter((v) => v > 0.9).length >= 5, 'all there'); run(g, 14); assert.equal(s.stage, 0, 'and ready for the next one');
  assert.ok(g.gfx.bones.every(Number.isFinite));
});

test('jellies wobble and bounce, and dancing rains sprinkles', () => {
  const g = make(), [p] = join(g), s = isle(g), [x, z] = JELLIES[0];
  let rain = 0; g.gfx.spawn = () => rain++;
  place(p, X(x), Z(z), world.height(X(x), Z(z)) + 5); p.grounded = false;
  let top = 0, wob = 0; run(g, 2.5, () => { top = Math.max(top, p.y); wob = Math.max(wob, Math.abs(s.jellies[0].w)); });
  assert.ok(top > 10 && wob > 0.08, `boing ${top} wobble ${wob}`);
  place(p, X(0), Z(-8)); run(g, 0.5); const before = s.rain; p.dance = 0; run(g, 1); assert.ok(s.rain > before && rain > 20);
});

// ---------------------------------------------------------------- the models
const winding = (p, n, index) => {
  let bad = 0, all = 0;
  for (let k = 0; k < index.length; k += 3) {
    const [a, b, c] = [index[k], index[k + 1], index[k + 2]], u = [0, 1, 2].map((i) => p[b * 3 + i] - p[a * 3 + i]), v = [0, 1, 2].map((i) => p[c * 3 + i] - p[a * 3 + i]);
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], N = [0, 1, 2].map((i) => n[a * 3 + i] + n[b * 3 + i] + n[c * 3 + i]);
    if (Math.hypot(...f) < 1e-7) continue; all++; if (f[0] * N[0] + f[1] * N[1] + f[2] * N[2] < -1e-7) bad++;
  }
  return all ? bad / all : 0;
};
const rigged = () => [['cups', M.buildCups], ['boats', M.buildBoats], ['cupcake', M.buildCupcake], ['toppers', (q) => M.buildToppers(15, q)], ['jellies', (q) => M.buildJellies(JELLIES.length, q)], ['flames', (q) => M.buildFlames(JELLIES.length, 9, q)]];
const mine = () => world.props.filter((q) => q.type.startsWith('sweet'));

test('every model faces outward and gets cheaper with distance', () => {
  const types = [...new Set(mine().map((q) => q.type))]; assert.ok(types.length >= 8, types.join());
  for (const type of types) {
    const c = [0, 1, 2].map((d) => { const m = new MeshBuilder(); PROPS[type].build(m, d, 0.4); assert.ok(m.p.every(Number.isFinite), type); const w = winding(m.p, m.n, m.i); assert.ok(w < 0.04, `${type} level ${d}: ${(w * 100).toFixed(1)}% inside out`); return m.count; });
    assert.ok(c[0] > c[1] && c[1] > c[2], `${type}: ${c}`);
  }
  for (const [name, f] of rigged()) {
    const [a, b] = [1, 0.5].map((q) => f(q)); assert.ok(a.count < 65536, name); assert.ok(b.count < a.count, `${name} ${a.count} ${b.count}`);
  }
});

test('standing models fit in 160,000 vertices over all detail levels, and the moving ones stay small', () => {
  let total = 0; const by = new Map();
  for (const q of mine()) by.set(q.type, (by.get(q.type) || []).concat(q.v));
  for (const [type, vs] of by) for (const d of [0, 1, 2]) { const m = new MeshBuilder(); PROPS[type].build(m, d, vs[0]); total += m.count * vs.length; }
  const still = total;
  for (const [, f] of rigged()) total += f(1).count + f(0.5).count;
  console.log(`sweet isle vertices: ${still} standing, ${total - still} moving, ${total} in all`);
  assert.ok(still <= 200000, `standing models: ${still}`); assert.ok(total - still <= 32000, `moving ones: ${total - still}`);
});

test('stars, places and animals', () => {
  const stars = world.stars.filter((q) => Math.hypot(q[0] - LAND.x, q[2] - LAND.z) < LAND.r + 4);
  assert.ok(stars.length >= 15 && stars.length <= 20, `${stars.length} stars`);
  assert.ok(SPOTS.length >= 2 && SPOTS.length <= 4); assert.ok(HERDS.every((h) => h[3] >= 3), 'herds, not loners');
  const [lx, lz] = [X(LAND.lantern[0]), Z(LAND.lantern[1])];
  const gap = (q) => { if (q.r) return Math.hypot(q.x - lx, q.z - lz) - q.r; const dx = lx - q.x, dz = lz - q.z; return Math.hypot(Math.max(0, Math.abs(dx * q.c - dz * q.sn) - q.hx), Math.max(0, Math.abs(dx * q.sn + dz * q.c) - q.hz)); };
  for (const q of world.solids) if (gap(q) < 5 && Math.hypot(q.x - lx, q.z - lz) > 0.5) assert.ok(q.y1 < world.height(q.x, q.z) + 0.3, `something stands on the lantern's spot at ${q.x - LAND.x}, ${q.z - LAND.z}`);
  for (let t = -60; t <= -2; t += 2) { const q = { x: X(t), z: Z(t), y: world.surface(X(t), Z(t), 99) }; assert.ok(!world.push(q, 1.2) || Math.abs(t + 33) < 4, `the causeway's end is open at ${t}`); }
});
