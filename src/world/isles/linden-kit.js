// Lindenlight's joinery: soft blocks, tiled roofs, half-timbering, shuttered windows, lanterns and flowers.
// Everything faces +z unless it says otherwise, and triangles wind counter-clockwise seen from outside.
import { TAU } from '../../core/math.js';
import { hex, mix, C } from '../../brand.js';

export const W = C.white, CREAM = C.cream, GOLD = C.gold;
export const TIMBER = hex('#96596E'), TIMBER2 = hex('#AD6C7C'), WOOD = hex('#CB8E80'), PLANK = hex('#E8B49C');
export const STONE = hex('#D7C2D6'), STONE2 = hex('#C4A9C8'), STONE3 = hex('#E9D9E4');
export const GLOW = hex('#FFD98C'), LEAF = hex('#72CC94'), LEAF2 = hex('#A4DE86'), IRON = hex('#6B4470');
export const PETALS = [C.rose, C.butter, C.lilac, C.peach, C.sky, C.blush];
export const S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);
export const pale = (c, t = 0.6) => mix(c, W, t);
export const deep = (c, t = 0.2) => mix(c, C.plum, t);
export const pick = (arr, v) => arr[Math.min(arr.length - 1, Math.floor(v * arr.length))];

// ---------------------------------------------------------------- flat things
/** a four-cornered face, counter-clockwise, without the back */
export const q4 = (m, a, b, c, d) => m.quad(a, b, c, d);
/** an upright rectangle facing +z */
export const rect = (m, x0, y0, x1, y1, z) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
/** a beam on a wall: a band of width t from one point to another, facing +z */
export function bar(m, x0, y0, x1, y1, t, z) {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, px = (-dy / l) * t / 2, py = (dx / l) * t / 2;
  m.quad([x0 - px, y0 - py, z], [x1 - px, y1 - py, z], [x1 + px, y1 + py, z], [x0 + px, y0 + py, z]);
}
/** a convex outline (counter-clockwise), standing and facing +z */
export function fan(m, pts, x, y, z) {
  const c = m.v(x, y, z, 0, 0, 1), a = m.count, n = pts.length;
  for (const [u, v] of pts) m.v(x + u, y + v, z, 0, 0, 1);
  for (let k = 0; k < n; k++) m.tri(c, a + k, a + ((k + 1) % n));
}
/** a flat disc facing up */
export function disc(m, x, y, z, r, seg = 12) {
  const c = m.v(x, y, z, 0, 1, 0), a = m.count;
  for (let k = 0; k < seg; k++) m.v(x + Math.sin((k / seg) * TAU) * r, y, z + Math.cos((k / seg) * TAU) * r, 0, 1, 0);
  for (let k = 0; k < seg; k++) m.tri(c, a + k, a + ((k + 1) % seg));
}
export const arch = (w, h, n = 6) => { // an arched outline, its foot at y = 0
  const pts = [[-w / 2, 0], [w / 2, 0], [w / 2, h - w / 2]];
  for (let k = 1; k < n; k++) { const a = (k / n) * Math.PI; pts.push([Math.cos(a) * w / 2, h - w / 2 + Math.sin(a) * w / 2]); }
  pts.push([-w / 2, h - w / 2]);
  return pts;
};

