// What is built on Fernwild: the crown of Heart Hill, the canopy walk, the waterfall cave, the pool and its stream,
// the great nest, the drum ring, the mud slide and the flyer's perch. Sizes and places come from fern-land.js.
import { TAU } from '../../core/math.js';
import { mix, C, hex } from '../../brand.js';
import { heartOutline, starOutline } from '../../gfx/meshbuilder.js';
import { PROPS, puff } from '../props.js';
import { S, W, CREAM, GOLD, LEAF, TEAL, LIME, PETAL, BARK, BARK_DARK, WOOD, WOOD2, ROPE, ROCK, MOSS, WATER, FOAM, MUD, MUD2, surf, blade, add, sub, norm, cross, bez } from './fern-kit.js';
import { HILL, FALLS, POOL, POND, STREAM, DRUMS, PERCH, TREES, DECK_R, RAMP_FOOT, MUD as MUDWAY, gridHeight, trailAt } from './fern-land.js';

const RAINBOW = [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac];
const local = (o) => [o.x, o.z];

// ---------------------------------------------------------------- walkable slabs, ramps and rails
const RISE = 0.27, RAIL_H = 0.9;
/** steps from [x, z, h] to [x, z, h], up, down or level */
export function ramp(a, b, w) {
  const [ax, az, ah] = a, [bx, bz, bh] = b, dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
  const n = Math.max(Math.ceil(Math.abs(bh - ah) / RISE - 1e-6), Math.ceil(L / 1.1)), ry = Math.atan2(dx, dz);
  return Array.from({ length: n }, (_, k) => {
    const q = (k + 0.5) / n;
    return { x: ax + dx * q, z: az + dz * q, ry, hx: w / 2, hz: L / n / 2 + 0.07, top: ah + (bh - ah) * (bh > ah ? (k + 1) / n : k / n) };
  });
}
const rails = (steps) => steps.flatMap((q) => [-1, 1].map((side) => {
  const off = side * (q.hx + 0.12);
  return { x: q.x + Math.cos(q.ry) * off, z: q.z - Math.sin(q.ry) * off, ry: q.ry, hx: 0.12, hz: q.hz, top: q.top };
}));
const under = (top) => (top < 2 ? -2 : top - 0.45);
const stepSolid = (q) => ({ x: q.x, z: q.z, ry: q.ry, hx: q.hx, hz: q.hz, y0: under(q.top), y1: q.top, platform: 1 });
const railSolid = (q) => ({ x: q.x, z: q.z, ry: q.ry, hx: q.hx, hz: q.hz, y0: under(q.top), y1: q.top + RAIL_H });

/** planks and vine rails along a flight of steps; the vine hangs with little flowers */
function drawRun(m, d, steps, { ground = false } = {}) {
  const edgeAt = (q, side, up) => { const off = side * q.hx; return [q.x + Math.cos(q.ry) * off, q.top + up, q.z - Math.sin(q.ry) * off]; };
  if (d === 0) for (let k = 0; k < steps.length; k++) {
    const q = steps[k]; m.push(q.x, 0, q.z, q.ry);
    const lo = ground && q.top < 0.8 ? -0.3 : q.top - 0.24;
    m.color(k & 1 ? WOOD : WOOD2).box(0, lo, 0, q.hx * 2 - 0.08, q.top - lo, q.hz * 2 - 0.07);
    m.color(mix(WOOD2, C.plum, 0.25)).quad([-q.hx, lo, -q.hz], [q.hx, lo, -q.hz], [q.hx, lo, q.hz], [-q.hx, lo, q.hz]);
    m.pop();
  } else { // from further off: the same flight as one smooth plank walk
    const marks = [0, Math.floor(steps.length / 3), Math.floor(steps.length * 2 / 3), steps.length - 1];
    for (let i = 0; i < marks.length - 1; i++) {
      const a = steps[marks[i]], b = steps[marks[i + 1]];
      m.color(i & 1 ? WOOD : WOOD2);
      m.quad(edgeAt(a, -1, 0), edgeAt(a, 1, 0), edgeAt(b, 1, 0), edgeAt(b, -1, 0), true);
      for (const s of [-1, 1]) m.color(BARK).quad(edgeAt(a, s, -0.55), edgeAt(b, s, -0.55), edgeAt(b, s, 0), edgeAt(a, s, 0), true);
    }
  }
  if (d === 2) return;
  if (d === 0) for (const side of [-0.92, 0.92]) { // two great vines carry the boards
    const under = steps.filter((_, k) => k % 3 === 0 || k === steps.length - 1).map((q) => edgeAt(q, side, -0.3));
    if (under.length > 1) m.color(BARK).tube(under, 0.17, 6);
  }
  for (const side of [-1, 1]) {
    const at = (q, up = RAIL_H) => { const off = side * (q.hx + 0.08); return [q.x + Math.cos(q.ry) * off, q.top + up, q.z - Math.sin(q.ry) * off]; };
    const posts = steps.filter((_, k) => k % S(d, 6, 10) === 0 || k === steps.length - 1);
    const line = posts.flatMap((q, k) => (k < posts.length - 1 ? [at(q), add(bez(at(q), at(q), at(posts[k + 1]), 0.5), [0, -0.22, 0])] : [at(q)]));
    m.color(mix(LEAF[1], LIME, 0.25)).tube(line, 0.075, S(d, 4, 3));
    posts.forEach((q, k) => {
      const p = at(q);
      m.color(BARK).tube([at(q, -0.3), p], 0.1, S(d, 5, 4), 0.085);
      m.color(RAINBOW[(k * 2 + (side > 0 ? 1 : 0)) % 6], 0.15).ball(p[0], p[1] + 0.08, p[2], 0.17, 0.15, 0.17, S(d, 6, 5), S(d, 4, 3));
      if (d === 0 && k < posts.length - 1) { // vine flowers dangling in the swag
        const n = at(posts[k + 1]), h = add(bez(p, p, n, 0.5), [0, -0.22, 0]);
        m.color(LEAF[2]).ball(h[0], h[1] - 0.2, h[2], 0.09, 0.22, 0.09, 4, 3);
        m.color(PETAL[(k + (side > 0 ? 2 : 0)) % 6], 0.2).ball(h[0], h[1] - 0.45, h[2], 0.13, 0.11, 0.13, 5, 3);
      }
    });
  }
}

// ================================================================ the crown of Heart Hill
const FLOOR = gridHeight(HILL.x, HILL.z);
const rimAt = (a, r) => gridHeight(HILL.x + Math.cos(a) * r, HILL.z + Math.sin(a) * r) - FLOOR;
const TRAIL_END = (() => { const [x, z] = trailAt(1); return Math.atan2(z - HILL.z, x - HILL.x); })();
/** eight great petals round the rim, with gaps where the trail comes in and at the front (+z, angle PI/2) */
const PETALS = [-0.38, 0.28, 0.94, 2.2, 3.55, 4.25, 4.95, 5.6].map((a) => (a + TAU) % TAU)
  .filter((a) => Math.abs(Math.atan2(Math.sin(a - TRAIL_END), Math.cos(a - TRAIL_END))) > 0.4);
