// The farm beside the barn in Pony Meadow: where everything stands, what is solid, what it looks like.
// The barn is walk-in (open front, a loft, stairs and a haystack to leap into). There is a duck pond, a mud
// puddle, a hen house with nests, a goat's climbing cake, a vegetable garden and a treat stall.
// What happens there is in src/game/farm.js. Same rules as props.js: local space, three levels of detail.
import { TAU } from '../core/math.js';
import { C, hex, mix, FARM } from '../brand.js';
import { heartOutline, starOutline } from '../gfx/meshbuilder.js';

const W = C.white, CREAM = C.cream, GOLD = C.gold;
const S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);
const PETALS = [C.rose, C.butter, C.lilac, C.peach, C.sky, C.blush];

// ---------------------------------------------------------------- where (world x, z)
export const FARM_MID = { x: 67, z: 145 };
export const BARN = { x: 52, z: 146 };
export const POND = { x: 68, z: 136, r: 4.2, deep: 0 };  // deep: filled in by layoutFarm (world height of water)
export const MUD = { x: 65, z: 149, r: 2.2 };
export const COOP = { x: 75, z: 149, ry: -Math.PI / 2 };  // door and nests face west
export const NESTS = [-1.15, 0, 1.15].map((a) => ({ x: a, z: 2.05 })); // coop local
export const TOWER = { x: 78, z: 138 };
export const TIERS = [2.6, 2.1, 1.6, 1.15, 0.72].map((r, k) => ({ r, y: 0.55 * (k + 1) })); // walk up like a cake
export const GARDEN = { x: 52, z: 161, r: 4, ground: () => 0 };
export const CAN = { x: 3.3, z: 2.2 };                     // the watering can, garden local
export const VEG = [{ x: -1.7, z: -1.4 }, { x: 1.6, z: -1.6 }, { x: -1.5, z: 1.5 }, { x: 1.4, z: 1.2 }];
export const STALL = { x: 63, z: 141 };                    // the treat basket
/** the way the cow takes her hay cart: a ring round the yard that misses everything solid */
export const LOOP = [[61, 153], [70, 156], [79, 153.5], [84.5, 144], [83.5, 132], [75, 127], [67, 129.5], [61.5, 134.5], [60, 144]];

// the barn, in its own space (+z is the open front)
export const FLOOR = 0.3, LOFT = 3.2, LOFT_EDGE = -0.5, STAIR_FOOT = 2.6;
export const HAY = { x: -0.5, z: 1.1, r: 1.5, y: 0.75 };

// ground this place keeps clear of the island's random trees
const CLEAR = [[70, 142, 20], [58, 155, 10], [52, 161, 8], [80, 132, 9]];
export const farmClear = (x, z) => CLEAR.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r);

// ---------------------------------------------------------------- little shapes
/** a face cut into a grid: the keyhole works per vertex, so a plain big quad would never open */
function sheet(m, d, o, u, v, nx, ny) {
  const a = S(d, nx, Math.ceil(nx / 3), 1), b = S(d, ny, Math.ceil(ny / 3), 1);
  const P = (i, j) => [0, 1, 2].map((k) => o[k] + (u[k] * i) / a + (v[k] * j) / b);
  for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) m.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1));
}
/** a soft-cornered block */
function soft(m, x, y, z, w, h, dd, seg = 12, bevel = 0.14) {
  const wave = (_, th) => [1 / (Math.abs(Math.cos(th)) ** 5 + Math.abs(Math.sin(th)) ** 5) ** 0.2];
  const b = Math.min(bevel, h * 0.45), rx = w / 2, rz = dd / 2;
  m.loft([
    { p: [x, y, z], rx, rz }, { p: [x, y + h - b, z], rx, rz }, { p: [x, y + h, z], rx: rx - b, rz: rz - b },
  ], seg, { flat: true, wave, capA: false });
}
/** a flat five-petal flower: sixteen vertices, so there can be lots */
function bloom(m, x, y, z, s, col) {
  for (const [r, up, tone] of [[s * 1.6, 0, col], [s * 0.55, 0.012, C.butter]]) {
    m.color(tone);
    const c = m.v(x, y + up + s * 0.2, z, 0, 1, 0), a = m.count, n = r > s ? 10 : 4;
    for (let k = 0; k < n; k++) {
      const t = -(k / n) * TAU, q = n > 4 && k & 1 ? r * 0.55 : r;
      m.v(x + Math.cos(t) * q, y + up, z + Math.sin(t) * q, 0, 1, 0);
    }
    for (let k = 0; k < n; k++) m.tri(c, a + k, a + ((k + 1) % n));
  }
}
/** loose straws standing about: the thing that says "hay" */
function straws(m, x, y, z, R, n, seed) {
  for (let k = 0; k < n; k++) {
    const a = k * 2.4 + seed, r = R * Math.sqrt((k + 0.5) / n), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    m.color(k & 1 ? FARM.straw : FARM.straw2);
    m.tube([[px, y, pz], [px + Math.cos(a * 3) * 0.28, y + 0.16 + (k % 3) * 0.07, pz + Math.sin(a * 3) * 0.28]], 0.035, 3, 0.012);
  }
}

