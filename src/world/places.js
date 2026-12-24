// The places off the beaten path: two islets, the treehouses, the Cloud Garden and a few small
// discoveries. Same rules as props.js (build(m, d, v) in local space, three levels of detail).
// Nothing here has a lantern and nothing here draws from the island's dice, so the old layout
// stays where it was.
import { TAU, rng } from '../core/math.js';
import { hex, mix, C } from '../brand.js';
import { heartOutline, starOutline } from '../gfx/meshbuilder.js';
import { PROPS, rbox, puff, bowShape, scallops, windowPane } from './props.js';

const W = C.white, CREAM = C.cream, GOLD = C.gold;
const S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);
const RAINBOW = [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac];
const BARK = hex('#A9727E'), PLANK = hex('#FFD9C0'), PLANK2 = hex('#F6BFAE');
const STONE = [hex('#CDBBEA'), hex('#B9A0E0'), hex('#D9C8F2')];
const WATER = hex('#8FE0F5'), LEAF = hex('#7FDDB0');

// ---------------------------------------------------------------- where
export const SITES = {
  petalspire: { x: -48, z: -5 }, cloudgarden: { x: -74, z: 29, y: 44 },
  treehouses: { x: -46, z: 147, ry: Math.PI }, falls: { x: -207, z: 16 }, turtle: { x: 2, z: 212 },
  spireNE: { x: 58, z: -72 }, spireE: { x: 72, z: -4 }, spireSW: { x: -52, z: 82 },
  teaparty: { x: -44, z: -76 }, wishwell: { x: -31, z: 102 }, balloons: { x: 68, z: 81 },
};

// ---------------------------------------------------------------- ramps, stairs and rails
export const RISE = 0.28; // gentle enough to run up: no jumping needed anywhere on a ramp
const RAIL_H = 0.9;       // stops a walker, not a jumper
const under = (top) => (top < 2.2 ? -2 : top - 0.45); // low steps are filled in to the ground

/** a straight ramp from [x, z, height] to [x, z, height], as walkable slabs */
function ramp(a, b, w) {
  const [ax, az, ah] = a, [bx, bz, bh] = b, dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
  const n = Math.ceil((bh - ah) / RISE - 1e-6), ry = Math.atan2(dx, dz);
  return Array.from({ length: n }, (_, k) => {
    const q = (k + 0.5) / n;
    return { x: ax + dx * q, z: az + dz * q, ry, hx: w / 2, hz: L / n / 2 + 0.06, top: ah + ((bh - ah) * (k + 1)) / n };
  });
}
/** both handrails of a ramp: the same slabs, thin and standing up, at either edge */
const rails = (steps) => steps.flatMap((q) => [-1, 1].map((side) => {
  const off = side * (q.hx + 0.12);
  return { x: q.x + Math.cos(q.ry) * off, z: q.z - Math.sin(q.ry) * off, ry: q.ry, hx: 0.12, hz: q.hz, top: q.top };
}));
const stepSolid = (q) => ({ x: q.x, z: q.z, ry: q.ry, hx: q.hx, hz: q.hz, y0: under(q.top), y1: q.top, platform: 1 });
const railSolid = (q) => ({ x: q.x, z: q.z, ry: q.ry, hx: q.hx, hz: q.hz, y0: under(q.top), y1: q.top + RAIL_H });

/** a six-sided slab: MeshBuilder.box has no underside, and these are seen from below */
function slab(m, q, thick, x = 0) {
  const lo = q.top - thick;
  m.push(q.x, 0, q.z, q.ry);
  m.box(x, lo, 0, q.hx * 2, thick, q.hz * 2);
  m.quad([-q.hx, lo, -q.hz], [q.hx, lo, -q.hz], [q.hx, lo, q.hz], [-q.hx, lo, q.hz]);
  m.pop();
}
/** draw a ramp. Far away it is a few long slabs; near by, every step, posts and a ribbon rail */
function drawRamp(m, d, steps, { postEvery = 3, sides = [-1, 1] } = {}) {
  const stride = S(d, 1, 3, 6);
  for (let k = 0; k < steps.length; k += stride) {
    const group = steps.slice(k, k + stride), mid = group[group.length >> 1], top = group[group.length - 1].top;
    m.color((k / stride) & 1 ? PLANK : mix(C.blush, W, 0.45));
    const thick = top < 2.2 ? top + 0.6 : 0.3 + RISE * (group.length - 1);
    slab(m, { ...mid, hz: mid.hz * group.length, top: group.length > 1 ? mid.top : top }, thick);
  }
  if (d > 1) return;
  for (const side of sides) {
    const at = (q) => { const off = side * (q.hx + 0.05); return [q.x + Math.cos(q.ry) * off, q.top + RAIL_H, q.z - Math.sin(q.ry) * off]; };
    const line = steps.filter((_, k) => k % S(d, postEvery, postEvery * 2) === 0 || k === steps.length - 1);
    m.color(GOLD, 0.15).tube(line.map(at), 0.09, S(d, 5, 4));
    for (const [k, q] of line.entries()) {
      const [x, y, z] = at(q);
      m.color(W).cyl(x, q.top - 0.1, z, 0.08, RAIL_H + 0.1, 4);
      if (d === 0 && k % 2 === 0) m.color(RAINBOW[(k / 2) % 6]).ball(x, y + 0.1, z, 0.17, 0.17, 0.17, 6, 4);
    }
  }
}

