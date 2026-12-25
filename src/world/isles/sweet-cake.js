// The two big things of Sweetwhirl Isle: the Celebration Cake, three tiers you climb by a spiral of biscuit
// steps, and the soft-serve peak with its wafer slide.
import { TAU, lerp, smooth, rng } from '../../core/math.js';
import { hex, mix, C } from '../../brand.js';
import { heartOutline, starOutline } from '../../gfx/meshbuilder.js';
import { PROPS, bowShape } from '../props.js';
import LAND, { HILL, CAKE } from './sweet-land.js';
import { W, CREAM, GOLD, S, RAINBOW, SPONGE, SPONGE2, BERRY, CHOCO, CHOCO2, FROST, PINK, PINK2, BISCUIT, BISCUIT2, WAFER, WAFER2, PISTA, GLOW,
  surf, drip, sprinkle, dollop, cherry, strawberry, striped, candle, flame, block, gumdrop, puffHeart } from './sweet-kit.js';

// ---------------------------------------------------------------- the cake's measures (the game reads them too)
export const TIERS = [{ r: 9, top: 5.6 }, { r: 7, top: 10.36 }, { r: 4.9, top: 15.12 }];
export const TOP_Y = TIERS[2].top, TOP_R = 5.3;
export const CANDLE_R = 3.9, CANDLES = 8, BIG_CANDLE = 4.2; // height of the middle one
export const candleAt = (k) => { const a = (k / CANDLES) * TAU + 0.2; return [Math.sin(a) * CANDLE_R, Math.cos(a) * CANDLE_R]; };
const RISE = 0.28, STEPS = 54, HALF = 1.15, A0 = -2.36; // the foot of the spiral faces the bridge
const radiusAt = (h) => lerp(lerp(10.35, 8.25, smooth(TIERS[0].top, TIERS[0].top + 1.4, h)), 6.2, smooth(TIERS[1].top, TIERS[1].top + 1.4, h));
/** every biscuit step: angle, radius of its middle, height of its top, and its box */
export const SPIRAL = (() => {
  const out = []; let a = A0;
  for (let k = 0; k < STEPS; k++) {
    const top = +((k + 1) * RISE).toFixed(2), r = radiusAt(top), da = 1.12 / r, mid = a + da / 2;
    out.push({ a: mid, r, top, x: Math.sin(mid) * r, z: Math.cos(mid) * r, ry: mid + Math.PI / 2, hx: HALF, hz: (da * (r + HALF)) / 2 + 0.05, da });
    a += da;
  }
  return out;
})();
const under = (top) => (top < 2.2 ? -2 : top - 0.45);
const railAt = (q) => { const R = q.r + HALF + 0.12; return { x: Math.sin(q.a) * R, z: Math.cos(q.a) * R, ry: q.ry, hx: 0.12, hz: (q.da * R) / 2 + 0.03 }; };
/** does the spiral pass over angle a between these heights? Used to keep decorations out of the way */
const rampOver = (a, lo, hi) => SPIRAL.some((q) => q.top > lo && q.top < hi && Math.abs(Math.atan2(Math.sin(a - q.a), Math.cos(a - q.a))) < q.da * 1.6 + 0.08);

const SOLIDS = [
  ...TIERS.flatMap((t, i) => { const y0 = i ? TIERS[i - 1].top : -2, r = i === 2 ? TOP_R : t.r; return [{ x: 0, z: 0, r: t.r - 0.1, y0, y1: t.top - 0.45 }, { x: 0, z: 0, r, y0: t.top - 0.45, y1: t.top, platform: 1 }]; }),
  ...SPIRAL.map((q) => ({ x: q.x, z: q.z, ry: q.ry, hx: q.hx, hz: q.hz, y0: under(q.top), y1: q.top, platform: 1 })),
  ...SPIRAL.slice(2).map((q) => ({ ...railAt(q), y0: under(q.top), y1: q.top + 0.9 })),
  ...Array.from({ length: CANDLES }, (_, k) => { const [x, z] = candleAt(k); return { x, z, r: 0.26, y0: TOP_Y, y1: TOP_Y + 2 }; }),
  { x: 0, z: 0, r: 0.7, y0: TOP_Y, y1: TOP_Y + BIG_CANDLE },
];

