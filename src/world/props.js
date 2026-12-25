// Every building, tree and bauble. build(m, d, v): m = MeshBuilder already moved to the prop's
// local space, d = level of detail (0 near, 1 mid, 2 far), v = variant 0..1 random.
// shadows / solids are in local space: solids {x,z,r | hx,hz,ry, y0,y1, bounce}
import { TAU, noise } from '../core/math.js';
import { hex, mix, C } from '../brand.js';
import { heartOutline, starOutline } from '../gfx/meshbuilder.js';
import { crown, bloom, blade, trunk, boulder, gem, board, revolve, turned, skin, dot, flat2, rnd } from './craft.js';
import { wishfountain } from './fountain.js';
import { house, boutique } from './homes.js';
import { FARM_PROPS } from './farm.js';

const W = C.white, CREAM = C.cream, GOLD = C.gold;
const pick = (arr, v) => arr[Math.min(arr.length - 1, Math.floor(v * arr.length))];
const S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);
/** which of n shapes a variant takes: apart from its colour, which also comes from v */
const shapeOf = (v, n, k = 97) => Math.floor(v * k) % n;

/** soft-cornered box: the signature Petalwick shape. Nothing we build has a hard edge. */
export function rbox(m, x, y, z, w, h, dd, { seg = 16, bevel = 0.25, pow = 5, taper = 1, foot = 1 } = {}) {
  const k = (th) => { const c = Math.abs(Math.cos(th)), s = Math.abs(Math.sin(th)); return [1 / Math.pow(c ** pow + s ** pow, 1 / pow)]; };
  const b = Math.min(bevel, h * 0.45), W2 = w / 2, D2 = dd / 2, t = taper;
  const r = [
    { p: [x, y, z], rx: W2 * foot, rz: D2 * foot }, { p: [x, y + h - b, z], rx: W2 * t, rz: D2 * t },
    { p: [x, y + h - b * 0.35, z], rx: W2 * t - b * 0.3, rz: D2 * t - b * 0.3 }, { p: [x, y + h, z], rx: W2 * t - b, rz: D2 * t - b },
  ];
  m.loft(r, seg, { flat: true, wave: (_, th) => k(th), capA: false });
  return m;
}
export const puff = (m, x, y, z, r, col, d, sq = 0.86) => {
  const hi = mix(col, W, 0.38), lo = mix(col, C.plum, 0.16);
  m.ball(x, y, z, r, r * sq, r, S(d, 11, 8, 6), S(d, 7, 5, 4), (cp) => (cp > 0 ? mix(col, hi, cp) : mix(col, lo, -cp)));
};
export const windowPane = (m, x, y, z, w, h, d) => { // arched glowing window facing +z
  if (d > 1) return;
  const pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h * 0.2]];
  const n = S(d, 6, 3, 2);
  for (let k = 1; k < n; k++) { const a = (k / n) * Math.PI; pts.push([Math.cos(a) * w / 2, h * 0.2 + Math.sin(a) * w / 2]); }
  pts.push([-w / 2, h * 0.2]);
  m.color(CREAM, 0); m.extrude(pts.map(([a, b]) => [a * 1.28, b * 1.18]), 0.1, x, y, z);
  m.color(hex('#FFE7A6'), 0.95); m.extrude(pts, 0.1, x, y, z + 0.05);
};
const door = (m, x, y, z, w, h, col, d) => {
  const pts = [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.6]], n = S(d, 6, 3, 2);
  for (let k = 1; k < n; k++) { const a = (k / n) * Math.PI; pts.push([Math.cos(a) * w / 2, h * 0.6 + Math.sin(a) * h * 0.4]); }
  pts.push([-w / 2, h * 0.6]);
  m.color(CREAM); m.extrude(pts.map(([a, b]) => [a * 1.25, b * 1.1]), 0.12, x, y, z);
  m.color(col); m.extrude(pts, 0.12, x, y, z + 0.06);
  if (d === 0) { m.color(GOLD); m.set({ gloss: 1 }); m.ball(x + w * 0.3, y + h * 0.45, z + 0.16, 0.06, 0.06, 0.06, 6, 4); m.set({ gloss: 0 }); }
};
export const bowShape = (m, x, y, z, s, col, d) => { // the brand bow
  const g = S(d, 9, 6, 5), r = S(d, 6, 4, 3), dk = mix(col, C.plum, 0.18);
  for (const q of [-1, 1]) {
    m.color(col).ball(x + q * s * 0.55, y + s * 0.12, z, s * 0.5, s * 0.36, s * 0.24, g, r, (cp, nx) => mix(dk, col, 0.4 + 0.6 * Math.abs(nx)));
    if (d < 2) m.color(dk).tube([[x + q * s * 0.08, y, z], [x + q * s * 0.3, y - s * 0.4, z + s * 0.06], [x + q * s * 0.45, y - s * 0.78, z]], s * 0.12, 5, s * 0.17);
  }
  m.color(mix(col, W, 0.35)).ball(x, y + s * 0.08, z + s * 0.08, s * 0.2, s * 0.22, s * 0.2, g, r);
};
export const scallops = (m, r, y, n, size, col, col2, d) => {
  if (d > 1) return;
  for (let k = 0; k < n; k++) { const a = (k / n) * TAU; m.color(k & 1 ? col : col2).ball(Math.sin(a) * r, y, Math.cos(a) * r, size, size * 0.8, size, S(d, 7, 5, 4), S(d, 5, 3, 3)); }
};
const tower = (m, x, z, r, h, col, roof, d, win = 2) => {
  const g = S(d, 14, 9, 6);
  m.push(x, 0, z);
  m.ao = null;
  m.color(col).lathe(0, 0, 0, [[0, r * 1.14], [h * 0.08, r * 1.02], [h * 0.8, r * 0.94], [h * 0.86, r * 1.2], [h * 0.97, r * 1.24], [h, r * 1.1]], g);
  if (d < 2) scallops(m, r * 1.2, h * 0.86, Math.round(r * 4), r * 0.24, CREAM, C.blush, d);
  m.color(roof).lathe(0, h, 0, [[0, r * 1.34], [r * 0.25, r * 1.22], [r * 1.1, r * 0.66], [r * 2.1, r * 0.24], [r * 3, 0.03]], g, { capB: false });
  m.set({ gloss: 1 }).color(GOLD, 0.2).ball(0, h + r * 3.05, 0, r * 0.16, r * 0.16, r * 0.16, S(d, 8, 5, 4), S(d, 6, 4, 3)).set({ gloss: 0 });
  for (let k = 0; k < win && d < 2; k++) for (const ry of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
    m.push(0, 0, 0, ry); windowPane(m, 0, h * (0.34 + k * 0.28), r * 0.95, r * 0.42, r * 0.8, d); m.pop();
  }
  m.pop();
};


const BLOSSOMS = ['#FFA2C8', '#FFB9D8', '#FFC3A3', '#C9A8FF', '#FFE08F', '#FF8DB7'].map(hex);
const HOUSE = [['#FFD0E0', '#FF7FAE'], ['#CDEBFF', '#5FB4F5'], ['#FFF0C4', '#FFAE5E'], ['#D8F6E6', '#49C9A6'], ['#E6D9FF', '#9A7BF0'], ['#FFE0D2', '#FF8E72']].map((p) => p.map(hex));
const BARK = hex('#A9727E'), LEAF = hex('#6FD6A8'), PINK = hex('#FF9CC6');

/** the i-th of n directions spread over a crown, from its top down to `low` */
const spread = (i, n, turn, low = -0.35) => {
  const y = 0.95 - ((i + 0.5) / n) * (0.95 - low), r = Math.sqrt(1 - y * y), a = i * 2.39996 + turn;
  return [Math.cos(a) * r, y, Math.sin(a) * r];
};
/** blossoms stuck over a crown: at() comes from crown() */
const blossoms = (m, at, n, r, col, turn, petals = 5, low = -0.35) => {
  const pale = mix(col, W, 0.55), deep = mix(col, C.rose, 0.35);
  for (let i = 0; i < n; i++) {
    const [p, u] = at(spread(i, n, turn, low));
    bloom(m, [p[0] + u[0] * 0.05, p[1] + u[1] * 0.05, p[2] + u[2] * 0.05], [u[0], u[1] + 0.25, u[2]], r * (0.85 + rnd(i, turn) * 0.3), i % 3 === 2 ? deep : pale, petals, C.butter, i);
  }
};

// four blossom crowns, picked by v: [x, y, z, radius, squash] from the crown's middle
const CROWNS = [
  { y: 4.5, lobes: [[0, 0, 0, 1.6], [1.3, -0.5, 0.35, 1.1], [-1.35, -0.4, -0.25, 1.15], [0.15, -0.45, 1.3, 1.02], [0.05, -0.4, -1.35, 1.02], [0.45, 1.1, 0.15, 1.02], [-0.8, 0.8, 0.55, 0.8], [-0.35, 0.7, -0.9, 0.8], [1.35, 0.45, -0.6, 0.75]] }, // a round cloud
  { y: 4.3, lobes: [[0, -0.2, 0, 1.45, 1], [0.1, 1.1, 0, 1.12, 1], [0.3, 2.1, 0.1, 0.68, 1], [1.1, -0.65, 0.2, 0.92], [-1.1, -0.45, -0.2, 0.98], [0, -0.75, 1.0, 0.88], [0, -0.55, -1.05, 0.88], [-0.75, 0.65, 0.5, 0.74], [0.78, 0.5, -0.5, 0.78]] }, // tall
  { y: 4.3, lobes: [[0, 0, 0, 1.55, 0.72], [1.6, -0.25, 0, 1.0, 0.75], [0.8, -0.2, 1.38, 0.95, 0.75], [-0.8, -0.3, 1.38, 0.95, 0.75], [-1.65, -0.2, 0, 1.0, 0.75], [-0.8, -0.25, -1.38, 0.95, 0.75], [0.8, -0.3, -1.38, 0.95, 0.75], [0.2, 0.75, 0, 1.1, 0.75], [-0.9, 0.35, -0.2, 0.8, 0.8]] }, // wide as a parasol
  { y: 4.4, lobes: [[0, -0.35, 0, 1.4], [1.15, 0.55, 0.15, 1.35], [-1.3, -0.15, -0.2, 1.2], [-0.6, 0.85, 0.2, 0.88], [2.0, -0.05, -0.2, 0.8], [0.1, -0.55, 1.15, 0.88], [0.2, -0.4, -1.2, 0.88], [1.25, 1.6, 0, 0.72]] }, // two heads together
];
/** a soft-serve drop: how wide it is (0..1) at height t (0 foot, 1 point) */
const DROP = [[0, 0.3], [0.06, 0.8], [0.17, 1], [0.34, 0.92], [0.5, 0.76], [0.68, 0.56], [0.84, 0.33], [0.94, 0.17], [1, 0]];
const drop = (t) => {
  let k = 1;
  while (k < DROP.length - 1 && DROP[k][0] < t) k++;
  const [a, ra] = DROP[k - 1], [b, rb] = DROP[k];
  return ra + ((rb - ra) * (t - a)) / (b - a);
};
/** a twist of soft cream: ridges wind round a drop of height h from y. Also the topiary cone */
const twist = (m, x, y, z, R, h, col, rows, seg, turns, lean = 0) => {
  const ridge = turns ? (th) => Math.abs(Math.sin(th * 0.5)) ** 0.6 : () => 0.7;
  revolve(m, x, y, z, rows, seg, (i, th) => {
    const t = i / (rows - 1), g = ridge(th), tone = mix(mix(col, C.plum, 0.2 * (1 - g)), W, t * 0.34 + g * 0.12);
    return [drop(t) * R * (0.82 + 0.23 * g), t * h + Math.sin(t * 3.1) * lean - (1 - g) * 0.05, t < 0.04 ? mix(tone, C.plum, 0.22) : tone];
  }, turns ? { twist: (i) => (i / (rows - 1)) * turns * TAU } : undefined);
};

