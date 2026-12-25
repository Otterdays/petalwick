// Moonpetal Isle: built well, every climb walkable, nobody stuck, everything works for one child or five,
// and every ride lets go cleanly.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { }; // Input registers key listeners in the browser
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js'),
  { Game } = await import('../src/game/game.js'), { Player } = await import('../src/game/player.js'), { Pad } = await import('../src/core/input.js'),
  { ROWS, ROW_W, BONE0 } = await import('../src/gfx/layout.js'), { PROPS } = await import('../src/world/props.js'),
  { MeshBuilder } = await import('../src/gfx/meshbuilder.js'), { PLAYERS } = await import('../src/brand.js'),
  { OBS, RAMP, RAMP_STEP, POOL, MOONS, CHOIR, choirAt, FLOWERS, WILLOW, CAVE, DOCK, ARCH, VOYAGE, arrival } = await import('../src/world/isles/moon-sites.js'),
  { leafStair } = await import('../src/world/isles/moon-props.js'),
  isle = (await import('../src/world/isles/moon-land.js')).default,
  M = await import('../src/game/isles/moon-meshes.js'), { ROWS: MOON_ROWS } = await import('../src/game/isles/moon.js'),
  { HERDS, SPOTS } = await import('../src/world/isles/moon.js');

const world = new World();
const W2 = (x, z) => [isle.x + x, isle.z + z];
const mine = world.props.filter((p) => p.type.startsWith('moon'));
const moonStars = world.stars.filter(([x, , z]) => Math.hypot(x - isle.x, z - isle.z) < isle.r + 10);
const h = (x, z) => world.height(isle.x + x, isle.z + z);

// ---------------------------------------------------------------- shapes
const badFraction = (p, n, index) => {
  let bad = 0, all = 0;
  for (let k = 0; k < index.length; k += 3) {
    const [a, b, c] = [index[k], index[k + 1], index[k + 2]], A = p(a), B = p(b), C = p(c);
    const u = B.map((v, i) => v - A[i]), v = C.map((w, i) => w - A[i]);
    const g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], N = n(a).map((x, i) => x + n(b)[i] + n(c)[i]);
    if (Math.hypot(...g) < 1e-7) continue; all++;
    if (g[0] * N[0] + g[1] * N[1] + g[2] * N[2] < -1e-7) bad++;
  }
  return bad / (all || 1);
};
const built = (type, d, v) => { const m = new MeshBuilder(); PROPS[type].build(m, d, v); return m; };

test('isle props: fourteen kinds, triangles face outward, detail gets cheaper, within the vertex budget', () => {
  const kinds = new Set(mine.map((p) => p.type));
  assert.equal(kinds.size, 14, [...kinds].join());
  let total = 0; const seen = new Set();
  for (const p of mine) {
    const v = [0, 1, 2].map((d) => built(p.type, d, p.v));
    total += v.reduce((s, m) => s + m.count, 0);
    const key = `${p.type}:${p.type === 'moonflower' || p.type === 'moonchime' || p.type === 'moonstep' ? p.v : ''}`;
    if (seen.has(key)) continue; seen.add(key);
    for (const [d, m] of v.entries()) {
      assert.ok(m.p.every(Number.isFinite) && m.n.every(Number.isFinite), `${key} lod${d} has a broken number`);
      const bad = badFraction((i) => m.p.slice(i * 3, i * 3 + 3), (i) => m.n.slice(i * 3, i * 3 + 3), m.i);
      assert.ok(bad < 0.02, `${key} lod${d}: ${(bad * 100).toFixed(1)}% of triangles face inward`);
    }
    assert.ok(v[0].i.length >= v[1].i.length && v[1].i.length >= v[2].i.length, `${key} ${v.map((m) => m.i.length / 3)}`);
  }
  console.log(`moon props ${mine.length} placed, ${total} vertices over three levels`);
  assert.ok(total <= 160_000, `over budget: ${total}`);
});