const PETAL_AT = 9.0;

function crownPetal(m, d, a, k) {
  const sa = Math.sin(a), ca = Math.cos(a), rows = S(d, 11, 7, 4), cols = S(d, 7, 5, 3), y0 = rimAt(a, PETAL_AT) - 0.9;
  const col = [hex('#FF5FA8'), hex('#FF86C4'), hex('#B57CFF'), hex('#FF8FA0')][k % 4], tip = mix(col, C.butter, 0.75), tall = 1 + 0.22 * Math.max(0, -sa); // the ones at the back stand tallest
  const P = Array.from({ length: rows }, (_, r) => {
    const t = r / (rows - 1), rad = PETAL_AT - 0.9 + t * 4.4 + t * t * t * 2.2, y = y0 + (10.4 * t - 2.4 * t * t * t * t) * tall;
    const w = 2.6 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.14 + t * 0.84)), 0.65) * (r === rows - 1 ? 0.2 : 1);
    return Array.from({ length: cols }, (_, q) => {
      const e = q / (cols - 1) - 0.5, cup = e * e * 2.4 * w * 0.5 + (Math.abs(e) > 0.4 ? 0.12 : 0);
      return [ca * (rad - cup * 0.6) - sa * e * w * 2, y + cup, sa * (rad - cup * 0.6) + ca * e * w * 2];
    });
  });
  m.color(col, 0.22);
  surf(m, P, (r, q) => { const t = r / (rows - 1); const c = mix(mix(col, C.plum, 0.08), col, Math.min(1, t * 2.5)); const e = Math.abs(q / (cols - 1) - 0.5) * 2; return mix(mix(c, tip, t * t * t), W, e > 0.9 ? 0.42 : (q === (cols >> 1) ? 0.16 : 0)); }, { under: 0.0 });
  m.color(col, 0);
  if (d < 2) { // a gold midrib and three dewdrops
    const mid = P.map((row) => add(row[cols >> 1], [0, 0.07, 0]));
    m.color(C.butter, 0.3).tube(mid.filter((_, i) => i % S(d, 2, 3) === 0 || i === rows - 1), 0.13, S(d, 6, 4), 0.04);
    if (d === 0) for (const i of [5, 7]) for (const q of [1, cols - 2]) m.color(W, 0.45).ball(P[i][q][0], P[i][q][1] + 0.12, P[i][q][2], 0.13, 0.11, 0.13, 6, 4);
  }
}

PROPS.ferncrater = {
  shadows: [],
  solids: PETALS.map((a) => ({ x: Math.cos(a) * PETAL_AT, z: Math.sin(a) * PETAL_AT, r: 0.85, y0: rimAt(a, PETAL_AT) - 2.5, y1: rimAt(a, PETAL_AT) + 1.6 })),
  build(m, d) {
    m.ao = null;
    PETALS.forEach((a, k) => crownPetal(m, d, a, k));
    // the pool of warm pink bubbles the hearts rise from
    m.set({ gloss: 1, sparkle: 1 }).color(hex('#FF8CC2'), 0.55).lathe(0, 0, 0, [[0.34, 3.2], [0.44, 2.2], [0.46, 0.05]], S(d, 28, 18, 10));
    m.set({ gloss: 0, sparkle: 0 });
    m.color(CREAM, 0.1).torus(0, 0.36, 0, 3.25, 0.34, S(d, 40, 22, 12), S(d, 8, 5, 3), 0, TAU, 'y');
    for (let k = 0; k < S(d, 9, 7, 0); k++) { // round bubbles bobbing on it
      const a = k * 2.4, r = 0.4 + (k % 3) * 0.75, s = 0.28 + (k % 4) * 0.09;
      m.set({ gloss: 1 }).color(k & 1 ? C.blush : mix(C.butter, W, 0.4), 0.5).ball(Math.cos(a) * r, 0.45 + s * 0.45, Math.sin(a) * r, s, s * 0.82, s, S(d, 12, 8), S(d, 8, 5)).set({ gloss: 0 });
    }
    // heart stones round the rim
    for (let k = 0; k < S(d, 18, 12, 8); k++) {
      const a = (k / S(d, 18, 12, 8)) * TAU + 0.07, r = HILL.rim + 0.05, y = rimAt(a, r);
      m.push(Math.cos(a) * r, y + 0.05, Math.sin(a) * r, -a + Math.PI / 2);
      m.set({ gloss: 0.5 }).color(k & 1 ? CREAM : mix(C.blush, W, 0.35)).ball(0, 0, 0, 0.5, 0.3, 0.42, S(d, 10, 7, 5), S(d, 7, 5, 3)).set({ gloss: 0 });
      if (d === 0 && k % 3 === 0) m.color(C.rose, 0.4).extrude(heartOutline(0.17, 12), 0.1, 0, 0.45, 0);
      m.pop();
    }
    // curly vines that carry glowing hearts into the sky, between the petals
    for (const [k, a] of [0.52, 4.25, 5.65].entries()) {
      const y = rimAt(a, 8.3), pts = [];
      for (let i = 0; i <= S(d, 24, 14, 6); i++) { const t = i / S(d, 24, 14, 6), r = 8.3 + t * 1.2 + Math.cos(t * 9) * 0.5 * t, q = a + Math.sin(t * 9) * 0.085; pts.push([Math.cos(q) * r, y - 0.4 + t * (6.2 + k), Math.sin(q) * r]); }
      m.set({ sway: 0.12 }).color(mix(LEAF[1], LIME, 0.3)).tube(pts, 0.2, S(d, 6, 4, 3), 0.07);
      const top = pts[pts.length - 1];
      m.set({ gloss: 0.6 }).color(k & 1 ? C.butter : C.rose, 0.6);
      m.push(top[0], top[1] + 0.75, top[2], -a + Math.PI / 2);
      m.extrude(heartOutline(0.85, S(d, 22, 14, 10)), 0.42, 0, 0, 0);
      m.pop(); m.set({ gloss: 0, sway: 0 });
      if (d < 2) for (let i = 4; i < pts.length - 2; i += 5) { const p = pts[i]; blade(m, p, add(p, [0, 0.5, 0.45]), add(p, [0, 0.15, 1.1]), 0.28, LEAF[2], LEAF[3], { n: 4 }); }
    }
    // a rainbow over the top of the world, to be seen from the causeway
    const R = 12.5, y = rimAt(Math.PI, 7.5) - 1.2;
    for (const [k, c] of [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac].entries()) {
      m.color(c, 0.55).torus(0, y, -3.2, R - k * 0.46, 0.25, S(d, 44, 24, 14), S(d, 6, 4, 3), 0.03, Math.PI - 0.03, 'z');
    }
    if (d < 2) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { m.color(W, 0.2); puff(m, s * (R - 1.1) + (k - 1.5) * 0.9 * s, y + 0.3 + (k & 1) * 0.5, -3.2 + (k - 1.5) * 0.3, 1.1 - (k % 3) * 0.2, W, d + 1, 0.8); }
  },
};