export const PROPS = {
  blossom: {
    shadows: [{ x: 0, z: 0, r: 2.7, h: 5 }], solids: [{ x: 0, z: 0, r: 0.42, y0: 0, y1: 4 }],
    build(m, d, v) {
      const col = pick(BLOSSOMS, v), lean = (v * 7 % 1 - 0.5) * 1.1, T = CROWNS[shapeOf(v, 4)];
      const bend = (t) => [lean * t * t * 0.55 + lean * t * 0.45, t * 3.5, Math.sin(t * 3) * 0.1];
      const ring = (t, r) => [...bend(t), r];
      trunk(m, d === 0 ? [[0, -0.35, 0, 0.42], [0, 0.12, 0, 0.34], ring(0.3, 0.27), ring(0.62, 0.22), ring(1, 0.15)] : d === 1 ? [[0, -0.35, 0, 0.42], [0, 0.2, 0, 0.3], ring(0.55, 0.23), ring(1, 0.15)] : [[0, -0.35, 0, 0.38], ring(0.5, 0.26), ring(1, 0.16)], S(d, 9, 6, 4), BARK, { roots: d < 2 ? 3 : 0, flare: 0.9, turn: v * 9 });
      if (d < 2) { // one limb, or two, reaching into the crown
        const [bx, by, bz] = bend(0.58);
        for (const [s, k] of d === 0 ? [[1, 1], [-1, 0.85]] : [[1, 1]]) trunk(m, [[bx, by, bz, 0.16], [bx + s * 0.55, by + 0.55 * k, bz + s * 0.2, 0.11], [bx + s * 1.05, by + 1.3 * k, bz + s * 0.35, 0.06]], S(d, 5, 4), BARK);
      }
      m.set({ sway: 0.5 });
      const at = crown(m, lean, T.y, 0, T.lobes, S(d, 6, 4, 2), col, { hi: 0.46, lo: 0.3 });
      if (d < 2) blossoms(m, at, S(d, 24, 7), S(d, 0.25, 0.34), col, v * 9, S(d, 5, 4));
      m.set({ sway: 0 });
    },
  },
  swirl: { // tall soft-serve poplar
    shadows: [{ x: 0, z: 0, r: 1.3, h: 7 }], solids: [{ x: 0, z: 0, r: 0.4, y0: 0, y1: 6 }],
    build(m, d, v) {
      const col = pick(['#7FDcc0', '#8FE3A8', '#A6E88F', '#FFB0CF'].map(hex), v), kind = shapeOf(v, 3, 89);
      trunk(m, d === 0 ? [[0, -0.35, 0, 0.32], [0, 0.15, 0, 0.25], [0.03, 0.9, 0, 0.2], [0, 2.1, 0, 0.16]] : [[0, -0.35, 0, 0.3], [0, 0.6, 0, 0.21], [0, 2.1, 0, 0.16]], S(d, 8, 6, 4), BARK, { roots: d < 2 ? 3 : 0, flare: 0.8, turn: v * 9 });
      m.set({ sway: 0.4 });
      const rows = S(d, 21, 13, 6), seg = S(d, 18, 12, 7), turns = d < 2 ? (kind === 1 ? 1.3 : 1.6) : 0;
      if (kind === 2) { // two scoops
        twist(m, 0, 1.5, 0, 1.28, 3.3, col, S(d, 14, 8, 4), seg, turns * 0.6);
        twist(m, 0.05, 3.9, 0, 0.98, 3.2, mix(col, W, 0.16), S(d, 14, 8, 4), seg, -turns * 0.6, 0.1);
      } else twist(m, 0, 1.45, 0, kind ? 1.36 : 1.14, kind ? 4.9 : 5.7, col, rows, seg, turns, 0.08);
      if (d < 2) { // little sugar blossoms in the folds
        const top = kind === 2 ? 3.3 : kind ? 4.9 : 5.7, R = kind === 2 ? 1.28 : kind ? 1.36 : 1.14;
        for (let k = 0; k < S(d, 13, 5); k++) {
          const t = 0.1 + (k / S(d, 13, 5)) * 0.62, a = k * 2.4 + v * 9, r = drop(t) * R * 1.02;
          bloom(m, [Math.sin(a) * r, 1.47 + t * top, Math.cos(a) * r], [Math.sin(a), 0.35, Math.cos(a)], S(d, 0.2, 0.28), k & 1 ? CREAM : mix(col, W, 0.6), S(d, 5, 4), C.butter, k);
        }
      }
      m.set({ sway: 0 });
    },
  },
  pine: {
    shadows: [{ x: 0, z: 0, r: 1.7, h: 5 }], solids: [{ x: 0, z: 0, r: 0.4, y0: 0, y1: 5 }],
    build(m, d, v) {
      const col = pick(['#8ACFD9', '#9FC1F2', '#B6B2F5'].map(hex), v), kind = shapeOf(v, 3, 83);
      trunk(m, d === 0 ? [[0, -0.35, 0, 0.3], [0, 0.15, 0, 0.23], [0, 1.2, 0, 0.18]] : [[0, -0.35, 0, 0.26], [0, 1.2, 0, 0.18]], S(d, 7, 5, 4), hex('#9C7A93'), { roots: d < 1 ? 3 : 0, flare: 0.8 });
      const n = d === 2 ? 3 : d === 1 ? 3 : [4, 5, 3][kind], wide = [1.75, 1.45, 1.8][kind], seg = S(d, 18, 12, 7);
      const low = mix(col, C.plum, 0.24), frost = mix(col, W, 0.78);
      for (let k = 0; k < n; k++) {
        const t = k / n, r = wide * (1 - t * 0.7), y = 0.85 + t * 4.25, H = k === n - 1 ? 5.75 - y : 4.6 / n + 0.55;
        // every skirt ends in soft boughs that dip and reach out
        const tip = (s) => (d < 2 && seg % 3 === 0 ? [1.04, 0.93, 0.8][s % 3 === 0 ? 0 : s % 3 === 1 ? 1 : 1] : 1);
        const prof = d === 2 ? [[r * 0.3, y + 0.3, low], [r, y, col], [0, y + H, W]] : [[r * 0.3, y + 0.34, low], [r, y, mix(col, W, 0.3)], [r * 0.6, y + H * 0.42, mix(col, W, 0.12)], [0, y + H, frost]];
        revolve(m, 0, 0, 0, prof.length, seg, (i, th, s) => {
          const [R, h, c] = prof[i], q = i === 1 ? tip(s) : 1;
          return [R * q, h - (i === 1 ? (q - 0.8) * 0.9 : 0) + (i === 1 ? 0.12 : 0), c];
        }, { twist: () => k * 0.55 });
        if (d === 0 && k < n - 1) for (let j = 0; j < 3; j++) { // snow-sugar baubles on the bough tips
          const a = (j / 3) * TAU + k * 1.9 + v * 7;
          dot(m, [Math.sin(a) * r * 0.86, y + 0.1, Math.cos(a) * r * 0.86], [Math.sin(a), -0.1, Math.cos(a)], 0.11, j === 1 ? GOLD : CREAM, 5, 0.9);
        }
      }
      if (d === 0) { m.color(GOLD, 0.45).extrude(starOutline(0.24, 0.12), 0.1, 0, 5.82, 0); m.color(GOLD, 0); }
    },
  },
  palm: {
    shadows: [{ x: 0, z: 0, r: 2.1, h: 6 }], solids: [{ x: 0, z: 0, r: 0.35, y0: 0, y1: 4 }],
    build(m, d, v) {
      const L = 0.9 + v, kind = shapeOf(v, 3, 79), wood = hex('#D9A98C');
      const at = (t) => [L * t ** 1.7, -0.35 + 5.35 * t, Math.sin(t * Math.PI) * (v - 0.5) * 0.35];
      const n = S(d, 7, 3, 2), rings = [];
      for (let k = 0; k < n; k++) { // a trunk of stacked collars
        const t0 = k / n, t1 = (k + 1) / n, r = 0.3 - 0.13 * t0;
        const tone = mix(mix(wood, C.plum, 0.16 * (1 - t0)), W, t0 * 0.2);
        rings.push({ p: at(t0), rx: r * (k ? 1.16 : 1.5), col: mix(tone, W, 0.16) }, { p: at(t1 - (d ? 0 : 0.012)), rx: r * 0.86, col: mix(tone, C.plum, 0.14) });
      }
      m.loft(rings, S(d, 8, 5, 4), { capA: false, capB: false });
      m.set({ sway: 0.8 });
      const top = at(1), a0 = v * 6;
      const frond = (a, len, rise, fall, width, col) => {
        const J = len < 2 ? 4 : S(d, 6, 4, 3), pts = [], wid = [];
        for (let j = 0; j < J; j++) {
          const t = j / (J - 1), r = len * t;
          pts.push([top[0] + Math.cos(a) * r, top[1] + 0.08 + rise * Math.sin(t * Math.PI * 0.82) - fall * t * t * t, top[2] + Math.sin(a) * r]);
          const saw = d === 0 ? (j % 2 ? 1.18 : 0.74) : 1; // leaflets
          wid.push(j === J - 1 ? 0 : j === 0 ? 0.07 : width * Math.sin(Math.PI * (t * 0.82 + 0.12)) * saw);
        }
        blade(m, pts, wid, col, { up: d < 2 ? 0.42 : 0.1, under: mix(col, C.plum, 0.2), mid: mix(col, C.butter, 0.45) });
      };
      const green = hex('#5FD3A5'), lime = hex('#9BE89E'), G = S(d, 1, 1, 1);
      if (d === 2) for (let k = 0; k < 5; k++) { // far off: five arched diamonds
        const a = a0 + (k / 5) * TAU, cs = Math.cos(a), sn = Math.sin(a), P = (r, y, w) => [top[0] + cs * r - sn * w, top[1] + y, top[2] + sn * r + cs * w];
        flat2(m, [P(0, 0.1, 0), P(1.7, 0.75, 0.62), P(2.85, -0.45, 0), P(1.7, 0.75, -0.62)], k & 1 ? green : lime);
      }
      else {
        const big = S(d, kind === 1 ? 6 : 8, 6);
        for (let k = 0; k < big; k++) frond(a0 + (k / big) * TAU + rnd(k, v) * 0.25, (kind === 2 ? 3.15 : 2.85) + rnd(v, k) * 0.35, kind === 2 ? 1.0 : 0.85, kind === 1 ? 1.1 : 1.55 + rnd(k, 3) * 0.3, 0.55 * G, k & 1 ? green : hex('#86E3A8'));
        if (d === 0) for (let k = 0; k < (kind === 1 ? 4 : 3); k++) frond(a0 + 0.5 + (k / (kind === 1 ? 4 : 3)) * TAU, 1.75, 1.35, 0.45, 0.34, lime);
        for (let k = 0; k < S(d, 3, 2); k++) { // coconuts, sweet pink ones
          const a = a0 + k * 2.1 + 0.4;
          m.set({ gloss: 0.6 }).color(k === 1 ? C.butter : PINK).ball(top[0] + Math.cos(a) * 0.26, top[1] - 0.2, top[2] + Math.sin(a) * 0.26, 0.22, 0.24, 0.22, S(d, 6, 5), S(d, 4, 3), (cp) => mix(k === 1 ? C.butter : PINK, cp > 0 ? W : C.plum, Math.abs(cp) * 0.25));
          m.set({ gloss: 0 });
        }
        m.color(LEAF).ball(top[0], top[1] + 0.05, top[2], 0.28, 0.24, 0.28, S(d, 7, 5), S(d, 4, 3));
      }
      m.set({ sway: 0 });
    },
  },
  bouncer: { // giant trampoline mushroom
    shadows: [{ x: 0, z: 0, r: 2.1, h: 2 }], solids: [{ x: 0, z: 0, r: 2.05, y0: 0, y1: 1.75, bounce: 1 }],
    build(m, d, v) {
      const col = pick(['#FF7FB0', '#A98BFF', '#4FC9E8', '#FF9A72'].map(hex), v), g = S(d, 28, 18, 10);
      const stem = mix(CREAM, col, 0.12), low = mix(stem, C.plum, 0.14), deep = mix(col, C.plum, 0.24), hi = mix(col, W, 0.28), pale = mix(col, CREAM, 0.6);
      turned(m, 0, 0, 0, d === 2 ? [[0.95, -0.3, low], [0.7, 0.7, stem], [1.2, 1.4, stem]] : [[1.22, -0.3, low], [1.02, 0.04, low], [0.72, 0.42, stem], [0.66, 0.9, stem], [0.8, 1.2, stem], [1.2, 1.42, W]], S(d, 16, 10, 8));
      // gills, striped, under the rim
      const gills = [[0.75, 1.45], [1.45, 1.12], [1.96, 1.02]];
      revolve(m, 0, 0, 0, gills.length, S(d, 28, 18, 10), (i, th, s) => [gills[i][0], gills[i][1], i === 0 ? mix(pale, C.plum, 0.12) : s & 1 ? pale : mix(col, CREAM, 0.34)]);
      m.set({ gloss: 0.6 });
      const cap = d === 2 ? [[1.95, 1.02, deep], [2.16, 1.25, col], [1.7, 1.66, col], [0, 1.78, hi]]
        : d === 1 ? [[1.95, 1.02, deep], [2.17, 1.16, deep], [2.14, 1.38, col], [1.7, 1.66, col], [1.05, 1.76, col], [1.05, 1.76, CREAM], [0.85, 1.768, CREAM], [0.85, 1.768, hi], [0, 1.775, hi]]
          : [[1.95, 1.02, deep], [2.12, 1.08, deep], [2.19, 1.24, deep], [2.14, 1.38, col], [1.96, 1.54, col], [1.66, 1.67, col], [1.08, 1.757, col], [1.08, 1.757, CREAM], [0.86, 1.766, CREAM], [0.86, 1.766, hi], [0.4, 1.775, hi], [0, 1.778, hi]];
      turned(m, 0, 0, 0, cap, g);
      if (d < 2) { // soft spots on the shoulder, one in the middle to aim at
        for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + v * 5; dot(m, [Math.cos(a) * 1.52, 1.705, Math.sin(a) * 1.52], [Math.cos(a) * 0.22, 1, Math.sin(a) * 0.22], k & 1 ? 0.2 : 0.29, W, S(d, 9, 6), 0.14); }
        const was = m.emissive; m.emissive = 0.25; dot(m, [0, 1.76, 0], [0, 1, 0], 0.34, CREAM, S(d, 10, 7), 0.1); m.emissive = was;
      }
      m.set({ gloss: 0 });
      if (d === 0) {
        for (let k = 0; k < 20; k++) { const a = (k / 20) * TAU; dot(m, [Math.sin(a) * 2.17, 1.25, Math.cos(a) * 2.17], [Math.sin(a), 0.1, Math.cos(a)], 0.085, k & 1 ? CREAM : C.butter, 5, 0.8); }
        for (let k = 0; k < 6; k++) { const a = k * 1.13 + v * 9, r = 1.25 + (k % 3) * 0.22; bloom(m, [Math.cos(a) * r, 0.16, Math.sin(a) * r], [Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3], 0.19, pick(BLOSSOMS, (k * 0.37 + v) % 1)); }
        for (let k = 0; k < 9; k++) { const a = k * 0.8 + v * 7, r = 1.12 + (k % 2) * 0.2, x = Math.cos(a) * r, z = Math.sin(a) * r; flat2(m, [[x - 0.09, -0.05, z], [x + 0.09, -0.05, z], [x + Math.cos(a) * 0.2, 0.36 + (k % 3) * 0.1, z + Math.sin(a) * 0.2]], LEAF, mix(LEAF, W, 0.3)); }
      }
    },
  },
  glowshroom: {
    shadows: [{ x: 0, z: 0, r: 0.7, h: 0.6, k: 0.4 }], solids: [],
    build(m, d, v) {
      if (d === 2) return;
      const col = pick(['#7FF0E0', '#C9A2FF', '#FF9FD0'].map(hex), v), kind = shapeOf(v, 3, 73);
      for (let k = 0; k < 3; k++) {
        const a = k * 2.2 + v * 6, x = Math.cos(a) * 0.45 * (k ? 1 : 0), z = Math.sin(a) * 0.45 * (k ? 1 : 0), h = (kind === 1 ? 1.15 : 0.9) - k * (kind === 1 ? 0.36 : 0.22);
        const R = (kind === 2 ? 0.4 : 0.34) - k * 0.05, lean = k ? 0.1 : 0;
        const tx = x + Math.cos(a) * lean, tz = z + Math.sin(a) * lean;
        m.color(CREAM, 0.2).tube([[x, -0.1, z], [x, h * 0.45, z], [tx, h - 0.08, tz]], 0.1, S(d, 6, 4), 0.06);
        const bell = kind === 1 ? 1.3 : kind === 2 ? 0.7 : 1;
        const pale = mix(col, W, 0.55);
        const prof = d === 0 ? [[0.05, -0.1, W], [R, -0.12, pale], [R * 1.04, -0.04, col], [R * 0.8, 0.14 * bell, col], [R * 0.44, 0.26 * bell, mix(col, W, 0.2)], [0, 0.3 * bell, mix(col, W, 0.4)]]
          : [[0.05, -0.1, W], [R, -0.12, pale], [R * 0.86, 0.1 * bell, col], [0, 0.3 * bell, mix(col, W, 0.3)]];
        const was = m.emissive; m.emissive = 0.8;
        turned(m, tx, h, tz, prof, S(d, 12, 8));
        m.emissive = 1;
        if (d === 0) for (let q = 0; q < 3; q++) { const b = q * 2.1 + k; dot(m, [tx + Math.sin(b) * R * 0.66, h + 0.19 * bell, tz + Math.cos(b) * R * 0.66], [Math.sin(b) * 0.6, 0.8, Math.cos(b) * 0.6], 0.05, W, 5, 0.3); }
        m.emissive = was;
      }
    },
  },
  bigshroom: { // Whisperwood canopy
    shadows: [{ x: 0, z: 0, r: 3.6, h: 9 }], solids: [{ x: 0, z: 0, r: 0.85, y0: 0, y1: 6.5 }],
    build(m, d, v) {
      const col = pick(['#66D9C4', '#B08CFF', '#FF8FC0', '#6FB9FF'].map(hex), v), b = 0.5 + v * 0.7, kind = shapeOf(v, 3, 71);
      const stem = mix(CREAM, col, 0.16);
      trunk(m, d === 0 ? [[0, -0.5, 0, 1.0], [0.02, 0.5, 0, 0.88], [b * 0.22, 2, 0.05, 0.78], [b * 0.55, 3.8, 0.08, 0.66], [b * 0.85, 5.6, 0.03, 0.55], [b, 7.3, 0, 0.52]] : d === 1 ? [[0, -0.5, 0, 1.0], [0.05, 0.6, 0, 0.86], [b * 0.4, 3.2, 0, 0.7], [b, 7.3, 0, 0.52]] : [[0, -0.5, 0, 0.95], [b * 0.4, 3.2, 0, 0.7], [b, 7.3, 0, 0.5]], S(d, 11, 7, 5), stem, { roots: d < 2 ? 4 : 0, flare: 0.55, turn: v * 9 });
      // [radius, height] from the underside of the rim up to the crown: a dome, a flat parasol, a tall bell
      const CAP = [
        [[3.72, 6.42], [4.0, 6.72], [3.55, 7.5], [2.45, 8.45], [1.15, 9.0], [0, 9.12]],
        [[3.85, 6.7], [4.15, 7.05], [3.6, 7.45], [2.4, 7.95], [1.15, 8.3], [0, 8.42]],
        [[3.45, 6.25], [3.7, 6.62], [3.0, 7.7], [2.1, 8.75], [1.0, 9.35], [0, 9.55]],
      ][kind];
      const prof = d === 2 ? [CAP[0], CAP[1], CAP[3], CAP[5]] : d === 1 ? [CAP[0], CAP[1], CAP[2], CAP[3], CAP[4], CAP[5]] : CAP;
      const wave = (i, th) => (i < 2 ? 1 : 0), seg = S(d, 28, 16, 10), deep = mix(col, C.plum, 0.22);
      m.set({ gloss: 0.35 });
      revolve(m, b, 0, 0, prof.length, seg, (i, th, s) => {
        const w = d < 2 ? wave(i, th) * Math.sin(th * 7) : 0, k = i / (prof.length - 1);
        return [prof[i][0] * (1 + w * 0.035), prof[i][1] + w * 0.13, i === 0 ? deep : mix(col, W, Math.max(0, k - 0.3) * 0.45)];
      });
      m.set({ gloss: 0 });
      // the gills glow softly: children walk under them
      const rim = CAP[0], was = m.emissive; m.emissive = 0.35;
      const under = d === 2 ? [[0.45, 7.15], rim] : [[0.45, 7.15], [2.0, 6.95], rim];
      revolve(m, b, 0, 0, under.length, S(d, 36, 16, 10), (i, th, s) => [under[i][0], under[i][1], d < 2 && s & 1 && i ? mix(col, W, 0.25) : mix(col, CREAM, 0.68)]);
      m.emissive = was;
      if (d < 2) { // round spots lying on the cap, and little lanterns of dew under the rim
        const on = (a, r) => { // the point of the cap r metres out
          for (let k = 1; k < CAP.length; k++) if (r >= CAP[k][0]) {
            const [r0, y0] = CAP[k - 1], [r1, y1] = CAP[k], t = (r - r1) / (r0 - r1), y = y1 + (y0 - y1) * t, sl = (y0 - y1) / (r0 - r1);
            return [[b + Math.sin(a) * r, y, Math.cos(a) * r], [-Math.sin(a) * sl, 1, -Math.cos(a) * sl]];
          }
          return [[b, CAP[5][1], 0], [0, 1, 0]];
        };
        m.emissive = 0.55;
        for (let k = 0; k < 11; k++) { const [p, n] = on(k * 2.4 + v * 5, k === 0 ? 0 : k % 3 === 0 ? 1.55 : 2.85); dot(m, p, n, k === 0 ? 0.55 : k % 3 === 0 ? 0.34 : 0.44, W, S(d, 9, 6), 0.16); }
        m.emissive = 1;
        if (d === 0) for (let k = 0; k < 8; k++) { // hanging drops
          const a = (k / 8) * TAU + v * 9, x = b + Math.sin(a) * 3.1, z = Math.cos(a) * 3.1, y = rim[1] - 0.45 - (k % 3) * 0.28;
          flat2(m, [[x - 0.015, y, z], [x + 0.015, y, z], [x + 0.015, rim[1] + 0.1, z], [x - 0.015, rim[1] + 0.1, z]], mix(CREAM, col, 0.5));
          const tone = mix(col, W, 0.45);
          turned(m, x, y, z, [[0, -0.16, tone], [0.12, -0.03, tone], [0, 0.13, W]], 6);
        }
        m.emissive = was;
      }
      if (d === 0) for (const [a, r, h] of [[v * 9, 1.15, 0.85], [v * 9 + 2.6, 1.3, 0.55]]) { // two little ones at its feet
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        m.color(CREAM).tube([[x, -0.2, z], [x, h, z]], 0.13, 5, 0.09);
        turned(m, x, h, z, [[0.08, -0.04, CREAM], [0.4, -0.08, mix(col, CREAM, 0.6)], [0.34, 0.12, col], [0, 0.3, mix(col, W, 0.3)]], 10);
      }
    },
  },
  topiary: {
    shadows: [{ x: 0, z: 0, r: 0.9, h: 2 }], solids: [{ x: 0, z: 0, r: 0.55, y0: 0, y1: 2 }],
    build(m, d, v) {
      const tone = pick(HOUSE, v)[1], kind = shapeOf(v, 4, 11), dk = mix(tone, C.plum, 0.18);
      turned(m, 0, 0, 0, d === 2 ? [[0.4, -0.1, dk], [0.6, 0.66, tone], [0, 0.7, BARK]]
        : d === 1 ? [[0.4, -0.1, dk], [0.53, 0.55, tone], [0.64, 0.68, CREAM], [0, 0.7, BARK]]
          : [[0.36, -0.1, dk], [0.45, 0.03, dk], [0.42, 0.09, tone], [0.54, 0.52, tone], [0.64, 0.56, CREAM], [0.66, 0.68, CREAM], [0.6, 0.74, CREAM], [0.5, 0.7, BARK], [0, 0.73, BARK]], S(d, 18, 8, 6));
      m.color(BARK).tube([[0, 0.6, 0], [0, 1.25, 0]], 0.09, S(d, 5, 4, 3));
      m.set({ sway: 0.2 });
      let at = null;
      const f = S(d, 5, 3, 2), leaf = { hi: 0.5, lo: 0.34, soft: 0.04 };
      if (kind === 0) at = crown(m, 0, 1.55, 0, [[0, 0, 0, 0.68, 1], [0, 0.78, 0, 0.42, 1]], f, LEAF, leaf);
      else if (kind === 1) at = crown(m, 0, 1.62, 0, [[0, -0.1, 0, 0.46, 1], [-0.37, 0.2, 0, 0.46, 1], [0.37, 0.2, 0, 0.46, 1], [0, -0.45, 0, 0.3, 1]], f, mix(LEAF, C.sky, 0.25), leaf);
      else if (kind === 3) at = crown(m, 0, 1.48, 0, [[0, -0.1, 0, 0.64, 0.9], [0, 0.55, 0, 0.45, 0.9], [0, 1.08, 0, 0.3, 0.9]], f, mix(LEAF, hex('#A6E88F'), 0.5), leaf);
      else twist(m, 0, 0.98, 0, 0.68, 1.7, LEAF, S(d, 14, 7, 5), S(d, 16, 9, 6), d < 2 ? 1.4 : 0);
      if (d === 0) {
        if (at) blossoms(m, at, 16, 0.13, pick(BLOSSOMS, (v * 5) % 1), v * 9, 5, -0.6);
        else for (let k = 0; k < 16; k++) { const t = 0.08 + k * 0.047, a = k * 2.4, r = drop(t) * 0.68; bloom(m, [Math.sin(a) * r, 0.98 + t * 1.7, Math.cos(a) * r], [Math.sin(a), 0.3, Math.cos(a)], 0.12, pick(BLOSSOMS, (k * 0.29 + v) % 1)); }
        m.set({ sway: 0 });
        bowShape(m, 0, 0.95, 0.12, 0.3, C.rose, 1);
        m.color(GOLD, 0.2).extrude(heartOutline(0.13, 14), 0.06, 0, 0.3, 0.55);
      }
      m.set({ sway: 0 });
    },
  },
  house, boutique, // the homes round the plaza: homes.js
  wishfountain, // the big one in the plaza
  fountain: {
    shadows: [{ x: 0, z: 0, r: 4.2, h: 2.5, solid: 1 }],
    solids: [{ x: 0, z: 0, r: 4.1, y0: 0, y1: 0.75 }, { x: 0, z: 0, r: 1.0, y0: 0, y1: 4.6 }],
    build(m, d) {
      const g = S(d, 36, 20, 12), water = hex('#8FE0F5'), pale = mix(water, W, 0.55), blush = hex('#FFD3E4'), shade = mix(CREAM, C.lilac, 0.3), pink = mix(blush, C.rose, 0.3);
      const pool = d === 2 ? [[4.3, -0.3, shade], [4.3, 0.78, CREAM], [3.75, 0.72, CREAM], [3.7, 0.5, shade]]
        : [[4.34, -0.3, shade], [4.14, 0.08, shade], [4.08, 0.46, CREAM], [4.3, 0.6, blush], [4.32, 0.74, CREAM], [4.12, 0.84, CREAM], [3.86, 0.78, CREAM], [3.74, 0.66, shade], [3.7, 0.48, shade]];
      turned(m, 0, 0, 0, pool, g);
      const sheet = (prof, seg) => { m.set({ gloss: 1, sparkle: 0.8 }); const was = m.emissive; m.emissive = 0.15; turned(m, 0, 0, 0, prof, seg); m.emissive = was; m.set({ gloss: 0, sparkle: 0 }); };
      sheet(d ? [[3.72, 0.5, water], [0, 0.53, water]] : [[3.72, 0.5, water], [3.0, 0.505, water], [2.75, 0.51, pale], [2.5, 0.515, water], [1.6, 0.52, pale], [0, 0.53, water]], g);
      turned(m, 0, 0.2, 0, d === 2 ? [[1, 0, pink], [0.45, 1.7, blush]] : [[1.06, 0, shade], [0.62, 0.3, CREAM], [0.44, 0.9, blush], [0.58, 1.25, CREAM], [0.4, 1.7, blush]], S(d, 16, 10, 6));
      // the middle basin, with a scalloped lip
      const dish = d === 2 ? [[0.45, 1.85, pink], [2.1, 2.4, blush], [1.75, 2.4, blush]] : [[0.4, 1.83, pink], [1.2, 1.92, pink], [1.85, 2.16, blush], [2.12, 2.38, blush], [2.13, 2.5, CREAM], [1.98, 2.55, CREAM], [1.8, 2.43, CREAM]];
      revolve(m, 0, 0, 0, dish.length, S(d, 36, 20, 10), (i, th, s) => { const q = d < 2 && i >= 2 ? (s % 2 ? 0.955 : 1.03) : 1; return [dish[i][0] * q, dish[i][1], dish[i][2]]; });
      sheet([[1.86, 2.44, water], [0, 2.47, pale]], S(d, 20, 14, 8));
      turned(m, 0, 0, 0, d === 2 ? [[0.4, 2.4, CREAM], [0.3, 3.4, blush], [0.95, 3.82, CREAM]] : [[0.46, 2.42, CREAM], [0.22, 2.75, CREAM], [0.3, 3.2, blush], [0.2, 3.35, CREAM], [0.6, 3.55, blush], [0.96, 3.76, blush], [0.98, 3.86, CREAM], [0.8, 3.84, CREAM]], S(d, 20, 12, 8));
      sheet([[0.84, 3.79, water], [0, 3.8, pale]], S(d, 16, 10, 6));
      m.color(CREAM).tube([[0, 3.75, 0], [0, 4.35, 0]], 0.12, S(d, 8, 5, 4));
      m.set({ gloss: 1 }).color(GOLD, 0.25).extrude(heartOutline(0.62, S(d, 24, 14, 8)), 0.3, 0, 4.85, 0).set({ gloss: 0 });
      if (d < 2) {
        const fall = (n, r0, y0, r1, y1, up, turn) => {
          for (let k = 0; k < n; k++) {
            const a = (k / n) * TAU + turn, sn = Math.sin(a), cs = Math.cos(a), mid = (r0 + r1) / 2;
            const pts = d ? [[r0, y0], [mid + 0.1, y0 + up], [r1, y1]] : [[r0, y0], [r0 + (r1 - r0) * 0.35, y0 + up], [r0 + (r1 - r0) * 0.72, y0 + up * 0.35], [r1, y1]];
            m.set({ gloss: 1, sparkle: 1 }).color(pale, 0.4).tube(pts.map(([r, y]) => [sn * r, y, cs * r]), 0.05, S(d, 5, 3), 0.08);
            m.set({ gloss: 0, sparkle: 0 });
            if (d === 0) dot(m, [sn * r1, y1 + 0.02, cs * r1], [0, 1, 0], 0.22, mix(pale, W, 0.5), 8, 0.2);
          }
        };
        fall(S(d, 8, 6), 2.0, 2.52, 2.95, 0.52, 0.22, 0.2);
        fall(S(d, 6, 4), 0.9, 3.86, 1.45, 2.47, 0.28, 0.6);
        for (let k = 0; k < S(d, 24, 12); k++) { const a = (k / S(d, 24, 12)) * TAU; dot(m, [Math.sin(a) * 4.3, 0.63, Math.cos(a) * 4.3], [Math.sin(a), 0.25, Math.cos(a)], S(d, 0.17, 0.24), k & 1 ? W : C.blush, S(d, 8, 5), 0.7); }
      }
      if (d === 0) for (let k = 0; k < 5; k++) { // lily pads and water flowers
        const a = k * 1.35 + 0.7, r = 2.5 + (k % 2) * 0.65, x = Math.sin(a) * r, z = Math.cos(a) * r;
        dot(m, [x, 0.535, z], [0, 1, 0], 0.36, LEAF, 10, 0.05);
        bloom(m, [x + 0.08, 0.6, z], [0, 1, 0], 0.2, k & 1 ? C.blush : W, 6);
      }
    },
  },
  lamp: {
    shadows: [{ x: 0, z: 0, r: 0.35, h: 3, k: 0.4 }], solids: [{ x: 0, z: 0, r: 0.22, y0: 0, y1: 3 }], lamp: 3.35,
    build(m, d) {
      const col = C.lilac, dk = mix(col, C.plum, 0.22), hi = mix(col, W, 0.3);
      turned(m, 0, 0, 0, d === 2 ? [[0.28, -0.2, dk], [0.07, 0.45, col], [0.06, 3, col]]
        : d === 1 ? [[0.34, -0.2, dk], [0.24, 0.16, col], [0.09, 0.5, col], [0.065, 2.8, hi], [0.18, 3.0, col]]
          : [[0.36, -0.2, dk], [0.34, 0.06, dk], [0.24, 0.13, hi], [0.22, 0.28, col], [0.1, 0.46, col], [0.075, 1.55, col], [0.13, 1.64, hi], [0.072, 1.74, col], [0.062, 2.84, hi], [0.19, 2.96, col], [0.12, 3.02, col]], S(d, 10, 6, 4));
      const glow = hex('#FFEFB8'), was = m.emissive; m.emissive = 1;
      turned(m, 0, 0, 0, d === 2 ? [[0.14, 3.0, glow], [0.36, 3.3, glow], [0.14, 3.62, glow]] : [[0.13, 3.0, hex('#FFD98F')], [0.3, 3.1, glow], [0.37, 3.32, mix(glow, W, 0.4)], [0.29, 3.53, glow], [0.15, 3.62, glow]], S(d, 12, 8, 6));
      m.emissive = was;
      const roof = C.rose;
      turned(m, 0, 0, 0, d === 2 ? [[0.5, 3.56, roof], [0, 3.98, mix(roof, W, 0.3)]] : [[0.2, 3.56, mix(roof, C.plum, 0.2)], [0.52, 3.56, mix(roof, C.plum, 0.2)], [0.5, 3.64, roof], [0.3, 3.74, roof], [0.13, 3.9, mix(roof, W, 0.2)], [0, 3.96, mix(roof, W, 0.3)]], S(d, 12, 8, 6));
      if (d < 2) m.set({ gloss: 1 }).color(GOLD, 0.3).ball(0, 4.03, 0, 0.085, 0.085, 0.085, S(d, 7, 5), S(d, 5, 4)).set({ gloss: 0 });
      if (d === 0) {
        for (let k = 0; k < 4; k++) { // the little cage round the glass
          const a = (k / 4) * TAU + 0.4, p = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
          m.color(col).tube([p(0.16, 3.0), p(0.385, 3.2), p(0.39, 3.42), p(0.2, 3.6)], 0.024, 3);
          dot(m, p(0.47, 3.56), [Math.sin(a), -0.6, Math.cos(a)], 0.055, GOLD, 5, 0.9);
        }
        bowShape(m, 0, 2.72, 0.1, 0.3, C.blush, 2);
      }
    },
  },
  bench: {
    shadows: [{ x: 0, z: 0, r: 0.9, h: 0.6, k: 0.45 }], solids: [{ x: 0, z: 0, hx: 1, hz: 0.35, y0: 0, y1: 0.55 }],
    build(m, d, v) {
      if (d === 2) return;
      const c = pick(HOUSE, v)[1], c2 = mix(c, W, 0.24), leg = mix(CREAM, C.lilac, 0.22);
      if (d === 1) { board(m, 0, 0.42, 0, 2.1, 0.13, 0.68, c); board(m, 0, 0.7, -0.33, 2.1, 0.5, 0.11, c2); }
      else {
        for (let k = 0; k < 3; k++) board(m, 0, 0.43, -0.23 + k * 0.23, 2.04, 0.11, 0.2, k & 1 ? c2 : c, 0.045);
        board(m, 0, 0.7, -0.33, 2.04, 0.17, 0.09, c, 0.04); board(m, 0, 0.98, -0.37, 2.04, 0.22, 0.09, c2, 0.05);
      }
      for (const s of [-1, 1]) {
        const x = s * 1.0;
        m.color(leg);
        if (d === 1) { rbox(m, x * 0.92, -0.1, 0, 0.17, 0.62, 0.56, { seg: 8, bevel: 0.03 }); rbox(m, x * 0.92, 0.4, -0.34, 0.15, 0.82, 0.14, { seg: 8, bevel: 0.04 }); continue; }
        m.tube([[x, -0.12, 0.36], [x, 0.14, 0.27], [x, 0.42, 0.3], [x, 0.68, 0.34], [x, 0.78, 0.22], [x, 0.72, -0.02], [x, 0.74, -0.34]], 0.065, 6); // a curled arm
        m.color(leg).tube([[x, -0.12, -0.46], [x, 0.42, -0.31], [x, 1.22, -0.39]], 0.075, 6);
        m.color(leg).tube([[x, 0.36, 0.26], [x, 0.38, -0.3]], 0.05, 4);
        m.set({ gloss: 1 }).color(GOLD, 0.2).ball(x, 1.29, -0.39, 0.1, 0.1, 0.1, 8, 5).set({ gloss: 0 });
        dot(m, [x + s * 0.06, 0.68, 0.27], [s, 0, 0], 0.09, C.rose, 7, 0.5);
      }
      if (d === 0) {
        m.color(CREAM, 0.1).extrude(heartOutline(0.21, 16), 0.14, 0, 0.99, -0.36);
        for (const s of [-1, 1]) bloom(m, [s * 0.62, 1.09, -0.315], [0, 0, 1], 0.1, s > 0 ? C.butter : C.blush);
        m.color(pick(HOUSE, (v + 0.4) % 1)[0]).ball(0.62, 0.62, -0.1, 0.27, 0.11, 0.2, 10, 6); // a cushion left behind
      }
    },
  },
  fence: {
    shadows: [{ x: 0, z: 0, r: 1.2, h: 0.7, k: 0.3 }], solids: [{ x: 0, z: 0, hx: 1.5, hz: 0.12, y0: 0, y1: 0.95 }],
    build(m, d) {
      if (d === 2) return;
      const wood = hex('#FFF4FA'), dk = mix(wood, C.lilac, 0.35);
      for (const y of [0.32, 0.68]) { if (d) m.color(wood).tube([[-1.5, y, 0], [1.5, y, 0]], 0.06, 3); else board(m, 0, y - 0.05, 0, 3.0, 0.1, 0.075, wood, 0.028); }
      for (const x of [-1, 0, 1]) {
        if (d) { m.color(wood).cyl(x, -0.4, 0, 0.1, 1.45, 4); continue; }
        turned(m, x, 0, 0, [[0.11, -0.4, dk], [0.095, 0.9, wood], [0.14, 0.93, C.blush], [0.135, 1.03, C.blush], [0.075, 1.12, mix(C.blush, W, 0.3)], [0, 1.14, mix(C.blush, W, 0.5)]], 8);
      }
      for (const x of [-1.3, -0.5, 0.5, 1.3]) { // round-headed pickets
        m.color(wood);
        if (d) m.quad([x - 0.09, -0.05, 0.05], [x + 0.09, -0.05, 0.05], [x + 0.09, 0.8, 0.05], [x - 0.09, 0.8, 0.05], true);
        else m.extrude([[-0.09, -0.05], [0.09, -0.05], [0.09, 0.66], [0.055, 0.78], [0, 0.82], [-0.055, 0.78], [-0.09, 0.66]], 0.05, x, 0, 0.055);
      }
      if (d === 0) for (const x of [-0.5, 0.5]) { m.color(C.rose, 0.1).extrude(heartOutline(0.07, 10), 0.02, x, 0.5, 0.09); }
    },
  },
  ...FARM_PROPS, // the walk-in barn and the rest of the farm: farm.js
  bale: {
    shadows: [{ x: 0, z: 0, r: 0.95, h: 1 }], solids: [{ x: 0, z: 0, r: 0.9, y0: 0, y1: 1.15 }],
    build(m, d, v) {
      const a = hex('#FFE28F'), b = hex('#F6C76A'), top = hex('#FFF0B4');
      const prof = d === 2 ? [[0.86, -0.1, b], [1.0, 0.55, a], [0.8, 1.17, a], [0, 1.18, top]]
        : d === 1 ? [[0.84, -0.1, b], [1.0, 0.25, a], [1.0, 0.9, a], [0.82, 1.16, top], [0.42, 1.18, b], [0, 1.19, top]]
          : [[0.82, -0.1, b], [0.97, 0.1, b], [1.02, 0.5, a], [1.0, 0.95, a], [0.86, 1.15, top], [0.66, 1.19, top], [0.62, 1.16, b], [0.4, 1.19, top], [0.36, 1.16, b], [0.13, 1.2, top], [0, 1.18, b]];
      revolve(m, 0, 0, 0, prof.length, S(d, 16, 9, 7), (i, th, s) => [prof[i][0] * (d < 2 && i < 4 ? 1 + 0.022 * ((s & 1) * 2 - 1) : 1), prof[i][1], d < 2 && s & 1 && i < 4 ? mix(prof[i][2], W, 0.2) : prof[i][2]]);
      if (d === 2) return;
      for (const y of d ? [0.52] : [0.3, 0.76]) turned(m, 0, 0, 0, [[1.0, y - 0.03, mix(C.rose, C.plum, 0.15)], [1.06, y + 0.04, C.rose], [1.0, y + 0.11, mix(C.rose, W, 0.2)]], S(d, 16, 9));
      if (d === 0) for (let k = 0; k < 14; k++) { // loose straws
        const q = k * 2.4 + v * 9, r = 0.55 + (k % 3) * 0.2, x = Math.cos(q) * r, z = Math.sin(q) * r, y = k < 9 ? 1.13 : 0.06, R = k < 9 ? r : r + 0.45;
        const X = Math.cos(q) * R, Z = Math.sin(q) * R;
        flat2(m, [[X - 0.03, y, Z], [X + 0.03, y, Z], [X + Math.cos(q * 3) * 0.22, y + 0.22, Z + Math.sin(q * 3) * 0.22]], k & 1 ? b : top);
      }
    },
  },
  palace: {
    shadows: [{ x: 0, z: -9, r: 9, h: 16, solid: 1 }, { x: -19, z: 8, r: 3.4, h: 16, solid: 1 }, { x: 19, z: 8, r: 3.4, h: 16, solid: 1 }, { x: -17, z: -16, r: 3.4, h: 16, solid: 1 }, { x: 17, z: -16, r: 3.4, h: 16, solid: 1 }],
    solids: [
      { x: 0, z: -10, r: 8.6, y0: 0, y1: 16 }, { x: 0, z: -1.6, hx: 2.6, hz: 1.4, y0: 0, y1: 0.8 },
      { x: -19, z: 8, r: 3.4, y0: 0, y1: 17 }, { x: 19, z: 8, r: 3.4, y0: 0, y1: 17 }, { x: -17, z: -16, r: 3.2, y0: 0, y1: 20 }, { x: 17, z: -16, r: 3.2, y0: 0, y1: 20 },
      { x: -11.5, z: 8.5, hx: 5, hz: 0.8, y0: 0, y1: 5 }, { x: 11.5, z: 8.5, hx: 5, hz: 0.8, y0: 0, y1: 5 },
      { x: -18.4, z: -4, hx: 0.8, hz: 10, y0: 0, y1: 5 }, { x: 18.4, z: -4, hx: 0.8, hz: 10, y0: 0, y1: 5 },
      { x: -6, z: 8.5, r: 1.6, y0: 0, y1: 9 }, { x: 6, z: 8.5, r: 1.6, y0: 0, y1: 9 },
    ],
    build(m, d) {
      const wall = hex('#FFE9F3'), g = S(d, 28, 18, 10);
      m.ao = null;
      // the keep: a tiered cake
      m.color(wall).lathe(0, -1, -10, [[0, 9.2], [1, 8.6], [8, 8.2], [8.6, 9], [9.4, 9], [9.5, 6.4], [14, 6.1], [14.6, 6.8], [15.3, 6.8], [15.4, 4.3], [20, 4.1], [20.6, 4.8], [21.2, 4.6]], g);
      if (d < 2) for (const [r, y, n, s] of [[8.95, 7.6, 34, 0.55], [6.75, 13.6, 26, 0.45], [4.75, 19.6, 20, 0.36]]) { m.push(0, 0, -10); scallops(m, r, y, n, s, C.blush, W, d); m.pop(); }
      m.color(hex('#A98BF5')).lathe(0, 20.1, -10, [[0, 5.3], [0.8, 4.9], [4, 2.6], [8, 0.9], [11, 0.05]], g, { capB: false });
      m.set({ gloss: 1 }).color(GOLD, 0.4).extrude(starOutline(1.5, 0.72), 0.45, 0, 32.2, -10).set({ gloss: 0 });
      for (const [r, y, n, w, h] of [[8.35, 4.6, 10, 1.3, 2.4], [6.25, 10.9, 8, 1.1, 2], [4.2, 16.6, 6, 0.9, 1.7]]) for (let k = 0; k < n; k++) {
        const a = ((k + (r > 8 ? 0.5 : 0)) / n) * TAU; m.push(0, 0, -10, a); windowPane(m, 0, y, r - 0.05, w, h, d); m.pop();
      }
      door(m, 0, 0.4, -1.45, 3, 4.6, hex('#B07BF0'), d);
      if (d < 2) { m.color(GOLD).extrude(heartOutline(1, 18), 0.2, 0, 6.6, -1.3); }
      for (let k = 0; k < 3; k++) { m.color(k & 1 ? hex('#FFD3E4') : CREAM); rbox(m, 0, -0.5, -1.2 + k * 0.55, 6 + k * 0.7, 1.25 - k * 0.27, 1.6, { seg: 14, bevel: 0.08 }); }
      tower(m, -19, 8, 3, 13, wall, C.rose, d); tower(m, 19, 8, 3, 13, wall, C.rose, d);
      tower(m, -17, -16, 2.8, 17, hex('#EADFFF'), C.sky, d); tower(m, 17, -16, 2.8, 17, hex('#EADFFF'), C.sky, d);
      const wallSeg = (x, z, w, ry) => {
        m.push(x, 0, z, ry); m.color(wall); rbox(m, 0, -1, 0, w, 5.4, 1.5, { seg: S(d, 14, 10, 8), bevel: 0.1, pow: 8 });
        if (d < 2) for (let k = 0; k <= w / 1.5; k++) { m.color(k & 1 ? C.blush : W).ball(-w / 2 + k * 1.5, 4.5, 0, 0.62, 0.7, 0.62, S(d, 8, 5, 4), S(d, 5, 4, 3)); }
        m.pop();
      };
      wallSeg(-11.5, 8.5, 10, 0); wallSeg(11.5, 8.5, 10, 0); wallSeg(-18.4, -4, 20, Math.PI / 2); wallSeg(18.4, -4, 20, Math.PI / 2); wallSeg(0, -19, 30, 0);
      // gate
      tower(m, -6, 8.5, 1.3, 8.2, W, C.lilac, d, 1); tower(m, 6, 8.5, 1.3, 8.2, W, C.lilac, d, 1);
      m.color(C.blush).torus(0, 4.4, 8.5, 5, 0.55, S(d, 20, 12, 7), S(d, 8, 5, 4), 0, Math.PI, 'z');
      m.color(W).torus(0, 4.4, 8.5, 5.9, 0.3, S(d, 20, 12, 7), S(d, 6, 4, 4), 0, Math.PI, 'z');
      bowShape(m, 0, 10.3, 8.8, 1.8, C.rose, d);
    },
  },
  arch: {
    shadows: [{ x: -4.6, z: 0, r: 0.6, h: 4, k: 0.5 }, { x: 4.6, z: 0, r: 0.6, h: 4, k: 0.5 }], solids: [{ x: -4.6, z: 0, r: 0.5, y0: 0, y1: 5 }, { x: 4.6, z: 0, r: 0.5, y0: 0, y1: 5 }],
    build(m, d, v) {
      const white = hex('#FFF4FA'), R = 4.6;
      for (const s of [-1, 1]) {
        if (d === 0) turned(m, s * R, 0, 0, [[0.42, -0.5, mix(C.lilac, C.plum, 0.15)], [0.52, 0.34, C.lilac], [0.6, 0.42, CREAM], [0.56, 0.52, CREAM], [0.26, 0.58, white]], S(d, 14, 6));
        m.color(white).tube([[s * R, d === 0 ? 0.5 : -0.5, 0], [s * R, 1.2, 0]], 0.24, S(d, 8, 5, 4));
      }
      m.color(white).torus(0, 1.2, 0, R, 0.2, S(d, 22, 14, 8), S(d, 6, 4, 4), 0, Math.PI, 'z');
      m.set({ sway: 0.12 });
      const n = S(d, 11, 11, 7);
      for (let k = 0; k < n; k++) { // soft masses of blossom along the bow
        const a = 0.06 + (k / (n - 1)) * (Math.PI - 0.12), col = pick(BLOSSOMS, (k * 0.31 + v) % 1), r = 0.5 + (k % 3) * 0.1 + (d ? 0.04 : 0);
        const x = Math.cos(a) * R, y = 1.2 + Math.sin(a) * R, z = ((k % 2) * 2 - 1) * 0.12;
        const at = crown(m, x, y, z, [[0, 0, 0, r, 1], [Math.cos(a + 1.6) * r * 0.75, Math.sin(a + 1.6) * r * 0.75, 0.2, r * 0.66, 1], [-Math.cos(a + 1.4) * r * 0.75, -Math.sin(a + 1.4) * r * 0.75, -0.18, r * 0.62, 1]], S(d, 3, 2, 1), col, { hi: 0.45, lo: 0.24 });
        if (d === 0) for (let j = 0; j < 2; j++) {
          const [p, u] = at([Math.cos(j * 2.2 + k) * 0.6, Math.sin(j * 2.2 + k) * 0.7, j === 2 ? -0.8 : 0.8]);
          bloom(m, p, u, 0.19, j === 1 ? CREAM : mix(pick(BLOSSOMS, (k * 0.57 + j * 0.2) % 1), W, 0.3), 5, C.butter, k);
        }
      }
      if (d === 0) {
        for (let k = 0; k < 16; k++) { // leaves peeping out between them
          const a = 0.1 + (k / 15) * (Math.PI - 0.2), out = k % 2 ? 0.62 : -0.55, x = Math.cos(a) * (R + out), y = 1.2 + Math.sin(a) * (R + out);
          const bx = Math.cos(a) * R, by = 1.2 + Math.sin(a) * R, z = ((k % 3) - 1) * 0.3, tx = -Math.sin(a) * 0.2, ty = Math.cos(a) * 0.2;
          flat2(m, [[bx, by, z * 0.4], [(x + bx) / 2 + tx, (y + by) / 2 + ty, z], [x + (x - bx) * 0.45, y + (y - by) * 0.45, z], [(x + bx) / 2 - tx, (y + by) / 2 - ty, z]], mix(LEAF, C.plum, 0.08), mix(LEAF, W, 0.18));
        }
        for (const [a, len] of [[0.62, 1.1], [1.0, 0.7], [2.45, 1.0]]) { // ribbons with hearts
          const x = Math.cos(a) * (R - 0.45), y = 1.2 + Math.sin(a) * (R - 0.45);
          m.color(white).tube([[x, y + 0.2, 0], [x, y - len, 0]], 0.02, 3);
          m.color(a < 1.5 ? C.rose : C.sky, 0.45).extrude(heartOutline(0.22, 12), 0.1, x, y - len - 0.18, 0);
        }
      }
      m.set({ sway: 0 });
      if (d < 2) bowShape(m, 0, 1.2 + R + 0.55, 0.45, 0.95, C.rose, d ? 2 : 0);
      if (d === 0) for (const s of [-1, 1]) { // a flower pot at each foot
        for (let k = 0; k < 7; k++) { const a = k * 0.9, r = 0.44; bloom(m, [s * R + Math.cos(a) * r, 0.62, Math.sin(a) * r], [Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5], 0.17, pick(BLOSSOMS, (k * 0.23 + v) % 1)); }
        bowShape(m, s * R, 1.15, 0.28, 0.34, C.blush, 1);
      }
    },
  },
  pier: {
    shadows: [], solids: [{ x: 0, z: 14, hx: 2.4, hz: 15, y0: 0, y1: 1.35 }, { x: 0, z: 31, r: 5, y0: 0, y1: 1.35 }],
    build(m, d) {
      const n = S(d, 24, 12, 3), L = 30, a = hex('#FFE3CF'), b = hex('#FFCFDD'), trim = mix(C.rose, W, 0.2);
      for (let k = 0; k < n; k++) {
        const col = k & 1 ? a : b, z = -1 + (k + 0.5) * (L / n);
        if (d < 2) board(m, 0, 1.12, z, 4.8, 0.225, (L / n) * 0.95, col, 0.06);
        else { m.color(col); m.box(0, 1.12, z, 4.8, 0.22, L / n); }
      }
      const rings = d === 2 ? [[5, 1.1, b], [5, 1.34, a], [0, 1.35, a]]
        : [[4.7, 0.92, mix(a, C.plum, 0.25)], [5.02, 1.1, trim], [5.04, 1.27, trim], [4.86, 1.35, a], [3.3, 1.35, a], [3.3, 1.35, b], [2.2, 1.35, b], [2.2, 1.35, a], [1.0, 1.35, a], [1.0, 1.35, b], [0, 1.352, b]];
      turned(m, 0, 0, 31, rings, S(d, 32, 20, 10));
      if (d === 2) return;
      for (const s of [-1, 1]) { // the beams the planks rest on
        m.push(s * 2.0, 0, 14, Math.PI / 2); board(m, 0, 0.86, 0, 29.6, 0.3, 0.22, hex('#D9A98C'), 0.05); m.pop();
      }
      const wood = hex('#FFF4FA');
      for (let k = 0; k < 6; k++) for (const s of [-1, 1]) {
        const x = s * 2.42, z = 1 + k * 5;
        turned(m, x, 0, z, d ? [[0.2, -4, C.lilac], [0.17, 2.05, wood], [0.25, 2.22, C.rose], [0, 2.46, mix(C.rose, W, 0.3)]]
          : [[0.22, -4, mix(C.lilac, C.plum, 0.2)], [0.19, 0.9, C.lilac], [0.17, 1.9, wood], [0.25, 1.95, CREAM], [0.23, 2.04, CREAM], [0.17, 2.1, C.rose], [0.26, 2.24, C.rose], [0.2, 2.38, mix(C.rose, W, 0.25)], [0, 2.45, mix(C.rose, W, 0.4)]], S(d, 8, 6));
        if (k < 5) m.color(hex('#FFE08A')).tube((d ? [0, 0.5, 1] : [0, 0.22, 0.5, 0.78, 1]).map((t) => [x, 1.98 - Math.sin(t * Math.PI) * 0.34, z + t * 5]), 0.05, S(d, 4, 3));
      }
      for (const s of [-1, 1]) { // two lanterns where the boats would tie up
        const was = m.emissive; m.emissive = 1;
        m.color(hex('#FFEFB8'), 1).ball(s * 2.42, 2.66, 26, 0.24, 0.27, 0.24, S(d, 9, 6), S(d, 6, 4));
        m.emissive = was;
        if (d === 0) turned(m, s * 2.42, 0, 26, [[0.34, 2.86, C.rose], [0.18, 3.0, C.rose], [0, 3.14, mix(C.rose, W, 0.3)]], 8);
      }
      if (d === 0) { // a star and shells set into the far end
        const star = starOutline(0.85, 0.4);
        flat2(m, [[0, 1.358, 31], ...[...star, star[0]].map(([x, y]) => [x, 1.358, 31 - y])], C.butter, mix(C.butter, W, 0.3));
        for (let k = 0; k < 8; k++) { const q = (k / 8) * TAU + 0.4; bloom(m, [Math.sin(q) * 3.9, 1.37, 31 + Math.cos(q) * 3.9], [0, 1, 0], 0.3, k & 1 ? C.sky : C.blush); }
      }
    },
  },
  parasol: {
    shadows: [{ x: 0, z: 0, r: 1.7, h: 2.4 }], solids: [{ x: 0, z: 0, r: 0.15, y0: 0, y1: 2.3 }],
    build(m, d, v) {
      const c = pick(HOUSE, v)[1];
      m.color(W).cyl(0, -0.4, 0, 0.065, 3, S(d, 6, 4, 3));
      const top = [[1.86, 2.04], [1.46, 2.36], [0.8, 2.6], [0, 2.72]], prof = d === 2 ? [top[0], top[2], top[3]] : top;
      const n = 8, cols = d === 2 ? 1 : 2;
      for (let k = 0; k < n; k++) { // eight gores, each with a scalloped edge
        const tone = k & 1 ? hex('#FFF8FB') : c, a0 = (k / n) * TAU;
        revolve(m, 0, 0, 0, prof.length, cols, (i, th, s) => {
          const sag = cols === 2 && s === 1 && i === 0 ? 0.13 : 0, puff = cols === 2 && s === 1 ? 1.045 : 1;
          return [prof[i][0] * puff, prof[i][1] - sag, i === 0 ? mix(tone, C.plum, 0.08) : mix(tone, W, i * 0.1)];
        }, { a0, a1: a0 + TAU / n });
        const under = d === 2 ? [[0, 2.6], [1.83, 2.02]] : [[0, 2.62], [0.9, 2.48], [1.83, 2.02]];
        revolve(m, 0, 0, 0, under.length, 1, (i) => [under[i][0], under[i][1], mix(tone, C.plum, 0.2)], { a0, a1: a0 + TAU / n });
        if (d === 0) dot(m, [Math.sin(a0) * 1.87, 2.0, Math.cos(a0) * 1.87], [Math.sin(a0), -0.4, Math.cos(a0)], 0.08, GOLD, 5, 1);
      }
      if (d < 2) {
        m.set({ gloss: 1 }).color(GOLD, 0.3).ball(0, 2.82, 0, 0.13, 0.13, 0.13, S(d, 8, 5), S(d, 5, 4)).set({ gloss: 0 });
        const stripes = S(d, 3, 2);
        for (let k = 0; k < stripes; k++) board(m, 1.3, 0.0, 0.6 - 1.05 + (k + 0.5) * (2.1 / stripes), 1, 0.11, 2.1 / stripes, k & 1 ? mix(c, W, 0.75) : mix(c, W, 0.3), 0.03);
        if (d === 0) m.color(mix(c, W, 0.55)).ball(1.3, 0.17, -0.2, 0.34, 0.1, 0.2, 10, 6);
      }
    },
  },
  shell: {
    shadows: [{ x: 0, z: 0, r: 0.6, h: 0.5, k: 0.4 }], solids: [],
    build(m, d, v) {
      if (d === 2) return;
      const c = pick(['#FFC1D8', '#FFE1B8', '#D9CBFF'].map(hex), v), pale = mix(c, W, 0.6), deep = mix(c, C.rose, 0.3);
      m.set({ gloss: 0.8, sparkle: 0.3 });
      const R = [0.1, 0.42, 0.72, 0.9], rows = d ? [0, 2, 3] : [0, 1, 2, 3], cols = d ? 11 : 17;
      for (const back of [false, true]) skin(m, rows.length, cols, (i, j) => {
        const k = rows[i], a = -1.2 + (j / (cols - 1)) * 2.4, rib = j % 2, r = R[k] * (k === 3 ? (rib ? 0.94 : 1.02) : 1) * 0.85;
        const z = -0.06 - Math.cos(a) * r * 0.28 + (back ? -0.04 - Math.sin((k / 3) * Math.PI) * 0.03 : Math.sin((k / 3) * Math.PI) * 0.12 + (rib ? 0 : 0.055) * (k / 3));
        return [Math.sin(a) * r, 0.06 + Math.cos(a) * r * 0.96, z, back ? mix(c, C.plum, 0.12) : k === 0 ? deep : rib ? c : pale];
      }, back);
      for (const s of [-1, 1]) flat2(m, [[s * 0.05, 0.1, -0.02], [s * 0.34, 0.02, -0.03], [s * 0.3, 0.2, -0.06]], deep, c);
      if (d === 0) { m.set({ gloss: 1 }).color(hex('#FFF4FA'), 0.2).ball(0.02, 0.13, 0.2, 0.13, 0.13, 0.13, 9, 6); }
      m.set({ gloss: 0, sparkle: 0 });
    },
  },
  sandcastle: {
    shadows: [{ x: 0, z: 0, r: 1.7, h: 1.5 }], solids: [{ x: 0, z: 0, r: 1.5, y0: 0, y1: 1.2 }],
    build(m, d, v) {
      const c = hex('#FFDDAE'), dk = mix(c, hex('#D99A6C'), 0.45), hi = mix(c, W, 0.3), roof = mix(c, C.rose, 0.4);
      m.color(c); rbox(m, 0, -0.25, 0, 2.8, 0.95, 2.8, { seg: S(d, 18, 10, 8), bevel: 0.2, foot: 1.1 });
      if (d < 2) { m.color(hi); rbox(m, 0, 0.62, 0, 2.15, 0.45, 2.15, { seg: S(d, 16, 8), bevel: 0.14, foot: 1.04 }); }
      for (const [x, z, h, k] of [[-1, -1, 1.75, 0], [1, -1, 1.75, 1], [-1, 1, 1.5, 2], [1, 1, 1.5, 3], [0, 0, 2.4, 4]]) {
        const mid = k === 4, R = mid ? 0.52 : 0.4, seg = S(d, 14, 8, 5);
        if (d === 2) { turned(m, x, 0, z, [[R, 0, dk], [R * 0.9, h, c], [R * 1.15, h, roof], [0, h + 0.75, mix(roof, W, 0.2)]], seg); continue; }
        turned(m, x, 0, z, [[R * 1.18, 0, dk], [R, 0.3, c], [R * 0.88, h - 0.16, c], [R * 1.14, h - 0.08, hi]], seg);
        // a crown of little battlements
        if (d === 0) revolve(m, x, 0, z, 4, seg, (i, th, s) => {
          const up = s % 2 ? 0.02 : 0.19;
          return [[R * 1.14, R * 1.1, R * 0.86, 0][i], [h - 0.08, h + up, h + up * 0.8, h + 0.02][i], i === 2 ? dk : hi];
        });
        if (mid || k > 1) turned(m, x, h, z, [[R * 0.9, 0.04, mix(roof, C.plum, 0.2)], [R * 0.66, 0.24, roof], [R * 0.3, 0.6, roof], [0, mid ? 0.95 : 0.72, mix(roof, W, 0.25)]], S(d, 12, 7));
        if (d === 0 && (mid || k < 2)) {
          const y = mid ? h + 0.9 : h + 0.1, col = mid ? C.rose : k ? C.sky : C.mint;
          m.color(W).tube([[x, y, z], [x, y + 0.55, z]], 0.022, 3);
          flat2(m, [[x, y + 0.55, z], [x, y + 0.29, z], [x + 0.42, y + 0.42, z]], col, mix(col, W, 0.2));
        }
        if (d === 0) dot(m, [x, h * 0.66, z + R * 0.93], [0, 0, 1], 0.1, mix(C.plum, dk, 0.45), 8, 0.1);
      }
      if (d < 2) { m.color(mix(C.plum, dk, 0.5)); m.extrude([[-0.28, 0], [0.28, 0], [0.28, 0.34], [0.2, 0.5], [0, 0.6], [-0.2, 0.5], [-0.28, 0.34]], 0.1, 0, 0.02, 1.43); }
      if (d === 0) {
        for (const [x, y, col] of [[-0.62, 0.34, C.blush], [0.64, 0.4, W], [-0.3, 0.84, C.sky], [0.35, 0.86, C.blush]]) bloom(m, [x, y, y > 0.6 ? 1.1 : 1.45], [0, 0, 1], 0.15, col, 5, C.butter, x);
        for (let k = 0; k < 7; k++) { const a = k * 0.9 + v * 5 + 0.3, x = Math.sin(a) * 1.75, z = Math.cos(a) * 1.75; dot(m, [x, 0.03, z], [0, 1, 0], 0.12 + (k % 3) * 0.04, k & 1 ? C.blush : hex('#FFF4FA'), 7, 0.6); }
      }
    },
  },
  stage: {
    shadows: [{ x: 0, z: 0, r: 5.4, h: 2 }], solids: [{ x: 0, z: 0, r: 5.6, y0: 0, y1: 0.5 }, { x: 0, z: -4.6, hx: 3.4, hz: 0.5, y0: 0, y1: 5 }],
    build(m, d) {
      const floor = hex('#8E6BE0'), dk = hex('#6A4BC4');
      turned(m, 0, -0.4, 0, d === 2 ? [[6, 0, dk], [5.75, 0.85, floor], [0, 0.9, floor]]
        : d === 1 ? [[6.05, 0, dk], [5.9, 0.66, dk], [5.85, 0.82, GOLD], [5.62, 0.9, floor], [0, 0.9, floor]]
          : [[6.15, 0, dk], [6.02, 0.32, dk], [5.8, 0.38, floor], [5.8, 0.66, floor], [5.92, 0.72, GOLD], [5.88, 0.84, GOLD], [5.66, 0.9, floor], [4.6, 0.902, floor], [4.6, 0.902, mix(floor, W, 0.3)], [4.35, 0.904, mix(floor, W, 0.3)], [4.35, 0.904, floor], [0, 0.91, floor]], S(d, 40, 22, 12));
      const lights = [C.rose, C.butter, C.sky, C.mint, C.lilac, C.peach];
      const pad = (x, z, r, col, y) => { const was = m.emissive; m.emissive = 0.8; turned(m, x, 0, z, d ? [[r, y, col], [0, y + 0.03, col]] : [[r, y - 0.01, mix(col, W, 0.45)], [r * 0.86, y + 0.02, col], [0, y + 0.03, col]], S(d, 16, 9, 7)); m.emissive = was; };
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; pad(Math.sin(a) * 3.2, Math.cos(a) * 3.2, 1.2, lights[k], 0.51); }
      pad(0, 0, 1.5, hex('#FFF4FA'), 0.51);
      if (d < 2) {
        const star = starOutline(1.15, 0.55);
        const was = m.emissive; m.emissive = 0.8;
        flat2(m, [[0, 0.57, 0], ...[...star, star[0]].map(([x, y]) => [x, 0.57, -y])], C.gold, C.butter);
        m.emissive = was;
      }
      // a great shell behind the singers, ribbed and pearl-tipped
      const cols = S(d, 23, 17, 9), R = d === 2 ? [0.16, 1] : d === 1 ? [0.16, 0.6, 1] : [0.16, 0.38, 0.6, 0.82, 1];
      const shellAt = (a, r, rib, back) => [Math.sin(a) * r * 4.1, 0.35 + Math.cos(a) * r * 5.4, -4.95 + r * r * 0.7 + rib * r * 0.34 - (back ? 0.3 + Math.sin(r * Math.PI) * 0.25 : 0)];
      for (const back of [false, true]) {
        const was = m.emissive; m.emissive = back ? 0 : 0.14;
        skin(m, R.length, cols, (i, j) => {
          const a = -1.2 + (j / (cols - 1)) * 2.4, rib = j % 2, r = R[i] * (i === R.length - 1 && rib ? 1.05 : 1);
          const tone = rib ? CREAM : C.blush, t = R[i];
          return [...shellAt(a, r, rib, back), back ? mix(C.lilac, W, t * 0.3) : mix(mix(C.rose, tone, Math.min(1, t * 1.5)), W, Math.max(0, t - 0.7) * 0.9)];
        }, back);
        m.emissive = was;
      }
      if (d < 2) for (let j = 1; j < 10; j += S(d, 1, 2)) { // pearls round the rim
        const a = -1.2 + (j / 10) * 2.4, p = shellAt(a, 1.06, 0.6, false);
        m.set({ gloss: 1 }).color(hex('#FFF4FA'), 0.6).ball(p[0], p[1], p[2], 0.25, 0.25, 0.25, S(d, 8, 6), S(d, 5, 4)).set({ gloss: 0 });
      }
      if (d < 2) for (let k = 0; k < 18; k++) { // footlights
        const a = (k / 18) * TAU, x = Math.sin(a) * 5.75, z = Math.cos(a) * 5.75;
        m.color(hex('#FFF1B8'), 1).ball(x, 0.52, z, 0.17, 0.17, 0.17, S(d, 6, 5), S(d, 4, 3));
        if (d === 0) dot(m, [x, 0.505, z], [0, 1, 0], 0.3, GOLD, 8, 0.1);
      }
      if (d < 2) for (const s of [-1, 1]) { bowShape(m, s * 3.55, 1.35, -3.95, 1.0, C.rose, d === 0 ? 1 : 2); }
      if (d === 0) m.set({ gloss: 1 }).color(GOLD, 0.4).extrude(starOutline(0.85, 0.42), 0.3, 0, 6.2, -4.3).set({ gloss: 0 });
    },
  },
  wheelbase: {
    shadows: [{ x: 0, z: 0, r: 8, h: 6, k: 0.35 }], solids: [{ x: 0, z: 0, hx: 4, hz: 2.6, y0: 0, y1: 0.55 }, { x: -4.6, z: 2, r: 0.4, y0: 0, y1: 5 }, { x: 4.6, z: 2, r: 0.4, y0: 0, y1: 5 }, { x: -4.6, z: -2, r: 0.4, y0: 0, y1: 5 }, { x: 4.6, z: -2, r: 0.4, y0: 0, y1: 5 }],
    build(m, d) {
      m.color(CREAM); rbox(m, 0, -0.5, 0, 9, 1, 5.6, { seg: S(d, 18, 12, 8), bevel: 0.15 });
      for (const z of [-2, 2]) for (const s of [-1, 1]) {
        m.color(C.lilac).tube([[s * 4.6, -0.5, z], [0, 11, z * 0.8]], 0.32, S(d, 8, 6, 4), 0.24);
        if (d < 2) turned(m, s * 4.6, 0, z, d ? [[0.66, -0.3, C.rose], [0.44, 0.5, mix(C.rose, W, 0.35)]] : [[0.66, -0.3, mix(C.rose, C.plum, 0.15)], [0.6, 0.3, C.rose], [0.44, 0.5, mix(C.rose, W, 0.35)]], S(d, 10, 6));
      }
      m.color(GOLD).set({ gloss: 1 }).tube([[0, 11, -2], [0, 11, 2]], 0.45, S(d, 10, 7, 5)).set({ gloss: 0 });
      if (d === 0) {
        for (const s of [-1, 1]) m.color(C.rose, 0.4).extrude(heartOutline(0.55, 14), 0.2, 0, 11.05, s * 2.2);
        for (const z of [-2, 2]) for (const s of [-1, 1]) for (let k = 1; k <= 3; k++) { // lights up every leg
          const t = k * 0.2 + 0.05;
          dot(m, [s * 4.6 * (1 - t), -0.5 + 11.5 * t, z * (1 - 0.2 * t) + Math.sign(z) * 0.29], [0, 0, Math.sign(z)], 0.13, k & 1 ? C.butter : C.blush, 5, 0.8);
        }
      }
    },
  },
  lily: {
    shadows: [], solids: [{ x: 0, z: 0, r: 1.35, y0: -3, y1: 0.16 }],
    build(m, d, v) {
      const leaf = hex('#6FDDA6'), dk = mix(leaf, C.plum, 0.16), hi = mix(leaf, W, 0.25), turn = v * 11;
      const prof = d === 2 ? [[1.45, 0.14, dk], [0, 0.13, leaf]] : d === 1 ? [[1.3, 0.02, dk], [1.45, 0.14, dk], [1.3, 0.16, hi], [0, 0.12, leaf]] : [[1.28, 0.02, dk], [1.46, 0.13, dk], [1.4, 0.18, hi], [1.26, 0.15, leaf], [0.7, 0.13, leaf], [0, 0.125, hi]];
      revolve(m, 0, 0, 0, prof.length, S(d, 22, 12, 8), (i, th, s) => [prof[i][0], prof[i][1], d < 2 && s & 1 && i >= prof.length - 3 ? mix(prof[i][2], C.sky, 0.12) : prof[i][2]], { a0: turn + 0.2, a1: turn + TAU - 0.2 });
      if (v > 0.5 && d < 2) {
        const x = 0.62, z = 0, rose = hex('#FF9CC8'), pale = hex('#FFD6E8');
        const petal = (a, r, y, w, col) => {
          const p = (q, t, h) => [x + Math.sin(a + t) * q, h, z + Math.cos(a + t) * q], was = m.emissive;
          m.emissive = 0.2; flat2(m, [p(0.08, 0, 0.17), p(r * 0.6, w, y * 0.75), p(r, 0, y), p(r * 0.6, -w, y * 0.75)], mix(col, W, 0.3), col); m.emissive = was;
        };
        for (let k = 0; k < 8; k++) petal((k / 8) * TAU, 0.52, 0.34, 0.34, rose);
        if (d === 0) for (let k = 0; k < 6; k++) petal((k / 6) * TAU + 0.3, 0.3, 0.46, 0.42, pale);
        m.color(C.butter, 0.6).ball(x, 0.27, z, 0.12, 0.11, 0.12, S(d, 7, 5), S(d, 5, 4));
      } else if (d === 0 && v > 0.25) bloom(m, [-0.55, 0.17, 0.4], [0, 1, 0], 0.2, W);
    },
  },
  crystal: {
    shadows: [{ x: 0, z: 0, r: 0.9, h: 2 }], solids: [{ x: 0, z: 0, r: 0.75, y0: 0, y1: 2 }],
    build(m, d, v) {
      const c = pick(['#A9E4FF', '#D0B8FF', '#FFB8DA'].map(hex), v), kind = shapeOf(v, 3, 67), a0 = v * 6;
      const c2 = mix(c, pick(['#D0B8FF', '#FFB8DA', '#A9E4FF'].map(hex), v), 0.55);
      m.set({ gloss: 1, sparkle: 1 });
      // [turn, distance out, height, width]: a cluster, a tall pair, a crown
      const SET = [
        [[0, 0, 2.55, 0.38], [0.4, 0.5, 1.6, 0.24], [2.4, 0.46, 1.9, 0.27], [4.3, 0.55, 1.25, 0.21], [1.4, 0.62, 0.95, 0.17], [3.4, 0.64, 0.8, 0.16], [5.3, 0.6, 1.05, 0.17]],
        [[0.3, 0.14, 2.75, 0.33], [3.5, 0.3, 2.2, 0.31], [1.9, 0.56, 1.1, 0.2], [5.1, 0.55, 1.35, 0.22], [0.9, 0.68, 0.7, 0.14], [2.9, 0.66, 0.85, 0.16], [4.3, 0.68, 0.7, 0.14]],
        [[0, 0, 2.1, 0.42], [0, 0.55, 1.6, 0.23], [1.26, 0.55, 1.45, 0.22], [2.51, 0.55, 1.7, 0.23], [3.77, 0.55, 1.35, 0.22], [5.03, 0.55, 1.55, 0.22], [0.63, 0.72, 0.7, 0.14]],
      ][kind];
      const many = S(d, 7, 3, 1);
      for (let k = 0; k < many; k++) {
        const [t, out, h, r] = SET[k], a = t + a0, x = Math.cos(a) * out, z = Math.sin(a) * out, lean = k ? 1.35 : 1.12;
        gem(m, [x * 0.55, -0.3, z * 0.55], [x * lean + (k ? 0 : 0.08), h, z * lean], d === 2 ? r * 1.6 : d === 1 && !k ? r * 1.15 : r, d === 2 ? 4 : d === 1 ? (k ? 4 : 5) : k === 0 ? 6 : k < 4 ? 5 : 4, k % 2 ? c2 : c, { spin: a, glow: 0.3 + (k % 3) * 0.06 });
      }
      m.set({ gloss: 0, sparkle: 0 });
      if (d === 0) { // the rock it grows from, and a sprinkle of splinters
        const stone = hex('#B9A0E0');
        boulder(m, 0, -0.02, 0, 0.85, 0.34, 0.85, 2, (y, N) => mix(mix(stone, W, Math.max(0, N[1]) * 0.35), c, 0.18), { seed: v * 20, rough: 0.12 });
        for (let k = 0; k < 5; k++) { const a = k * 1.3 + a0 + 0.7; m.emissive = 0.8; dot(m, [Math.cos(a) * 0.95, 0.02, Math.sin(a) * 0.95], [0, 1, 0], 0.09, mix(c, W, 0.5), 4, 1.3); m.emissive = 0; }
      }
    },
  },
  rock: {
    shadows: [{ x: 0, z: 0, r: 1, h: 0.8 }], solids: [{ x: 0, z: 0, r: 0.9, y0: 0, y1: 0.85 }],
    build(m, d, v) {
      const c = pick(['#CDBBEA', '#E3D3F2', '#B9C9EE'].map(hex), v), kind = shapeOf(v, 3, 61), turn = v * 9;
      const moss = hex('#94E6AE'), dk = mix(c, C.plum, 0.24), hi = mix(c, W, 0.42);
      const paint = (lush) => (y, N) => {
        if (N[1] > lush + Math.sin(N[0] * 6 + turn) * 0.1) return mix(moss, W, Math.max(0, N[1] - 0.8) * 1.2);
        return N[1] > -0.05 ? mix(c, hi, Math.max(0, N[1])) : mix(c, dk, Math.min(1, -N[1] * 2 + 0.3));
      };
      const f = S(d, 4, 3, 1);
      if (kind === 2) boulder(m, 0, 0.26, 0, 0.9, 0.76, 0.86, f, paint(0.68), { seed: v * 20, rough: d < 2 ? 0.09 : 0.02 });
      else boulder(m, 0, 0.2, 0, 1.04, 0.7, 0.98, f, paint(kind ? 0.6 : 0.72), { seed: v * 20, rough: d < 2 ? 0.1 : 0.02 });
      if (d === 2) return;
      const px = Math.cos(turn) * 0.86, pz = Math.sin(turn) * 0.86;
      boulder(m, px, 0.08, pz, 0.46, 0.4, 0.44, S(d, 2, 1), paint(0.75), { seed: v * 33, rough: 0.08 });
      if (d === 0) {
        if (kind === 1) boulder(m, -pz * 0.95, 0.04, px * 0.95, 0.3, 0.24, 0.3, 2, paint(2), { seed: v * 41 });
        for (let k = 0; k < 4; k++) { const a = turn + 2 + k * 0.55, y = 0.72 - (k % 2) * 0.12; bloom(m, [Math.cos(a) * (0.42 + k * 0.08), y + (kind === 2 ? 0.2 : 0.08), Math.sin(a) * (0.42 + k * 0.08)], [Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4], 0.14, pick(BLOSSOMS, (v + k * 0.13) % 1)); }
        for (let k = 0; k < 9; k++) { // grass hugging the foot
          const a = turn + 0.9 + k * 0.67, r = 0.98 + (k % 2) * 0.1, x = Math.cos(a) * r, z = Math.sin(a) * r;
          flat2(m, [[x - Math.sin(a) * 0.09, -0.08, z + Math.cos(a) * 0.09], [x + Math.sin(a) * 0.09, -0.08, z - Math.cos(a) * 0.09], [x * 1.12, 0.28 + (k % 3) * 0.08, z * 1.12]], hex('#5FC99A'), mix(moss, W, 0.25));
        }
      }
    },
  },
  bush: {
    shadows: [{ x: 0, z: 0, r: 1, h: 0.8, k: 0.45 }], solids: [],
    build(m, d, v) {
      if (d === 2) return;
      const c = pick(['#77D9AE', '#92E3A0', '#69CDB9'].map(hex), v), kind = shapeOf(v, 3, 59), turn = v * 9;
      const lobes = [
        [[0, 0, 0, 0.72], [0.66, -0.1, 0.22, 0.52], [-0.6, -0.1, -0.1, 0.55], [0.05, -0.08, -0.6, 0.48], [-0.15, 0.3, 0.2, 0.5]],
        [[0, 0.02, 0, 0.7, 1], [0.05, 0.52, 0, 0.46, 1], [0.56, -0.15, -0.2, 0.48], [-0.5, -0.12, 0.3, 0.5]],
        [[0, -0.04, 0, 0.68, 0.74], [0.8, -0.1, 0, 0.55, 0.78], [-0.8, -0.1, 0.05, 0.55, 0.78], [0.38, 0.14, 0.4, 0.45], [-0.36, 0.14, -0.38, 0.45]],
      ][kind];
      m.set({ sway: 0.25 });
      const at = crown(m, 0, 0.44, 0, lobes, S(d, 5, 3), c, { hi: 0.45, lo: 0.3 });
      blossoms(m, at, S(d, 12, 4), S(d, 0.16, 0.22), pick(BLOSSOMS, (v * 3.3) % 1), turn, S(d, 5, 3), 0.05);
      if (d === 0) {
        for (let k = 0; k < 11; k++) { // leaves breaking the outline
          const [p, u] = at(spread(k, 11, turn + 1.3, -0.2)), l = Math.hypot(u[0], u[2]) || 1, sx = (-u[2] / l) * 0.11, sz = (u[0] / l) * 0.11;
          const q = (t, side) => [p[0] + u[0] * t + sx * side, p[1] + u[1] * t + 0.14 * t * 3, p[2] + u[2] * t + sz * side];
          flat2(m, [q(-0.04, 0), q(0.12, 1), q(0.27, 0), q(0.12, -1)], mix(c, C.plum, 0.08), mix(c, C.butter, 0.35));
        }
        if (kind === 1) for (let k = 0; k < 7; k++) { const [p, u] = at(spread(k, 7, turn + 3, 0)); dot(m, p, u, 0.09, C.rose, 6, 0.9); }
      }
      m.set({ sway: 0 });
    },
  },
  sunflower: {
    shadows: [{ x: 0, z: 0, r: 0.5, h: 1, k: 0.35 }], solids: [],
    build(m, d, v) {
      if (d === 2) return;
      const h = 1.7 + v * 0.9, stem = hex('#6CCB8A'), gold = hex('#FFC93D'), amber = hex('#FFAE3D'), seed = hex('#A8623F');
      m.set({ sway: 0.35 });
      m.color(stem).loft([{ p: [0, -0.2, 0], rx: 0.075 }, { p: [0.08, h * 0.5, -0.02], rx: 0.055 }, { p: [0, h - 0.04, 0.05], rx: 0.05 }], S(d, 5, 4), { capA: false, capB: false });
      const petals = (n, r, z, turn, col, both) => {
        for (let k = 0; k < n; k++) {
          const a = (k / n) * TAU + turn, at = (q, da, dz) => [Math.cos(a + da) * q, h + Math.sin(a + da) * q, z + dz];
          const pts = [at(0.16, 0, 0), at(r * 0.72, -0.2, 0.02), at(r, 0, 0.07), at(r * 0.72, 0.2, 0.02)];
          for (const s of both ? [1, -1] : [1]) {
            const q = pts.map((p, i) => m.v(p[0], p[1], p[2], 0, 0, s, 0, 0, s < 0 ? mix(col, stem, 0.3) : i ? mix(col, C.butter, i === 2 ? 0.55 : 0) : amber));
            if (s > 0) m.quadI(q[0], q[1], q[2], q[3]); else m.quadI(q[0], q[3], q[2], q[1]);
          }
        }
      };
      petals(S(d, 14, 10), 0.58, 0.12, v * 3, gold, true);
      if (d === 0) petals(14, 0.46, 0.15, v * 3 + 0.22, amber, false);
      const seg = S(d, 12, 8);
      const head = d ? [[0.24, 0.14, seed], [0, 0.26, seed]] : [[0.26, 0.13, amber], [0.24, 0.21, mix(seed, C.plum, 0.2)], [0.14, 0.25, seed], [0, 0.27, mix(seed, gold, 0.35)]];
      // the seed head is a little dome that looks forwards
      skin(m, head.length, seg + 1, (i, j) => { const a = -(j / seg) * TAU, [r, z, col] = head[i], fleck = d === 0 && i > 0 && j % 2; return [Math.cos(a) * r, h + Math.sin(a) * r, z, fleck ? mix(col, gold, 0.25) : col]; }, false);
      const back = [[0.26, 0.11], [0, 0.01]];
      skin(m, 2, seg + 1, (i, j) => { const a = -(j / seg) * TAU; return [Math.cos(a) * back[i][0], h + Math.sin(a) * back[i][0], back[i][1], stem]; }, true);
      for (const [s, y] of d ? [[1, 0.45]] : [[1, 0.42], [-1, 0.62]]) blade(m, [[0, h * y, 0], [s * 0.2, h * y + 0.14, 0.04], [s * 0.42, h * y + 0.1, 0.08], ...(d ? [] : [[s * 0.56, h * y - 0.02, 0.1]])], d ? [0.03, 0.14, 0] : [0.02, 0.13, 0.11, 0], stem, { up: 0.3 });
      m.set({ sway: 0 });
    },
  },
  cloud: { // floating garden island. y is set by the layout, solids double as platforms
    shadows: [{ x: 0, z: 0, r: 5, h: 3, k: 0.3 }], solids: [{ x: 0, z: 0, r: 5.2, y0: -1.6, y1: 0.02, platform: 1 }], air: 1,
    build(m, d, v) {
      const cw = hex('#FFF8FF'), grass = hex('#A6EBC0'); m.ao = null; // no ground below, so no ground shade
      const lobes = [[0, 0.1, 0, 3.9, 0.45]], n = 9;
      for (let k = 0; k < n; k++) { const a = (k / n) * TAU + v; lobes.push([Math.cos(a) * 4.5, 0.78 + (k & 1) * 0.1, Math.sin(a) * 4.5, 1.75 + noise(k, v * 9) * 0.6, 0.72]); }
      for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + v * 3 + 0.4; lobes.push([Math.cos(a) * 2.6, -0.35, Math.sin(a) * 2.6, 2.1, 0.66]); }
      lobes.push([0.2, -0.75, -0.1, 2.5, 0.68]);
      const was = m.emissive; m.emissive = 0.5;
      crown(m, 0, -1.9, 0, lobes, S(d, 8, 5, 3), mix(cw, C.blush, 0.14), { hi: 0.9, lo: 0.55, deep: C.lilac, soft: 0.1 });
      m.emissive = was;
      const lip = [[5.4, -0.7, mix(grass, C.plum, 0.2)], [5.55, -0.28, mix(grass, W, 0.3)], [5.3, 0.0, grass], [3, 0.045, mix(grass, W, 0.12)], [0, 0.05, grass]];
      const prof = d === 2 ? [lip[0], lip[2], lip[4]] : lip;
      revolve(m, 0, 0, 0, prof.length, S(d, 30, 18, 10), (i, th, s) => [prof[i][0] * (d < 2 && i < 2 && s & 1 ? 0.94 : 1), prof[i][1], prof[i][2]]);
      m.push(2.6, 0, -2, v * 6, 0.62); PROPS.blossom.build(m, d, v); m.pop();
      if (d < 2) {
        m.push(-2.6, 0, 1.4, 0, 0.8); PROPS.bush.build(m, d, v); m.pop();
        for (let k = 0; k < S(d, 5, 3); k++) { // stars hanging on ribbons underneath
          const a = (k / S(d, 5, 3)) * TAU + v * 7, x = Math.cos(a) * 4.7, z = Math.sin(a) * 4.7, y = -3.0 - (k % 3) * 0.6;
          m.color(W, 0.3).tube([[x, y + 0.2, z], [x, -1.0, z]], 0.035, 3);
          m.color(k & 1 ? C.butter : C.blush, 0.9).extrude(starOutline(0.36, 0.17), 0.14, x, y, z);
        }
      }
      if (d === 0) for (let k = 0; k < 18; k++) { const a = k * 2.4 + v * 5, r = 1.2 + (k % 6) * 0.65; bloom(m, [Math.cos(a) * r, 0.08, Math.sin(a) * r], [0, 1, 0], 0.22, pick(BLOSSOMS, (k * 0.31 + v) % 1), 5, C.butter, k); }
    },
  },
  lighthouse: {
    shadows: [{ x: 0, z: 0, r: 2.9, h: 14, solid: 1 }], solids: [{ x: 0, z: 0, r: 2.8, y0: 0, y1: 15 }], lamp: 14,
    build(m, d) {
      const g = S(d, 28, 18, 10), R = (y) => 2.66 - (y + 1) * 0.089, prof = [];
      const H = 2.2;
      for (let k = 0; k < 6; k++) {
        const y0 = -1 + k * H, y1 = y0 + H, col = k & 1 ? C.blush : hex('#FFF8FB');
        prof.push([R(y0), y0, mix(col, C.plum, 0.07)], [R(y1), y1, col]);
      }
      turned(m, 0, 0, 0, prof, g);
      if (d === 0) { const y = -1 + 3 * H; turned(m, 0, 0, 0, [[R(y) + 0.02, y - 0.09, CREAM], [R(y) + 0.1, y, W], [R(y) + 0.02, y + 0.09, CREAM]], g); }
      turned(m, 0, 0, 0, d ? [[1.5, 12.1, CREAM], [2.3, 12.5, CREAM], [1.1, 12.55, CREAM]] : [[1.5, 11.85, mix(CREAM, C.lilac, 0.35)], [2.22, 12.2, CREAM], [2.34, 12.42, GOLD], [2.18, 12.56, CREAM], [1.1, 12.56, CREAM]], S(d, 28, 18, 10));
      const glass = hex('#FFF1B0'), was = m.emissive; m.emissive = 1;
      turned(m, 0, 0, 0, [[1.05, 12.5, glass], [1.05, 14.2, mix(glass, W, 0.4)]], S(d, 16, 12, 8));
      m.emissive = was;
      const roof = C.rose, seg = S(d, 20, 12, 8);
      const top = d ? [[1.75, 14.2, roof], [0.9, 15.4, roof], [0, 16.35, mix(roof, W, 0.3)]] : [[1.1, 14.12, mix(roof, C.plum, 0.2)], [1.78, 14.16, mix(roof, C.plum, 0.2)], [1.72, 14.36, roof], [1.42, 14.85, roof], [0.95, 15.35, roof], [0.34, 15.75, mix(roof, W, 0.2)], [0.13, 16.1, mix(roof, W, 0.3)], [0, 16.14, mix(roof, W, 0.3)]];
      revolve(m, 0, 0, 0, top.length, seg, (i, th, s) => [top[i][0], top[i][1], d === 0 && s & 1 && i > 1 ? mix(top[i][2], W, 0.18) : top[i][2]]);
      door(m, 0, 0, 2.62, 1.3, 2.3, C.rose, d); windowPane(m, 0, 6, 2.07, 0.7, 1.1, d);
      if (d === 1) m.color(C.rose).cyl(0, 13.2, 0, 2.16, 0.12, 12);
      if (d === 0) {
        for (const [ry, y] of [[2.4, 4.2], [4.4, 9.4]]) { m.push(0, 0, 0, ry); windowPane(m, 0, y, R(y) - 0.04, 0.62, 0.95, 1); m.pop(); }
        m.set({ gloss: 1 }).color(GOLD, 0.35).ball(0, 16.3, 0, 0.22, 0.22, 0.22, 8, 5).set({ gloss: 0 });
        for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; m.color(W).cyl(Math.sin(a) * 2.14, 12.5, Math.cos(a) * 2.14, 0.06, 0.75, 4); }
        m.color(C.rose).torus(0, 13.27, 0, 2.14, 0.08, 26, 4, 0, TAU, 'y');
      }
      if (d === 0) {
        for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.2; m.color(W).tube([[Math.sin(a) * 1.08, 12.5, Math.cos(a) * 1.08], [Math.sin(a) * 1.08, 14.2, Math.cos(a) * 1.08]], 0.055, 3); }
        for (let k = 0; k < 5; k++) { // boulders the sea has rolled up to it
          const a = 0.95 + (k / 5) * (TAU - 1.5), s = 0.55 + rnd(k, 4) * 0.35;
          boulder(m, Math.sin(a) * 2.55, 0.1, Math.cos(a) * 2.55, s, s * 0.7, s, 2, (y, N) => mix(hex('#CDBBEA'), N[1] > 0 ? W : C.plum, Math.abs(N[1]) * 0.28), { seed: k * 3.1 });
        }
        for (const s of [-1, 1]) bloom(m, [s * 1.15, 1.9, 2.5], [s * 0.4, 0, 1], 0.3, C.butter);
      }
    },
  },
  planter: {
    shadows: [{ x: 0, z: 0, r: 1.2, h: 0.5, k: 0.4 }], solids: [{ x: 0, z: 0, r: 1.15, y0: 0, y1: 0.55 }],
    build(m, d, v) {
      const shade = mix(CREAM, C.lilac, 0.35), trim = pick(HOUSE, v)[1], soft = pick(HOUSE, v)[0];
      const pot = d === 2 ? [[1.0, -0.2, shade], [1.24, 0.66, CREAM], [1.0, 0.68, CREAM]] : d === 1 ? [[1.0, -0.2, shade], [1.12, 0.45, CREAM], [1.28, 0.62, trim], [1.02, 0.68, CREAM]] : [[0.96, -0.2, shade], [1.04, 0.04, shade], [1.0, 0.1, CREAM], [1.18, 0.46, soft], [1.28, 0.56, trim], [1.28, 0.68, trim], [1.14, 0.75, CREAM], [1.0, 0.66, CREAM]];
      revolve(m, 0, 0, 0, pot.length, S(d, 24, 12, 8), (i, th, s) => { const q = d === 0 && i >= 4 && i <= 6 ? (s & 1 ? 0.965 : 1.015) : 1; return [pot[i][0] * q, pot[i][1], pot[i][2]]; });
      m.set({ sway: 0.15 });
      const green = hex('#77D9AE');
      const at = crown(m, 0, 0.56, 0, [[0, 0, 0, 1.02, 0.46], [0.46, 0.08, 0.34, 0.52, 0.8], [-0.48, 0.1, -0.25, 0.54, 0.8], [0.14, 0.14, -0.52, 0.48, 0.8], [-0.24, 0.1, 0.5, 0.48, 0.8]], S(d, 4, 3, 2), green, { hi: 0.4, lo: 0.2 });
      if (d < 2) for (let k = 0; k < S(d, 30, 10); k++) {
        const [p, u] = at(spread(k, S(d, 30, 10), v * 9, 0.12));
        bloom(m, [p[0], p[1] + 0.05, p[2]], [u[0] * 0.6, u[1] + 0.5, u[2] * 0.6], S(d, 0.21, 0.3), pick(BLOSSOMS, (k * 0.27 + v) % 1), S(d, 5, 3), C.butter, k);
      }
      m.set({ sway: 0 });
      if (d === 0) {
        m.color(C.rose, 0.15).extrude(heartOutline(0.22, 14), 0.08, 0, 0.32, 1.15);
        for (const s of [-1, 1]) bloom(m, [s * 0.6, 0.32, 0.99], [s * 0.52, 0, 0.86], 0.14, C.butter, 5, W);
      }
    },
  },
};