const makeGame = () => {
  const paint = new Paint((x, z) => world.height(x, z)), t = { v: 0 }, meshes = {}, spawned = { n: 0 }, notes = [];
  const gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { spawned.n++; }, setFixed() { }, addBlob() { }, setMesh(n, P) { meshes[n] = P; } };
  const sound = { fx() { }, update() { }, beat: () => t.v * 1.73, level: [0, 0, 0, 0, 0], ctx: { state: 'running', currentTime: 0 }, sfx: {}, tone: (f) => notes.push(f) };
  const g = new Game({ world, paint, gfx, sound, input: { rumble() { } } });
  g.dress = () => { }; Object.assign(g, { clock: t, meshes, spawned, notes });
  g.moon = g.isles.all.find((s) => s.isle.id === 'moon'); return g;
};
const DT = 1 / 30;
const step = (g) => { g.clock.v += DT; g.update(DT); g.events.length = 0; return g.frame(16 / 9); };
const run = (g, sec, each) => { for (let t = 0; t < sec; t += DT) { each?.(); step(g); } };
const place = (p, x, z, y = null) => {
  p.x = x; p.z = z; p.y = y ?? Math.max(-0.6, world.surface(x, z, 99)); p.vx = p.vy = p.vz = p.speed = 0; p.grounded = true;
  Object.assign(p.cam, { tx: x, ty: p.y, tz: z });
};
const join = (g, x, z, y, name = 'p') => { const pad = new Pad(name, 'pad'), p = g.join(pad); p.ui = null; place(p, x, z, y); return { p, pad }; };
const tap = (g, pad, n) => { pad.press(n, false, DT); pad.press(n, true, DT); step(g); pad.press(n, false, DT); };

test('the moving meshes face outward, fit their bone rows and get cheaper far away', () => {
  const g = makeGame(), moon = g.moon, hooks = moon.hooks;
  const all = {
    moonsky: [(d) => M.buildSky(d), moon.sky], moonpetals: [(d) => M.buildPetals(moon.petals, d), moon.flower],
    moonsing: [(d) => M.buildSingers(moon.crystals, d), moon.singers], moonlant: [(d) => M.buildLanterns(hooks, hooks.map((_, k) => PLAYERS[k % PLAYERS.length].color), CHOIR.n * 2, d), moon.singers],
    moonboat: [(d) => M.buildBoat(d), moon.boat.rig],
  };
  let total = 0;
  for (const [name, [make, rig]] of Object.entries(all)) {
    assert.ok(rig.s.n <= 30, `${name}: ${rig.s.n} bones do not fit one row`);
    assert.ok(MOON_ROWS.includes(rig.row), `${name} is on somebody else's row ${rig.row}`);
    const lods = [0, 1].map(make);
    for (const [d, P] of lods.entries()) {
      assert.ok(P.count < 65536, `${name} lod${d} too big for 16-bit indices`);
      const f = new Float32Array(P.data.buffer), i8 = new Int8Array(P.data.buffer);
      for (let k = 0; k < P.count; k++) { assert.ok(Number.isFinite(f[k * 7] + f[k * 7 + 1] + f[k * 7 + 2]), name); assert.ok(P.data[k * 28 + 20] < rig.s.n, `${name}: bone out of range`); }
      const bad = badFraction((i) => [f[i * 7], f[i * 7 + 1], f[i * 7 + 2]], (i) => [i8[i * 28 + 12], i8[i * 28 + 13], i8[i * 28 + 14]], P.index);
      assert.ok(bad < 0.03, `${name} lod${d}: ${(bad * 100).toFixed(1)}% inward`);
      total += P.count;
    }
    assert.ok(lods[1].count < lods[0].count, `${name} is not cheaper far away`);
  }
  console.log(`moving meshes: ${total} vertices over two levels`);
  assert.ok(total < 40_000);
});