// ---------------------------------------------------------------- the barn
const WALL_H = 4.4, DOORWAY = 5.6, PROF = [[5.6, 4.1], [4.4, 6.1], [2.3, 7.5], [0, 8]];
/** half the width of the gambrel roof at height y */
const halfAt = (y) => {
  for (let k = 0; k < 3; k++) {
    const [x0, y0] = PROF[k], [x1, y1] = PROF[k + 1];
    if (y <= y1) return x0 + (x1 - x0) * Math.max(0, y - y0) / (y1 - y0);
  }
  return 0;
};
const box = (x, z, hx, hz, y0, y1, o = {}) => ({ x, z, hx, hz, y0, y1, ry: 0, ...o });
const STEPS = Array.from({ length: 7 }, (_, k) => {
  const len = (STAIR_FOOT - LOFT_EDGE) / 7;
  return box(4.0, STAIR_FOOT - len * (k + 0.5), 0.7, len / 2 + 0.03, -1, FLOOR + ((LOFT - FLOOR) * (k + 1)) / 7);
});
const RAILS = [[-4.0, 0.7], [-2.6, 0.7], [1.45, 0.58], [2.6, 0.58]]; // [x, half length]; the gap is for leaping
const BARN_SOLIDS = [
  box(0, 0, 5, 4, -1, FLOOR),
  ...[-2.57, 0, 2.57].flatMap((z) => [-1, 1].map((s) => box(s * 4.85, z, 0.15, 1.29, -1, WALL_H))),
  ...[-3.6, -1.2, 1.2, 3.6].map((x) => box(x, -3.85, 1.21, 0.15, -1, WALL_H)),
  box(-4.15, 3.85, 0.85, 0.15, -1, WALL_H), box(4.15, 3.85, 0.85, 0.15, -1, WALL_H),
  box(0, (LOFT_EDGE - 3.7) / 2, 4.7, (LOFT_EDGE + 3.7) / 2, LOFT - 0.25, LOFT),
  ...STEPS,
  ...RAILS.map(([x, h]) => box(x, LOFT_EDGE - 0.02, h, 0.09, LOFT, LOFT + 0.85)),
  { x: HAY.x, z: HAY.z, r: HAY.r, y0: -1, y1: HAY.y },
  box(0, 0, 1.7, 4.2, 7.35, 7.7), box(-3.1, 0, 1.4, 4.2, 6.45, 6.8), box(3.1, 0, 1.4, 4.2, 6.45, 6.8),
];

