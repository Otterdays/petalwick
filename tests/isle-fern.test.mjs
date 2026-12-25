// Fernwild Isle: every climb can be walked, nobody gets stuck, every ride lets go cleanly, the animals stay whole,
// and everything is within what a small computer can draw.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { }; // Input registers key listeners in the browser
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js'),
  { Game } = await import('../src/game/game.js'), { Player } = await import('../src/game/player.js'), { Pad } = await import('../src/core/input.js'),
  { ROWS, ROW_W, BONE0, playerRow } = await import('../src/gfx/layout.js'), { MeshBuilder } = await import('../src/gfx/meshbuilder.js'),
  { PROPS } = await import('../src/world/props.js'), { PLAYERS } = await import('../src/brand.js'),
  L = await import('../src/world/isles/fern-land.js'), F = await import('../src/world/isles/fern.js'),
  { RUNS, CANOPY_AT } = await import('../src/world/isles/fern-places.js'),
  { ROWS: MINE, MESHES } = await import('../src/game/isles/fern.js'),
  { BIG_BONES, TRIKE_BONES, STEGO_BONES, BIG_SEATS } = await import('../src/actors/dinos.js'),
  { FLY_BONES, CHICK_BONES, CHICKS, EGG_BONES, EGGS, BABY_BONES, BABY_N } = await import('../src/actors/fern-little.js');
const world = new World(), DT = 1 / 30, isle = L.default, X = (x) => isle.x + x, Z = (z) => isle.z + z, H = (x, z) => world.height(X(x), Z(z));
const mine = world.props.filter((p) => Math.hypot(p.x - isle.x, p.z - isle.z) < isle.r + 8);

// ---------------------------------------------------------------- shapes
const facing = (P, N, I) => { // share of triangles that face against their normals
  let bad = 0, all = 0;
  for (let k = 0; k < I.length; k += 3) {
    const [A, B, C] = [0, 1, 2].map((j) => P(I[k + j])), u = B.map((v, i) => v - A[i]), v = C.map((w, i) => w - A[i]);
    const g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], n = [0, 1, 2].map((j) => N(I[k + j])).reduce((s, q) => s.map((w, i) => w + q[i]), [0, 0, 0]);
    if (Math.hypot(...g) < 1e-9) continue; all++;
    if (g[0] * n[0] + g[1] * n[1] + g[2] * n[2] < 0) bad++;
  }
  return bad / all;
};
const HEROES = ['fernBig', 'fernTrike', 'fernStego', 'fernFlyer'];
const BONES = { // mesh -> [row, first bone, how many]
  fernBig: [0, 0, BIG_BONES.length], fernTrike: [1, 0, TRIKE_BONES.length], fernStego: [1, TRIKE_BONES.length, STEGO_BONES.length],
  fernFlyer: [2, 0, FLY_BONES.length], fernEggs: [2, FLY_BONES.length, EGGS * EGG_BONES.length], fernBabies: [2, FLY_BONES.length + EGGS * EGG_BONES.length, EGGS * BABY_N],
  fernChicks: [3, 0, CHICKS * CHICK_BONES.length],
};
test('the animals: whole, facing outward, cheaper from afar, each on its own bones', () => {
  assert.equal(BABY_BONES.length, EGGS);
  for (const row of MINE) { assert.ok(row < ROWS); for (let s = 0; s < PLAYERS.length; s++) assert.notEqual(row, playerRow(s)); }
  assert.equal(new Set(MINE).size, 4);
  for (const [name, make] of Object.entries(MESHES)) {
    const [row, first, n] = BONES[name]; assert.ok(first + n <= 30, `${name} does not fit its row`);
    for (const [other, [r2, f2, n2]] of Object.entries(BONES)) if (other !== name && r2 === row) assert.ok(first + n <= f2 || f2 + n2 <= first, `${name} and ${other} share bones`);
    const count = [];
    for (const q of [1, 0.5]) {
      const m = make(q), f = new Float32Array(m.data.buffer, 0, m.count * 7), i8 = new Int8Array(m.data.buffer), u8 = m.data;
      assert.ok(m.count < 65536, `${name}: sixteen-bit indices`);
      for (let k = 0; k < m.count; k++) {
        for (let a = 0; a < 3; a++) assert.ok(Number.isFinite(f[k * 7 + a]), `${name} has a lost vertex`);
        for (const b of [u8[k * 28 + 20], u8[k * 28 + 21]]) assert.ok(b >= first && b < first + n, `${name} uses bone ${b}`);
      }
      const wrong = facing((k) => [f[k * 7], f[k * 7 + 1], f[k * 7 + 2]], (k) => [i8[k * 28 + 12], i8[k * 28 + 13], i8[k * 28 + 14]], m.index);
      assert.ok(wrong < 0.02, `${name} q${q}: ${(wrong * 100).toFixed(1)}% of faces point inward`);
      count.push(m.count);
    }
    console.log(`${name.padEnd(11)} ${count[0]} near, ${count[1]} far`);
    assert.ok(count[1] < count[0] * 0.45, `${name} is not much cheaper from afar`);
    if (HEROES.includes(name)) assert.ok(count[0] <= 14000, `${name} ${count[0]}`);
  }
});

