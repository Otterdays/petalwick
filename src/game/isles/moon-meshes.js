// Moonpetal Isle's moving things, modelled in code: the dome with its telescope and the orrery, the
// moonflowers' petals, the singing crystals, the star lanterns and the moon boat. Skeletons first, then meshes.
import { MeshBuilder } from '../../gfx/meshbuilder.js';
import { Skeleton } from '../../actors/rig.js';
import { OBS, FLOWERS, LEAF, arrival } from '../../world/isles/moon-sites.js';
import { TAU, S, mix, light, deep, rev, sheet, shard, starGem, crescent, PEARL, SILVER, LILAC, VIOLET, INDIGO, NIGHT, MINT,
  GOLD, BUTTER, ROSE, BLUSH, SKY, PEACH, AQUA, ORCHID, MOONGLOW, WHITE, CHOIR_COL, PETALS } from '../../world/isles/moon-kit.js';

// material numbers the actor shader knows: 1 soft gloss, 5 polished, 6 glows with the row, 7 sparkling glass
const MAT = { soft: 0, gloss: 1, metal: 5, glow: 6, gem: 7 };
/** a builder that writes rigged vertices: use(material, bone, colour) */
const maker = (d) => {
  const m = new MeshBuilder(1);
  const use = (mat, bone, col) => { m.set({ mat: MAT[mat], bone, bone2: bone, weight: 0, tint: 0 }); if (col) m.color(col); return m; };
  return { m, use, d };
};
const at = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];

// ---------------------------------------------------------------- the sky machine: dome, telescope, orrery
export const PLANETS = [ // orbit radius, height over the floor, size, colour, turns of orbit per second
  { R: 1.9, h: 5.0, r: 0.34, col: ROSE, w: 0.34 }, { R: 2.8, h: 4.55, r: 0.44, col: MINT, w: 0.27 }, { R: 3.75, h: 4.1, r: 0.52, col: SKY, w: 0.21 },
  { R: 4.75, h: 3.65, r: 0.46, col: PEACH, w: 0.165 }, { R: 5.8, h: 3.25, r: 0.6, col: BUTTER, w: 0.125 }];
