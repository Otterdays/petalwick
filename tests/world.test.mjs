import test from 'node:test';
import assert from 'node:assert/strict';
import { MeshBuilder, heartOutline, starOutline } from '../src/gfx/meshbuilder.js';
import { World } from '../src/world/world.js';
import { REGIONS } from '../src/world/terrain.js';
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
  assert.ok(M.verts < 1_400_000);
});
test('the island is an island: sea all round, and nobody starts beside a tree', () => {
  for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; assert.ok(W.height(Math.cos(a) * 238, Math.sin(a) * 238) < -2, `no sea at ${k}: ${W.height(Math.cos(a) * 238, Math.sin(a) * 238)}`); }
  for (const [x, z] of [...W.spawn, ...W.carSpots]) for (const p of W.props) if (['blossom', 'swirl', 'pine', 'palm', 'bigshroom', 'bouncer'].includes(p.type)) assert.ok(Math.hypot(p.x - x, p.z - z) > 2.5, `${p.type} at spot ${x},${z}`);
});
