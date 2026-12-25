// Stone viaducts over the sea and the causeways, the snow arches on the mountain, and the little level crossings.
// A viaduct segment is one span: from its pier at s0 to the next one at s1.
import { mix, C, RAIL } from '../../brand.js';
import { TAU } from '../../core/math.js';
import { frames, frameAt, sweep, cap, block, dome, pt } from './shapes.js';
import { every } from './track.js';
import { CROWN } from './earth.js';

export const DECK = { half: 2.45, soffit: -1.35, pier: 1.75, rise: 3.0 };
const S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);
const hash = (n) => { const v = Math.sin(n * 191.7 + 2.9) * 43758.5453; return v - Math.floor(v); };

/** how high an arch springs: a gentle half round, never dipping to the water */
export const archRise = (line, s0, s1) => Math.min(DECK.rise, (s1 - s0) * 0.34, Math.max(1.2, line.at((s0 + s1) / 2).y + DECK.soffit - 1.4));
const arch = (t) => Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2)); // 0 at both springings, 1 at the crown

/** the stone deck with its cornice */
function deck(m, d, line, seg, O) {
  const F = frames(line, seg.s0, seg.s1, S(d, 3, 4, 8)), K = DECK.half, top = RAIL.stone, low = RAIL.stone2;
  const sec = d < 2
    ? [[-1.9, DECK.soffit, low], [-2.2, -0.95, low], [-K, -0.86, top], [-K, CROWN, mix(top, C.white, 0.35)], [-1.85, CROWN, top], [1.85, CROWN, top], [K, CROWN, mix(top, C.white, 0.35)], [K, -0.86, top], [2.2, -0.95, low], [1.9, DECK.soffit, low]]
    : [[-1.9, DECK.soffit, low], [-K, CROWN, top], [K, CROWN, top], [1.9, DECK.soffit, low]];
  sweep(m, F, sec, O);
  for (const [k, way, open] of [[0, -1, seg.open0], [F.length - 1, 1, seg.open1]]) if (open) cap(m, F[k], sec, way, O, low);
}

/** the arch under a span: two stone faces, the curved underside and, near by, a ring of voussoirs */
function archWork(m, d, line, seg, O) {
  const half = DECK.pier / 2 - 0.15, s0 = seg.s0 + half, s1 = seg.s1 - half, rise = archRise(line, seg.s0, seg.s1), W = 1.88;
  const n = S(d, 12, 7, 4), F = Array.from({ length: n + 1 }, (_, k) => frameAt(line, s0 + (s1 - s0) * k / n));
  const low = F.map((_, k) => DECK.soffit - rise * (1 - arch(k / n)) - 0.04);
  const P = (k, lat, up) => { const p = pt(F[k], lat, up); return [p[0] - O[0], p[1] - O[1], p[2] - O[2]]; };
  for (let k = 0; k < n; k++) {
    m.col = mix(RAIL.stone, RAIL.stone2, 0.35);
    m.quad(P(k, -W, low[k]), P(k + 1, -W, low[k + 1]), P(k + 1, -W, DECK.soffit), P(k, -W, DECK.soffit)); // right face
    m.quad(P(k, W, low[k]), P(k, W, DECK.soffit), P(k + 1, W, DECK.soffit), P(k + 1, W, low[k + 1]));     // left face
    m.col = RAIL.stoneLo;
    m.quad(P(k, -W, low[k]), P(k, W, low[k]), P(k + 1, W, low[k + 1]), P(k + 1, -W, low[k + 1]));         // underside
    if (d === 0) for (const side of [-1, 1]) { // the ring of arch stones, standing a little proud of the face
      const x = side * (W + 0.06), col = k & 1 ? RAIL.stone : mix(RAIL.stone, C.white, 0.4), up = (j) => Math.min(DECK.soffit - 0.02, low[j] + 0.32);
      m.col = col;
      side < 0 ? m.quad(P(k, x, low[k] - 0.02), P(k + 1, x, low[k + 1] - 0.02), P(k + 1, x, up(k + 1)), P(k, x, up(k)))
        : m.quad(P(k, x, low[k] - 0.02), P(k, x, up(k)), P(k + 1, x, up(k + 1)), P(k + 1, x, low[k + 1] - 0.02));
    }
  }
  if (d === 0) { // a keystone with a little golden star on each face
    const mid = frameAt(line, (s0 + s1) / 2);
    for (const side of [-1, 1]) {
      block(m, mid, side > 0 ? W - 0.05 : -W - 0.16, side > 0 ? W + 0.16 : -W + 0.05, DECK.soffit - 0.45, DECK.soffit + 0.02, -0.22, 0.22, O, { col: mix(RAIL.stone, C.white, 0.5), faces: 'tlrfbu' });
      const p = pt(mid, side * (W + 0.18), DECK.soffit - 0.22);
      m.col = RAIL.gold; m.set({ gloss: 0.8 }).ball(p[0] - O[0], p[1] - O[1], p[2] - O[2], 0.11, 0.11, 0.11, 6, 4).set({ gloss: 0 });
    }
  }
}

