// The island itself: heightfield, roads, regions and the baked ground texture.
// Pure data, no DOM/WebGL, so it runs in node tests.
import { clamp, lerp, sat, smooth, noise, fbm } from '../core/math.js';
import { hex, mix } from '../brand.js';
import { ISLES } from './isles/land.js';
import { smallHeight } from './small-land.js';

export const N = 513, CELL = 2, HALF = 512, SIZE = 1024;
export const GT = 2048;             // ground texture resolution (0.5 m per texel)
export const SEA = 0, EDGE = 488;   // water height, invisible world boundary radius
export const TOP = 1040;            // how high anybody can fly
export const HOME = 213;            // inside this radius the first island is fixed: children know every tree of it
export const SUN = (() => { const v = [-0.52, 0.72, 0.46], l = Math.hypot(...v); return v.map((a) => a / l); })();

// r = blooming area used for the "awake" meter. lantern = the Heart Lantern spot.
export const REGIONS = [
  { id: 'plaza',  name: 'Ribbon Plaza',     icon: '🎀', x: 0,    z: 10,   r: 46, lantern: [12, -8],     color: hex('#FF8FBE') },
  { id: 'palace', name: 'Starlace Palace',  icon: '👑', x: 0,    z: -140, r: 44, lantern: [9, -122],    color: hex('#C3A4FF') },
  { id: 'peak',   name: 'Sugarfrost Peak',  icon: '❄️', x: 122,  z: -98,  r: 46, lantern: [122, -98],   color: hex('#9BD8FF') },
  { id: 'cove',   name: 'Pearly Cove',      icon: '🐚', x: 150,  z: 52,   r: 44, lantern: [140, 40],    color: hex('#FFD08A') },
  { id: 'meadow', name: 'Pony Meadow',      icon: '🐴', x: 25,   z: 135,  r: 46, lantern: [25, 128],    color: hex('#FFE27A') },
  { id: 'wood',   name: 'Whisperwood',      icon: '🍄', x: -138, z: 58,   r: 46, lantern: [-138, 58],   color: hex('#8FF0D0') },
  { id: 'lake',   name: 'Mirror Lake',      icon: '🪷', x: -112, z: -82,  r: 46, lantern: [-112, -82],  color: hex('#8FC4FF') },
  // the far isles, over the causeways. Each has a lantern of its own; the festival still belongs to the first seven.
  ...ISLES.map((i) => ({ id: i.id, name: i.name, icon: i.icon, x: i.x, z: i.z, r: 52, lantern: [i.x + i.lantern[0], i.z + i.lantern[1]], color: hex(i.color), isle: true })),
];
export const CORE = 7;              // how many of them are the first island's

// Little islands offshore, inside the boundary: swim, glide or float over. They only raise the sea
// floor, so nothing on the mainland moves (children have saved islands).
export const ISLETS = [
  { id: 'turtle', x: 2,    z: 212, r: 14, top: 2.4 },
  { id: 'falls',  x: -207, z: 16,  r: 16, top: 2.4 },
];
/** the far isle whose land or shallows x, z is on, or null */
export const isleAt = (x, z) => ISLES.find((i) => (x - i.x) ** 2 + (z - i.z) ** 2 < (i.r + 20) ** 2) || null;
export const onIslet = (x, z) => ISLETS.some((i) => Math.hypot(x - i.x, z - i.z) < i.r + 3);

const R = Object.fromEntries(REGIONS.map((r) => [r.id, r]));

// Spokes from the plaza plus one ring road: you can always cruise a full loop in a car.
const ROAD_CTRL = [
  [[0, -22], [4, -48], [-6, -76], [0, -104], [0, -116]],
  [[24, -4], [52, -24], [78, -52], [92, -66]],
  [[28, 14], [62, 18], [96, 34], [128, 40]],
  [[4, 40], [14, 66], [10, 92], [22, 116]],
  [[-28, 16], [-62, 26], [-96, 40], [-126, 54]],
  [[-22, -8], [-46, -30], [-66, -52], [-78, -66]],
  // ring
  [[0, -104], [40, -112], [72, -92], [92, -66], [116, -40], [132, -4], [128, 40], [112, 82], [78, 116], [22, 116], [-32, 128],
   [-78, 112], [-112, 88], [-126, 54], [-140, 18], [-138, -24], [-78, -66], [-48, -104], [0, -104]],
];
export const ROAD_HALF = 3.4;