// ---------------------------------------------------------------- solid things
/** a six-vertex jewel: the cheapest round thing there is, for blossoms and pebbles */
export function gem(m, x, y, z, rx, ry = rx, rz = rx) {
  const px = m.v(x + rx, y, z, 1, 0, 0), nx = m.v(x - rx, y, z, -1, 0, 0), py = m.v(x, y + ry, z, 0, 1, 0), ny = m.v(x, y - ry, z, 0, -1, 0), pz = m.v(x, y, z + rz, 0, 0, 1), nz = m.v(x, y, z - rz, 0, 0, -1);
  for (const [a, sx] of [[px, 1], [nx, -1]]) for (const [b, sy] of [[py, 1], [ny, -1]]) for (const [c, sz] of [[pz, 1], [nz, -1]]) {
    if (sx * sy * sz > 0) m.tri(a, b, c); else m.tri(a, c, b);
  }
}
/** a round bloom looking out along +z (and a little up): a domed six-sided face */
export function bud(m, x, y, z, r) {
  const c = m.v(x, y, z + r * 0.55, 0, 0.25, 0.97), a = m.count;
  for (let k = 0; k < 6; k++) { const t = (k / 6) * TAU, u = Math.cos(t), v = Math.sin(t); m.v(x + u * r, y + v * r, z, u * 0.75, v * 0.75, 0.66); }
  for (let k = 0; k < 6; k++) m.tri(c, a + k, a + ((k + 1) % 6));
}
/** a box with rounded upright corners and a soft top edge. Its faces lie exactly at +-w/2 and +-dd/2 */
export function block(m, x, y, z, w, h, dd, r = 0.2, n = 2, { top = true, bevel = 0.08, under = false } = {}) {
  if (n <= 0) { m.box(x, y, z, w, h, dd); if (under) m.quad([x - w / 2, y, z - dd / 2], [x + w / 2, y, z - dd / 2], [x + w / 2, y, z + dd / 2], [x - w / 2, y, z + dd / 2]); return; }
  r = Math.min(r, w / 2 - 0.01, dd / 2 - 0.01);
  const out = [];
  for (const [sx, sz, a0] of [[-1, 1, -Math.PI / 2], [1, 1, 0], [1, -1, Math.PI / 2], [-1, -1, Math.PI]]) for (let k = 0; k <= n; k++) {
    const a = a0 + (k / n) * (Math.PI / 2), nx = Math.sin(a), nz = Math.cos(a);
    out.push([x + sx * (w / 2 - r) + nx * r, z + sz * (dd / 2 - r) + nz * r, nx, nz]);
  }
  const N = out.length, b = Math.min(bevel, h * 0.4, r * 0.8), t = top ? y + h - b : y + h;
  const ring = (yy, inset, up) => { const s = m.count; for (const [px, pz, nx, nz] of out) m.v(px - nx * inset, yy, pz - nz * inset, up ? nx * 0.6 : nx, up ? 0.8 : 0, up ? nz * 0.6 : nz); return s; };
  const strip = (lo, hi) => { for (let k = 0; k < N; k++) { const j = (k + 1) % N; m.quadI(lo + k, lo + j, hi + j, hi + k); } };
  const a = ring(y, 0), c = ring(t, 0); strip(a, c);
  if (!top) return;
  const e = ring(t, 0, true), f = ring(y + h, b, true); strip(e, f);
  const mid = m.v(x, y + h, z, 0, 1, 0), g = m.count;
  for (const [px, pz, nx, nz] of out) m.v(px - nx * b, y + h, pz - nz * b, 0, 1, 0);
  for (let k = 0; k < N; k++) m.tri(mid, g + k, g + ((k + 1) % N));
  if (under) { const u = m.v(x, y, z, 0, -1, 0), s = m.count; for (const [px, pz] of out) m.v(px, y, pz, 0, -1, 0); for (let k = 0; k < N; k++) m.tri(u, s + ((k + 1) % N), s + k); }
}

/**
 * A storybook roof: two belled slopes of tile courses, ridge along z, gable ends at +-len/2.
 * w is the width of the walls below it, y their top, rise the height of the ridge above that.
 */