// ---------------------------------------------------------------- walking it
const world2 = world;
/** drive the game's own movement code: head for (tx, tz) until standing there, or give up */
function go(p, tx, tz, { sec = 14, near = 0.45 } = {}) {
  const g = { world: world2, fx() {}, rumble() {}, burst() {}, dust() {}, splash() {} };
  p.pad = { on: { jump: false, run: false }, hit: { jump: false } };
  for (let t = 0; t < sec; t += 1 / 60) {
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d < near && p.grounded) return true;
    const k = Math.min(1, d / 1.6) / (d || 1);
    Player.prototype.foot.call(p, g, 1 / 60, dx * k, dz * k, Math.min(1, d / 1.6), true);
  }
  return false;
}
const doll = (x, z, y = world.surface(x, z, 99)) => ({ x, y, z, vx: 0, vy: 0, vz: 0, yaw: 0, moveYaw: 0, lean: 0, speed: 0, grounded: true, coyote: 0, buffer: 0, flutter: 1, air: 0, dance: -1, brand: { color: [1, 1, 1] } });
const walk = (p, pts, what) => { for (const [x, z] of pts) assert.ok(go(p, x, z), `${what}: stuck on the way to ${(x - isle.x).toFixed(1)},${(z - isle.z).toFixed(1)}, at ${(p.x - isle.x).toFixed(1)},${p.y.toFixed(1)},${(p.z - isle.z).toFixed(1)}`); };
const level = (p, y, what) => assert.ok(Math.abs(p.y - y) < 0.08, `${what}: height ${p.y.toFixed(2)}, wanted ${y.toFixed(2)}`);
/** a point r metres out from (cx, cz), angle a */
const ring = (cx, cz, a, r) => W2(cx + Math.sin(a) * r, cz + Math.cos(a) * r);
const obs = (a, r) => ring(OBS.x, OBS.z, OBS.ry + a, r);

test('the observatory: walk in under the arches, up the ramp, all round the balcony and down, without one jump', () => {
  const hill = h(OBS.x, OBS.z);
  const p = doll(...obs(0, 19)); walk(p, [obs(0, 11.5), obs(0, 8), obs(0, 4)], 'into the hall'); level(p, hill + OBS.floor, 'the hall floor');
  walk(p, [obs(0, 8), obs(0, 13), obs(RAMP.a0 - 0.2, 12.25)], 'to the foot of the ramp');
  const up = []; for (let a = RAMP.a0 + 0.12; a < RAMP.a1 + 0.1; a += 0.14) up.push(obs(a, RAMP.r));
  walk(p, up, 'up the ramp'); level(p, hill + OBS.balcony, 'top of the ramp');
  const a1 = RAMP.a0 + (RAMP.steps + 0.5) * RAMP_STEP;
  walk(p, [obs(a1, 9)], 'on to the balcony');
  const round = []; for (let a = a1 + 0.35; a < a1 + Math.PI * 2; a += 0.35) round.push(obs(a, 8.8));
  walk(p, round, 'round the balcony'); level(p, hill + OBS.balcony, 'balcony');
  walk(p, [obs(a1, 9), obs(a1, RAMP.r)], 'back to the ramp');
  walk(p, [...up].reverse(), 'down the ramp'); walk(p, [obs(RAMP.a0 - 0.3, 13)], 'off the ramp'); level(p, world.height(p.x, p.z), 'the ground');
});
test('every moonflower: walk its leaf stair to the heart and back down', () => {
  FLOWERS.forEach((f, n) => {
    const [x, z, height, a0] = f, y = h(x, z), stair = leafStair(f);
    const p = doll(...ring(x, z, a0 - 0.55, 3.2), undefined);
    const path = [ring(x, z, a0 - 0.3, 2.85), ...stair.map((q) => ring(x, z, q.a, 2.85))];
    walk(p, path, `flower ${n} up`);
    walk(p, [ring(x, z, arrival(f) - 0.15, 1.2), W2(x, z + 0.8)], `flower ${n} heart`); level(p, y + height, `flower ${n}`);
    walk(p, [ring(x, z, arrival(f) - 0.15, 1.2), ...path.reverse()], `flower ${n} down`);
    assert.ok(p.y - world.height(p.x, p.z) < 0.6, `flower ${n}: never got down`);
  });
});
test('the crystal cave, the moon pool, the crystals, the landing, the gate and the willow are all walked in and out', () => {
  const c = (a, r) => ring(CAVE.x, CAVE.z, CAVE.ry + a, r);
  let p = doll(...c(0, 12)); walk(p, [c(0, 7), c(0, 2), c(1.2, 3.5), c(3.14, 3), c(-1.2, 3.5), c(0, 2), c(0, 12)], 'the cave');
  const car = { x: 0, y: h(CAVE.x, CAVE.z), z: 0 };
  [car.x, car.z] = c(Math.PI / 2, 7.2); assert.ok(world.push(car, 0.3, 1.4), 'the cave wall lets you through');
  const q = (dx, dz) => W2(POOL.x + dx, POOL.z + dz);
  p = doll(...q(-16, 9)); walk(p, [q(-9, 3), q(-4, -1), q(0, 4), q(-12, 9)], 'wading across the pool');
  assert.ok(p.y > -0.62);
  p = doll(...W2(CHOIR.x, CHOIR.z + 12)); walk(p, [W2(CHOIR.x, CHOIR.z), ...Array.from({ length: CHOIR.n }, (_, k) => ring(CHOIR.x, CHOIR.z, (k / CHOIR.n) * Math.PI * 2 + 0.45, 5.3)), W2(CHOIR.x, CHOIR.z + 12)], 'the choir');
  p = doll(...W2(DOCK.x - 8, DOCK.z + 2)); walk(p, [W2(DOCK.x, DOCK.z), W2(DOCK.x + 8, DOCK.z)], 'the landing');
  p = doll(...W2(52, 30)); walk(p, [W2(ARCH.x, ARCH.z), W2(10, 6)], 'through the gate');
  const car2 = { x: 0, y: h(ARCH.x, ARCH.z), z: 0 };
  [car2.x, car2.z] = W2(ARCH.x, ARCH.z); assert.ok(!world.push(car2, 1.45, 1.4), 'a car cannot pass the gate');
  p = doll(...W2(WILLOW.x, WILLOW.z - 10)); walk(p, [W2(WILLOW.x, WILLOW.z - 2.5), W2(WILLOW.x + 3, WILLOW.z + 1), W2(WILLOW.x, WILLOW.z + 8)], 'under the willow');
});