/** a gable end, in strips, from y0 up to the ridge */
function gable(m, d, z, y0, col, facing) {
  m.color(col);
  const ys = [y0, 4.4, 5.3, 6.1, 6.8, 7.5, 8].filter((y, k) => !k || y > y0 + 0.1);
  const n = S(d, 6, 3, 1);
  for (let j = 0; j + 1 < ys.length; j++) {
    const a = ys[j], b = ys[j + 1], wa = Math.min(5, halfAt(a) * 0.95), wb = Math.min(5, halfAt(b) * 0.95);
    for (let i = 0; i < n; i++) {
      const p = i / n * 2 - 1, q = (i + 1) / n * 2 - 1;
      const v = [[wa * p, a, z], [wa * q, a, z], [wb * q, b, z], [wb * p, b, z]];
      if (facing < 0) v.reverse();
      m.quad(...v);
    }
  }
}
function buildBarn(m, d) {
  m.ao = null;
  const front = 3.85, back = -3.85;
  // floor
  m.color(FARM.wood); soft(m, 0, -0.9, 0, 10, 0.9 + FLOOR - 0.02, 8, S(d, 14, 10, 8), 0.05);
  const planks = S(d, 10, 4, 1);
  for (let k = 0; k < planks; k++) {
    const x = -4.85 + (9.7 / planks) * k;
    m.color(k & 1 ? FARM.plank : FARM.plank2, 0.08);
    m.quad([x, FLOOR, 3.9], [x + 9.7 / planks, FLOOR, 3.9], [x + 9.7 / planks, FLOOR, -3.9], [x, FLOOR, -3.9]);
  }
  // walls, outside pink and inside blush
  const h = WALL_H + 0.3;
  m.color(FARM.barn);
  sheet(m, d, [5, -0.3, -4], [-10, 0, 0], [0, h, 0], 12, 6);
  for (const s of [-1, 1]) {
    m.color(FARM.barn); sheet(m, d, [s * 5, -0.3, s * 4], [0, 0, -s * 8], [0, h, 0], 10, 6);
    m.color(FARM.barnIn, 0.12); sheet(m, d, [s * 4.7, 0.2, -s * 3.7], [0, 0, s * 7.4], [0, WALL_H - 0.2, 0], 10, 6);
    // the two halves of the front, like doors thrown wide open
    const x0 = s < 0 ? -5 : 3.3;
    m.color(FARM.barn); sheet(m, d, [x0, -0.3, 4], [1.7, 0, 0], [0, h, 0], 3, 6);
    m.color(FARM.barnIn, 0.12); sheet(m, d, [x0 + 1.7, 0.2, 3.7], [-1.7, 0, 0], [0, WALL_H - 0.2, 0], 3, 6);
    m.color(W).box(s * 3.3, -0.2, front, 0.26, DOORWAY, 0.42);
    // wall above each open door, up to the gable
    for (const [z, col, lit, way] of [[4, FARM.barn, 0, s], [3.7, FARM.barnIn, 0.12, -s]]) {
      const q = [[s * 3.3, WALL_H, z], [s * 5, WALL_H, z], [s * 4.7, DOORWAY, z], [s * 3.3, DOORWAY, z]];
      if (way < 0) q.reverse();
      m.color(col, lit).quad(...q);
    }
    if (d < 2) {
      for (const up of [0.25, 2.1, 3.95]) m.color(W).box(s * 4.15, up, 4.03, 1.6, 0.16, 0.06);
      m.color(W).tube([[s * 3.45, 0.4, 4.06], [s * 4.85, 2.1, 4.06]], 0.07, 4).tube([[s * 4.85, 2.3, 4.06], [s * 3.45, 3.95, 4.06]], 0.07, 4);
    }
    for (const z of [-4, 4]) m.color(W).cyl(s * 4.95, -0.4, z, 0.14, h + 0.1, S(d, 8, 5, 4));
  }
  m.color(FARM.barnIn, 0.12); sheet(m, d, [-4.7, 0.2, -3.7], [9.4, 0, 0], [0, WALL_H - 0.2, 0], 12, 6);
  // gables: the back one whole, the front one starting high, so a child in the loft can see out
  gable(m, d, back - 0.15, 4.4, FARM.barn, -1); gable(m, d, back + 0.1, 4.4, FARM.barnIn, 1);
  gable(m, d, front + 0.15, DOORWAY, FARM.barn, 1); gable(m, d, front - 0.1, DOORWAY, FARM.barnIn, -1);
  m.color(W); soft(m, 0, DOORWAY - 0.14, front + 0.02, 9.4, 0.26, 0.46, S(d, 10, 8, 6), 0.06);
  // the roof, lilac outside and cream within
  const nz = S(d, 6, 3, 1);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const [x0, y0] = PROF[k], [x1, y1] = PROF[k + 1];
    for (let j = 0; j < nz; j++) {
      const za = -4.6 + (9.2 / nz) * j, zb = za + 9.2 / nz;
      const out = [[s * x0, y0, zb], [s * x0, y0, za], [s * x1, y1, za], [s * x1, y1, zb]];
      const inn = out.map(([x, y, z]) => [x * 0.985, y - 0.09, z]).reverse();
      if (s < 0) out.reverse(), inn.reverse();
      m.color((k + j) & 1 ? FARM.roof : FARM.roof2).quad(...out);
      m.color(mix(CREAM, FARM.roof, 0.18), 0.1).quad(...inn);
    }
  }
  if (d < 2) for (const z of [4.6, -4.6]) for (const s of [-1, 1]) m.color(W).tube(PROF.map(([x, y]) => [x * s, y, z]), 0.17, 5);
  m.color(GOLD, 0.2).extrude(starOutline(0.75), 0.16, 0, 6.55, 4.08);

  // the loft
  const depth = LOFT_EDGE + 3.7, mid = (LOFT_EDGE - 3.7) / 2;
  m.color(FARM.wood); m.box(0, LOFT - 0.25, mid, 9.4, 0.22, depth);
  m.color(FARM.plank2, 0.1); sheet(m, d, [-4.7, LOFT - 0.26, -3.7], [9.4, 0, 0], [0, 0, depth], 10, 4);
  m.color(FARM.straw2, 0.08); sheet(m, d, [-4.7, LOFT, LOFT_EDGE], [9.4, 0, 0], [0, 0, -depth], 10, 4);
  for (const [x, half] of RAILS) {
    m.color(W).box(x, LOFT + 0.74, LOFT_EDGE, half * 2, 0.11, 0.12);
    if (d < 2) for (const o of [-half + 0.08, 0, half - 0.08]) m.color(C.blush).cyl(x + o, LOFT, LOFT_EDGE, 0.06, 0.76, 5);
  }
  // golden posts either side of the leaping place, and a heart to aim at
  for (const x of [-1.9, 0.85]) m.color(GOLD, 0.2).cyl(x, LOFT, LOFT_EDGE, 0.09, 1.15, S(d, 7, 5, 4));
  if (d < 2) for (const x of [-1.9, 0.85]) m.color(C.rose, 0.35).ball(x, LOFT + 1.25, LOFT_EDGE, 0.17, 0.17, 0.17, 7, 5);
  // stairs, striped like a layer cake
  STEPS.forEach((s, k) => {
    m.color(k & 1 ? FARM.plank : FARM.plank2);
    m.box(s.x, -0.1, s.z, s.hx * 2, s.y1 + 0.1, s.hz * 2);
  });
  // the haystack: a soft golden heap
  m.color(FARM.straw).lathe(HAY.x, 0.1, HAY.z, [[0, HAY.r + 0.15], [0.35, HAY.r], [HAY.y - 0.08, HAY.r * 0.72], [HAY.y, 0.05]], S(d, 16, 10, 7), { capB: false });
  if (d < 2) {
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4, r = k ? 0.95 : 0;
      m.color(k & 1 ? FARM.straw : FARM.straw2).ball(HAY.x + Math.cos(a) * r, HAY.y - 0.2 - (k ? 0.08 : 0), HAY.z + Math.sin(a) * r, 0.55, 0.26, 0.55, S(d, 8, 6), 5);
    }
    straws(m, HAY.x, HAY.y - 0.08, HAY.z, HAY.r * 1.05, S(d, 34, 12), 1);
  }
  // cosy things: bales in the loft, lanterns, a picture of a heart
  for (const [x, z, ry] of [[-3.8, -2.9, 0.2], [-2.6, -3.1, -0.3], [3.3, -3.0, 0.4]]) {
    m.push(x, LOFT, z, ry); m.color(FARM.straw); soft(m, 0, 0, 0, 1.1, 0.6, 0.75, S(d, 10, 8, 6), 0.16);
    if (d === 0) { m.color(C.rose); for (const o of [-0.25, 0.25]) m.box(o, 0.02, 0, 0.06, 0.6, 0.78); }
    m.pop();
  }
  if (d > 1) return;
  for (const x of [-2.6, 2.4]) {
    m.color(GOLD).cyl(x, LOFT - 0.75, 0.15, 0.025, 0.5, 4);
    m.color(hex('#FFE7A6'), 1).ball(x, LOFT - 0.8, 0.15, 0.2, 0.22, 0.2, 8, 6);
  }
  m.color(C.rose, 0.2).extrude(heartOutline(0.55, 14), 0.08, -1.6, 5.0, back + 0.2);
  m.color(C.sky, 0.2).extrude(starOutline(0.45), 0.08, 1.6, 4.9, back + 0.2);
  if (d === 0) straws(m, 1.6, FLOOR, -2.2, 1.6, 20, 4);
}

