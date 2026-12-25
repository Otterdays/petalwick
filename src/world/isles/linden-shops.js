// The bakery you walk into, and the water mill. The turning wheel and the oven's bakes are in
// src/game/isles/linden-rigs.js. Local space: +z is the front.
import { TAU } from '../../core/math.js';
import { hex, mix, C } from '../../brand.js';
import { heartOutline } from '../../gfx/meshbuilder.js';
import { W, CREAM, GOLD, TIMBER, TIMBER2, WOOD, PLANK, STONE, STONE2, STONE3, LEAF, IRON, GLOW, PETALS, S, pale, deep, pick, rect, bar, fan, arch, disc, gem, block, roof, roofSolids, pane, door, lantern, garland, flowerBox, skirt } from './linden-kit.js';
import { frame } from './linden-houses.js';

const CRUST = hex('#D98E4E'), CRUST2 = hex('#EDB06A'), DOUGH = hex('#FFE9C4'), BRICK = hex('#E49A84'), BRICK2 = hex('#D5836F'), COPPER = hex('#E8A06E');
const ROSE = hex('#E8768C'), TEAL = hex('#54AEA7'), PLUM = hex('#B76499');

/** a pretzel standing and facing +z, s across */
export function pretzel(m, x, y, z, s, d, col = CRUST) {
  const P = (u, v) => [x + u * s, y + v * s, z];
  const path = [P(-0.34, -0.24), P(0.06, 0.02), P(0.36, 0.3), P(0.2, 0.46), P(0.02, 0.28), P(0, 0.06), P(-0.02, 0.28), P(-0.2, 0.46), P(-0.36, 0.3), P(-0.06, 0.02), P(0.34, -0.24)];
  const loop = [P(-0.36, 0.3), P(-0.5, 0.02), P(-0.34, -0.24), P(0, -0.36), P(0.34, -0.24), P(0.5, 0.02), P(0.36, 0.3)];
  m.color(col); m.set({ gloss: 0.5 });
  m.tube(loop, s * 0.11, S(d, 6, 4, 3));
  m.tube([P(-0.34, -0.22), P(0.04, 0.06), P(0.22, 0.34)], s * 0.085, S(d, 5, 4, 3));
  m.tube([P(0.34, -0.22), P(-0.04, 0.06), P(-0.22, 0.34)], s * 0.085, S(d, 5, 4, 3));
  m.set({ gloss: 0 });
  if (d === 0) { m.color(W, 0.2); for (const [u, v] of [[-0.42, 0.04], [0, -0.36], [0.42, 0.04], [0.14, 0.12], [-0.2, -0.3], [0.22, -0.3]]) gem(m, x + u * s, y + v * s, z + s * 0.11, s * 0.035); }
}
function loaf(m, x, y, z, s, d) { m.color(CRUST2); if (d > 0) gem(m, x, y, z, 0.26 * s, 0.14 * s, 0.17 * s); else m.ball(x, y, z, 0.26 * s, 0.14 * s, 0.17 * s, 7, 4); }
/** a wall face cut into a grid so the keyhole can open it */
function sheet(m, d, o, u, v, nx, ny) {
  const a = S(d, nx, Math.ceil(nx / 3), 1), b = S(d, ny, Math.ceil(ny / 3), 1);
  const P = (i, j) => [0, 1, 2].map((k) => o[k] + (u[k] * i) / a + (v[k] * j) / b);
  for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) m.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1));
}

