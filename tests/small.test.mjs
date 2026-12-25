// The little islands, floating gardens, things in the water and the greenery (src/world/small*.js, foliage.js, src/game/small.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/world/world.js';
import { PROPS } from '../src/world/props.js';
import { MeshBuilder } from '../src/gfx/meshbuilder.js';
import { ISLETS, ROAD_HALF, EDGE } from '../src/world/terrain.js';
import { ISLES } from '../src/world/isles/land.js';
import { SMALL, FLOATS, WATER_THINGS, RAIL, smallHeight } from '../src/world/small-land.js';
import { NAMES } from '../src/world/small.js';
import { PLANTS } from '../src/world/foliage.js';
import { layoutLife } from '../src/world/life.js';
import { Player } from '../src/game/player.js';
import { Small, GLIDES } from '../src/game/small.js';

const W = new World();
const MINE = [...Object.values(NAMES), 'isletheartrose', 'isleturchin', 'isletstep', ...FLOATS.map((f) => 'islet' + f.id), ...Object.keys(WATER_THINGS).map((k) => 'islet' + k), ...PLANTS];
const mine = W.props.slice(W.smallFrom).filter((p) => MINE.includes(p.type));
const isletPlants = mine.filter((p) => PLANTS.includes(p.type));
const WIDE = { raft: 6, coral: 3.6, buoy: 1.6, needle: 4.5, boat: 5 }; // how far each thing in the water reaches

const build = (p, d) => { const m = new MeshBuilder(); PROPS[p.type].build(m, d, p.v); return m; };
const inwards = (m) => {
  let bad = 0, all = 0;
  for (let k = 0; k < m.i.length; k += 3) {
    const [a, b, c] = [m.i[k], m.i[k + 1], m.i[k + 2]], P = (q) => m.p.slice(q * 3, q * 3 + 3), n = (q) => m.n.slice(q * 3, q * 3 + 3);
    const A = P(a), u = P(b).map((v, i) => v - A[i]), v = P(c).map((w, i) => w - A[i]);
    const g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], N = n(a).map((x, i) => x + n(b)[i] + n(c)[i]);
    if (Math.hypot(...g) < 1e-9) continue; all++;
    if (g[0] * N[0] + g[1] * N[1] + g[2] * N[2] < -1e-9) bad++;
  }
  return all ? bad / all : 0;
};

test('triangles face outward, detail gets cheaper, small plants vanish far off, and all of it is at most 200k vertices', () => {
  let total = 0;
  for (const p of mine) {
    const m = [0, 1, 2].map((d) => build(p, d));
    total += m[0].count + m[1].count + m[2].count;
  }
  for (const type of MINE) {
    const p = mine.find((q) => q.type === type); assert.ok(p, `${type} is not placed`);
    const m = [0, 1, 2].map((d) => build(p, d));
    for (const [d, q] of m.entries()) { assert.ok(q.p.every(Number.isFinite), type); assert.ok(inwards(q) < 0.15, `${type} detail ${d} has ${inwards(q)} inside out`); }
    assert.ok(m[0].i.length > m[1].i.length && m[1].i.length >= m[2].i.length, `${type} ${m.map((q) => q.i.length / 3)}`);
    if (PLANTS.includes(type) && type !== 'plantwisteria') { assert.equal(m[2].count, 0, `${type} still drawn at detail 2`); assert.ok(m[1].count <= 90, `${type} costs ${m[1].count} at detail 1`); assert.ok(m[0].count <= 750, `${type} ${m[0].count}`); }
  }
  console.log(`placed ${mine.length} things (${isletPlants.length} plants), ${total} vertices over all detail levels`);
  assert.ok(total <= 215000, `${total}`);
});