// ---------------------------------------------------------------- Petal Spire
// A pearl tower with a wide ramp wound three times round it, up to a flower you can see over
// everything. No jumping needed; the rail keeps little walkers on until they choose to leap.
export const SPIRE_STEPS = 120, SPIRE_TOP = SPIRE_STEPS * RISE;
const TURN = TAU / 40, SPIRE_A0 = -0.2; // forty steps to a turn; the foot faces south, clear of the houses
export const spireAngle = (k) => SPIRE_A0 + (k + 0.5) * TURN;
const SPIRE_RAMP = Array.from({ length: SPIRE_STEPS }, (_, k) => {
  const a = spireAngle(k);
  return { x: Math.sin(a) * 7, z: Math.cos(a) * 7, ry: a + Math.PI / 2, hx: 2.2, hz: 0.78, top: (k + 1) * RISE };
});
const SPIRE_RAIL = SPIRE_RAMP.map((q, k) => {
  const a = spireAngle(k);
  return { x: Math.sin(a) * 9.35, z: Math.cos(a) * 9.35, ry: q.ry, hx: 0.12, hz: 0.82, top: q.top };
});

function petal(m, d, a, y, r0, r1, rise, w, col) {
  const s = Math.sin(a), c = Math.cos(a), r = (t) => r0 + (r1 - r0) * t;
  m.color(col, 0.15).loft([
    { p: [s * r(0), y, c * r(0)], rx: w * 0.6, rz: 0.22 },
    { p: [s * r(0.6), y + rise * 0.4, c * r(0.6)], rx: w, rz: 0.18 },
    { p: [s * r(1), y + rise, c * r(1)], rx: 0.05, rz: 0.05 },
  ], S(d, 8, 6, 4));
}

// a candy post in the middle of the foot: dolls and ponies pass either side, a car cannot, so none
// ever gets wedged up there
export const SPIRE_POST = { x: Math.sin(SPIRE_A0) * 7, z: Math.cos(SPIRE_A0) * 7, r: 0.3 };
PROPS.petalspire = {
  shadows: [{ x: 0, z: 0, r: 9, h: 16 }],
  solids: [
    { x: 0, z: 0, r: 4.6, y0: -2, y1: SPIRE_TOP - 0.5 },
    { x: 0, z: 0, r: 4.85, y0: SPIRE_TOP - 0.5, y1: SPIRE_TOP, platform: 1 },
    { x: -2.6, z: 0, r: 0.4, y0: SPIRE_TOP, y1: SPIRE_TOP + 8 },
    ...SPIRE_RAMP.map(stepSolid), ...SPIRE_RAIL.map(railSolid),
    { ...SPIRE_POST, y0: -2, y1: 2.2 },
  ],
  build(m, d) {
    const H = SPIRE_TOP, g = S(d, 20, 12, 7), pearl = hex('#FFF1FA');
    m.ao = null;
    m.set({ gloss: 0.6, sparkle: d < 2 ? 0.25 : 0 });
    m.color(pearl).lathe(0, -2, 0, [[0, 4.9], [2.6, 4.45], [H * 0.55, 3.7], [H + 1.75, 4.5]], g, { capB: false });
    m.set({ gloss: 0, sparkle: 0 });
    m.color(C.butter).lathe(0, H - 0.3, 0, [[0, 4.85], [0.3, 4.8], [0.31, 0.05]], g);
    if (d < 2) for (const [y, r] of [[5, 4.3], [H * 0.55, 3.75], [H - 1.6, 4.3]]) m.color(GOLD, 0.2).torus(0, y, 0, r, 0.18, S(d, 30, 16), S(d, 5, 4), 0, TAU, 'y');
    if (d === 0) for (let k = 0; k < 18; k++) { m.push(0, 0, 0, k * 2.3); windowPane(m, 0, 3 + k * 1.7, 4.45 - k * 0.05, 0.8, 1.2, d); m.pop(); }
    drawRamp(m, d, SPIRE_RAMP, { sides: [1] });
    m.color(W).cyl(SPIRE_POST.x, -1, SPIRE_POST.z, SPIRE_POST.r, 3.1, S(d, 8, 6, 4));
    m.color(C.rose, 0.3).ball(SPIRE_POST.x, 2.4, SPIRE_POST.z, 0.42, 0.42, 0.42, S(d, 9, 6, 4), S(d, 7, 5, 4));
    if (d === 0) bowShape(m, SPIRE_POST.x, 1.6, SPIRE_POST.z + 0.35, 0.55, C.sky, d);
    // the flower at the top, open on the side where the ramp comes in
    const arrive = spireAngle(SPIRE_STEPS - 1), n = S(d, 16, 12, 8);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU, back = (arrive - a + TAU * 2) % TAU;
      if (back < 1.7 || back > TAU - 0.35) continue;
      petal(m, d, a, H - 0.4, 4.7, 9.4, 3.6, 1.7, k & 1 ? C.rose : C.blush);
      if (d < 2) petal(m, d, a + 0.2, H - 1.4, 4.4, 7.6, 1.2, 1.3, C.lilac);
    }
    m.color(W).cyl(-2.6, H, 0, 0.3, 8, S(d, 8, 6, 4), 0.16);
    m.set({ gloss: 1 }).color(GOLD, 0.7).extrude(starOutline(1.7, 0.8), 0.45, -2.6, H + 9, 0).set({ gloss: 0 });
  },
};