// ================================================================ the canopy walk
const BASE = 3.4;
const toward = (i, j) => Math.atan2(TREES[j][0] - TREES[i][0], TREES[j][1] - TREES[i][1]);
const rimPoint = (k, a, r = DECK_R - 0.1) => [TREES[k][0] + Math.sin(a) * r, TREES[k][1] + Math.cos(a) * r, TREES[k][2]];
const footA = (k, f) => Math.atan2(f[0] - TREES[k][0], f[1] - TREES[k][1]);
export const RUNS = [
  ramp([RAMP_FOOT[0][0], RAMP_FOOT[0][1], 0], rimPoint(0, footA(0, RAMP_FOOT[0])), 2.6),
  ramp(rimPoint(0, toward(0, 1)), rimPoint(1, toward(1, 0)), 2.4),
  ramp(rimPoint(1, toward(1, 2)), rimPoint(2, toward(2, 1)), 2.4),
  ramp([RAMP_FOOT[1][0], RAMP_FOOT[1][1], 0], rimPoint(2, footA(2, RAMP_FOOT[1])), 2.6),
];
const DOORS = [[footA(0, RAMP_FOOT[0]), toward(0, 1)], [toward(1, 0), toward(1, 2)], [toward(2, 1), footA(2, RAMP_FOOT[1])]];
const CX = 36, CZ = 1; // the prop sits in the middle of its three trees

function giantTree(m, d, k) {
  const [x, z, h] = TREES[k], g = S(d, 18, 11, 7);
  m.push(x - CX, 0, z - CZ);
  // a great trunk with rippling roots
  const flare = (r, th) => [1 + (r === 0 ? 0.55 : r === 1 ? 0.2 : 0) * Math.max(0, Math.sin(th * 5 + k)), 0];
  m.color(BARK).loft([{ p: [0, -0.6, 0], rx: 2.1, col: BARK_DARK }, { p: [0, 0.7, 0], rx: 1.35, col: BARK }, { p: [0.1, h * 0.55, 0], rx: 0.98, col: mix(BARK, WOOD2, 0.3) }, { p: [0, h + 2.4, 0], rx: 0.82, col: BARK }, { p: [0, h + 4.6, 0], rx: 0.5, col: BARK }], S(d, 16, 10, 7), { flat: true, capA: false, wave: flare });
  // the deck: a round platform with a leaf rim
  m.color(WOOD2).lathe(0, h - 0.6, 0, [[0, 1.15], [0.37, DECK_R]], g * 2 > 30 ? 30 : g, { capB: false });
  m.color(WOOD).lathe(0, h - 0.23, 0, [[0, DECK_R], [0.23, DECK_R - 0.1], [0.231, 0.05]], S(d, 30, 18, 9));
  if (d < 2) {
    if (d === 0) for (let i = 1; i < 4; i++) m.color(mix(WOOD, BARK, 0.35)).torus(0, h + 0.004, 0, i * 0.86, 0.022, 22, 3, 0, TAU, 'y');
    for (let n = 0; n < S(d, 12, 9); n++) { // leaves round the rim, pointing out and down
      const a = (n / S(d, 12, 9)) * TAU, cx = Math.sin(a), cz = Math.cos(a);
      if (DOORS[k].some((o) => Math.cos(a - o) > 0.8)) continue;
      blade(m, [cx * (DECK_R - 0.4), h - 0.2, cz * (DECK_R - 0.4)], [cx * (DECK_R + 0.6), h - 0.05, cz * (DECK_R + 0.6)], [cx * (DECK_R + 1.0), h - 0.85, cz * (DECK_R + 1.0)], 0.6, n & 1 ? LEAF[1] : TEAL, LEAF[3], { n: S(d, 4, 2) });
      if (n % 2 === 0) { // a low rail post with a bloom, between the leaves
        const px = cx * (DECK_R - 0.14), pz = cz * (DECK_R - 0.14);
        m.color(BARK).cyl(px, h - 0.1, pz, 0.09, 0.82, S(d, 5, 4));
        m.color(PETAL[(n / 2 + k) % 6 | 0], 0.2).ball(px, h + 0.8, pz, 0.2, 0.16, 0.2, S(d, 6, 5), S(d, 4, 3));
      }
    }
  }
  // the crown: clusters of big soft leaves high above the walk
  const top = h + 6.8, cols = [LEAF[1], TEAL, LEAF[2]];
  m.set({ sway: 0.18 });
  const crown = (x, y, z, r, c) => { const hi = mix(c, LIME, 0.6), lo = mix(c, C.plum, 0.2); m.ball(x, y, z, r, r * 0.66, r, S(d, 14, 10, 7), S(d, 8, 6, 4), (cp) => (cp > 0 ? mix(c, hi, cp * cp) : mix(c, lo, -cp))); };
  crown(0, top + 0.3, 0, 3.7, cols[k]);
  const clumps = S(d, 5, 5, 4);
  for (let n = 0; n < clumps; n++) { const a = (n / clumps) * TAU + k; crown(Math.cos(a) * 3.2, top - 0.8 + (n & 1) * 0.55, Math.sin(a) * 3.2, 2.25, cols[(k + n) % 3]); }
  crown(0.4, top + 2.3, -0.3, 2.2, cols[(k + 1) % 3]);
  if (d < 2) for (let n = 0; n < S(d, 7, 4); n++) {
    const a = (n / S(d, 7, 4)) * TAU + 0.3, cx = Math.cos(a), cz = Math.sin(a);
    blade(m, [cx * 3.0, top - 0.4, cz * 3.0], [cx * 6.2, top + 0.9, cz * 6.2], [cx * 7.0, top - 2.4, cz * 7.0], 1.3, cols[(n + k) % 3], LEAF[3], { n: S(d, 6, 4), jag: 0.18 });
    if (d === 0 && n % 2 === 0) { // hanging vine with a lantern flower
      const hx = cx * 3.7, hz = cz * 3.7, len = 1.7 + (n % 3) * 0.6;
      m.color(LEAF[0]).tube([[hx, top - 0.9, hz], [hx + 0.12, top - 0.9 - len * 0.5, hz], [hx, top - 0.9 - len, hz]], 0.03, 3);
      m.color(PETAL[(n + k * 2) % 6], 0.65).lathe(hx, top - 1.25 - len, hz, [[0, 0.24], [0.2, 0.3], [0.38, 0.06]], 7, { capB: false });
    }
  }
  if (d < 2) for (let n = 0; n < S(d, 7, 0); n++) { const a = n * 2.4 + k, y = top + 0.4 + (n % 3) * 0.7, r = 2.3 - (n % 3) * 0.5; m.color(PETAL[(n + k) % 6], 0.2).ball(Math.cos(a) * r, y, Math.sin(a) * r, 0.34, 0.24, 0.34, S(d, 6, 5), 3); }
  m.set({ sway: 0 });
  m.pop();
}