/** a tapered pier with a plinth at the water and a capital under the deck */
function pier(m, d, line, s, rise, base, O) {
  const f = frameAt(line, s), top = f.y + DECK.soffit, spring = top - rise, n = S(d, 14, 10, 8);
  const x = f.x - O[0], z = f.z - O[2], y0 = base - O[1], ys = spring - O[1], yt = top - O[1];
  const half = DECK.pier / 2;
  m.push(x, 0, z, f.yaw);
  const ring = (y, rx, rz, col) => ({ p: [0, y, 0], rx, rz, col });
  const wave = (_, th) => { const c = Math.abs(Math.cos(th)), sn = Math.abs(Math.sin(th)); return [1 / Math.pow(c ** 4 + sn ** 4, 0.25)]; };
  const water = Math.max(y0 + 0.2, 0.25 - O[1]);
  const rings = d < 2 ? [
    ring(y0, 2.25, half + 0.55, RAIL.stoneLo), ring(water, 2.2, half + 0.5, RAIL.stoneLo), ring(water + 0.35, 1.95, half + 0.2, mix(RAIL.stone, C.white, 0.4)),
    ring(water + 0.55, 1.72, half + 0.02, RAIL.stone2), ring(ys - 0.35, 1.62, half - 0.08, RAIL.stone), ring(ys - 0.1, 2.02, half + 0.2, mix(RAIL.stone, C.white, 0.45)),
    ring(ys + 0.18, 2.02, half + 0.2, RAIL.stone), ring(ys + 0.3, 1.86, half - 0.02, RAIL.stone2), ring(yt + 0.02, 1.95, half - 0.02, RAIL.stone2),
  ] : [ring(y0, 2.2, half + 0.4, RAIL.stoneLo), ring(yt, 1.85, half - 0.05, RAIL.stone2)];
  m.loft(rings, n, { flat: true, wave, capA: false });
  m.pop();
}

/** posts, a golden rail and now and then a lantern along the edges */
function parapet(m, d, line, seg, O) {
  if (d === 2) return;
  const K = DECK.half - 0.14;
  for (const side of [-1, 1]) {
    if (seg.noRail === side) continue; // a platform stands here
    for (const [s, k] of every(seg.s0, seg.s1, d === 0 ? 2.4 : 4.8)) {
      const f = frameAt(line, s);
      block(m, f, side * K - 0.09, side * K + 0.09, CROWN - 0.02, CROWN + 0.62, -0.09, 0.09, O, { topIn: 0.03, col: mix(RAIL.stone, C.white, 0.5) });
      if (d === 0) { const p = pt(f, side * K, CROWN + 0.71); m.col = RAIL.gold; m.set({ gloss: 0.8 }).ball(p[0] - O[0], p[1] - O[1], p[2] - O[2], 0.1, 0.1, 0.1, 6, 4).set({ gloss: 0 }); }
    }
    const F = frames(line, seg.s0, seg.s1, d === 0 ? 2.4 : 4.8), x = side * K;
    m.set({ gloss: d === 0 ? 0.7 : 0 });
    sweep(m, F, [[x - 0.05, CROWN + 0.45, RAIL.brass], [x, CROWN + 0.55, RAIL.gold], [x + 0.05, CROWN + 0.45, RAIL.brass]], O);
    m.set({ gloss: 0 });
  }
  if (seg.lamp) { // a lantern post in the middle of this span, on alternate sides
    const f = frameAt(line, (seg.s0 + seg.s1) / 2), lat = seg.lamp * (DECK.half - 0.1), p = pt(f, lat, 0);
    const x = p[0] - O[0], y = p[1] - O[1] + CROWN, z = p[2] - O[2];
    m.color(RAIL.navy2).lathe(x, y - 0.1, z, [[0, 0.16], [0.3, 0.09], [1.7, 0.06]], S(d, 8, 5));
    m.color(RAIL.lamp, 1).ball(x, y + 1.9, z, 0.2, 0.25, 0.2, S(d, 9, 6), S(d, 7, 4));
    m.color(RAIL.gold).lathe(x, y + 2.08, z, [[0, 0.26], [0.1, 0.18], [0.26, 0.02]], S(d, 8, 5));
  }
}

