// Lindenlight: every model winds outward and gets cheaper, the isle keeps its budget, every climb can be walked,
// nobody can get stuck, and five children can use everything on it at once.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { };
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js'), { Game } = await import('../src/game/game.js');
const { Pad } = await import('../src/core/input.js'), { Player } = await import('../src/game/player.js'), { ROWS, ROW_W } = await import('../src/gfx/layout.js');
const { PROPS } = await import('../src/world/props.js'), { MeshBuilder } = await import('../src/gfx/meshbuilder.js');
const { default: ISLE, LOOP, loopPoint, canalAt } = await import('../src/world/isles/linden-land.js');
const { AT, DOCKS, BRIDGES, GATE_RY, gateAt, HERDS, SPOTS } = await import('../src/world/isles/linden.js');
const { WALK, LOOKOUT, TOWER } = await import('../src/world/isles/linden-town.js');
const { BAKERY } = await import('../src/world/isles/linden-shops.js');
const { buildClock, buildBoats, buildLanterns, buildOdds } = await import('../src/game/isles/linden-rigs.js');

const W = new World();
const X = (x) => ISLE.x + x, Z = (z) => ISLE.z + z, at = ([x, z]) => [X(x), Z(z)];
const mine = W.props.filter((p) => Math.hypot(p.x - ISLE.x, p.z - ISLE.z) < ISLE.r + 5);
const NEW = Object.keys(PROPS).filter((k) => k.startsWith('linden'));

const winding = (m) => {
  let bad = 0, all = 0;
  for (let k = 0; k < m.i.length; k += 3) {
    const [a, b, c] = [m.i[k], m.i[k + 1], m.i[k + 2]], P = (q) => m.p.slice(q * 3, q * 3 + 3), n = (q) => m.n.slice(q * 3, q * 3 + 3);
    const A = P(a), B = P(b), C = P(c), u = B.map((v, i) => v - A[i]), v = C.map((w, i) => w - A[i]);
    const g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], N = n(a).map((x, i) => x + n(b)[i] + n(c)[i]);
    if (Math.hypot(...g) < 1e-7) continue; all++;
    if (g[0] * N[0] + g[1] * N[1] + g[2] * N[2] < -1e-9) bad++;
  }
  return bad / all;
};
const built = (p, d) => { const m = new MeshBuilder(); PROPS[p.type].build(m, d, p.v); return m; };

test('every new model faces outward and gets cheaper with distance', () => {
  assert.ok(NEW.length >= 14, `${NEW.length} props`);
  for (const name of NEW) {
    assert.ok(mine.some((p) => p.type === name), `${name} is never placed`);
    for (const v of new Set(mine.filter((p) => p.type === name).map((p) => p.v))) {
      const tris = [0, 1, 2].map((d) => {
        const m = built({ type: name, v }, d);
        assert.ok(m.p.every(Number.isFinite) && m.n.every(Number.isFinite), name);
        assert.ok(winding(m) < 0.03, `${name} v${v} lod${d}: ${(winding(m) * 100).toFixed(1)}% of triangles face in`);
        return m.i.length / 3;
      });
      assert.ok(tris[0] > tris[1] && tris[1] > tris[2], `${name} ${tris}`);
    }
  }
});
test('the isle keeps to its budget', () => {
  const sum = [0, 0, 0];
  for (const p of mine) for (let d = 0; d < 3; d++) sum[d] += built(p, d).count;
  console.log(`linden: ${mine.length} props, vertices ${sum} = ${sum[0] + sum[1] + sum[2]}`);
  assert.ok(sum[0] + sum[1] + sum[2] <= 160_000, `${sum}`);
});
test('the moving things fit their mesh and face outward', () => {
  for (const [name, f] of [['clock', buildClock], ['boats', buildBoats], ['lanterns', buildLanterns], ['odds', buildOdds]]) for (const q of [1, 0.5]) {
    const real = MeshBuilder.prototype.packRigged; let seen;
    MeshBuilder.prototype.packRigged = function () { seen = this; return real.call(this); };
    const packed = f(q); MeshBuilder.prototype.packRigged = real;
    assert.ok(packed.count < 30000, `${name} ${packed.count}`);
    assert.ok(winding(seen) < 0.06, `${name}: ${(winding(seen) * 100).toFixed(1)}% face in`);
    assert.ok(seen.b.every(Number.isFinite));
    for (let k = 0; k < seen.count; k++) assert.ok(seen.b[k * 5] < 30, `${name} uses bone ${seen.b[k * 5]}`);
  }
});
test('its names, animals and dry land', () => {
  assert.ok(SPOTS.length >= 2 && SPOTS.length <= 4);
  for (const [kind] of HERDS) assert.ok(['bunny', 'cat', 'hedgehog', 'deer'].includes(kind), kind);
  for (const [, x, z] of HERDS) assert.ok(W.height(X(x), Z(z)) > 0.5, `herd in the water at ${x},${z}`);
  const stars = W.stars.filter((s) => Math.hypot(s[0] - ISLE.x, s[2] - ISLE.z) < ISLE.r);
  console.log(`linden: ${stars.length} stars`);
  assert.ok(stars.length >= 15 && stars.length <= 24, `${stars.length} stars`);
  for (const p of mine) if (!['lindenbridge', 'lindenjetty', 'lindenquay', 'lindenmill'].includes(p.type)) assert.ok(W.height(p.x, p.z) > 1.2, `${p.type} stands in the water at ${(p.x - ISLE.x).toFixed(1)},${(p.z - ISLE.z).toFixed(1)}`);
});
test('the Heart Lantern and the end of the causeway are open', () => {
  const [lx, lz] = at(ISLE.lantern);
  for (const s of W.solids) if (s.y1 > W.height(s.x, s.z) + 0.6) {
    const near = s.r ? Math.hypot(s.x - lx, s.z - lz) - s.r : Math.hypot(s.x - lx, s.z - lz) - Math.hypot(s.hx, s.hz);
    assert.ok(near > 4.5, `something solid ${near.toFixed(1)} m from the lantern`);
  }
});