// ================================================================ the bakery
export const BAKERY = { floor: 0.22, oven: [0, -2.35], table: [-3.0, 0.1], shelf: [3.15, -1.0] };
const HW = 5, HD = 4, CEIL = 4.5;
const wallBit = (x, z, hx, hz) => ({ x, z, hx, hz, y0: -1, y1: CEIL });
const BAKERY_SOLIDS = [
  { x: 0, z: 0, hx: HW, hz: HD, y0: -1, y1: BAKERY.floor, platform: 1 },
  { x: 0, z: 0, hx: HW + 0.3, hz: HD + 0.3, y0: CEIL - 0.1, y1: CEIL, platform: 1 },
  ...[-3.75, -1.25, 1.25, 3.75].map((x) => wallBit(x, -HD + 0.15, 1.25, 0.18)),
  ...[-2.66, 0, 2.66].flatMap((z) => [-1, 1].map((s) => wallBit(s * (HW - 0.15), z, 0.18, 1.34))),
  ...[-4.75, -1.62, 1.62, 4.75].map((x) => ({ x, z: HD - 0.2, r: 0.22, y0: -1, y1: CEIL })),
  { x: 0, z: -3.0, hx: 1.55, hz: 0.75, y0: -1, y1: 2.4 }, // the oven
  { x: BAKERY.table[0] - 0.2, z: BAKERY.table[1], hx: 0.55, hz: 1.05, y0: -1, y1: BAKERY.floor + 0.86 },
  { x: 4.25, z: -1.0, hx: 0.5, hz: 1.7, y0: -1, y1: 2.2 }, // the bread shelves
  ...roofSolids(HD * 2, HW * 2, CEIL, 4.2, { ry: Math.PI / 2 }),
];
export const lindenbakery = {
  shadows: [{ x: 0, z: 0, r: 6.4, h: 9, solid: 1 }],
  lamp: 2.6, solids: BAKERY_SOLIDS,
  build(m, d) {
    m.glow *= 0.5; // lamplight, not a glare
    const F = BAKERY.floor, out = hex('#FFE3B8'), inside = hex('#FFEFDA'), dado = hex('#E9A9B6');
    m.color(STONE2); block(m, 0, -0.9, 0, HW * 2 + 0.3, 0.9 + F - 0.03, HD * 2 + 0.3, 0.3, S(d, 2, 1, 0), { top: false });
    if (d < 2) { // a chequered floor
      const nx = S(d, 10, 4), nz = S(d, 8, 3), w = (HW * 2 + 0.3) / nx, l = (HD * 2 + 0.3) / nz;
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const x = -HW - 0.15 + i * w, z = -HD - 0.15 + j * l;
        m.color((i + j) & 1 ? hex('#F4C9B8') : hex('#FFF0DC'), 0.08);
        m.quad([x, F, z + l], [x + w, F, z + l], [x + w, F, z], [x, F, z]);
      }
    } else { m.color(hex('#F9DCC8')); m.quad([-HW, F, HD], [HW, F, HD], [HW, F, -HD], [-HW, F, -HD]); }
    // walls: warm inside, butter outside
    const x1 = HW, z1 = HD, t = 0.3;
    m.color(inside, 0.12); sheet(m, d, [-x1 + t, F, -z1 + t], [2 * (x1 - t), 0, 0], [0, CEIL - F, 0], 8, 5);
    m.color(out); sheet(m, d, [x1, -0.3, -z1], [-2 * x1, 0, 0], [0, CEIL + 0.3, 0], 8, 5);
    for (const s of [-1, 1]) {
      m.color(inside, 0.12); sheet(m, d, [s * (x1 - t), F, s * (z1 - 0.1)], [0, 0, -s * (2 * z1 - t - 0.1)], [0, CEIL - F, 0], 6, 5);
      m.color(out); sheet(m, d, [s * x1, -0.3, s * z1], [0, 0, -s * 2 * z1], [0, CEIL + 0.3, 0], 6, 5);
      m.color(TIMBER); block(m, s * (x1 - 0.14), -0.3, z1 - 0.18, 0.42, CEIL + 0.3, 0.42, 0.1, S(d, 1, 0, 0));
    }
    if (d < 2) { // a rose-coloured dado and timbers outside
      m.color(dado, 0.08); sheet(m, d, [-x1 + t, F, -z1 + t + 0.012], [2 * (x1 - t), 0, 0], [0, 1.1, 0], 8, 1);
      for (const s of [-1, 1]) sheet(m, d, [s * (x1 - t - 0.012), F, s * (z1 - 0.1)], [0, 0, -s * (2 * z1 - t - 0.1)], [0, 1.1, 0], 6, 1);
      m.push(0, 0, 0, Math.PI); frame(m, d, HW, 0.25, 2.5, HD, [-1.7, 1.7]); frame(m, d, HW, 2.5, CEIL, HD, [-1.7, 1.7]); for (const x of [-3.3, 0, 3.3]) pane(m, d, x, 2.9, HD + 0.01, 0.95, 1.15, { round: true, box: C.peach }); m.pop();
      for (const s of [-1, 1]) { m.push(0, 0, 0, s * TAU / 4); frame(m, d, HD, 0.25, 2.5, HW, [0]); frame(m, d, HD, 2.5, CEIL, HW, [0]); for (const x of [-2, 2]) pane(m, d, x, 1.2, HW + 0.01, 1.1, 1.25, { box: C.rose, shutter: TEAL }); m.pop(); }
    }
    // the open shop front: four posts, a beam, a striped awning and the sign of the pretzel
    for (const x of [-4.75, -1.62, 1.62, 4.75]) {
      m.color(TIMBER).lathe(x, -0.3, HD - 0.2, [[0, 0.3], [0.6, 0.19], [3.9, 0.17], [4.35, 0.27]], S(d, 8, 6, 4), { capB: false });
      if (d < 2) for (const s of [-1, 1]) if (Math.abs(x + s * 0.8) < HW) m.color(TIMBER).tube([[x, 3.0, HD - 0.2], [x + s * 0.3, 3.55, HD - 0.2], [x + s * 0.75, 3.8, HD - 0.2]], 0.1, 4);
    }
    m.color(TIMBER); block(m, 0, 3.85, HD - 0.18, HW * 2 + 0.3, 0.75, 0.4, 0.08, S(d, 1, 0, 0), { under: true });
    const stripes = S(d, 16, 10, 4), sw = (HW * 2 + 0.6) / stripes;
    for (let k = 0; k < stripes; k++) {
      const x = -HW - 0.3 + k * sw;
      m.color(k & 1 ? CREAM : ROSE); m.quad([x, 3.55, HD + 1.1], [x + sw, 3.55, HD + 1.1], [x + sw, 4.35, HD + 0.02], [x, 4.35, HD + 0.02], true);
      if (d < 2) { m.quad([x, 3.55, HD + 1.1], [x + sw / 2, 3.28, HD + 1.1], [x + sw, 3.55, HD + 1.1], [x + sw / 2, 3.56, HD + 1.1], true); }
    }
    // ceiling, the great roof and its chimney
    m.color(hex('#F7D9C4'), 0.1); sheet(m, d, [-x1, CEIL - 0.12, -z1], [2 * x1, 0, 0], [0, 0, 2 * z1], 8, 6);
    if (d === 0) { m.color(TIMBER2); for (const x of [-3, 0, 3]) block(m, x, CEIL - 0.34, 0, 0.26, 0.22, HD * 2 - 0.4, 0.05, 0, { under: true }); }
    m.push(0, 0, 0, TAU / 4); roof(m, d, { w: HD * 2, len: HW * 2, y: CEIL, rise: 4.2, col: PLUM, wall: out, cuts: 7, over: 0.5 }); m.pop();
    for (const s of [-1, 1]) { m.push(0, 0, 0, s * TAU / 4); pane(m, d, 0, 5.2, HW + 0.02, 1.2, 1.3, { round: true }); if (d < 2) { frame(m, d, 2.6, 4.5, 4.95, HW + 0.005, [], false); m.color(C.rose, 0.3); fan(m, heartOutline(0.3, 12), 0, 7.15, HW + 0.04); } m.pop(); }
    m.color(BRICK); block(m, 0, 6.2, -2.4, 1.1, 3.4, 0.9, 0.08, S(d, 1, 0, 0), { top: false });
    m.color(STONE3); block(m, 0, 9.55, -2.4, 1.4, 0.24, 1.2, 0.14, S(d, 1, 0, 0));
    if (d < 2) for (const x of [-0.3, 0.3]) { m.color(BRICK2); m.cyl(x, 9.75, -2.4, 0.2, 0.45, S(d, 8, 5), 0.16); }
    // the sign: a golden pretzel as tall as a child, on the roof front
    if (d < 2) {
      m.color(CREAM); fan(m, Array.from({ length: 24 }, (_, k) => [Math.cos((k / 24) * TAU) * 1.02, Math.sin((k / 24) * TAU) * 0.92]), 0, 4.75, HD + 0.32);
      m.color(TIMBER).torus(0, 4.75, HD + 0.33, 0.98, 0.09, S(d, 28, 14), S(d, 5, 4));
      pretzel(m, 0, 4.66, HD + 0.46, 1.35, d, hex('#E79A3F'));
    } else { m.color(CRUST2); gem(m, 0, 4.75, HD + 0.4, 0.9, 0.8, 0.2); }
    furnish(m, d);
    skirt(m, d, 0, -0.4, HW + 0.35, HD - 0.1, 24, 0.5);
  },
};
function furnish(m, d) {
  if (d > 1) return;
  const F = BAKERY.floor, seg = S(d, 24, 10);
  // the big brick oven: a plinth, a dome, a glowing mouth and a copper hood
  m.color(BRICK2); block(m, 0, F, -3.05, 3.1, 0.85, 1.55, 0.14, S(d, 2, 0));
  m.color(STONE3); block(m, 0, F + 0.83, -2.98, 3.3, 0.14, 1.72, 0.12, S(d, 2, 0));
  m.color(BRICK).lathe(0, F + 0.95, -3.12, [[0, 1.42], [0.45, 1.36], [0.9, 1.1], [1.2, 0.68], [1.36, 0.03]], seg, { capB: false });
  m.color(CREAM); fan(m, arch(1.5, 1.04, S(d, 12, 6)), 0, F + 0.96, -1.69);
  m.color(hex('#6B3650')); fan(m, arch(1.18, 0.86, S(d, 12, 6)), 0, F + 0.97, -1.67);
  m.color(hex('#FF9A45'), 1); fan(m, [[-0.5, 0], [0.5, 0], [0.34, 0.2], [0.18, 0.12], [0.02, 0.36], [-0.16, 0.14], [-0.34, 0.24]], 0, F + 0.99, -1.65);
  m.color(hex('#FFD45E'), 1); fan(m, [[-0.28, 0], [0.28, 0], [0.1, 0.1], [0, 0.22], [-0.13, 0.09]], 0, F + 0.99, -1.64);
  if (d === 0) {
    for (let k = 0; k <= 8; k++) { const a = (k / 8) * Math.PI; m.color(k & 1 ? BRICK2 : hex('#EFB29B')); gem(m, Math.cos(a) * 0.72, F + 1.4 + Math.sin(a) * 0.55, -1.7, 0.13, 0.13, 0.09); }
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const x = -1.35 + i * 0.52 + (j & 1) * 0.26; m.color((i + j) & 1 ? BRICK : hex('#EDB19C')); rect(m, x - 0.22, F + 0.08 + j * 0.24, x + 0.22, F + 0.27 + j * 0.24, -2.268); }
    m.color(WOOD); m.tube([[1.75, F, -2.2], [1.62, F + 1.5, -2.55]], 0.035, 4); block(m, 1.6, F + 1.48, -2.58, 0.34, 0.06, 0.4, 0.08, 1); // the baker's peel
  }
  m.set({ gloss: 0.8 }).color(COPPER).lathe(0, F + 2.18, -3.1, [[0, 0.95], [0.5, 0.4], [0.62, 0.3], [2.2, 0.28]], S(d, 16, 8), { capB: false }); m.set({ gloss: 0 });
  // the kneading table, floured
  const [tx, tz] = BAKERY.table, T = F + 0.86;
  m.color(WOOD); for (const x of [-0.45, 0.38]) for (const z of [-0.88, 0.88]) m.box(tx - 0.2 + x, F, tz + z, 0.14, 0.74, 0.14);
  m.color(PLANK); block(m, tx - 0.2, F + 0.72, tz, 1.15, 0.14, 2.15, 0.14, S(d, 2, 0), { under: true });
  m.color(hex('#FFF7EC')); disc(m, tx - 0.1, T + 0.006, tz + 0.2, 0.42, S(d, 14, 8));
  for (const [x, z, r] of [[-0.2, -0.55, 0.2], [0.05, -0.2, 0.15], [-0.45, 0.55, 0.17]]) { m.color(DOUGH); m.ball(tx + x, T + r * 0.6, tz + z, r, r * 0.66, r, S(d, 10, 6), S(d, 6, 4)); }
  if (d === 0) {
    m.color(WOOD); m.tube([[tx - 0.55, T + 0.08, tz + 0.05], [tx + 0.2, T + 0.08, tz + 0.75]], 0.075, 7); m.color(TIMBER); for (const k of [0, 1]) m.ball(tx - 0.62 + k * 0.89, T + 0.08, tz - 0.01 + k * 0.82, 0.06, 0.06, 0.06, 6, 4);
    m.color(C.sky); m.lathe(tx - 0.45, T, tz - 0.85, [[0, 0.1], [0.06, 0.2], [0.2, 0.25]], 10, { capB: false }); m.color(DOUGH); disc(m, tx - 0.45, T + 0.18, tz - 0.85, 0.23, 10);
  }
  // shelves of bread and pretzels
  m.color(TIMBER2); block(m, 4.45, F, -1.0, 0.3, 2.3, 3.4, 0.06, 0);
  for (let j = 0; j < 3; j++) {
    m.color(PLANK); block(m, 4.1, F + 0.5 + j * 0.7, -1.0, 0.8, 0.09, 3.4, 0.05, S(d, 1, 0), { under: true });
    for (let k = 0; k < S(d, 5, 3); k++) {
      const z = -2.3 + k * S(d, 0.65, 1.2), y = F + 0.59 + j * 0.7;
      if (d === 0 && j === 1 && k % 2) { m.push(3.98, 0, z, -Math.PI / 2); pretzel(m, 0, y + 0.19, 0, 0.42, 1); m.pop(); } else loaf(m, 4.02, y + 0.1, z, 0.9, d);
    }
  }
  // a little counter with jam jars and a basket, a rug, sacks and lamps
  m.color(pale(TEAL, 0.35)); block(m, 3.75, F, 2.2, 1.2, 0.92, 0.9, 0.12, S(d, 2, 0));
  m.color(CREAM); block(m, 3.75, F + 0.9, 2.2, 1.35, 0.1, 1.05, 0.14, S(d, 2, 0));
  m.color(WOOD); m.lathe(3.55, F + 1.0, 2.2, [[0, 0.24], [0.2, 0.34]], S(d, 12, 7), { capB: false }); m.color(CRUST2); disc(m, 3.55, F + 1.16, 2.2, 0.31, S(d, 12, 7));
  if (d === 0) { pretzel(m, 3.5, F + 1.38, 2.22, 0.45, 1); for (const [k, c] of [C.rose, C.butter, C.lilac].entries()) { m.color(c, 0.15); m.cyl(4.1, F + 1.0, 1.9 + k * 0.28, 0.09, 0.2, 8); m.color(CREAM); m.cyl(4.1, F + 1.2, 1.9 + k * 0.28, 0.1, 0.04, 8); } }
  for (const [x, z, s] of [[-4.2, -2.9, 1], [-3.45, -3.2, 0.82], [-4.25, -2.1, 0.7]]) { m.color(hex('#F1DCC0')); m.lathe(x, F, z, [[0, 0.32 * s], [0.2 * s, 0.42 * s], [0.6 * s, 0.32 * s], [0.74 * s, 0.14 * s], [0.9 * s, 0.22 * s]], S(d, 12, 7), { capB: false }); if (d === 0) { m.color(ROSE); m.torus(x, F + 0.73 * s, z, 0.15 * s, 0.035, 10, 4, 0, TAU, 'y'); } }
  m.color(pale(C.rose, 0.4)); disc(m, 0, F + 0.012, 0.7, 1.55, seg); m.color(CREAM); disc(m, 0, F + 0.02, 0.7, 1.1, seg); m.color(pale(C.butter, 0.2)); m.push(0, F + 0.03, 0.7); lie(m, heartOutline(0.6, S(d, 16, 10))); m.pop();
  for (const x of [-2.6, 2.6]) { m.color(IRON); m.cyl(x, 3.55, 0.3, 0.02, 0.8, 3); lantern(m, d, x, 3.6, 0.3, 0.3, GLOW); }
  if (d === 0) { garland(m, 1, [-4.6, 3.9, -3.55], [4.6, 3.9, -3.55], 0.55, 7, 0.17); for (const [x, c] of [[-2.9, C.rose], [2.6, C.sky]]) { m.color(GOLD); fan(m, arch(1.0, 1.15, 8), x, 1.75, -3.66); m.color(pale(c, 0.6)); fan(m, arch(0.82, 0.96, 8), x, 1.84, -3.645); m.color(c); fan(m, heartOutline(0.22, 12), x, 2.3, -3.63); } }
}
/** an outline laid flat on the floor, its top toward the back */
function lie(m, pts) {
  const c = m.v(0, 0, 0, 0, 1, 0), a = m.count, n = pts.length;
  for (const [x, u] of pts) m.v(x, 0, -u, 0, 1, 0);
  for (let k = 0; k < n; k++) m.tri(c, a + k, a + ((k + 1) % n));
}