// ---------------------------------------------------------------- the duck pond (y = the water)
function buildPond(m, d) {
  m.ao = null;
  const R = POND.r, g = S(d, 28, 18, 10);
  m.color(FARM.stone).lathe(0, 0, 0, [[-0.7, R + 0.6], [-0.05, R + 0.35], [0.0, R]], g, { capB: false });
  m.set({ gloss: 1, sparkle: 0.8 }).color(FARM.water, 0.3).lathe(0, 0, 0, [[0.0, R + 0.02], [0.005, 0.02]], g);
  m.set({ gloss: 0, sparkle: 0 });
  const stones = S(d, 22, 12, 0);
  for (let k = 0; k < stones; k++) {
    const a = (k / stones) * TAU;
    m.color(k % 3 === 0 ? C.blush : k & 1 ? FARM.stone : FARM.stone2);
    m.ball(Math.sin(a) * (R + 0.15), -0.02, Math.cos(a) * (R + 0.15), 0.4, 0.2 + (k % 3) * 0.04, 0.4, S(d, 7, 5), 4);
  }
  if (d > 1) return;
  for (const [x, z, s] of [[-2.4, 1.6, 0.6], [1.9, 2.4, 0.45], [2.7, -1.1, 0.5]]) {
    m.color(FARM.leaf).ball(x, 0.015, z, s, 0.03, s, 10, 4);
    bloom(m, x + s * 0.2, 0.08, z, s * 0.22, C.blush);
  }
  for (let k = 0; k < 9; k++) { // cattails at the back
    const a = 1.9 + k * 0.13, r = R - 0.15 - (k % 3) * 0.18, x = Math.sin(a) * r, z = Math.cos(a) * r, h = 0.8 + (k % 4) * 0.2;
    m.set({ sway: 0.4 }).color(FARM.leaf).tube([[x, -0.1, z], [x + 0.05, h, z]], 0.035, 4, 0.02);
    m.color(FARM.wood).ball(x + 0.05, h, z, 0.07, 0.17, 0.07, 6, 5);
    m.set({ sway: 0 });
  }
}

