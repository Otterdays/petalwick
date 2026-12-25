// The Wishing Fountain in the middle of Ribbon Plaza. A water cake for climbing: wade in, hop on a pad, land on a tier.
// Shape and collision live here; what it does when children play in it is in src/game/fountain.js.
import { TAU } from '../core/math.js';
import { hex, mix, C, PLAYERS } from '../brand.js';
import { heartOutline, starOutline } from '../gfx/meshbuilder.js';

export const POOL = 5.2, WATER = 0.32, RIM = 5.5;
export const TIERS = [{ r: 2.65, y: 1.3 }, { r: 1.8, y: 2.6 }, { r: 1.05, y: 3.9 }]; // each is one ordinary jump above the last
export const PADS = PLAYERS.map((p, k) => { const a = Math.PI / 4 + k * TAU / PLAYERS.length; return { x: Math.sin(a) * 4.05, z: Math.cos(a) * 4.05, r: 0.85, y: 0.5, ry: a, who: k }; });
export const HEART_Y = 7.1;
const SEG = 14, AQUA = hex('#8FE0F5'), FOAM = mix(AQUA, C.white, 0.6);
const S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);

/** a flat picture lying on the ground, its top pointing away from the reader */
function lay(m, outline, y) {
  const c = m.v(0, y, 0, 0, 1, 0), a = m.count, n = outline.length;
  for (const [x, u] of outline) m.v(x, y, -u, 0, 1, 0);
  for (let k = 0; k < n; k++) m.tri(c, a + k, a + (k + 1) % n);
}
function crescent(m, R, y, n) {
  const at = (r, cx, t) => [cx + Math.cos(t) * r, y, -Math.sin(t) * r], a = m.count;
  for (let k = 0; k <= n; k++) {
    const t = 0.75 + (TAU - 1.5) * k / n, p = at(R, 0, t), u = 1.3 + (TAU - 2.6) * k / n, q = at(R * 0.76, R * 0.42, u);
    m.v(...p, 0, 1, 0); m.v(...q, 0, 1, 0);
  }
  for (let k = 0; k < n; k++) { const i = a + k * 2; m.tri(i, i + 2, i + 1); m.tri(i + 1, i + 2, i + 3); }
}
const emblem = (m, who, y, d) => {
  if (who === 0) lay(m, heartOutline(0.52, S(d, 20, 12, 8)), y);
  else if (who === 1) lay(m, starOutline(0.6, 0.29), y);
  else if (who === 2) crescent(m, 0.5, y, S(d, 14, 8, 6));
  else for (const [x, z] of [[0.24, 0.24], [-0.24, 0.24], [0.24, -0.24], [-0.24, -0.24]]) lay(m, Array.from({ length: S(d, 12, 8, 6) }, (_, k, n = S(d, 12, 8, 6)) => [x + Math.cos(k / n * TAU) * 0.27, z + Math.sin(k / n * TAU) * 0.27]), y);
};
/** a round, pillowy heart you can admire from every side */
function pillowHeart(m, y, s, depth, n, rings) {
  const o = heartOutline(s, n), a = m.count;
  for (let j = 0; j <= rings; j++) {
    const t = (j / rings - 0.5) * Math.PI, k = j % rings ? Math.cos(t) ** 0.6 : 0, z = Math.sin(t) * depth;
    for (let q = 0; q < n; q++) {
      const p = o[(q + n - 1) % n], e = o[(q + 1) % n], tx = e[0] - p[0], ty = e[1] - p[1], l = Math.hypot(tx, ty) || 1, c = Math.cos(t);
      m.v(o[q][0] * k, y + o[q][1] * k, z, ty / l * c, -tx / l * c, Math.sin(t));
    }
  }
  for (let j = 0; j < rings; j++) for (let q = 0; q < n; q++) { const i = a + j * n + q, r = a + j * n + (q + 1) % n; m.tri(i, r, r + n); m.tri(i, r + n, i + n); }
}