// ================================================================ the water mill
export const WHEEL_AT = { x: 6.3, y: 0.3, r: 2.95 }; // the axle, local to the mill
export const lindenmill = {
  shadows: [{ x: 0, z: 0, r: 4.6, h: 10, solid: 1 }],
  lamp: 2.4,
  solids: [
    { x: 0, z: 0, hx: 3.2, hz: 3.0, y0: -3, y1: 5.9 }, ...roofSolids(6.6, 6.2, 5.9, 4.4),
    { x: 4.4, z: 0, hx: 1.25, hz: 0.3, y0: -4, y1: WHEEL_AT.y + 0.4 },
    { x: WHEEL_AT.x, z: 0, hx: 0.65, hz: 2.7, y0: -4, y1: 3.2 },
  ],
  build(m, d) {
    m.glow *= 0.45; // lamplight, not a glare
    const wall = hex('#E3F0DC'), stone = hex('#E4CFD4');
    m.color(STONE2); block(m, 0, -3.2, 0, 6.6, 3.7, 6.2, 0.25, S(d, 2, 1, 0));
    m.color(stone); block(m, 0, 0.45, 0, 6.2, 2.55, 5.8, 0.3, S(d, 3, 1, 0), { top: false });
    if (d === 0) for (let j = 0; j < 4; j++) for (let k = 0; k < 9; k++) {
      const x = -2.6 + k * 0.62 + (j & 1) * 0.3; if (Math.abs(x) < 1.0 && j < 4) continue;
      m.color((j + k) % 3 ? STONE3 : STONE); fan(m, [[-0.25, -0.2], [0.25, -0.2], [0.29, 0], [0.25, 0.2], [-0.25, 0.2], [-0.29, 0]], Math.min(2.6, x), 0.75 + j * 0.55, 2.915 + (k % 2) * 0.001);
    }
    m.color(wall); block(m, 0, 3.0, 0, 6.6, 2.9, 6.2, 0.14, S(d, 2, 1, 0), { top: false, under: true });
    if (d < 2) { m.color(TIMBER); block(m, 0, 2.95, 0, 6.72, 0.2, 6.32, 0.14, 1); for (let k = 0; k < 4; k++) { m.push(0, 0, 0, (k * TAU) / 4); frame(m, d, k & 1 ? 3.1 : 3.3, 3.12, 5.9, k & 1 ? 3.3 : 3.1, [-1.05, 1.05]); m.pop(); } }
    roof(m, d, { w: 6.6, len: 6.2, y: 5.9, rise: 4.4, col: hex('#EE876F'), wall, over: 0.55 });
    door(m, d, 0, 2.92, 1.5, 2.3, TEAL);
    for (const x of [-1.95, 1.95]) pane(m, d, x, 3.75, 3.12, 1.0, 1.2, { round: true, shutter: TEAL, box: C.butter });
    pane(m, d, 0, 6.5, 3.12, 1.1, 1.3, { round: true, box: C.rose });
    for (const x of [-2.0, 2.0]) pane(m, d, x, 1.1, 2.92, 0.7, 0.95, { round: true });
    if (d < 2) {
      m.color(TIMBER); block(m, 0, 8.55, 3.45, 0.2, 0.2, 1.0, 0.03, 0); // the hoist, with its sack
      m.color(IRON); m.cyl(0, 7.9, 3.8, 0.018, 0.68, 3); m.color(hex('#F1DCC0')); m.lathe(0, 7.45, 3.8, [[0, 0.1], [0.1, 0.24], [0.32, 0.2], [0.46, 0.05]], S(d, 10, 7), { capB: false });
      m.push(0, 0, 0, Math.PI); pane(m, d, -1.5, 3.75, 3.12, 1.0, 1.2, { box: C.lilac }); pane(m, d, 1.5, 3.75, 3.12, 1.0, 1.2, { box: C.lilac }); pane(m, d, 0, 6.5, 3.12, 1.0, 1.2, { round: true }); door(m, d, 0, 2.92, 1.1, 1.9, TIMBER2, { step: false }); m.pop();
      m.push(0, 0, 0, -Math.PI / 2); for (const x of [-1.4, 1.4]) { pane(m, d, x, 1.1, 3.12, 0.8, 1.0, {}); pane(m, d, x, 3.75, 3.32, 1.0, 1.2, { box: C.rose, shutter: TEAL }); } m.pop();
      m.push(0, 0, 0, Math.PI / 2); for (const x of [-1.5, 1.5]) pane(m, d, x, 3.75, 3.32, 1.0, 1.2, { box: C.peach }); m.pop();
      // sacks by the door
      for (const [x, z, s] of [[2.3, 3.45, 1], [2.85, 3.2, 0.8], [-2.55, 3.35, 0.72]]) { m.color(hex('#F1DCC0')); m.lathe(x, 0, z, [[0, 0.3 * s], [0.2 * s, 0.4 * s], [0.6 * s, 0.3 * s], [0.74 * s, 0.13 * s], [0.9 * s, 0.2 * s]], S(d, 12, 7), { capB: false }); }
    }
    // the axle and its stone bearing over the water
    m.color(TIMBER).tube([[2.9, WHEEL_AT.y, 0], [7.15, WHEEL_AT.y, 0]], 0.24, S(d, 10, 6, 4));
    m.color(STONE); block(m, 4.0, -3, 0, 1.6, 3.0, 0.8, 0.2, S(d, 2, 1, 0));
    if (d < 2) { m.color(TIMBER2); m.tube([[3.0, -1.3, 0], [4.9, WHEEL_AT.y - 0.2, 0]], 0.14, 5); }
    skirt(m, d, -0.4, 0, 3.5, 3.4, 18, 0.7);
  },
};
