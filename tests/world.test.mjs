import test from 'node:test';
import assert from 'node:assert/strict';
import { MeshBuilder, heartOutline, starOutline } from '../src/gfx/meshbuilder.js';
import { World } from '../src/world/world.js';
import { REGIONS, ISLETS } from '../src/world/terrain.js';
import { SITES, DECKS, RINGS, SKY, LIP, SPIRE_STEPS, SPIRE_TOP, spireAngle } from '../src/world/places.js';
import { Player } from '../src/game/player.js';
import { PROPS } from '../src/world/props.js';

// Back-face culling is on, so every triangle must face the way its normals point.
const winding = (m) => {
  let bad = 0, all = 0;
  for (let k = 0; k < m.i.length; k += 3) {
    const [a, b, c] = [m.i[k], m.i[k + 1], m.i[k + 2]], P = (q) => m.p.slice(q * 3, q * 3 + 3), n = (q) => m.n.slice(q * 3, q * 3 + 3);
    const A = P(a), B = P(b), C = P(c), u = B.map((v, i) => v - A[i]), v = C.map((w, i) => w - A[i]);
    const g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], N = n(a).map((x, i) => x + n(b)[i] + n(c)[i]);
    if (Math.hypot(...g) < 1e-9) continue; all++;
    if (g[0] * N[0] + g[1] * N[1] + g[2] * N[2] < -1e-9) bad++;
  }
  return bad / all;
};
test('primitives wind outward', () => {
  const T = {
    ball: (m) => m.ball(0, 0, 0, 1, 2, 1), box: (m) => m.box(0, 0, 0, 1, 1, 1), tube: (m) => m.tube([[0, 0, 0], [0, 1, 0], [1, 2, 0]], 0.2),
    tubeX: (m) => m.tube([[0, 0, 0], [3, 0, 0]], 0.2), tubeZ: (m) => m.tube([[0, 0, 0], [0, 0, 3]], 0.2), tubeDown: (m) => m.tube([[0, 3, 0], [0, 0, 0]], 0.2),
    lathe: (m) => m.lathe(0, 0, 0, [[0, 1], [1, 1], [2, 0.2]]), tz: (m) => m.torus(0, 0, 0, 2, 0.3), ty: (m) => m.torus(0, 0, 0, 2, 0.3, 16, 6, 0, 6.2832, 'y'), tx: (m) => m.torus(0, 0, 0, 2, 0.3, 16, 6, 0, 6.2832, 'x'),
    heart: (m) => m.extrude(heartOutline(1), 0.2), star: (m) => m.extrude(starOutline(1), 0.2),
  };
  for (const [k, f] of Object.entries(T)) { const m = new MeshBuilder(); f(m); assert.ok(winding(m) < 0.02, `${k} ${winding(m)}`); }
  const b = new MeshBuilder(); b.ball(0, 0, 0, 1); // and normals point away from the middle
  for (let k = 0; k < b.p.length; k++) assert.ok(b.p[k] * b.n[k] >= -1e-9);
  for (const f of [T.lathe, T.tube]) { const m = new MeshBuilder(); f(m); assert.ok(m.n[0] * m.p[0] + m.n[2] * m.p[2] > 0); }
});
test('every prop builds at every detail level and gets cheaper with distance', () => {
  for (const [k, p] of Object.entries(PROPS)) {
    const c = [0, 1, 2].map((d) => { const m = new MeshBuilder(); p.build(m, d, 0.6); assert.ok(m.p.every(Number.isFinite), k); assert.ok(m.count === 0 || winding(m) < 0.25, `${k} lod${d} winding ${winding(m)}`); return m.i.length / 3; });
    assert.ok(c[0] >= c[1] && c[1] >= c[2], `${k} ${c}`);
  }
});
const W = new World();
test('regions are dry land and lanterns reachable', () => {
  for (const r of REGIONS) assert.ok(W.height(...r.lantern) > 0.9, `${r.id} ${W.height(...r.lantern)}`);
  for (const [x, z] of [...W.spawn, ...W.ponySpots, ...W.npcSpots, ...W.carSpots]) {
    const p = { x, z, y: W.height(x, z) }; assert.ok(p.y > 0.5, `spot ${x},${z}`); assert.ok(!W.push(p, 0.4), `spot in wall ${x},${z}`);
  }
});
test('roads stay above water and are not absurdly steep', () => {
  for (const [n, r] of W.T.roads.entries()) for (let k = 1; k < r.length; k++) {
    const h = W.height(r[k][0], r[k][1]), g = W.height(r[k - 1][0], r[k - 1][1]), d = Math.hypot(r[k][0] - r[k - 1][0], r[k][1] - r[k - 1][1]);
    assert.ok(h > 0.3, `road ${n} wet at ${r[k]}`); assert.ok(Math.abs(h - g) / d < 0.75, `road ${n} steep ${(h - g) / d} at ${r[k]}`);
  }
});
test('budget', () => {
  const t = performance.now(), g = W.mesh(); let q; do { q = g.next(); } while (!q.done);
  const M = q.value, lod = [0, 1, 2].map((d) => M.chunks.reduce((s, c) => s + c.lods[d].count / 3, 0));
  console.log(`mesh ${(performance.now() - t) | 0}ms verts ${M.verts} tris/lod ${lod} props ${W.props.length} stars ${W.stars.length} lamps ${W.lamps.length} chunks ${M.chunks.length}`);
  const t2 = performance.now(); W.bake(); console.log(`bake ${(performance.now() - t2) | 0}ms`);
  assert.ok(M.verts < 4_000_000);
});
test('the island is an island: sea all round, and nobody starts beside a tree', () => {
  for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; if (W.T.pathDist(Math.cos(a) * 238, Math.sin(a) * 238) < 6 || W.T.paths.some((p) => p.some(([x, z]) => Math.hypot(x - Math.cos(a) * 238, z - Math.sin(a) * 238) < 18))) continue; /* a causeway */ assert.ok(W.height(Math.cos(a) * 238, Math.sin(a) * 238) < -2, `no sea at ${k}: ${W.height(Math.cos(a) * 238, Math.sin(a) * 238)}`); }
  for (const [x, z] of [...W.spawn, ...W.carSpots]) for (const p of W.props) if (['blossom', 'swirl', 'pine', 'palm', 'bigshroom', 'bouncer'].includes(p.type)) assert.ok(Math.hypot(p.x - x, p.z - z) > 2.5, `${p.type} at spot ${x},${z}`);
});