export const wishfountain = {
  shadows: [{ x: 0, z: 0, r: 5.6, h: 0.5, solid: 1 }, { x: 0, z: 0, r: 2.6, h: 4, k: 0.6 }],
  solids: [
    ...Array.from({ length: SEG }, (_, k) => { const a = k / SEG * TAU; return { x: Math.sin(a) * RIM, z: Math.cos(a) * RIM, ry: a, hx: RIM * Math.tan(Math.PI / SEG) + 0.05, hz: 0.28, y0: 0, y1: 0.5 }; }),
    ...TIERS.map((t) => ({ x: 0, z: 0, r: t.r, y0: 0, y1: t.y })),
    ...PADS.map((p) => ({ x: p.x, z: p.z, r: p.r, y0: 0, y1: p.y })),
  ],
  build(m, d) {
    const g = S(d, 32, 18, 10), wet = (e = 0.4) => m.set({ gloss: 1, sparkle: 0.8 }).color(AQUA, e), dry = () => m.set({ gloss: 0, sparkle: 0 });
    // pool and rim
    m.color(C.cream).lathe(0, -0.3, 0, [[0, 5.85], [0.62, 5.8], [0.8, 5.72], [0.8, 5.32], [0.5, POOL]], g, { capB: false });
    wet().lathe(0, 0, 0, [[WATER - 0.02, POOL + 0.08], [WATER, 0.02]], g); dry();
    if (d < 2) for (let k = 0, n = 28; k < n; k++) { const a = k / n * TAU; m.set({ gloss: 0.8 }).color(k & 1 ? C.blush : C.white).ball(Math.sin(a) * 5.78, 0.4, Math.cos(a) * 5.78, 0.2, 0.2, 0.2, S(d, 7, 5, 4), S(d, 5, 3, 3)); } dry();
    // four landing pads, one for each child's colour and shape
    for (const p of PADS) {
      const col = PLAYERS[p.who].color; m.push(p.x, 0, p.z, p.ry);
      m.set({ gloss: 0.7 }).color(mix(col, C.white, 0.15)).lathe(0, 0, 0, [[0, 0.45], [0.3, 0.6], [0.4, 0.86], [0.49, 0.82], [0.5, 0.02]], S(d, 18, 11, 7)); dry();
      m.color(C.white, 0.25); emblem(m, p.who, 0.515, d); m.pop();
    }
    // three tiers, each spilling into the one below
    const cols = [C.blush, mix(C.lilac, C.white, 0.35), mix(C.butter, C.white, 0.35)];
    TIERS.forEach((t, i) => {
      const y0 = i ? TIERS[i - 1].y : 0, h = t.y - y0, n = S(d, 26 - i * 5, 15 - i * 2, 9);
      m.set({ gloss: 0.4 }).color(cols[i]).lathe(0, y0, 0, [[0, t.r * 0.78], [h * 0.55, t.r * 0.82], [h * 0.8, t.r * 0.98], [h * 0.93, t.r * 1.02], [h, t.r * 0.98], [h, t.r * 0.86]], n, { capB: false }); dry();
      wet(0.35).lathe(0, 0, 0, [[t.y - 0.03, t.r * 0.9], [t.y - 0.02, 0.02]], n); dry();
      if (d > 1) return;
      const drops = S(d, 12 - i * 3, 6, 0);
      for (let k = 0; k < drops; k++) {
        const a = (k + i * 0.5) / drops * TAU, s = Math.sin(a), c = Math.cos(a), at = (r, y) => [s * r, y, c * r];
        m.set({ gloss: 1, sparkle: 1 }).color(k & 1 ? FOAM : AQUA, 0.4).tube([at(t.r * 0.9, t.y + 0.01), at(t.r * 1.05, t.y - 0.02), at(t.r * 1.09, t.y - h * 0.35), at(t.r * 1.1, y0 + (i ? 0 : WATER))], 0.075 + (k % 3) * 0.02, S(d, 6, 4, 4), 0.13); dry();
        const b = a + Math.PI / drops; m.set({ gloss: 0.8 }).color(i === 1 ? C.gold : C.white).ball(Math.sin(b) * t.r * 1.03, t.y - 0.14, Math.cos(b) * t.r * 1.03, 0.13, 0.13, 0.13, S(d, 7, 4, 4), S(d, 5, 3, 3)); dry();
      }
    });
    // two golden ribbons carry the heart, with room for a doll to stand between them
    const top = TIERS[2], steps = S(d, 14, 8, 4);
    for (const o of [0, Math.PI]) {
      const line = Array.from({ length: steps + 1 }, (_, k) => { const t = k / steps, a = o + t * Math.PI * 1.3, r = t < 0.65 ? top.r * 0.95 : top.r * 0.95 * (1 - ((t - 0.65) / 0.35) ** 1.6 * 0.85); return [Math.sin(a) * r, top.y - 0.05 + t * (HEART_Y - 0.75 - top.y), Math.cos(a) * r]; });
      m.set({ gloss: 1 }).color(C.gold, 0.45).tube(line, 0.09, S(d, 7, 5, 3)); dry();
    }
    m.set({ gloss: 1, sparkle: 0.5 }).color(C.rose, 0.75); pillowHeart(m, HEART_Y, 1.05, 0.5, S(d, 28, 18, 10), S(d, 8, 5, 2)); dry();
  },
};