// ---------------------------------------------------------------- Nestling Treehouses
// Three balconies at 5, 10 and 15 metres, a ramp up from the ground and ribbon bridges between.
export const DECKS = [[0, 0, 5], [14, -4, 10], [6, -18, 15]];
const DECK_R = 3.6;
const towards = (a, b) => Math.atan2(DECKS[b][0] - DECKS[a][0], DECKS[b][1] - DECKS[a][1]);
/** from the rim of one deck to the rim of the next */
const span = (i, j) => {
  const a = towards(i, j), b = towards(j, i), end = (k, t) => [DECKS[k][0] + Math.sin(t) * DECK_R, DECKS[k][1] + Math.cos(t) * DECK_R, DECKS[k][2]];
  return ramp(end(i, a), end(j, b), 2.6);
};
const TREE_RAMPS = [ramp([0, DECK_R + 11, 0], [0, DECK_R - 0.1, 5], 2.6), span(0, 1), span(1, 2)];
const DOORS = [[0, towards(0, 1)], [towards(1, 0), towards(1, 2)], [towards(2, 1)]];
const ROOF = [C.rose, C.sky, C.butter], CROWN = [hex('#FFA2C8'), hex('#8FE3A8'), hex('#C9A8FF')];

function treehouse(m, d, k) {
  const [x, z, h] = DECKS[k], g = S(d, 16, 10, 6);
  m.color(BARK).lathe(x, -2, z, [[0, 2], [2.4, 1.15], [h + 3, 0.9], [h + 6.6, 0.6]], S(d, 10, 7, 5));
  m.color(PLANK2).lathe(x, h - 0.6, z, [[0, 1.2], [0.37, DECK_R]], g, { capB: false });
  m.color(PLANK).lathe(x, h - 0.23, z, [[0, DECK_R], [0.23, DECK_R - 0.08], [0.231, 0.05]], g);
  // a round little house wrapped round the trunk, with a pointed hat of a roof
  m.color(CREAM).lathe(x, h, z, [[0, 1.2], [2.3, 1.05]], S(d, 12, 8, 6), { capB: false });
  m.color(ROOF[k]).lathe(x, h + 2.25, z, [[0, 2], [0.25, 1.8], [1, 1], [1.9, 0.05]], S(d, 14, 9, 6), { capB: false });
  if (d < 2) {
    m.push(x, h, z, k * 2.1);
    m.color(C.lilac); rbox(m, 0, 0, 1.08, 0.85, 1.5, 0.28, { seg: S(d, 12, 8, 6), bevel: 0.3 });
    m.color(hex('#FFE7A6'), 0.95);
    for (const a of [1.7, -1.7]) { m.push(0, 0, 0, a); m.ball(0, 1.3, 1.07, 0.33, 0.33, 0.1, S(d, 9, 6), S(d, 6, 4)); m.pop(); }
    m.pop();
    for (let n = 0; n < 14; n++) { // railing posts, leaving the ways on and off open
      const a = (n / 14) * TAU;
      if (DOORS[k].some((o) => Math.cos(a - o) > 0.78)) continue;
      const px = x + Math.sin(a) * (DECK_R - 0.18), pz = z + Math.cos(a) * (DECK_R - 0.18);
      m.color(W).cyl(px, h - 0.1, pz, 0.07, 0.85, 4);
      m.color(RAINBOW[n % 6]).ball(px, h + 0.82, pz, 0.14, 0.14, 0.14, S(d, 7, 5), 4);
    }
  }
  m.set({ sway: 0.25 });
  const top = h + 6.2, c = CROWN[k];
  puff(m, x, top, z, 3, c, d, 0.75);
  if (d < 2) for (let n = 0; n < 3; n++) { const a = n * 2.1 + k; puff(m, x + Math.cos(a) * 2.4, top - 0.8, z + Math.sin(a) * 2.4, 1.7, c, d, 0.8); }
  m.set({ sway: 0 });
}

PROPS.treehouses = {
  shadows: DECKS.map(([x, z]) => ({ x, z, r: 4.5, h: 12 })),
  solids: [
    ...DECKS.flatMap(([x, z, h]) => [
      { x, z, r: DECK_R, y0: h - 0.45, y1: h, platform: 1 },
      { x, z, r: 1.2, y0: -2, y1: h + 2.3 },
    ]),
    ...TREE_RAMPS.flatMap((steps) => [...steps.map(stepSolid), ...rails(steps).map(railSolid)]),
  ],
  build(m, d) {
    m.ao = null;
    for (let k = 0; k < DECKS.length; k++) treehouse(m, d, k);
    for (const steps of TREE_RAMPS) drawRamp(m, d, steps);
  },
};

