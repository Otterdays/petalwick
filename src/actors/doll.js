// The Petalwick doll: one skeleton, mix-and-match hair / outfit / extras, merged into a single draw call per doll.
import { TAU, clamp } from '../core/math.js';
import { MeshBuilder, starOutline } from '../gfx/meshbuilder.js';
import { Skeleton } from './rig.js';
import { C, FABRIC, HAIR, SKIN, EYES, OUTFITS, HAIRSTYLES, EXTRAS, WINGS, hex, mix } from '../brand.js';

export const B = { hips: 0, spine: 1, chest: 2, head: 3, hairA: 4, hairB: 5, armL: 6, foreL: 7, armR: 8, foreR: 9, legL: 10, shinL: 11, legR: 12, shinR: 13, skirt: 14, wingL: 15, wingR: 16 };
export const DOLL = new Skeleton([
  ['hips', -1, 0, 0.78, 0], ['spine', 0, 0, 0.86, 0], ['chest', 1, 0, 0.98, 0], ['head', 2, 0, 1.18, 0], ['hairA', 3, 0, 1.44, -0.14], ['hairB', 4, 0, 1.12, -0.24],
  ['armL', 2, 0.115, 1.105, 0], ['foreL', 6, 0.158, 0.92, 0], ['armR', 2, -0.115, 1.105, 0], ['foreR', 8, -0.158, 0.92, 0],
  ['legL', 0, 0.062, 0.76, 0], ['shinL', 10, 0.066, 0.42, 0], ['legR', 0, -0.062, 0.76, 0], ['shinR', 12, -0.066, 0.42, 0],
  ['skirt', 0, 0, 0.86, 0], ['wingL', 2, 0.03, 1.06, -0.08], ['wingR', 2, -0.03, 1.06, -0.08],
]);
const M = { cloth: 0, skin: 1, hair: 2, glitter: 3, face: 4, gloss: 5, glow: 6, wing: 7 };
const W = C.white;

export const defaultLook = (k = 0) => ([
  { skin: 1, hair: 'waves', hairCol: 4, eye: 2, outfit: 'twirl', fabric: 0, extra: 'bow', wings: 'fairy' },
  { skin: 6, hair: 'puffs', hairCol: 0, eye: 0, outfit: 'tutu', fabric: 4, extra: 'flower', wings: 'fairy' },
  { skin: 3, hair: 'pony', hairCol: 1, eye: 3, outfit: 'skater', fabric: 1, extra: 'ears', wings: 'fairy' },
  { skin: 4, hair: 'curls', hairCol: 2, eye: 1, outfit: 'explore', fabric: 3, extra: 'flower', wings: 'fairy' },
][k % 4]);
export const randomLook = (r) => { const p = (a) => a[Math.floor(r() * a.length)]; return { skin: Math.floor(r() * SKIN.length), hair: p(HAIRSTYLES).id, hairCol: Math.floor(r() * HAIR.length), eye: Math.floor(r() * EYES.length), outfit: p(OUTFITS).id, fabric: Math.floor(r() * FABRIC.length), extra: p(EXTRAS).id, wings: p(WINGS).id }; };
/** long gowns take daintier steps */
export const stride = (look) => ({ gown: 0.5, tide: 0.32 }[look.outfit] ?? 1);