test('the first island has not changed height, and nothing that was there has moved', () => {
  for (let x = -216; x <= 216; x += 2) for (let z = -216; z <= 216; z += 2) if (x * x + z * z < 216 * 216) assert.equal(smallHeight(x, z, -9), -9, `sea floor raised at ${x},${z}`);
  const kept = SMALL.splice(0);
  World.prototype.skipSmall = true;
  let bare;
  try { bare = new World(); } finally { delete World.prototype.skipSmall; SMALL.push(...kept); }
  const flat = (list) => list.map((p) => [p.type, p.x, p.y, p.z, p.ry, p.s, p.v]);
  assert.deepEqual(flat(W.props.slice(0, W.smallFrom)), flat(bare.props.slice(0, W.smallFrom)), 'an old prop moved');
  assert.deepEqual(W.stars.slice(0, W.smallStars), bare.stars.slice(0, W.smallStars), 'an old star moved');
  assert.deepEqual(W.lamps.slice(0, 60), bare.lamps.slice(0, 60));
  const a = layoutLife(W), b = layoutLife(bare);
  for (const k of ['herds', 'flocks', 'folk', 'butterflies', 'glowbugs', 'pods', 'pads']) assert.deepEqual(a[k], b[k], `${k} moved`);
});

test('islets keep clear of the causeways, the dolphins, the far isles, the old islets, the railway and each other', () => {
  const pods = layoutLife(W).pods, causeway = W.T.paths.flat(), D = (x, z) => Math.hypot(x, z);
  const all = [...SMALL.map((i) => [i.id, i.x, i.z, i.r]), ...Object.entries(WATER_THINGS).flatMap(([k, list]) => list.map(([x, z], n) => [k + n, x, z, WIDE[k]]))];
  for (const [id, x, z, r] of all) {
    assert.ok(D(x, z) + r < 470 && D(x, z) + r < EDGE, `${id} is too far out`);
    assert.ok(D(x, z) - r >= RAIL[1] || D(x, z) + r <= RAIL[0], `${id} is in the railway's ring`);
    for (const [px, pz] of causeway) assert.ok(D(x - px, z - pz) > r + 9, `${id} touches a causeway at ${px | 0},${pz | 0}`);
    for (const p of pods) assert.ok(D(x - p.x, z - p.z) > r + p.r + 6, `${id} is in the dolphins' ring`);
    for (const o of ISLETS) assert.ok(D(x - o.x, z - o.z) > r + o.r + 6, `${id} touches ${o.id}`);
    for (const i of ISLES) assert.ok(D(x - i.x, z - i.z) > i.r + 20 + r, `${id} is on ${i.id}`);
  }
  for (const [k, a] of all.entries()) for (const b of all.slice(k + 1)) assert.ok(Math.hypot(a[1] - b[1], a[2] - b[2]) > a[3] + b[3], `${a[0]} overlaps ${b[0]}`);
  for (const f of FLOATS) {
    assert.ok(f.y >= 22 && f.y <= 55, f.id);
    assert.ok(Math.hypot(f.x, f.z + 140) > 45 + f.r, `${f.id} hangs over the castle`);
    assert.ok(Math.hypot(f.x - 92, f.z - 90) > 60 + f.r, `${f.id} is where the airship goes`);
    assert.ok(Math.hypot(f.x, f.z - 10) > 120, `${f.id} is over the plaza`);
  }
});

// ---------------------------------------------------------------- the game's own legs
const quiet = () => ({ world: W, fx() {}, rumble() {}, burst() {}, dust() {}, splash() {} });
function go(p, tx, tz, { sec = 25, near = 0.6, jump = false } = {}) {
  const g = quiet(); p.pad = { on: {}, hit: {} };
  let still = 0;
  for (let t = 0; t < sec; t += 1 / 60) {
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d < near && (p.grounded || p.swim)) return true;
    const bx = p.x, bz = p.z;
    p.pad.hit.jump = jump && p.grounded && still > 0.2; p.pad.on.jump = !!p.pad.hit.jump;
    Player.prototype.foot.call(p, g, 1 / 60, dx / (d || 1), dz / (d || 1), 1, true);
    still = Math.hypot(p.x - bx, p.z - bz) < 0.03 ? still + 1 / 60 : 0;
  }
  return false;
}
const doll = (x, z, y, grounded = true) => ({ x, y: y ?? Math.max(-0.62, W.surface(x, z, 0)), z, vx: 0, vy: 0, vz: 0, yaw: 0, moveYaw: 0, lean: 0, speed: 0, grounded, coyote: 0, buffer: 0, flutter: 1, air: 0, dance: -1, swim: false, brand: { color: [1, 1, 1] } });

