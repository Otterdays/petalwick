// Where everything high above is, and every guided way through the air: launch blossoms (up), rainbow slides (down),
// wind lanes to the far isles, the balloon, the Moonboat and the whale. Pure numbers: no props, no DOM.
import { TAU, clamp, lerp, smooth, wrapPi } from '../core/math.js';
import { ISLES } from './isles/land.js';

/** the tiers, from the lowest to the moon. r = how far you can walk from the middle */
export const TIERS = [
  { id: 'village',  icon: '☁️', name: 'Cotton Hollow',     x: 78,   z: -50,  y: 106, r: 24 },
  { id: 'falls',    icon: '💦', name: 'Neverfall',          x: -100, z: -80,  y: 200, r: 25 },
  { id: 'orchard',  icon: '🍐', name: 'Starfruit Orchard',  x: -95,  z: 110,  y: 300, r: 24 },
  { id: 'whale',    icon: '🐋', name: 'Whale\'s Rest',      x: 112,  z: 24,   y: 405, r: 20 },
  { id: 'garden',   icon: '🌷', name: 'Sleepybud Garden',   x: 62,   z: -138, y: 520, r: 23 },
  { id: 'pinwheel', icon: '🌬️', name: 'Pinwheel Rise',      x: -116, z: 2,    y: 650, r: 22 },
  { id: 'stars',    icon: '🔭', name: 'Stargazer Dome',     x: 48,   z: 104,  y: 800, r: 22 },
  { id: 'moon',     icon: '🌜', name: 'Moon Perch',         x: 0,    z: -20,  y: 990, r: 24 },
];
export const FOOT = { x: 9, z: 34 };                    // the balloon's deck, a few steps from where everybody starts
export const T = Object.fromEntries(TIERS.map((t) => [t.id, t]));

const to = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
/** a place on tier t at bearing a, d metres from its middle */
export const at = (t, a, d, up = 0) => [t.x + Math.sin(a) * d, t.y + up, t.z + Math.cos(a) * d];
for (const [k, t] of TIERS.entries()) { // arrivals and departures share the front half; the back half belongs to the view
  t.k = k; t.prev = to(t, TIERS[k - 1] || FOOT); t.next = TIERS[k + 1] ? to(t, TIERS[k + 1]) : t.prev + 1.7;
  const turn = wrapPi(t.next - t.prev), s = Math.sign(turn) || 1;
  t.ry = t.prev + turn / 2;                              // local +z looks the way people come and go
  t.slideFrom = t.prev; t.landUp = t.prev - s * 0.62; t.launch = t.next; t.landSlide = t.next + s * 0.55;
}
/** local (a, b) of a tier to world x, z */
export const local = (t, a, b) => [t.x + a * Math.cos(t.ry) + b * Math.sin(t.ry), t.z - a * Math.sin(t.ry) + b * Math.cos(t.ry)];

// ---------------------------------------------------------------- a path you can ride: points every STEP metres
const STEP = 2;
/** f(u) for u in 0..1 -> [x, y, z], resampled so that a rider's speed is even */
export function path(f, fine = 400) {
  const raw = Array.from({ length: fine + 1 }, (_, k) => f(k / fine)), pts = [raw[0]]; let left = STEP, len = 0;
  for (let k = 1; k <= fine; k++) {
    let a = raw[k - 1]; const b = raw[k]; let d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); len += d;
    while (d >= left && d > 0) { const q = left / d; a = [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * q); pts.push(a); d -= left; left = STEP; }
    left -= d;
  }
  if (left < STEP * 0.98) pts.push(raw[fine]);
  return { pts, len };
}
/** the point s metres along, written into out */
export function along(p, s, out = [0, 0, 0]) {
  const q = clamp(s / STEP, 0, p.pts.length - 1), k = Math.min(p.pts.length - 2, Math.floor(q)), t = q - k, a = p.pts[k], b = p.pts[k + 1];
  for (let i = 0; i < 3; i++) out[i] = a[i] + (b[i] - a[i]) * t;
  return out;
}
const bezier = (a, b, c, d) => (u) => { const v = 1 - u; return [0, 1, 2].map((i) => v * v * v * a[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c[i] + u * u * u * d[i]); };
/** a smooth line through points */
export const spline = (P) => (u) => {
  const q = u * (P.length - 1), k = Math.min(P.length - 2, Math.floor(q)), t = q - k, g = (n) => P[clamp(n, 0, P.length - 1)], [a, b, c, d] = [g(k - 1), g(k), g(k + 1), g(k + 2)];
  return [0, 1, 2].map((i) => 0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (-a[i] + 3 * b[i] - 3 * c[i] + d[i]) * t * t * t));
};