function spline(ctrl, step = 2) {
  const out = [], P = (k) => ctrl[clamp(k, 0, ctrl.length - 1)];
  for (let k = 0; k < ctrl.length - 1; k++) {
    const [a, b, c, d] = [P(k - 1), P(k), P(k + 1), P(k + 2)];
    const n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let s = 0; s < n; s++) {
      const t = s / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (-a[q] + 3 * b[q] - 3 * c[q] + d[q]) * t3)));
    }
  }
  out.push(ctrl[ctrl.length - 1]);
  return out;
}

export function islandEdge(x, z) {
  const a = Math.atan2(z, x);
  return 207 + 11 * Math.sin(a * 3 + 1) + 7 * Math.sin(a * 5 + 2.2) + 4 * Math.sin(a * 9);
}

function rawHeight(x, z) {
  const d = Math.hypot(x, z), e = d / islandEdge(x, z);
  const inland = 1 - smooth(0.80, 1.06, e);
  let h = lerp(-9, 4.6, inland);
  h += (fbm(x * 0.013 + 5, z * 0.013 + 9, 4) - 0.44) * 24 * inland * inland;
  h = inland > 0.7 ? Math.max(h, 1.6 * smooth(0.7, 0.95, inland)) : h;
  const flat = (r, target, inner, outer) => { const q = Math.hypot(x - r.x, z - r.z); h = lerp(target, h, smooth(inner, outer, q)); };
  // palace hill
  { const q = Math.hypot(x, z + 140); h = lerp(20, h, smooth(33, 74, q)); }
  // sugarfrost: a soft-serve swirl of a mountain with a flat summit
  {
    const dx = x - 122, dz = z + 98, q = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
    const swirl = 2.4 * Math.sin(a + q * 0.30) * smooth(7, 16, q) * (1 - smooth(38, 58, q));
    const m = 46 * (1 - smooth(4, 60, q)) ** 1.15;
    if (q < 60) h = lerp(Math.max(h, 0) * smooth(20, 60, q) + Math.min(m, 44) + swirl, h, smooth(50, 60, q)); // only near the mountain: this once lifted the whole sea floor
  }
  flat(R.plaza, 5, 40, 66);
  flat(R.cove, 1.7, 26, 52);
  { const q = Math.hypot(x - R.meadow.x, z - R.meadow.z); h = lerp(5 + (fbm(x * 0.03, z * 0.03, 2) - 0.5) * 3.4, h, smooth(34, 60, q)); }
  { // mirror lake: bowl with a tiny island in the middle
    const q = Math.hypot(x - R.lake.x, z - R.lake.z);
    const bowl = q < 9 ? lerp(1.3, -2.2, smooth(5, 9, q)) : lerp(-2.2, 2.6, smooth(22, 33, q));
    h = lerp(bowl, h, smooth(33, 56, q));
  }
  for (const i of ISLETS) h = Math.max(h, lerp(-9, i.top, 1 - smooth(i.r - 4, i.r + 8, Math.hypot(x - i.x, z - i.z))));
  h = smallHeight(x, z, h); // the little islands of the empty sea (small-land.js), all beyond 213 m
  const isle = isleAt(x, z);
  if (isle) { // its own shape inside, one soft beach all round, the sea floor beyond
    const lx = x - isle.x, lz = z - isle.z, q = Math.hypot(lx, lz), a = Math.atan2(lz, lx), R = isle.r + 5 * Math.sin(a * 3 + isle.x) + 3 * Math.sin(a * 7 + isle.z);
    h = Math.max(h, lerp(isle.land(lx, lz, q), -9, smooth(R - 14, R + 14, q)));
  }
  return h;
}