/** a sponge tier: soft layers with a fillet of cream between them */
function sponge(m, d, r, y0, y1, cake, filling) {
  const seg = S(d, 36, 17, 13), h = y1 - y0;
  const cuts = [0, 0.3, 0.38, 0.68, 0.76, 1];
  for (let k = 0; k < cuts.length - 1; k++) {
    const cream = k & 1, a = y0 + cuts[k] * h, b = y0 + cuts[k + 1] * h, col = cream ? filling : cake, bulge = cream ? 0.06 : 0.14;
    if (d === 2 && cream) { surf(m, seg, 1, (u, v) => { const t = u * TAU; return [Math.sin(t) * r, a + (b - a) * v, Math.cos(t) * r, Math.sin(t), 0, Math.cos(t), col]; }); continue; }
    surf(m, seg, cream ? 1 : S(d, 3, 2, 1), (u, v) => {
      const t = u * TAU, s = Math.sin(t), c = Math.cos(t), swell = cream ? 0.02 : Math.sin(v * Math.PI) * bulge, rr = r + swell - (cream ? 0.06 : 0);
      const tone = cream ? col : mix(mix(col, C.plum, 0.07), mix(col, W, 0.2), v);
      return [s * rr, a + (b - a) * v, c * rr, s, cream ? 0 : Math.cos(v * Math.PI) * -bulge * 3 / (b - a), c, tone];
    });
  }
}

/** one round candy-striped sweet on the wall, two shells and cream between */
function wallMacaron(m, d, a, y, r, size, col) {
  m.push(Math.sin(a) * r, y, Math.cos(a) * r, a);
  const seg = S(d, 10, 7, 5);
  m.color(col).ball(0, 0, 0.1, size, size, size * 0.34, seg, S(d, 5, 4, 3));
  m.color(mix(col, W, 0.7)).ball(0, 0, 0.32, size * 0.9, size * 0.9, size * 0.14, seg, 3);
  m.color(col).ball(0, 0, 0.5, size * 0.96, size * 0.96, size * 0.3, seg, S(d, 5, 4, 3));
  if (d === 0) m.color(mix(col, W, 0.45), 0.2).ball(-size * 0.35, size * 0.35, 0.78, size * 0.2, size * 0.14, size * 0.06, 6, 4);
  m.pop();
}

