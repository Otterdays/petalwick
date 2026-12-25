// What the ground is made of, and what it looks like. terrain.js says how high the land is; this file dresses it.
//   survey(T)      answers, for any point: colour, paving, sand, rock, snow, and how lush the meadow is
//   bakeGround()   paints the big ground picture (rgb = colour, a = shadow) and the meadow mask, whole or a strip at a time
// The same answers go into the corners of the land mesh (World.meshTerrain), where the shader picks its close-up pattern from them.
// Pure data, no DOM or WebGL.
import { sat, smooth, noise, fbm } from '../core/math.js';
import { hex } from '../brand.js';
import { MeshBuilder } from '../gfx/meshbuilder.js';
import { N, CELL, HALF, SIZE, GT, SUN, ROAD_HALF, REGIONS, isleAt } from './terrain.js';

const G = {
  grassA: hex('#7DDBAA'), grassB: hex('#B2E894'), grassC: hex('#5CCBB0'), sun: hex('#CDEB8A'), wood: hex('#55BFA6'), gold: hex('#CFEC88'), lawn: hex('#8FE0A6'), lawn2: hex('#A6EAA9'),
  sand: hex('#FCE3BE'), sand2: hex('#F6D2B4'), wet: hex('#DDB095'), foam: hex('#FFF4E6'), bed: hex('#A9E4D6'), bed2: hex('#E9DDB8'),
  snow: hex('#EEF0FF'), snow2: hex('#C9CEFA'), berry: hex('#FFCFE4'),
  road: hex('#FBDDCB'), road2: hex('#F3C4C4'), edge: hex('#FF9FC6'), tileA: hex('#FBE6DC'), tileB: hex('#FFB3CF'), tileC: hex('#C6B0FA'),
};
const STRATA = ['#B79FE0', '#9C86CC', '#D9B9E4', '#A892D8', '#F0D2DC', '#B49CE0', '#8F7CC4', '#C9AEE6'].map(hex); // the layers in a cliff, from the bottom up, again and again
export const KERB = 0.32;            // metres outside the paving where the icing kerb has its middle
const PLAZA = 24.1;                  // radius of the paved circles
export const MATS = { sand: 1, rock: 2, snow: 3, pave: 4, grass: 5 }; // what an isle may answer as `m` in ground(): the close-up pattern of its own paint

const mixIn = (c, b, k) => { if (k <= 0) return; if (k > 1) k = 1; c[0] += (b[0] - c[0]) * k; c[1] += (b[1] - c[1]) * k; c[2] += (b[2] - c[2]) * k; };
const line = (d, w) => 1 - smooth(w * 0.6, w * 1.7, Math.abs(d));