// ---------------------------------------------------------------- the places off the beaten path
const find = (type) => W.props.find((p) => p.type === type);
const local = (p, a, b) => [p.x + a * Math.cos(p.ry) + b * Math.sin(p.ry), p.z - a * Math.sin(p.ry) + b * Math.cos(p.ry)];
/** drive the game's own movement code: head for (tx, tz) until standing there, or give up */
function go(p, tx, tz, { glide = false, sec = 20, near = 0.35 } = {}) {
  const g = { world: W, fx() {}, rumble() {}, burst() {}, dust() {}, splash() {} };
  p.pad = { on: { jump: false, run: false }, hit: { jump: false } };
  for (let t = 0; t < sec; t += 1 / 60) {
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d < near && p.grounded) return true;
    p.pad.on.jump = glide && !p.grounded;
    const k = Math.min(1, d / 3) / (d || 1);
    Player.prototype.foot.call(p, g, 1 / 60, dx * k, dz * k, Math.min(1, d / 3), true);
  }
  return false;
}
const doll = (x, z, y = W.surface(x, z, 99), grounded = true) => ({ x, y, z, vx: 0, vy: 0, vz: 0, yaw: 0, moveYaw: 0, lean: 0, speed: 0, grounded, coyote: 0, buffer: 0, flutter: 1, air: 0, dance: -1, brand: { color: [1, 1, 1] } });
/** drop a doll onto a mushroom and wait for the boing before steering anywhere */
function boing(x, z, y) {
  const p = doll(x, z, y + 2, false), g = { world: W, fx() {}, rumble() {}, burst() {}, dust() {}, splash() {} };
  p.pad = { on: {}, hit: {} };
  for (let t = 0; t < 3 && p.vy < 20; t += 1 / 60) Player.prototype.foot.call(p, g, 1 / 60, 0, 0, 0, true);
  assert.ok(p.vy > 20, `no bounce at ${x},${z}`);
  return p;
}
const walk = (p, pts) => { for (const [x, z] of pts) assert.ok(go(p, x, z), `stuck on the way to ${x.toFixed(1)},${z.toFixed(1)}, at ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}`); };
const level = (p, y, what) => assert.ok(Math.abs(p.y - y) < 0.05, `${what}: height ${p.y.toFixed(2)}, wanted ${y.toFixed(2)}`);