function buildCake(m, d) {
  const [T1, T2, T3] = TIERS;
  m.ao = null;
  // ---- the plate it stands on, rimmed in gold
  const plate = S(d, 40, 24, 12);
  m.color(CREAM).lathe(0, 0, 0, [[-0.4, 12.7], [0.06, 12.75], [0.14, 12.4], [0.1, 9]], plate, { capB: false });
  m.set({ gloss: 1 }).color(GOLD, 0.15).torus(0, 0.08, 0, 12.6, 0.14, S(d, 44, 28, 14), S(d, 4, 3, 3), 0, TAU, 'y'); m.set({ gloss: 0 });
  if (d === 0) for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU; m.color(k & 1 ? W : PINK).ball(Math.sin(a) * 12.05, 0.11, Math.cos(a) * 12.05, 0.3, 0.17, 0.3, 9, 3); }
  // ---- three tiers
  sponge(m, d, T1.r, 0, T1.top, hex('#FFB7CC'), FROST);
  sponge(m, d, T2.r, T1.top, T2.top, SPONGE, hex('#FF8FB4'));
  sponge(m, d, T3.r, T2.top, T3.top, hex('#D7C2FF'), hex('#C9F5E4'));
  drip(m, 0, T1.top, 0, T1.r, 1.3, FROST, 18, d, 3, T2.r - 0.2);
  drip(m, 0, T2.top, 0, T2.r, 1.15, PINK, 14, d, 7, T3.r - 0.2);
  drip(m, 0, T3.top, 0, T3.r + 0.1, 1.45, CHOCO, 10, d, 5, 0.05);
  // the top floor: a ring of chocolate, then whipped pink frosting
  m.color(mix(PINK, W, 0.55)).lathe(0, T3.top - 0.3, 0, [[0.3, TOP_R], [0.37, TOP_R - 0.12]], S(d, 32, 20, 12), { capB: false });
  surf(m, S(d, 32, 20, 12), 1, (u, v) => { const a = u * TAU, r = (TOP_R - 0.12) * (1 - v) + 0.05 * v; return [Math.sin(a) * r, T3.top + 0.07, Math.cos(a) * r, 0, 1, 0, mix(mix(PINK, W, 0.55), W, v * 0.5)]; });
  if (d < 2) m.color(CHOCO).torus(0, T3.top - 0.02, 0, TOP_R, 0.15, S(d, 36, 20), S(d, 5, 3), 0, TAU, 'y');

  // ---- tier one: swags of piped icing with a sweet at every knot
  const swags = 12;
  if (d < 2) for (let k = 0; k < swags; k++) {
    const a = (k / swags) * TAU, b = ((k + 1) / swags) * TAU, y = 3.55, pts = [];
    for (let i = 0, n = S(d, 5, 3); i <= n; i++) { const t = i / n, q = a + (b - a) * t; pts.push([Math.sin(q) * (T1.r + 0.2), y - Math.sin(t * Math.PI) * 0.9, Math.cos(q) * (T1.r + 0.2)]); }
    m.color(W, 0.08).tube(pts, 0.13, S(d, 4, 3));
    const mid = (a + b) / 2;
    m.push(Math.sin(a) * (T1.r + 0.22), y, Math.cos(a) * (T1.r + 0.22), a);
    if (k & 1 && !d) bowShape(m, 0, 0, 0.12, 0.62, C.rose, d + 1); else if (!d) m.color(C.butter, 0.25).extrude(starOutline(0.45, 0.22), 0.2, 0, 0, 0.1);
    m.pop();
    if (d) continue;
    m.push(Math.sin(mid) * (T1.r + 0.16), 1.75, Math.cos(mid) * (T1.r + 0.16), mid);
    puffHeart(m, 0, 0, 0.06, 0.52, k & 1 ? PINK2 : C.lilac, d); m.pop();
  }
  // strawberries and cream along the first ledge, wherever the steps leave room
  const ring = (n, r, y, lo, hi, f) => { for (let k = 0; k < n; k++) { const a = (k / n) * TAU + 0.1; if (!rampOver(a, lo, hi)) f(Math.sin(a) * r, y, Math.cos(a) * r, k, a); } };
  if (d < 1) ring(10, T1.r - 0.45, T1.top + 0.04, T1.top - 0.4, T1.top + 2.4, (x, y, z, k, a) => {
    if (k & 1) strawberry(m, x, y - 0.05, z, 0.46, d, a); else dollop(m, x, y, z, 0.4, k % 4 ? W : PINK, d);
  });
  // ---- tier two: big macarons all round, and sprinkles
  for (let k = 0, n = S(d, 13, 9, 8); k < n; k++) wallMacaron(m, d, (k / n) * TAU + 0.15, T1.top + 2.55, T2.r - 0.05, 0.72, RAINBOW[k % 6]);
  if (d < 2) {
    const R = rng(77), n = S(d, 34, 10);
    for (let k = 0; k < n; k++) {
      const a = R() * TAU, up = R() < 0.5, y = up ? T1.top + 0.55 + R() * 1.0 : T1.top + 3.5 + R() * 0.55;
      sprinkle(m, [Math.sin(a) * (T2.r + 0.13), y, Math.cos(a) * (T2.r + 0.13)], [Math.sin(a), 0, Math.cos(a)], R() * TAU, 0.34, RAINBOW[k % 6]);
    }
    if (!d) ring(10, T2.r - 0.45, T2.top + 0.05, T2.top - 0.4, T2.top + 2.4, (x, y, z, k) => { dollop(m, x, y, z, 0.36, k & 1 ? W : C.butter, d); if (!(k & 1)) cherry(m, x, y + 0.4, z, 0.2, d); });
  }
  // ---- tier three: glowing sugar lanterns and candy buttons
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * TAU + 0.05, x = Math.sin(a) * (T3.r + 0.1), z = Math.cos(a) * (T3.r + 0.1);
    m.push(x, T2.top + 1.9, z, a);
    m.set({ gloss: 1 }).color(k & 1 ? GLOW : hex('#FFD1E6'), 0.85).ball(0, 0, 0.12, 0.46, 0.62, 0.22, S(d, 9, 7, 6), S(d, 7, 5, 4)); m.set({ gloss: 0 });
    if (d < 2) m.color(W).torus(0, 0, 0.14, 0.58, 0.09, S(d, 12, 8), 4, 0, TAU, 'z');
    m.pop();
    if (d === 0) for (let j = 0; j < 3; j++) { const b = a + TAU / 20, y = T2.top + 0.8 + j * 1.05; m.color(RAINBOW[(k + j) % 6], 0.2).ball(Math.sin(b) * (T3.r + 0.16), y, Math.cos(b) * (T3.r + 0.16), 0.19, 0.19, 0.13, 5, 3); }
  }
  // ---- the crown: candles round the edge and a tall one in the middle
  if (d < 2) if (!d) for (let k = 0; k < 10; k++) { // cream rosettes on the rim, open where the steps arrive
    const a = (k / 10) * TAU + 0.35; if (rampOver(a, T3.top - 1.6, T3.top + 1)) continue;
    const x = Math.sin(a) * (TOP_R - 0.5), z = Math.cos(a) * (TOP_R - 0.5); dollop(m, x, T3.top + 0.06, z, 0.36, k & 1 ? W : PINK, d); if (k & 1) cherry(m, x, T3.top + 0.46, z, 0.18, d);
  }
  for (let k = 0; k < CANDLES; k++) {
    const [x, z] = candleAt(k);
    candle(m, x, T3.top, z, 1.7, 0.22, RAINBOW[k % 6], d);
    if (d === 2) flame(m, x, T3.top + 1.85, z, 0.22, d);
  }
  dollop(m, 0, T3.top, 0, 1.15, W, d);
  candle(m, 0, T3.top + 0.5, 0, BIG_CANDLE - 0.5, 0.48, C.rose, d);
  if (d === 2) flame(m, 0, T3.top + BIG_CANDLE + 0.2, 0, 0.55, d);
  m.set({ gloss: 1 }).color(GOLD, 0.5).extrude(heartOutline(0.62, S(d, 14, 10, 8)), 0.22, 0, T3.top + 2.6, 0.58).set({ gloss: 0 });
  if (d < 2) for (let k = 0; k < 4; k++) { m.push(0, 0, 0, (k / 4) * TAU + 0.78); m.color(GOLD, 0.5).extrude(starOutline(0.3, 0.14), 0.12, 0, T3.top + 1.5, 0.6); m.pop(); }

  // ---- the spiral of biscuit steps
  if (d === 0) for (const [k, q] of SPIRAL.entries()) {
    const low = q.top < 2.2, y0 = low ? -0.4 : q.top - 0.45, hx = HALF, hz = q.hz - 0.04, col = k & 1 ? BISCUIT2 : BISCUIT;
    m.push(q.x, 0, q.z, q.ry);
    const ring = (y, i, tone) => ({ p: [0, y, 0], rx: hx - i, rz: hz - i, col: tone });
    m.color(col).loft([ring(y0, 0.06, mix(col, C.plum, 0.12)), ring(q.top - 0.12, 0, col), ring(q.top - 0.04, 0.03, col), ring(q.top, 0.13, mix(col, W, 0.14))], 10, { flat: true, capA: !low, capB: true, wave: (_, th) => [1 / Math.pow(Math.abs(Math.cos(th)) ** 5 + Math.abs(Math.sin(th)) ** 5, 0.2), 0] });
    // a ripple of icing on the front edge, baker's dimples, and a button of jam on every other one
    m.color(k & 1 ? W : PINK).tube([[-hx + 0.2, q.top - 0.08, -hz + 0.05], [hx - 0.2, q.top - 0.08, -hz + 0.05]], 0.075, 3);
    m.color(mix(col, C.plum, 0.22)); for (const u of [-0.72, 0, 0.72]) m.quad([u - 0.07, q.top + 0.006, 0.13], [u + 0.07, q.top + 0.006, 0.13], [u + 0.07, q.top + 0.006, -0.01], [u - 0.07, q.top + 0.006, -0.01]);
    if (k & 1) m.color(k % 3 ? BERRY : hex('#FFB347'), 0.1).ball((k & 2 ? 0.4 : -0.4), q.top, 0.06, 0.2, 0.055, 0.2, 7, 3);
    m.pop();
  } else { // one ribbon: top, both sides
    const n = S(d, 0, 30, 16), at = (u) => {
      const f = u * STEPS, k = Math.min(STEPS - 1, Math.floor(f)), q = SPIRAL[k], t = f - k, a = q.a + (t - 0.5) * q.da, next = SPIRAL[Math.min(STEPS - 1, k + 1)];
      return [a, q.r + (next.r - q.r) * t, f * RISE];
    };
    for (const [side, ny] of [[0, 1], [1, 0], [-1, 0]]) surf(m, n, 1, (u, v) => {
      const [a, r, top] = at(u), w = side ? side * HALF : (v - 0.5) * 2 * HALF, y = side ? (v ? top : (top < 2.2 ? -0.4 : top - 0.5)) : top;
      return [Math.sin(a) * (r + w), y, Math.cos(a) * (r + w), Math.sin(a) * side, ny, Math.cos(a) * side, side ? BISCUIT2 : Math.floor(u * 18) & 1 ? BISCUIT : mix(BISCUIT, W, 0.2)];
    });
  }
  if (d < 2) {
    const posts = SPIRAL.filter((_, k) => k > 1 && (k % S(d, 3, 6) === 2 || k === STEPS - 1)), at = (q) => { const p = railAt(q); return [p.x, q.top + 0.86, p.z]; };
    m.set({ gloss: 0.7 }).color(PINK2, 0.08).tube(posts.map(at), 0.1, S(d, 4, 3));
    m.set({ gloss: 0 });
    for (const [k, q] of posts.entries()) {
      const [x, y, z] = at(q);
      if (d === 0) striped(m, [[x, q.top - 0.35, z], [x, y, z]], 0.1, W, C.rose, 4, 0.6); else m.color(W).cyl(x, q.top - 0.3, z, 0.1, 1.15, 3);
      if (k % 2 === 0) gumdrop(m, x, y, z, 0.21, RAINBOW[(k / 2) % 6], d + 1);
    }
  }
}