export function buildTerrain() {
  const H = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = rawHeight(i * CELL - HALF, j * CELL - HALF);

  const T = { H, roads: [], roadDist: null };
  T.height = (x, z) => sampleHeight(H, x, z);

  // --- roads: smooth a height profile along each spline, then press it into the land ---
  const RD = new Float32Array(GT * GT).fill(99), PD = new Float32Array(GT * GT).fill(99), RH = new Float32Array(N * N), RW = new Float32Array(N * N).fill(99);
  for (const ctrl of ROAD_CTRL) {
    const pts = spline(ctrl), hs = pts.map((p) => Math.max(1.2, T.height(p[0], p[1])));
    for (let k = 0; k < 60; k++) for (let q = 1; q < hs.length - 1; q++) hs[q] = (hs[q - 1] + hs[q] * 2 + hs[q + 1]) / 4;
    T.roads.push(pts.map((p, k) => [p[0], p[1], hs[k]]));
  }
  // paths to and round the far isles. Kept apart from the roads: neighbours, lamps and stars of the first island follow T.roads.
  T.paths = [];
  for (const i of ISLES) for (const [n, local] of [i.way, ...i.paths].entries()) {
    const pts = spline(n ? local.map(([a, b]) => [i.x + a, i.z + b]) : local), hs = pts.map((p) => Math.max(1.7, T.height(p[0], p[1])));
    for (let k = 0; k < 40; k++) for (let q = 1; q < hs.length - 1; q++) hs[q] = Math.max(1.5, (hs[q - 1] + hs[q] * 2 + hs[q + 1]) / 4);
    T.paths.push(pts.map((p, k) => [p[0], p[1], hs[k]]));
  }
  for (const lines of [T.roads, T.paths]) {
  const far = lines === T.paths, D = far ? PD : RD; RW.fill(99);
  for (const road of lines) for (let k = 0; k < road.length - 1; k++) {
    const [ax, az, ah] = road[k], [bx, bz, bh] = road[k + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
    const seg = (x, z) => { const t = sat(((x - ax) * dx + (z - az) * dz) / L2); return [Math.hypot(x - ax - dx * t, z - az - dz * t), ah + (bh - ah) * t]; };
    const pad = 14;
    const i0 = Math.floor((Math.min(ax, bx) - pad + HALF) / CELL), i1 = Math.ceil((Math.max(ax, bx) + pad + HALF) / CELL);
    const j0 = Math.floor((Math.min(az, bz) - pad + HALF) / CELL), j1 = Math.ceil((Math.max(az, bz) + pad + HALF) / CELL);
    for (let j = Math.max(0, j0); j <= Math.min(N - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++) {
      const [d, h] = seg(i * CELL - HALF, j * CELL - HALF), q = j * N + i;
      if (far && H[j * N + i] > 1.4 && Math.hypot(i * CELL - HALF, j * CELL - HALF) < HOME) continue; // on the first island a path is only painted: dry ground there never moves
      if (d < RW[q]) { RW[q] = d; RH[q] = h; }
    }
    const g = SIZE / GT, p2 = 6;
    const u0 = Math.floor((Math.min(ax, bx) - p2 + HALF) / g), u1 = Math.ceil((Math.max(ax, bx) + p2 + HALF) / g);
    const v0 = Math.floor((Math.min(az, bz) - p2 + HALF) / g), v1 = Math.ceil((Math.max(az, bz) + p2 + HALF) / g);
    for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) {
      const d = seg((u + 0.5) * g - HALF, (v + 0.5) * g - HALF)[0], q = v * GT + u;
      if (d < D[q]) D[q] = d;
    }
  }
  for (let q = 0; q < N * N; q++) if (RW[q] < 13) H[q] = lerp(RH[q], H[q], smooth(ROAD_HALF + 1.2, 13, RW[q]));
  const copy = H.slice(); // knit crossings together
  for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
    const q = j * N + i; if (RW[q] > 12) continue;
    H[q] = (copy[q] * 2 + copy[q - 1] + copy[q + 1] + copy[q - N] + copy[q + N]) / 6;
  }
  if (!far) { const H0 = H.slice(); T.old = { height: (x, z) => sampleHeight(H0, x, z) }; T.old.normal = normalOf(T.old); } // the land before there were causeways: the trees of the first island were scattered over this
  }
  T.roadDist = (x, z) => {
    const u = Math.floor((x + HALF) * GT / SIZE), v = Math.floor((z + HALF) * GT / SIZE);
    return u < 0 || v < 0 || u >= GT || v >= GT ? 99 : RD[v * GT + u];
  };
  /** the same for the paths to the far isles */
  T.pathDist = (x, z) => {
    const u = Math.floor((x + HALF) * GT / SIZE), v = Math.floor((z + HALF) * GT / SIZE);
    return u < 0 || v < 0 || u >= GT || v >= GT ? 99 : PD[v * GT + u];
  };
  T.RD = RD; T.PD = PD;
  T.normal = normalOf(T);
  return T;
}