export function viaduct(m, d, line, seg, O) {
  m.set({ gloss: 0, sparkle: 0, emissive: 0 });
  deck(m, d, line, seg, O);
  archWork(m, d, line, seg, O);
  pier(m, d, line, seg.s0, archRise(line, seg.s0, seg.s1), seg.base, O);
  if (seg.endPier) pier(m, d, line, seg.s1, archRise(line, seg.s0, seg.s1), seg.base1, O);
  parapet(m, d, line, seg, O);
}

export function viaductSolids(line, seg) {
  const out = [], n = Math.max(1, Math.round((seg.s1 - seg.s0) / 3)), len = (seg.s1 - seg.s0) / n;
  for (let i = 0; i < n; i++) {
    const f = frameAt(line, seg.s0 + (i + 0.5) * len);
    out.push({ x: f.x, z: f.z, ry: f.yaw, hx: DECK.half, hz: len / 2 + 0.1, y0: f.y + DECK.soffit, y1: f.y - 0.26, platform: 1 });
  }
  const rise = archRise(line, seg.s0, seg.s1);
  for (const [s, base] of [[seg.s0, seg.base], ...(seg.endPier ? [[seg.s1, seg.base1]] : [])]) {
    const f = frameAt(line, s);
    out.push({ x: f.x, z: f.z, ry: f.yaw, hx: 1.75, hz: DECK.pier / 2, y0: base - 1, y1: f.y + DECK.soffit - 0.05 - (rise > 0 ? 0 : 0), platform: 0 });
  }
  return out;
}

// ---------------------------------------------------------------- the snow arches on the ledge
export const ARCH = { half: 2.55, spring: 3.3 }; // posts at the sides, a half round over the train
export function snowArch(m, d, line, s, O, k) {
  const f = frameAt(line, s), R = ARCH.half, H = ARCH.spring, n = S(d, 14, 9, 6);
  const P = (lat, up, a = 0) => { const p = pt(f, lat, up, a); return [p[0] - O[0], p[1] - O[1], p[2] - O[2]]; };
  m.set({ gloss: 0, sparkle: 0, emissive: 0 });
  for (const side of [-1, 1]) {
    block(m, f, side * R - 0.32, side * R + 0.32, -1.2, 0.3, -0.42, 0.42, O, { topIn: 0.08, col: RAIL.stone2, topCol: RAIL.snow });
    block(m, f, side * R - 0.22, side * R + 0.22, 0.28, H, -0.28, 0.28, O, { topIn: 0.04, col: RAIL.stone });
    block(m, f, side * R - 0.3, side * R + 0.3, H - 0.22, H + 0.04, -0.38, 0.38, O, { topIn: 0.05, col: mix(RAIL.stone, C.white, 0.5), faces: 'tlrfbu' });
  }
  // the arch: rounded stone, snow lying on its back
  const at = (t, r, a) => P(Math.cos(t) * r, H + Math.sin(t) * r, a);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI, b = ((i + 1) / n) * Math.PI, col = i & 1 ? RAIL.stone : mix(RAIL.stone, C.white, 0.35);
    m.col = col;
    m.quad(at(a, R - 0.22, 0.28), at(a, R + 0.22, 0.28), at(b, R + 0.22, 0.28), at(b, R - 0.22, 0.28));
    m.quad(at(a, R + 0.22, -0.28), at(a, R - 0.22, -0.28), at(b, R - 0.22, -0.28), at(b, R + 0.22, -0.28));
    m.col = RAIL.stoneLo; m.quad(at(a, R - 0.22, -0.28), at(a, R - 0.22, 0.28), at(b, R - 0.22, 0.28), at(b, R - 0.22, -0.28));
    m.col = RAIL.snow; m.quad(at(a, R + 0.22, 0.28), at(a, R + 0.22, -0.28), at(b, R + 0.22, -0.28), at(b, R + 0.22, 0.28));
  }
  if (d === 2) return;
  for (let i = 1; i < 7; i++) { // drifts on top and icicles below the shoulders
    const t = (i / 7) * Math.PI, c = Math.cos(t) * (R + 0.2), u = H + Math.sin(t) * (R + 0.2), p = P(c, u - 0.02);
    m.col = RAIL.snow; dome(m, p[0], p[1], p[2], 0.42, 0.2 + hash(i + k) * 0.12, 0.4, S(d, 7, 5), RAIL.ice, C.white, i + f.yaw);
    if (Math.abs(Math.cos(t)) > 0.55) for (let j = 0; j < S(d, 3, 1); j++) {
      const h = 0.22 + hash(i * 7 + j + k) * 0.3, q = P(Math.cos(t) * (R - 0.22), H + Math.sin(t) * (R - 0.22), -0.18 + j * 0.18);
      m.set({ gloss: 1, sparkle: 1 }).color(RAIL.ice, 0.3).loft([{ p: q, rx: 0.06 }, { p: [q[0], q[1] - h, q[2]], rx: 0.008 }], S(d, 5, 4), { capA: false }).set({ gloss: 0, sparkle: 0 });
    }
  }
  const top = P(0, H + R - 0.22);
  m.color(RAIL.brass).tube([top, [top[0], top[1] - 0.3, top[2]]], 0.025, 4);
  m.color(RAIL.lamp, 1).ball(top[0], top[1] - 0.44, top[2], 0.16, 0.19, 0.16, S(d, 9, 6), S(d, 7, 5));
  m.color(RAIL.gold).lathe(top[0], top[1] - 0.3, top[2], [[0, 0.2], [0.09, 0.03]], S(d, 8, 5));
}
export const snowArchSolids = (line, s) => [-1, 1].map((side) => { const f = frameAt(line, s), p = pt(f, side * ARCH.half, 0); return { x: p[0], z: p[2], ry: f.yaw, hx: 0.32, hz: 0.42, y0: f.y - 4, y1: f.y + ARCH.spring, platform: 0 }; });