/** at(x, z, height, slope, road distance) fills and returns o: c colour, grow 0..1, pave metres outside the paving (negative on it), sand, rock, snow 0..1, wet 0..1 */
export function survey() {
  const o = { c: [0, 0, 0], grow: 1, pave: 9, sand: 0, rock: 0, snow: 0, wet: 0 }, t = [0, 0, 0], c = o.c;
  return (x, z, h, slope, rd) => {
    const n1 = fbm(x * 0.045, z * 0.045, 3), n2 = noise(x * 0.9, z * 0.9), n3 = noise(x * 0.17 + 40, z * 0.17 + 7);
    const pd = Math.sqrt(x * x + (z - 10) * (z - 10)), cd = Math.sqrt(x * x + (z + 140) * (z + 140)), pave = o.pave = Math.min(rd - ROAD_HALF, pd - PLAZA, cd - PLAZA);
    o.sand = o.rock = o.snow = o.wet = 0; let grow = 0.72;
    // --- meadow: broad drifts of mint, lime and teal, sunny patches a few steps wide
    c[0] = G.grassA[0]; c[1] = G.grassA[1]; c[2] = G.grassA[2]; mixIn(c, G.grassB, smooth(0.32, 0.68, n1)); mixIn(c, G.sun, smooth(0.60, 0.86, n3) * 0.42); mixIn(c, G.grassC, smooth(0.42, 0.12, n3) * 0.34 + n2 * 0.12);
    const isle = isleAt(x, z);
    if (isle) { mixIn(c, isle.lawn ??= hex(isle.grass), 0.72); grow = 0.8; }
    else {
      const wd = Math.sqrt((x + 138) ** 2 + (z - 58) ** 2), md = Math.sqrt((x - 25) ** 2 + (z - 135) ** 2);
      if (wd < 64) { mixIn(c, G.wood, (1 - smooth(30, 64, wd)) * (0.95 - n3 * 0.35)); grow = 0.9; }
      if (md < 62) { const k = 1 - smooth(28, 62, md); t[0] = G.gold[0]; t[1] = G.gold[1]; t[2] = G.gold[2]; mixIn(t, G.grassB, n1 * 0.8 + n3 * 0.2); mixIn(c, t, k); grow += (1 - grow) * k; }
      if (cd < 60 && slope < 0.1) { const k = 1 - smooth(34, 56, cd), s = smooth(-0.35, 0.35, Math.sin(x * 0.9)); mixIn(c, s > 0.5 ? G.lawn2 : G.lawn, k * 0.75 * Math.abs(s * 2 - 1)); grow -= 0.22 * k; } // the palace lawn is mown in stripes
    }
    // --- shore
    const beach = 1 - smooth(1.5, 2.5, h + (n1 - 0.5) * 1.4 + (n3 - 0.5) * 0.3);
    if (beach > 0) {
      const lap = h + (n3 - 0.5) * 0.28; t[0] = G.sand[0]; t[1] = G.sand[1]; t[2] = G.sand[2]; mixIn(t, G.sand2, n3 * 0.55 + n2 * 0.15);
      const damp = 1 - smooth(0.18, 0.52, lap); mixIn(t, G.wet, damp * 0.62); mixIn(t, G.foam, line(lap - 0.60, 0.07) * 0.8 + line(lap - 0.95, 0.05) * 0.3); // the last waves left two pale lines
      if (h < 0.1) { mixIn(t, G.bed2, smooth(0.1, -0.6, h)); mixIn(t, G.bed, smooth(-0.5, -3.4, h)); }
      mixIn(c, t, beach); grow *= 1 - beach; o.sand = beach; o.wet = beach * (1 - smooth(0.1, 0.5, lap));
    }
    // --- cliffs: layers of lilac and rose, bent a little, with a pale seam here and there
    const rocky = smooth(0.15, 0.27, slope + (n2 - 0.5) * 0.05) * (1 - beach * 0.85);
    if (rocky > 0) {
      const s = h * 0.62 + n1 * 3.2 + n3 * 0.8 + 64, i = Math.floor(s), f = s - i, a = STRATA[i % 8], b = STRATA[(i + 1) % 8], k = smooth(0.62, 0.92, f);
      t[0] = a[0] + (b[0] - a[0]) * k; t[1] = a[1] + (b[1] - a[1]) * k; t[2] = a[2] + (b[2] - a[2]) * k; mixIn(t, G.foam, line(f - 0.16, 0.07) * 0.32 * (i % 3 === 0 ? 1 : 0)); mixIn(t, STRATA[1], (n2 - 0.4) * 0.25);
      mixIn(c, t, rocky); grow *= 1 - rocky; o.rock = rocky; o.sand *= 1 - rocky;
    }
    // --- an isle's own paint
    if (isle && isle.ground) {
      const own = isle.ground(x - isle.x, z - isle.z, h, n1, n2);
      if (own) {
        const k = own.k ?? 1; mixIn(c, own.c, k); grow *= own.grow ?? 1 - k; const m = own.m, bare = 1 - (own.grow ?? 1 - k);
        if (m === 'grass') { o.sand *= 1 - k; o.rock *= 1 - k; } else { o.sand *= 1 - k; o.rock *= 1 - k; if (m === 'rock') o.rock += k; else if (m === 'snow') o.snow += k; else if (m === 'pave') o.pave = Math.min(o.pave, (0.5 - k) * 1.5); else o.sand += k * (m === 'sand' ? 1 : 0.45 * bare); }
      }
    }
    // --- snow on the peak, with strawberry-swirl layers
    if (!isle && h > 10) {
      const pk = Math.sqrt((x - 122) ** 2 + (z + 98) ** 2), snow = smooth(17, 23, h + (n1 - 0.5) * 9) * (1 - smooth(56, 70, pk));
      if (snow > 0) {
        const band = 0.5 + 0.5 * Math.sin(h * 0.9 + n1 * 5); t[0] = G.snow2[0]; t[1] = G.snow2[1]; t[2] = G.snow2[2]; mixIn(t, G.snow, 0.35 + n1 * 0.75 + (n3 - 0.5) * 0.5 - slope * 0.8); mixIn(t, G.berry, band * band * 0.75 * (1 - smooth(34, 42, h)));
        mixIn(c, t, snow); grow *= 1 - snow; o.snow = snow; o.rock *= 1 - snow; o.sand *= 1 - snow;
      }
    }
    // --- paving: colour here, stones and the kerb in the shader. The picture is half a metre a dot, so the change hides under the kerb.
    if (pave < 1.6) {
      if (pave < KERB + 0.55) {
        if (pd < PLAZA + 1) {
          const a = Math.atan2(z - 10, x), petal = Math.abs(Math.cos(a * 4)) * 9 + 9;
          t[0] = G.tileC[0]; t[1] = G.tileC[1]; t[2] = G.tileC[2]; mixIn(t, G.tileB, smooth(6.6, 7.4, pd)); mixIn(t, G.tileA, smooth(petal - 0.5, petal + 0.5, pd));
          mixIn(t, G.edge, Math.max(line(pd - petal, 0.5), line(pd - 7, 0.45)) * 0.9); mixIn(t, G.tileB, smooth(21.6, 22.2, pd) * 0.7); mixIn(t, G.tileA, n2 * 0.14);
        } else if (cd < PLAZA + 1) {
          const u = (x + 500) / 3, v = (z + 500) / 3, chk = (Math.floor(u) + Math.floor(v)) & 1, b = chk ? G.tileA : G.tileC; t[0] = b[0]; t[1] = b[1]; t[2] = b[2]; mixIn(t, G.tileA, n2 * 0.2); mixIn(t, G.tileB, smooth(22.4, 23, cd) * 0.7);
        } else { t[0] = G.road[0]; t[1] = G.road[1]; t[2] = G.road[2]; mixIn(t, G.road2, smooth(0.3, 0.8, noise(x * 0.7, z * 0.7)) * 0.65 + n2 * 0.25); mixIn(t, G.tileA, (1 - smooth(0.4, 2.2, rd)) * 0.5); } // lighter where the wheels run
        mixIn(t, G.edge, line(pave - KERB, 0.34)); // from far away this is the kerb
        mixIn(c, t, 1 - smooth(KERB + 0.05, KERB + 0.5, pave));
      }
      grow = Math.min(grow, (pave - 0.62) * 0.8); // below nothing on the paving, so that halfway between two corners the meadow ends where the kerb does
      const off = smooth(-0.1, 0.4, pave); o.sand *= off; o.rock *= off; o.snow *= off; o.wet *= off;
    }
    o.grow = Math.min(grow, 1); return o;
  };
}