// ---------------------------------------------------------------- the mud puddle (y = the ooze)
function buildMud(m, d) {
  m.ao = null;
  const R = MUD.r, g = S(d, 22, 14, 9), wob = (_, th) => [1 + 0.1 * Math.sin(th * 3) + 0.06 * Math.sin(th * 5 + 2)];
  m.color(FARM.mud2).lathe(0, 0, 0, [[-0.4, R + 0.35], [0.0, R + 0.12], [0.025, R - 0.15]], g, { wave: wob, capB: false });
  m.set({ gloss: 0.8 }).color(FARM.mud).lathe(0, 0, 0, [[0.025, R - 0.12], [0.05, 0.02]], g, { wave: wob });
  m.set({ gloss: 0 });
  if (d > 1) return;
  for (let k = 0; k < 9; k++) {
    const a = k * 2.4, r = R * 0.8 * Math.sqrt((k + 0.5) / 9);
    m.set({ gloss: 1 }).color(mix(FARM.mud, W, 0.18)).ball(Math.cos(a) * r, 0.04, Math.sin(a) * r, 0.1 + (k % 3) * 0.05, 0.05, 0.1 + (k % 3) * 0.05, 6, 4);
    m.set({ gloss: 0 });
  }
  for (let k = 0; k < 6; k++) { const a = k * 1.1 + 0.3; bloom(m, Math.cos(a) * (R + 0.5), 0.08, Math.sin(a) * (R + 0.5), 0.1, PETALS[k]); }
}