// ---------------------------------------------------------------- Dozy Turtle
PROPS.turtle = { // a sleepy turtle whose shell is a trampoline. She faces the mainland.
  shadows: [{ x: 0, z: 0, r: 5.4, h: 3, k: 0.4 }, { x: 0, z: 5.8, r: 1.6, h: 3.5 }],
  solids: [{ x: 0, z: 0, r: 4.2, y0: 0, y1: 2.1, bounce: 1 }, { x: 0, z: 5.9, r: 1.25, y0: 0, y1: 3.8 }],
  build(m, d) {
    const skin = hex('#9FE3B4'), shell = hex('#FF9CC6'), g = S(d, 24, 15, 9);
    m.ao = null;
    m.color(CREAM).lathe(0, -0.2, 0, [[0, 3.9], [0.55, 4.6], [0.95, 4.35]], g, { capB: false });
    m.set({ gloss: 0.6 }).color(shell).lathe(0, 0, 0, [[0.9, 4.4], [1.45, 3.7], [1.9, 2.4], [2.1, 1.1], [2.15, 0.05]], g);
    if (d < 2) {
      m.color(C.lilac).ball(0, 2.08, 0, 1.1, 0.2, 1.1, S(d, 12, 8, 5), 4);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU;
        m.color(k & 1 ? C.butter : C.mint).ball(Math.sin(a) * 2.55, 1.76, Math.cos(a) * 2.55, 0.8, 0.22, 0.8, S(d, 10, 7, 5), 4);
      }
    }
    m.set({ gloss: 0 });
    m.color(skin);
    for (const [x, z, a] of [[-4, 3, -0.8], [4, 3, 0.8], [-3.8, -3, -2.3], [3.8, -3, 2.3]]) { m.push(x, 0, z, a); m.ball(0, 0.25, 0.4, 0.95, 0.45, 1.7, S(d, 12, 8, 6), S(d, 7, 5, 4)); m.pop(); }
    m.ball(0, 0.5, -4.7, 0.45, 0.35, 0.9, 6, 4);
    m.tube([[0, 0.7, 3.8], [0, 1.6, 5], [0, 2.5, 5.7]], 0.85, S(d, 9, 7, 5), 0.75);
    m.ball(0, 2.75, 5.95, 1.35, 1.2, 1.3, S(d, 16, 10, 7), S(d, 11, 7, 5));
    if (d < 2) {
      for (const s of [-1, 1]) { // closed, happy eyes and rosy cheeks
        m.color(C.plum).torus(s * 0.55, 2.85, 7.2, 0.26, 0.07, 8, 4, Math.PI, TAU);
        m.color(C.blush).ball(s * 0.82, 2.45, 6.95, 0.24, 0.16, 0.12, 6, 4);
      }
      m.color(C.plum).torus(0, 2.45, 7.24, 0.24, 0.05, 8, 4, Math.PI * 1.15, Math.PI * 1.85);
      bowShape(m, 0, 4, 6, 0.9, C.sky, d);
    }
  },
};

// ---------------------------------------------------------------- Rainbow Falls
// A horseshoe of tall rocks round a grotto, open to the sky. Walk in through the water.
export const GROTTO_R = 5.3;
const RING = Array.from({ length: 10 }, (_, k) => {
  const a = ((50 + k * (260 / 9)) * Math.PI) / 180, back = Math.max(0, -Math.cos(a));
  return { x: Math.sin(a) * GROTTO_R, z: Math.cos(a) * GROTTO_R, r: 1.55, h: 6 + back * 5 + (k % 3) * 0.9 };
});
const ROCKS = [...RING, { x: -2.65, z: 4.5, r: 1.2, h: 7 }, { x: 2.65, z: 4.5, r: 1.2, h: 7 }, { x: 0, z: -7.2, r: 2, h: 15 }];
export const LIP = 7.1; // top of the slab the lower water pours from
export const SKY = { x: 0, z: -4, r: 4.6, y: 14 }; // the islet floating over the grotto

function rock(m, d, q, k) {
  const c = STONE[k % 3], g = S(d, 10, 7, 5);
  m.color(c).lathe(q.x, -0.8, q.z, [[0, q.r * 1.12, mix(c, C.plum, 0.15)], [q.h * 0.45, q.r * 1.02], [q.h * 0.86, q.r * 0.96, mix(c, W, 0.25)], [q.h + 0.8, q.r * 0.7]], g);
  if (d < 2) m.color(k & 1 ? LEAF : C.blush).ball(q.x, q.h - 0.05, q.z, q.r * 0.82, 0.32, q.r * 0.82, g, 4);
}
/** ribbons of water facing +z, from (z1, top) down to (z0, bottom) */
function fall(m, d, top, bottom, z0, z1, width) {
  const n = S(d, 7, 4, 2), w = width / n;
  m.set({ gloss: 1, sparkle: 1 });
  for (let k = 0; k < n; k++) {
    const x = -width / 2 + k * w, off = (k & 1) * 0.07;
    m.color(k & 1 ? mix(WATER, W, 0.55) : WATER, 0.45);
    m.quad([x, bottom, z0 + off], [x + w, bottom, z0 + off], [x + w, top, z1 + off], [x, top, z1 + off], true);
  }
  m.set({ gloss: 0, sparkle: 0 });
}

