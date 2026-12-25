// The Star Comet coaster: one closed, smooth track. Pure sums, no DOM: the props draw it and the game runs on it.
// Local isle coordinates; y is the height of the rail tops above the sea.
import { clamp, wrapPi, TAU } from '../../core/math.js';

export const DS = 0.5;                       // metres between samples
export const LOOP = { x: 40.8, z: 10, y: 5.8, up: 5.4, along: 4.4, side: 2.8, drift: 3 };
const G_PULL = 6, V_LIFT = 4.6, V_MIN = 7, V_MAX = 13, TOP_Y = 22.5, ACC = 5, DRAG = 0.34, SIDE = 9.5; // SIDE: the most a bend may push sideways, m/s²

// control points: [x, y, z, kind]  kind: 's' station, 'u' the lift hill, 'l' the loop
const CTRL = [
  [-13, 3.9, -42, 's'], [-5, 3.9, -42, 's'], [4, 3.9, -42, 's'], [13, 3.9, -42, 'u'],
  [22.5, 6.1, -42, 'u'], [32.5, 12.6, -41.2, 'u'], [42, 19.4, -37.5, 'u'],
  [49, 21.6, -30.5], [54, 17.4, -21.5], [58.5, 10.8, -13], [64.5, 5.8, -4.5],
  [71.5, 3.4, 5.5], [75.5, 2.4, 17], [72.5, 3.2, 29], [64, 6, 36.5],
  [55, 10.2, 37], [47.5, 9.2, 31], [43.2, 7, 24], [41.2, 5.9, 17],
  ...Array.from({ length: 17 }, (_, k) => {
    const f = (k / 16) * TAU, L = LOOP;
    return [L.x - L.side * (k / 16), L.y + L.up * (1 - Math.cos(f)), L.z - L.along * Math.sin(f) - L.drift * (k / 16), 'l'];
  }),
  [37.4, 6, 0.5], [36.4, 6.8, -10], [34, 7.6, -18.5],
  [27, 8.6, -23], [16.5, 6.6, -23.2], [6, 8.8, -23], [-4, 6.6, -23.8], [-12.5, 6.8, -25.5],
  [-19.6, 5.5, -28.4], [-23.6, 4.6, -34.4], [-20.8, 4, -40.2],
];

/** centripetal Catmull-Rom between b and c */
function curve(a, b, c, d, u, o) {
  const k = (p, q) => Math.max(1e-4, Math.sqrt(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])));
  const t1 = k(a, b), t2 = t1 + k(b, c), t3 = t2 + k(c, d), t = t1 + (t2 - t1) * u;
  for (let i = 0; i < 3; i++) {
    const A1 = (a[i] * (t1 - t) + b[i] * t) / t1, A2 = (b[i] * (t2 - t) + c[i] * (t - t1)) / (t2 - t1), A3 = (c[i] * (t3 - t) + d[i] * (t - t2)) / (t3 - t2);
    const B1 = (A1 * (t2 - t) + A2 * t) / t2, B2 = (A2 * (t3 - t) + A3 * (t - t1)) / (t3 - t1);
    o[i] = (B1 * (t2 - t) + B2 * (t - t1)) / (t2 - t1);
  }
  return o;
}

const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };
const cross = (a, b, o = [0, 0, 0]) => { const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0]; o[0] = x; o[1] = y; o[2] = z; return o; };
const blur = (list, w, times = 2) => { // moving average round the closed track
  const n = list.length;
  for (let t = 0; t < times; t++) {
    const src = list.slice(); let sum = 0; for (let k = -w; k <= w; k++) sum += src[(k + n) % n];
    for (let i = 0; i < n; i++) { list[i] = sum / (2 * w + 1); sum += src[(i + w + 1) % n] - src[(i - w + n) % n]; }
  }
  return list;
};