// ---------------------------------------------------------------- walking
const stub = { world: W, fx() { }, rumble() { }, burst() { }, dust() { }, splash() { } };
function go(p, tx, tz, { sec = 20, near = 0.35 } = {}) {
  p.pad = { on: { jump: false, run: false }, hit: { jump: false } };
  for (let t = 0; t < sec; t += 1 / 60) {
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d < near && p.grounded) return true;
    const k = Math.min(1, d / 3) / (d || 1);
    Player.prototype.foot.call(p, stub, 1 / 60, dx * k, dz * k, Math.min(1, d / 3), true);
  }
  return false;
}
const doll = (x, z, y = W.surface(x, z, W.height(x, z) + 0.7)) => ({ x, y, z, vx: 0, vy: 0, vz: 0, yaw: 0, moveYaw: 0, lean: 0, speed: 0, grounded: true, coyote: 0, buffer: 0, flutter: 1, air: 0, dance: -1, brand: { color: [1, 1, 1] } });
const walk = (p, pts, what) => { for (const [x, z] of pts) assert.ok(go(p, x, z), `${what}: stuck on the way to ${(x - ISLE.x).toFixed(1)},${(z - ISLE.z).toFixed(1)}, at ${(p.x - ISLE.x).toFixed(1)},${p.y.toFixed(1)},${(p.z - ISLE.z).toFixed(1)}`); };
const level = (p, y, what) => assert.ok(Math.abs(p.y - y) < 0.08, `${what}: height ${p.y.toFixed(2)}, wanted ${y.toFixed(2)}`);
const G = (x, z) => at(gateAt(x, z));
const gy = W.height(...at(AT.gate));