// ---------------------------------------------------------------- shadows
const KX = -SUN[0] / SUN[1], KZ = -SUN[2] / SUN[1]; // how far a shadow slides for every metre of height
const LOFTY = 70;                                   // things that float higher than this over the land cast nothing

/** real shadows: the far-away model of everything that stands is laid flat along the light. rows v0..v1 of the picture */
function castShadows(T, props, PROPS, v0, v1) {
  const g = SIZE / GT, R = v1 - v0, near = new Uint8Array(GT * R), high = new Uint8Array(GT * R), z0 = v0 * g - HALF, z1 = v1 * g - HALF;
  const fall = (x, y, z, o) => { let t = Math.max(0, y - T.height(x, z)); for (let k = 0; k < 3; k++) t = Math.max(0, y - Math.max(0, T.height(x + KX * t, z + KZ * t))); o[0] = (x + KX * t + HALF) / g; o[1] = (z + KZ * t + HALF) / g - v0; return t; };
  const a = [0, 0], b = [0, 0], c = [0, 0];
  for (const p of props) {
    const base = T.height(p.x, p.z), lift = p.y - base; if (lift > LOFTY || p.y > 160) continue;
    if (p.z + 75 < z0 || p.z - 75 - lift > z1) continue;
    const m = new MeshBuilder(); m.push(p.x, p.y, p.z, p.ry, p.s); try { PROPS[p.type].build(m, 2, p.v); } catch { continue; }
    const at = new Float32Array(m.count * 2), up = new Float32Array(m.count); for (let k = 0; k < m.count; k++) { up[k] = fall(m.p[k * 3], m.p[k * 3 + 1], m.p[k * 3 + 2], a); at[k * 2] = a[0]; at[k * 2 + 1] = a[1]; }
    for (let q = 0; q < m.i.length; q += 3) {
      const i = m.i[q], j = m.i[q + 1], k = m.i[q + 2], layer = up[i] + up[j] + up[k] > 21 ? high : near; if (up[i] + up[j] + up[k] < 0.05) continue;
      a[0] = at[i * 2]; a[1] = at[i * 2 + 1]; b[0] = at[j * 2]; b[1] = at[j * 2 + 1]; c[0] = at[k * 2]; c[1] = at[k * 2 + 1]; fill(layer, a, b, c, R);
    }
  }
  return { near, high };
}
/** one triangle, every dot whose middle is inside, whichever way it winds */
function fill(px, a, b, c, R) {
  const y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) - 0.5)), y1 = Math.min(R - 1, Math.floor(Math.max(a[1], b[1], c[1]) - 0.5));
  for (let y = y0; y <= y1; y++) {
    const Y = y + 0.5; let l = 1e9, r = -1e9;
    for (let e = 0; e < 3; e++) { const p = e === 0 ? a : e === 1 ? b : c, q = e === 0 ? b : e === 1 ? c : a; if ((p[1] <= Y) === (q[1] <= Y)) continue; const x = p[0] + (q[0] - p[0]) * (Y - p[1]) / (q[1] - p[1]); if (x < l) l = x; if (x > r) r = x; }
    const x0 = Math.max(0, Math.ceil(l - 0.5)), x1 = Math.min(GT - 1, Math.floor(r - 0.5)); for (let x = x0; x <= x1; x++) px[y * GT + x] = 255;
  }
}
/** a soft edge: three dots wide, `times` times. Only squares with something in them are touched */
function soften(px, R, times) {
  const tmp = new Uint8Array(GT);
  for (let n = 0; n < times; n++) {
    for (let y = 0; y < R; y++) { const o = y * GT; let any = 0; for (let x = 0; x < GT; x++) any |= px[o + x]; if (!any) continue; for (let x = 1; x < GT - 1; x++) tmp[x] = (px[o + x - 1] + px[o + x] * 2 + px[o + x + 1] + 2) >> 2; px.set(tmp, o); }
    const up = new Uint8Array(GT), now = new Uint8Array(GT); for (let y = 0; y < R - 1; y++) { const o = y * GT; now.set(px.subarray(o, o + GT)); for (let x = 0; x < GT; x++) { const v = (up[x] + now[x] * 2 + px[o + GT + x] + 2) >> 2; if (v !== now[x]) px[o + x] = v; } up.set(now); }
  }
}