let made = null;
/** { n, len, P, T, U: Float64Array n*3, yaw, v: Float64Array, kind: array, station: distance of the first station sample } */
export function track() {
  if (made) return made;
  // 1. a fine polyline along the spline
  const fine = [], N = CTRL.length, at = (k) => CTRL[(k + N) % N];
  for (let i = 0; i < N; i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    const kind = b[3] === 'l' && c[3] === 'l' ? 'l' : b[3] === 's' ? 's' : b[3] === 'u' ? 'u' : '';
    for (let q = 0; q < 40; q++) fine.push({ p: curve(a, b, c, d, q / 40, [0, 0, 0]), kind });
  }
  // 2. even steps along it
  const run = [0]; for (let i = 1; i <= fine.length; i++) { const a = fine[i - 1].p, b = fine[i % fine.length].p; run.push(run[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); }
  const total = run[fine.length], n = Math.round(total / DS), step = total / n;
  // s = 0 is where the front car waits: on the station straight, at x = 4
  let zero = 0; { let best = 1e9; fine.forEach((f, i) => { if (f.kind === 's') { const e = Math.abs(f.p[0] - 4); if (e < best) { best = e; zero = run[i]; } } }); }
  const P = new Float64Array(n * 3), T = new Float64Array(n * 3), U = new Float64Array(n * 3), yaw = new Float64Array(n), v = new Float64Array(n), kind = new Array(n);
  for (let k = 0, j = 0, wrapped = false; k < n; k++) {
    let s = zero + k * step; if (s >= total) { s -= total; if (!wrapped) { wrapped = true; j = 0; } }
    while (j < fine.length - 1 && run[j + 1] <= s) j++;
    const u = (s - run[j]) / Math.max(1e-9, run[j + 1] - run[j]), a = fine[j].p, b = fine[(j + 1) % fine.length].p;
    for (let i = 0; i < 3; i++) P[k * 3 + i] = a[i] + (b[i] - a[i]) * u;
    kind[k] = fine[j].kind;
  }
  for (let k = 0; k < n; k++) {
    const a = ((k + n - 1) % n) * 3, b = ((k + 1) % n) * 3, t = norm([P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]]);
    T.set(t, k * 3);
  }
  // 3. how fast: rolling downhill, carried up by the lift, never more than the next metre can change
  const flatHead = (k) => Math.atan2(T[((k + n) % n) * 3], T[((k + n) % n) * 3 + 2]);
  let crest = 0; for (let k = 0; k < n; k++) if (P[k * 3 + 1] > P[crest * 3 + 1]) crest = k;
  for (let k = 0; k < n; k++) {
    const y = P[k * 3 + 1], run = ((k - crest + n) % n) * step;       // the further from the top of the lift, the more the roll has worn off
    v[k] = kind[k] === 'u' ? V_LIFT : kind[k] === 's' ? 7 : clamp(Math.sqrt(Math.max(0, V_LIFT * V_LIFT + 2 * G_PULL * (TOP_Y - y) - DRAG * run)), kind[k] === 'l' ? 9 : V_MIN, V_MAX);
    const turn = Math.abs(wrapPi(flatHead(k + 4) - flatHead(k - 4))) / (8 * step);
    if (kind[k] !== 'l' && turn > 0.01) v[k] = Math.min(v[k], Math.sqrt(SIDE / turn));
  }
  for (let t = 0; t < 2; t++) {
    for (let k = 1; k <= n; k++) v[k % n] = Math.min(v[k % n], Math.sqrt(v[(k - 1) % n] ** 2 + 2 * ACC * step));
    for (let k = n - 1; k >= 0; k--) v[k] = Math.min(v[k], Math.sqrt(v[(k + 1) % n] ** 2 + 2 * ACC * step));
  }
  // 4. which way is up: banked into the bends, and round the inside of the loop
  const head = new Float64Array(n); for (let k = 0; k < n; k++) head[k] = Math.atan2(T[k * 3], T[k * 3 + 2]);
  const bank = new Float64Array(n), inLoop = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const turn = wrapPi(head[(k + 2) % n] - head[(k + n - 2) % n]) / (4 * step);
    bank[k] = kind[k] === 'l' || kind[k] === 's' ? 0 : clamp(Math.atan(v[k] * v[k] * turn / 11) * 0.8, -0.5, 0.5);
    inLoop[k] = kind[k] === 'l' ? 1 : 0;
  }
  blur(bank, 8, 3); blur(inLoop, 3, 1);
  const side = [-1, 0, 0], up = [0, 1, 0];
  for (let k = 0; k < n; k++) {
    const t = [T[k * 3], T[k * 3 + 1], T[k * 3 + 2]];
    const flat = norm([-t[0] * t[1], 1 - t[1] * t[1], -t[2] * t[1]]);          // world up, square to the track
    let u = flat;
    if (inLoop[k] > 0) { const round = norm(cross(t, side)), w = inLoop[k]; u = norm([flat[0] * (1 - w) + round[0] * w, flat[1] * (1 - w) + round[1] * w, flat[2] * (1 - w) + round[2] * w]); if (w > 0.6) u = round; }
    const x = cross(u, t, [0, 0, 0]), c = Math.cos(bank[k]), sn = Math.sin(bank[k]);
    up[0] = u[0] * c + x[0] * sn; up[1] = u[1] * c + x[1] * sn; up[2] = u[2] * c + x[2] * sn;
    U.set(norm(up), k * 3);
  }
  // 5. the way a camera should face: along the track, but never somersaulting with the loop
  const sx = new Float64Array(n), sz = new Float64Array(n);
  for (let k = 0; k < n; k++) { const loop = kind[k] === 'l'; sx[k] = loop ? 0 : Math.sin(head[k]); sz[k] = loop ? -1 : Math.cos(head[k]); }
  blur(sx, 6); blur(sz, 6);
  for (let k = 0; k < n; k++) yaw[k] = Math.atan2(sx[k], sz[k]);
  made = { n, len: total, step, P, T, U, yaw, v, kind, bank };
  return made;
}

const F = { p: [0, 0, 0], t: [0, 0, 0], u: [0, 1, 0], x: [1, 0, 0], yaw: 0, v: 0, kind: '' };
/** the track at distance s (wraps): place, forward, up, side, camera heading and speed */
export function frame(s, o = F) {
  const K = track(), q = (((s / K.step) % K.n) + K.n) % K.n, a = Math.floor(q) % K.n, b = (a + 1) % K.n, u = q - Math.floor(q);
  for (let i = 0; i < 3; i++) {
    o.p[i] = K.P[a * 3 + i] + (K.P[b * 3 + i] - K.P[a * 3 + i]) * u;
    o.t[i] = K.T[a * 3 + i] + (K.T[b * 3 + i] - K.T[a * 3 + i]) * u;
    o.u[i] = K.U[a * 3 + i] + (K.U[b * 3 + i] - K.U[a * 3 + i]) * u;
  }
  norm(o.t); const d = o.u[0] * o.t[0] + o.u[1] * o.t[1] + o.u[2] * o.t[2]; for (let i = 0; i < 3; i++) o.u[i] -= o.t[i] * d; norm(o.u);
  cross(o.u, o.t, o.x);
  o.yaw = K.yaw[a] + wrapPi(K.yaw[b] - K.yaw[a]) * u; o.v = K.v[a] + (K.v[b] - K.v[a]) * u; o.kind = K.kind[a];
  return o;
}