test('nobody can get trapped: from everywhere a child can walk or jump to, there is a way out', () => {
  const STEP = 0.5;
  const places = [['observatory', OBS.x, OBS.z, 20], ['cave', CAVE.x, CAVE.z, 11], ['pool', POOL.x, POOL.z, 18], ['choir', CHOIR.x, CHOIR.z, 11],
    ['willow', WILLOW.x, WILLOW.z, 7], ['landing', DOCK.x, DOCK.z, 7], ['gate', ARCH.x, ARCH.z, 9], ...FLOWERS.map(([x, z], n) => ['flower' + n, x, z, 6])];
  for (const [name, lx, lz, R] of places) {
    const ox = isle.x + lx, oz = isle.z + lz, n = Math.round(R * 2 / STEP) + 1, ids = new Map(), nodes = [], back = [], out = [];
    const node = (i, j, y) => {
      const key = `${i},${j},${Math.round(y * 5)}`;
      if (!ids.has(key)) { ids.set(key, nodes.length); nodes.push([i, j, y]); back.push([]); if (i === 0 || j === 0 || i === n - 1 || j === n - 1) out.push(nodes.length - 1); }
      return ids.get(key);
    };
    const X = (i) => ox - R + i * STEP, Z = (j) => oz - R + j * STEP;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (const y of [world.height(X(i), Z(j)) + 0.1, 99]) {
      const t = { x: X(i), z: Z(j), y: Math.max(-0.62, world.surface(X(i), Z(j), y)) };
      if (!world.push(t, 0.25)) node(i, j, t.y);
    }
    for (let q = 0; q < nodes.length; q++) {
      const [i, j, y] = nodes[q];
      for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
        if (a < 0 || b < 0 || a >= n || b >= n) continue;
        for (const lift of [0, 1.7]) { // walk (or drop), then jump
          const t = { x: X(a), y: y + lift, z: Z(b) };
          if (world.push(t, 0.25)) continue;
          const k = node(a, b, Math.max(-0.62, world.surface(X(a), Z(b), y + lift)));
          back[k].push(q);
        }
      }
    }
    const free = new Uint8Array(nodes.length), queue = [...out];
    for (const k of queue) free[k] = 1;
    while (queue.length) for (const q of back[queue.pop()]) if (!free[q]) { free[q] = 1; queue.push(q); }
    const stuck = nodes.findIndex((_, k) => !free[k]);
    assert.ok(stuck < 0, stuck < 0 ? '' : `${name}: trapped at ${(X(nodes[stuck][0]) - isle.x).toFixed(1)},${(Z(nodes[stuck][1]) - isle.z).toFixed(1)} height ${nodes[stuck][2].toFixed(2)}`);
  }
});