test('the islets are dry, inside the fence, and you can swim out to them', () => {
  for (const i of ISLETS) {
    assert.ok(W.height(i.x, i.z) > 1.5, i.id);
    assert.ok(Math.hypot(i.x, i.z) + i.r < 232, i.id);
    for (const g of REGIONS) assert.ok(Math.hypot(i.x - g.x, i.z - g.z) > g.r + i.r, `${i.id} changes how much ${g.id} must bloom`);
    const d = Math.hypot(i.x, i.z), k = (d - 36) / d, /* outside the railway, which has stairs and crossings of its own */ p = doll(i.x * k, i.z * k);
    walk(p, [i.id === 'turtle' ? [i.x, i.z - 9] : [i.x + 12, i.z]]);
  }
});
test('the Petal Spire can be walked to the very top, and down again, without one jump', () => {
  const s = find('petalspire');
  const pt = (k, r = 7) => local(s, Math.sin(spireAngle(k)) * r, Math.cos(spireAngle(k)) * r);
  const path = [pt(-3, 5.8), pt(0, 5.8)];
  for (let k = 3; k < SPIRE_STEPS; k += 4) path.push(pt(k));
  const p = doll(...path[0], W.height(...path[0]) + 0.1);
  assert.ok(p.y - s.y < 0.3, `the foot of the ramp is ${p.y - s.y} high`);
  walk(p, [...path, local(s, 0, 3)]);
  level(p, s.y + SPIRE_TOP, 'spire top');
  for (let r = 6.1; r < 7.8; r += 0.1) { // a car is wider than the gap on either side of the post
    const [x, z] = local(s, Math.sin(spireAngle(-0.5)) * r, Math.cos(spireAngle(-0.5)) * r), car = { x, y: s.y, z };
    assert.ok(W.push(car, 1.45, 1.4), `a car can drive onto the spire ${r} m out`);
  }
  walk(p, [...path].reverse());
  assert.ok(p.y - s.y < 0.6);
});
test('treehouses: ramp and ribbon bridges to 5, 10 and 15 metres', () => {
  const h = find('treehouses');
  const on = (k, a, r = 2.4) => local(h, DECKS[k][0] + Math.sin(a) * r, DECKS[k][1] + Math.cos(a) * r);
  const to = (i, j) => Math.atan2(DECKS[j][0] - DECKS[i][0], DECKS[j][1] - DECKS[i][1]);
  const round = (k, a, b) => { const turn = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return [0, 0.25, 0.5, 0.75, 1].map((q) => on(k, a + turn * q)); };
  const p = doll(...local(h, 0, 16));
  walk(p, [local(h, 0, 9), ...round(0, 0, to(0, 1))]); level(p, h.y + DECKS[0][2], 'first deck');
  walk(p, [on(0, to(0, 1), 3.4), ...round(1, to(1, 0), to(1, 2))]); level(p, h.y + DECKS[1][2], 'second deck');
  walk(p, [on(1, to(1, 2), 3.4), on(2, to(2, 1))]); level(p, h.y + DECKS[2][2], 'third deck');
  walk(p, [on(2, to(2, 1), 3.4), ...round(1, to(1, 2), to(1, 0)), on(1, to(1, 0), 3.4), ...round(0, to(0, 1), 0), local(h, 0, 9), local(h, 0, 16)]);
  assert.ok(p.y - h.y < 0.6);
});
test('fairy spires: mushroom to the first ring, mushroom again to the second', () => {
  for (const s of W.props.filter((p) => p.type === 'fairyspire')) {
    const [low, high] = W.solids.filter((q) => q.bounce && Math.hypot(q.x - s.x, q.z - s.z) < 9 && q.r < 2);
    const inward = (q, r) => { const d = Math.hypot(q.x - s.x, q.z - s.z); return [s.x + (q.x - s.x) / d * r, s.z + (q.z - s.z) / d * r]; };
    let p = boing(low.x, low.z, low.y1);
    assert.ok(go(p, ...inward(low, 3.8), { near: 1 }), 'missed the first ring'); level(p, s.y + RINGS[0].y, 'first ring');
    p = boing(high.x, high.z, high.y1);
    assert.ok(go(p, ...inward(high, 1.8), { near: 0.8 }), 'missed the second ring'); level(p, s.y + RINGS[1].y, 'second ring');
  }
});
test('the grotto lets a child walk in and out but not a car, and its mushrooms reach the floating islet', () => {
  const f = find('falls'), p = doll(...local(f, 0, 10));
  walk(p, [local(f, 0, 0), local(f, 0, 10)]);
  const car = { x: 0, y: f.y, z: 0 };
  let stopped = false;
  for (let b = 10; b > 0 && !stopped; b -= 0.1) { [car.x, car.z] = local(f, 0, b); stopped = W.push(car, 1.45, 1.4); }
  assert.ok(stopped, 'a car fits through the waterfall');
  const lip = local(f, 0, 4.9), q = boing(...lip, f.y + LIP + 1.05);
  assert.ok(go(q, ...local(f, 0, -3), { glide: true, near: 2 }), 'missed the floating islet'); level(q, f.y + SKY.y, 'islet');
});
test('the Cloud Garden can be reached from the spire top and from the second sky route', () => {
  const G = SITES.cloudgarden;
  const tower = find('petalspire'), top = W.solids.find((s) => s.bounce && s.y0 > 30 && Math.hypot(s.x - tower.x, s.z - tower.z) < 4);
  for (const from of [[top.x, top.z, top.y1], [-91.4, 74, 36 + 1.75 * 0.62]]) {
    const d = Math.hypot(from[0] - G.x, from[1] - G.z), p = boing(...from);
    assert.ok(go(p, G.x + (from[0] - G.x) / d * 7, G.z + (from[1] - G.z) / d * 7, { glide: true, near: 2.5 }), `missed from ${from}: ${p.x | 0},${p.y | 0},${p.z | 0}`);
    level(p, G.y, 'garden');
  }
});
test('nobody can get trapped: from everywhere a child can walk or jump to, there is a way out', () => {
  const STEP = 0.5;
  for (const [type, R] of [['petalspire', 14], ['treehouses', 26], ['fairyspire', 10], ['turtle', 14], ['falls', 14], ['teaparty', 6], ['wishwell', 6], ['balloons', 8]]) {
    const o = find(type), n = Math.round(R * 2 / STEP) + 1, ids = new Map(), nodes = [], back = [], out = [];
    const node = (i, j, y) => {
      const key = `${i},${j},${Math.round(y * 5)}`;
      if (!ids.has(key)) { ids.set(key, nodes.length); nodes.push([i, j, y]); back.push([]); if (i === 0 || j === 0 || i === n - 1 || j === n - 1) out.push(nodes.length - 1); }
      return ids.get(key);
    };
    const X = (i) => o.x - R + i * STEP, Z = (j) => o.z - R + j * STEP;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (const y of [W.height(X(i), Z(j)) + 0.1, 99]) {
      const t = { x: X(i), z: Z(j), y: Math.max(-0.62, W.surface(X(i), Z(j), y)) };
      if (!W.push(t, 0.25)) node(i, j, t.y);
    }
    for (let q = 0; q < nodes.length; q++) {
      const [i, j, y] = nodes[q];
      for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
        if (a < 0 || b < 0 || a >= n || b >= n) continue;
        for (const lift of [0, 1.7]) { // walk (or drop), then jump
          const t = { x: X(a), y: y + lift, z: Z(b) };
          if (W.push(t, 0.25)) continue;
          const k = node(a, b, Math.max(-0.62, W.surface(X(a), Z(b), y + lift)));
          back[k].push(q);
        }
      }
    }
    const free = new Uint8Array(nodes.length), queue = [...out];
    for (const k of queue) free[k] = 1;
    while (queue.length) for (const q of back[queue.pop()]) if (!free[q]) { free[q] = 1; queue.push(q); }
    const stuck = nodes.findIndex((_, k) => !free[k]);
    assert.ok(stuck < 0, stuck < 0 ? '' : `${type}: trapped at ${X(nodes[stuck][0])},${Z(nodes[stuck][1])} height ${nodes[stuck][2]}`);
  }
});
test('every new wish star can be collected, and no star is buried', () => {
  const bouncers = W.solids.filter((s) => s.bounce);
  W.stars.forEach(([x, y, z], k) => {
    for (const s of W.solids) assert.ok(!(y - 0.1 > s.y0 && y + 0.1 < s.y1 && W.inside(s, x, z)), `star ${k} inside something at ${x},${y},${z}`);
    if (k < 80 || Math.hypot(x, z) > 240 || y > 60 || (Math.hypot(x - 92, z - 90) < 62 && y > 6)) return; // the first eighty are the original island's; the isles and the sky test their own
    const floor = Math.max(-0.62, W.surface(x, z, y)), standing = y - (floor + 1.1);
    const bounce = bouncers.some((s) => W.inside(s, x, z, 1.5) && y > s.y1 && y - s.y1 < 13.5);
    // a star just off the edge of a roof is for leaping at
    const leap = [1, 2, 3, 4].some((d) => [0, 1, 2, 3, 4, 5, 6, 7].some((q) => { const a = q * Math.PI / 4, up = y - (W.surface(x + Math.cos(a) * d, z + Math.sin(a) * d, y) + 1.1); return up > -2 && up < 2; }));
    assert.ok(Math.abs(standing) < 2 || bounce || leap, `star ${k} out of reach at ${x},${y},${z} (floor ${floor})`);
  });
  assert.ok(W.stars.length + W.lamps.length <= 1400);
});
test('the new places stay off the roads', () => {
  const room = { petalspire: 15, treehouses: 6, fairyspire: 10, teaparty: 7, wishwell: 7, balloons: 7 };
  for (const p of W.props) if (room[p.type]) {
    const spots = p.type === 'treehouses' ? DECKS.map(([a, b]) => local(p, a, b)).concat([local(p, 0, 14)]) : [[p.x, p.z]];
    for (const [cx, cz] of spots) for (const road of W.T.roads) for (const [x, z] of road) assert.ok(Math.hypot(x - cx, z - cz) > room[p.type], `${p.type} beside a road at ${x | 0},${z | 0}`);
  }
});