// ---------------------------------------------------------------- the hen house and its nests
function buildCoop(m, d) {
  m.ao = null;
  m.color(C.butter); soft(m, 0, -0.5, 0, 2.6, 2.2, 2.0, S(d, 14, 10, 6), 0.2);
  for (const s of [-1, 1]) {
    const q = [[0, 2.7, -1.25], [0, 2.7, 1.25], [s * 1.65, 1.55, 1.25], [s * 1.65, 1.55, -1.25]];
    if (s < 0) q.reverse();
    m.color(C.rose).quad(...q, true);
    if (d < 2) m.color(W).tube([[s * 1.65, 1.55, 1.27], [0, 2.7, 1.27]], 0.09, 5);
  }
  for (const s of [-1, 1]) {
    m.color(C.butter);
    const t = [[-1.28, 1.65, s * 1.0], [1.28, 1.65, s * 1.0], [0, 2.62, s * 1.0]];
    if (s < 0) t.reverse();
    m.tri3(...t);
  }
  m.color(CREAM).extrude([[-0.42, 0], [0.42, 0], [0.42, 0.55], [0.25, 0.85], [0, 0.95], [-0.25, 0.85], [-0.42, 0.55]], 0.08, 0, 0.3, 1.0);
  m.color(FARM.ink, 0).extrude([[-0.3, 0], [0.3, 0], [0.3, 0.52], [0.18, 0.72], [0, 0.8], [-0.18, 0.72], [-0.3, 0.52]], 0.08, 0, 0.34, 1.03);
  m.color(FARM.wood).tube([[0, 0.34, 1.05], [0, 0.02, 1.7]], 0.2, 4);
  m.color(C.rose, 0.3).extrude(heartOutline(0.24, 14), 0.08, 0, 1.85, 1.04);
  m.color(GOLD, 0.2).ball(0, 2.85, 0, 0.17, 0.17, 0.17, S(d, 8, 5, 4), 5);
  if (d > 1) return;
  for (const [k, n] of NESTS.entries()) {
    m.color(FARM.straw).torus(n.x, 0.1, n.z, 0.3, 0.13, S(d, 14, 8), S(d, 6, 4), 0, TAU, 'y');
    m.color(FARM.straw2).ball(n.x, 0.03, n.z, 0.3, 0.07, 0.3, 8, 4);
    if (d === 0) straws(m, n.x, 0.12, n.z, 0.45, 9, k);
  }
}

// ---------------------------------------------------------------- the goat's climbing cake
function buildTower(m, d) {
  m.ao = null;
  TIERS.forEach((t, k) => {
    const y0 = k ? TIERS[k - 1].y : -0.6, g = S(d, 18 - k * 2, 10 - k, 7);
    m.color(k & 1 ? FARM.stone2 : FARM.stone).lathe(0, 0, 0, [[y0, t.r * 0.94], [y0 + 0.2, t.r * 1.02], [t.y - 0.1, t.r], [t.y - 0.02, t.r * 0.94]], g, { capB: false });
    m.color(k & 1 ? mix(FARM.leaf, W, 0.3) : FARM.leaf).lathe(0, 0, 0, [[t.y - 0.08, t.r * 1.03], [t.y, t.r * 0.95], [t.y + 0.005, 0.02]], g);
    if (d > 1) return;
    for (let q = 0; q < 5 - (k >> 1); q++) {
      const a = k * 1.7 + q * 1.5;
      bloom(m, Math.sin(a) * (t.r - 0.22), t.y + 0.03, Math.cos(a) * (t.r - 0.22), 0.09, PETALS[(k + q) % 6]);
    }
  });
  const top = TIERS[TIERS.length - 1].y;
  m.color(W).cyl(0.42, top, -0.3, 0.05, 1.5, S(d, 6, 4, 3));
  m.color(C.rose, 0.3).tri3([0.42, top + 1.5, -0.3], [0.42, top + 0.95, -0.3], [1.3, top + 1.22, -0.3], true);
  if (d < 2) m.color(GOLD, 0.3).ball(0.42, top + 1.57, -0.3, 0.11, 0.11, 0.11, 7, 5);
}

