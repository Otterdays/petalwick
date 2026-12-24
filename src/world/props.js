// Every building, tree and bauble. build(m, d, v): m = MeshBuilder already moved to the prop's
// local space, d = level of detail (0 near, 1 mid, 2 far), v = variant 0..1 random.
// shadows / solids are in local space: solids {x,z,r | hx,hz,ry, y0,y1, bounce}
import { TAU, noise } from '../core/math.js';
import { hex, mix, C } from '../brand.js';
import { heartOutline, starOutline } from '../gfx/meshbuilder.js';
import { wishfountain } from './fountain.js';
import { house, boutique } from './homes.js';
import { FARM_PROPS } from './farm.js';

const W = C.white, CREAM = C.cream, GOLD = C.gold;
const pick = (arr, v) => arr[Math.min(arr.length - 1, Math.floor(v * arr.length))];
const S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);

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
/** five-petal flower seated at p, facing the unit vector n: 23 vertices, cheaper than the ball it replaces */
const flower = (m, [x, y, z], [a, b, c], r, col) => {
  const l = Math.hypot(a, c), U = l > 0.01 ? [c / l, 0, -a / l] : [1, 0, 0], V = [b * U[2] - c * U[1], c * U[0] - a * U[2], a * U[1] - b * U[0]];
  const at = (t, k, up, tone) => { const p = Math.cos(t) * k, q = Math.sin(t) * k; return m.v(x + U[0] * p + V[0] * q + a * up, y + U[1] * p + V[1] * q + b * up, z + U[2] * p + V[2] * q + c * up, a, b, c, 0, 0, tone); };
  for (const [n, R, notch, up, mid, edge, tone] of [[15, r, 0.55, r * 0.3, r * 0.05, mix(col, W, 0.35), mix(col, C.rose, 0.3)], [6, r * 0.34, 1, r * 0.12, r * 0.4, GOLD, C.butter]]) {
    const o = at(0, 0, mid, tone); for (let k = 0; k < n; k++) at((k / n) * TAU, k % 3 ? R : R * notch, up, edge); for (let k = 0; k < n; k++) m.tri(o, o + 1 + k, o + 1 + (k + 1) % n);
  }
};
/** a flower resting on a puff: centre, radius, squash, direction (heading a, height b from -1 to 1) */
const flowerOn = (m, x, y, z, R, sq, a, b, r, col) => { const h = Math.sqrt(1 - b * b), n = [Math.cos(a) * h, b, Math.sin(a) * h]; flower(m, [x + n[0] * R, y + b * R * sq, z + n[2] * R], n, r, col); };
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