export function roof(m, d, { w, len, y, rise, over = 0.45, gover = 0.35, col, wall = null, cuts = 1, ridge = true, barge = CREAM }) {
  const N = S(d, 6, 3, 1), half = w / 2 + over, drop = (over / half) * rise * 0.75, H = rise + drop;
  const P = (t) => [half * (1 - t), y - drop + H * (0.7 * t + 0.3 * t * t)];
  const L = len / 2 + gover, parts = S(d, cuts, Math.ceil(cuts / 2), 1);
  for (let i = 0; i < N; i++) {
    const [x0, y0] = P(i / N), [x1, y1] = P((i + 1) / N);
    const sl = Math.hypot(x0 - x1, y1 - y0), ox = (y1 - y0) / sl, oy = (x0 - x1) / sl, lip = d === 0 && i > 0 ? 0.07 : 0;
    const ax = x0 + ox * lip, ay = y0 + oy * lip;
    m.color(d === 2 ? col : i & 1 ? mix(col, W, 0.16) : col);
    for (let c = 0; c < parts; c++) {
      const za = -L + (2 * L * c) / parts, zb = -L + (2 * L * (c + 1)) / parts;
      m.quad([ax, ay, zb], [ax, ay, za], [x1, y1, za], [x1, y1, zb]);
      m.quad([-ax, ay, za], [-ax, ay, zb], [-x1, y1, zb], [-x1, y1, za]);
      if (lip) { m.quad([x0, y0, za], [x0, y0, zb], [ax, ay, zb], [ax, ay, za], true); m.quad([-x0, y0, zb], [-x0, y0, za], [-ax, ay, za], [-ax, ay, zb], true); }
    }
    if (i === 0 && d < 2) { // the underside of the eaves, seen from the street
      m.color(deep(col, 0.28));
      m.quad([x1, y1 - 0.04, L], [x1, y1 - 0.04, -L], [x0, y0 - 0.04, -L], [x0, y0 - 0.04, L]);
      m.quad([-x1, y1 - 0.04, -L], [-x1, y1 - 0.04, L], [-x0, y0 - 0.04, L], [-x0, y0 - 0.04, -L]);
    }
  }
  if (d === 1 && barge) { m.color(barge); for (const s of [-1, 1]) for (const sx of [-1, 1]) { const z = s * L, [ax, ay] = P(0), [bx, by] = P(1); bar(m, sx * ax, ay, sx * bx, by, 0.2, z); m.push(0, 0, 0, Math.PI); bar(m, -sx * ax, ay, -sx * bx, by, 0.2, -z); m.pop(); } }
  if (ridge && d < 2) m.color(deep(col, 0.15)).tube([[0, y + rise + 0.03, -L], [0, y + rise + 0.03, L]], 0.16, S(d, 7, 4));
  const prof = [];
  for (let i = 0; i <= N; i++) prof.push(P(i / N));
  if (d === 0 && barge) for (const s of [-1, 1]) {
    const z = s * (L - 0.02);
    m.color(barge);
    for (const sx of [-1, 1]) m.tube(prof.filter((_, i) => i % 2 === 0).map(([px, py]) => [sx * px, py - 0.02, z]), 0.12, 5);
  }
  if (wall) { // the triangle of wall under each end
    let t0 = 0; for (let k = 0; k <= 40; k++) { const t = k / 40; if (P(t)[0] >= w / 2 - 0.02) t0 = t; }
    const side = []; for (let i = 0; i <= N; i++) { const t = i / N; if (t > t0) side.push(P(t)); }
    const ys = Math.max(y, P(t0)[1] - 0.05), pts = [[w / 2, y], [w / 2, ys], ...side.map(([px, py]) => [px, Math.max(y, py - 0.05)]), ...side.slice(0, -1).reverse().map(([px, py]) => [-px, Math.max(y, py - 0.05)]), [-w / 2, ys], [-w / 2, y]];
    m.color(wall);
    for (const s of [-1, 1]) {
      const z = s * len / 2, c = m.v(0, y, z, 0, 0, s), a = m.count;
      for (const [px, py] of pts) m.v(px, py, z, 0, 0, s);
      for (let k = 0; k < pts.length - 1; k++) s > 0 ? m.tri(c, a + k, a + k + 1) : m.tri(c, a + k + 1, a + k);
    }
  }
}
/** roof solids: nested slabs a glider can land on and walk down from */
export function roofSolids(w, len, y, rise, { x = 0, z = 0, ry = 0, over = 0.4 } = {}) {
  return [0.3, 0.62].map((t) => ({ x, z, ry, hx: (w / 2 + over) * (1 - t), hz: len / 2 + 0.2, y0: y - 0.2, y1: y + rise * (t * 0.95), platform: 1 }));
}