export const DROP = 0.55, DOME = 11.65, SCOPE = [0, 14.3, 2.4];
export const skySkeleton = () => new Skeleton([
  ['root', -1, 0, 0, 0], ['dome', 0, 0, DOME, 0], ['scope', 1, ...SCOPE], ['sun', 0, 0, OBS.floor + 6.1, 0],
  ...PLANETS.map((p, k) => ['arm' + k, 0, 0, OBS.floor + p.h, 0]),
  ...PLANETS.map((p, k) => ['planet' + k, 4 + k, 0, OBS.floor + p.h - DROP, p.R]),
  ['moonlet', 11, 0, OBS.floor + PLANETS[2].h - DROP, PLANETS[2].R],
]);
export function buildSky(d = 0) {
  const { m, use } = maker(d), R = 6.45, H = 6.2, SLIT = 0.3, seg = S(d, 32, 20), rows = S(d, 9, 6);
  // --- the dome, open in a slit at the front (+z) so the telescope can look out
  const shell = (k, a, v) => { const p = v * Math.PI / 2, r = Math.cos(p) * R * k; return [Math.sin(a) * r, DOME + Math.sin(p) * H * k, Math.cos(a) * r]; };
  const span = (u) => SLIT + u * (TAU - 2 * SLIT);
  use('soft', 1); sheet(m, (u, v) => shell(1, span(u), v * 0.97), seg, rows, { tone: (u, v) => mix(mix(VIOLET, LILAC, Math.min(1, v * 1.8)), PEARL, Math.max(0, v - 0.45) * 1.7) });
  use('soft', 1); sheet(m, (u, v) => shell(0.93, span(u), v * 0.97), S(d, 24, 14), S(d, 6, 4), { flip: true, tone: (u, v) => mix(INDIGO, NIGHT, v) });
  use('metal', 1, GOLD);
  for (const a of [SLIT, TAU - SLIT]) m.tube(Array.from({ length: S(d, 11, 6) }, (_, k, n = S(d, 11, 6)) => shell(0.985, a, (k / (n - 1)) * 0.96)), 0.24, S(d, 7, 4));
  for (let k = 1; k < 8; k++) use('metal', 1, GOLD).tube(Array.from({ length: S(d, 8, 5) }, (_, q, n = S(d, 8, 5)) => shell(1.012, SLIT + (k / 8) * (TAU - 2 * SLIT), (q / (n - 1)) * 0.95)), 0.11, S(d, 4, 3));
  for (let k = 0; k < 8; k++) { const a = span((k + 0.5) / 8), p = shell(1.035, a, 0.34 + (k & 1) * 0.2); m.push(p[0], p[1], p[2], a); use('glow', 1, k & 1 ? BUTTER : PEARL); starGem(m, 0, 0, 0, 0.42 - (k & 1) * 0.1, k & 1 ? BUTTER : PEARL, 0.12, 0); m.pop(); }
  use('metal', 1, GOLD).torus(0, DOME + 0.12, 0, R + 0.02, 0.18, seg, S(d, 6, 4), 0, TAU, 'y');
  use('soft', 1, VIOLET); rev(m, 0, 0, [[DOME + H * 0.985, 1.05], [DOME + H * 1.05, 0.85, LILAC], [DOME + H * 1.14, 0.45, PEARL], [DOME + H * 1.2, 0.02, PEARL]], S(d, 18, 10));
  use('glow', 1, BUTTER); crescent(m, -0.05, DOME + H * 1.2 + 1.0, 0, 0.95, 0.34, BUTTER, 0, S(d, 14, 8));
  use('glow', 1, PEARL); starGem(m, 0.55, DOME + H * 1.2 + 1.1, 0, 0.28, PEARL, 0.16, 0);
  if (d === 0) for (let k = 0; k < 10; k++) { const a = span((k * 0.137 + 0.04) % 1), v = 0.2 + ((k * 5) % 9) * 0.07, p = shell(1.012, a, v); use('glow', 1, k % 3 ? MOONGLOW : AQUA).ball(p[0], p[1], p[2], 0.13, 0.13, 0.13, 6, 4); }
  // --- the telescope: a brass-banded tube on two cheeks, tilted up by the game
  const [sx, sy, sz] = SCOPE, g = S(d, 20, 11);
  for (const s of [-1, 1]) { use('soft', 1, VIOLET).loft([{ p: [s * 1.45, DOME + 0.2, sz], rx: 0.45, rz: 0.75 }, { p: [s * 1.45, sy - 0.2, sz], rx: 0.3, rz: 0.5 }, { p: [s * 1.45, sy + 0.35, sz], rx: 0.18, rz: 0.3 }], S(d, 10, 6)); use('metal', 1, GOLD).ball(s * 1.45, sy, sz, 0.5, 0.42, 0.42, S(d, 10, 6), S(d, 7, 5)); }
  const barrel = (z0, z1, r0, r1, col, mat = 'soft') => use(mat, 2, col).loft([{ p: [sx, sy, sz + z0], rx: r0 }, { p: [sx, sy, sz + z1], rx: r1 }], g);
  barrel(-2.6, 0.4, 0.85, 1.0, PEARL); barrel(0.4, 3.6, 1.0, 1.16, INDIGO); barrel(3.6, 5.6, 1.16, 1.28, PEARL); barrel(-3.3, -2.6, 0.4, 0.75, GOLD);
  for (const [z, r] of [[-2.6, 0.86], [0.4, 1.03], [3.6, 1.2], [5.6, 1.31]]) use('metal', 2, GOLD).torus(sx, sy, sz + z, r, 0.14, g, S(d, 7, 4), 0, TAU, 'z');
  use('glow', 2, AQUA).ball(sx, sy, sz + 5.55, 1.18, 1.18, 0.3, g, S(d, 9, 6), (cp, nx, nz) => mix(AQUA, ORCHID, Math.max(0, nx)));
  use('metal', 2, GOLD).tube([[sx, sy, sz - 3.3], [sx, sy - 0.1, sz - 3.8], [sx, sy + 0.35, sz - 4.2]], 0.18, S(d, 8, 5));
  use('metal', 2, VIOLET).tube([[sx + 0.95, sy + 0.55, sz - 1.6], [sx + 0.95, sy + 0.55, sz + 1.4]], 0.24, S(d, 9, 5));
  if (d === 0) for (let k = 0; k < 4; k++) { use('glow', 2, k & 1 ? BUTTER : PEARL); starGem(m, sx, sy + 1.22, sz + 0.7 + k * 0.8, 0.2, k & 1 ? BUTTER : PEARL, 0.08, 0); }
  // --- the orrery: a sun, five worlds on golden arms, and one little moon
  const sunY = OBS.floor + 6.1;
  use('glow', 3, BUTTER).ball(0, sunY, 0, 0.72, 0.72, 0.72, S(d, 18, 10), S(d, 12, 7), (cp) => mix(PEACH, MOONGLOW, cp * 0.5 + 0.5));
  for (let k = 0; k < 10; k++) { const [x, z] = at((k / 10) * TAU, 0.95); use('glow', 3, GOLD).loft([{ p: [x * 0.8, sunY, z * 0.8], rx: 0.14 }, { p: [x * (k & 1 ? 1.3 : 1.6), sunY, z * (k & 1 ? 1.3 : 1.6)], rx: 0.02 }], 4); }
  for (const [k, p] of PLANETS.entries()) {
    const y = OBS.floor + p.h, py = y - DROP, arm = 4 + k, ball = 9 + k;
    use('metal', arm, GOLD).tube([[0, y, 0.2], [0, y, p.R], [0, y - 0.12, p.R]], 0.055, S(d, 7, 4));
    use('metal', arm, GOLD).ball(0, y, p.R, 0.12, 0.12, 0.12, S(d, 7, 5), S(d, 5, 4));
    use('metal', arm, GOLD).tube([[0, y - 0.1, p.R], [0, py + p.r - 0.05, p.R]], 0.035, 4);
    use('gem', ball, p.col).ball(0, py, p.R, p.r, p.r, p.r, S(d, 14, 9), S(d, 10, 6), (cp, nx, nz) => mix(mix(p.col, WHITE, Math.max(0, cp) * 0.45), deep(p.col, 0.12), k === 3 ? Math.max(0, Math.sin(cp * 11)) : k === 0 ? 0 : Math.max(0, Math.sin(nx * 5) * Math.sin(nz * 4 + cp * 3))));
    if (k === 1 || k === 4) { use('glow', ball, light(p.col, 0.4)); m.torus(0, py, p.R, p.r * 1.55, 0.05, S(d, 24, 14), 4, 0, TAU, 'y'); if (k === 4) m.torus(0, py, p.R, p.r * 1.85, 0.035, S(d, 24, 14), 4, 0, TAU, 'y'); }
    if (k === 0) { use('glow', ball, WHITE); starGem(m, 0, py + p.r + 0.16, p.R, 0.14, PEARL, 0.08, 0); }
  }
  use('glow', 14, SILVER).ball(0, OBS.floor + PLANETS[2].h - DROP + 0.1, PLANETS[2].R + 0.88, 0.17, 0.17, 0.17, S(d, 9, 6), S(d, 6, 4));
  return m.packRigged();
}