PROPS.ferncanopy = {
  shadows: TREES.map(([x, z]) => ({ x: x - CX, z: z - CZ, r: 5.2, h: 12 })),
  solids: [
    ...TREES.flatMap(([x, z, h]) => [
      { x: x - CX, z: z - CZ, r: DECK_R, y0: h - 0.45, y1: h, platform: 1 },
      { x: x - CX, z: z - CZ, r: 1.05, y0: -2, y1: h + 4 },
    ]),
    ...RUNS.flatMap((steps) => [...steps.map(stepSolid), ...rails(steps).map(railSolid)]).map((s) => ({ ...s, x: s.x - CX, z: s.z - CZ })),
  ],
  build(m, d) {
    m.ao = null;
    for (let k = 0; k < TREES.length; k++) giantTree(m, d, k);
    for (const [i, run] of RUNS.entries()) drawRun(m, d, run.map((q) => ({ ...q, x: q.x - CX, z: q.z - CZ })), { ground: i === 0 || i === 3 });
  },
};
export const CANOPY_AT = [CX, CZ, BASE];

// ================================================================ the waterfall and the cave behind it
const CAVE_ROCKS = [
  ...[108, 138, 168, 196, 226, 254].map((deg, k) => { const a = (deg * Math.PI) / 180; return { x: Math.sin(a) * 4.5, z: Math.cos(a) * 4.5 - 0.5, r: 1.55, h: 7.6 + (k % 3) * 1.1 + (deg > 130 && deg < 230 ? 1.6 : 0) }; }),
  { x: -3.55, z: 1.5, r: 1.35, h: 6.4 }, { x: -3.6, z: -0.2, r: 0.85, h: 6.4 }, { x: 3.55, z: 1.5, r: 1.35, h: 6.9 }, { x: -5.1, z: -0.4, r: 1.5, h: 4.4 }, { x: 5.0, z: -0.8, r: 1.6, h: 5.2 },
];
export const CAVE_ROOF = 4.3, LIP_Y = 7.0, CURTAIN_Z = 2.55;

function boulder(m, d, x, y, z, rx, ry, rz, k) {
  const c = ROCK[k % 3];
  m.color(c).ball(x, y, z, rx, ry, rz, S(d, 14, 9, 7), S(d, 9, 6, 5), (cp) => (cp > 0.45 ? mix(c, MOSS, Math.min(1, (cp - 0.45) * 2.6)) : mix(c, C.plum, Math.max(0, -cp) * 0.22)));
}
function column(m, d, q, k) {
  const c = ROCK[k % 3], g = S(d, 12, 8, 6);
  m.color(c).loft([
    { p: [q.x, -0.8, q.z], rx: q.r * 1.14, col: mix(c, C.plum, 0.2) }, { p: [q.x, q.h * 0.26, q.z], rx: q.r * 1.04, col: c }, { p: [q.x + 0.1, q.h * 0.36, q.z], rx: q.r * 1.12, col: mix(c, W, 0.2) },
    { p: [q.x, q.h * 0.62, q.z], rx: q.r * 0.96, col: mix(c, C.plum, 0.06) }, { p: [q.x - 0.08, q.h * 0.72, q.z], rx: q.r * 1.04, col: mix(c, W, 0.22) }, { p: [q.x, q.h * 0.96, q.z], rx: q.r * 0.82, col: c },
  ], g, { flat: true, capA: false, wave: (r, th) => [1 + 0.07 * Math.sin(th * 3 + k * 2 + r) + 0.04 * Math.sin(th * 7 + r * 3), 0] });
  m.color(MOSS).ball(q.x, q.h * 0.96, q.z, q.r * 0.94, 0.55, q.r * 0.94, g, S(d, 7, 5, 4), (cp) => mix(MOSS, LEAF[3], Math.max(0, cp) * 0.6));
}
/** ribbons of water facing +z, flowing from (top, z1) to (bottom, z0) with a soft forward bulge */
function sheet(m, d, x0, width, top, bottom, z1, z0, bulge = 0.5) {
  const n = S(d, 8, 4, 3), rows = S(d, 7, 4, 3), w = width / n;
  m.set({ gloss: 1, sparkle: 1 });
  for (let k = 0; k < n; k++) {
    const x = x0 - width / 2 + k * w, off = (k & 1) * 0.05 + Math.sin(k * 2.3) * 0.04, drop = Math.sin(k * 3.7) * 0.12;
    const P = Array.from({ length: rows }, (_, r) => { const t = r / (rows - 1), y = top + (bottom - top) * t + (r === 0 ? drop * 0.3 : 0), z = z1 + (z0 - z1) * t + Math.sin(t * Math.PI) * bulge + off, sw = Math.sin(t * 7 + k * 1.7) * 0.05; return [[x - 0.05 + sw, y, z], [x + w / 2 + sw, y, z + 0.05], [x + w + 0.05 + sw, y, z]]; });
    const col = k % 3 === 0 ? mix(WATER, W, 0.45) : k % 3 === 1 ? mix(WATER, W, 0.18) : WATER;
    m.color(col, 0.4);
    surf(m, P, (r, s) => mix(col, FOAM, (r + k) % 3 === 0 ? 0.55 : s === 1 ? 0.14 : 0), { two: true, under: 0.04, flip: true });
  }
  m.set({ gloss: 0, sparkle: 0 });
}