test('the props: new ones named fern, whole, cheaper with distance, and within the isle\'s budget', () => {
  const names = Object.keys(PROPS).filter((k) => k.startsWith('fern'));
  assert.ok(names.length >= 8 && names.length <= 12, `${names.length} new props`);
  let total = 0;
  const cost = {};
  for (const name of [...new Set(mine.map((p) => p.type))]) {
    const made = [0, 1, 2].map((d) => {
      const m = new MeshBuilder(); PROPS[name].build(m, d, 0.4);
      assert.ok(m.p.every(Number.isFinite), name);
      if (m.count && name.startsWith('fern')) assert.ok(facing((k) => m.p.slice(k * 3, k * 3 + 3), (k) => m.n.slice(k * 3, k * 3 + 3), m.i) < 0.06, `${name} at ${d} faces inward`);
      return m;
    });
    assert.ok(made[0].i.length >= made[1].i.length && made[1].i.length >= made[2].i.length, `${name} does not get cheaper`);
    cost[name] = made.map((m) => m.count);
    if (name.startsWith('fern')) assert.ok(made[0].count <= 25000, `${name} ${made[0].count}`);
  }
  for (const p of mine) total += cost[p.type][0] + cost[p.type][1] + cost[p.type][2];
  console.log(`Fernwild static vertices ${total} in ${mine.length} props`);
  assert.ok(total <= 200000, `${total}`);
  for (const name of names) assert.ok(mine.some((p) => p.type === name), `${name} is never placed`);
});

// ---------------------------------------------------------------- the land
test('the lantern has room, the causeway\'s end is open, and the stars are worth finding', () => {
  const [lx, lz] = isle.lantern, lantern = world.T.height(X(lx), Z(lz));
  for (const s of world.solids) if (s.y1 > lantern + 0.6 && s.y0 < lantern + 4) assert.ok(Math.hypot(s.x - X(lx), s.z - Z(lz)) - (s.r || Math.hypot(s.hx, s.hz)) > 3.4 || Math.hypot(s.x - X(lx), s.z - Z(lz)) < 1.7, `something ${(Math.hypot(s.x - X(lx), s.z - Z(lz))).toFixed(1)} m from the lantern`);
  for (const q of mine) if (q.type !== 'fernsprout') assert.ok(Math.hypot(q.x - X(lx), q.z - Z(lz)) > 5, `${q.type} by the lantern`);
  const way = world.T.paths.find((p) => p.some(([x, z]) => Math.hypot(x - X(0), z - Z(0)) < 1));
  for (const [x, z] of way) if (Math.hypot(x - isle.x, z - isle.z) < isle.r) for (const d of [-1.6, 0, 1.6]) assert.ok(!world.push({ x: x + d, y: world.height(x + d, z), z }, 0.5), `the causeway is blocked at ${(x - isle.x).toFixed(0)},${(z - isle.z).toFixed(0)}`);
  const stars = world.stars.filter(([x, , z]) => Math.hypot(x - isle.x, z - isle.z) < isle.r);
  console.log(`Fernwild stars ${stars.length}`); assert.ok(stars.length >= 15 && stars.length <= 20);
  for (const [x, y, z] of stars) { for (const s of world.solids) assert.ok(!(y - 0.1 > s.y0 && y + 0.1 < s.y1 && world.inside(s, x, z)), `a star is inside something at ${(x - isle.x).toFixed(0)},${(z - isle.z).toFixed(0)}`); assert.ok(Math.abs(y - 1.15 - Math.max(-0.62, world.surface(x, z, y))) < 1.2 || y - world.surface(x, z, y) < 3.2, `a star out of reach at ${(x - isle.x).toFixed(0)},${(z - isle.z).toFixed(0)}`); }
  assert.ok(F.SPOTS.length >= 2 && F.SPOTS.length <= 4); assert.ok(F.HERDS.length);
});