// ---------------------------------------------------------------- moonflower petals: 6 to a flower, one bone each
export const PETAL_N = 6, PETAL_AT = LEAF.head - 0.12;
/** where each petal hinges, given each flower's ground height; petal 0 of a flower lies where the stair arrives */
export const petalSites = (ground) => FLOWERS.flatMap((f, n) => Array.from({ length: PETAL_N }, (_, k) => {
  const a = arrival(f) + (k / PETAL_N) * TAU, [x, z] = at(a, PETAL_AT);
  return { flower: n, k, a, x: f[0] + x, y: ground[n] + f[2] - 0.08, z: f[1] + z };
}));
export const petalSkeleton = (sites) => new Skeleton(sites.map((s, k) => ['p' + k, -1, s.x, s.y, s.z]));
export function buildPetals(sites, d = 0) {
  const { m, use } = maker(d), len = 2.5;
  for (const [bone, s] of sites.entries()) {
    const col = PETALS[s.flower], heart = mix(BUTTER, col, 0.4), edge = mix(col, s.flower & 1 ? ORCHID : LILAC, 0.55);
    const shape = (u, v) => {
      const side = (u - 0.5) * 2, w = 1.3 * Math.pow(Math.max(0, Math.sin(Math.PI * (0.16 + v * 0.83))), 0.7);
      return [s.x + side * w, s.y + 0.62 * v * v + 0.34 * side * side * Math.sin(Math.PI * Math.min(1, v + 0.1)), s.z + len * v * (1 - 0.1 * side * side)];
    };
    use('glow', bone, WHITE); sheet(m, shape, S(d, 6, 4), S(d, 7, 4), { two: true, tone: (u, v) => mix(v < 0.45 ? mix(heart, col, v / 0.45) : mix(col, edge, (v - 0.45) / 0.55), WHITE, Math.abs(u - 0.5) * 0.35) });
    use('glow', bone, mix(col, BUTTER, 0.45)).tube([[s.x, s.y + 0.04, s.z + 0.1], [s.x, s.y + 0.22, s.z + len * 0.55], [s.x, s.y + 0.55, s.z + len * 0.9]], 0.06, S(d, 4, 3), 0.015);
    if (d === 0) use('glow', bone, MOONGLOW).ball(s.x, s.y + 0.66, s.z + len * 0.98, 0.09, 0.09, 0.09, 6, 4);
  }
  return m.packRigged();
}

