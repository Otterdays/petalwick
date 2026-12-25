// The fair's own modelling kit: striped domes, jewel stars, light bulbs, flags and candy poles. Pure geometry.
import { TAU } from '../../core/math.js';
import { hex, mix, C } from '../../brand.js';
import { starOutline } from '../../gfx/meshbuilder.js';

export const W = C.white, CREAM = C.cream, GOLD = C.gold, ROSE = C.rose, BUTTER = C.butter, SKY = C.sky, MINT = C.mint, LILAC = C.lilac, PEACH = C.peach, BLUSH = C.blush;
export const DEEP = hex('#7B4FA8'), RED = hex('#FF4F7E'), BERRY = hex('#C2367A'), WOOD = hex('#D9A58C'), PLANK = hex('#FFD9C0');
export const BRIGHT = [ROSE, BUTTER, SKY, MINT, LILAC, PEACH];
export const S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);
export const shade = (c, k = 0.18) => mix(c, C.plum, k);
export const tint = (c, k = 0.35) => mix(c, W, k);

/** a surface of revolution: prof = [[y, r], ...] from the bottom up; col(band, wedge) picks a colour; inside faces in as well */
export function revolve(m, x, y, z, prof, seg, col, { inside = false, outside = true, from = 0, to = TAU } = {}) {
  const n = prof.length, nrm = prof.map((_, i) => {
    const a = prof[Math.max(0, i - 1)], b = prof[Math.min(n - 1, i + 1)], dy = b[0] - a[0], dr = b[1] - a[1], l = Math.hypot(dy, dr) || 1;
    return [dy / l, -dr / l];
  });
  const emit = (i, th, c, f) => m.v(x + Math.sin(th) * prof[i][1], y + prof[i][0], z + Math.cos(th) * prof[i][1], Math.sin(th) * nrm[i][0] * f, nrm[i][1] * f, Math.cos(th) * nrm[i][0] * f, 0, 0, c);
  for (let j = 0; j < seg; j++) {
    const t0 = from + (j / seg) * (to - from), t1 = from + ((j + 1) / seg) * (to - from);
    for (let i = 0; i + 1 < n; i++) {
      const c = typeof col === 'function' ? col(i, j) : col;
      if (outside) m.quadI(emit(i, t0, c, 1), emit(i, t1, c, 1), emit(i + 1, t1, c, 1), emit(i + 1, t0, c, 1));
      if (inside) { const k = shade(c, 0.12); m.quadI(emit(i + 1, t0, k, -1), emit(i + 1, t1, k, -1), emit(i, t1, k, -1), emit(i, t0, k, -1)); }
    }
  }
}

/** a little light: eight faces, glows by day and shines by night */
export function bulb(m, x, y, z, r, col, glow = 0.9) {
  const c = m.col, e = m.emissive; m.color(col, glow);
  const at = (dx, dy, dz) => m.v(x + dx * r, y + dy * r, z + dz * r, dx, dy, dz);
  const t = at(0, 1.15, 0), b = at(0, -1.15, 0), p = [at(0, 0, 1), at(1, 0, 0), at(0, 0, -1), at(-1, 0, 0)];
  for (let k = 0; k < 4; k++) { m.tri(t, p[k], p[(k + 1) % 4]); m.tri(b, p[(k + 1) % 4], p[k]); }
  m.color(c, e);
}

/** a jewel star facing +z: raised in the middle, both sides */
export function star3d(m, x, y, z, R, depth, col, glow = 0, inner = 0.48) {
  const c = m.col, e = m.emissive, o = starOutline(R, R * inner); m.color(col, glow);
  for (const f of [1, -1]) {
    const mid = [x, y, z + f * depth];
    for (let k = 0; k < o.length; k++) {
      const p = o[k], q = o[(k + 1) % o.length], A = [x + p[0], y + p[1], z + f * depth * 0.3], B = [x + q[0], y + q[1], z + f * depth * 0.3];
      f > 0 ? m.tri3(mid, A, B) : m.tri3(mid, B, A);
    }
  }
  for (let k = 0; k < o.length; k++) { const p = o[k], q = o[(k + 1) % o.length], d = depth * 0.3; m.quad([x + p[0], y + p[1], z - d], [x + q[0], y + q[1], z - d], [x + q[0], y + q[1], z + d], [x + p[0], y + p[1], z + d]); }
  m.color(c, e);
}

/** a candy pole: barber stripes wound round */
export function candy(m, x, z, y0, y1, r, a, b, d, turns = 1) {
  if (d > 1) { m.color(mix(a, b, 0.4)).cyl(x, y0, z, r * 1.1, y1 - y0, 5); return; }
  const seg = S(d, 12, 8), rows = Math.max(1, Math.round((y1 - y0) * S(d, 1.1, 0.4))), h = (y1 - y0) / rows;
  for (let j = 0; j < seg; j++) {
    const t0 = (j / seg) * TAU, t1 = ((j + 1) / seg) * TAU;
    for (let i = 0; i < rows; i++) {
      const col = (Math.floor((j / seg) * 4 + (y0 + i * h) * turns * 1.3 + 400) & 1) ? a : b;
      const v = (th, yy) => m.v(x + Math.sin(th) * r, yy, z + Math.cos(th) * r, Math.sin(th), 0, Math.cos(th), 0, 0, col);
      m.quadI(v(t0, y0 + i * h), v(t1, y0 + i * h), v(t1, y0 + (i + 1) * h), v(t0, y0 + (i + 1) * h));
    }
  }
}