PROPS.falls = {
  shadows: [{ x: 0, z: -4, r: 7, h: 9 }],
  solids: [
    ...ROCKS.map((q) => ({ x: q.x, z: q.z, r: q.r, y0: -1, y1: q.h })),
    { x: 0, z: 4.6, hx: 2.6, hz: 1.5, y0: LIP - 0.8, y1: LIP, platform: 1 },
    { x: SKY.x, z: SKY.z, r: SKY.r, y0: SKY.y - 0.8, y1: SKY.y, platform: 1 },
  ],
  build(m, d) {
    m.ao = null;
    ROCKS.forEach((q, k) => rock(m, d, q, k));
    m.color(STONE[1]); rbox(m, 0, LIP - 0.8, 4.6, 5.2, 0.8, 3, { seg: S(d, 14, 10, 8), bevel: 0.25 });
    fall(m, d, LIP - 0.1, 0, 6.4, 6.12, 2.9);
    fall(m, d, SKY.y - 0.2, 0, -1.2, SKY.z + SKY.r, 1.8); // the high one drops into the grotto
    m.color(WATER, 0.3).lathe(0, 0, 6.8, [[0.04, 2.3], [0.09, 0.05]], S(d, 18, 11, 7));
    m.color(WATER, 0.3).lathe(0, 0, -1.2, [[0.04, 1.7], [0.09, 0.05]], S(d, 16, 10, 7));
    if (d < 2) for (let k = 0; k < 7; k++) puff(m, -1.6 + k * 0.53, 0.15, 6.5 + (k % 2) * 0.3, 0.36, W, 2, 0.7);
    // the floating islet: a green cap on a pointed, crystal-tipped rock
    const g = S(d, 20, 12, 8);
    m.color(STONE[0]).lathe(SKY.x, SKY.y - 4.2, SKY.z, [[0, 0.1], [1.4, 1.9], [2.8, 3.6], [3.8, SKY.r]], g, { capB: false });
    m.color(LEAF).lathe(SKY.x, SKY.y - 0.4, SKY.z, [[0, SKY.r], [0.2, SKY.r + 0.15], [0.4, SKY.r - 0.2], [0.41, 0.05]], g);
    m.push(SKY.x - 2.4, SKY.y, SKY.z - 1.2, 0, 0.8); PROPS.blossom.build(m, d, 0.2); m.pop();
    m.set({ gloss: 1, sparkle: 1 }).color(C.lilac, 0.6).loft([{ p: [0, SKY.y - 6.2, SKY.z], rx: 0.03 }, { p: [0, SKY.y - 4.6, SKY.z], rx: 0.6 }, { p: [0, SKY.y - 3.8, SKY.z], rx: 0.25 }], 6);
    m.set({ gloss: 0, sparkle: 0 });
    // a rainbow you can spot from across the sea
    for (const [k, c] of RAINBOW.entries()) m.color(c, 0.5).torus(0, 7, -2, 14 - k * 0.6, 0.32, S(d, 30, 18, 9), S(d, 5, 4, 3), 0, Math.PI, 'z');
    m.set({ gloss: 1, sparkle: 0.8 }).color(C.blush, 0.5).loft([{ p: [0, 14.6, -7.2], rx: 0.9 }, { p: [0, 17.5, -7.2], rx: 1.1 }, { p: [0, 23, -7.2], rx: 0.03 }], 6);
    m.set({ gloss: 0, sparkle: 0 });
    if (d < 2) { m.color(C.rose, 0.7).extrude(heartOutline(0.9, 14), 0.3, 0, 3.2, -4.1); }
  },
};

// ---------------------------------------------------------------- Fairy Spires
// Slender pearl needles with two landing rings. Mushroom, ring, mushroom, ring, then leap.
export const RINGS = [{ y: 12, r: 5.2 }, { y: 23, r: 2.8 }];
PROPS.fairyspire = {
  shadows: [{ x: 0, z: 0, r: 3, h: 16 }],
  solids: [
    { x: 0, z: 0, r: 1.1, y0: -2, y1: 33 },
    ...RINGS.map((q) => ({ x: 0, z: 0, r: q.r, y0: q.y - 0.45, y1: q.y, platform: 1 })),
  ],
  build(m, d, v) {
    const g = S(d, 18, 11, 7), accent = [C.rose, C.lilac, C.sky][Math.floor(v * 3) % 3], pearl = hex('#FFF1FA');
    m.ao = null;
    m.set({ gloss: 0.6 }).color(pearl).lathe(0, -2, 0, [[0, 2.4], [2.6, 1.3], [14, 1], [31, 0.8]], S(d, 12, 8, 5), { capB: false });
    m.set({ gloss: 0 });
    m.color(accent).lathe(0, 28.5, 0, [[0, 2.1], [0.6, 1.8], [2.6, 0.9], [7.5, 0.04]], g, { capB: false });
    m.set({ gloss: 1 }).color(GOLD, 0.8).extrude(starOutline(1.1, 0.52), 0.3, 0, 37, 0).set({ gloss: 0 });
    for (const q of RINGS) {
      m.color(mix(accent, W, 0.4)).lathe(0, q.y - 1.6, 0, [[0, 0.9], [1.35, q.r]], g, { capB: false });
      m.color(PLANK).lathe(0, q.y - 0.25, 0, [[0, q.r], [0.25, q.r - 0.08], [0.251, 0.05]], g);
      m.color(GOLD, 0.25).torus(0, q.y - 0.18, 0, q.r + 0.05, 0.16, S(d, 30, 18, 9), S(d, 6, 4, 3), 0, TAU, 'y');
      if (d < 2) scallops(m, q.r - 0.1, q.y - 0.55, Math.round(q.r * 4), 0.36, W, C.blush, d);
    }
    if (d < 2) for (let k = 0; k < 30; k++) { // a ribbon of blossom winding up the needle
      const y = 2 + k * 0.9, a = k * 0.75;
      if (RINGS.some((q) => Math.abs(y - q.y + 0.6) < 1.4)) continue;
      m.color(RAINBOW[k % 6], 0.2).ball(Math.sin(a) * (1.3 - k * 0.015), y, Math.cos(a) * (1.3 - k * 0.015), 0.28, 0.24, 0.28, S(d, 7, 5), 4);
    }
  },
};