// ---------------------------------------------------------------- singing crystals: a body and a ring of light each
export const crystalHeight = (k) => 3.05 - k * 0.17;
/** one row for the crystals (bodies, then rings of light) and, after them, the lanterns' hooks */
export const singerSkeleton = (sites, hooks = []) => new Skeleton([
  ...sites.map((s, k) => ['c' + k, -1, s[0], s[1], s[2]]),
  ...sites.map((s, k) => ['h' + k, -1, s[0], s[1] + crystalHeight(k) * 0.5, s[2]]),
  ...hooks.map((h, k) => ['l' + k, -1, h[0], h[1], h[2]]),
]);
export function buildSingers(sites, d = 0) {
  const { m, use } = maker(d);
  for (const [k, [x, y, z]] of sites.entries()) {
    const col = CHOIR_COL[k], h = crystalHeight(k), a0 = k * 1.7;
    use('gem', k); shard(m, [x, y, z], [0, 1, 0], h, 0.46, S(d, 6, 5), col);
    for (let q = 0; q < S(d, 4, 0); q++) { const [ax, az] = at(a0 + q * 1.62, 0.36); use('gem', k); shard(m, [x + ax, y - 0.05, z + az], [ax * 0.9, 1, az * 0.9], h * (0.28 + (q % 3) * 0.08), 0.18, 5, mix(col, q & 1 ? WHITE : LILAC, 0.3)); }
    use('glow', k, light(col, 0.55)).ball(x, y + h + 0.2, z, 0.14, 0.17, 0.14, S(d, 9, 6), S(d, 6, 4));
    const bone = sites.length + k, my = y + h * 0.5;
    use('glow', bone, light(col, 0.25)).torus(x, my, z, 0.92, 0.055, S(d, 24, 14), 4, 0, TAU, 'y');
    for (let q = 0; q < S(d, 6, 0); q++) { const [ax, az] = at((q / 6) * TAU, 0.92); use('glow', bone, light(col, 0.6)).ball(x + ax, my, z + az, 0.09, 0.19, 0.09, 5, 4); }
  }
  return m.packRigged();
}

// ---------------------------------------------------------------- star lanterns: one bone per hook
/** colors[k] = the colour of whoever hung the lantern on hook k, or null */
export function buildLanterns(hooks, colors, first, d = 0) {
  const { m, use } = maker(d);
  for (const [k, [x, y, z]] of hooks.entries()) {
    const col = colors[k]; if (!col) continue;
    const bone = first + k, cy = y - 0.72;
    use('metal', bone, GOLD).tube([[x, y, z], [x, cy + 0.38, z]], 0.018, 3);
    use('metal', bone, GOLD).ball(x, cy + 0.38, z, 0.13, 0.07, 0.13, S(d, 8, 5), 4);
    use('glow', bone, mix(col, WHITE, 0.18)); starGem(m, x, cy, z, 0.44, mix(col, WHITE, 0.18), 0.24, 0);
    if (d > 0) continue;
    use('glow', bone, mix(col, WHITE, 0.75)); starGem(m, x, cy, z, 0.2, mix(col, WHITE, 0.75), 0.3, 0);
    use('soft', bone, col).loft([{ p: [x, cy - 0.34, z], rx: 0.05 }, { p: [x, cy - 0.64, z], rx: 0.11 }], S(d, 7, 5));
  }
  return m.packRigged();
}