export function buildDoll(look, q = 1) {
  const m = new MeshBuilder(q), skin = SKIN[look.skin], [main, trim, accent] = FABRIC[look.fabric], hair = HAIR[look.hairCol];
  const O = look.outfit, blushSkin = mix(skin, hex('#FF7F9F'), 0.22);
  const use = (mat, bone, col) => { m.set({ mat, bone, bone2: bone, weight: 0, tint: 0 }); m.color(col); };
  const tube = (mat, rings, seg = 8, opt) => { m.set({ mat, tint: 0, weight: 0 }); m.loft(rings.map(([p, rx, col, bone, bone2 = bone, weight = 0, rz]) => ({ p, rx, rz: rz ?? rx, col, bone, bone2, weight })), seg, opt); };

  // ------------------------------------------------------------ body
  const wear = { // [torso, sleeve upper, sleeve lower, thigh, shin, shoe]
    twirl: [main, main, skin, trim, trim, accent], skater: [trim, trim, trim, mix(C.plum, main, 0.35), mix(C.plum, main, 0.35), W],
    tutu: [main, skin, skin, W, W, main], explore: [trim, trim, skin, main, mix(main, C.plum, 0.12), hex('#8A5A44')],
    gown: [main, main, trim, trim, trim, accent], tide: [main, skin, skin, trim, trim, accent],
  }[O];
  const [top, slvU, slvL, thigh, shin, shoe] = wear, bodyMat = O === 'gown' || O === 'tide' || O === 'tutu' ? M.glitter : M.cloth;
  const seat = O === 'explore' ? main : top;
  tube(bodyMat, [ // torso
    [[0, 0.70, 0], 0.085, seat, B.hips, B.hips, 0, 0.07], [[0, 0.77, 0], 0.108, seat, B.hips, B.hips, 0, 0.082], [[0, 0.86, 0], 0.082, seat, B.hips, B.spine, 0.6, 0.066],
    [[0, 0.93, 0], 0.078, top, B.spine, B.chest, 0.5, 0.062], [[0, 1.02, 0], 0.092, top, B.chest, B.chest, 0, 0.07], [[0, 1.09, 0], 0.098, top, B.chest, B.chest, 0, 0.064], [[0, 1.135, 0], 0.07, top, B.chest, B.chest, 0, 0.052], [[0, 1.15, 0], 0.045, top, B.chest, B.chest, 0, 0.042],
  ], 14);
  tube(M.skin, [[[0, 1.12, 0], 0.041, skin, B.chest, B.head, 0.2], [[0, 1.18, 0.004], 0.036, skin, B.chest, B.head, 0.6], [[0, 1.25, 0.01], 0.04, skin, B.head]], 9);
  for (const s of [1, -1]) {
    const U = s > 0 ? B.armL : B.armR, F = s > 0 ? B.foreL : B.foreR, T = s > 0 ? B.legL : B.legR, K = s > 0 ? B.shinL : B.shinR;
    const mu = slvU === skin ? M.skin : bodyMat, ml = slvL === skin ? M.skin : bodyMat;
    use(mu, U, slvU); m.ball(s * 0.112, 1.098, 0, 0.042, 0.044, 0.042, 9, 6);
    tube(mu, [[[s * 0.112, 1.105, 0], 0.036, slvU, U], [[s * 0.134, 1.02, 0], 0.034, slvU, U], [[s * 0.154, 0.945, 0], 0.030, slvU, U, F, 0.35]], 9);
    tube(ml, [[[s * 0.152, 0.95, 0], 0.029, slvL, U, F, 0.35], [[s * 0.160, 0.90, 0], 0.029, slvL, U, F, 0.8], [[s * 0.172, 0.80, 0.008], 0.024, slvL, F], [[s * 0.176, 0.765, 0.01], 0.022, slvL, F]], 9);
    use(M.skin, F, skin); m.ball(s * 0.180, 0.728, 0.014, 0.026, 0.042, 0.030, 9, 6); m.ball(s * 0.168, 0.742, 0.036, 0.010, 0.022, 0.011, 6, 4);
    const lm = M.cloth, wide = O === 'explore' ? 1.28 : 1;
    tube(lm, [[[s * 0.052, 0.79, 0], 0.062 * wide, thigh, T, B.hips, 0.4], [[s * 0.060, 0.70, 0], 0.061 * wide, thigh, T], [[s * 0.064, 0.55, 0.004], 0.050 * wide, thigh, T], [[s * 0.066, 0.44, 0.006], 0.042 * wide, thigh, T, K, 0.45], [[s * 0.067, 0.39, 0.004], 0.041 * wide, shin, T, K, 0.85], [[s * 0.068, 0.28, -0.008], 0.043 * wide, shin, K], [[s * 0.069, 0.12, 0], 0.029 * wide, shin, K], [[s * 0.069, 0.075, 0], 0.027, shin, K]], 10);
    use(O === 'gown' || O === 'tide' || O === 'twirl' ? M.gloss : M.cloth, K, shoe); m.ball(s * 0.071, 0.045, 0.036, 0.043, 0.042, 0.088, 11, 7);
    use(M.cloth, K, W); m.ball(s * 0.071, 0.018, 0.034, 0.046, 0.020, 0.092, 10, 4);
    if (O === 'explore' || O === 'skater') { tube(M.cloth, [[[s * 0.069, 0.04, 0], 0.047, shoe, K], [[s * 0.069, 0.15, 0], 0.045, shoe, K], [[s * 0.069, 0.165, 0], 0.050, accent, K], [[s * 0.069, 0.185, 0], 0.044, accent, K]], 10); }
    if (O === 'twirl' || O === 'gown') { use(bodyMat, U, main); m.ball(s * 0.118, 1.088, 0, 0.066, 0.056, 0.062, 11, 7); }
    if (O === 'tutu' || O === 'tide') { use(M.gloss, F, accent); m.torus(s * 0.173, 0.785, 0.008, 0.027, 0.009, 12, 5, 0, TAU, 'y'); }
  }

  // ------------------------------------------------------------ clothes
  const skirt = (rows, seg, mat, ruffle = 0, folds = 8) => { // rows: [y, r, col, swing 0..1]
    m.set({ mat, tint: 0 }); m.loft(rows.map(([y, r, col, w]) => ({ p: [0, y, 0], rx: r, rz: r * 0.94, col, bone: B.hips, bone2: B.skirt, weight: w })), seg,
      { flat: true, capA: false, capB: false, open: true, wave: ruffle ? (k, th) => { const t = k / (rows.length - 1); return [1 + Math.cos(th * folds) * ruffle * t, Math.cos(th * folds) * ruffle * 0.10 * t]; } : null });
  };
  const sash = (y, r, col) => { use(M.gloss, B.spine, col); m.torus(0, y, 0, r, 0.014, 18, 6, 0, TAU, 'y'); };
  const collar = (col) => { for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; use(M.cloth, B.chest, col); m.ball(Math.sin(a) * 0.056, 1.142, Math.cos(a) * 0.048, 0.021, 0.014, 0.021, 7, 5); } };
  const bow = (x, y, z, s, col, bone, mat = M.cloth) => { const dk = mix(col, C.plum, 0.16); use(mat, bone, col); for (const q of [-1, 1]) { m.ball(x + q * s * 0.58, y + s * 0.1, z, s * 0.52, s * 0.38, s * 0.24, 10, 7, (cp, nx) => mix(dk, col, 0.35 + 0.65 * Math.abs(nx))); m.color(dk); m.tube([[x + q * s * 0.1, y, z], [x + q * s * 0.3, y - s * 0.5, z + s * 0.05], [x + q * s * 0.42, y - s * 0.95, z]], s * 0.11, 6, s * 0.18); } m.color(mix(col, W, 0.4)); m.ball(x, y + s * 0.05, z + s * 0.08, s * 0.19, s * 0.21, s * 0.18, 8, 6); };
  if (O === 'twirl') {
    skirt([[0.80, 0.10, W, 0.1], [0.66, 0.25, W, 0.6], [0.505, 0.365, W, 1]], 40, M.cloth, 0.10, 10);
    skirt([[0.905, 0.082, main, 0], [0.86, 0.115, main, 0.1], [0.76, 0.205, main, 0.45], [0.65, 0.295, main, 0.8], [0.575, 0.345, main, 1], [0.572, 0.35, trim, 1], [0.535, 0.372, trim, 1]], 44, M.cloth, 0.085, 8);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; m.set({ mat: M.glitter, bone: B.hips, bone2: B.skirt, weight: 0.85 }); m.color(accent); m.ball(Math.sin(a) * 0.318, 0.655, Math.cos(a) * 0.300, 0.020, 0.020, 0.020, 7, 5); }
    sash(0.905, 0.080, accent); bow(0, 0.905, -0.10, 0.10, accent, B.spine); collar(trim);
  } else if (O === 'tutu') {
    for (let k = 0; k < 4; k++) skirt([[0.86 - k * 0.012, 0.09, k & 1 ? trim : main, 0], [0.835 - k * 0.026, 0.24, k & 1 ? trim : main, 0.4], [0.80 - k * 0.042, 0.365 - k * 0.012, mix(k & 1 ? trim : main, W, 0.35), 0.75]], 40, M.glitter, 0.10 + k * 0.02, 9 + k * 2);
    sash(0.875, 0.084, accent); for (const s of [1, -1]) { use(M.glitter, B.chest, trim); m.ball(s * 0.105, 1.105, 0, 0.062, 0.032, 0.058, 10, 6); }
    use(M.gloss, B.chest, accent); m.extrude(starOutline(0.030), 0.014, 0, 1.05, 0.074);
  } else if (O === 'skater') {
    skirt([[0.87, 0.086, main, 0], [0.80, 0.135, main, 0.25], [0.69, 0.215, main, 0.7], [0.625, 0.245, main, 0.85], [0.622, 0.248, accent, 0.85], [0.60, 0.256, accent, 0.9]], 48, M.cloth, 0.075, 14);
    tube(M.cloth, [[[0, 0.845, 0], 0.100, trim, B.hips, B.spine, 0.7, 0.084], [[0, 0.875, 0], 0.112, trim, B.spine, B.spine, 0, 0.094], [[0, 0.98, 0], 0.112, trim, B.chest, B.chest, 0, 0.092], [[0, 1.08, 0], 0.112, trim, B.chest, B.chest, 0, 0.082], [[0, 1.14, 0], 0.066, trim, B.chest, B.chest, 0, 0.06]], 16);
    use(M.cloth, B.chest, main); m.torus(0, 1.135, -0.012, 0.070, 0.026, 18, 7, 0, TAU, 'y'); m.ball(0, 1.095, -0.085, 0.075, 0.062, 0.036, 10, 7);
    use(M.gloss, B.chest, accent); m.extrude(starOutline(0.036), 0.016, 0, 1.01, 0.094);
  } else if (O === 'explore') {
    tube(M.cloth, [[[0, 0.83, 0], 0.112, main, B.hips, B.spine, 0.5, 0.092], [[0, 0.92, 0], 0.096, main, B.spine, B.spine, 0, 0.082], [[0, 1.03, 0], 0.106, main, B.chest, B.chest, 0, 0.084], [[0, 1.10, 0], 0.104, main, B.chest, B.chest, 0, 0.074], [[0, 1.13, 0], 0.075, main, B.chest, B.chest, 0, 0.06]], 16);
    use(M.gloss, B.hips, hex('#8A5A44')); m.torus(0, 0.845, 0, 0.108, 0.015, 18, 6, 0, TAU, 'y'); use(M.gloss, B.hips, C.gold); m.ball(0, 0.845, 0.108, 0.022, 0.020, 0.010, 8, 5);
    use(M.cloth, B.chest, accent); m.torus(0, 1.14, 0, 0.058, 0.024, 16, 7, 0, TAU, 'y'); m.tube([[0.02, 1.13, 0.06], [0.035, 1.07, 0.088], [0.03, 1.0, 0.095]], 0.020, 6, 0.028);
    for (const s of [1, -1]) { use(M.cloth, B.chest, accent); m.ball(s * 0.055, 1.02, 0.082, 0.026, 0.022, 0.012, 7, 5); }
    use(M.cloth, B.chest, mix(accent, hex('#8A5A44'), 0.4)); m.ball(0, 0.99, -0.125, 0.085, 0.10, 0.055, 11, 8); m.color(accent); m.ball(0, 1.05, -0.135, 0.078, 0.045, 0.055, 10, 6);
  } else if (O === 'gown') {
    skirt([[0.86, 0.09, main, 0], [0.74, 0.18, main, 0.2], [0.50, 0.29, mix(main, trim, 0.15), 0.6], [0.24, 0.375, mix(main, trim, 0.4), 0.9], [0.07, 0.42, trim, 1], [0.03, 0.43, accent, 1]], 48, M.glitter, 0.06, 9);
    skirt([[0.905, 0.083, trim, 0], [0.82, 0.155, trim, 0.1], [0.68, 0.255, trim, 0.45], [0.60, 0.29, accent, 0.6]], 44, M.glitter, 0.13, 6);
    sash(0.905, 0.080, accent); collar(accent); use(M.gloss, B.chest, accent); m.extrude(starOutline(0.034), 0.016, 0, 1.045, 0.075); bow(0, 0.90, -0.11, 0.13, accent, B.spine, M.glitter);
  } else if (O === 'tide') {
    const sea = mix(main, C.mint, 0.45);
    skirt([[0.87, 0.088, main, 0], [0.77, 0.128, main, 0.05], [0.58, 0.138, mix(main, sea, 0.4), 0.3], [0.38, 0.145, sea, 0.6], [0.24, 0.20, sea, 0.85], [0.11, 0.32, mix(sea, trim, 0.5), 1], [0.03, 0.42, trim, 1]], 48, M.glitter, 0.10, 8);
    for (let k = 0; k < 5; k++) { use(M.gloss, B.spine, k & 1 ? trim : accent); const a = -0.9 + k * 0.45; m.ball(Math.sin(a) * 0.026, 0.885 + Math.cos(a) * 0.026, 0.082, 0.010, 0.028, 0.012, 6, 5); } // one shell brooch, at the waist
    sash(0.885, 0.084, accent); use(M.glitter, B.chest, trim); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; m.ball(Math.sin(a) * 0.052, 1.14, Math.cos(a) * 0.044, 0.014, 0.014, 0.014, 6, 5); }
  }

  // ------------------------------------------------------------ head + face
  const HY = 1.40;
  {
    use(M.face, B.head, skin); const first = m.count; m.ball(0, HY, 0, 0.186, 0.196, 0.178, 26, 18);
    for (let k = first; k < m.count; k++) {
      let x = m.p[k * 3], y = m.p[k * 3 + 1] - HY, z = m.p[k * 3 + 2]; const nz = z / 0.178;
      if (y < 0) { const t = -y / 0.196; x *= 1 + 0.10 * Math.sin(t * Math.PI) - 0.10 * t * t; z *= 1 + 0.04 * Math.sin(t * Math.PI); } // apple cheeks, small chin
      m.p[k * 3] = x; m.p[k * 3 + 2] = z;
      const u = nz > 0.02 ? clamp(0.5 + x / 0.40, 0.01, 0.99) : x >= 0 ? 0.995 : 0.005, v = nz < -0.25 ? 0.004 : clamp(0.5 - (y + 0.015) / 0.40, 0.01, 0.99);
      m.uv[k * 2] = u; m.uv[k * 2 + 1] = v;
    }
    use(M.skin, B.head, mix(skin, blushSkin, 0.55)); m.ball(0, HY - 0.040, 0.181, 0.0125, 0.010, 0.011, 8, 6);
    for (const s of [1, -1]) { use(M.skin, B.head, skin); m.ball(s * 0.186, HY - 0.03, -0.005, 0.022, 0.034, 0.024, 8, 6); use(M.gloss, B.head, accent); m.ball(s * 0.196, HY - 0.072, 0.004, 0.012, 0.012, 0.012, 7, 5); }
  }

  // ------------------------------------------------------------ hair
  const hi = mix(hair, W, 0.26), lo = mix(hair, C.plum, 0.30), Hr = B.head;
  const lock = (pts, r0, r1, c0 = hair, c1 = hi, weights = null, seg = 7) => tube(M.hair, pts.map((p, k) => {
    const t = k / (pts.length - 1), bulge = Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) * 0.35 + 0.65, w = weights ? weights[k] : 0; // w: 0 head, 1 hairA, 2 hairB
    return [p, (r0 + (r1 - r0) * t) * bulge, mix(c0, c1, t), w < 1 ? B.head : B.hairA, w < 1 ? B.hairA : B.hairB, w < 1 ? w : w - 1];
  }), seg);
  { // cap with a real hairline: front vertices tuck inside the forehead
    use(M.hair, Hr, hair); const first = m.count; m.ball(0, HY + 0.018, -0.012, 0.204, 0.208, 0.200, 28, 18, (cp) => mix(hair, hi, clamp(cp * 1.2 - 0.35, 0, 1) * (cp < 0.93 ? 1 : 0.4)));
    for (let k = first; k < m.count; k++) { const nx = m.p[k * 3] / 0.204, ny = (m.p[k * 3 + 1] - HY - 0.018) / 0.208, nz = (m.p[k * 3 + 2] + 0.012) / 0.2; const line = 0.50 - 1.25 * Math.pow(Math.abs(nx), 2.2); if (nz > 0.05 && ny < line) { const q = 0.86; m.p[k * 3] *= q; m.p[k * 3 + 1] = HY + (m.p[k * 3 + 1] - HY) * q; m.p[k * 3 + 2] *= q; } if (nz <= 0.05 && ny < -0.55) { m.p[k * 3] *= 0.86; m.p[k * 3 + 2] *= 0.9; } }
  }
  const fringe = (side = 1, n = 5) => { for (let k = 0; k < n; k++) { const t = k / (n - 1), x = (-0.135 + t * 0.27) * side, d = Math.abs(t - 0.35); lock([[0.045 * side, HY + 0.205, 0.045], [x * 0.75, HY + 0.172, 0.135], [x * 1.08, HY + 0.105, 0.172 - x * x * 1.6], [x * 1.22, HY + 0.040 - d * 0.055, 0.178 - x * x * 2.6]], 0.050, 0.010, hair, hi); } };
  const sideLocks = (len, r = 0.036) => { for (const s of [1, -1]) lock([[s * 0.12, HY + 0.14, 0.09], [s * 0.185, HY + 0.04, 0.085], [s * 0.198, HY - 0.08, 0.075], [s * 0.185, HY - len, 0.085]], r, 0.010, hair, hi); };
  const H = look.hair;
  if (H === 'waves') {
    fringe(1); sideLocks(0.27, 0.042);
    // one soft S-wave that every lock shares, so from behind it reads as a flowing sheet and not as separate sticks
    for (let k = 0; k < 9; k++) { const a = -1.45 + k / 8 * 2.9, x = Math.sin(a) * 0.165, z = -Math.cos(a) * 0.150 - 0.012, pts = [[x * 0.7, HY + 0.10, z * 0.85]], wt = [0];
      for (let q = 1; q <= 8; q++) { const t = q / 8, flare = 1.10 + Math.sin(t * Math.PI) * 0.13 - t * t * 0.12, wave = Math.sin(t * TAU * 1.35 + k * 0.22) * 0.024 * Math.min(1, t * 2); pts.push([x * flare + Math.cos(a) * wave, HY + 0.10 - t * 0.71, z * flare - 0.035 * t + Math.sin(a) * wave]); wt.push(t * t * 0.6 + t * 1.4); }
      lock(pts, 0.076, 0.030, k & 1 ? hair : mix(hair, lo, 0.18), hi, wt); }
  } else if (H === 'pony') {
    fringe(-1); sideLocks(0.20, 0.026); use(M.cloth, Hr, accent); m.torus(0, HY + 0.17, -0.150, 0.046, 0.020, 14, 6, 0, TAU, 'y');
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, x = Math.cos(a) * 0.05, z = Math.sin(a) * 0.035; lock([[x * 0.4, HY + 0.15, -0.145], [x, HY + 0.25, -0.225 + z], [x * 1.5, HY + 0.17, -0.335 + z], [x * 1.8, HY - 0.02, -0.375 + z], [x * 1.7, HY - 0.22, -0.345 + z], [x * 0.6, HY - 0.42, -0.30 + z * 0.5]], 0.062, 0.012, k & 1 ? hair : mix(hair, lo, 0.35), hi, [0, 0.4, 0.8, 1.2, 1.7, 2], 7); }
  } else if (H === 'puffs') {
    for (const s of [1, -1]) { use(M.hair, Hr, hair); const cx = s * 0.175, cy = HY + 0.205, cz = -0.035; m.ball(cx, cy, cz, 0.112, 0.108, 0.108, 14, 10); for (let k = 0; k < 16; k++) { const y = 1 - (k + 0.5) / 8, r = Math.sqrt(1 - y * y), a = k * 2.4; m.color(k % 3 ? hair : hi); m.ball(cx + Math.cos(a) * r * 0.092, cy + y * 0.09, cz + Math.sin(a) * r * 0.09, 0.042, 0.040, 0.042, 8, 6); } use(M.gloss, Hr, accent); m.ball(s * 0.115, HY + 0.145, -0.010, 0.032, 0.032, 0.032, 9, 6); }
    for (let k = 0; k < 7; k++) { const a = -1.15 + k / 6 * 2.3; use(M.hair, Hr, k & 1 ? hair : hi); m.ball(Math.sin(a) * 0.168, HY + 0.125 - Math.abs(a) * 0.045, Math.cos(a) * 0.142, 0.030, 0.026, 0.026, 8, 6); }
  } else if (H === 'curls') {
    for (let k = 0; k < 46; k++) { const y = 1 - (k + 0.5) / 23 * 0.86, r = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.39996, nx = Math.cos(a) * r, nz = Math.sin(a) * r; if (nz > 0.28 && y < 0.62 - Math.abs(nx) * 0.75) continue; const swing = clamp((0.1 - y) * 0.7, 0, 0.6); m.set({ mat: M.hair, bone: Hr, bone2: B.hairA, weight: swing, tint: 0 }); m.color(k % 3 === 0 ? hi : k % 3 === 1 ? hair : mix(hair, lo, 0.35)); const s = 0.072 + (k % 4) * 0.007; m.ball(nx * 0.225, HY + 0.018 + y * 0.215, nz * 0.215 - 0.015, s, s * 0.94, s, 10, 7); }
    for (const s of [1, -1]) for (let k = 0; k < 4; k++) { m.set({ mat: M.hair, bone: Hr, bone2: B.hairA, weight: 0.2 + k * 0.2 }); m.color(k & 1 ? hair : hi); m.ball(s * (0.215 + (k & 1) * 0.02), HY - 0.05 - k * 0.062, -0.02 + (k & 1) * 0.025, 0.062 - k * 0.004, 0.058, 0.062, 9, 7); }
  } else if (H === 'braids') {
    fringe(1, 6); for (const s of [1, -1]) { for (let k = 0; k < 8; k++) { const t = k / 7, y = HY - 0.10 - t * 0.44, w = t * 1.8; m.set({ mat: M.hair, bone: w < 1 ? Hr : B.hairA, bone2: w < 1 ? B.hairA : B.hairB, weight: w % 1, tint: 0 }); m.color(k & 1 ? hair : hi); for (const q of [-1, 1]) m.ball(s * (0.178 + 0.030 * Math.sin(t * 2.6)) + q * 0.017, y + q * 0.008, 0.022 + t * 0.075, 0.036 - t * 0.010, 0.038, 0.034 - t * 0.008, 8, 6); } m.set({ bone: B.hairA, bone2: B.hairB, weight: 0.85 }); bowAt(s); }
    function bowAt(s) { const y = HY - 0.555, x = s * 0.200, z = 0.105, col = accent; m.set({ mat: M.cloth }); m.color(col); for (const q of [-1, 1]) m.ball(x + q * 0.030, y + 0.004, z, 0.030, 0.021, 0.014, 8, 6); m.color(W); m.ball(x, y, z + 0.006, 0.012, 0.013, 0.012, 7, 5); m.set({ mat: M.hair }); m.color(hi); m.ball(x, y - 0.040, z, 0.018, 0.034, 0.018, 8, 6); }
  } else if (H === 'bob') {
    fringe(-1, 6); for (let k = 0; k < 11; k++) { const a = -1.95 + k / 10 * 3.9, x = Math.sin(a) * 0.182, z = -Math.cos(a) * 0.165 - 0.004; lock([[x * 0.75, HY + 0.12, z * 0.8], [x * 1.10, HY + 0.0, z * 1.10], [x * 1.18, HY - 0.12, z * 1.18], [x * 1.0, HY - 0.215, z * 1.0]], 0.074, 0.030, k & 1 ? hair : mix(hair, lo, 0.25), hi, [0, 0.05, 0.15, 0.3]); }
  }

  // ------------------------------------------------------------ extras
  const E = look.extra, big = H === 'curls' || H === 'puffs' ? 1.05 : 1;
  if (E === 'bow') bow(H === 'pony' ? 0 : 0.115, HY + (H === 'pony' ? 0.21 : 0.205) * big, H === 'pony' ? -0.12 : 0.02, 0.115, main, Hr, M.glitter);
  if (E === 'flower') { const cs = [main, accent, trim, C.butter, C.blush]; for (let k = 0; k < 11; k++) { const a = k / 11 * TAU, r = 0.200 * big, x = Math.sin(a) * r, z = Math.cos(a) * r * 0.97 - 0.01, y = HY + 0.135 - Math.cos(a) * 0.012, c = cs[k % 5]; use(M.cloth, Hr, c); for (let q = 0; q < 5; q++) { const b = q / 5 * TAU; m.ball(x + Math.cos(b) * Math.cos(a) * 0.022, y + Math.sin(b) * 0.022, z - Math.cos(b) * Math.sin(a) * 0.022, 0.018, 0.018, 0.016, 6, 5); } use(M.gloss, Hr, C.gold); m.ball(x + Math.sin(a) * 0.014, y, z + Math.cos(a) * 0.014, 0.013, 0.013, 0.013, 6, 5); } }
  if (E === 'ears') for (const s of [1, -1]) { tube(M.hair, [[[s * 0.105, HY + 0.155, 0.0], 0.062, hair, Hr, Hr, 0, 0.032], [[s * 0.125, HY + 0.225, 0.0], 0.042, hair, Hr, Hr, 0, 0.024], [[s * 0.140, HY + 0.290, 0.0], 0.006, hi, Hr, Hr, 0, 0.005]], 9); tube(M.cloth, [[[s * 0.107, HY + 0.170, 0.020], 0.038, C.blush, Hr, Hr, 0, 0.020], [[s * 0.124, HY + 0.222, 0.016], 0.024, C.blush, Hr, Hr, 0, 0.014], [[s * 0.137, HY + 0.265, 0.008], 0.004, C.blush, Hr, Hr, 0, 0.004]], 7); }
  if (E === 'tiara') { use(M.gloss, Hr, C.gold); const arc = []; for (let k = 0; k <= 14; k++) { const a = -1.35 + k / 14 * 2.7; arc.push([Math.sin(a) * 0.207 * big, HY + 0.135, Math.cos(a) * 0.200 * big - 0.01]); } m.tube(arc, 0.010, 6); for (let k = 0; k < 5; k++) { const a = -0.84 + k * 0.42, h = [0.030, 0.045, 0.075, 0.045, 0.030][k], x = Math.sin(a) * 0.207 * big, z = Math.cos(a) * 0.2 * big - 0.01; use(M.gloss, Hr, C.gold); m.tube([[x, HY + 0.13, z], [x, HY + 0.135 + h, z * 0.98]], 0.014, 6, 0.004); use(M.glitter, Hr, k === 2 ? main : trim); m.ball(x, HY + 0.145 + h, z, 0.017, 0.019, 0.017, 8, 6); } }
  if (E === 'horn') { const rings = []; for (let k = 0; k <= 12; k++) { const t = k / 12; rings.push([[Math.sin(k * 1.9) * 0.005 * (1 - t), HY + 0.165 + t * 0.215, 0.105 + t * 0.075], 0.031 * (1 - t * 0.94) * (k & 1 ? 1.13 : 0.93), k & 1 ? C.gold : mix(C.gold, W, 0.6), Hr]); } tube(M.glitter, rings, 9); }
  return m.packRigged();
}