// ---------------------------------------------------------------- Cloud Garden
PROPS.cloudgarden = {
  shadows: [{ x: 0, z: 0, r: 10, h: 3, k: 0.25 }],
  solids: [
    { x: 0, z: 0, r: 11, y0: -1.8, y1: 0.02, platform: 1 },
    { x: -3, z: -9.6, r: 0.3, y0: 0, y1: 3 }, { x: 3, z: -9.6, r: 0.3, y0: 0, y1: 3 },
    { x: -6.5, z: 3, r: 0.4, y0: 0, y1: 3.5 }, { x: 6.5, z: 3, r: 0.4, y0: 0, y1: 3.5 },
  ],
  build(m, d, v) {
    const cw = hex('#FFF8FF'), g = S(d, 30, 18, 10);
    m.ao = null;
    m.color(hex('#A6EBC0')).lathe(0, 0, 0, [[-0.8, 11.2], [-0.25, 11.4], [0, 10.9], [0.05, 0.05]], g);
    const n = S(d, 14, 10, 7);
    for (let k = 0; k < n; k++) { const a = (k / n) * TAU; m.color(cw, 0.12); puff(m, Math.cos(a) * 9.6, -1.4, Math.sin(a) * 9.6, 2.9 + (k % 3) * 0.4, cw, d < 2 ? d + 1 : 2, 0.7); }
    puff(m, 0, -2.6, 0, 7, cw, d, 0.45); m.color(cw, 0);
    // gate, facing the way you fly in
    for (const s of [-1, 1]) m.color(W).cyl(s * 3, -0.1, -9.6, 0.22, 1.6, 6);
    m.torus(0, 1.5, -9.6, 3, 0.2, S(d, 18, 12, 8), S(d, 6, 4, 3), 0, Math.PI, 'z');
    if (d < 2) { bowShape(m, 0, 4.7, -9.6, 1.1, C.rose, d); }
    for (const [k, c] of RAINBOW.entries()) m.color(c, 0.45).torus(0, 0, 8.2, 8.4 - k * 0.45, 0.25, S(d, 26, 16, 8), S(d, 5, 4, 3), 0, Math.PI, 'z');
    for (const s of [-1, 1]) { m.push(s * 6.5, 0, 3, s * 1.3, 0.85); PROPS.blossom.build(m, d, s < 0 ? 0.05 : 0.6); m.pop(); }
    if (d < 2) for (let k = 0; k < 18; k++) { // flower beds round the edge, open at the gate
      const a = (k / 18) * TAU + 0.17, x = Math.sin(a) * 9.4, z = Math.cos(a) * 9.4;
      if (z < -8) continue;
      puff(m, x, 0.3, z, 0.6, k & 1 ? LEAF : hex('#69CDB9'), d, 0.7);
      m.color(RAINBOW[k % 6], 0.2).ball(x, 0.85, z, 0.3, 0.2, 0.3, S(d, 7, 5, 4), 4);
    }
    m.set({ gloss: 1 }).color(GOLD, 0.6).extrude(starOutline(1.4, 0.68), 0.4, 0, 10, 8.2).set({ gloss: 0 });
  },
};