// ---------------------------------------------------------------- the picture
/**
 * Bakes rows v0..v1 of the ground picture and rows j0..j1 of the meadow mask. props, solids = World's, PROPS = how to build them.
 * -> { px: rgba for GT x (v1 - v0), mask: N x (j1 - j0) }
 */
export function bakeGround(T, props, PROPS, solids, v0 = 0, v1 = GT) {
  const px = new Uint8Array(GT * (v1 - v0) * 4), g = SIZE / GT, at = survey(), tmp = [0, 1, 0], slope = (x, z) => 1 - T.normal(x, z, tmp)[1];
  const PAD = 6, s0 = Math.max(0, v0 - PAD), s1 = Math.min(GT, v1 + PAD), { near, high } = castShadows(T, props, PROPS, s0, s1); soften(near, s1 - s0, 1); soften(high, s1 - s0, 4);
  const B = [G.bed[0] * 255, G.bed[1] * 255, G.bed[2] * 255];
  for (let v = v0; v < v1; v++) for (let u = 0; u < GT; u++) {
    const x = (u + 0.5) * g - HALF, z = (v + 0.5) * g - HALF, o = ((v - v0) * GT + u) * 4, h = T.height(x, z);
    if (h < -5) { px[o] = B[0]; px[o + 1] = B[1]; px[o + 2] = B[2]; px[o + 3] = 255; continue; }
    const { c } = at(x, z, h, slope(x, z), Math.min(T.roadDist(x, z), T.pathDist(x, z))), q = (v - s0) * GT + u;
    px[o] = sat(c[0]) * 255; px[o + 1] = sat(c[1]) * 255; px[o + 2] = sat(c[2]) * 255; px[o + 3] = 255 * (1 - 0.66 * near[q] / 255) * (1 - 0.50 * high[q] / 255);
  }
  // a soft touch of dark where something meets the ground
  const spots = []; for (const p of props) if (p.y - T.height(p.x, p.z) < 3) for (const s of p.shadows) spots.push(s);
  for (const s of spots) {
    const r = Math.min(s.r, 14) + 0.9, u0 = Math.max(0, Math.floor((s.x - r + HALF) / g)), u1 = Math.min(GT - 1, Math.ceil((s.x + r + HALF) / g)), a0 = Math.max(v0, Math.floor((s.z - r + HALF) / g)), a1 = Math.min(v1 - 1, Math.ceil((s.z + r + HALF) / g));
    for (let v = a0; v <= a1; v++) for (let u = u0; u <= u1; u++) { const dx = (u + 0.5) * g - HALF - s.x, dz = (v + 0.5) * g - HALF - s.z, d = Math.sqrt(dx * dx + dz * dz) / r; if (d < 1) px[((v - v0) * GT + u) * 4 + 3] *= 1 - 0.26 * (1 - smooth(0.35, 1, d)); }
  }
  // --- where flowers may grow
  const j0 = v0 === 0 ? 0 : Math.ceil(v0 * g / CELL), j1 = v1 === GT ? N : Math.ceil(v1 * g / CELL), mask = new Float32Array(N * (j1 - j0));
  for (let j = j0; j < j1; j++) for (let i = 0; i < N; i++) { const x = i * CELL - HALF, z = j * CELL - HALF, h = T.H[j * N + i]; if (h >= 1) mask[(j - j0) * N + i] = at(x, z, h, slope(x, z), Math.min(T.roadDist(x, z), T.pathDist(x, z))).grow; }
  const bare = (x, z, R, dist) => { // nothing grows within dist(x, z) < 0; just outside, the number rises slowly, see `grow` at the paving
    const i0 = Math.max(0, Math.floor((x - R + HALF) / CELL)), i1 = Math.min(N - 1, Math.ceil((x + R + HALF) / CELL)), a = Math.max(j0, Math.floor((z - R + HALF) / CELL)), b = Math.min(j1 - 1, Math.ceil((z + R + HALF) / CELL));
    for (let j = a; j <= b; j++) for (let i = i0; i <= i1; i++) { const q = (j - j0) * N + i, d = (dist(i * CELL - HALF, j * CELL - HALF) - 0.15) * 0.8; if (d < mask[q]) mask[q] = Math.max(d, -4); }
  };
  for (const s of spots) if (s.solid) bare(s.x, s.z, s.r + 3, (x, z) => Math.hypot(x - s.x, z - s.z) - s.r);
  for (const s of solids) { // floors, walls and steps that stand on the land
    const g0 = T.height(s.x, s.z); if (s.y0 > g0 + 0.8 || s.y1 < g0 + 0.05 || s.R < 0.6) continue;
    bare(s.x, s.z, s.R + 3, (x, z) => { const dx = x - s.x, dz = z - s.z; return s.r ? Math.hypot(dx, dz) - s.r : Math.max(Math.abs(dx * s.c - dz * s.sn) - s.hx, Math.abs(dx * s.sn + dz * s.c) - s.hz); });
  }
  for (const r of REGIONS) bare(...r.lantern, 4.6, (x, z) => Math.hypot(x - r.lantern[0], z - r.lantern[1]) - 1.6);
  return { px, mask };
}