/** wings are drawn see-through, tinted per player, and folded away at scale 0 */
export function buildWings(kind) {
  const m = new MeshBuilder();
  for (const s of [1, -1]) {
    m.set({ mat: 7, bone: s > 0 ? B.wingL : B.wingR, bone2: 0, weight: 0, tint: 1 });
    const panel = (outline, c0, c1, z = 0) => { const n = outline.length, cx = outline.reduce((a, p) => a + p[0], 0) / n, cy = outline.reduce((a, p) => a + p[1], 0) / n; for (const f of [1, -1]) { const c = m.v(s * (0.03 + cx * 0.55), 1.06 + cy * 0.55, -0.08 + z, 0, 0, f, 0, 0, c0), a = m.count; for (const [x, y] of outline) m.v(s * (0.03 + x), 1.06 + y, -0.08 + z - Math.abs(x) * 0.12, s * 0.2, 0, f, 0, 0, c1); for (let k = 0; k < n; k++) (f * s > 0) ? m.tri(c, a + k, a + (k + 1) % n) : m.tri(c, a + (k + 1) % n, a + k); } };
    const leaf = (ang, len, wid, n = 14) => Array.from({ length: n }, (_, k) => { const t = k / n * TAU, l = (1 - Math.cos(t)) / 2 * len, w = Math.sin(t) * wid * (0.55 + 0.45 * (l / len)); return [Math.cos(ang) * l - Math.sin(ang) * w, Math.sin(ang) * l + Math.cos(ang) * w]; });
    if (kind === 'butterfly') { panel(leaf(0.72, 0.78, 0.27), W, [1, 0.86, 0.95]); panel(leaf(0.70, 0.52, 0.15), [1, 0.95, 0.7], W, 0.004); panel(leaf(-0.62, 0.52, 0.21), W, [1, 0.9, 0.98]); panel(leaf(-0.60, 0.32, 0.11), [1, 0.95, 0.7], W, 0.004); }
    else if (kind === 'feather') { for (let k = 0; k < 9; k++) { const t = k / 8; panel(leaf(1.05 - t * 1.75, 0.78 - t * 0.36, 0.075), W, mix(W, [0.92, 0.9, 1], t), -k * 0.004); } }
    else { panel(leaf(0.95, 0.72, 0.135), W, [0.9, 1, 1]); panel(leaf(0.22, 0.56, 0.115), W, [0.95, 0.95, 1], 0.004); panel(leaf(-0.55, 0.40, 0.085), W, [1, 0.95, 1], 0.008); }
  }
  return m.packRigged();
}