// ---------------------------------------------------------------- small discoveries
PROPS.teaparty = {
  shadows: [{ x: 0, z: 0, r: 1.3, h: 1 }], solids: [{ x: 0, z: 0, r: 1, y0: 0, y1: 0.62 }],
  build(m, d) {
    const g = S(d, 18, 11, 7);
    m.color(C.blush).lathe(0, -0.05, 0, [[0.06, 3.1], [0.09, 0.05]], g);
    m.color(W).lathe(0, 0, 0, [[0.05, 0.3], [0.5, 0.18], [0.52, 1.1], [0.62, 1.05], [0.63, 0.05]], g);
    if (d === 2) return;
    for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.4; m.color(RAINBOW[(k * 2) % 6]); puff(m, Math.sin(a) * 2, 0.16, Math.cos(a) * 2, 0.55, RAINBOW[(k * 2) % 6], 1, 0.36); }
    m.set({ gloss: 1 }).color(C.sky).ball(0, 0.95, 0, 0.34, 0.3, 0.34, S(d, 10, 7, 5), S(d, 7, 5, 4));
    m.tube([[0.28, 0.9, 0], [0.55, 1.05, 0], [0.64, 1.25, 0]], 0.07, 5);
    m.torus(-0.34, 0.97, 0, 0.18, 0.05, 8, 4);
    m.color(C.rose).ball(0, 1.29, 0, 0.1, 0.1, 0.1, 6, 4).set({ gloss: 0 });
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU + 1.2, x = Math.sin(a) * 0.72, z = Math.cos(a) * 0.72;
      m.color(k & 1 ? C.butter : CREAM).cyl(x, 0.62, z, 0.11, 0.2, S(d, 7, 5, 4), 0.15);
      if (d === 0 && k & 1) { m.color(C.blush).ball(x * 0.45, 0.76, z * 0.45, 0.16, 0.14, 0.16, 7, 5); m.color(C.rose).ball(x * 0.45, 0.9, z * 0.45, 0.06, 0.06, 0.06, 5, 4); }
    }
  },
};
PROPS.wishwell = {
  shadows: [{ x: 0, z: 0, r: 1.8, h: 3 }], solids: [{ x: 0, z: 0, r: 1.35, y0: 0, y1: 0.9 }],
  build(m, d) {
    const g = S(d, 18, 11, 7);
    m.color(STONE[2]).lathe(0, -0.2, 0, [[0, 1.3], [0.9, 1.3], [1.1, 1.42], [1.14, 1.05], [0.9, 1]], g, { capB: false });
    m.set({ gloss: 1, sparkle: 1 }).color(WATER, 0.35).lathe(0, 0, 0, [[0.8, 1.05], [0.82, 0.02]], g); m.set({ gloss: 0, sparkle: 0 });
    for (const s of [-1, 1]) m.color(W).cyl(s * 1.2, 0.8, 0, 0.11, 2, S(d, 6, 4, 4));
    m.color(C.rose).lathe(0, 2.7, 0, [[0, 1.8], [0.2, 1.6], [0.8, 0.8], [1.3, 0.04]], g, { capB: false });
    m.set({ gloss: 1 }).color(GOLD, 0.3).extrude(heartOutline(0.35, 12), 0.15, 0, 4.3, 0).set({ gloss: 0 });
    if (d === 0) { m.color(C.lilac).tube([[-1.2, 2.3, 0], [1.2, 2.3, 0]], 0.07, 5); m.color(W).tube([[0, 2.3, 0], [0, 1.6, 0]], 0.02, 3); m.color(C.butter).cyl(0, 1.3, 0, 0.2, 0.32, 8, 0.26); }
  },
};
PROPS.fairyring = {
  shadows: [], solids: [],
  build(m, d) {
    const n = S(d, 11, 11, 6);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU, x = Math.sin(a) * 3.3, z = Math.cos(a) * 3.3, h = 0.55 + (k % 3) * 0.22, c = RAINBOW[k % 6];
      if (d < 2) m.color(CREAM).cyl(x, -0.3, z, 0.14, h + 0.3, S(d, 6, 4, 4), 0.1);
      m.color(c, 0.6).lathe(x, h - 0.1, z, [[0, 0.5], [0.18, 0.46], [0.4, 0.24], [0.46, 0.02]], S(d, 10, 7, 4), { capB: false });
      if (d === 0) m.color(W, 0.8).ball(x + 0.14, h + 0.27, z + 0.14, 0.1, 0.05, 0.1, 5, 4);
    }
    if (d < 2) m.color(C.butter, 0.6).extrude(starOutline(1.1, 0.55).map(([a, b]) => [a, b]), 0.06, 0, 0.0, 0);
  },
};
PROPS.balloons = {
  shadows: [{ x: 0, z: 0, r: 1.6, h: 8, k: 0.3 }], solids: [{ x: 0, z: 0, r: 0.35, y0: 0, y1: 2.2 }],
  build(m, d) {
    m.color(W).cyl(0, -0.4, 0, 0.18, 2.6, S(d, 7, 5, 4));
    m.color(C.rose).ball(0, 2.3, 0, 0.3, 0.3, 0.3, S(d, 8, 6, 4), S(d, 6, 4, 3));
    const spots = [[0, 9.6, 0], [1.3, 8.3, 0.4], [-1.2, 8.6, 0.5], [0.3, 8, -1.3], [-0.5, 7.4, 1.2], [1, 7, -0.6]];
    for (const [k, [x, y, z]] of spots.entries()) {
      if (d < 2) m.color(CREAM).tube([[0, 2.3, 0], [x * 0.5, (y + 2) * 0.5, z * 0.5], [x, y - 1, z]], 0.025, 3);
      m.set({ gloss: 1, sway: 0.2 }).color(RAINBOW[k]).ball(x, y, z, 0.85, 1.05, 0.85, S(d, 12, 8, 6), S(d, 9, 6, 4)).set({ gloss: 0, sway: 0 });
    }
  },
};

// ---------------------------------------------------------------- ground the trees leave open
/** where local (a, b) of a prop at site s lands on the island */
export const toWorld = (s, a, b) => {
  const ry = s.ry || 0;
  return [s.x + a * Math.cos(ry) + b * Math.sin(ry), s.z - a * Math.sin(ry) + b * Math.cos(ry)];
};
export const CLEARINGS = [
  ['petalspire', 13], ['spireNE', 9], ['spireE', 9], ['spireSW', 9], ['teaparty', 6], ['wishwell', 5], ['balloons', 7],
  ['treehouses', 6], ['treehouses', 4, 0, 10], ['treehouses', 4, 0, 15], ['treehouses', 5, 8, -2],
  ['treehouses', 6, 14, -4], ['treehouses', 5, 10, -11], ['treehouses', 6, 6, -18],
].map(([id, r, a = 0, b = 0]) => [...toWorld(SITES[id], a, b), r]);
export const cleared = (x, z) => CLEARINGS.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r);