// ---------------------------------------------------------------- the moon boat: a crescent with five seats
export const SEATS = [[0, 0.62, 2.75], [0, 0.62, 1.35], [0, 0.62, -0.05], [0, 0.62, -1.45], [0, 0.62, -2.85]];
const SEAT_COL = [ROSE, SKY, MINT, LILAC, PEACH];
const HALF = 5.9, CREAMY = mix(MOONGLOW, WHITE, 0.15), CRATER = mix(BUTTER, PEACH, 0.22);
/** the crescent along t = -1..1: where along, how high, how wide. The horns curl up and back in */
const spine = (t) => { const u = Math.abs(t), s = Math.sign(t); return { z: s * HALF * (Math.sin(u * Math.PI / 2) - 0.17 * Math.max(0, u - 0.7) / 0.3), y: 3.4 * Math.pow(u, 3.3), w: 1.4 * Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.3))) + 0.06 }; };
const spineAt = (z) => { let lo = 0, hi = 0.93; for (let k = 0; k < 18; k++) { const mid = (lo + hi) / 2; if (spine(mid).z < Math.abs(z)) lo = mid; else hi = mid; } return spine(lo * Math.sign(z || 1)); };
const hullY = (z) => spineAt(z).y, hullW = (z) => spineAt(z).w;
const TIPS = [1, -1].map((t) => [0, spine(t).y - 0.2, spine(t).z]);
const HANG = [...TIPS, [1.3, -0.35, 0], [-1.3, -0.35, 0]];
export const boatSkeleton = () => new Skeleton([['hull', -1, 0, 0, 0], ['cloud', 0, 0, -1, 0], ...HANG.map((p, k) => ['lamp' + k, 0, ...p]), ['star', 0, 0, spine(1).y + 0.75, spine(1).z]]);
export function buildBoat(d = 0) {
  const { m, use } = maker(d), n = S(d, 28, 14);
  // the moon itself: fat and flat-topped in the middle, both horns curling up to a point
  const rings = Array.from({ length: n + 1 }, (_, k) => { const t = (k / n) * 2 - 1, q = spine(t); return { p: [0, q.y - 0.12, q.z], rx: q.w, rz: q.w * 0.78, col: mix(CREAMY, BUTTER, Math.pow(Math.abs(t), 2)) }; });
  use('soft', 0); m.loft(rings, S(d, 18, 10), { wave: (_, th) => [1, Math.cos(th) > 0.55 ? -(Math.cos(th) - 0.55) * 0.68 : 0] });
  // round craters down both sides, and a sleepy face on the front horn
  for (const s of [-1, 1]) {
    for (const [z, y, r] of [[-3.3, 0.02, 0.36], [-1.9, -0.55, 0.3], [-0.5, -0.22, 0.46], [1.1, -0.62, 0.27], [2.0, -0.12, 0.34], [-0.9, -0.8, 0.18]]) {
      const x = s * hullW(z) * Math.sqrt(Math.max(0.1, 1 - (y / (hullW(z) * 0.78)) ** 2));
      use('soft', 0, CRATER).ball(x * 0.96, y + hullY(z) - 0.12, z, 0.1, r, r, S(d, 10, 7), S(d, 7, 5));
      if (d === 0) use('soft', 0, mix(CRATER, CREAMY, 0.6)).torus(x * 0.98 + s * 0.04, y + hullY(z) - 0.12, z, r, 0.05, 14, 4, 0, TAU, 'x');
    }
    const face = (z, y) => [s * (hullW(z) * Math.sqrt(Math.max(0.1, 1 - ((y - hullY(z) + 0.12) / (hullW(z) * 0.78)) ** 2)) + 0.03), y, z];
    const fy = hullY(3.9) + 0.05;
    use('gloss', 0, deep(VIOLET, 0.55)).tube([face(3.45, fy + 0.12), face(3.68, fy - 0.04), face(3.91, fy + 0.12)], 0.05, S(d, 5, 3));
    use('gloss', 0, deep(VIOLET, 0.55)).tube([face(4.2, fy - 0.3), face(4.38, fy - 0.36), face(4.56, fy - 0.2)], 0.045, S(d, 5, 3));
    const c = face(3.75, fy - 0.36); use('soft', 0, BLUSH).ball(c[0] - s * 0.04, c[1], c[2], 0.07, 0.17, 0.24, S(d, 10, 6), S(d, 6, 4));
  }
  // a golden keel line
  for (const s of [-1, 1]) use('metal', 0, GOLD).tube(Array.from({ length: S(d, 17, 9) }, (_, k, q = S(d, 17, 9)) => { const z = -4.4 + (k / (q - 1)) * 7.4; return [s * hullW(z) * 0.95, hullY(z) + 0.2, z]; }), 0.085, S(d, 6, 4));
  // five cushions with little backs, and a golden rail either side
  for (const [k, [, sy, z]] of SEATS.entries()) {
    use('soft', 0, SEAT_COL[k]).ball(0, sy - 0.17, z, 0.62, 0.2, 0.5, S(d, 12, 8), S(d, 7, 5));
    use('soft', 0, light(SEAT_COL[k], 0.3)).ball(0, sy + 0.18, z - 0.56, 0.5, 0.36, 0.13, S(d, 10, 7), S(d, 7, 5));
    use('glow', 0, BUTTER); starGem(m, 0, sy + 0.58, z - 0.56, 0.16, BUTTER, 0.08, 0);
  }
  for (const s of [-1, 1]) {
    const line = Array.from({ length: S(d, 9, 5) }, (_, k, q = S(d, 9, 5)) => { const z = -3.6 + (k / (q - 1)) * 7.2; return [s * (hullW(z) - 0.12), hullY(z) + 0.95, z]; });
    use('metal', 0, GOLD).tube(line, 0.06, S(d, 6, 4));
    if (d === 0) for (const [x, y, z] of line) { use('metal', 0, PEARL).tube([[x, y - 0.55, z], [x, y, z]], 0.04, 5); use('glow', 0, AQUA).ball(x, y + 0.09, z, 0.09, 0.09, 0.09, 7, 5); }
  }
  // the cloud it rides on
  for (const [k, [x, y, z, r]] of [[0, -1.02, 0, 1.15], [0.55, -0.92, 1.7, 0.85], [-0.55, -0.9, -1.6, 0.9], [0.2, -0.72, 3.1, 0.62], [-0.2, -0.7, -3.0, 0.62], [-0.9, -1.05, 0.7, 0.7], [0.9, -1.08, -0.5, 0.72]].entries()) {
    use('soft', 1).ball(x, y, z, r, r * 0.56, r, S(d, 10, 7), S(d, 7, 4), (cp) => mix(mix(LILAC, PEARL, 0.45), WHITE, Math.max(0, cp) * 0.8));
  }
  // lanterns swinging from the horns and the sides
  for (const [k, [x, y, z]] of HANG.entries()) {
    const col = [AQUA, BLUSH, ORCHID, MINT][k], drop = k < 2 ? 0.85 : 0.6;
    use('metal', 2 + k, GOLD).tube([[x, y, z], [x, y - drop, z]], 0.025, 3);
    use('metal', 2 + k, GOLD).ball(x, y - drop, z, 0.15, 0.08, 0.15, S(d, 8, 5), 4);
    use('glow', 2 + k, col).ball(x, y - drop - 0.28, z, 0.25, 0.3, 0.25, S(d, 12, 7), S(d, 9, 5));
    use('metal', 2 + k, GOLD).ball(x, y - drop - 0.6, z, 0.07, 0.1, 0.07, 5, 4);
  }
  use('glow', 6, PEARL); starGem(m, 0, spine(1).y + 0.75, spine(1).z, 0.55, PEARL, 0.22, 0);
  use('glow', 6, BUTTER); starGem(m, 0, spine(1).y + 0.75, spine(1).z, 0.28, BUTTER, 0.28, 0);
  return m.packRigged();
}