/** a dry spot on islet i with nothing built on it */
function beach(i) {
  for (let q = i.r + 4; q > 0; q -= 0.5) for (let a = 0; a < 6.28; a += 0.4) {
    const x = i.x + Math.sin(a) * q, z = i.z + Math.cos(a) * q, h = W.height(x, z);
    if (h < 0.7) continue;
    const t = { x, z, y: h };
    if (!W.push(t, 0.5) && Math.abs(W.surface(x, z, h) - h) < 0.01) return [x, z, a];
  }
  return null;
}
test('every islet can be swum to, landed on and left again', () => {
  for (const i of SMALL) {
    const spot = beach(i); assert.ok(spot, `${i.id} has no dry spot`);
    const [x, z, a] = spot, sea = [x + Math.sin(a) * 9, z + Math.cos(a) * 9];
    const p = doll(...sea, -0.62, false); p.swim = true;
    assert.ok(go(p, x, z, { jump: true }), `${i.id}: cannot get ashore, stuck at ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}`);
    assert.ok(p.y > 0.05, `${i.id}: not on land`);
    assert.ok(go(p, ...sea, { jump: true }), `${i.id}: cannot leave`);
  }
});

/** flood out from the middle of a place: everywhere a child can walk or jump to must lead back out */
function trapped(cx, cz, R) {
  const STEP = 0.5, n = Math.round((R * 2) / STEP) + 1, ids = new Map(), nodes = [], back = [], out = [];
  const node = (i, j, y) => { const key = `${i},${j},${Math.round(y * 5)}`; if (!ids.has(key)) { ids.set(key, nodes.length); nodes.push([i, j, y]); back.push([]); if (i === 0 || j === 0 || i === n - 1 || j === n - 1) out.push(nodes.length - 1); } return ids.get(key); };
  const X = (i) => cx - R + i * STEP, Z = (j) => cz - R + j * STEP;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (const y of [W.height(X(i), Z(j)) + 0.1, 99]) { const t = { x: X(i), z: Z(j), y: Math.max(-0.62, W.surface(X(i), Z(j), y)) }; if (!W.push(t, 0.25)) node(i, j, t.y); }
  for (let q = 0; q < nodes.length; q++) {
    const [i, j, y] = nodes[q];
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
      if (a < 0 || b < 0 || a >= n || b >= n) continue;
      for (const lift of [0, 1.7]) { const t = { x: X(a), y: y + lift, z: Z(b) }; if (W.push(t, 0.25)) continue; back[node(a, b, Math.max(-0.62, W.surface(X(a), Z(b), y + lift)))].push(q); }
    }
  }
  const free = new Uint8Array(nodes.length), queue = [...out];
  for (const k of queue) free[k] = 1;
  while (queue.length) for (const q of back[queue.pop()]) if (!free[q]) { free[q] = 1; queue.push(q); }
  const s = nodes.findIndex((_, k) => !free[k]);
  return s < 0 ? null : `${X(nodes[s][0]).toFixed(1)},${Z(nodes[s][1]).toFixed(1)} height ${nodes[s][2].toFixed(1)}`;
}
test('nobody can get trapped on an islet, a floating garden or anything in the water', () => {
  for (const i of SMALL) assert.equal(trapped(i.x, i.z, i.r + 3), null, i.id);
  for (const f of FLOATS) assert.equal(trapped(f.x, f.z, f.r + 3), null, f.id);
  for (const k of Object.keys(WATER_THINGS)) { const [x, z] = WATER_THINGS[k][0]; assert.equal(trapped(x, z, WIDE[k] + 3), null, k); }
});