export const PROPS = {
  blossom: {
    shadows: [{ x: 0, z: 0, r: 2.7, h: 5 }], solids: [{ x: 0, z: 0, r: 0.42, y0: 0, y1: 4 }],
    build(m, d, v) {
      const col = pick(BLOSSOMS, v), bark = hex('#A9727E'), lean = (v * 7 % 1 - 0.5) * 1.1;
      m.color(bark).tube([[0, -0.4, 0], [lean * 0.2, 1.1, 0], [lean * 0.6, 2.4, 0.1], [lean, 3.4, 0]], 0.36, S(d, 7, 5, 4), 0.17);
      if (d === 0) m.tube([[lean * 0.5, 2.1, 0], [lean * 0.5 + 0.9, 3.1, 0.3]], 0.13, 5, 0.08);
      m.set({ sway: 0.55 });
      const L = lean;
      puff(m, L, 4.7, 0, 1.75, col, d);
      puff(m, L + 1.35, 3.95, 0.5, 1.2, col, d); puff(m, L - 1.35, 4.0, -0.3, 1.3, col, d);
      if (d < 2) { puff(m, L + 0.2, 3.9, -1.3, 1.1, col, d); puff(m, L - 0.35, 3.85, 1.3, 1.12, col, d); }
      if (d === 0) { puff(m, L + 0.6, 5.7, 0.2, 0.95, col, d); }
      m.set({ sway: 0 });
    },
  },
  swirl: { // tall soft-serve poplar
    shadows: [{ x: 0, z: 0, r: 1.3, h: 7 }], solids: [{ x: 0, z: 0, r: 0.4, y0: 0, y1: 6 }],
    build(m, d, v) {
      const col = pick(['#7FDcc0', '#8FE3A8', '#A6E88F', '#FFB0CF'].map(hex), v);
      m.color(hex('#A9727E')).cyl(0, -0.4, 0, 0.24, 1.8, S(d, 7, 5, 4));
      m.set({ sway: 0.4 });
      const n = S(d, 5, 4, 2);
      for (let k = 0; k < n; k++) { const t = k / n; puff(m, Math.sin(k * 2.2) * 0.12, 1.8 + t * 5, Math.cos(k * 2.2) * 0.12, 1.28 * (1 - t * 0.78), mix(col, W, t * 0.3), d, 0.92); }
      m.set({ sway: 0 });
    },
  },
  pine: {
    shadows: [{ x: 0, z: 0, r: 1.7, h: 5 }], solids: [{ x: 0, z: 0, r: 0.4, y0: 0, y1: 5 }],
    build(m, d, v) {
      const col = pick(['#8ACFD9', '#9FC1F2', '#B6B2F5'].map(hex), v), g = S(d, 10, 7, 5);
      m.color(hex('#9C7A93')).cyl(0, -0.4, 0, 0.22, 1.3, 5);
      const n = S(d, 4, 3, 2);
      for (let k = 0; k < n; k++) {
        const t = k / n, r = 1.75 * (1 - t * 0.72), y = 0.7 + t * 4.4;
        m.color(col).lathe(0, y, 0, [[0, r * 0.55, mix(col, C.plum, 0.2)], [0.12, r, col], [0.75, r * 0.62, mix(col, W, 0.75)], [1.75, 0.04, W]], g, { capB: false });
      }
    },
  },
  palm: {
    shadows: [{ x: 0, z: 0, r: 2.1, h: 6 }], solids: [{ x: 0, z: 0, r: 0.35, y0: 0, y1: 4 }],
    build(m, d, v) {
      const L = 0.9 + v;
      m.color(hex('#D9A98C')).tube([[0, -0.4, 0], [L * 0.15, 1.6, 0], [L * 0.5, 3.4, 0], [L, 5, 0]], 0.3, S(d, 7, 5, 4), 0.17);
      m.set({ sway: 0.8 });
      const n = S(d, 8, 6, 4), a0 = v * 6;
      for (let k = 0; k < n; k++) {
        const a = a0 + (k / n) * TAU, cx = Math.cos(a), cz = Math.sin(a), px = -cz * 0.42, pz = cx * 0.42;
        const col = k & 1 ? hex('#5FD3A5') : hex('#86E3A8');
        const P = (r, y, w) => [[L + cx * r + px * w, 5 + y, cz * r + pz * w], [L + cx * r - px * w, 5 + y, cz * r - pz * w]];
        const [a1, b1] = P(0.1, 0.05, 0.4), [a2, b2] = P(1.4, 0.55, 1.1), [a3, b3] = P(2.7, -0.55, 0.15);
        m.color(col); m.quad(a1, a2, b2, b1, true); m.color(mix(col, C.butter, 0.35)); m.quad(a2, a3, b3, b2, true);
      }
      m.set({ sway: 0 });
      if (d < 2) for (let k = 0; k < 3; k++) m.color(hex('#FF9CC6')).ball(L + Math.cos(k * 2.1) * 0.25, 4.8, Math.sin(k * 2.1) * 0.25, 0.2, 0.2, 0.2, S(d, 7, 5, 4), 5);
    },
  },
  bouncer: { // giant trampoline mushroom
    shadows: [{ x: 0, z: 0, r: 2.1, h: 2 }], solids: [{ x: 0, z: 0, r: 2.05, y0: 0, y1: 1.75, bounce: 1 }],
    build(m, d, v) {
      const col = pick(['#FF7FB0', '#A98BFF', '#4FC9E8', '#FF9A72'].map(hex), v), g = S(d, 18, 11, 7);
      m.color(CREAM).lathe(0, -0.3, 0, [[0, 0.95], [0.5, 0.7], [1.3, 0.78], [1.45, 1.3]], g, { capB: false });
      m.color(mix(col, CREAM, 0.6)).lathe(0, 0, 0, [[1.12, 0.6], [1.0, 1.9]], g, { capB: false, open: true });
      m.set({ gloss: 0.6 }).color(col).lathe(0, 0, 0, [[1.0, 1.95], [1.18, 2.16], [1.45, 1.95], [1.66, 1.35], [1.76, 0.6], [1.78, 0.05]], g);
      if (d < 2) for (let k = 0; k < 7; k++) { const a = k * 0.9 + v * 5, r = k === 0 ? 0 : 1.38; m.color(W, 0.25).ball(Math.cos(a) * r, k === 0 ? 1.72 : 1.56, Math.sin(a) * r, 0.3, 0.1, 0.3, S(d, 8, 5, 4), 4); }
      m.set({ gloss: 0 });
    },
  },
  glowshroom: {
    shadows: [{ x: 0, z: 0, r: 0.7, h: 0.6, k: 0.4 }], solids: [],
    build(m, d, v) {
      if (d === 2) return;
      const col = pick(['#7FF0E0', '#C9A2FF', '#FF9FD0'].map(hex), v);
      for (let k = 0; k < 3; k++) {
        const a = k * 2.2 + v * 6, x = Math.cos(a) * 0.45 * (k ? 1 : 0), z = Math.sin(a) * 0.45 * (k ? 1 : 0), h = 0.9 - k * 0.22;
        m.color(CREAM).cyl(x, -0.1, z, 0.09, h, S(d, 6, 4, 4), 0.06);
        m.color(col, 0.8).lathe(x, h - 0.15, z, [[0, 0.32], [0.12, 0.3], [0.26, 0.17], [0.3, 0.02]], S(d, 9, 6, 4), { capB: false });
      }
    },
  },
  bigshroom: { // Whisperwood canopy
    shadows: [{ x: 0, z: 0, r: 3.6, h: 9 }], solids: [{ x: 0, z: 0, r: 0.85, y0: 0, y1: 6.5 }],
    build(m, d, v) {
      const col = pick(['#66D9C4', '#B08CFF', '#FF8FC0', '#6FB9FF'].map(hex), v), g = S(d, 18, 11, 7), b = 0.5 + v * 0.7;
      m.color(mix(CREAM, col, 0.16)).tube([[0, -0.6, 0], [b * 0.3, 2.4, 0], [b * 0.8, 5, 0], [b, 7.3, 0]], 0.95, S(d, 9, 6, 5), 0.5);
      m.color(mix(col, CREAM, 0.55), 0.35).lathe(b, 0, 0, [[7.1, 0.5], [6.5, 3.6]], g, { capB: false, open: true });
      m.color(col, 0.1).lathe(b, 0, 0, [[6.4, 3.7], [6.75, 3.95], [7.6, 3.4], [8.5, 2.2], [9, 1], [9.1, 0.05]], g);
      if (d < 2) for (let k = 0; k < 9; k++) { const a = k * 0.7 + v * 5, r = k % 3 === 0 ? 1.4 : 2.9; m.color(W, 0.7).ball(b + Math.cos(a) * r, k % 3 === 0 ? 8.86 : 8.0, Math.sin(a) * r, 0.38, 0.16, 0.38, S(d, 7, 5, 4), 4); }
    },
  },
  topiary: {
    shadows: [{ x: 0, z: 0, r: 0.9, h: 2 }], solids: [{ x: 0, z: 0, r: 0.55, y0: 0, y1: 2 }],
    build(m, d, v) {
      m.color(pick(HOUSE, v)[1]); rbox(m, 0, -0.1, 0, 1, 0.75, 1, { seg: S(d, 12, 8, 6), bevel: 0.1, foot: 0.8 });
      m.color(hex('#A9727E')).cyl(0, 0.5, 0, 0.09, 1, 5);
      m.set({ sway: 0.2 }); const leaf = hex('#6FD6A8'); if (d) puff(m, 0, 1.75, 0, 0.72, leaf, d, 1);
      else { m.ball(0, 1.75, 0, 0.72, 0.72, 0.72, 18, 12, (cp) => (cp > 0 ? mix(leaf, W, cp * 0.38) : mix(leaf, C.plum, -cp * 0.16))); for (let k = 0; k < 11; k++) flowerOn(m, 0, 1.75, 0, 0.715, 1, k * 2.4, -0.55 + k * 0.14, 0.17, pick(BLOSSOMS, (k * 0.37) % 1)); }
      m.set({ sway: 0 }); if (d === 0) bowShape(m, 0, 0.92, 0.12, 0.3, C.rose, 1);
    },
  },
  house, boutique, // the homes round the plaza: homes.js
  wishfountain, // the big one in the plaza
  fountain: {
    shadows: [{ x: 0, z: 0, r: 4.2, h: 2.5, solid: 1 }],
    solids: [{ x: 0, z: 0, r: 4.1, y0: 0, y1: 0.75 }, { x: 0, z: 0, r: 1.0, y0: 0, y1: 4.6 }],
    build(m, d) {
      const g = S(d, 26, 16, 10);
      m.color(CREAM).lathe(0, -0.3, 0, [[0, 4.3], [0.75, 4.15], [1.02, 4.25], [1.06, 3.8], [0.8, 3.7], [0.55, 3.6]], g, { capB: false });
      m.set({ gloss: 1, sparkle: 0.8 }).color(hex('#8FE0F5'), 0.15).lathe(0, 0, 0, [[0.5, 3.75], [0.52, 0.02]], g); m.set({ gloss: 0, sparkle: 0 });
      m.color(hex('#FFD3E4')).lathe(0, 0.2, 0, [[0, 1], [0.8, 0.5], [1.7, 0.42], [2, 1.5], [2.35, 2.05], [2.42, 1.85], [2.2, 1.6]], g, { capB: false });
      m.set({ gloss: 1, sparkle: 0.8 }).color(hex('#8FE0F5'), 0.15).lathe(0, 0, 0, [[2.42, 1.85], [2.46, 0.02]], g); m.set({ gloss: 0, sparkle: 0 });
      m.color(CREAM).lathe(0, 2.4, 0, [[0, 0.4], [0.9, 0.24], [1.1, 0.7], [1.25, 0.9]], g);
      m.set({ gloss: 1 }).color(GOLD, 0.25).extrude(heartOutline(0.8, S(d, 24, 14, 10)), 0.35, 0, 4.7, 0).set({ gloss: 0 });
      scallops(m, 4.15, 0.72, 20, 0.34, C.blush, W, d);
    },
  },
  lamp: {
    shadows: [{ x: 0, z: 0, r: 0.35, h: 3, k: 0.4 }], solids: [{ x: 0, z: 0, r: 0.22, y0: 0, y1: 3 }], lamp: 3.35,
    build(m, d) {
      m.color(C.lilac).lathe(0, -0.2, 0, [[0, 0.3], [0.4, 0.2], [0.55, 0.09], [3, 0.07]], S(d, 8, 5, 4));
      if (d < 2) m.tube([[0, 2.8, 0], [0.1, 2.9, 0], [0.22, 3.0, 0]], 0.05, 4);
      m.color(hex('#FFEFB8'), 1).ball(0, 3.3, 0, 0.34, 0.38, 0.34, S(d, 10, 7, 5), S(d, 7, 5, 4));
      if (d === 0) bowShape(m, 0, 2.72, 0.1, 0.3, C.blush, 2);
      m.color(C.rose).lathe(0, 3.55, 0, [[0, 0.42], [0.1, 0.3], [0.3, 0.04]], S(d, 8, 6, 4));
    },
  },
  bench: {
    shadows: [{ x: 0, z: 0, r: 0.9, h: 0.6, k: 0.45 }], solids: [{ x: 0, z: 0, hx: 1, hz: 0.35, y0: 0, y1: 0.55 }],
    build(m, d, v) {
      if (d === 2) return;
      const c = pick(HOUSE, v)[1];
      m.color(c); rbox(m, 0, 0.42, 0, 2.1, 0.14, 0.7, { seg: 10, bevel: 0.05 });
      m.color(mix(c, W, 0.3)); rbox(m, 0, 0.7, -0.32, 2.1, 0.55, 0.12, { seg: 10, bevel: 0.05 });
      m.color(CREAM); for (const x of [-0.8, 0.8]) rbox(m, x, -0.1, 0, 0.16, 0.6, 0.55, { seg: 8, bevel: 0.03 });
      if (d === 0) { m.color(CREAM).extrude(heartOutline(0.19, 16), 0.17, 0, 0.99, -0.32); for (const s of [-1, 1]) m.color(s > 0 ? C.butter : C.blush).ball(s * 0.74, 0.74, -0.17, 0.21, 0.19, 0.09, 12, 7); }
    },
  },
  fence: {
    shadows: [{ x: 0, z: 0, r: 1.2, h: 0.7, k: 0.3 }], solids: [{ x: 0, z: 0, hx: 1.5, hz: 0.12, y0: 0, y1: 0.95 }],
    build(m, d) {
      if (d === 2) return;
      m.color(W); for (const y of [0.35, 0.72]) m.tube([[-1.5, y, 0], [1.5, y, 0]], 0.06, S(d, 5, 4, 3));
      for (const x of [-1, 0, 1]) { m.color(W).cyl(x, -0.4, 0, 0.09, 1.4, S(d, 6, 4, 4)); if (d === 0) m.color(C.blush).ball(x, 1.05, 0, 0.13, 0.13, 0.13, 6, 5); }
    },
  },
  ...FARM_PROPS, // the walk-in barn and the rest of the farm: farm.js
  bale: {
    shadows: [{ x: 0, z: 0, r: 0.95, h: 1 }], solids: [{ x: 0, z: 0, r: 0.9, y0: 0, y1: 1.15 }],
    build(m, d) { m.color(hex('#FFE28F')).lathe(0, -0.1, 0, [[0, 0.85], [0.2, 0.98], [1.0, 0.98], [1.2, 0.8]], S(d, 14, 8, 6)); if (d < 2) { m.color(C.rose); m.torus(0, 0.5, 0, 0.98, 0.05, 14, 4, 0, TAU, 'y'); } },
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
      m.color(W).tube([[-4.6, -0.5, 0], [-4.6, 1.2, 0]], 0.24, 6).tube([[4.6, -0.5, 0], [4.6, 1.2, 0]], 0.24, 6);
      m.torus(0, 1.2, 0, 4.6, 0.22, S(d, 22, 14, 8), S(d, 6, 4, 4), 0, Math.PI, 'z');
      m.set({ sway: 0.12 });
      const n = S(d, 17, 11, 7); for (let k = 0; k < n; k++) { const a = (k / (n - 1)) * Math.PI, c = pick(BLOSSOMS, (k * 0.31 + v) % 1); puff(m, Math.cos(a) * 4.6, 1.2 + Math.sin(a) * 4.6, 0, 0.42 + (k % 3) * 0.1, c, d + (d < 2 ? 1 : 0), 1); }
      m.set({ sway: 0 });
    },
  },
  pier: {
    shadows: [], solids: [{ x: 0, z: 14, hx: 2.4, hz: 15, y0: 0, y1: 1.35 }, { x: 0, z: 31, r: 5, y0: 0, y1: 1.35 }],
    build(m, d) {
      const n = S(d, 24, 12, 4), L = 30;
      for (let k = 0; k < n; k++) { m.color(k & 1 ? hex('#FFE3CF') : hex('#FFCFDD')); m.box(0, 1.12, -1 + (k + 0.5) * (L / n), 4.8, 0.22, (L / n) * 0.93); }
      m.color(hex('#FFE3CF')).lathe(0, 1.1, 31, [[0, 5], [0.24, 5]], S(d, 24, 16, 10));
      if (d < 2) for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { m.color(W).cyl(s * 2.4, -4, 1 + k * 5, 0.17, 6.2, 6); m.color(C.rose).ball(s * 2.4, 2.3, 1 + k * 5, 0.24, 0.24, 0.24, 7, 5); }
    },
  },
  parasol: {
    shadows: [{ x: 0, z: 0, r: 1.7, h: 2.4 }], solids: [{ x: 0, z: 0, r: 0.15, y0: 0, y1: 2.3 }],
    build(m, d, v) {
      const c = pick(HOUSE, v)[1]; m.color(W).cyl(0, -0.4, 0, 0.06, 3, 5);
      const n = 8; for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU, b = ((k + 1) / n) * TAU, P = (t, r, y) => [Math.sin(t) * r, y, Math.cos(t) * r];
        m.color(k & 1 ? W : c).quad(P(a, 1.8, 2.05), P(b, 1.8, 2.05), P(b, 1.1, 2.45), P(a, 1.1, 2.45), true); m.tri3(P(a, 1.1, 2.45), P(b, 1.1, 2.45), [0, 2.65, 0], true);
      }
      if (d < 2) { m.color(mix(c, W, 0.4)); rbox(m, 1.3, 0.02, 0.6, 1, 0.1, 2.1, { seg: 8, bevel: 0.04 }); }
    },
  },
  shell: {
    shadows: [{ x: 0, z: 0, r: 0.6, h: 0.5, k: 0.4 }], solids: [],
    build(m, d, v) {
      if (d === 2) return; const c = pick(['#FFC1D8', '#FFE1B8', '#D9CBFF'].map(hex), v);
      m.set({ gloss: 0.8, sparkle: 0.3 }); const n = S(d, 7, 5, 3); for (let k = 0; k < n; k++) { const a = -1.1 + (k / (n - 1)) * 2.2; m.color(k & 1 ? c : mix(c, W, 0.5)).ball(Math.sin(a) * 0.38, 0.12 + Math.cos(a) * 0.36, -0.05, 0.13, 0.36, 0.13, 6, 5); } if (d === 0) m.color(W, 0.15).ball(0, 0.1, 0.13, 0.1, 0.1, 0.1, 7, 5); m.set({ gloss: 0, sparkle: 0 });
    },
  },
  sandcastle: {
    shadows: [{ x: 0, z: 0, r: 1.7, h: 1.5 }], solids: [{ x: 0, z: 0, r: 1.5, y0: 0, y1: 1.2 }],
    build(m, d) {
      const c = hex('#FFDDAE'), g = S(d, 12, 8, 5); m.color(c); rbox(m, 0, -0.2, 0, 2.8, 1.1, 2.8, { seg: g, bevel: 0.15 });
      for (const [x, z, h] of [[-1, -1, 1.9], [1, -1, 1.9], [-1, 1, 1.6], [1, 1, 1.6], [0, 0, 2.5]]) { m.color(c).cyl(x, 0, z, 0.42, h, g, 0.36); m.color(mix(c, C.rose, 0.35)).cone(x, h, z, 0.46, 0.7, g); }
    },
  },
  stage: {
    shadows: [{ x: 0, z: 0, r: 5.4, h: 2 }], solids: [{ x: 0, z: 0, r: 5.6, y0: 0, y1: 0.5 }, { x: 0, z: -4.6, hx: 3.4, hz: 0.5, y0: 0, y1: 5 }],
    build(m, d) {
      const g = S(d, 30, 18, 10);
      m.color(hex('#7A5BD6')).lathe(0, -0.4, 0, [[0, 6], [0.8, 5.8], [0.9, 5.6]], g);
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; m.color(pick([C.rose, C.butter, C.sky, C.mint, C.lilac, C.peach], k / 6), 0.8).lathe(Math.sin(a) * 3.2, 0.5, Math.cos(a) * 3.2, [[0, 1.25], [0.05, 1.2]], S(d, 14, 9, 6)); }
      m.color(W, 0.8).lathe(0, 0.5, 0, [[0, 1.5], [0.05, 1.45]], S(d, 16, 10, 6));
      // clam-shell back
      const n = S(d, 9, 7, 5); for (let k = 0; k < n; k++) { const a = -1.15 + (k / (n - 1)) * 2.3; m.color(k & 1 ? C.blush : CREAM, 0.12).ball(Math.sin(a) * 3, 0.6 + Math.cos(a) * 3, -4.7, 0.85, 3, 0.5, S(d, 9, 6, 5), S(d, 7, 5, 4)); }
      if (d < 2) for (let k = 0; k < 18; k++) { const a = (k / 18) * TAU; m.color(hex('#FFF1B8'), 1).ball(Math.sin(a) * 5.75, 0.45, Math.cos(a) * 5.75, 0.16, 0.16, 0.16, 6, 4); }
    },
  },
  wheelbase: {
    shadows: [{ x: 0, z: 0, r: 8, h: 6, k: 0.35 }], solids: [{ x: 0, z: 0, hx: 4, hz: 2.6, y0: 0, y1: 0.55 }, { x: -4.6, z: 2, r: 0.4, y0: 0, y1: 5 }, { x: 4.6, z: 2, r: 0.4, y0: 0, y1: 5 }, { x: -4.6, z: -2, r: 0.4, y0: 0, y1: 5 }, { x: 4.6, z: -2, r: 0.4, y0: 0, y1: 5 }],
    build(m, d) {
      m.color(CREAM); rbox(m, 0, -0.5, 0, 9, 1, 5.6, { seg: S(d, 18, 12, 8), bevel: 0.15 });
      for (const z of [-2, 2]) for (const s of [-1, 1]) m.color(C.lilac).tube([[s * 4.6, -0.5, z], [0, 11, z * 0.8]], 0.32, S(d, 8, 6, 4), 0.24);
      m.color(GOLD).set({ gloss: 1 }).tube([[0, 11, -2], [0, 11, 2]], 0.45, S(d, 10, 7, 5)).set({ gloss: 0 });
    },
  },
  lily: {
    shadows: [], solids: [{ x: 0, z: 0, r: 1.35, y0: -3, y1: 0.16 }],
    build(m, d, v) {
      m.color(hex('#6FDDA6')).lathe(0, 0, 0, [[0.02, 1.3], [0.14, 1.45], [0.16, 1.3], [0.12, 0.2]], S(d, 14, 9, 6));
      if (v > 0.5 && d < 2) for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; m.color(k & 1 ? hex('#FFC3DE') : hex('#FF9CC8'), 0.2).ball(0.75 + Math.sin(a) * 0.26, 0.34, Math.cos(a) * 0.26, 0.17, 0.26, 0.17, 6, 4); }
    },
  },
  crystal: {
    shadows: [{ x: 0, z: 0, r: 0.9, h: 2 }], solids: [{ x: 0, z: 0, r: 0.75, y0: 0, y1: 2 }],
    build(m, d, v) {
      const c = pick(['#A9E4FF', '#D0B8FF', '#FFB8DA'].map(hex), v); m.set({ gloss: 1, sparkle: 1 });
      const n = S(d, 5, 3, 1); for (let k = 0; k < n; k++) {
        const a = k * 1.3 + v * 6, h = 2.6 - k * 0.4, r = 0.36 - k * 0.03, L = k ? 0.75 : 0;
        const x = Math.cos(a) * L, z = Math.sin(a) * L;
        m.color(mix(c, W, 0.1 * k), 0.35).loft([{ p: [x * 0.6, -0.3, z * 0.6], rx: r * 0.8 }, { p: [x * 1.1, h * 0.7, z * 1.1], rx: r }, { p: [x * 1.35, h, z * 1.35], rx: 0.02 }], 5);
      } m.set({ gloss: 0, sparkle: 0 });
    },
  },
  rock: {
    shadows: [{ x: 0, z: 0, r: 1, h: 0.8 }], solids: [{ x: 0, z: 0, r: 0.9, y0: 0, y1: 0.85 }],
    build(m, d, v) { const c = pick(['#CDBBEA', '#E3D3F2', '#B9C9EE'].map(hex), v); const moss = hex('#A6EBC0'), dk = mix(c, C.plum, 0.16);
      m.ball(0, 0.3, 0, 1, 0.62, 1, S(d, 11, 8, 6), S(d, 7, 5, 4), (cp, nx) => (cp > 0.55 + nx * 0.4 ? mix(c, moss, 0.75) : cp > 0 ? mix(c, W, cp * 0.38) : mix(c, dk, -cp)));
      if (d === 0) flowerOn(m, 0, 0.3, 0, 1, 0.62, v * 9, 0.8, 0.16, pick(BLOSSOMS, v)); if (d < 2) puff(m, 0.75, 0.12, 0.4, 0.55, c, d, 0.7); },
  },
  bush: {
    shadows: [{ x: 0, z: 0, r: 1, h: 0.8, k: 0.45 }], solids: [],
    build(m, d, v) {
      if (d === 2) return; const c = pick(['#77D9AE', '#92E3A0', '#69CDB9'].map(hex), v); m.set({ sway: 0.25 });
      if (d) puff(m, 0, 0.42, 0, 0.72, c, d); else m.ball(0, 0.42, 0, 0.72, 0.62, 0.72, 13, 8, (cp) => (cp > 0 ? mix(c, W, cp * 0.38) : mix(c, C.plum, -cp * 0.16))); puff(m, 0.62, 0.3, 0.2, 0.5, c, d); puff(m, -0.55, 0.3, -0.1, 0.52, c, d);
      if (d === 0) for (let k = 0; k < 7; k++) { const [x, y, z, R] = [[0, 0.42, 0, 0.72], [0.62, 0.3, 0.2, 0.5], [0, 0.42, 0, 0.72], [-0.55, 0.3, -0.1, 0.52]][k % 4], s = x ? Math.sign(x) : 0; flowerOn(m, x, y, z, R, 0.86, s ? (s > 0 ? 0 : Math.PI) + (k > 3 ? 1.1 : -0.8) : k * 1.35 + v * 9, 0.45 + (k % 3) * 0.2, 0.17, pick(BLOSSOMS, (k * 0.29 + v) % 1)); }
      m.set({ sway: 0 });
    },
  },
  sunflower: {
    shadows: [{ x: 0, z: 0, r: 0.5, h: 1, k: 0.35 }], solids: [],
    build(m, d, v) {
      if (d === 2) return; const h = 1.7 + v * 0.9; m.set({ sway: 0.35 });
      m.color(hex('#6CCB8A')).tube([[0, -0.2, 0], [0.05, h * 0.5, 0], [0, h, 0.05]], 0.06, 4);
      m.color(hex('#FFC93D')); m.extrude(Array.from({ length: S(d, 20, 12, 8) }, (_, k, n = S(d, 20, 12, 8)) => { const a = (k / n) * TAU, r = k & 1 ? 0.32 : 0.55; return [Math.cos(a) * r, Math.sin(a) * r]; }), 0.06, 0, h, 0.12);
      m.color(hex('#A8623F')).ball(0, h, 0.17, 0.24, 0.24, 0.1, 8, 5); m.set({ sway: 0 });
    },
  },
  cloud: { // floating garden island. y is set by the layout, solids double as platforms
    shadows: [{ x: 0, z: 0, r: 5, h: 3, k: 0.3 }], solids: [{ x: 0, z: 0, r: 5.2, y0: -1.6, y1: 0.02, platform: 1 }], air: 1,
    build(m, d, v) {
      const cw = hex('#FFF8FF'), g = d; m.ao = null; // no ground below, so no ground shade
      m.color(hex('#A6EBC0')).lathe(0, 0, 0, [[-0.7, 5.4], [-0.25, 5.5], [0, 5.1], [0.04, 0.05]], S(d, 22, 14, 9));
      const n = S(d, 9, 7, 5); for (let k = 0; k < n; k++) { const a = (k / n) * TAU + v; m.color(cw, 0.5); puff(m, Math.cos(a) * 4.4, -1.1, Math.sin(a) * 4.4, 1.9 + noise(k, v * 9) * 0.6, k & 1 ? cw : mix(cw, C.blush, 0.3), g + (g < 2 ? 1 : 0), 0.72); }
      m.color(cw, 0.5); puff(m, 0, -2.1, 0, 3.4, mix(cw, C.blush, 0.22), g, 0.6); m.color(cw, 0);
      m.push(2.6, 0, -2, v * 6, 0.62); PROPS.blossom.build(m, d, v); m.pop();
      if (d < 2) { m.push(-2.6, 0, 1.4, 0, 0.8); PROPS.bush.build(m, d, v); m.pop(); }
    },
  },
  lighthouse: {
    shadows: [{ x: 0, z: 0, r: 2.9, h: 14, solid: 1 }], solids: [{ x: 0, z: 0, r: 2.8, y0: 0, y1: 15 }], lamp: 14,
    build(m, d) {
      const g = S(d, 18, 11, 7); for (let k = 0; k < 6; k++) { const r0 = 2.7 - k * 0.2, r1 = r0 - 0.2; m.color(k & 1 ? C.blush : W).lathe(0, -1 + k * 2.2, 0, [[0, r0], [2.2, r1]], g, { capB: k === 5 }); }
      m.color(CREAM).lathe(0, 12.1, 0, [[0, 2.1], [0.4, 2.2], [0.45, 1.2]], g); m.color(hex('#FFF1B0'), 1).cyl(0, 12.5, 0, 1, 1.7, g); m.color(C.rose).lathe(0, 14.2, 0, [[0, 1.7], [0.5, 1.4], [1.5, 0.4], [2.2, 0.03]], g);
      door(m, 0, 0, 2.75, 1.3, 2.3, C.rose, d); windowPane(m, 0, 6, 2.05, 0.7, 1.1, d);
    },
  },
  planter: {
    shadows: [{ x: 0, z: 0, r: 1.2, h: 0.5, k: 0.4 }], solids: [{ x: 0, z: 0, r: 1.15, y0: 0, y1: 0.55 }],
    build(m, d, v) {
      m.color(CREAM).lathe(0, -0.2, 0, [[0, 1.05], [0.65, 1.2], [0.8, 1.15], [0.72, 1]], S(d, 16, 10, 7)); m.set({ sway: 0.15 });
      if (d === 0) { puff(m, 0, 0.5, 0, 1.02, hex('#77D9AE'), 0, 0.42); for (let k = 0; k < 19; k++) flowerOn(m, 0, 0.5, 0, 1.02, 0.42, k * 2.4, 0.98 - k * 0.046, 0.25, pick(BLOSSOMS, (k * 0.27 + v) % 1)); }
      else for (let k = 0; k < S(d, 10, 6, 4); k++) { const a = k * 2.4, r = Math.sqrt(k / 10) * 0.95; puff(m, Math.cos(a) * r, 0.68, Math.sin(a) * r, 0.33, pick(BLOSSOMS, (k * 0.27 + v) % 1), d + (d < 2 ? 1 : 0), 0.9); } m.set({ sway: 0 });
    },
  },
};