PROPS.fernfalls = {
  shadows: [{ x: 0, z: -2, r: 7, h: 9 }],
  solids: [
    ...CAVE_ROCKS.map((q) => ({ x: q.x, z: q.z, r: q.r, y0: -1, y1: q.h })),
    { x: 0, z: -0.8, r: 3.4, y0: CAVE_ROOF, y1: LIP_Y, platform: 1 },
  ],
  build(m, d) {
    m.ao = null;
    CAVE_ROCKS.forEach((q, k) => column(m, d, q, k));
    // the roof of the cave and the ledge the water jumps from
    boulder(m, d, 0, 5.8, -1.1, 3.9, 1.55, 3.3, 0); boulder(m, d, -2.2, 5.3, 0.6, 1.8, 1.15, 1.7, 1); boulder(m, d, 2.3, 5.4, 0.5, 1.9, 1.2, 1.8, 2);
    boulder(m, d, 0, 6.35, 0.9, 2.5, 0.72, 1.7, 1); // the ledge
    boulder(m, d, -0.9, 8.6, -2.8, 2.5, 1.8, 2.0, 2); boulder(m, d, 1.9, 8.2, -2.6, 2.0, 1.5, 1.8, 0);
    boulder(m, d, 0.3, 10.2, -3.4, 2.1, 1.3, 1.7, 1);
    // water: a top spring, a middle step and the great curtain across the cave mouth
    m.set({ gloss: 1, sparkle: 1 }).color(WATER, 0.45).ball(0.1, 11.35, -3.0, 1.35, 0.2, 1.1, S(d, 16, 10, 7), 4).set({ gloss: 0, sparkle: 0 });
    sheet(m, d, 0.1, 1.5, 11.4, 9.6, -2.1, -1.5, 0.25);
    m.set({ gloss: 1, sparkle: 1 }).color(WATER, 0.45).ball(0.0, 7.04, 0.5, 2.0, 0.16, 1.7, S(d, 18, 12, 8), 4).set({ gloss: 0, sparkle: 0 });
    sheet(m, d, 0.0, 2.3, 9.9, 7.05, -1.2, -0.55, 0.3);
    sheet(m, d, 0.0, 3.9, LIP_Y, 0.06, 2.05, CURTAIN_Z + 0.2, 0.55);
    if (d < 2) for (let k = 0; k < S(d, 10, 5); k++) { // round puffs of foam where it lands
      const x = -2.1 + k * (4.2 / (S(d, 10, 5) - 1)), r = 0.34 + ((k * 7) % 5) * 0.06;
      puff(m, x, 0.16, CURTAIN_Z + 0.55 + (k % 2) * 0.35, r, FOAM, 2, 0.62);
    }
    // inside the cave: crystals that glow, and little lamp mushrooms
    if (d === 0) {
      for (const [x, z, s, k] of [[-2.2, -2.2, 1, 0], [-1.3, -2.9, 0.75, 1], [2.3, -2.0, 1.1, 2], [1.4, -3.1, 0.7, 0], [-2.7, -0.6, 0.6, 2], [2.8, -0.4, 0.55, 1], [0.1, -3.4, 0.9, 1]]) {
        const col = [C.lilac, C.sky, C.blush][k];
        m.set({ gloss: 1, sparkle: 1 }).color(col, 0.8);
        for (const [dx, dz, hh, tilt] of [[0, 0, 1.3, 0], [0.3, 0.1, 0.8, 0.28], [-0.26, 0.16, 0.65, -0.3]]) m.loft([{ p: [x + dx * s, -0.1, z + dz * s], rx: 0.2 * s }, { p: [x + (dx + tilt * hh * 0.5) * s, hh * s * 0.82, z + dz * s], rx: 0.17 * s }, { p: [x + (dx + tilt * hh * 0.66) * s, hh * s * 1.12, z + dz * s], rx: 0.015 }], 6);
        m.set({ gloss: 0, sparkle: 0 });
      }
      for (const [x, z] of [[-1.9, 0.3], [2.1, 0.5], [0.9, -2.5]]) for (let j = 0; j < 3; j++) {
        const hx = x + Math.cos(j * 2.2) * 0.34 * (j ? 1 : 0), hz = z + Math.sin(j * 2.2) * 0.34 * (j ? 1 : 0), hh = 0.55 - j * 0.14;
        m.color(CREAM).cyl(hx, -0.1, hz, 0.07, hh, 5, 0.05);
        m.color(j & 1 ? C.butter : C.mint, 0.85).lathe(hx, hh - 0.14, hz, [[0, 0.24], [0.09, 0.22], [0.2, 0.12], [0.22, 0.02]], S(d, 10, 7), { capB: false });
      }
    }
    // tufts, hanging vines and blooms over the rocks
    if (d === 0) for (const [k, q] of CAVE_ROCKS.entries()) {
      if (k > 7 && k % 2) continue;
      for (let j = 0; j < 3; j++) { const a = k * 1.3 + j * 1.9, cx = Math.cos(a), cz = Math.sin(a); blade(m, [q.x, q.h + 0.2, q.z], [q.x + cx * 0.9, q.h + 1.3, q.z + cz * 0.9], [q.x + cx * 1.9, q.h + 0.1, q.z + cz * 1.9], 0.34, j & 1 ? LEAF[1] : LEAF[2], LEAF[3], { n: 5, jag: 0.3 }); }
      if (d === 0 && k > 3) { const fx = q.x * 1.02, fz = q.z + q.r * 0.93; m.color(LEAF[0]).tube([[fx, q.h - 0.2, fz - 0.15], [fx + 0.14, q.h - 1.4, fz + 0.15], [fx - 0.05, q.h - 2.6, fz + 0.12]], 0.05, 4); for (let j = 0; j < 4; j++) m.color(PETAL[(k + j) % 6], 0.3).ball(fx + Math.sin(j * 2) * 0.14, q.h - 0.55 - j * 0.6, fz + 0.2, 0.17, 0.15, 0.1, 7, 5); }
    }
    // a rainbow in the spray, low and friendly
    for (const [k, c] of RAINBOW.entries()) m.color(c, 0.55).torus(0, 0.1, CURTAIN_Z + 1.25, 3.5 - k * 0.21, 0.115, S(d, 30, 18, 10), 4, 0.15, Math.PI - 0.15, 'z');
  },
};

// ================================================================ the pool, the stream and the little pond
const inPool = (p) => [p[0] - POOL.x, p[1] - POOL.z];
const STREAM_L = STREAM.map(inPool), POND_L = inPool(local(POND));
const falls_front = [FALLS.x + Math.sin(FALLS.ry) * 3, FALLS.z + Math.cos(FALLS.ry) * 3];
/** a smooth line through the stream's corners */
function smoothLine(P, n) {
  const out = [];
  for (let k = 0; k < P.length - 1; k++) {
    const [a, b, c, d] = [P[Math.max(0, k - 1)], P[k], P[k + 1], P[Math.min(P.length - 1, k + 2)]];
    for (let i = 0; i < n; i++) { const t = i / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); }
  }
  out.push(P[P.length - 1]);
  return out;
}
function water(m, d, x, z, r, y) {
  const g = S(d, 32, 20, 10);
  m.set({ gloss: 1, sparkle: 1 }).color(WATER, 0.3).lathe(x, 0, z, [[y - 0.03, r], [y + 0.02, r * 0.62], [y + 0.03, 0.05]], g);
  m.set({ gloss: 0, sparkle: 0 });
  if (d < 2) for (const [k, rr] of [0.42, 0.72].entries()) m.color(FOAM, 0.35).torus(x + (k ? 0.3 : -0.4), y + 0.02, z + 0.2, r * rr, 0.022, g, 3, k * 2, k * 2 + 4.4, 'y');
}
function rim(m, d, x, z, r, skip, seed) {
  const n = Math.round(r * S(d, 4.6, 3.2, 2));
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU + seed, px = x + Math.cos(a) * (r + 0.18), pz = z + Math.sin(a) * (r + 0.18);
    if (skip(px, pz)) continue;
    const s = 0.42 + ((k * 7 + seed * 3) % 5) * 0.05, c = ROCK[k % 3];
    m.color(c).ball(px, 0.07, pz, s * 1.15, s * 0.62, s, S(d, 9, 7, 5), S(d, 6, 4, 3), (cp) => mix(c, W, Math.max(0, cp) * 0.35));
    if (d === 0 && k % 4 === 1) m.color(MOSS).ball(px + 0.08, 0.07 + s * 0.5, pz, s * 0.62, s * 0.22, s * 0.55, 8, 5);
  }
}
function lilyPad(m, d, x, z, r, a, bloom) {
  const g = S(d, 13, 9, 0);
  if (!g) return;
  m.color(LEAF[1]).lathe(x, 0, z, [[0.12, r], [0.15, r * 0.6], [0.14, 0.05]], g, { wave: (_, th) => [Math.abs(Math.atan2(Math.sin(th - a), Math.cos(th - a))) < 0.35 ? 0.2 : 1, 0] });
  if (bloom === null) return;
  for (let k = 0; k < S(d, 6, 5); k++) { const q = (k / S(d, 6, 5)) * TAU, cx = Math.cos(q), cz = Math.sin(q); m.color(mix(bloom, W, 0.15), 0.15).loft([{ p: [x, 0.18, z], rx: 0.07 }, { p: [x + cx * r * 0.42, 0.36, z + cz * r * 0.42], rx: r * 0.2, rz: 0.04 }, { p: [x + cx * r * 0.56, 0.6, z + cz * r * 0.56], rx: 0.012 }], S(d, 5, 4)); }
  m.color(C.butter, 0.55).ball(x, 0.33, z, r * 0.17, r * 0.15, r * 0.17, S(d, 8, 6), 5);
}

