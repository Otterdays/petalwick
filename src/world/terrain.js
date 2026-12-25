// The island itself: heightfield, roads and regions. What it is made of and painted with: ground.js.
// Pure data, no DOM/WebGL, so it runs in node tests.
import { clamp, lerp, sat, smooth, noise, fbm } from '../core/math.js';
import { hex } from '../brand.js';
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
  { id: 'palace', name: 'Starlace Castle',  icon: '👑', x: 0,    z: -140, r: 44, lantern: [9, -122],    color: hex('#C3A4FF') },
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
    const path = pts.map((p, k) => [p[0], p[1], hs[k]]); path.way = !n; T.paths.push(path); // way: the causeway itself, not a path on the isle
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
  if (!far) T.H0 = H.slice(); // see T.old
  }
  // the roads never leave the first island, so only the middle of their picture is kept
  const mid = new Float32Array(MID * MID); for (let v = 0; v < MID; v++) mid.set(RD.subarray((v + MID0) * GT + MID0, (v + MID0) * GT + MID0 + MID), v * MID);
  return revive({ H, H0: T.H0, RD: mid, PD, roads: T.roads, paths: T.paths });
}
const MID = GT / 2, MID0 = GT / 4;
/** Terrain is plain numbers plus a few questions you can ask it. A worker gets the numbers and puts the questions back, instead of working it all out again. */
export const terrainData = ({ H, H0, RD, PD, roads, paths }) => ({ H, H0, RD, PD, roads, paths });
export function revive(T) {
  const { H, H0, RD, PD } = T;
  T.height = (x, z) => sampleHeight(H, x, z);
  T.old = { height: (x, z) => sampleHeight(H0, x, z) }; T.old.normal = normalOf(T.old); // the land before there were causeways: the trees of the first island were scattered over this
  /** metres to the middle of the nearest road of the first island, 99 when none is near */
  T.roadDist = (x, z) => {
    const u = Math.floor((x + HALF) * GT / SIZE) - MID0, v = Math.floor((z + HALF) * GT / SIZE) - MID0;
    return u < 0 || v < 0 || u >= MID || v >= MID ? 99 : RD[v * MID + u];
  };
  /** the same for the paths to the far isles */
  T.pathDist = (x, z) => {
    const u = Math.floor((x + HALF) * GT / SIZE), v = Math.floor((z + HALF) * GT / SIZE);
    return u < 0 || v < 0 || u >= GT || v >= GT ? 99 : PD[v * GT + u];
  };
  /** metres to the middle of the nearest road or path, smooth between the dots of the picture: what the edge of the paving is drawn from */
  T.paveDist = (x, z) => {
    const a = (x + HALF) * GT / SIZE - 0.5, b = (z + HALF) * GT / SIZE - 0.5, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, r = i - MID0, w = j - MID0; let d = 99, e = 99;
    if (r >= 0 && w >= 0 && r < MID - 1 && w < MID - 1) { const q = w * MID + r; d = (RD[q] * (1 - u) + RD[q + 1] * u) * (1 - v) + (RD[q + MID] * (1 - u) + RD[q + MID + 1] * u) * v; }
    if (i >= 0 && j >= 0 && i < GT - 1 && j < GT - 1) { const q = j * GT + i; e = (PD[q] * (1 - u) + PD[q + 1] * u) * (1 - v) + (PD[q + GT] * (1 - u) + PD[q + GT + 1] * u) * v; }
    return Math.min(d, e);
  };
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
