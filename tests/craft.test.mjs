// The shared modelling tools, and the vertex budgets of the props built with them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MeshBuilder } from '../src/gfx/meshbuilder.js';
import { PROPS } from '../src/world/props.js';
import { crown, bloom, blade, boulder, gem, board, turned, skin, dot, flat2, geodesic } from '../src/world/craft.js';

/** share of triangles whose face looks away from their own normals */
const wrong = (m) => {
  let bad = 0, all = 0;
  for (let k = 0; k < m.i.length; k += 3) {
    const [a, b, c] = [m.i[k], m.i[k + 1], m.i[k + 2]], P = (q) => m.p.slice(q * 3, q * 3 + 3), n = (q) => m.n.slice(q * 3, q * 3 + 3);
    const A = P(a), u = P(b).map((v, i) => v - A[i]), v = P(c).map((w, i) => w - A[i]);
    const g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], N = n(a).map((x, i) => x + n(b)[i] + n(c)[i]);
    if (Math.hypot(...g) < 1e-9) continue;
    all++;
    if (g[0] * N[0] + g[1] * N[1] + g[2] * N[2] < -1e-9) bad++;
  }
  return all ? bad / all : 0;
};
const build = (f) => { const m = new MeshBuilder(); m.push(3, 2, -4, 0.7, 1.2); f(m); m.pop(); return m; };

test('the even sphere shares its points and faces outward', () => {
  for (const f of [1, 2, 4, 6]) {
    const G = geodesic(f);
    assert.equal(G.p.length, 10 * f * f + 2);
    assert.equal(G.i.length / 3, 20 * f * f);
    for (let k = 0; k < G.i.length; k += 3) {
      const [A, B, C] = [0, 1, 2].map((q) => G.p[G.i[k + q]]);
      const u = B.map((v, i) => v - A[i]), v = C.map((w, i) => w - A[i]);
      const out = (u[1] * v[2] - u[2] * v[1]) * A[0] + (u[2] * v[0] - u[0] * v[2]) * A[1] + (u[0] * v[1] - u[1] * v[0]) * A[2];
      assert.ok(out > 0, `face ${k / 3} of cut ${f} is inside out`);
    }
  }
});

test('every tool winds its triangles the way its normals point, also moved and turned', () => {
  const tools = {
    crown: (m) => crown(m, 0, 2, 0, [[0, 0, 0, 1.5], [1.2, -0.3, 0, 1], [0, 1, 0.4, 0.9]], 4, [0.5, 0.8, 0.5]),
    bloom: (m) => bloom(m, [0, 1, 0], [0.3, 0.8, -0.5], 0.3, [1, 0.6, 0.8]),
    blade: (m) => blade(m, [[0, 1, 0], [0.6, 1.4, 0.2], [1.3, 1.2, 0.4], [1.8, 0.6, 0.5]], [0.05, 0.3, 0.2, 0], [0.4, 0.8, 0.5]),
    boulder: (m) => boulder(m, 0, 0.3, 0, 1, 0.6, 1, 3, () => [0.8, 0.7, 0.9], { seed: 4 }),
    gem: (m) => gem(m, [0, 0, 0], [0.4, 2, 0.1], 0.3, 6, [0.7, 0.8, 1]),
    board: (m) => board(m, 0, 0, 0, 2, 0.15, 0.3, [0.9, 0.6, 0.7]),
    turned: (m) => turned(m, 0, 0, 0, [[0, 0, [1, 1, 1]], [1, 0.1, [1, 1, 1]], [0.8, 1, [1, 1, 1]], [0, 1.2, [1, 1, 1]]], 12),
    skin: (m) => skin(m, 3, 4, (i, j) => [j - 1.5, i, Math.sin(j) * 0.1, [1, 1, 1]]),
    dot: (m) => dot(m, [0, 1, 0], [0.4, 0.6, 0.7], 0.2, [1, 1, 1]),
    flat: (m) => flat2(m, [[0, 0, 0], [1, 0.2, 0], [1.2, 1, 0.3], [0, 1, 0.2]], [1, 1, 1]),
  };
  for (const [name, f] of Object.entries(tools)) {
    const m = build(f);
    assert.ok(m.count > 0 && m.p.every(Number.isFinite) && m.n.every(Number.isFinite), name);
    assert.ok(wrong(m) < 0.02, `${name}: ${wrong(m)}`);
  }
});

test('a flower costs three points a petal and one for its heart', () => {
  for (const petals of [4, 5, 6]) assert.equal(build((m) => bloom(m, [0, 0, 0], [0, 1, 0], 1, [1, 1, 1], petals)).count, petals * 3 + 1);
});

// The most vertices each remade prop may have at detail 0, 1 and 2. There are hundreds of some of these,
// four views, and a low-power chip: raise a number only with a bench run to show for it.
const MOST = {
  blossom: [900, 350, 120], swirl: [900, 305, 86], pine: [487, 149, 67], palm: [805, 314, 96], bouncer: [1407, 477, 105],
  glowshroom: [465, 171, 0], bigshroom: [900, 350, 111], topiary: [1885, 154, 90], fountain: [4392, 1270, 329], lamp: [675, 175, 77],
  bench: [1275, 265, 0], fence: [610, 119, 0], bale: [377, 157, 36], arch: [2847, 676, 350], pier: [3490, 1471, 114],
  parasol: [442, 230, 131], shell: [855, 273, 0], sandcastle: [1152, 417, 216], stage: [4507, 1587, 349], wheelbase: [735, 286, 160],
  lily: [890, 430, 36], crystal: [400, 124, 32], rock: [537, 140, 35], bush: [1197, 210, 0], sunflower: [507, 201, 0],
  cloud: [4572, 1098, 398], lighthouse: [1845, 592, 268], planter: [1547, 345, 181],
};
const VARIANTS = Array.from({ length: 101 }, (_, k) => k / 100);

test('no variant of any remade prop goes over its vertex budget', () => {
  for (const [name, most] of Object.entries(MOST)) for (const v of VARIANTS) for (let d = 0; d < 3; d++) {
    const m = new MeshBuilder();
    PROPS[name].build(m, d, v);
    assert.ok(m.count <= most[d], `${name} detail ${d} variant ${v}: ${m.count} > ${most[d]}`);
    assert.ok(m.p.every(Number.isFinite), `${name} detail ${d} variant ${v}`);
  }
});

test('trees come in at least three shapes, and keep their height from near to far', () => {
  const size = (name, d, v) => {
    const m = new MeshBuilder();
    PROPS[name].build(m, d, v);
    let top = 0, wide = 0;
    for (let k = 0; k < m.p.length; k += 3) { top = Math.max(top, m.p[k + 1]); wide = Math.max(wide, Math.abs(m.p[k]), Math.abs(m.p[k + 2])); }
    return [top, wide, m.count];
  };
  for (const name of ['blossom', 'swirl', 'pine', 'palm', 'bigshroom']) {
    const shapes = new Set(VARIANTS.map((v) => { const [top, wide, n] = size(name, 0, v); return `${Math.round(top * 3)},${Math.round(wide * 3)},${n}`; }));
    assert.ok(shapes.size >= 3, `${name} has ${shapes.size} shapes`);
    for (const v of [0.02, 0.14, 0.33, 0.51, 0.78, 0.96]) {
      const near = size(name, 0, v)[0];
      for (const d of [1, 2]) assert.ok(Math.abs(size(name, d, v)[0] - near) < near * 0.12, `${name} ${v}: detail ${d} is ${size(name, d, v)[0].toFixed(2)} high, near is ${near.toFixed(2)}`);
    }
  }
});