PROPS.fernpool = {
  shadows: [], solids: [],
  build(m, d) {
    m.ao = null;
    const [fx, fz] = inPool(falls_front), [sx, sz] = STREAM_L[0];
    const openPool = (x, z) => Math.hypot(x - fx, z - fz) < 2.7 || Math.hypot(x - sx, z - sz) < 1.6;
    water(m, d, 0, 0, POOL.r, 0.09);
    rim(m, d, 0, 0, POOL.r, openPool, 0);
    water(m, d, POND_L[0], POND_L[1], POND.r, 0.085);
    const end = STREAM_L[STREAM_L.length - 1];
    rim(m, d, POND_L[0], POND_L[1], POND.r, (x, z) => Math.hypot(x - end[0], z - end[1]) < 1.8, 1);
    // the stream, winding from one to the other
    const L = smoothLine([[sx * 0.82, sz * 0.82], ...STREAM_L, [POND_L[0] * 0.98, POND_L[1] * 0.99]], S(d, 6, 4, 2));
    const P = L.map((p, i) => {
      const o = L[Math.min(L.length - 1, i + 1)], q = L[Math.max(0, i - 1)], dx = o[0] - q[0], dz = o[1] - q[1], l = Math.hypot(dx, dz) || 1, w = 1.0 + Math.sin(i * 0.45) * 0.14;
      return [-1, -0.5, 0, 0.5, 1].map((s) => [p[0] - (dz / l) * s * w, 0.07 + (1 - s * s) * 0.025, p[1] + (dx / l) * s * w]);
    });
    m.set({ gloss: 1, sparkle: 0.8 }).color(WATER, 0.3);
    surf(m, P, (r, s) => (s === 0 || s === 4 ? mix(WATER, FOAM, 0.65) : s === 2 && r % 5 < 2 ? mix(WATER, W, 0.35) : WATER), { two: false });
    m.set({ gloss: 0, sparkle: 0 });
    if (d < 2) for (let i = 2; i < L.length - 2; i += S(d, 3, 4)) for (const side of [-1, 1]) { // pebbles along the banks
      const o = L[i + 1], q = L[i - 1], dx = o[0] - q[0], dz = o[1] - q[1], l = Math.hypot(dx, dz) || 1, w = 1.18 + ((i * 3 + side) % 4) * 0.08, s = 0.16 + ((i * 5 + side * 2 + 8) % 5) * 0.035;
      const c = [ROCK[0], CREAM, ROCK[2], mix(C.blush, W, 0.3)][(i + (side > 0 ? 2 : 0)) % 4];
      m.color(c).ball(L[i][0] - (dz / l) * side * w, 0.05, L[i][1] + (dx / l) * side * w, s * 1.2, s * 0.68, s, S(d, 7, 5), S(d, 4, 3));
    }
    // stepping stones across the stream
    { const i = Math.floor(L.length * 0.5), o = L[i + 1], q = L[i - 1], dx = o[0] - q[0], dz = o[1] - q[1], l = Math.hypot(dx, dz) || 1;
      for (const s of [-0.85, 0, 0.85]) m.color(s ? CREAM : mix(C.blush, W, 0.3)).lathe(L[i][0] - (dz / l) * s, 0, L[i][1] + (dx / l) * s, [[0, 0.46], [0.19, 0.44], [0.24, 0.3], [0.25, 0.02]], S(d, 14, 9, 6)); }
    for (const [k, [x, z, r]] of [[-2.6, 1.9, 0.75], [-1.2, 3.4, 0.55], [-3.5, -1.1, 0.6], [2.7, -2.4, 0.7], [0.8, -3.7, 0.5], [3.4, 1.3, 0.5]].entries()) lilyPad(m, d, x, z, r, k * 1.9, k % 2 === 0 ? PETAL[k % 6] : null);
    lilyPad(m, d, POND_L[0] + 0.8, POND_L[1] - 0.7, 0.6, 2, PETAL[1]); lilyPad(m, d, POND_L[0] - 1.1, POND_L[1] + 0.8, 0.45, 4, null);
    if (d === 0) for (let k = 0; k < 16; k++) { // reeds with soft cattail tops
      const c = k % 3 === 0 ? [POND_L[0], POND_L[1], POND.r] : [0, 0, POOL.r], a = k * 2.4, px = c[0] + Math.cos(a) * (c[2] + 0.55 + (k % 3) * 0.12), pz = c[1] + Math.sin(a) * (c[2] + 0.55);
      if (openPool(px, pz)) continue;
      const h = 0.9 + (k % 4) * 0.22;
      m.set({ sway: 0.3 });
      blade(m, [px, 0, pz], [px + 0.1, h * 0.8, pz], [px + 0.42 * Math.cos(a), h * 0.85, pz + 0.42 * Math.sin(a)], 0.07, LEAF[1], LEAF[3], { n: 4 });
      if (k % 2) { m.color(LEAF[1]).tube([[px, 0, pz], [px - 0.05, h * 1.1, pz]], 0.022, 3); m.color(k % 4 === 1 ? C.peach : C.lilac).ball(px - 0.05, h * 1.12, pz, 0.075, 0.2, 0.075, S(d, 7, 5), 5); }
      m.set({ sway: 0 });
    }
  },
};