test('the dinosaur walk is clear and dry all the way round', () => {
  const loop = makeLoop(L.LOOP.map(([x, z]) => [X(x), Z(z)]), 14), o = {};
  assert.ok(loop.length > 250);
  for (let s = 0; s < loop.length; s += 0.8) {
    loop.at(s, o); const h = world.height(o.x, o.z), q = { x: o.x, y: h, z: o.z };
    assert.ok(h > 1.2, `wet at ${(o.x - isle.x).toFixed(0)},${(o.z - isle.z).toFixed(0)}`);
    assert.ok(!world.push(q, 2.0, 6), `she would bump into something at ${(o.x - isle.x).toFixed(0)},${(o.z - isle.z).toFixed(0)}`);
  }
});
const { makeLoop } = await import('../src/game/farm.js');

// ---------------------------------------------------------------- walking, with the game's own legs
const quiet = { world, fx() { }, rumble() { }, burst() { }, dust() { }, splash() { } };
const doll = (x, z, y = world.surface(x, z, world.height(x, z) + 0.6)) => ({ x, y, z, vx: 0, vy: 0, vz: 0, yaw: 0, moveYaw: 0, lean: 0, speed: 0, grounded: true, coyote: 0, buffer: 0, flutter: 1, air: 0, dance: -1, brand: { color: [1, 1, 1] }, pad: { on: {}, hit: {} } });
function go(p, tx, tz, sec = 24) {
  for (let t = 0; t < sec; t += 1 / 60) {
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d < 0.45 && p.grounded) return true;
    const k = Math.min(1, d / 3) / (d || 1); Player.prototype.foot.call(p, quiet, 1 / 60, dx * k, dz * k, Math.min(1, d / 3), true);
  }
  return false;
}
const walk = (p, pts, what) => { for (const [x, z] of pts) assert.ok(go(p, x, z), `${what}: stuck going to ${(x - isle.x).toFixed(1)},${(z - isle.z).toFixed(1)}, at ${(p.x - isle.x).toFixed(1)},${p.y.toFixed(1)},${(p.z - isle.z).toFixed(1)}`); };