test('stars, spots and herds are in good places', () => {
  assert.ok(moonStars.length >= 15 && moonStars.length <= 20, `${moonStars.length} stars`);
  for (const [x, y, z] of moonStars) for (const s of world.solids) assert.ok(!(y - 0.1 > s.y0 && y + 0.1 < s.y1 && world.inside(s, x, z)), `star inside something at ${x - isle.x},${y},${z - isle.z}`);
  assert.ok(SPOTS.length >= 2 && SPOTS.length <= 4);
  for (const [kind, x, z] of HERDS) assert.ok(h(x, z) > 0.8, `${kind} in the sea at ${x},${z}`);
  // the lantern keeps 5 m of room
  const [lx, lz] = W2(...isle.lantern);
  for (const s of world.solids) if (s.y1 > world.height(lx, lz) + 0.6 && Math.hypot(s.x - lx, s.z - lz) > 0.1) assert.ok(Math.hypot(s.x - lx, s.z - lz) - s.R > 5 - 1.6, `something crowds the lantern at ${s.x - isle.x},${s.z - isle.z}`);
});

// ---------------------------------------------------------------- playing
test('the orrery spins for one child, and two together call a party', () => {
  const g = makeGame(), moon = g.moon, a = join(g, ...obs(0, 6), moon.floor, 'a'), angle = moon.angle[0];
  run(g, 0.5); const idle = moon.angle[0] - angle;
  assert.equal(a.p.prompt?.text, 'Spin the planets'); tap(g, a.pad, 'use');
  const before = moon.angle[0]; run(g, 0.5);
  assert.ok(Math.abs(moon.angle[0] - before) > Math.abs(idle) * 3, 'did not spin faster');
  assert.equal(moon.danced, -99);
  const b = join(g, ...obs(1.6, 6), moon.floor, 'b'); run(g, 0.2); tap(g, b.pad, 'use');
  assert.ok(moon.danced > 0, 'two spinning together should make the planets dance');
  run(g, 25); assert.ok(moon.spin < 0.05, 'they settle down again');
});
test('the telescope turns where a child looks and finds something', () => {
  const g = makeGame(), moon = g.moon, [x, z] = obs(3.9, 8.8), a = join(g, x, z, moon.balcony);
  run(g, 0.3); assert.equal(a.p.prompt?.text, 'Look far'); tap(g, a.pad, 'use');
  assert.ok(moon.found); const before = g.spawned.n; run(g, 4);
  assert.ok(g.spawned.n > before + 50, 'nothing showed in the sky');
  assert.ok(Math.abs(Math.atan2(Math.sin(moon.domeYaw - moon.domeGoal), Math.cos(moon.domeYaw - moon.domeGoal))) < 0.2, 'the dome did not turn');
  run(g, 2); assert.equal(moon.found, null);
});
test('the singing crystals: touch one and it sings; together they answer; all seven make a chorus', () => {
  const g = makeGame(), moon = g.moon, a = join(g, ...W2(CHOIR.x, CHOIR.z), undefined, 'a'), b = join(g, ...W2(CHOIR.x + 1, CHOIR.z), undefined, 'b');
  const at = (p, k) => { const [x, z] = choirAt(k); place(p, ...W2(x * 1 + (CHOIR.x - x) * 0.17, z * 1 + (CHOIR.z - z) * 0.17)); };
  run(g, 0.3); const n0 = g.notes.length;
  at(a.p, 0); run(g, 0.2); assert.ok(moon.ring[0] > 0.5, 'silent crystal'); assert.ok(g.notes.length > n0);
  at(b.p, 3); run(g, 0.6); assert.ok(moon.ring[1] > 0.1 && moon.ring[2] > 0.1, 'no ripple between two children');
  for (let k = 0; k < CHOIR.n; k++) { at(k & 1 ? b.p : a.p, k); run(g, 0.25); }
  assert.equal(moon.choruses, 1);
  run(g, 4); assert.ok(moon.ring.every((r) => r < 0.9), 'the ringing fades');
});
test('star lanterns take each child\'s own colour, fill all ten hooks and never run out', () => {
  const g = makeGame(), moon = g.moon; moon.build(g.gfx);
  const kids = PLAYERS.map((_, k) => join(g, ...W2(WILLOW.x + Math.sin(k) * 2.5, WILLOW.z + Math.cos(k) * 2.5), undefined, 'w' + k));
  assert.equal(kids.length, PLAYERS.length);
  run(g, 0.3);
  for (let round = 0; round < 3; round++) for (const [k, { p, pad }] of kids.entries()) {
    run(g, 0.3); assert.equal(p.prompt?.text, 'Hang a star', `child ${k} has no prompt`);
    tap(g, pad, 'use'); assert.equal(moon.hung[(moon.count - 1) % WILLOW.hooks], p.brand.color);
    run(g, 1.3);
  }
  assert.equal(moon.count, PLAYERS.length * 3); assert.ok(moon.hung.every(Boolean)); assert.ok(g.meshes.moonlant && g.meshes.moonlantL);
});
test('the moon pool is floaty and its moons give a soft hop', () => {
  const g = makeGame(), moon = g.moon, [mx, my, mz] = moon.moons[2], { p } = join(g, mx, mz, my + 3);
  p.grounded = false; let hops = 0, was = false, top = 0, air = 0;
  run(g, 6, () => { if (was && !p.grounded && p.vy > 3) hops++; was = p.grounded; top = Math.max(top, p.y); if (!p.grounded) air += DT; });
  assert.ok(air > 2, 'not floaty enough'); assert.ok(p.grounded, 'never came to rest'); assert.ok(Math.abs(p.y - my) < 0.1, 'slid off the moon');
  // the same fall on land is over much sooner
  const t = (x, z, y) => { const s = makeGame(), q = join(s, x, z, y).p; q.grounded = false; let n = 0; while (!q.grounded && n < 300) { step(s); n++; } return n; };
  assert.ok(t(mx, mz, my + 3) > t(...W2(0, -12), h(0, -12) + 3) * 1.3);
});