// ---------------------------------------------------------------- a level crossing: planks, steps and gate posts
export const CROSS = { half: 1.5, reach: 2.6 }; // half its width along the line, and how far out the planks go
export function crossing(m, d, line, s, O, ground, w = CROSS.half) {
  const f = frameAt(line, s);
  m.set({ gloss: 0, sparkle: 0, emissive: 0 });
  const boards = S(d, Math.round(w * 4), Math.round(w * 2), 1);
  for (let k = 0; k < boards; k++) {
    const a = -w + (2 * w / boards) * k, b = a + 2 * w / boards - 0.04, col = k & 1 ? RAIL.wood : RAIL.wood2;
    for (const [lo, hi] of [[-CROSS.reach, -0.86], [-0.64, 0.64], [0.86, CROSS.reach]]) block(m, f, lo, hi, -0.2, -0.015, a, b, O, { faces: d ? 't' : 'tlrfb', col, topIn: 0.015 });
  }
  if (d === 2) return;
  for (const side of [-1, 1]) {
    const lat0 = CROSS.reach, g = pt(f, side * (lat0 + 1.6), 0), drop = -0.02 - (ground(g[0], g[2]) - f.y), steps = Math.max(1, Math.ceil(drop / 0.3));
    for (let k = 1; k <= steps; k++) {
      const a = side * (lat0 + (k - 1) * 0.42), b = side * (lat0 + k * 0.42), up = -0.02 - (drop * k) / (steps + 0.4);
      block(m, f, Math.min(a, b), Math.max(a, b), up - 0.5, up, -w, w, O, { topIn: 0.02, faces: 'tlrfb', col: k & 1 ? RAIL.wood : mix(RAIL.wood, C.cream, 0.3) });
    }
    for (const a of [-w - 0.25, w + 0.25]) { // posts for the gates, and their lamps
      block(m, f, side * 2.35 - 0.13, side * 2.35 + 0.13, CROWN - 0.3, 1.05, a - 0.13, a + 0.13, O, { topIn: 0.03, col: C.white });
      const p = pt(f, side * 2.35, 1.2, a);
      m.color(RAIL.lamp, 0.9).ball(p[0] - O[0], p[1] - O[1], p[2] - O[2], 0.13, 0.14, 0.13, S(d, 8, 5), S(d, 6, 4));
      m.color(C.rose).ball(p[0] - O[0], p[1] - O[1] + 0.15, p[2] - O[2], 0.1, 0.05, 0.1, 6, 4);
    }
  }
}
export function crossingSolids(line, s, ground, w = CROSS.half) {
  const f = frameAt(line, s), out = [];
  const box = (lat0, lat1, y1) => { const p = pt(f, (lat0 + lat1) / 2, 0); out.push({ x: p[0], z: p[2], ry: f.yaw, hx: Math.abs(lat1 - lat0) / 2, hz: w, y0: f.y - 5, y1, platform: 0 }); };
  box(-CROSS.reach, CROSS.reach, f.y - 0.02);
  for (const side of [-1, 1]) {
    const g = pt(f, side * (CROSS.reach + 1.6), 0), drop = -0.02 - (ground(g[0], g[2]) - f.y), steps = Math.max(1, Math.ceil(drop / 0.3));
    for (let k = 1; k <= steps; k++) box(side * (CROSS.reach + (k - 1) * 0.42), side * (CROSS.reach + k * 0.42), f.y - 0.02 - (drop * k) / (steps + 0.4));
  }
  return out;
}