const normalOf = (T) => (x, z, o = [0, 1, 0]) => {
  const e = 1.2, dx = T.height(x - e, z) - T.height(x + e, z), dz = T.height(x, z - e) - T.height(x, z + e), l = Math.hypot(dx, 2 * e, dz);
  o[0] = dx / l; o[1] = 2 * e / l; o[2] = dz / l; return o;
};
/** exact triangle interpolation, identical to the LOD0 mesh, so feet never float or sink */
function sampleHeight(H, x, z) {
  const fx = clamp((x + HALF) / CELL, 0, N - 1.001), fz = clamp((z + HALF) / CELL, 0, N - 1.001);
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, q = j * N + i;
  const a = H[q], b = H[q + 1], c = H[q + N], d = H[q + N + 1];
  return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}

const G = {
  grassA: hex('#7FDDB0'), grassB: hex('#B4EC9C'), grassC: hex('#5FCFB4'), wood: hex('#58C2AE'), gold: hex('#CFEF8E'),
  sand: hex('#FFE8C6'), wet: hex('#F2CFA8'), bed: hex('#BFE9DC'), snow: hex('#F7F6FF'), snow2: hex('#D9DCFF'), rock: hex('#C4AEE4'), rock2: hex('#A88FD4'),
  road: hex('#FBDCCB'), road2: hex('#F6C6C6'), edge: hex('#FF9FC6'), tileA: hex('#FBE6DC'), tileB: hex('#FFB3CF'), tileC: hex('#C6B0FA'), frostingPink: hex('#FFD6E8'),
};