// ---------------------------------------------------------------- the ride
const aboard = (g, n) => {
  const moon = g.moon, kids = Array.from({ length: n }, (_, k) => join(g, ...W2(DOCK.x + Math.sin(k * 1.2) * 2, DOCK.z + Math.cos(k * 1.2) * 2), undefined, 'k' + k));
  run(g, 0.3);
  for (const { p, pad } of kids) { assert.equal(p.prompt?.text, 'Ride the moon', `prompt: ${p.prompt?.text}`); tap(g, pad, 'use'); assert.equal(p.mode, 'ride'); }
  return { moon, boat: moon.boat, kids };
};
const onGround = (p, what) => {
  assert.equal(p.mode, 'foot', what); assert.ok(!p.host, what); assert.ok(p.grounded, `${what}: still in the air at ${p.y}`);
  assert.ok(p.y >= Math.max(-0.63, world.height(p.x, p.z) - 0.1), `${what}: under the ground`);
  const q = { x: p.x, y: p.y, z: p.z }; assert.ok(!world.push(q, 0.2), `${what}: inside a wall`);
};
test('the moon boat seats five, sails a whole round clear of everything, and comes home', () => {
  const g = makeGame(), { boat, kids } = aboard(g, PLAYERS.length);
  assert.equal(boat.seats.length, 5); assert.equal(new Set(boat.seats.filter(Boolean)).size, PLAYERS.length);
  run(g, 4); assert.ok(boat.sailing, 'all aboard, so off we go');
  let low = 1e9, far = 0, t = 0;
  while (boat.sailing && t < 120) {
    run(g, 0.5); t += 0.5;
    const [x, y, z] = boat.pos; far = Math.max(far, Math.hypot(x - boat.home[0], z - boat.home[2]));
    if (Math.hypot(x - boat.home[0], z - boat.home[2]) > 12) low = Math.min(low, y - 1.5 - Math.max(0, world.height(x, z)));
    for (const s of world.solids) if (Math.hypot(x - s.x, z - s.z) < 30 && s.y1 > y - 1.4 && s.y0 < y + 2.5) assert.ok(!world.inside(s, x, z, 2), `the boat flies through something at ${(x - isle.x).toFixed(0)},${y.toFixed(0)},${(z - isle.z).toFixed(0)}: solid ${(s.x - isle.x).toFixed(1)},${(s.z - isle.z).toFixed(1)} r${s.r} ${s.hx} ${s.y0.toFixed(1)}..${s.y1.toFixed(1)}`);
    for (const { p } of kids) assert.ok(Math.hypot(p.x - x, p.y - y, p.z - z) < 4, 'a child fell out');
  }
  assert.ok(!boat.sailing && t > 40 && t < 100, `a round took ${t} s`); assert.ok(far > 60); assert.ok(low > 1.5, `flew too low: ${low.toFixed(1)}`);
  console.log(`a voyage takes ${t} s, ${boat.path.len.toFixed(0)} m`);
});
test('the moon boat lets go cleanly: at home, in the air, by flying to a friend and by leaving', () => {
  const g = makeGame(), { boat, kids } = aboard(g, PLAYERS.length);
  const [a, b, c, d, e] = kids;
  tap(g, a.pad, 'back'); run(g, 2.5); onGround(a.p, 'hop off at the landing'); assert.equal(boat.seats.filter(Boolean).length, 4);
  run(g, 9); assert.ok(boat.sailing); run(g, 6);
  tap(g, b.pad, 'back'); assert.equal(b.p.mode, 'foot'); run(g, 16); onGround(b.p, 'hop off in mid-air');
  g.leave(d.p); step(g); assert.ok(!boat.seats.includes(d.p)); assert.equal(boat.riders, 2);
  // a child who arrives while it is away floats straight up to it
  place(a.p, ...W2(DOCK.x + 1, DOCK.z)); run(g, 0.3); assert.equal(a.p.prompt?.text, 'Float up aboard'); tap(g, a.pad, 'use'); run(g, 2.5);
  assert.equal(a.p.mode, 'ride'); assert.ok(Math.hypot(a.p.x - boat.pos[0], a.p.z - boat.pos[2]) < 4, 'did not arrive aboard');
  tap(g, a.pad, 'back'); tap(g, e.pad, 'back'); run(g, 16); onGround(a.p, 'hop off again');
  // the last one flies to a friend straight from the seat
  tap(g, c.pad, 'find'); run(g, 4); assert.equal(c.p.mode, 'foot'); assert.ok(!boat.seats.includes(c.p)); run(g, 40);
  assert.equal(boat.riders, 0); assert.ok(!boat.sailing, 'an empty boat comes home'); for (const [k, q] of [e, c].entries()) onGround(q.p, 'last off ' + k);
});
test('a lone child is not kept waiting, and nothing is busy when nobody is near', () => {
  const g = makeGame(), { boat } = aboard(g, 1); run(g, 3.5); assert.ok(boat.sailing);
  const h2 = makeGame(), far = join(h2, 0, 20); run(h2, 1); h2.spawned.n = 0;
  const notes = h2.notes.length; h2.moon.update(DT, false); assert.equal(h2.spawned.n, 0, 'sparkles with nobody there'); assert.equal(h2.notes.length, notes);
  assert.ok(far.p.mode === 'foot' && !h2.moon.busy || Math.hypot(far.p.x - isle.x, far.p.z - isle.z) < 420);
});
test('the dome, petals, crystals and boat write finite bones into their own rows only', () => {
  const g = makeGame(); g.moon.build(g.gfx); join(g, ...W2(0, 0)); run(g, 3);
  const B = g.gfx.bones; assert.ok(B.every(Number.isFinite));
  for (const row of MOON_ROWS) assert.ok(B.slice(row * ROW_W * 4 + BONE0 * 4, row * ROW_W * 4 + (BONE0 + 3) * 4).some((v) => v !== 0), `row ${row} unwritten`);
  const f = g.frame(16 / 9); for (const d of f.draws.filter((q) => String(q.mesh).startsWith('moon'))) assert.ok(g.meshes[d.mesh] && g.meshes[d.low], `${d.mesh} never built`);
});