// ================================================================ the great nest
PROPS.fernnest = {
  shadows: [{ x: 0, z: 0, r: 3.9, h: 0.8, k: 0.3 }], solids: [],
  build(m, d) {
    m.ao = null;
    const R = 3.35, straw = [hex('#E9B976'), hex('#F4D08E'), hex('#D39A72'), hex('#FFE3A6')];
    m.color(straw[1]).lathe(0, 0, 0, [[0.03, R], [0.1, R * 0.7], [0.14, 0.05]], S(d, 30, 18, 10));
    m.color(straw[2]).torus(0, 0.2, 0, R, 0.36, S(d, 40, 24, 12), S(d, 8, 5, 4), 0, TAU, 'y');
    const n = S(d, 54, 26, 0);
    for (let k = 0; k < n; k++) { // twigs woven round and round
      const a = (k / n) * TAU + Math.sin(k) * 0.2, span = 0.55 + (k % 3) * 0.14, lift = 0.22 + ((k * 7) % 5) * 0.11, r = R + Math.sin(k * 2.7) * 0.34;
      const pts = [0, 0.5, 1].map((t) => { const q = a + (t - 0.5) * span, rr = r + Math.sin(t * Math.PI) * 0.16 + (t - 0.5) * ((k % 2) ? 0.4 : -0.4); return [Math.cos(q) * rr, lift + (t - 0.5) * ((k % 4) - 1.5) * 0.14 + Math.sin(t * Math.PI) * 0.12, Math.sin(q) * rr]; });
      m.color(straw[k % 4]).tube(pts, 0.085, S(d, 5, 4), 0.045);
    }
    if (d === 2) return;
    for (let k = 0; k < S(d, 12, 7); k++) { // soft feathers tucked in
      const a = k * 2.2, r = R + ((k % 3) - 1) * 0.5, x = Math.cos(a) * r, z = Math.sin(a) * r, c = [C.blush, C.sky, C.lilac, C.butter][k % 4];
      blade(m, [x, 0.4, z], [x + Math.cos(a) * 0.4, 1.0, z + Math.sin(a) * 0.4], [x + Math.cos(a + 0.8) * 0.9, 0.75, z + Math.sin(a + 0.8) * 0.9], 0.17, c, mix(c, W, 0.6), { n: S(d, 7, 4), jag: 0.14, fold: 0.15 });
    }
    for (let k = 0; k < S(d, 8, 5); k++) { // and leaves round the outside
      const a = (k / S(d, 8, 5)) * TAU + 0.2, cx = Math.cos(a), cz = Math.sin(a);
      blade(m, [cx * R, 0.15, cz * R], [cx * (R + 0.9), 0.8, cz * (R + 0.9)], [cx * (R + 1.55), 0.08, cz * (R + 1.55)], 0.5, k & 1 ? LEAF[1] : LEAF[2], LEAF[3], { n: S(d, 7, 4) });
    }
    if (d === 0) for (let k = 0; k < 14; k++) { const a = k * 1.7, r = 1.2 + (k % 4) * 0.45; m.color(PETAL[k % 6], 0.15).ball(Math.cos(a) * r, 0.14, Math.sin(a) * r, 0.11, 0.04, 0.11, 7, 4); }
  },
};

// ================================================================ a mushroom drum
export const DRUM_COLS = [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac];
PROPS.ferndrum = {
  shadows: [{ x: 0, z: 0, r: 1.0, h: 0.8, k: 0.4 }], solids: [{ x: 0, z: 0, r: 0.82, y0: -0.4, y1: DRUMS.top }],
  build(m, d, v) {
    const col = DRUM_COLS[Math.floor(v * 6) % 6], g = S(d, 18, 12, 9), top = DRUMS.top;
    m.color(CREAM).lathe(0, -0.3, 0, [[0, 0.72], [0.24, 0.52], [0.4, 0.6]], g, { capB: false });
    m.set({ gloss: 0.6 }).color(col, 0.08).lathe(0, 0, 0, [[0.06, 0.6], [0.1, 0.86], [0.3, 0.98], [top - 0.1, 0.9], [top - 0.03, 0.86]], g, { capB: false });
    m.set({ gloss: 0 }).color(mix(col, CREAM, 0.68), 0.12).lathe(0, 0, 0, [[top - 0.035, 0.87], [top, 0.78], [top + 0.012, 0.05]], g);
    if (d === 2) return;
    m.color(col, 0.35).torus(0, top + 0.012, 0, 0.45, 0.036, S(d, 16, 10), 3, 0, TAU, 'y');
    m.color(GOLD, 0.3).torus(0, top - 0.015, 0, 0.82, 0.04, S(d, 20, 12), 3, 0, TAU, 'y');
    m.color(col, 0.45).extrude(starOutline(0.2, 0.095).map(([a, b]) => [a, b]), 0.02, 0, top + 0.02, 0);
    for (let k = 0; k < S(d, 6, 0); k++) { // cords and pegs, like a proper drum
      const a = (k / 6) * TAU, cx = Math.cos(a), cz = Math.sin(a), b = a + 0.5;
      m.color(W).tube([[cx * 0.89, 0.45, cz * 0.89], [Math.cos(a + 0.52) * 1.0, 0.27, Math.sin(a + 0.52) * 1.0], [Math.cos(a + 1.047) * 0.89, 0.45, Math.sin(a + 1.047) * 0.89]], 0.035, 4);
      m.color(GOLD, 0.2).ball(cx * 0.92, 0.45, cz * 0.92, 0.085, 0.085, 0.085, 6, 4);
      m.color(W, 0.75).ball(cx * 0.62, top + 0.002, cz * 0.62, 0.07, 0.018, 0.07, 5, 3);
    }
  },
};