PROPS.sweetcake = {
  shadows: [{ x: 0, z: 0, r: 11, h: 16 }, { x: 0, z: 0, r: 5, h: 22 }],
  solids: SOLIDS,
  build: buildCake,
};

// ---------------------------------------------------------------- the soft-serve peak
const ground = (x, z) => LAND.land(x, z, Math.hypot(x, z));
const DIR = [0.451, -0.892], SIDE = [0.892, 0.451], SLIDE_FROM = 6.8, SLIDE_TO = 23.5;
/** where the middle of the wafer chute is at t (0 at the top), in the isle's own coordinates */
const slideXZ = (t) => {
  const r = lerp(SLIDE_FROM, SLIDE_TO, t), s = Math.sin(t * TAU) * 2.2 * smooth(0, 0.18, t) * (1 - smooth(0.82, 1, t));
  return [HILL.x + DIR[0] * r + SIDE[0] * s, HILL.z + DIR[1] * r + SIDE[1] * s];
};
export const SLIDE = (() => {
  const n = 36, pts = Array.from({ length: n + 1 }, (_, k) => {
    const [x, z] = slideXZ(k / n), y = Math.max(ground(x, z), ground(x + SIDE[0], z + SIDE[1]), ground(x - SIDE[0], z - SIDE[1])) + 0.42;
    return [x, y, z];
  });
  for (let k = n - 1; k >= 0; k--) pts[k][1] = Math.max(pts[k][1], pts[k + 1][1] + 0.06); // always downhill
  let len = 0; for (let k = 1; k <= n; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1], pts[k][2] - pts[k - 1][2]);
  return { pts, len, n };
})();
/** point t (0..1) along the chute: [x, y, z] in the isle's coordinates */
export const slidePoint = (t, out = [0, 0, 0]) => {
  const f = Math.max(0, Math.min(1, t)) * SLIDE.n, k = Math.min(SLIDE.n - 1, Math.floor(f)), q = f - k, a = SLIDE.pts[k], b = SLIDE.pts[k + 1];
  for (let i = 0; i < 3; i++) out[i] = a[i] + (b[i] - a[i]) * q;
  return out;
};
const SERVE_Y = ground(HILL.x, HILL.z);
const PEAK_SOLIDS = [
  { x: 0, z: 0, r: 4.3, y0: -2, y1: 1.5, platform: 1 }, { x: 0, z: 0, r: 2.7, y0: 1.5, y1: 8 },
  ...Array.from({ length: 12 }, (_, k) => { // the chute is a low wall you can hop, never a trap
    const a = slidePoint((k + 0.2) / 13), b = slidePoint((k + 1.2) / 13), dx = b[0] - a[0], dz = b[2] - a[2];
    return { x: (a[0] + b[0]) / 2 - HILL.x, z: (a[2] + b[2]) / 2 - HILL.z, ry: Math.atan2(dx, dz), hx: 0.72, hz: Math.hypot(dx, dz) / 2, y0: Math.min(ground(a[0], a[2]), ground(b[0], b[2])) - SERVE_Y - 1, y1: (a[1] + b[1]) / 2 - SERVE_Y + 0.15 };
  }),
];