// ---------------------------------------------------------------- the vegetable garden (follows the ground)
function buildGarden(m, d) {
  m.ao = null;
  const R = GARDEN.r, n = S(d, 24, 14, 8), rings = S(d, 4, 2, 1), at = (r, a, up) => {
    const x = Math.sin(a) * r, z = Math.cos(a) * r; return [x, GARDEN.ground(x, z) + up, z];
  };
  for (let j = 0; j < rings; j++) for (let i = 0; i < n; i++) {
    const r0 = (R * j) / rings, r1 = (R * (j + 1)) / rings, a = (i / n) * TAU, b = ((i + 1) / n) * TAU;
    m.color((j + (i >> 1)) & 1 ? FARM.soil : mix(FARM.soil, W, 0.12));
    if (j) m.quad(at(r0, a, 0.07), at(r1, a, 0.07), at(r1, b, 0.07), at(r0, b, 0.07));
    else m.tri3(at(0, 0, 0.07), at(r1, a, 0.07), at(r1, b, 0.07));
  }
  if (d > 1) return;
  for (let k = 0; k < S(d, 20, 12); k++) { // a low picket ring, open towards the barn
    const a = (k / S(d, 20, 12)) * TAU;
    if (Math.cos(a) < -0.82) continue;
    const p = at(R + 0.15, a, 0);
    m.color(W).cyl(p[0], p[1] - 0.2, p[2], 0.07, 0.62, 4);
    m.color(k & 1 ? C.blush : C.butter).ball(p[0], p[1] + 0.48, p[2], 0.1, 0.1, 0.1, 5, 4);
  }
  for (let row = -2; d === 0 && row <= 2; row++) for (let k = -3; k <= 3; k++) { // little sprouts waiting their turn
    const x = k * 0.85 + (row & 1) * 0.3, z = row * 1.25;
    if (Math.hypot(x, z) > R - 0.5 || VEG.some((v) => Math.hypot(v.x - x, v.z - z) < 0.7)) continue;
    const y = GARDEN.ground(x, z) + 0.12;
    m.color((row + k) & 1 ? FARM.leaf : hex('#A8E6A0'));
    for (const s of [-1, 1]) m.ball(x + s * 0.09, y, z, 0.11, 0.06, 0.06, 5, 4);
  }
  for (const v of VEG) { const y = GARDEN.ground(v.x, v.z) + 0.08; m.color(mix(FARM.soil, FARM.ink, 0.18)).ball(v.x, y, v.z, 0.5, 0.14, 0.5, S(d, 10, 7), 4); }
  // the watering can on its stump
  const y = GARDEN.ground(CAN.x, CAN.z);
  m.color(FARM.wood).cyl(CAN.x, y - 0.2, CAN.z, 0.42, 0.7, S(d, 10, 7));
  m.color(FARM.plank).ball(CAN.x, y + 0.5, CAN.z, 0.42, 0.04, 0.42, S(d, 10, 7), 4);
  m.set({ gloss: 1 }).color(C.sky).lathe(CAN.x, y + 0.52, CAN.z, [[0, 0.24], [0.42, 0.27], [0.46, 0.2]], S(d, 12, 8));
  m.tube([[CAN.x - 0.2, y + 0.65, CAN.z], [CAN.x - 0.55, y + 0.95, CAN.z]], 0.07, 5, 0.05);
  m.color(C.rose).torus(CAN.x + 0.1, y + 0.98, CAN.z, 0.2, 0.045, S(d, 10, 7), 4, 0, Math.PI, 'z');
  m.ball(CAN.x - 0.58, y + 0.97, CAN.z, 0.1, 0.1, 0.1, 6, 4); m.set({ gloss: 0 });
}

// ---------------------------------------------------------------- the treat basket
function buildStall(m, d) {
  m.color(FARM.wood); for (const s of [-1, 1]) m.cyl(s * 0.55, -0.3, 0, 0.09, 0.85, S(d, 6, 5, 4));
  m.color(FARM.plank2); soft(m, 0, 0.45, 0, 1.5, 0.35, 0.9, S(d, 12, 8, 6), 0.08);
  if (d > 1) return;
  for (let k = 0; k < 11; k++) {
    const x = -0.55 + (k % 6) * 0.22, z = -0.2 + (k / 6 | 0) * 0.34;
    if (k & 1) m.color(C.rose).ball(x, 0.88, z, 0.14, 0.13, 0.14, S(d, 8, 5), 5);
    else {
      m.color(FARM.orange).tube([[x, 0.82, z - 0.15], [x + 0.03, 0.92, z + 0.16]], 0.085, S(d, 6, 4), 0.02);
      m.color(FARM.leaf).ball(x, 0.86, z - 0.2, 0.07, 0.11, 0.07, 5, 4);
    }
  }
  m.color(W).cyl(0.85, -0.2, -0.35, 0.06, 1.9, 5);
  m.color(CREAM); soft(m, 0.85, 1.55, -0.35, 0.7, 0.6, 0.1, 8, 0.04);
  m.color(FARM.orange, 0.2).extrude([[-0.08, 0.16], [0.14, 0.1], [0.02, -0.2]], 0.06, 0.85, 1.85, -0.27);
  m.color(FARM.leaf, 0.2).extrude([[-0.12, 0.14], [0.02, 0.16], [-0.02, 0.27]], 0.06, 0.85, 1.85, -0.27);
}