// ================================================================ the mud slide
export const SLIDE_PATH = (() => {
  const P = smoothLine(MUDWAY, 8), x0 = MUDWAY[0][0], z0 = MUDWAY[0][1], y0 = gridHeight(x0, z0);
  return { pts: P, x0, z0, y0 };
})();
PROPS.fernmud = {
  shadows: [], solids: [],
  build(m, d) {
    m.ao = null;
    const { pts, x0, z0, y0 } = SLIDE_PATH, step = S(d, 1, 3, 6), line = pts.filter((_, i) => i % step === 0 || i === pts.length - 1);
    const dirAt = (i) => { const o = line[Math.min(line.length - 1, i + 1)], q = line[Math.max(0, i - 1)], l = Math.hypot(o[0] - q[0], o[1] - q[1]) || 1; return [(o[0] - q[0]) / l, (o[1] - q[1]) / l]; };
    const cross1 = [-1.45, -1.2, -0.6, 0, 0.6, 1.2, 1.45];
    const P = line.map((p, i) => { const [dx, dz] = dirAt(i); return cross1.map((s) => { const x = p[0] - dz * s, z = p[1] + dx * s; return [x - x0, gridHeight(x, z) - y0 + 0.17 + (Math.abs(s) > 1.1 ? 0.2 : Math.abs(s) > 0.5 ? 0.02 : 0), z - z0]; }); });
    m.set({ gloss: 0.9, sparkle: d < 2 ? 0.2 : 0 }).color(MUD);
    surf(m, P, (r, s) => (s === 0 || s === 6 ? mix(MUD2, C.butter, 0.45) : s === 3 ? mix(MUD, MUD2, 0.25 + 0.35 * Math.max(0, Math.sin(r * 0.9))) : (r + s) % 4 === 0 ? MUD2 : MUD), { two: false });
    m.set({ gloss: 0, sparkle: 0 });
    for (const s of [-1.55, 1.55]) { // soft logs along both sides
      const rail = line.map((p, i) => { const [dx, dz] = dirAt(i), x = p[0] - dz * s, z = p[1] + dx * s; return [x - x0, gridHeight(x, z) - y0 + 0.34, z - z0]; });
      m.color(WOOD2).tube(rail, 0.21, S(d, 8, 5, 4));
      if (d < 2) for (let i = 2; i < rail.length - 1; i += S(d, 5, 3)) m.color(RAINBOW[(i + (s > 0 ? 2 : 0)) % 6], 0.15).torus(rail[i][0], rail[i][1], rail[i][2], 0.22, 0.05, 10, 4, 0, TAU, Math.abs(dirAt(i)[0]) > Math.abs(dirAt(i)[1]) ? 'x' : 'z');
    }
    // the start: a round leaf mat and an arch with flags
    { const [dx, dz] = dirAt(0), ry = Math.atan2(dx, dz);
      m.push(-dx * 0.55, 0.06, -dz * 0.55, ry);
      m.color(LEAF[2]).lathe(0, 0, 0, [[0.1, 1.5], [0.22, 1.2], [0.24, 0.05]], S(d, 20, 13, 8));
      if (d < 2) for (let k = 0; k < S(d, 10, 7); k++) { const a = (k / S(d, 10, 7)) * TAU; m.color(k & 1 ? C.butter : C.blush).ball(Math.cos(a) * 1.35, 0.2, Math.sin(a) * 1.35, 0.17, 0.09, 0.17, 7, 4); }
      for (const s of [-1.55, 1.55]) m.color(BARK).cyl(s, -0.6, 0.55, 0.13, 2.7, S(d, 8, 5, 4), 0.1);
      m.color(mix(LEAF[1], LIME, 0.3)).tube([[-1.55, 2.0, 0.55], [-0.8, 2.55, 0.55], [0, 2.72, 0.55], [0.8, 2.55, 0.55], [1.55, 2.0, 0.55]], 0.09, S(d, 6, 4, 3));
      for (let k = 0; k < S(d, 7, 5, 3); k++) { const t = (k + 0.5) / S(d, 7, 5, 3), x = -1.3 + t * 2.6, y = 2.1 + Math.sin(t * Math.PI) * 0.55; m.color(RAINBOW[k % 6], 0.2).tri3([x - 0.17, y, 0.55], [x, y - 0.42, 0.55], [x + 0.17, y, 0.55], true); }
      m.color(C.rose, 0.45).extrude(heartOutline(0.32, 14), 0.16, 0, 3.05, 0.55);
      m.pop(); }
    // the puddle at the bottom
    { const p = pts[pts.length - 1], x = p[0] - x0 + 0.6, z = p[1] - z0 + 0.3, y = gridHeight(p[0] + 0.6, p[1] + 0.3) - y0;
      m.set({ gloss: 1, sparkle: 0.3 }).color(MUD).lathe(x, y, z, [[0.1, 2.7], [0.19, 2.0], [0.21, 0.05]], S(d, 26, 16, 9));
      m.set({ gloss: 0, sparkle: 0 }).color(MUD2).torus(x, y + 0.16, z, 2.65, 0.19, S(d, 30, 18, 9), S(d, 7, 4, 3), 0, TAU, 'y');
      if (d < 2) { for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.5 + (k % 3) * 0.6; m.set({ gloss: 1 }).color(mix(MUD, MUD2, (k % 3) * 0.4)).ball(x + Math.cos(a) * r, y + 0.2, z + Math.sin(a) * r, 0.24, 0.13, 0.24, S(d, 9, 6), S(d, 6, 4)); } m.set({ gloss: 0 });
        for (let k = 0; k < S(d, 5, 3); k++) { const a = k * 1.5 + 0.6; m.color(PETAL[k % 6], 0.2).ball(x + Math.cos(a) * 2.75, y + 0.4, z + Math.sin(a) * 2.75, 0.22, 0.14, 0.22, 8, 5); } } }
  },
};

// ================================================================ the flyer's perch: a great old stump
PROPS.fernperch = {
  shadows: [{ x: 0, z: 0, r: 2.0, h: 1, k: 0.35 }], solids: [{ x: 0, z: 0, r: 1.6, y0: -0.5, y1: PERCH.top }],
  build(m, d) {
    const g = S(d, 24, 16, 9), top = PERCH.top;
    m.color(BARK).lathe(0, -0.4, 0, [[0, 2.05, BARK_DARK], [0.45, 1.75, BARK], [0.78, 1.68, BARK], [0.84, 1.6, mix(BARK, WOOD2, 0.5)]], g, { capB: false, wave: (r, th) => [1 + (r < 2 ? 0.14 * Math.max(0, Math.sin(th * 6)) : 0.02 * Math.sin(th * 9)), 0] });
    m.color(WOOD).lathe(0, 0, 0, [[top - 0.02, 1.62], [top, 1.45], [top + 0.012, 0.05]], g);
    for (let k = 1; k < 4; k++) m.color(mix(WOOD, BARK, 0.45)).torus(0, top + 0.012, 0, k * 0.36, 0.025, S(d, 26, 16, 10), 3, 0, TAU, 'y');
    if (d === 2) return;
    m.color(C.butter, 0.25).extrude(starOutline(0.34, 0.17), 0.02, 0, top + 0.022, 0);
    for (let k = 0; k < 7; k++) { const a = k * 0.9, cx = Math.cos(a), cz = Math.sin(a); blade(m, [cx * 1.6, 0.15, cz * 1.6], [cx * 2.4, 1.0, cz * 2.4], [cx * 3.1, 0.15, cz * 3.1], 0.42, k & 1 ? LEAF[1] : TEAL, LEAF[3], { n: S(d, 7, 4), jag: 0.2 }); }
    for (const [a, s] of [[0.4, 1], [2.3, 0.8], [3.9, 1.15], [5.2, 0.7]]) {
      const x = Math.cos(a) * 1.95, z = Math.sin(a) * 1.95;
      m.color(CREAM).cyl(x, -0.1, z, 0.09 * s, 0.55 * s, S(d, 6, 4), 0.07 * s);
      m.color(PETAL[Math.floor(a) % 6], 0.55).lathe(x, 0.38 * s, z, [[0, 0.34 * s], [0.13 * s, 0.31 * s], [0.28 * s, 0.17 * s], [0.31 * s, 0.02]], S(d, 11, 7), { capB: false });
    }
  },
};