test('the canopy walk: up, across two vine bridges and down again without one jump', () => {
  const T = L.TREES, on = (k, a, r = 2.3) => [X(T[k][0] + Math.sin(a) * r), Z(T[k][1] + Math.cos(a) * r)];
  const to = (i, j) => Math.atan2(T[j][0] - T[i][0], T[j][1] - T[i][1]), from = (k, f) => Math.atan2(f[0] - T[k][0], f[1] - T[k][1]);
  const round = (k, a, b) => { const turn = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return [0, 0.33, 0.66, 1].map((q) => on(k, a + turn * q)); };
  const [f0, f1] = L.RAMP_FOOT, p = doll(X(f0[0] + 0.0), Z(f0[1] + 1.6));
  const level = (k) => assert.ok(Math.abs(p.y - (CANOPY_AT[2] + T[k][2])) < 0.1, `deck ${k}: at ${p.y.toFixed(2)}`);
  walk(p, [[X(f0[0]), Z(f0[1])], ...round(0, from(0, f0), to(0, 1))], 'first ramp'); level(0);
  walk(p, [on(0, to(0, 1), 3.3), ...round(1, to(1, 0), to(1, 2))], 'first bridge'); level(1);
  walk(p, [on(1, to(1, 2), 3.3), ...round(2, to(2, 1), from(2, f1))], 'second bridge'); level(2);
  walk(p, [on(2, from(2, f1), 3.3), [X(f1[0]), Z(f1[1])]], 'the way down');
  assert.ok(p.y - CANOPY_AT[2] < 0.7);
  assert.equal(RUNS.length, 4);
});
test('Heart Hill: up the flowery trail into the crater and out the front', () => {
  const trail = Array.from({ length: 30 }, (_, k) => { const [x, z] = L.trailAt(k / 29); return [X(x), Z(z)]; }), p = doll(...trail[0]);
  walk(p, [...trail, [X(L.HILL.x), Z(L.HILL.z)]], 'up the trail'); assert.ok(p.y > 15, `only ${p.y.toFixed(1)}`);
  walk(p, [[X(L.HILL.x), Z(L.HILL.z + 13)], [X(L.HILL.x), Z(L.HILL.z + 27)]], 'down the front');
});
test('the cave behind the water, the nest, the drums and the perch can all be walked into and out of', () => {
  const c = Math.cos(L.FALLS.ry), s = Math.sin(L.FALLS.ry), fall = (a, b) => [X(L.FALLS.x + a * c + b * s), Z(L.FALLS.z - a * s + b * c)];
  const p = doll(...fall(0, 7)); walk(p, [fall(0, 2), fall(0, -1.6), fall(1.2, -0.8), fall(0, 2), fall(0, 8)], 'the cave');
  const q = doll(X(L.NEST.x + 7), Z(L.NEST.z)); walk(q, [[X(L.NEST.x), Z(L.NEST.z)], [X(L.NEST.x - 7), Z(L.NEST.z)]], 'the nest');
  for (let k = 0; k < L.DRUMS.n; k++) { const [dx, dz] = F.drumAt(k), d = doll(X(L.DRUMS.x), Z(L.DRUMS.z)); walk(d, [[X(dx), Z(dz)]], 'a drum'); assert.ok(Math.abs(d.y - H(dx, dz) - L.DRUMS.top) < 0.05, `not on top of drum ${k}`); walk(d, [[X(L.DRUMS.x), Z(L.DRUMS.z)]], 'off the drum'); }
  const e = doll(X(L.PERCH.x), Z(L.PERCH.z + 4)); walk(e, [[X(L.PERCH.x), Z(L.PERCH.z)]], 'the perch'); assert.ok(e.y > H(L.PERCH.x, L.PERCH.z) + 0.3);
});
test('nobody can get trapped: from everywhere a child can walk or jump to, there is a way out', () => {
  const STEP = 0.5;
  for (const [what, cx, cz, R] of [['canopy', 37, 6, 24], ['falls', L.FALLS.x, L.FALLS.z, 12], ['crater', L.HILL.x, L.HILL.z, 13], ['nest', L.NEST.x, L.NEST.z, 6], ['drums and perch', 15, 26, 12], ['slide', 26, -31, 10]]) {
    const n = Math.round(R * 2 / STEP) + 1, ids = new Map(), nodes = [], back = [], out = [];
    const node = (i, j, y) => {
      const key = `${i},${j},${Math.round(y * 5)}`;
      if (!ids.has(key)) { ids.set(key, nodes.length); nodes.push([i, j, y]); back.push([]); if (i === 0 || j === 0 || i === n - 1 || j === n - 1) out.push(nodes.length - 1); }
      return ids.get(key);
    };
    const x0 = (i) => X(cx) - R + i * STEP, z0 = (j) => Z(cz) - R + j * STEP;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (const y of [world.height(x0(i), z0(j)) + 0.1, 99]) {
      const t = { x: x0(i), z: z0(j), y: Math.max(-0.62, world.surface(x0(i), z0(j), y)) };
      if (!world.push(t, 0.25)) node(i, j, t.y);
    }
    for (let q = 0; q < nodes.length; q++) {
      const [i, j, y] = nodes[q];
      for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
        if (a < 0 || b < 0 || a >= n || b >= n) continue;
        for (const lift of [0, 1.7]) {
          const t = { x: x0(a), y: y + lift, z: z0(b) };
          if (world.push(t, 0.25)) continue;
          back[node(a, b, Math.max(-0.62, world.surface(x0(a), z0(b), y + lift)))].push(q);
        }
      }
    }
    const free = new Uint8Array(nodes.length), queue = [...out];
    for (const k of queue) free[k] = 1;
    while (queue.length) for (const q of back[queue.pop()]) if (!free[q]) { free[q] = 1; queue.push(q); }
    const stuck = nodes.findIndex((_, k) => !free[k]);
    assert.ok(stuck < 0, stuck < 0 ? '' : `${what}: trapped at ${(x0(nodes[stuck][0]) - isle.x).toFixed(1)},${(z0(nodes[stuck][1]) - isle.z).toFixed(1)} height ${nodes[stuck][2].toFixed(1)}`);
  }
});