// ---------------------------------------------------------------- the props
const flat = (r) => [{ x: 0, z: 0, r, h: 0.02, k: 0.001, solid: 1 }]; // no meadow flowers, no shadow
export const FARM_PROPS = {
  barn: {
    shadows: [{ x: 0, z: 0, r: 6.6, h: 6, k: 0.4, solid: 1 }],
    solids: BARN_SOLIDS,
    build: buildBarn,
  },
  duckpond: { shadows: flat(POND.r + 0.3), solids: [], build: buildPond },
  mudpuddle: { shadows: flat(MUD.r + 0.4), solids: [], build: buildMud },
  hencoop: {
    shadows: [{ x: 0, z: 0, r: 1.7, h: 2.4, k: 0.5, solid: 1 }, { x: 0, z: 2.05, r: 1.5, h: 0.02, k: 0.001, solid: 1 }],
    solids: [{ x: 0, z: 0, hx: 1.3, hz: 1.0, y0: -0.5, y1: 1.7 }, { x: 0, z: 0, hx: 0.55, hz: 1.0, y0: 1.7, y1: 2.35 }],
    build: buildCoop,
  },
  goattower: {
    shadows: [{ x: 0, z: 0, r: 2.8, h: 2.5, k: 0.45, solid: 1 }],
    solids: TIERS.map((t) => ({ x: 0, z: 0, r: t.r, y0: -0.6, y1: t.y })),
    build: buildTower,
  },
  veggarden: {
    shadows: flat(GARDEN.r + 0.2),
    solids: [{ x: CAN.x, z: CAN.z, r: 0.42, y0: -1, y1: 0.55 }],
    build: buildGarden,
  },
  treatstall: {
    shadows: [{ x: 0, z: 0, r: 0.9, h: 0.8, k: 0.4 }],
    solids: [{ x: 0, z: 0, hx: 0.75, hz: 0.45, y0: -0.3, y1: 0.8 }],
    build: buildStall,
  },
};

// ---------------------------------------------------------------- layout
/** a point in a prop's own space, on the island */
export const spotOf = (p, x, z) => {
  const c = Math.cos(p.ry || 0), s = Math.sin(p.ry || 0);
  return [p.x + x * c + z * s, p.z - x * s + z * c];
};
const highest = (world, x, z, r) => {
  let h = world.height(x, z);
  for (let k = 0; k < 16; k++) for (const q of [0.5, 1]) h = Math.max(h, world.height(x + Math.sin(k / 16 * TAU) * r * q, z + Math.cos(k / 16 * TAU) * r * q));
  return h;
};
/** called last, with no dice, so nothing already on the island moves. New stars go after the old ones */
export function layoutFarm(world, star) {
  POND.deep = highest(world, POND.x, POND.z, POND.r) + 0.02;
  world.put('duckpond', POND.x, POND.z, { y: POND.deep });
  world.put('mudpuddle', MUD.x, MUD.z, { y: highest(world, MUD.x, MUD.z, MUD.r) });
  world.put('hencoop', COOP.x, COOP.z, { ry: COOP.ry });
  world.put('goattower', TOWER.x, TOWER.z);
  const gy = world.height(GARDEN.x, GARDEN.z);
  GARDEN.ground = (x, z) => world.height(GARDEN.x + x, GARDEN.z + z) - gy;
  world.put('veggarden', GARDEN.x, GARDEN.z, { y: gy });
  world.put('treatstall', STALL.x, STALL.z, { ry: 1.9 });
  for (const [x, z] of [[56.5, 156.5], [72, 130.5]]) world.put('lamp', x, z);

  const barn = world.props.find((p) => p.type === 'barn');
  const inBarn = (x, z, y) => { const [a, b] = spotOf(barn, x, z); star(a, b, y - 1.3, barn.y + 1.3); };
  inBarn(-3.2, -2.0, LOFT + 1.3); inBarn(HAY.x, HAY.z + 0.2, 3.6);
  star(TOWER.x - 0.2, TOWER.z + 0.2, 1.3, world.height(TOWER.x, TOWER.z) + TIERS[4].y);
  star(POND.x, POND.z, 1.1, POND.deep);
  star(COOP.x, COOP.z, 1.3, world.height(COOP.x, COOP.z) + 2.35);
}