const VAN = hex('#FFF3D2'), STRAWB = hex('#FFA9C8');
/** the coil: a ridged tube that winds in to a curled point */
function swirlPath(u) {
  const a = u * 3.3 * TAU, R = 2.55 * Math.pow(1 - u, 0.85) + 0.05, tip = smooth(0.86, 1, u);
  return [Math.sin(a) * R + tip * 0.7, 1.9 + u * 5.6 + tip * 0.5, Math.cos(a) * R];
}
const swirlThick = (u) => 1.62 * (1 - u * 0.72) * (1 - smooth(0.9, 1, u) * 0.82) * (0.05 + 0.95 * smooth(0, 0.07, u));
function swirlFrame(u) {
  const p = swirlPath(u), e = 0.004, q = swirlPath(Math.min(1, u + e)), o = swirlPath(Math.max(0, u - e));
  const t = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], l = Math.hypot(...t) || 1; t[0] /= l; t[1] /= l; t[2] /= l;
  let n = [-t[2], 0, t[0]]; const ln = Math.hypot(...n) || 1; n = [n[0] / ln, 0, n[2] / ln];
  const b = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]];
  return { p, n, b };
}
const swirlPoint = (u, phi, k = 1) => {
  const { p, n, b } = swirlFrame(u), rad = swirlThick(u) * (1 + 0.11 * Math.cos(phi * 7)) * k, c = Math.cos(phi), s = Math.sin(phi);
  return [p[0] + (n[0] * c + b[0] * s) * rad, p[1] + (n[1] * c + b[1] * s) * rad, p[2] + (n[2] * c + b[2] * s) * rad, n[0] * c + b[0] * s, n[1] * c + b[1] * s, n[2] * c + b[2] * s];
};

