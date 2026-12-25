// Lindenlight: the lie of the land. Pure numbers, no props: terrain.js reads this before anything is built.
// All coordinates here are local: 0, 0 is the middle of the isle. The coast and beach are made by terrain.js outside r - 14.
// A flat old town, a canal that runs round the miller's island and out to the western sea, and Lantern Hill.
import { fbm, lerp, smooth, TAU } from '../../core/math.js';

export const BASE = 2.3;                          // the height of the town
export const HILL = { x: 39, z: -37, h: 4.4 };    // Lantern Hill
export const SQUARE = { x: 2, z: -5, r: 16.5 };   // the cobbled market square
export const BED = -1.5, BANK = 5.8;              // canal floor, and how far from its middle the banks reach

// ---------------------------------------------------------------- the canal: one closed loop and a way out to sea
const CTRL = [[-19, -8], [-20, -21], [-29, -30], [-42, -29], [-51, -19], [-53, -4], [-47, 9], [-35, 16.5], [-23.5, 12], [-19, 3]];
export const LOOP = (() => { // [x, z, distance along] in a closed ring
  const out = [], n = CTRL.length, P = (k) => CTRL[(k + n) % n];
  for (let k = 0; k < n; k++) {
    const [a, b, c, d] = [P(k - 1), P(k), P(k + 1), P(k + 2)];
    for (let s = 0; s < 8; s++) {
      const t = s / 8, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (-a[q] + 3 * b[q] - 3 * c[q] + d[q]) * t3)));
    }
  }
  let s = 0; for (let k = 0; k < out.length; k++) { out[k][2] = s; const q = out[(k + 1) % out.length]; s += Math.hypot(q[0] - out[k][0], q[1] - out[k][1]); }
  out.len = s;
  return out;
})();
const OUT = [[-52.5, -5], [-64, -3], [-74, -6], [-92, -5]];
export const CENTRE = { x: -36, z: -7 };          // the middle of the miller's island

const seg = (x, z, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return [Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), t];
};
const hit = [99, 0];
/** how far from the middle of the water, and how far round the loop: [distance, along] (the array is reused) */
export function canalAt(x, z) {
  hit[0] = 99; hit[1] = 0;
  if (x > -10 || z < -40 || z > 28) return hit;
  for (let k = 0; k < LOOP.length; k++) {
    const a = LOOP[k], b = LOOP[(k + 1) % LOOP.length];
    if (Math.abs(x - a[0]) > 14 || Math.abs(z - a[1]) > 14) continue;
    const [d, t] = seg(x, z, a, b);
    if (d < hit[0]) { hit[0] = d; hit[1] = a[2] + t * Math.hypot(b[0] - a[0], b[1] - a[1]); }
  }
  if (x < -46) for (let k = 0; k < OUT.length - 1; k++) { const [d] = seg(x, z, OUT[k], OUT[k + 1]); if (d < hit[0]) { hit[0] = d; hit[1] = 400 + x; } }
  return hit;
}
/** a point s metres round the loop: [x, z, heading, outward nx, outward nz] */
export function loopPoint(s, out = [0, 0, 0, 0, 0]) {
  const L = LOOP.len; s = ((s % L) + L) % L;
  let lo = 0, hi = LOOP.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (LOOP[m][2] <= s) lo = m; else hi = m - 1; }
  const a = LOOP[lo], b = LOOP[(lo + 1) % LOOP.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = (s - a[2]) / len;
  const dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len;
  out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t; out[2] = Math.atan2(dx, dz); out[3] = dz; out[4] = -dx;
  if ((out[0] - CENTRE.x) * out[3] + (out[1] - CENTRE.z) * out[4] < 0) { out[3] = -out[3]; out[4] = -out[4]; }
  return out;
}