// ---------------------------------------------------------------- up: launch blossoms, tier to tier
export const BLOSSOMS = TIERS.slice(0, -1).map((t, k) => {
  const n = TIERS[k + 1], from = at(t, t.launch, t.r - 6), land = at(n, n.landUp, n.r * 0.6, 1.2), rise = n.y - t.y;
  const out = at(t, t.launch, t.r + 26, rise * 0.95), over = at(n, n.landUp, n.r * 0.95, 26);
  return { kind: 'up', tier: k, to: k + 1, x: from[0], y: t.y, z: from[2], land, path: path(bezier([from[0], t.y + 1, from[2]], out, over, land)) };
});
// ---------------------------------------------------------------- down: rainbow slides, tier to tier
export const SLIDES = TIERS.slice(1).map((t, k) => {
  const n = TIERS[k], a = at(t, t.slideFrom, t.r - 2.2, 0.45), b = at(n, n.landSlide, n.r - 3.5, 0.4), dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), side = k & 1 ? 1 : -1;
  const f = (u) => { const w = side * 20 * Math.sin(u * TAU) * smooth(0, 0.12, u) * (1 - smooth(0.88, 1, u)), e = lerp(u, u * u * (3 - 2 * u), 0.88); return [a[0] + dx * u + dz / L * w, a[1] + (b[1] - a[1]) * e, a[2] + dz * u - dx / L * w]; };
  return { kind: 'slide', tier: k + 1, to: k, x: a[0], y: t.y, z: a[2], land: [...at(n, n.landSlide, n.r - 8, 0.8)], path: path(f) };
});
export const PIECE = 16;                                 // steps of a slide in one piece of model (32 m)

// ---------------------------------------------------------------- the wind: rings that carry you to the far isles, and two that carry you up
const LANES_TO = [['village', 'fair'], ['falls', 'moon'], ['orchard', 'coral'], ['whale', 'sweet'], ['garden', 'fern'], ['pinwheel', 'linden']];
const lane = (f, n, name, end) => { const p = path(f), rings = Array.from({ length: n }, (_, k) => along(p, 5 + (p.len - 10) * k / (n - 1)).map((v) => +v.toFixed(2))); return { kind: 'wind', name, path: p, rings, end }; };
export const LANES = LANES_TO.map(([id, isle], k) => {
  const t = T[id], i = ISLES.find((q) => q.id === isle), a = to(t, i), A = at(t, a, t.r + 5, 1.2), b = to(i, t), B = [i.x + Math.sin(b) * 40, 24, i.z + Math.cos(b) * 40];
  const dx = B[0] - A[0], dz = B[2] - A[2], L = Math.hypot(dx, dz), w = k & 1 ? 34 : -34;
  const f = (u) => { const q = w * Math.sin(u * TAU) * Math.min(1, u * 4) * Math.min(1, (1 - u) * 4); return [A[0] + dx * u + dz / L * q, lerp(A[1], B[1], u ** 1.25), A[2] + dz * u - dx / L * q]; };
  return lane(f, Math.round(Math.hypot(L, A[1] - B[1]) / 72) + 1, `${id}-${isle}`);
});
{ // from the gate of the Cloud Garden, round by the palace side, up to Cotton Hollow
  const t = T.village, a = -1.27, b = to({ x: 0, z: 0 }, t) + TAU / 2 - Math.PI, turn = -(TAU - Math.abs(b - a)), end = at(t, to(t, { x: 0, z: -78 }), t.r - 6, 2.2);
  const f = (u) => { const q = a + turn * u, R = 88, p = [Math.sin(q) * R, lerp(46, t.y + 6, u), Math.cos(q) * R], e = smooth(0.72, 1, u); return p.map((v, i) => lerp(v, end[i], e)); };
  LANES.push(lane(f, 6, 'garden-village'));
}
{ // a wide spiral from the Stargazer Dome to the Moon
  const s = T.stars, t = T.moon, a = s.launch + 0.75, A = at(s, a, s.r + 5, 1.4), c = [t.x, 0, t.z], q0 = Math.atan2(A[0] - c[0], A[2] - c[2]), r0 = Math.hypot(A[0] - c[0], A[2] - c[2]);
  const f = (u) => { const q = q0 + u * TAU * 1.12, R = lerp(lerp(r0, t.r + 14, u), t.r - 7, smooth(0.88, 1, u)); return [c[0] + Math.sin(q) * R, lerp(lerp(A[1], t.y + 9, Math.min(1, u / 0.88)), t.y + 3, smooth(0.88, 1, u)), c[2] + Math.cos(q) * R]; };
  LANES.push(lane(f, 9, 'stars-moon'));
}
/** the Great Swoop: from the moon, twice round the whole world and home to the plaza. Only its first rings are drawn. */
export const SWOOP = (() => {
  const t = T.moon, a = t.next + 0.9, A = at(t, a, t.r + 5, 1.2);
  const f = (u) => { const q = a + u * TAU * 2.2, R = lerp(lerp(t.r + 5, 235, smooth(0, 0.35, u)), 14, smooth(0.62, 1, u)), y = lerp(A[1], 7, u ** 1.05), e = smooth(0, 0.3, u); return [lerp(t.x, 4, e) + Math.sin(q) * R, y, lerp(t.z, 22, e) + Math.cos(q) * R]; };
  const p = path(f, 1600); return { kind: 'wind', name: 'swoop', path: p, rings: [5, 45, 85].map((s) => along(p, s).map((v) => +v.toFixed(2))), swoop: true };
})();
LANES.push(SWOOP);