// ---------------------------------------------------------------- layout
/** star(x, z, up, y) comes from World.layout so new stars join the list after the old ones */
export function layoutPlaces(world, star) {
  const r = rng(20261224), face = (s) => Math.atan2(-s.x, 10 - s.z); // turn a front door to the plaza
  const put = (id, type = id, o = {}) => world.put(type, SITES[id].x, SITES[id].z, { ry: SITES[id].ry || 0, ...o });
  const local = (p, a, b) => toWorld(p, a, b);
  const at = (p, a, b, up, y) => { const [x, z] = local(p, a, b); star(x, z, up, y); };
  const thing = (p, type, a, b, o = {}) => { const [x, z] = local(p, a, b); return world.put(type, x, z, o); };

  // --- Petal Spire: stars all the way up, and a mushroom on top for the leap to the Cloud Garden
  const foot = toWorld(SITES.petalspire, Math.sin(SPIRE_A0) * 8, Math.cos(SPIRE_A0) * 8);
  const sp = put('petalspire', 'petalspire', { y: world.height(...foot) });
  for (let k = 9; k < SPIRE_STEPS; k += 15) { const a = spireAngle(k); at(sp, Math.sin(a) * 7, Math.cos(a) * 7, 1.3, sp.y + (k + 1) * RISE); }
  thing(sp, 'bouncer', 2.2, 0, { y: sp.y + SPIRE_TOP, s: 0.55, v: 0.1 });
  at(sp, 0, 2.6, 1.4, sp.y + SPIRE_TOP); at(sp, 2.2, 0, 9, sp.y + SPIRE_TOP);
  thing(sp, 'lamp', Math.sin(SPIRE_A0 - 0.3) * 11, Math.cos(SPIRE_A0 - 0.3) * 11);

  // --- the Cloud Garden: glide here from the spire top, or from the second sky route
  const G = SITES.cloudgarden, from = SITES.petalspire;
  const g = world.put('cloudgarden', G.x, G.z, { y: G.y, ry: Math.atan2(G.x - from.x, G.z - from.z), v: 0.5 });
  world.put('bouncer', G.x, G.z, { y: G.y, s: 0.8, v: 0.3 });
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.5; star(g.x + Math.sin(a) * 6, g.z + Math.cos(a) * 6, 1.3, G.y); }
  for (const up of [7, 10.5]) star(g.x, g.z, up, G.y);
  for (const s of [-1, 1]) thing(g, 'bench', s * 5, -4, { y: G.y, ry: g.ry - s * 0.9, v: s < 0 ? 0.2 : 0.9 });

  // --- Nestling Treehouses
  const h = put('treehouses', 'treehouses', { y: world.height(...toWorld(SITES.treehouses, 0, 15)) });
  for (const [x, z, up] of DECKS) { at(h, x - 2.4, z, 1.3, h.y + up); at(h, x + 0.4, z - 2.4, 1.3, h.y + up); }
  at(h, 0, 9, 1.3, h.y + 2.2);
  thing(h, 'bench', 5.5, 8, { ry: -2.4 + h.ry, v: 0.7 });
  thing(h, 'lamp', -3.5, 14);

  // --- Fairy Spires, between the regions
  for (const [k, [id, a]] of [['spireNE', -0.7], ['spireE', -1.6], ['spireSW', 2.4]].entries()) {
    const s = put(id, 'fairyspire', { v: (k + 0.5) / 3 }), ux = Math.sin(a), uz = Math.cos(a);
    thing(s, 'bouncer', ux * 7.2, uz * 7.2, { s: 0.85, v: k * 0.3 });
    thing(s, 'bouncer', -ux * 3.6, -uz * 3.6, { y: s.y + RINGS[0].y, s: 0.6, v: k * 0.3 + 0.3 });
    at(s, ux * 3.6, uz * 3.6, 1.3, s.y + RINGS[0].y);
    at(s, ux * 2, uz * 2, 1.3, s.y + RINGS[1].y); at(s, -ux * 2, -uz * 2, 1.3, s.y + RINGS[1].y);
  }
  put('spireSW', 'fairyring');

  // --- Rainbow Falls
  const f = put('falls', 'falls', { ry: Math.PI / 2 });
  for (const [a, b, s] of [[-3, -1.6, 0.8], [3.1, -0.8, 0.65], [-0.6, -3.4, 0.9]]) thing(f, 'crystal', a, b, { s, v: r() });
  for (const [a, b] of [[2.2, -2.7], [-2.9, 1.3], [2.8, 1.8]]) thing(f, 'glowshroom', a, b, { v: r() });
  thing(f, 'bouncer', 8.6, 4.5, { s: 0.85, v: 0.6 });
  thing(f, 'bouncer', 0, 4.9, { y: f.y + LIP, s: 0.6, v: 0.1 });
  thing(f, 'palm', -9.5, 5, { s: 1.3, v: r() });
  at(f, 0, 0, 1.3); at(f, 2, 0.5, 1.3); at(f, -2, 0.5, 1.3); at(f, 0, 12, 1.2);
  at(f, -2, 4.6, 1.4, f.y + LIP); at(f, 2, 4.6, 1.4, f.y + LIP); at(f, 8.6, 4.5, 9, f.y);
  for (const [a, b] of [[0, -2], [2.5, -4], [-1, -6]]) at(f, a, b, 1.3, f.y + SKY.y);

  // --- Dozy Turtle Isle, with breadcrumbs of stars across the water
  const t = put('turtle', 'turtle', { ry: Math.PI });
  for (const s of [-1, 1]) thing(t, 'palm', s * 8.5, -2, { s: 1.8, v: r() });
  thing(t, 'sandcastle', -7, 6, { s: 0.8 });
  for (let k = 0; k < 9; k++) { const a = r() * TAU; thing(t, 'shell', Math.sin(a) * 9.5, Math.cos(a) * 9.5, { s: 0.6 + r() * 0.3, v: r(), ry: r() * TAU }); }
  at(t, 0, 23, 1.2); at(t, 0, 17, 1.2);
  at(t, 0, 0, 5, t.y + 2.1); at(t, 0, 0, 9, t.y + 2.1); at(t, 8, 4, 1.3); at(t, -8, 2, 1.3); at(t, 0, -8, 1.3);

  // --- little things to stumble on along the way
  const tea = put('teaparty', 'teaparty', { ry: face(SITES.teaparty) }); star(tea.x, tea.z, 1.5);
  const well = put('wishwell', 'wishwell', { ry: face(SITES.wishwell) }); star(well.x, well.z, 1.4);
  const bal = put('balloons');
  thing(bal, 'bouncer', 3.6, 0, { s: 0.8, v: 0.9 });
  at(bal, 3.6, 0, 6, bal.y); at(bal, 3.6, 0, 9.5, bal.y);
}