const line = (d, w) => 1 - smooth(w * 0.6, w * 1.7, Math.abs(d));
/** Bakes albedo (rgb) + shadow (a). shadows: [{x,z,rx,rz,ry,h}] cast along the fixed sun direction. */
export function bakeGround(T, shadows) {
  const px = new Uint8Array(GT * GT * 4), g = SIZE / GT;
  const mask = new Float32Array(N * N); // where flowers may grow
  const slopeAt = (x, z) => 1 - T.normal(x, z, tmp)[1], tmp = [0, 1, 0];
  const type = (x, z, h, slope, rd) => {
    const n1 = fbm(x * 0.045, z * 0.045, 3), n2 = noise(x * 0.9, z * 0.9);
    let c = mix(G.grassA, G.grassB, smooth(0.32, 0.68, n1));
    const isle = isleAt(x, z); if (isle) c = mix(c, isle.lawn ??= hex(isle.grass), 0.8);
    const wd = Math.hypot(x + 138, z - 58); c = mix(G.wood, c, smooth(30, 64, wd));
    const md = Math.hypot(x - 25, z - 135); c = mix(mix(G.gold, G.grassB, n1), c, smooth(28, 62, md));
    c = mix(c, G.grassC, n2 * 0.22);
    let grow = 1;
    const beach = 1 - smooth(1.5, 2.5, h + (n1 - 0.5) * 1.4);
    if (beach > 0) { c = mix(c, mix(G.wet, G.sand, smooth(-0.2, 0.9, h + n2 * 0.2)), beach); grow *= 1 - beach; }
    if (h < -0.4) c = mix(c, G.bed, smooth(-0.4, -4, h) || smooth(0.4, 4, -h));
    const pk = Math.hypot(x - 122, z + 98);
    const rocky = smooth(0.16, 0.30, slope) * (1 - beach);
    if (rocky > 0) { c = mix(c, mix(G.rock, G.rock2, n2), rocky); grow *= 1 - rocky; }
    if (isle && isle.ground) { const own = isle.ground(x - isle.x, z - isle.z, h, n1, n2); if (own) { const k = own.k ?? 1; c = mix(c, own.c, k); grow *= own.grow ?? 1 - k; } }
    const snow = isle ? 0 : smooth(17, 23, h + (n1 - 0.5) * 9) * (1 - smooth(56, 70, pk));
    if (snow > 0) {
      const band = 0.5 + 0.5 * Math.sin(h * 0.9 + n1 * 5); // pink strawberry-swirl layers
      c = mix(c, mix(mix(G.snow2, G.snow, n1 * 1.3), G.frostingPink, band * 0.55 * (1 - smooth(34, 42, h))), snow); grow *= 1 - snow * 0.9;
    }
    // plaza rosette and palace court paving
    const pd = Math.hypot(x, z - 10);
    if (pd < 25) {
      const a = Math.atan2(z - 10, x), petal = Math.abs(Math.cos(a * 4)) * 9 + 9;
      let t = mix(mix(G.tileC, G.tileB, smooth(6.6, 7.4, pd)), G.tileA, smooth(petal - 0.5, petal + 0.5, pd)); // smoothed edges: 0.5 m texels, no stair-steps
      t = mix(t, G.edge, Math.max(line(pd - petal, 0.5), line(pd - 7, 0.45), smooth(22.9, 23.6, pd)));
      c = mix(mix(t, G.tileA, n2 * 0.16), c, smooth(24.3, 25, pd)); grow = 0;
    }
    const cd = Math.hypot(x, z + 140);
    if (cd < 25) {
      const chk = (Math.floor((x + 500) / 3) + Math.floor((z + 500) / 3)) & 1;
      c = mix(mix(mix(chk ? G.tileA : G.tileC, G.tileA, n2 * 0.2), G.edge, smooth(23.1, 23.8, cd)), c, smooth(24.3, 25, cd)); grow = 0;
    }
    if (rd < ROAD_HALF + 1.2 && pd > 24.2 && cd > 24.2) {
      const t = mix(mix(G.road, G.road2, smooth(0.3, 0.8, noise(x * 1.7, z * 1.7))), G.edge, smooth(ROAD_HALF - 0.5, ROAD_HALF + 0.1, rd));
      c = mix(t, c, smooth(ROAD_HALF + 0.5, ROAD_HALF + 1.2, rd)); grow = 0;
    } else if (rd < 5.2) grow *= smooth(4.2, 5.2, rd);
    return [c, grow];
  };
  for (let v = 0; v < GT; v++) for (let u = 0; u < GT; u++) {
    const x = (u + 0.5) * g - HALF, z = (v + 0.5) * g - HALF, q = v * GT + u, o = q * 4;
    const h = T.height(x, z);
    if (h < -5) { px[o] = G.bed[0] * 255; px[o + 1] = G.bed[1] * 255; px[o + 2] = G.bed[2] * 255; px[o + 3] = 255; continue; }
    const [c] = type(x, z, h, slopeAt(x, z), Math.min(T.RD[q], T.PD[q]));
    px[o] = sat(c[0]) * 255; px[o + 1] = sat(c[1]) * 255; px[o + 2] = sat(c[2]) * 255; px[o + 3] = 255;
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * CELL - HALF, z = j * CELL - HALF, h = T.H[j * N + i];
    mask[j * N + i] = h < 1 ? 0 : type(x, z, h, slopeAt(x, z), Math.min(T.roadDist(x, z), T.pathDist(x, z)))[1];
  }
  // soft elongated blob shadows, laid along the sun direction
  const kx = -SUN[0] / SUN[1], kz = -SUN[2] / SUN[1];
  for (const s of shadows) {
    const L = Math.min(s.h, 16), ex = kx * L * 0.5, ez = kz * L * 0.5, cx = s.x + ex, cz = s.z + ez;
    const len = Math.hypot(ex, ez), ang = Math.atan2(ez, ex), ca = Math.cos(ang), sa = Math.sin(ang);
    const A = s.r + len, B = s.r, rad = A + 1;
    const u0 = Math.max(0, Math.floor((cx - rad + HALF) / g)), u1 = Math.min(GT - 1, Math.ceil((cx + rad + HALF) / g));
    const v0 = Math.max(0, Math.floor((cz - rad + HALF) / g)), v1 = Math.min(GT - 1, Math.ceil((cz + rad + HALF) / g));
    for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) {
      const dx = (u + 0.5) * g - HALF - cx, dz = (v + 0.5) * g - HALF - cz;
      const p = (dx * ca + dz * sa) / A, q = (-dx * sa + dz * ca) / B, d = Math.sqrt(p * p + q * q);
      if (d >= 1.12) continue;
      const o = (v * GT + u) * 4 + 3, k = 1 - (s.k ?? 0.62) * (1 - smooth(0.62, 1.12, d));
      px[o] = Math.min(px[o], k * 255 + 0) * 0.86 + px[o] * 0.14 * k;
    }
    for (let j = 0; j < 1 && s.solid; j++) { // no flowers inside buildings
      const i0 = Math.floor((s.x - s.r + HALF) / CELL), i1 = Math.ceil((s.x + s.r + HALF) / CELL), j0 = Math.floor((s.z - s.r + HALF) / CELL), j1 = Math.ceil((s.z + s.r + HALF) / CELL);
      for (let b = Math.max(0, j0); b <= Math.min(N - 1, j1); b++) for (let a = Math.max(0, i0); a <= Math.min(N - 1, i1); a++) if (Math.hypot(a * CELL - HALF - s.x, b * CELL - HALF - s.z) < s.r + 0.6) mask[b * N + a] = 0;
    }
  }
  return { px, mask };
}