// ---------------------------------------------------------------- the game itself, with up to five children
const make = () => {
  const t = { v: 0 }, gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { }, setFixed() { }, addBlob() { }, setMesh() { } };
  const g = new Game({ world, paint: new Paint((x, z) => world.height(x, z)), gfx, sound: { fx() { }, update() { }, beat: () => t.v * 1.73, level: [] }, input: { rumble() { } } });
  g.dress = () => { }; g.clock = t; g.fern = g.isles.all.find((s) => s.isle.id === 'fern'); return g;
};
const step = (g) => { g.clock.v += DT; g.update(DT); g.events.length = 0; return g.frame(16 / 9); };
const run = (g, sec, each) => { for (let t = 0; t < sec; t += DT) { each?.(t); step(g); } };
const place = (p, x, z, y) => { p.x = x; p.z = z; p.y = y ?? Math.max(-0.6, world.surface(x, z, world.height(x, z) + 0.6)); p.vx = p.vy = p.vz = p.speed = 0; p.grounded = true; Object.assign(p.cam, { tx: x, ty: p.y, tz: z }); };
const join = (g, x, z) => { const pad = new Pad('p' + g.players.length, 'pad'), p = g.join(pad); assert.ok(p, 'no room for another child'); p.ui = null; place(p, x, z); p.testPad = pad; return p; };
const tap = (g, p, n) => { p.testPad.press(n, false, DT); p.testPad.press(n, true, DT); step(g); p.testPad.press(n, false, DT); };
const prompt = (g, p) => { step(g); return p.prompt?.text; };
const press = (g, p, text) => { assert.equal(prompt(g, p), text); tap(g, p, 'use'); };
const onFoot = (p, what) => { assert.equal(p.mode, 'foot', what); assert.ok(!p.host, what); assert.ok(p.y > world.height(p.x, p.z) - 0.3, `${what}: under the ground`); assert.ok(Math.hypot(p.x - isle.x, p.z - isle.z) < isle.r, `${what}: off the isle`); };
const bonesFinite = (g) => { for (const row of MINE) for (let k = row * ROW_W * 4 + BONE0 * 4; k < (row + 1) * ROW_W * 4; k++) assert.ok(Number.isFinite(g.gfx.bones[k]), `row ${row}`); };
/** children in a little bunch at a local point */
const bunch = (g, n, x, z) => Array.from({ length: n }, (_, k) => join(g, X(x) + (k % 3) * 0.7, Z(z) + Math.floor(k / 3) * 0.7));