test('in from the causeway, past the lantern, to the clock, the square and up Lantern Hill', () => {
  const p = doll(X(19), Z(72));
  walk(p, [G(0, 12), G(0, -6), at([4, 14]), at([1, 2]), at([-4, -14]), at([-4, -25])], 'main street');
  walk(p, [at([2, -15]), at([15, -12]), at([17, -9]), at([27, -17]), at([33, -28]), at([37, -34])], 'lantern hill');
  assert.ok(p.y > W.height(X(17), Z(-9)) + 3, `the hill is ${p.y}`);
});
test('both bridges, over and back', () => {
  for (const b of BRIDGES) {
    const e = (k) => at([b.x + Math.sin(b.ry) * k, b.z + Math.cos(b.ry) * k]);
    const p = doll(...e(9));
    let top = -99;
    for (const k of [6, 3, 0]) { walk(p, [e(k)], 'bridge'); top = Math.max(top, p.y); }
    assert.ok(top > W.height(...e(8)) + 1.3, `stayed low: ${top}`);
    walk(p, [e(-4), e(-9), e(0), e(9)], 'bridge');
  }
});
test('the town walls and the gate tower: up, along, to the lookout and down again', () => {
  const p = doll(...G(-24.5, -3.4));
  walk(p, [G(-21.5, -3.4), G(-16, -3.4), G(-10.4, -3.4)], 'wall stair'); level(p, gy + WALK, 'wall walk');
  walk(p, [G(-10, -0.4), G(-30, -0.2), G(-10, -0.4), G(-6, -1.4), G(0, -1.4), G(7, -0.7), G(12, -0.4), G(28, -0.2)], 'wall walk'); level(p, gy + WALK, 'wall walk east');
  walk(p, [G(12, -0.4), G(7, -0.7), G(4, -1.4), G(-6, -1.4), G(-10, -0.4), G(-10, -3.4), G(-4, -3.4), G(3.4, -3.4)], 'upper stair'); level(p, gy + LOOKOUT, 'lookout');
  walk(p, [G(3, -1), G(-2.5, 1), G(2, 1), G(3.4, -3.4), G(-10, -3.4), G(-21.5, -3.4), G(-24, -3.4)], 'back down');
  assert.ok(p.y - gy < 0.4, `still up at ${p.y - gy}`);
});
test('a car goes through the gate', () => {
  for (let k = -9; k <= 9; k += 0.25) for (const side of [-1.5, 0, 1.5]) {
    const [x, z] = G(side, k), car = { x, y: W.height(x, z), z };
    assert.ok(!W.push(car, 1.45, 1.4), `blocked at ${side},${k}`);
  }
});
test('down to both landings and back, and in and out of the bakery', () => {
  for (const d of DOCKS) {
    const back = at([d.x + d.nx * 3.6, d.z + d.nz * 3.6]), p = doll(...back), deck = at(d.deck);
    walk(p, [deck], 'jetty'); level(p, 0.45, 'deck');
    walk(p, [back], 'back up');
  }
  const [bx, bz] = at(AT.bakery), inside = (a, b) => [bx - b, bz + a];
  const p = doll(...inside(0, 8));
  walk(p, [inside(0, 3), inside(BAKERY.table[0] + 0.45, BAKERY.table[1]), inside(0, 0), inside(BAKERY.oven[0], -1.7), inside(2, 1), inside(0, 3), inside(0, 8)], 'bakery');
});
test('nobody can get trapped: from everywhere on the isle there is a way out to the causeway', () => {
  const STEP = 0.55, R = 68, n = Math.round((R * 2) / STEP) + 1, ids = new Map(), nodes = [], back = [], out = [];
  const x0 = ISLE.x - R, z0 = ISLE.z - R;
  const node = (i, j, y) => {
    const key = `${i},${j},${Math.round(y * 4)}`;
    let k = ids.get(key);
    if (k === undefined) { k = nodes.length; ids.set(key, k); nodes.push([i, j, y]); back.push([]); if (i === 0 || j === 0 || i === n - 1 || j === n - 1) out.push(k); }
    return k;
  };
  const stand = (x, z, y) => Math.max(-0.62, W.surface(x, z, y));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (const y of [W.height(x0 + i * STEP, z0 + j * STEP) + 0.1, 99]) {
    const t = { x: x0 + i * STEP, z: z0 + j * STEP, y: stand(x0 + i * STEP, z0 + j * STEP, y) };
    if (!W.push(t, 0.25)) node(i, j, t.y);
  }
  for (let q = 0; q < nodes.length; q++) {
    const [i, j, y] = nodes[q];
    // landed against a wall (a drop into a corner): the game slides a child straight out of it, so follow that too
    const here = { x: x0 + i * STEP, y, z: z0 + j * STEP };
    if (W.push(here, 0.25)) {
      const dx = Math.sign(here.x - x0 - i * STEP), dz = Math.sign(here.z - z0 - j * STEP);
      for (const [a, b] of [[i + dx, j + dz], [i + 2 * dx, j + 2 * dz]]) {
        const t = { x: x0 + a * STEP, y, z: z0 + b * STEP };
        if (a >= 0 && b >= 0 && a < n && b < n && !W.push(t, 0.25)) back[node(a, b, stand(t.x, t.z, y))].push(q);
      }
    }
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
      if (a < 0 || b < 0 || a >= n || b >= n) continue;
      for (const lift of [0, 1.6]) {
        const t = { x: x0 + a * STEP, y: y + lift, z: z0 + b * STEP };
        if (W.push(t, 0.25)) continue;
        back[node(a, b, stand(t.x, t.z, y + lift))].push(q);
      }
    }
  }
  const free = new Uint8Array(nodes.length), queue = [...out];
  for (const k of queue) free[k] = 1;
  while (queue.length) for (const q of back[queue.pop()]) if (!free[q]) { free[q] = 1; queue.push(q); }
  const stuck = nodes.map((v, k) => [v, k]).filter(([, k]) => !free[k]).map(([[i, j, y]]) => `${(x0 + i * STEP - ISLE.x).toFixed(1)},${(z0 + j * STEP - ISLE.z).toFixed(1)} h${y.toFixed(1)}`);
  assert.equal(stuck.length, 0, `${stuck.length} traps, e.g. ${stuck.slice(0, 6).join(' | ')}`);
});