test('the floating gardens take a landing from above, and you can walk off the edge into the sea', () => {
  for (const f of FLOATS) {
    let spot = null;
    for (let q = f.r - 2; q > 0 && !spot; q -= 0.5) for (let a = 0; a < 6.28 && !spot; a += 0.3) {
      const x = f.x + Math.sin(a) * q, z = f.z + Math.cos(a) * q, t = { x, z, y: f.y };
      if (Math.abs(W.surface(x, z, f.y + 0.3) - f.y) < 0.1 && !W.push(t, 0.5)) spot = [x, z, a];
    }
    assert.ok(spot, f.id);
    const [x, z, a] = spot, p = doll(x, z, f.y + 4, false), g = quiet(); p.pad = { on: {}, hit: {} };
    for (let t = 0; t < 2; t += 1 / 60) Player.prototype.foot.call(p, g, 1 / 60, 0, 0, 0, true);
    assert.ok(Math.abs(p.y - f.y) < 0.1, `${f.id}: landed at ${p.y}`);
    let off = false;
    for (let turn = 0; turn < 8 && !off; turn++) { const b = a + turn * 0.8, q = doll(x, z, f.y); go(q, f.x + Math.sin(b) * (f.r + 14), f.z + Math.cos(b) * (f.r + 14), { sec: 12, jump: true }); off = q.y < 1; }
    assert.ok(off, `${f.id}: no way off`);
  }
});

test('plants stay off roads and paths, away from where people stand, and out of the courts', () => {
  assert.ok(isletPlants.length > 150, `${isletPlants.length}`);
  for (const p of isletPlants) {
    assert.ok(W.T.roadDist(p.x, p.z) > ROAD_HALF + 1 && W.T.pathDist(p.x, p.z) > ROAD_HALF + 1, `${p.type} on a road at ${p.x | 0},${p.z | 0}`);
    assert.ok(Math.hypot(p.x, p.z - 10) > 38 || Math.hypot(p.x, p.z) > 230, `${p.type} in the plaza`);
    for (const [x, z] of [...W.spawn, ...W.carSpots, ...W.ponySpots, ...W.npcSpots]) assert.ok(Math.hypot(p.x - x, p.z - z) > 3, `${p.type} where somebody stands`);
    for (const q of W.props) if (['house', 'boutique', 'barn', 'palace', 'stage'].includes(q.type)) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > 7, `${p.type} at the door of a ${q.type}`);
    const h = W.height(p.x, p.z); assert.ok(p.type === 'plantreeds' && p.v >= 0.66 ? h > -0.7 : h > 0.05, `${p.type} at height ${h}`);
  }
  for (const k of PLANTS) assert.ok(isletPlants.some((p) => p.type === k), k);
});

test('the stones chime, the buoys ring and tall places point the way to the sky gardens', () => {
  const heard = [], specks = [];
  const game = { world: W, time: 1, players: [], sound: { fx: (n) => heard.push(n) }, rumble() {}, gfx: { spawn: (...a) => specks.push(a) } };
  const small = new Small(game), who = (x, z, y) => ({ x, z, y, slot: 0, grounded: true, ui: null });
  const run = () => { game.time += 2; small.update(0.2); };
  game.players = [who(small.chimes[0].x, small.chimes[0].z, small.chimes[0].y)]; run(); assert.ok(heard.includes('star'));
  game.players = [who(small.buoys[0].x + 1, small.buoys[0].z, -0.6)]; run(); assert.ok(heard.includes('count'));
  game.players = [who(small.cup.x, small.cup.z, small.cup.y + 2.75)]; run(); assert.ok(heard.includes('splash'));
  game.players = [who(small.cat.x, small.cat.z, small.cat.y + 3)]; run(); assert.ok(heard.includes('heart'));
  game.players = [who(small.volcano.x + 8, small.volcano.z, 3)]; let n = specks.length; run(); assert.ok(specks.length > n);
  for (const o of GLIDES) { game.players = [who(o.x, o.z, o.high + 3)]; n = specks.length; run(); assert.ok(specks.length > n, o.to); }
  for (const s of specks) assert.ok(s.slice(0, 6).every(Number.isFinite));
  n = heard.length; const m = specks.length; game.players = [who(0, 10, 5)]; run(); assert.equal(heard.length, n); assert.equal(specks.length, m, 'quiet on the first island');
});