test('the long-neck bows, carries all five round the isle and sets every one of them down', () => {
  const g = make(), kids = bunch(g, 5, 4, 36); run(g, 0.5);
  const big = g.fern.big; run(g, 2.5);
  assert.ok(big.down > 0.95, 'she did not bow'); const head = big.head(); assert.ok(head[1] - big.y < 1.9, `her head is ${(head[1] - big.y).toFixed(1)} up`);
  for (const p of kids) { place(p, head[0], head[2] + 1.2); press(g, p, 'Ride up'); assert.equal(p.mode, 'ride'); }
  run(g, 4); assert.equal(big.riders.length, 5);
  assert.deepEqual(kids.map((p) => p.fern.seat).sort(), [0, 1, 2, 3, 4]);
  for (const p of kids) assert.ok(p.y > big.y + 4.4, `still low: ${(p.y - big.y).toFixed(1)}`);
  for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) assert.ok(Math.hypot(kids[i].x - kids[j].x, kids[i].z - kids[j].z) > 0.8, 'two children in one seat');
  run(g, 4); assert.equal(big.state, 'walk'); const at = [big.x, big.z]; run(g, 20); assert.ok(Math.hypot(big.x - at[0], big.z - at[1]) > 20, 'not walking');
  let far = 0; run(g, big.loop.length / 3.1 + 8, () => { far = Math.max(far, Math.hypot(big.x - isle.x, big.z - isle.z)); assert.ok(big.y > 1.5); });
  assert.ok(far < isle.r - 8); assert.equal(big.riders.length, 5, 'somebody fell off');
  bonesFinite(g);
  tap(g, kids[0], 'jump'); tap(g, kids[1], 'back'); for (const p of kids.slice(2)) tap(g, p, 'back');
  assert.equal(big.riders.length, 0); run(g, 2.5);
  for (const p of kids) { onFoot(p, 'after the long-neck'); assert.ok(p.grounded); assert.ok(!world.push({ x: p.x, y: p.y, z: p.z }, 0.2), 'inside something'); }
});
test('a child can flag her down while she is walking, and hop off half way up', () => {
  const g = make(), [a] = bunch(g, 1, 4, 36); run(g, 3);
  const big = g.fern.big; big.state = 'walk'; big.s = 60; run(g, 6);
  place(a, big.x + 3.5 * Math.cos(big.yaw), big.z - 3.5 * Math.sin(big.yaw)); press(g, a, 'Ride up'); run(g, 0.3); assert.equal(big.state, 'stop');
  const s = big.s; run(g, 1.5); assert.ok(big.s - s < 4); tap(g, a, 'jump'); run(g, 2); onFoot(a, 'off half way'); assert.equal(big.riders.length, 0);
});
test('the three-horn is fed, ridden two up, steered about and left', () => {
  const g = make(), [a, b, c] = bunch(g, 3, 4, 3); run(g, 1);
  const tr = g.fern.trike; const m = tr.mouth(); place(a, m[0] + Math.sin(tr.yaw) * 0.5, m[2] + Math.cos(tr.yaw) * 0.5); press(g, a, 'Feed'); run(g, 4); assert.ok(tr.eat <= 0);
  place(a, tr.x + Math.cos(tr.yaw) * 1.7, tr.z - Math.sin(tr.yaw) * 1.7); press(g, a, 'Ride');
  place(b, tr.x - Math.cos(tr.yaw) * 1.7, tr.z + Math.sin(tr.yaw) * 1.7); press(g, b, 'Ride');
  place(c, tr.x + Math.cos(tr.yaw) * 2, tr.z - Math.sin(tr.yaw) * 2); assert.notEqual(prompt(g, c), 'Ride');
  const from = [tr.x, tr.z]; a.testPad.y = -1; let top = 0;
  run(g, 8, () => { top = Math.max(top, Math.hypot(tr.x - isle.x, tr.z - isle.z)); assert.ok(world.height(tr.x, tr.z) > 0.4, 'in the sea'); });
  a.testPad.y = 0; assert.ok(Math.hypot(tr.x - from[0], tr.z - from[1]) > 8, 'did not go anywhere'); assert.ok(top <= 59);
  assert.ok(Math.hypot(a.x - tr.x, a.z - tr.z) < 1.5 && Math.hypot(b.x - tr.x, b.z - tr.z) < 1.5); bonesFinite(g);
  tap(g, a, 'back'); assert.equal(b.fern.seat, 0, 'the reins pass on'); tap(g, b, 'jump'); run(g, 2);
  for (const p of [a, b]) onFoot(p, 'after the three-horn');
});
test('the glider comes when called, takes two once round the sky and puts them back by the perch', () => {
  const g = make(), [a, b, c] = bunch(g, 3, L.PERCH.x, L.PERCH.z + 2.5); run(g, 1);
  const fly = g.fern.flyer; press(g, a, 'Call flyer'); run(g, 4); assert.equal(fly.state, 'wait');
  press(g, a, 'Fly ride'); press(g, b, 'Fly ride'); assert.equal(fly.riders.length, 2); assert.notEqual(prompt(g, c), 'Fly ride');
  run(g, 4); assert.equal(fly.state, 'tour'); let high = 0, low = 1e9;
  run(g, 45, () => { if (fly.state === 'tour') { high = Math.max(high, fly.y); low = Math.min(low, fly.y - world.height(fly.x, fly.z)); assert.ok(Math.hypot(fly.x - isle.x, fly.z - isle.z) < isle.r); } });
  assert.ok(high > 24, `only ${high.toFixed(1)} high`); assert.ok(low > 0.5, 'scraped the ground'); assert.equal(fly.riders.length, 0); run(g, 1);
  for (const p of [a, b]) { onFoot(p, 'after flying'); assert.ok(Math.hypot(p.x - X(L.PERCH.x), p.z - Z(L.PERCH.z)) < 6, 'set down far away'); }
  run(g, 32); assert.equal(fly.state, 'glide'); assert.ok(fly.y > 20); bonesFinite(g);
});
test('leaping off the glider glides down safely, and a child who goes home gives their seat back', () => {
  const g = make(), [a, b] = bunch(g, 2, L.PERCH.x, L.PERCH.z + 2.5); run(g, 1);
  const fly = g.fern.flyer; fly.call(a); run(g, 4); press(g, a, 'Fly ride'); press(g, b, 'Fly ride'); run(g, 9);
  assert.ok(a.y > 12); tap(g, a, 'jump'); assert.equal(a.mode, 'foot'); g.leave(b); run(g, 25); onFoot(a, 'after leaping'); assert.ok(a.grounded);
  assert.equal(fly.riders.length, 0);
});
test('the mud slide takes a child from the hill to the puddle and gives them back their legs', () => {
  const g = make(), [a, b] = bunch(g, 2, 3, 20); run(g, 0.5);
  const slide = g.fern.slide;
  place(a, slide.x, slide.z, slide.y); step(g); assert.equal(a.mode, 'ride');
  place(b, slide.x + 1.6, slide.z, world.height(slide.x + 1.6, slide.z)); press(g, b, 'Slide!'); assert.equal(b.mode, 'ride');
  run(g, 0.5); assert.ok(a.y < slide.y); run(g, 5);
  for (const p of [a, b]) { onFoot(p, 'after the slide'); assert.ok(p.grounded); assert.ok(Math.hypot(p.x - slide.ex, p.z - slide.ez) < 6, 'not at the bottom'); assert.ok(slide.y - p.y > 8, 'did not go down'); }
  place(a, slide.x, slide.z, slide.y); step(g); run(g, 0.6); tap(g, a, 'jump'); run(g, 2); onFoot(a, 'hopped off the slide');
});
test('the eggs hatch for one child, sooner for three, the babies follow, and new eggs come when all have gone', () => {
  const time = (n) => {
    const g = make(), kids = bunch(g, n, L.NEST.x + 5, L.NEST.z); run(g, 0.5);
    const nest = g.fern.nest, e = nest.eggs[0]; kids.forEach((p, k) => place(p, e.x + Math.cos(k * 2) * 1.2, e.z + Math.sin(k * 2) * 1.2));
    step(g); assert.equal(kids[0].prompt?.text, 'Cuddle egg'); for (const p of kids) tap(g, p, 'use');
    let t = 0; while (e.state === 'egg' && t < 30) { step(g); t += DT; }
    assert.notEqual(e.state, 'egg', 'never hatched'); return { g, kids, nest, e, t };
  };
  const one = time(1), three = time(3); console.log(`an egg: ${one.t.toFixed(1)} s with one child, ${three.t.toFixed(1)} s with three`); assert.ok(three.t < one.t * 0.6);
  const { g, kids, nest, e } = one; run(g, 3); assert.equal(e.state, 'out');
  const [a] = kids, b = nest.babies[0]; a.emote = null; place(a, X(-22), Z(30)); run(g, 5); assert.ok(Math.hypot(b.x - a.x, b.z - a.z) < 4, 'the baby did not come along'); bonesFinite(g);
  place(a, X(40), Z(30)); run(g, 16); assert.ok(nest.eggs.every((q) => q.state === 'egg' && q.warm === 0), 'no new eggs');
});
test('the drums sound underfoot, dancing brings the dinosaurs, and the other friends answer', () => {
  const g = make(), kids = bunch(g, 3, L.DRUMS.x, L.DRUMS.z); run(g, 0.5);
  const d = g.fern.drums; const [a] = kids, drum = d.list[0]; place(a, drum.x, drum.z, drum.y); step(g); assert.ok(d.heat > 0.5, 'the drum was silent');
  for (const [k, p] of kids.entries()) { place(p, d.x + k - 1, d.z); tap(g, p, 'dance'); }
  run(g, 8); assert.ok(g.fern.party > 0, 'no dancing'); run(g, 12);
  assert.ok(Math.hypot(g.fern.trike.x - d.x, g.fern.trike.z - d.z) < 9 && Math.hypot(g.fern.stego.x - d.x, g.fern.stego.z - d.z) < 9, 'the dinosaurs did not come');
  for (const c of g.fern.chicks.list) assert.ok(Math.hypot(c.x - d.x, c.z - d.z) < 4); bonesFinite(g);
  for (const p of kids) p.dance = -1; run(g, 20); assert.ok(g.fern.party <= 0);
  const s = g.fern.stego; place(a, s.x + Math.cos(s.yaw) * 2.2, s.z - Math.sin(s.yaw) * 2.2); press(g, a, 'Chime'); run(g, 2); assert.ok(s.note >= 9);
  const c = g.fern.chicks.list[0]; run(g, 1); place(a, c.x + 0.8, c.z); press(g, a, 'Make friends'); assert.equal(c.friend, a);
  place(a, X(-24), Z(42)); run(g, 5); assert.ok(Math.hypot(c.x - a.x, c.z - a.z) < 4, 'the hatchling did not follow'); g.leave(a); run(g, 1); assert.equal(c.friend, null);
  const hill = g.fern.hill, [, q] = kids; place(q, hill.x, hill.z + 1.5); press(g, q, 'Puff!'); run(g, 1);
});
test('five children doing anything at all for a minute: nothing breaks and nobody is stuck in a ride', () => {
  const g = make(), kids = bunch(g, 5, 2, 30); let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const spots = [[2, 30], [14, 46], [L.DRUMS.x, L.DRUMS.z], [L.NEST.x, L.NEST.z], [L.PERCH.x, L.PERCH.z + 2], [12, 8], [13.2, -33.6], [L.HILL.x, L.HILL.z]];
  for (let t = 0; t < 60; t += DT) {
    for (const p of kids) {
      const pad = p.testPad;
      if (r() < DT * 0.3 && p.mode === 'foot') { const [x, z] = spots[Math.floor(r() * spots.length)]; place(p, X(x) + r() - 0.5, Z(z) + r() - 0.5); }
      if (r() < DT) { pad.x = r() * 2 - 1; pad.y = r() * 2 - 1; }
      for (const [name, often] of [['use', 1.5], ['jump', 0.25], ['dance', 0.2], ['back', 0.1]]) pad.press(name, r() < DT * often, DT);
    }
    step(g);
  }
  bonesFinite(g);
  for (const p of kids) { assert.ok([p.x, p.y, p.z].every(Number.isFinite)); for (const n of ['use', 'jump', 'dance', 'back']) p.testPad.press(n, false, DT); p.testPad.x = p.testPad.y = 0; if (p.mode !== 'foot') tap(g, p, 'back'); }
  run(g, 3); for (const p of kids) { onFoot(p, 'at the end'); assert.ok(p.y < 70); }
});