// ---------------------------------------------------------------- five children playing
const make = () => {
  const gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { }, setFixed() { }, addBlob() { }, setMesh() { } }, t = { v: 0 };
  const g = new Game({ world: W, paint: new Paint((x, z) => W.height(x, z)), gfx, sound: { fx() { }, update() { }, beat: () => t.v * 1.73, level: [0, 0, 0, 0, 0] }, input: { rumble() { } } });
  g.dress = () => { };
  g.run = (sec, each) => { for (let s = 0; s < sec; s += 1 / 30) { t.v += 1 / 30; g.update(1 / 30); g.events.length = 0; each?.(); } g.frame(16 / 9); };
  g.kids = Array.from({ length: 5 }, (_, k) => { const pad = new Pad('p' + k, 'pad'), p = g.join(pad); p.ui = null; return p; });
  g.isle = g.isles.all.find((i) => i.constructor.name === 'Linden');
  return g;
};
const put = (p, x, z, y = W.surface(x, z, W.height(x, z) + 1)) => { Object.assign(p, { x, z, y, vx: 0, vy: 0, vz: 0, grounded: true, comet: null, mode: 'foot', host: null, ride: null, hopFrom: null }); p.last = [x, y, z]; Object.assign(p.cam, { tx: x, ty: y, tz: z }); };
const finite = (g) => assert.ok(g.gfx.bones.every(Number.isFinite) && g.players.every((p) => [p.x, p.y, p.z, ...p.cam.eye].every(Number.isFinite)), 'NaN');
const inSolid = (p) => W.solids.some((s) => p.y + 0.62 < s.y1 && p.y + 1.2 > s.y0 && W.inside(s, p.x, p.z, -0.05));