/** 512px sheet, 2x2: open, blink, happy, wow */
export function paintFace(look) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), iris = EYES[look.eye], dark = look.skin > 4;
  const lash = '#3A1F33', brow = `rgb(${mix(HAIR[look.hairCol], [0.2, 0.1, 0.16], 0.45).map((v) => (v * 255) | 0).join(',')})`;
  const EX = 47, EY = 4; g.lineCap = 'round'; g.lineJoin = 'round';
  const frame = (k, f) => { g.save(); g.beginPath(); g.rect((k & 1) * 256, (k >> 1) * 256, 256, 256); g.clip(); g.translate((k & 1) * 256 + 128, (k >> 1) * 256 + 128); f(); g.restore(); };
  const blush = () => { for (const s of [-1, 1]) { const q = g.createRadialGradient(s * 70, 38, 0, s * 70, 38, 24); const col = dark ? '255,96,120' : '255,110,140'; q.addColorStop(0, `rgba(${col},.50)`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(s * 70 - 26, 12, 52, 52); } };
  const brows = (up = 0) => { g.strokeStyle = brow; g.lineWidth = 5; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 30, -41 - up); g.quadraticCurveTo(s * 50, -48 - up, s * 67, -33 - up); g.stroke(); } };
  const eye = (s, big = 1) => {
    g.save(); g.translate(s * EX, EY); g.scale(big, big);
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 1, 20, 25, 0, 0, TAU); g.fill(); g.save(); g.clip();
    const q = g.createLinearGradient(0, -20, 0, 24); q.addColorStop(0, '#23122B'); q.addColorStop(0.42, iris); q.addColorStop(1, '#ffffff'); g.fillStyle = q; g.beginPath(); g.ellipse(-s * 1.5, 2, 15.5, 21, 0, 0, TAU); g.fill();
    g.fillStyle = '#1C0E22'; g.beginPath(); g.ellipse(-s * 1.5, 0, 7.5, 11, 0, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-6, -9, 6, 7.5, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(6, 9, 3.2, 0, TAU); g.fill(); g.restore();
    g.strokeStyle = lash; g.lineWidth = 6; g.beginPath(); g.ellipse(0, 1, 21, 26, 0, Math.PI * 1.06, Math.PI * 1.94); g.stroke();
    g.lineWidth = 4; for (const [a, l] of [[-0.38, 11], [-0.68, 10], [-1.0, 7]]) { const x = Math.cos(a) * 21 * s, y = 1 + Math.sin(a) * 26; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a - 0.12) * l * s, y + Math.sin(a - 0.35) * l); g.stroke(); }
    g.restore();
  };
  const lid = (s, up) => { g.strokeStyle = lash; g.lineWidth = 6.5; g.beginPath(); up ? g.arc(s * EX, EY + 13, 20, Math.PI * 1.14, Math.PI * 1.86) : g.arc(s * EX, EY - 8, 21, Math.PI * 0.14, Math.PI * 0.86); g.stroke(); g.lineWidth = 4; const y = up ? EY + 5 : EY + 1; for (const d of [0, 7]) { g.beginPath(); g.moveTo(s * (EX + 18 - d), y + d * 0.5); g.lineTo(s * (EX + 27 - d), y + (up ? -5 : 5) + d); g.stroke(); } };
  const lip = dark ? '#C24468' : '#E0527E';
  const smile = () => { g.strokeStyle = lip; g.lineWidth = 5; g.beginPath(); g.arc(0, 42, 15, Math.PI * 0.16, Math.PI * 0.84); g.stroke(); };
  const laugh = () => { g.fillStyle = '#A92C55'; g.beginPath(); g.moveTo(-18, 48); g.quadraticCurveTo(0, 53, 18, 48); g.quadraticCurveTo(14, 72, 0, 72); g.quadraticCurveTo(-14, 72, -18, 48); g.fill(); g.fillStyle = '#FF9DB5'; g.beginPath(); g.ellipse(0, 67, 8, 4.5, 0, 0, TAU); g.fill(); g.strokeStyle = lip; g.lineWidth = 3.5; g.beginPath(); g.moveTo(-19, 47); g.quadraticCurveTo(0, 53, 19, 47); g.stroke(); };
  frame(0, () => { blush(); brows(); eye(-1); eye(1); smile(); });
  frame(1, () => { blush(); brows(-2); lid(-1, false); lid(1, false); smile(); });
  frame(2, () => { blush(); brows(4); lid(-1, true); lid(1, true); laugh(); });
  frame(3, () => { blush(); brows(8); eye(-1, 1.08); eye(1, 1.08); g.fillStyle = '#A92C55'; g.beginPath(); g.ellipse(0, 58, 9, 11, 0, 0, TAU); g.fill(); });
  return c;
}