// ---------------------------------------------------------------- the balloon and the Moonboat
export const DOCK = at(T.village, T.village.prev, T.village.r + 3.4, 0.1); // the balloon's place at Cotton Hollow
{ const v = T.village, m = T.moon, port = (t, d) => at(t, t.ry + Math.PI * 0.62, t.r + d, 0.9); // sails up past every tier, comes home the same way
  const [px, pz] = local(v, 45.2, 15.5); T.village.port = [px, v.y + 0.9, pz]; T.moon.port = port(m, 7);
}
const passing = (t) => at(t, Math.atan2(t.x, t.z), t.r + 20, 9);
export const VOYAGE = path(spline([T.village.port, ...TIERS.slice(1, -1).map(passing), at(T.moon, T.moon.ry + Math.PI * 0.62, 62, -45), T.moon.port]), 1200);
/** the whale: a lazy ring round the sky, and back to her pier */
const W = T.whale;
export const WHALE_AT = local(W, 0, -(W.r + 11.5));      // where she sleeps; she lies along local x
export const WHALE_YAW = W.ry + Math.PI / 2;
export const WHALE_TRIP = (() => {
  const h = [WHALE_AT[0], W.y - 2.6, WHALE_AT[1]], f = [Math.sin(WHALE_YAW), Math.cos(WHALE_YAW)], R = 95, cx = h[0] + f[1] * R * 0 - Math.sin(W.ry) * R, cz = h[2] - Math.cos(W.ry) * R, a0 = Math.atan2(h[0] - cx, h[2] - cz);
  const s = Math.sign(Math.cos(a0) * f[0] - Math.sin(a0) * f[1]) || 1; // set off the way she is looking
  return path((u) => { const a = a0 + s * u * TAU; return [cx + Math.sin(a) * R, h[1] + 30 * Math.sin(u * Math.PI) ** 2 + 7 * Math.sin(u * TAU * 4) * Math.sin(u * Math.PI), cz + Math.cos(a) * R]; }, 800);
})();

/** warm air that starts high up: { x, y (where it starts), z, top, rise } */
const spout = (t, a, d, h) => { const [x, , z] = at(t, a, d); return { x, y: t.y, z, top: t.y + h, rise: 11 }; };
export const SPOUTS = [spout(T.falls, T.falls.ry + Math.PI * 0.5, 17, 24), spout(T.pinwheel, T.pinwheel.ry, 5, 24), spout(T.moon, T.moon.ry - 1.75, 17, 33)];

// ---------------------------------------------------------------- small islets that fill the sky: x, z, y, size, kind
export const ISLETS_UP = [
  [40, 425, 96, 1.5, 0], [430, 52, 118, 1.35, 1], [8, -434, 108, 1.6, 0], [-428, 78, 92, 1.4, 2], [-296, -318, 128, 1.2, 1], [312, -318, 100, 1.45, 2],
  [205, -44, 152, 1, 2], [-208, -20, 168, 1, 0], [26, 214, 136, 1.05, 1], [178, 152, 226, 0.9, 0],
];
/** bouncy clouds: a second way from Cotton Hollow toward Neverfall, up and up. x, z, y */
export const PILLOWS = Array.from({ length: 11 }, (_, k) => { const t = T.village, a = t.launch + 0.5 - k * 0.3, d = t.r + 9 + k * 1.5; return [t.x + Math.sin(a) * d, t.z + Math.cos(a) * d, t.y - 1 + k * 8]; });