test('five children ride one gondola round the island, and it lets every one of them go onto dry ground', () => {
  const g = make(), I = g.isle, d = DOCKS[0];
  assert.equal(g.kids.length, 5);
  g.kids.forEach((p, k) => put(p, ...at([d.deck[0] + (k - 2) * -d.nz * 0.5, d.deck[1] + (k - 2) * d.nx * 0.5]), 0.45));
  g.run(0.2);
  for (const p of g.kids) { assert.equal(p.prompt?.text, 'Hop in', `no prompt: ${p.prompt?.text}`); p.prompt.go(); }
  assert.ok(g.kids.every((p) => p.mode === 'ride'), g.kids.map((p) => p.mode).join());
  const boat = g.kids[0].host; assert.ok(g.kids.every((p) => p.host === boat), 'all five in one boat');
  g.run(0.6); // the little hop into the seat
  const seats = new Set();
  let far = 0, under = 0, round = 0, last = boat.s;
  g.run(75, () => {
    finite(g);
    round += ((boat.s - last) % LOOP.len + LOOP.len) % LOOP.len; last = boat.s;
    far = Math.max(far, Math.hypot(boat.x - X(d.x), boat.z - Z(d.z)));
    for (const b of BRIDGES) if (Math.hypot(boat.x - X(b.x), boat.z - Z(b.z)) < 1.6) under++;
    for (const p of g.kids) { assert.equal(p.mode, 'ride'); assert.ok(p.y < 1.2 && p.y > 0); }
    seats.add(g.kids.map((p) => boat.seats.indexOf(p)).join());
  });
  assert.ok(round > LOOP.len * 0.9, `only ${round.toFixed(0)} m`); assert.ok(far > 20 && under > 0, `far ${far}, under a bridge ${under}`);
  assert.equal(seats.size, 1, 'children keep their seats');
  // one hops off under way, one leaves the game, the rest hop off later from wherever they are
  g.run(3, () => { });
  g.unride(g.kids[0]); assert.equal(g.kids[0].mode, 'foot');
  g.leave(g.kids[1]); assert.ok(!boat.seats.includes(g.kids[1]));
  g.run(2);
  assert.ok(!inSolid(g.kids[0]), `set down inside something at ${g.kids[0].x - ISLE.x},${g.kids[0].z - ISLE.z}`);
  assert.ok(g.kids[0].y > 0.4, `set down in the water: ${g.kids[0].y}`);
  for (const s of [5, 4, 9, 7]) { // and again from four places round the loop
    g.run(s);
    const p = g.kids[2]; if (p.mode !== 'ride') { put(p, ...at(d.deck), 0.45); continue; }
    const probe = doll(p.x, p.z, p.y), at0 = boat.s;
    g.unride(p); g.run(1.5);
    assert.equal(p.mode, 'foot'); assert.ok(p.y > 0.4 && !inSolid(p), `hopped off at loop ${at0.toFixed(0)} to ${(p.x - ISLE.x).toFixed(1)},${p.y.toFixed(1)},${(p.z - ISLE.z).toFixed(1)}`);
    assert.ok(Math.hypot(p.x - probe.x, p.z - probe.z) < 14);
    const b = I.boats.find((q) => q.seats.every((v) => !v)) || boat; b.seats[0] = p; p.mode = 'foot'; put(p, p.x, p.z, p.y);
    b.seats[0] = null;
  }
  for (const p of [g.kids[3], g.kids[4]]) { g.unride(p); g.run(1.5); assert.equal(p.mode, 'foot'); assert.ok(p.y > 0.4 && !inSolid(p)); }
});
test('every point of the loop has a dry place to step off to', () => {
  const g = make(), I = g.isle, boat = I.boats[0], p = g.kids[0];
  for (let s = 0; s < LOOP.len; s += 1.5) {
    boat.moored = false; boat.to = 1; boat.s = s; boat.off = -0.6; I.place(boat);
    put(p, boat.x, boat.z, 0.5); boat.seats[0] = p; p.mode = 'ride'; p.host = boat;
    I.hopOff(boat, p);
    assert.ok(W.height(p.x, p.z) > 0.8 || p.y > 0.8, `wet at ${s}: ${(p.x - ISLE.x).toFixed(1)},${(p.z - ISLE.z).toFixed(1)}`);
    assert.ok(!inSolid(p), `inside something at ${s}: ${(p.x - ISLE.x).toFixed(1)},${(p.z - ISLE.z).toFixed(1)}`);
    assert.ok(canalAt(p.x - ISLE.x, p.z - ISLE.z)[0] > 3.5);
  }
});
test('a waiting child is fetched by the resting gondola', () => {
  const g = make(), I = g.isle, p = g.kids[0];
  I.boats[0].moored = false; I.boats[0].to = 1; // boat 0 is away, on its way to the other landing
  g.run(40);
  assert.ok(I.boats.every((b) => b.moored), 'empty boats come to rest');
  const gone = [0, 1].find((k) => !I.boats.some((b) => b.dock === k));
  if (gone === undefined) return;
  put(p, ...at(DOCKS[gone].deck), 0.45); g.run(40);
  assert.ok(I.boats.some((b) => b.moored && b.dock === gone), 'no boat came');
});
test('three different bells bring the figures out, and the clock turns', () => {
  const g = make(), I = g.isle;
  g.kids.forEach((p, k) => put(p, X(AT.bells[k][0]), Z(AT.bells[k][1] + 0.9)));
  g.run(0.2);
  for (const p of g.kids) assert.equal(p.prompt?.text, 'Ring the bell', p.prompt?.text);
  g.kids[0].prompt.go(); g.kids[1].prompt.go(); assert.equal(I.show, -1);
  g.kids[2].prompt.go(); assert.ok(I.show >= 0, 'no show');
  g.run(6, () => finite(g));
  g.run(9); assert.equal(I.show, -1); assert.equal(I.shows, 1);
  put(g.kids[0], X(AT.clock[0]), Z(AT.clock[1] + 5.2)); g.run(0.2);
  assert.equal(g.kids[0].prompt?.text, 'Call the figures', g.kids[0].prompt?.text); g.kids[0].prompt.go(); assert.equal(I.shows, 2);
});
test('knead, bake, take and share pretzels, five at once', () => {
  const g = make(), I = g.isle, [bx, bz] = at(AT.bakery), inside = (a, b) => [bx - b, bz + a];
  g.kids.forEach((p, k) => put(p, ...inside(BAKERY.table[0] + 0.55, BAKERY.table[1] - 0.8 + k * 0.4)));
  g.run(0.2);
  for (const p of g.kids) { assert.equal(p.prompt?.text, 'Knead dough', p.prompt?.text); p.prompt.go(); }
  g.kids.forEach((p, k) => put(p, ...inside(BAKERY.oven[0] - 1 + k * 0.5, -1.7)));
  g.run(0.2);
  for (const p of g.kids) { assert.equal(p.prompt?.text, 'Bake it', p.prompt?.text); p.prompt.go(); g.run(0.1); }
  assert.equal(I.oven.length, 5);
  g.run(5, () => finite(g));
  for (const p of g.kids.slice(0, 3)) { g.run(0.1); assert.equal(p.prompt?.text, 'Take a pretzel', p.prompt?.text); p.prompt.go(); }
  assert.equal(I.baked, 3);
  const [a, b] = [g.kids[0], g.kids[4]];
  put(a, ...inside(0, 5)); put(b, ...inside(0.9, 5)); for (const p of g.kids.slice(1, 4)) put(p, X(-30), Z(-8));
  g.run(0.2);
  assert.equal(a.prompt?.text, 'Share pretzel', a.prompt?.text); a.prompt.go();
  assert.equal(I.hands.get(b).kind, 'pretzel');
  g.run(50); assert.ok(!I.hands.has(a), 'eaten in the end');
});
test('lanterns rise in every child\'s colour, and the small joys answer', () => {
  const g = make(), I = g.isle, [sx, sz] = at(AT.lanterns);
  g.kids.forEach((p, k) => put(p, sx - 1.2 + k * 0.6, sz + 0.6));
  g.run(0.2);
  for (const p of g.kids) { assert.equal(p.prompt?.text, 'Light a lantern', p.prompt?.text); p.prompt.go(); }
  assert.equal(I.lanterns.filter((q) => q.on).length, 5);
  I.lanterns.forEach((q, k) => { if (q.on) assert.equal(k % 5, q.by, 'its own colour'); });
  g.run(10, () => finite(g));
  assert.ok(I.lanterns.filter((q) => q.on).every((q) => q.y > W.height(sx, sz) + 8));
  for (let k = 0; k < 60; k++) g.kids[k % 5].prompt?.go(), g.run(0.1); // mashing never breaks it
  finite(g);
  g.run(40); assert.equal(I.lanterns.filter((q) => q.on).length, 0, 'they all float away');
  const spots = [...AT.stalls.map(([x, z, ry]) => [x + Math.sin(ry) * 1.3, z + Math.cos(ry) * 1.3]), [AT.maypole[0], AT.maypole[1] + 1.6], [AT.mill[0], AT.mill[1] + 3.9]];
  const texts = ['Smell the flowers', 'Try a pretzel', 'Spin the top', 'Float a lantern', 'Spin the ribbons', 'Turn the mill'];
  const p = g.kids[0];
  spots.forEach(([x, z], k) => { put(p, X(x), Z(z)); g.run(0.2); assert.equal(p.prompt?.text, texts[k], `${texts[k]}: got ${p.prompt?.text}`); p.prompt.go(); g.run(0.5); finite(g); });
});
test('nobody near: the isle does nothing', () => {
  const g = make(), I = g.isle;
  g.kids.forEach((p, k) => put(p, k, 20));
  g.run(0.5); const t = I.t; g.run(2); assert.equal(I.t, t); assert.equal(I.busy, false);
});