/** a thin three-sided strut from a to b, without ends (they are always hidden in something) */
export function strut(m, a, b, r, col) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, t = [dx / l, dy / l, dz / l], ref = Math.abs(t[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0];
  let x = [ref[1] * t[2] - ref[2] * t[1], ref[2] * t[0] - ref[0] * t[2], ref[0] * t[1] - ref[1] * t[0]]; const n = Math.hypot(...x); x = x.map((v) => v / n);
  const y = [t[1] * x[2] - t[2] * x[1], t[2] * x[0] - t[0] * x[2], t[0] * x[1] - t[1] * x[0]], base = m.count;
  for (const p of [a, b]) for (let k = 0; k < 3; k++) { const th = (k / 3) * TAU, c = Math.cos(th), s = Math.sin(th), q = [0, 1, 2].map((i) => x[i] * c + y[i] * s); m.v(p[0] + q[0] * r, p[1] + q[1] * r, p[2] + q[2] * r, q[0], q[1], q[2], 0, 0, col); }
  for (let k = 0; k < 3; k++) { const i = base + k, j = base + ((k + 1) % 3); m.tri(i, j, i + 3); m.tri(j, j + 3, i + 3); }
}

/** a pole with a knob and a swallow-tail pennant that sways */
export function flag(m, x, y, z, h, col, d, dir = 0.6) {
  m.color(CREAM).cyl(x, y, z, S(d, 0.07, 0.09, 0.11), h, S(d, 8, 5, 4));
  if (d < 2) { m.set({ gloss: 1 }).color(GOLD, 0.25).ball(x, y + h + 0.09, z, 0.12, 0.12, 0.12, S(d, 8, 5), S(d, 6, 4)); m.set({ gloss: 0 }); }
  const cx = Math.sin(dir), cz = Math.cos(dir), L = h * 0.34, top = y + h - 0.05, tip = [x + cx * L, top - L * 0.22, z + cz * L];
  const P = (k, yy) => [x + cx * k, yy, z + cz * k];
  m.color(col); m.set({ sway: 0.25 });
  m.tri3(P(0.06, top), P(0.06, top - L * 0.5), tip, true);
  m.set({ sway: 0 });
}

/** a string of light bulbs hanging between two points, on a thin wire */
export function garland(m, a, b, sag, step, d, r = 0.1, seed = 0) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(L / step));
  const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  if (d < 2) { m.color(DEEP); m.tube(Array.from({ length: S(d, 7, 4) }, (_, k) => at(k / (S(d, 7, 4) - 1))), 0.018, 3); }
  const skip = S(d, 1, 3, 4);
  for (let k = 0; k < n; k += skip) { const p = at((k + 0.5) / n); bulb(m, p[0], p[1] - r, p[2], r * S(d, 1, 1.25, 1.8), BRIGHT[(k + seed) % BRIGHT.length]); }
}

/** a soft round step or plinth with a lighter top */
export function disc(m, x, y, z, r, h, col, d, top = tint(col)) {
  const g = S(d, 32, 18, 10), b = Math.min(0.12, h * 0.4);
  m.color(col).lathe(x, y - 0.25, z, [[0, r + 0.12], [h + 0.25 - b, r], [h + 0.25 - b * 0.3, r - b * 0.3]], g, { capB: false });
  m.color(top).lathe(x, y + h - b * 0.3, z, [[0, r - b * 0.3], [b * 0.3, r - b], [b * 0.32, 0.02]], g, { capB: false });
}

/** a balloon on its knot, the string left to the caller */
export function balloon(m, x, y, z, r, col, d) {
  m.set({ gloss: 1 }); m.color(col).ball(x, y, z, r, r * 1.18, r, S(d, 14, 8, 5), S(d, 10, 6, 4), (cp) => mix(col, cp > 0 ? W : C.plum, Math.abs(cp) * (cp > 0 ? 0.3 : 0.12)));
  if (d === 0) { m.ball(x, y - r * 1.2, z, r * 0.13, r * 0.11, r * 0.13, 7, 4); m.color(W, 0.35).ball(x - r * 0.4, y + r * 0.45, z + r * 0.72, r * 0.14, r * 0.24, r * 0.09, 6, 4); m.color(col); }
  m.set({ gloss: 0 });
}

/** a cheap round foot where a post meets the ground */
export function foot(m, x, y, z, r, h, col, d) {
  m.color(col).lathe(x, y - 0.25, z, [[0, r * 1.25], [h + 0.2, r], [h + 0.28, r * 0.55]], S(d, 10, 6), { capB: false });
}