// ---------------------------------------------------------------- the pretty bits
export function flowerBox(m, x, y, z, w, col, d) {
  m.color(WOOD);
  if (d === 0) { rect(m, x - w / 2, y - 0.24, x + w / 2, y, z + 0.29); m.quad([x - w / 2, y, z + 0.29], [x + w / 2, y, z + 0.29], [x + w / 2, y, z], [x - w / 2, y, z]); }
  if (d > 0) { m.color(col); gem(m, x - w * 0.25, y + 0.06, z + 0.16, 0.2, 0.14, 0.14); gem(m, x + w * 0.25, y + 0.06, z + 0.16, 0.2, 0.14, 0.14); return; }
  const n = Math.max(3, Math.round(w / 0.28));
  for (let k = 0; k < n; k++) {
    const u = x - w / 2 + (w * (k + 0.5)) / n, up = (k & 1) * 0.07;
    if (!(k & 1)) { m.color(k & 2 ? LEAF : LEAF2); bud(m, u + 0.13, y + 0.02, z + 0.24, 0.13); }
    m.color(k % 3 === 1 ? pale(col, 0.45) : col); bud(m, u, y + 0.1 + up, z + 0.28, 0.13);
    if (!(k & 1)) { m.color(C.butter, 0.25); rect(m, u - 0.03, y + 0.07 + up, u + 0.03, y + 0.13 + up, z + 0.357); }
  }
  m.color(LEAF); bud(m, x - w / 2 + 0.05, y - 0.12, z + 0.3, 0.09); bud(m, x + w * 0.3, y - 0.14, z + 0.3, 0.075);
}
/** a warm window on a wall at depth z: x, y is the middle of its foot */
export function pane(m, d, x, y, z, w, h, { frame = CREAM, shutter = null, box = null, round = false, cross = true } = {}) {
  if (d === 2) { m.color(GLOW, 0.9); rect(m, x - w / 2, y, x + w / 2, y + h, z + 0.05); return; }
  const n = S(d, round ? 5 : 1, round ? 3 : 1);
  m.color(frame);
  if (round) fan(m, arch(w + 0.22, h + 0.14, n), x, y - 0.07, z + 0.03); else rect(m, x - w / 2 - 0.11, y - 0.09, x + w / 2 + 0.11, y + h + 0.11, z + 0.03);
  m.color(GLOW, 0.9);
  if (round) fan(m, arch(w, h, n), x, y, z + 0.05); else rect(m, x - w / 2, y, x + w / 2, y + h, z + 0.05);
  if (d === 0) {
    m.color(frame);
    if (cross) { rect(m, x - 0.035, y, x + 0.035, y + h - (round ? 0.02 : 0), z + 0.065); rect(m, x - w / 2, y + h * 0.56, x + w / 2, y + h * 0.56 + 0.07, z + 0.068); }
    rect(m, x - w / 2 - 0.16, y - 0.13, x + w / 2 + 0.16, y - 0.04, z + 0.14); m.quad([x - w / 2 - 0.16, y - 0.04, z + 0.14], [x + w / 2 + 0.16, y - 0.04, z + 0.14], [x + w / 2 + 0.16, y - 0.04, z], [x - w / 2 - 0.16, y - 0.04, z]);
  }
  if (shutter) for (const s of [-1, 1]) {
    const u = x + s * (w / 2 + 0.12 + w * 0.22);
    m.color(shutter); rect(m, u - w * 0.22, y - 0.02, u + w * 0.22, y + h + (round ? -w * 0.2 : 0.04), z + 0.07);
    if (d === 0) {
      m.color(pale(shutter, 0.35)); rect(m, u - w * 0.22, y + h * 0.16, u + w * 0.22, y + h * 0.23, z + 0.085); rect(m, u - w * 0.22, y + h * 0.68, u + w * 0.22, y + h * 0.75, z + 0.085);
      m.color(CREAM); const r = w * 0.11, hy = y + h * 0.46; // a little heart cut in each
      fan(m, [[0, -r * 1.1], [r, 0.1 * r], [r * 0.85, r * 0.8], [r * 0.4, r * 0.9], [0, r * 0.35], [-r * 0.4, r * 0.9], [-r * 0.85, r * 0.8], [-r, 0.1 * r]], u, hy, z + 0.09);
    }
  }
  if (box) flowerBox(m, x, y - 0.14, z + 0.02, w + 0.3, box, d);
}
export function door(m, d, x, z, w, h, col, { step = true } = {}) {
  const n = S(d, 7, 4, 2);
  if (d < 2) { m.color(CREAM); fan(m, arch(w + 0.28, h + 0.16, n), x, 0, z + 0.03); }
  m.color(col); fan(m, arch(w, h, n), x, 0, z + 0.055);
  if (d > 0) return;
  m.color(deep(col, 0.22)); for (const u of [-0.25, 0, 0.25]) rect(m, x + u * w - 0.015, 0.05, x + u * w + 0.015, h - w * 0.42, z + 0.07);
  m.color(GLOW, 0.9); fan(m, arch(w * 0.36, w * 0.36, 5), x, h * 0.66, z + 0.075);
  m.set({ gloss: 1 }).color(GOLD, 0.15); gem(m, x + w * 0.3, h * 0.45, z + 0.12, 0.07, 0.07, 0.07); m.set({ gloss: 0 });
  if (step) { m.color(STONE3); block(m, x, -0.2, z + 0.35, w + 0.5, 0.34, 0.7, 0.14, 1); }
}
/** a paper lantern hanging from x, y, z (y = its hook) */
export function lantern(m, d, x, y, z, s, col) {
  if (d === 2) { m.color(col, 0.95); gem(m, x, y - s, z, s * 0.7, s * 0.8, s * 0.7); return; }
  if (d === 1) { m.color(col, 0.95); gem(m, x, y - s, z, s * 0.75, s * 0.85, s * 0.75); m.color(IRON); gem(m, x, y - s * 0.15, z, s * 0.34, s * 0.12, s * 0.34); return; }
  m.color(col, 0.95).lathe(x, y - s * 1.75, z, [[0, s * 0.3], [s * 0.28, s * 0.62], [s * 0.72, s * 0.74], [s * 1.16, s * 0.62], [s * 1.44, s * 0.3]], 8, { capA: false, capB: false });
  m.color(IRON).lathe(x, y - s * 0.34, z, [[0, s * 0.42], [s * 0.2, s * 0.06]], 6, { capB: false });
  m.lathe(x, y - s * 1.9, z, [[0, s * 0.05], [s * 0.18, s * 0.34]], 6, { capB: false });
  m.color(GOLD, 0.4); gem(m, x, y - s * 2.1, z, s * 0.09, s * 0.22, s * 0.09);
}
/** a garland of little lanterns sagging between two points */
export function garland(m, d, a, b, sag, n, size = 0.22) {
  const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  if (d < 2) { m.color(IRON); m.tube(Array.from({ length: S(d, 9, 5) }, (_, k) => at(k / (S(d, 9, 5) - 1))), 0.025, 3); }
  for (let k = 0; k < n; k++) { if (d === 2 && k & 1) continue; const p = at((k + 0.5) / n); lantern(m, d, p[0], p[1], p[2], size, PETALS[k % 6] === C.blush ? C.butter : mix(PETALS[k % 6], GLOW, 0.35)); }
}
/** a ring of low flowers to seat something in the ground */
export function skirt(m, d, x, z, rx, rz, n, col) {
  if (d > 0) return;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU, u = x + Math.sin(a) * rx, v = z + Math.cos(a) * rz;
    m.color(k & 1 ? LEAF : LEAF2); gem(m, u, 0.08, v, 0.3, 0.2, 0.3);
    if (k % 2 === 0) { m.color(pick(PETALS, ((k * 0.37) + (col || 0)) % 1)); gem(m, u, 0.3, v, 0.11, 0.09, 0.11); }
  }
}