// ---------------------------------------------------------------- painted ground
const rgb = (h) => [(h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const blend = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const STONES = [rgb(0xEFD3C6), rgb(0xE6C2C9), rgb(0xD9C6E0), rgb(0xF3DFC4), rgb(0xDDBBC2)];
const MORTAR = rgb(0x9C7895), RIM = rgb(0xD9859A), GOLDEN = rgb(0xF2CC88), QUAY = rgb(0xD8C4D9), QUAY2 = rgb(0xC9AFCB), BEDC = rgb(0x9ED8D4), BEDD = rgb(0x6FB9C6);
const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/** lanes of small cobbles: [from, to, half width] */
export const LANES = [
  [[2, -5], [-4, -27], 3], [[2, -5], [22, 2], 2.4], [[-12, -16], [-4, -12], 2],
  [[-27, -16], [-35, -12], 1.6], [[-35, -12], [-36, 1], 1.6], [[-36, 1], [-34.5, 9.5], 1.8], [[-28.5, 1], [-36, 2], 1.5], [[-13.5, -4], [-6, -4], 1.6],
  [[-34.5, 24], [-14, 22], 2], [[-14, 22], [5, 18], 2], [[9, 20], [30, 11], 1.8], [[14, -12], [31, -8], 1.8], [[-4, -20], [13, -28], 1.8],
];
const off = { k: 1, grow: 0, c: null };

export default {
  id: 'linden', name: 'Lindenlight', icon: '🏘️', x: -120, z: -329, r: 78, color: '#FFB46B', grass: '#A5DDA0',
  lantern: [0, 12],                     // where its Heart Lantern stands
  way: [[-48,-104],[-70,-160],[-88,-214],[-106,-276],[-120,-329]], // the causeway from the first island, in world coordinates
  paths: [[[17, -9], [27, -17], [33, -28], [39, -37]]], // up Lantern Hill
  /** height in metres at a local point; q = distance from the middle */
  land(x, z, q) {
    let h = BASE + (fbm(x * 0.03 - 120, z * 0.03 - 329, 3) - 0.5) * 2.2 * smooth(38, 60, q);
    h += HILL.h * (1 - smooth(5.5, 18, Math.hypot(x - HILL.x, z - HILL.z)));
    const c = canalAt(x, z)[0];
    if (c < BANK) h = lerp(BED, h, smooth(2.2, BANK, c));
    return h;
  },
  /** paint your own ground: return { c: [r, g, b], k: how strongly 0..1, grow: flowers 0..1 }, or null for grass */
  ground(x, z, h, n1, n2) {
    const [cd, along] = canalAt(x, z);
    if (cd < BANK + 0.9) { // the canal: a bed, a coping of big stones, and a soft edge of turf
      let c;
      if (h < -0.15) c = blend(BEDC, BEDD, Math.min(1, -h / 1.4));
      else {
        const row = Math.floor(cd / 1.05), u = along / 2.1 + row * 0.5, joint = Math.min(u - Math.floor(u), 1 - u + Math.floor(u)) * 2.1, edge = Math.min(cd / 1.05 - row, 1 - cd / 1.05 + row) * 1.05;
        c = [QUAY, QUAY2, STONES[0], STONES[3]][Math.floor(hash(Math.floor(u), row) * 4)];
        c = blend(c, MORTAR, Math.max(0, 1 - Math.min(joint, edge) / 0.42) * 0.9);
        if (h < 0.35) c = blend(c, BEDD, 0.45);
      }
      off.c = c; off.k = 1 - smooth(BANK + 0.1, BANK + 0.9, cd); off.grow = 1 - off.k; return off;
    }
    // the market square: rings of cobbles round a golden rose
    const sx = x - SQUARE.x, sz = z - SQUARE.z, d = Math.hypot(sx, sz);
    if (d < SQUARE.r + 1.2) {
      const a = Math.atan2(sz, sx), W = 1.5, ring = Math.floor(d / W), n = Math.max(6, Math.round((ring + 0.5) * W * TAU / 1.9)), u = (a / TAU + 0.5) * n + (ring & 1) * 0.5;
      const joint = Math.min(u - Math.floor(u), 1 - u + Math.floor(u)) * (d * TAU / n), edge = Math.min(d / W - ring, 1 - d / W + ring) * W;
      let c = STONES[Math.floor(hash(Math.floor(u) % n, ring) * STONES.length)];
      if (ring % 4 === 3) c = blend(c, RIM, 0.6);
      c = blend(c, MORTAR, Math.max(0, 1 - Math.min(joint, edge) / 0.4) * 0.85);
      const petal = 2.6 + 1.5 * Math.abs(Math.cos(a * 2.5)); // a five-petalled flower of golden stone at the heart
      if (d < petal) c = blend(c, GOLDEN, 0.72);
      else if (d < petal + 0.6) c = RIM;
      if (d > SQUARE.r - 0.9) c = blend(RIM, c, n2 * 0.35);
      off.c = c; off.k = 1 - smooth(SQUARE.r, SQUARE.r + 1.2, d); off.grow = 1 - off.k; return off;
    }
    let best = 9;
    for (const [a, b, w] of LANES) {
      if (Math.abs(x - (a[0] + b[0]) / 2) > Math.abs(a[0] - b[0]) / 2 + 4 || Math.abs(z - (a[1] + b[1]) / 2) > Math.abs(a[1] - b[1]) / 2 + 4) continue;
      best = Math.min(best, seg(x, z, a, b)[0] - w);
    }
    if (best < 0.7) { // little round setts
      const gx = x / 0.9 + (Math.floor(z / 0.9) & 1) * 0.5, gz = z / 0.9, ex = Math.min(gx - Math.floor(gx), 1 - gx + Math.floor(gx)), ez = Math.min(gz - Math.floor(gz), 1 - gz + Math.floor(gz));
      let c = STONES[Math.floor(hash(Math.floor(gx), Math.floor(gz)) * STONES.length)];
      c = blend(c, MORTAR, Math.max(0, 1 - Math.min(ex, ez) * 0.9 / 0.24) * 0.55);
      off.c = c; off.k = (1 - smooth(-0.3, 0.7, best)) * 0.96; off.grow = 1 - off.k; return off;
    }
    return null;
  },
};