function buildPeak(m, d) {
  m.ao = null;
  // ---- a waffle cup, criss-crossed
  const g = S(d, 32, 20, 12);
  m.color(WAFER).lathe(0, -0.4, 0, [[0, 3.5, WAFER2], [1.9, 4.25, WAFER], [2.05, 4.55, WAFER], [2.25, 4.45, WAFER], [2.3, 3.6, mix(WAFER, W, 0.3)]], g, { capB: false });
  if (d < 2) {
    for (let k = 0, n = S(d, 16, 9); k < n; k++) for (const way of [1, -1]) {
      const pts = []; for (let i = 0; i <= 3; i++) { const t = i / 3, a = (k / n) * TAU + way * t * 0.85, r = lerp(3.52, 4.24, t) + 0.03; pts.push([Math.sin(a) * r, -0.35 + t * 1.85, Math.cos(a) * r]); }
      m.color(WAFER2).tube(pts, 0.085, 4);
    }
    m.color(PINK2).torus(0, 1.68, 0, 4.52, 0.17, S(d, 40, 20), S(d, 6, 4), 0, TAU, 'y');
  }
  // ---- the ice cream
  m.color(VAN).lathe(0, 1.4, 0, [[0, 3.6], [0.9, 3.3], [2.2, 2.2], [3.6, 1.35], [5, 0.5]], g);
  m.set({ gloss: 0.45 });
  surf(m, S(d, 84, 30, 22), S(d, 21, 9, 7), (u, v) => {
    const phi = v * TAU, q = swirlPoint(u, phi);
    q.push(mix(VAN, STRAWB, smooth(-0.15, 0.45, Math.sin(phi * 2 + u * 9))));
    return q;
  });
  m.set({ gloss: 0 });
  const tip = swirlPath(1);
  m.color(VAN).ball(tip[0], tip[1], tip[2], swirlThick(1), swirlThick(1), swirlThick(1), 8, 5);
  cherry(m, 0.05, 7.95, 0.05, 0.95, d);
  if (d < 2) {
    const R = rng(12), n = S(d, 48, 8);
    for (let k = 0; k < n; k++) {
      const u = 0.04 + R() * 0.72, phi = R() * TAU, q = swirlPoint(u, phi, 1.01);
      if (q[4] < -0.1) continue;
      sprinkle(m, [q[0], q[1], q[2]], [q[3], q[4], q[5]], R() * TAU, 0.42, RAINBOW[k % 6]);
    }
  }
  // a rolled wafer stuck in at a jaunty angle
  striped(m, [[-1.6, 3.6, 0.8], [-4.4, 7.9, 2.0]], 0.46, WAFER, CHOCO2, S(d, 14, 9, 6), S(d, 0.45, 0.7, 1.4));
  if (d < 2) m.color(CHOCO).torus(-4.4, 7.9, 2.0, 0.34, 0.14, 12, 5, 0, TAU, 'y');

  // ---- the wafer slide, round the front of the mountain
  const O = [HILL.x, SERVE_Y, HILL.z];
  const at = (t) => { const p = slidePoint(t); return [p[0] - O[0], p[1] - O[1], p[2] - O[2]]; };
  const frame = (t) => { const a = at(Math.max(0, t - 0.01)), b = at(Math.min(1, t + 0.01)), dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return { p: at(t), side: [-dz / l, dx / l] }; };
  const nu = S(d, 36, 18, 10);
  const lane = (from, to, yf, yt, col, nx = 0, ny = 1) => surf(m, nu, 1, (u, v) => {
    const { p, side } = frame(u), o = from + (to - from) * v;
    return [p[0] + side[0] * o, p[1] + yf + (yt - yf) * v, p[2] + side[1] * o, side[0] * nx, ny, side[1] * nx, typeof col === 'function' ? col(u, v) : col];
  });
  const planks = (u) => (Math.floor(u * 40) & 1 ? WAFER : mix(WAFER, W, 0.35));
  lane(-0.72, 0.72, 0, 0, planks);
  lane(-0.72, 0.72, -0.24, -0.24, WAFER2, 0, -1);
  for (const s of [-1, 1]) {
    lane(s * 0.72, s * 0.86, 0, 0.42, planks, -s, 0.35);   // inner wall
    lane(s * 0.92, s * 0.8, -0.24, 0.42, WAFER2, s, 0.1);  // outer wall
    const rim = []; for (let k = 0, n = S(d, 24, 12, 6); k <= n; k++) { const { p, side } = frame(k / n); rim.push([p[0] + side[0] * s * 0.84, p[1] + 0.45, p[2] + side[1] * s * 0.84]); }
    m.color(s > 0 ? PINK2 : CHOCO2).tube(rim, 0.12, S(d, 7, 5, 4));
  }
  if (d < 2) for (let k = 2; k < 12; k += 2) { // wafer stripes and little props under it
    const { p, side } = frame(k / 12), gy = ground(p[0] + O[0], p[2] + O[2]) - O[1];
    for (const s of [-1, 1]) striped(m, [[p[0] + side[0] * s * 0.6, gy - 0.8, p[2] + side[1] * s * 0.6], [p[0] + side[0] * s * 0.6, p[1] - 0.2, p[2] + side[1] * s * 0.6]], 0.14, W, C.rose, S(d, 7, 5), 0.3);
  }
  // the gate at the top and a marshmallow to land in
  const top = frame(0.02), end = frame(1);
  for (const s of [-1, 1]) {
    const x = top.p[0] + top.side[0] * s * 1.15, z = top.p[2] + top.side[1] * s * 1.15;
    striped(m, [[x, top.p[1] - 1, z], [x, top.p[1] + 2.5, z]], 0.16, W, C.rose, S(d, 9, 6, 4), S(d, 0.3, 0.45, 1));
    gumdrop(m, x, top.p[1] + 2.5, z, 0.3, s > 0 ? C.sky : C.butter, d);
  }
  {
    const a = [top.p[0] + top.side[0] * 1.15, top.p[1] + 2.3, top.p[2] + top.side[1] * 1.15], b = [top.p[0] - top.side[0] * 1.15, top.p[1] + 2.3, top.p[2] - top.side[1] * 1.15];
    m.color(PINK2).tube([a, [top.p[0], top.p[1] + 2.75, top.p[2]], b], 0.12, S(d, 7, 5, 4));
    m.set({ gloss: 0.8 }).color(C.rose, 0.35).ball(top.p[0], top.p[1] + 2.85, top.p[2], 0.34, 0.3, 0.34, S(d, 10, 7, 5), S(d, 7, 5, 4)).set({ gloss: 0 });
  }
  const gy = ground(end.p[0] + O[0] + DIR[0] * 1.1, end.p[2] + O[2] + DIR[1] * 1.1) - O[1];
  m.color(FROST).lathe(end.p[0] + DIR[0] * 1.2, gy - 0.3, end.p[2] + DIR[1] * 1.2, [[0, 1.2], [0.3, 1.5], [0.55, 1.35], [0.66, 0.7], [0.68, 0.05]], S(d, 18, 12, 8));
  if (d < 2) m.color(PINK).torus(end.p[0] + DIR[0] * 1.2, gy + 0.02, end.p[2] + DIR[1] * 1.2, 1.5, 0.13, S(d, 22, 12), 5, 0, TAU, 'y');
}

PROPS.sweetsoftserve = {
  shadows: [{ x: 0, z: 0, r: 4.5, h: 8 }],
  solids: PEAK_SOLIDS,
  build: buildPeak,
};

export { CAKE };
