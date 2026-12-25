// The Petalwick doll: one skeleton, mix-and-match hair / outfit / extras, merged into a single draw call per doll.
import { TAU, clamp } from '../core/math.js';
import { MeshBuilder, starOutline, heartOutline } from '../gfx/meshbuilder.js';
import { Skeleton } from './rig.js';
import { C, FABRIC, HAIR, SKIN, EYES, OUTFITS, HAIRSTYLES, EXTRAS, WINGS, hex, mix,
  EYE_SHAPES, CHEEKS, SHOES, PRINTS, SPECS, AIDS, HEIGHTS, STREAKS, PAINTS, NECKS } from '../brand.js';

export const B = { hips: 0, spine: 1, chest: 2, head: 3, hairA: 4, hairB: 5, armL: 6, foreL: 7, armR: 8, foreR: 9, legL: 10, shinL: 11, legR: 12, shinR: 13, skirt: 14, wingL: 15, wingR: 16 };
export const DOLL = new Skeleton([
  ['hips', -1, 0, 0.78, 0], ['spine', 0, 0, 0.86, 0], ['chest', 1, 0, 0.98, 0], ['head', 2, 0, 1.18, 0], ['hairA', 3, 0, 1.44, -0.14], ['hairB', 4, 0, 1.12, -0.24],
  ['armL', 2, 0.115, 1.105, 0], ['foreL', 6, 0.158, 0.92, 0], ['armR', 2, -0.115, 1.105, 0], ['foreR', 8, -0.158, 0.92, 0],
  ['legL', 0, 0.062, 0.76, 0], ['shinL', 10, 0.066, 0.42, 0], ['legR', 0, -0.062, 0.76, 0], ['shinR', 12, -0.066, 0.42, 0],
  ['skirt', 0, 0, 0.86, 0], ['wingL', 2, 0.03, 1.06, -0.08], ['wingR', 2, -0.03, 1.06, -0.08],
]);
const M = { cloth: 0, skin: 1, hair: 2, glitter: 3, face: 4, gloss: 5, glow: 6, wing: 7 };
const W = C.white;

/** Fields added after the first release. Each default is the old appearance, so saved looks never change. */
const NEWER = { eyes: 'round', cheeks: 'rosy', shoes: 'match', print: 'plain', specs: 'none', aid: 'none', height: 1, buddy: 'none', streak: 'none', paint: 'none', neck: 'none' };
const BUDDY_IDS = ['none', 'fairy', 'butterflies', 'cloud', 'kite', 'star']; // the motion code owns what these do
export const defaultLook = (k = 0) => ({ ...NEWER, ...[
  { skin: 1, hair: 'waves', hairCol: 4, eye: 2, outfit: 'twirl', fabric: 0, extra: 'bow', wings: 'fairy' },
  { skin: 6, hair: 'puffs', hairCol: 0, eye: 0, outfit: 'tutu', fabric: 4, extra: 'flower', wings: 'fairy' },
  { skin: 3, hair: 'pony', hairCol: 1, eye: 3, outfit: 'skater', fabric: 1, extra: 'ears', wings: 'fairy' },
  { skin: 4, hair: 'curls', hairCol: 2, eye: 1, outfit: 'explore', fabric: 3, extra: 'flower', wings: 'fairy' },
  { skin: 2, hair: 'spacebuns', hairCol: 3, eye: 0, outfit: 'dungarees', fabric: 2, extra: 'clips', wings: 'fairy' },
][k % 5] });
export const randomLook = (r) => {
  const p = (a) => a[Math.floor(r() * a.length)], n = (a) => Math.floor(r() * a.length), rare = (a, odds) => (r() < odds ? p(a).id : a[0].id);
  return { skin: n(SKIN), hair: p(HAIRSTYLES).id, hairCol: n(HAIR), eye: n(EYES), outfit: p(OUTFITS).id, fabric: n(FABRIC), extra: p(EXTRAS).id, wings: p(WINGS).id,
    eyes: p(EYE_SHAPES).id, cheeks: rare(CHEEKS, 0.5), shoes: rare(SHOES, 0.4), print: rare(PRINTS, 0.35), specs: rare(SPECS, 0.25), aid: rare(AIDS, 0.1),
    height: p(HEIGHTS).id, buddy: BUDDY_IDS[n(BUDDY_IDS)], streak: rare(STREAKS, 0.3), paint: rare(PAINTS, 0.15), neck: rare(NECKS, 0.4) };
};
/** long gowns take daintier steps */
export const stride = (look) => ({ gown: 0.5, tide: 0.32, festive: 0.5, kimono: 0.42 }[look.outfit] ?? 1);

export function buildDoll(look, q = 1) {
  const m = new MeshBuilder(q), skin = SKIN[look.skin], [main, trim, accent] = FABRIC[look.fabric], hair = HAIR[look.hairCol];
  const O = look.outfit, H = look.hair, blushSkin = mix(skin, hex('#FF7F9F'), 0.22);
  const use = (mat, bone, col) => { m.set({ mat, bone, bone2: bone, weight: 0, tint: 0 }); m.color(col); };
  const tube = (mat, rings, seg = 8, opt) => { m.set({ mat, tint: 0, weight: 0 }); m.loft(rings.map(([p, rx, col, bone, bone2 = bone, weight = 0, rz]) => ({ p, rx, rz: rz ?? rx, col, bone, bone2, weight })), seg, opt); };

  // ------------------------------------------------------------ feet
  function foot(style, s, K, col) {
    const x = s * 0.071, shaft = (c, cuff, top = 0.165, r = 0.049) => { tube(M.cloth, [[[s * 0.069, 0.04, 0], r, c, K], [[s * 0.069, top - 0.02, 0], r - 0.002, c, K], [[s * 0.069, top, 0], r + 0.005, cuff, K], [[s * 0.069, top + 0.02, 0], r - 0.004, cuff, K]], 10); };
    const sole = (c, h = 0.020, grow = 1) => { use(M.cloth, K, c); m.ball(x, 0.018, 0.034, 0.048 * grow, h, 0.093 * grow, 10, 4); };
    const upper = (mat, c, ry = 0.043) => { use(mat, K, c); m.ball(x, 0.046, 0.036, 0.046, ry, 0.088, 12, 8); };
    if (style === 'match') {
      const dressy = O === 'gown' || O === 'tide' || O === 'twirl' || O === 'tutu' || O === 'festive' || O === 'kimono';
      upper(dressy ? M.gloss : M.cloth, col); sole(dressy ? mix(col, C.plum, 0.25) : W);
      if (dressy) { use(M.gloss, K, mix(col, C.plum, 0.18)); m.torus(s * 0.069, 0.078, 0.004, 0.035, 0.007, 12, 5, 0, TAU, 'y'); if (fine) { use(M.gloss, K, C.gold); m.ball(x, 0.083, 0.082, 0.012, 0.010, 0.012, 7, 5); } }
      if (O === 'explore' || O === 'skater') shaft(col, accent);
      if (O === 'football' && fine) { use(M.cloth, K, W); m.ball(x, 0.082, 0.055, 0.020, 0.007, 0.030, 7, 4); }
      if (O === 'space') { shaft(col, W, 0.19, 0.056); sole(C.plum, 0.024, 1.08); }
      if (O === 'rain') shaft(col, mix(col, W, 0.35), 0.24, 0.050);
      if (O === 'knight' || O === 'coat') shaft(col, O === 'coat' ? mix(W, trim, 0.3) : C.gold, 0.20, 0.050);
    } else if (style === 'sneakers') {
      upper(M.cloth, main); sole(W, 0.026, 1.04); use(M.cloth, K, W); m.ball(x, 0.042, 0.096, 0.037, 0.030, 0.032, 9, 6);
      shaft(main, W, 0.095, 0.040); if (fine) for (let k = 0; k < 3; k++) { use(M.cloth, K, W); m.ball(x, 0.089 - k * 0.006, 0.048 + k * 0.020, 0.022, 0.005, 0.006, 6, 4); }
    } else if (style === 'hightops') {
      upper(M.cloth, main); sole(W, 0.026, 1.04); use(M.cloth, K, W); m.ball(x, 0.042, 0.096, 0.037, 0.030, 0.032, 9, 6); shaft(main, trim, 0.18, 0.047);
      if (fine) { for (let k = 0; k < 4; k++) { use(M.cloth, K, W); m.ball(x, 0.090 + k * 0.022, 0.058 - k * 0.004, 0.020, 0.005, 0.008, 6, 4); } m.push(s * 0.069 + s * 0.047, 0.125, 0, s * Math.PI / 2); use(M.gloss, K, C.gold); m.extrude(starOutline(0.020), 0.006, 0, 0, 0); m.pop(); }
    } else if (style === 'platforms') {
      upper(M.gloss, main, 0.050); [C.rose, C.butter, C.mint, C.sky].forEach((c, k) => { use(M.cloth, K, c); m.ball(x, 0.010 + k * 0.011, 0.034, 0.056, 0.012, 0.101, 12, 4); }); shaft(main, accent, 0.115, 0.040);
    } else if (style === 'glitter') {
      upper(M.glitter, main, 0.046); sole(mix(main, W, 0.5), 0.018); use(M.glitter, K, main); m.torus(s * 0.069, 0.078, 0.004, 0.035, 0.008, 12, 5, 0, TAU, 'y'); if (fine) { use(M.gloss, K, accent); for (const e of [1, -1]) m.ball(x + e * 0.018, 0.090, 0.084, 0.018, 0.013, 0.010, 8, 5); m.color(W); m.ball(x, 0.091, 0.092, 0.008, 0.008, 0.008, 6, 4); }
    } else if (style === 'boots') {
      upper(M.gloss, main, 0.048); sole(C.plum, 0.023, 1.05); shaft(main, accent, 0.25, 0.052); if (fine) { use(M.gloss, K, C.gold); m.ball(s * 0.069 + s * 0.052, 0.17, 0, 0.008, 0.014, 0.014, 6, 4); }
    } else if (style === 'sandals') {
      use(M.skin, K, skin); m.ball(x, 0.044, 0.040, 0.040, 0.034, 0.078, 11, 7); sole(leather, 0.018);
      use(M.gloss, K, accent); for (const z of [0.072, 0.034]) m.torus(x, 0.040, z, 0.040, 0.008, 12, 5, 0, Math.PI, 'z'); m.torus(s * 0.069, 0.085, 0, 0.033, 0.008, 12, 5, 0, TAU, 'y');
      if (fine) { use(M.gloss, K, main); m.ball(x, 0.084, 0.072, 0.016, 0.012, 0.016, 7, 5); }
    } else if (style === 'bunny') {
      const fur = mix(W, C.blush, 0.45); use(M.cloth, K, fur); m.ball(x, 0.052, 0.042, 0.056, 0.050, 0.096, 12, 8); sole(C.blush, 0.018, 1.08); m.color(fur);
      for (const e of [1, -1]) { m.tube([[x + e * 0.018, 0.090, 0.075], [x + e * 0.030, 0.132, 0.068], [x + e * 0.040, 0.158, 0.052]], 0.013, 6, 0.009); }
      if (fine) { use(M.gloss, K, C.plum); for (const e of [1, -1]) m.ball(x + e * 0.020, 0.068, 0.130, 0.007, 0.008, 0.005, 6, 4); use(M.cloth, K, C.rose); m.ball(x, 0.052, 0.138, 0.009, 0.007, 0.005, 6, 4); }
    }
    if (socks && style !== 'match' && style !== 'boots') { use(M.cloth, K, sock); m.torus(s * 0.069, 0.13, 0, 0.034, 0.008, 12, 5, 0, TAU, 'y'); }
  }

  // ------------------------------------------------------------ body
  const jean = hex('#6F93C9'), jeanLight = mix(jean, W, 0.4);
  const leather = hex('#8A5A44'), sock = mix(accent, W, 0.5), deep = mix(C.plum, main, 0.35), suit = mix(W, C.sky, 0.10), steel = mix(C.lilac, W, 0.45);
  const wear = { // [torso, sleeve upper, sleeve lower, thigh, shin, shoe]
    twirl: [main, main, skin, trim, trim, accent], skater: [trim, trim, trim, deep, deep, W],
    tutu: [main, skin, skin, W, W, main], explore: [trim, trim, skin, main, mix(main, C.plum, 0.12), leather],
    gown: [main, main, trim, trim, trim, accent], tide: [main, skin, skin, trim, trim, accent],
    dungarees: [trim, trim, skin, main, main, accent], football: [main, main, skin, trim, accent, mix(C.plum, main, 0.25)],
    space: [suit, suit, suit, suit, suit, main], rain: [main, main, main, deep, deep, accent],
    knight: [steel, steel, steel, mix(steel, C.plum, 0.25), steel, mix(C.gold, leather, 0.35)],
    festive: [main, main, skin, trim, trim, accent], kimono: [main, main, main, trim, W, accent],
    coat: [main, main, main, mix(C.plum, trim, 0.2), mix(C.plum, trim, 0.2), leather],
    hoodie: [main, main, main, deep, deep, W], varsity: [main, W, W, jean, jean, W], denim: [trim, jean, jean, deep, deep, accent],
    track: [main, main, main, main, main, W], street: [main, main, trim, mix(accent, C.plum, 0.45), mix(accent, C.plum, 0.45), W], disco: [main, main, main, main, main, accent],
  }[O] || [main, main, skin, trim, trim, accent];
  const [top, slvU, slvL, thigh, shin, shoe] = wear, bodyMat = O === 'gown' || O === 'tide' || O === 'tutu' || O === 'disco' ? M.glitter : M.cloth;
  const TREWS = ['hoodie', 'varsity', 'track', 'street', 'disco'].includes(O); // the newer outfits with trousers
  const fine = q > 0.7; // details too small to see from across the plaza
  const padded = O === 'space' ? 1.3 : O === 'coat' || O === 'rain' || O === 'varsity' ? 1.14 : O === 'knight' || O === 'hoodie' ? 1.12 : O === 'track' || O === 'denim' ? 1.08 : 1;
  const seat = O === 'explore' || O === 'dungarees' ? main : O === 'football' ? trim : O === 'rain' || O === 'coat' ? thigh : O === 'knight' || TREWS ? thigh : top;
  const tuck = ['explore', 'dungarees', 'football', 'space'].includes(O) || TREWS ? 0.72 : 1; // trousers: legs meet in one smooth seam, with no hip shape showing between them
  tube(bodyMat, [ // torso
    [[0, 0.70, 0], 0.085 * tuck, seat, B.hips, B.hips, 0, 0.07 * tuck * tuck], [[0, 0.77, 0], 0.108, seat, B.hips, B.hips, 0, 0.082 * tuck], [[0, 0.86, 0], 0.082, seat, B.hips, B.spine, 0.6, 0.066],
    [[0, 0.93, 0], 0.078, top, B.spine, B.chest, 0.5, 0.062], [[0, 1.02, 0], 0.092, top, B.chest, B.chest, 0, 0.07], [[0, 1.09, 0], 0.098, top, B.chest, B.chest, 0, 0.064], [[0, 1.135, 0], 0.07, top, B.chest, B.chest, 0, 0.052], [[0, 1.15, 0], 0.045, top, B.chest, B.chest, 0, 0.042],
  ], 14);
  tube(M.skin, [[[0, 1.12, 0], 0.041, skin, B.chest, B.head, 0.2], [[0, 1.18, 0.004], 0.036, skin, B.chest, B.head, 0.6], [[0, 1.25, 0.01], 0.04, skin, B.head]], 9);
  const shoeStyle = SHOES.some((x) => x.id === look.shoes) ? look.shoes : 'match';
  const socks = O === 'football' || O === 'explore';
  for (const s of [1, -1]) {
    const U = s > 0 ? B.armL : B.armR, F = s > 0 ? B.foreL : B.foreR, T = s > 0 ? B.legL : B.legR, K = s > 0 ? B.shinL : B.shinR;
    const mu = slvU === skin ? M.skin : bodyMat, ml = slvL === skin ? M.skin : bodyMat, a = padded, al = slvL === skin ? 1 : padded;
    use(mu, U, slvU); m.ball(s * 0.112, 1.098, 0, 0.044 * a, 0.046 * a, 0.044 * a, 9, 6);
    tube(mu, [[[s * 0.112, 1.105, 0], 0.039 * a, slvU, U], [[s * 0.134, 1.02, 0], 0.037 * a, slvU, U], [[s * 0.150, 0.962, 0], 0.034 * a, slvU, U, F, 0.15], [[s * 0.154, 0.945, 0], 0.033 * a, slvU, U, F, 0.35]], 9);
    tube(ml, [[[s * 0.152, 0.95, 0], 0.032 * al, slvL, U, F, 0.35], [[s * 0.157, 0.925, 0], 0.033 * al, slvL, U, F, 0.55], [[s * 0.160, 0.90, 0], 0.032 * al, slvL, U, F, 0.8], [[s * 0.172, 0.80, 0.008], 0.027 * al, slvL, F], [[s * 0.176, 0.765, 0.01], 0.0245 * al, slvL, F]], 9);
    // a soft mitten: narrow wrist, broad palm, rounded fingertips, and a thumb held a little apart
    const paw = O === 'space' ? mix(main, W, 0.35) : O === 'knight' ? steel : skin, pm = paw === skin ? M.skin : M.cloth, ps = paw === skin ? 1 : 1.12;
    tube(pm, [[[s * 0.176, 0.772, 0.010], 0.0200 * ps, paw, F], [[s * 0.180, 0.742, 0.014], 0.0215 * ps, paw, F, F, 0, 0.034 * ps], [[s * 0.182, 0.712, 0.018], 0.0200 * ps, paw, F, F, 0, 0.033 * ps], [[s * 0.181, 0.692, 0.022], 0.0145 * ps, paw, F, F, 0, 0.025 * ps], [[s * 0.180, 0.682, 0.024], 0.004, paw, F]], 10);
    tube(pm, [[[s * 0.173, 0.750, 0.030], 0.013 * ps, paw, F], [[s * 0.166, 0.730, 0.050], 0.0115 * ps, paw, F], [[s * 0.165, 0.710, 0.055], 0.0085 * ps, paw, F]], 6);
    const lm = thigh === skin ? M.skin : O === 'disco' ? M.glitter : M.cloth, wide = O === 'disco' ? 1.12 : O === 'explore' || O === 'dungarees' || TREWS ? 1.28 : O === 'space' ? 1.35 : O === 'rain' || O === 'coat' || O === 'knight' ? 1.12 : 1;
    const bare = O === 'football' ? skin : null; // shorts end above the knee, long socks start below it
    tube(lm, [[[s * 0.052, 0.79, 0], 0.064 * wide, thigh, T, B.hips, 0.4], [[s * 0.060, 0.70, 0], 0.064 * wide, thigh, T], [[s * 0.064, 0.55, 0.004], 0.054 * wide, thigh, T], [[s * 0.066, 0.485, 0.005], 0.050 * wide, thigh, T, K, 0.15], [[s * 0.066, 0.44, 0.006], 0.046 * wide, bare || thigh, T, K, 0.45], [[s * 0.067, 0.39, 0.004], 0.045 * wide, shin, T, K, 0.85], [[s * 0.068, 0.28, -0.008], 0.048 * wide, shin, K], [[s * 0.069, 0.12, 0], 0.034 * wide, shin, K], [[s * 0.069, 0.075, 0], 0.031 * wide, shin, K]], 10);
    if (O === 'football') { use(M.cloth, K, main); m.torus(s * 0.0675, 0.365, -0.002, 0.043, 0.008, 12, 5, 0, TAU, 'y'); m.torus(s * 0.068, 0.335, -0.004, 0.045, 0.008, 12, 5, 0, TAU, 'y'); }
    foot(shoeStyle, s, K, shoe);
    if (O === 'twirl' || O === 'gown') { use(bodyMat, U, main); m.ball(s * 0.118, 1.088, 0, 0.066, 0.056, 0.062, 11, 7); }
    if (O === 'tutu' || O === 'tide') { use(M.gloss, F, accent); m.torus(s * 0.173, 0.785, 0.008, 0.031, 0.009, 12, 5, 0, TAU, 'y'); }
    if (O === 'space') { use(M.gloss, F, main); m.torus(s * 0.174, 0.785, 0.009, 0.034, 0.011, 12, 5, 0, TAU, 'y'); m.torus(s * 0.160, 0.90, 0, 0.040, 0.007, 12, 5, 0, TAU, 'y'); use(M.gloss, U, main); m.torus(s * 0.134, 1.02, 0, 0.047, 0.010, 12, 5, 0, TAU, 'y'); }
    if (O === 'coat') { use(M.cloth, F, mix(W, trim, 0.3)); m.torus(s * 0.173, 0.79, 0.008, 0.032, 0.015, 12, 6, 0, TAU, 'y'); }
    if (O === 'rain') { use(M.cloth, F, accent); m.torus(s * 0.173, 0.79, 0.008, 0.032, 0.008, 12, 5, 0, TAU, 'y'); }
    if (O === 'knight') { use(M.gloss, U, C.gold); m.ball(s * 0.122, 1.103, 0, 0.060, 0.036, 0.058, 11, 7); use(M.gloss, F, C.gold); m.torus(s * 0.173, 0.79, 0.008, 0.031, 0.010, 12, 5, 0, TAU, 'y'); }
    if (O === 'football') { use(M.cloth, U, trim); m.torus(s * 0.150, 0.962, 0, 0.035, 0.009, 12, 5, 0, TAU, 'y'); }
    if (O === 'hoodie' || O === 'varsity' || O === 'denim' || O === 'track') { use(M.cloth, F, O === 'denim' ? jeanLight : O === 'varsity' ? main : trim); m.torus(s * 0.173, 0.79, 0.008, 0.031, 0.010, 12, 5, 0, TAU, 'y'); }
    if (O === 'hoodie' || O === 'track') { use(M.cloth, K, O === 'track' ? trim : mix(deep, W, 0.2)); m.torus(s * 0.069, 0.105, 0, 0.043, 0.011, 12, 5, 0, TAU, 'y'); }
    if (O === 'varsity') { use(M.cloth, K, jeanLight); m.torus(s * 0.069, 0.105, 0, 0.046, 0.012, 12, 5, 0, TAU, 'y'); }
    if (O === 'track') { // a stripe down each arm and leg
      tube(M.cloth, [[[s * 0.150, 1.085, 0], 0.010, trim, U], [[s * 0.172, 1.01, 0], 0.011, trim, U], [[s * 0.185, 0.95, 0], 0.010, trim, U, F, 0.35]], 6); tube(M.cloth, [[[s * 0.189, 0.92, 0], 0.010, trim, U, F, 0.6], [[s * 0.200, 0.81, 0.008], 0.009, trim, F]], 6);
      tube(M.cloth, [[[s * 0.126, 0.75, 0], 0.013, trim, T], [[s * 0.131, 0.60, 0.003], 0.012, trim, T], [[s * 0.127, 0.45, 0.005], 0.011, trim, T, K, 0.4]], 6); tube(M.cloth, [[[s * 0.123, 0.43, 0.005], 0.011, trim, T, K, 0.6], [[s * 0.126, 0.28, -0.008], 0.011, trim, K], [[s * 0.112, 0.13, 0], 0.010, trim, K]], 6);
    }
    if (O === 'street') { use(M.cloth, U, main); m.ball(s * 0.142, 0.995, 0, 0.056, 0.050, 0.054, 11, 7); use(M.cloth, T, mix(accent, C.plum, 0.32)); m.ball(s * 0.128, 0.575, 0.004, 0.018, 0.045, 0.040, 9, 6); m.color(mix(accent, W, 0.3)); m.ball(s * 0.138, 0.605, 0.004, 0.013, 0.012, 0.038, 8, 4); }
    if (O === 'disco') tube(M.glitter, [[[s * 0.067, 0.42, 0.005], 0.050, main, T, K, 0.6], [[s * 0.069, 0.28, 0], 0.060, main, K], [[s * 0.073, 0.14, 0.004], 0.082, mix(main, trim, 0.5), K], [[s * 0.076, 0.062, 0.008], 0.098, trim, K], [[s * 0.076, 0.058, 0.008], 0.060, trim, K]], 16);
    if (O === 'kimono') tube(M.cloth, [[[s * 0.140, 1.00, 0], 0.042, main, U, F, 0.1, 0.040], [[s * 0.162, 0.90, -0.012], 0.044, main, U, F, 0.8, 0.075], [[s * 0.180, 0.80, -0.016], 0.046, main, F, F, 0, 0.095], [[s * 0.184, 0.772, -0.016], 0.044, accent, F, F, 0, 0.092]], 12);
  }

  // ------------------------------------------------------------ clothes
  const SKIRTS = [];
  const skirt = (rows, seg, mat, ruffle = 0, folds = 8) => { // rows: [y, r, col, swing 0..1]
    SKIRTS.push({ rows, ruffle, folds }); const first = m.count;
    m.set({ mat, tint: 0 }); m.loft(rows.map(([y, r, col, w]) => ({ p: [0, y, 0], rx: r, rz: r * 0.94, col, bone: B.hips, bone2: B.skirt, weight: w })), seg,
      { flat: true, capA: false, capB: false, open: true, wave: ruffle ? (k, th) => { const t = k / (rows.length - 1); return [1 + Math.cos(th * folds) * ruffle * t, Math.cos(th * folds) * ruffle * 0.10 * t]; } : null });
    if (!ruffle) return; // a little shade in the valleys of each fold, so ruffles read from far away
    for (let k = first; k < m.count; k++) { const th = Math.atan2(m.p[k * 3], m.p[k * 3 + 2] / 0.94), d = Math.max(0, -Math.cos(th * folds)) * Math.min(0.16, ruffle * 1.5); for (let c = 0; c < 3; c++) m.c[k * 4 + c] *= 1 - d * (c === 1 ? 1.25 : 1); }
  };
  const sash = (y, r, col) => { use(M.gloss, B.spine, col); m.torus(0, y, 0, r, 0.014, 18, 6, 0, TAU, 'y'); };
  const collar = (col) => { for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; use(M.cloth, B.chest, col); m.ball(Math.sin(a) * 0.056, 1.142, Math.cos(a) * 0.048, 0.021, 0.014, 0.021, 7, 5); } };
  const bow = (x, y, z, s, col, bone, mat = M.cloth) => { const dk = mix(col, C.plum, 0.16); use(mat, bone, col); for (const q of [-1, 1]) { m.ball(x + q * s * 0.58, y + s * 0.1, z, s * 0.52, s * 0.38, s * 0.24, 10, 7, (cp, nx) => mix(dk, col, 0.35 + 0.65 * Math.abs(nx))); m.color(dk); m.tube([[x + q * s * 0.1, y, z], [x + q * s * 0.3, y - s * 0.5, z + s * 0.05], [x + q * s * 0.42, y - s * 0.95, z]], s * 0.11, 6, s * 0.18); } m.color(mix(col, W, 0.4)); m.ball(x, y + s * 0.05, z + s * 0.08, s * 0.19, s * 0.21, s * 0.18, 8, 6); };
  function shell(rows) { tube(M.cloth, rows.map(([y, rx, rz, c]) => [[0, y, 0], rx, c, y < 0.85 ? B.hips : y < 0.99 ? B.spine : B.chest, y < 0.85 ? B.spine : y < 0.99 ? B.spine : B.chest, y < 0.85 ? 0.6 : 0, rz]), 18); }
  const heartShape = (r) => heartOutline(r, 20);
  const heart = (x, y, z, s, col, bone) => { use(M.gloss, bone, col); for (const e of [-1, 1]) m.ball(x + e * s * 0.45, y + s * 0.25, z, s * 0.58, s * 0.58, s * 0.4, 8, 6); tube(M.gloss, [[[x, y + s * 0.15, z], s * 0.95, col, bone, bone, 0, s * 0.35], [[x, y - s * 0.95, z], s * 0.08, col, bone, bone, 0, s * 0.1]], 8); };
  const blossom = (x, y, z, yaw, s, col, bone, bone2 = bone, weight = 0) => { m.set({ mat: M.cloth, bone, bone2, weight, tint: 0 }); m.color(col); for (let p = 0; p < 5; p++) { const b = p / 5 * TAU; m.ball(x + Math.cos(b) * Math.cos(yaw) * s * 0.7, y + Math.sin(b) * s * 0.7, z - Math.cos(b) * Math.sin(yaw) * s * 0.7, s * 0.52, s * 0.52, s * 0.4, 6, 4); } m.color(C.gold); m.ball(x + Math.sin(yaw) * s * 0.35, y, z + Math.cos(yaw) * s * 0.35, s * 0.4, s * 0.4, s * 0.4, 6, 4); };
  /** a print of little shapes over the clothes, fitted to whatever skirt or top is underneath */
  function decorate() {
    const kind = look.print; if (!kind || kind === 'plain') return;
    const ink = [accent, trim, C.butter, C.mint];
    const stamp = (k, x, y, z, a, bone, bone2, weight) => {
      const s = 0.021, col = kind === 'rainbow' ? [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac][k % 6] : mix(ink[0], W, 0.15);
      m.set({ mat: M.cloth, bone, bone2, weight, tint: 0 }); m.color(col);
      if (kind === 'flowers') return blossom(x, y, z, a, s, k & 1 ? ink[1] : ink[0], bone, bone2, weight);
      const cs = Math.cos(a), sn = Math.sin(a), bit = (u, v, r, h = r) => m.ball(x + cs * u, y + v, z - sn * u, r, h, r * 0.8, 6, 4); // u runs along the cloth
      if (kind === 'hearts') { m.color(k & 1 ? C.rose : col); for (const e of [1, -1]) bit(e * s * 0.42, s * 0.3, s * 0.55); bit(0, -s * 0.25, s * 0.6, s * 0.75); return; }
      if (kind === 'clouds') { m.color(W); bit(0, s * 0.2, s * 0.7); for (const e of [1, -1]) bit(e * s * 0.8, 0, s * 0.5); return; }
      if (kind === 'butterflies') { m.color(k & 1 ? ink[1] : col); for (const e of [1, -1]) { bit(e * s * 0.62, s * 0.38, s * 0.55); bit(e * s * 0.48, -s * 0.42, s * 0.4); } m.color(C.plum); bit(0, 0, s * 0.2, s * 0.8); return; }
      if (kind === 'stars') { const o = starOutline(s * 1.2); m.push(x, y, z, a); m.color(k & 1 ? C.gold : col); m.extrude(o, 0.006, 0, 0, 0); m.pop(); return; }
      m.ball(x + Math.sin(a) * 0.002, y, z + Math.cos(a) * 0.002, s * 0.72, s * 0.72, s * 0.72, 7, 5);
    };
    const hem = SKIRTS.length ? SKIRTS.reduce((u, v) => (v.rows[v.rows.length - 1][1] > u.rows[u.rows.length - 1][1] ? v : u)) : null;
    const n = fine ? 20 : 10;
    if (hem) for (let k = 0; k < n; k++) {
      const rows = hem.rows, top = rows[0][0], bot = rows[rows.length - 1][0], a = k * 2.39996, y = bot + (top - bot) * (0.08 + ((k * 0.381 + 0.17 * (k % 3)) % 1) * 0.60);
      let i = 1; while (i < rows.length - 1 && rows[i][0] > y) i++;
      const [y0, r0, , w0] = rows[i - 1], [y1, r1, , w1] = rows[i], t = clamp((y0 - y) / (y0 - y1 || 1), 0, 1), r = (r0 + (r1 - r0) * t) * (1 + Math.cos(a * hem.folds) * hem.ruffle * 0.6) + 0.004;
      stamp(k, Math.sin(a) * r, y, Math.cos(a) * r * 0.94, a, B.hips, B.skirt, w0 + (w1 - w0) * t);
    }
    const chest = { skater: [0.096, 0.088], space: [0.098, 0.090], knight: [0.096, 0.090], coat: [0.098, 0.096], rain: [0.096, 0.094], football: [0.084, 0.084], explore: [0.088, 0.088], hoodie: [0.099, 0.095], varsity: [0.099, 0.095], denim: [0.090, 0.088], track: [0.091, 0.089], street: [0.103, 0.099] }[O] || [0.076, 0.070];
    const spots = [[-0.045, 1.06], [0.048, 0.99], [-0.030, 0.955], [0.035, 1.075], [0.0, 1.0]];
    for (let k = 0; k < (hem ? 3 : 5); k++) { const [x, y] = spots[k]; stamp(k + 1, x, y, chest[0] - x * x * 4, x * 6, B.chest, B.chest, 0); }
    if (!hem) for (let k = 0; k < 5; k++) { const [x, y] = spots[k]; stamp(k + 2, -x, y, -chest[1] + x * x * 4, Math.PI - x * 6, B.chest, B.chest, 0); }
  }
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
  } else if (O === 'dungarees') {
    shell([[0.79, 0.116, 0.092, main], [0.86, 0.094, 0.078, main], [0.93, 0.090, 0.074, main]]);
    use(M.cloth, B.chest, main); m.ball(0, 0.985, 0.064, 0.064, 0.066, 0.018, 12, 8); m.ball(0, 0.975, -0.060, 0.050, 0.050, 0.018, 9, 6);
    for (const s of [1, -1]) { use(M.cloth, B.chest, main); m.tube([[s * 0.046, 1.02, 0.080], [s * 0.056, 1.095, 0.066], [s * 0.052, 1.14, 0.004], [s * 0.048, 1.09, -0.066], [s * 0.030, 0.985, -0.078]], 0.014, 6); use(M.gloss, B.chest, C.gold); m.ball(s * 0.046, 1.022, 0.090, 0.015, 0.015, 0.009, 8, 5); }
    use(M.cloth, B.chest, mix(main, C.plum, 0.18)); m.ball(0, 0.975, 0.082, 0.032, 0.026, 0.006, 8, 5); heart(0, 0.982, 0.090, 0.018, accent, B.chest);
    for (const s of [1, -1]) { use(M.cloth, s > 0 ? B.shinL : B.shinR, mix(main, W, 0.4)); m.torus(s * 0.069, 0.105, 0, 0.047, 0.013, 12, 5, 0, TAU, 'y'); }
  } else if (O === 'football') {
    shell([[0.82, 0.114, 0.092, main], [0.90, 0.096, 0.080, main], [0.975, 0.098, 0.078, main], [0.978, 0.099, 0.079, trim], [1.025, 0.104, 0.082, trim], [1.028, 0.104, 0.082, main], [1.09, 0.106, 0.075, main], [1.135, 0.076, 0.060, main]]);
    use(M.cloth, B.chest, trim); m.torus(0, 1.14, 0, 0.052, 0.012, 16, 6, 0, TAU, 'y');
    use(M.cloth, B.chest, W); m.extrude(starOutline(0.024), 0.012, 0.040, 1.065, 0.086); m.extrude(starOutline(0.052), 0.012, 0, 1.02, -0.086);
    for (const s of [1, -1]) tube(M.cloth, [[[s * 0.056, 0.80, 0], 0.070, trim, s > 0 ? B.legL : B.legR, B.hips, 0.4], [[s * 0.063, 0.66, 0.002], 0.068, trim, s > 0 ? B.legL : B.legR], [[s * 0.065, 0.585, 0.004], 0.070, trim, s > 0 ? B.legL : B.legR], [[s * 0.065, 0.565, 0.004], 0.071, accent, s > 0 ? B.legL : B.legR]], 12);
  } else if (O === 'space') {
    shell([[0.79, 0.122, 0.100, suit], [0.86, 0.108, 0.090, suit], [0.93, 0.108, 0.090, suit], [1.03, 0.122, 0.096, suit], [1.10, 0.116, 0.086, suit], [1.135, 0.084, 0.068, suit]]);
    use(M.gloss, B.chest, main); m.torus(0, 1.145, 0, 0.074, 0.022, 20, 7, 0, TAU, 'y'); use(M.gloss, B.spine, main); m.torus(0, 0.865, 0, 0.112, 0.016, 20, 6, 0, TAU, 'y');
    use(M.cloth, B.chest, steel); m.ball(0, 1.015, 0.090, 0.056, 0.042, 0.014, 10, 7); for (let k = -1; k <= 1; k++) { use(M.glow, B.chest, [C.rose, C.butter, C.mint][k + 1]); m.ball(k * 0.028, 1.012, 0.106, 0.011, 0.011, 0.007, 7, 5); }
    use(M.cloth, B.chest, steel); m.ball(0, 1.02, -0.125, 0.088, 0.105, 0.050, 12, 8); for (const s of [1, -1]) { use(M.gloss, B.chest, main); m.ball(s * 0.045, 1.02, -0.172, 0.026, 0.060, 0.022, 8, 6); }
    for (const s of [1, -1]) { use(M.gloss, s > 0 ? B.shinL : B.shinR, main); m.torus(s * 0.067, 0.42, 0.004, 0.062, 0.013, 14, 5, 0, TAU, 'y'); }
  } else if (O === 'rain') {
    shell([[0.83, 0.122, 0.100, main], [0.92, 0.104, 0.088, main], [1.03, 0.116, 0.092, main], [1.10, 0.112, 0.082, main], [1.135, 0.080, 0.064, main]]);
    skirt([[0.87, 0.102, main, 0], [0.76, 0.160, main, 0.3], [0.60, 0.215, main, 0.75], [0.555, 0.228, main, 0.9], [0.552, 0.230, accent, 0.9], [0.535, 0.233, accent, 0.9]], 30, M.gloss, 0.02, 6);
    use(M.gloss, B.chest, main); m.ball(0, 1.085, -0.100, 0.092, 0.082, 0.052, 12, 8); m.torus(0, 1.138, -0.006, 0.064, 0.022, 18, 6, 0, TAU, 'y');
    for (let k = 0; k < 4; k++) { use(M.gloss, k < 3 ? B.chest : B.spine, accent); m.ball(0, 1.085 - k * 0.062, 0.096 - (k > 1 ? 0.002 : 0), 0.015, 0.015, 0.010, 7, 5); }
    for (const s of [1, -1]) { use(M.cloth, B.hips, mix(main, C.plum, 0.2)); m.ball(s * 0.090, 0.75, 0.125, 0.040, 0.008, 0.014, 8, 4); }
  } else if (O === 'knight') {
    shell([[0.82, 0.114, 0.094, steel], [0.92, 0.096, 0.082, steel], [1.03, 0.108, 0.086, steel], [1.10, 0.108, 0.078, steel], [1.135, 0.078, 0.062, steel]]);
    skirt([[0.87, 0.095, steel, 0], [0.76, 0.150, steel, 0.3], [0.66, 0.175, steel, 0.6], [0.645, 0.180, C.gold, 0.7]], 28, M.cloth, 0.05, 12);
    skirt([[1.00, 0.110, main, 0], [0.87, 0.112, main, 0], [0.76, 0.166, main, 0.3], [0.60, 0.205, main, 0.7], [0.585, 0.21, C.gold, 0.75], [0.565, 0.213, C.gold, 0.75]], 32, M.cloth, 0.03, 4);
    use(M.cloth, B.chest, main); m.ball(0, 1.02, 0.056, 0.084, 0.095, 0.036, 12, 8); m.ball(0, 1.02, -0.050, 0.080, 0.095, 0.036, 10, 7);
    sash(0.885, 0.110, leather); use(M.gloss, B.spine, C.gold); m.ball(0, 0.885, 0.118, 0.022, 0.022, 0.012, 8, 5); use(M.gloss, B.chest, C.gold); m.extrude(starOutline(0.042), 0.016, 0, 1.025, 0.098);
    m.torus(0, 1.14, 0, 0.056, 0.014, 16, 6, 0, TAU, 'y');
  } else if (O === 'festive') { // sari-inspired: a long pleated skirt, a full blouse and a drape over one shoulder
    skirt([[0.89, 0.084, main, 0], [0.76, 0.150, main, 0.15], [0.50, 0.215, main, 0.6], [0.22, 0.265, main, 0.9], [0.14, 0.278, C.gold, 1], [0.075, 0.288, accent, 1], [0.055, 0.290, C.gold, 1]], 48, M.cloth, 0.05, 16);
    const drape = mix(trim, main, 0.25);
    tube(M.cloth, [[[-0.070, 0.84, 0.070], 0.040, drape, B.hips, B.spine, 0.5, 0.016], [[-0.020, 0.93, 0.082], 0.048, drape, B.spine, B.chest, 0.5, 0.014], [[0.040, 1.03, 0.090], 0.046, drape, B.chest, B.chest, 0, 0.014], [[0.082, 1.12, 0.050], 0.040, drape, B.chest, B.chest, 0, 0.014], [[0.084, 1.14, -0.030], 0.044, drape, B.chest, B.chest, 0, 0.014], [[0.070, 1.03, -0.095], 0.055, drape, B.chest, B.chest, 0, 0.012], [[0.062, 0.90, -0.105], 0.064, drape, B.spine, B.spine, 0, 0.012], [[0.058, 0.70, -0.170], 0.076, drape, B.hips, B.skirt, 0.5, 0.010], [[0.056, 0.52, -0.215], 0.084, drape, B.hips, B.skirt, 0.9, 0.010], [[0.056, 0.49, -0.220], 0.085, C.gold, B.hips, B.skirt, 0.9, 0.010]], 12);
    use(M.gloss, B.chest, C.gold); m.tube([[-0.096, 0.855, 0.072], [-0.060, 0.935, 0.092], [-0.002, 1.035, 0.100], [0.046, 1.12, 0.070], [0.050, 1.155, 0.002]], 0.008, 6);
    sash(0.885, 0.084, C.gold); collar(C.gold); use(M.gloss, B.chest, accent); m.ball(0.084, 1.135, 0.050, 0.020, 0.020, 0.012, 8, 6);
    for (const s of [1, -1]) for (let k = 0; k < 3; k++) { use(M.gloss, s > 0 ? B.foreL : B.foreR, k === 1 ? accent : C.gold); m.torus(s * 0.173, 0.782 + k * 0.014, 0.008, 0.029, 0.005, 10, 4, 0, TAU, 'y'); }
  } else if (O === 'kimono') { // kimono-inspired: a long straight robe, left side crossed over right, and a wide sash with a bow behind
    shell([[0.83, 0.114, 0.094, main], [0.92, 0.096, 0.082, main], [1.03, 0.108, 0.086, main], [1.10, 0.106, 0.076, main], [1.135, 0.074, 0.060, main]]);
    skirt([[0.87, 0.096, main, 0], [0.72, 0.140, main, 0.2], [0.45, 0.158, main, 0.6], [0.20, 0.172, main, 0.9], [0.09, 0.184, main, 1], [0.085, 0.186, trim, 1], [0.045, 0.19, trim, 1]], 32, M.cloth);
    use(M.cloth, B.chest, trim); m.tube([[-0.046, 1.150, 0.030], [-0.030, 1.095, 0.074], [0.004, 1.040, 0.084]], 0.012, 6); // the under side stops where the top one crosses it
    m.tube([[0.046, 1.150, 0.042], [0.030, 1.090, 0.090], [-0.010, 1.010, 0.096], [-0.058, 0.940, 0.080]], 0.015, 6);
    tube(M.cloth, [[[0, 0.855, 0], 0.106, accent, B.spine, B.spine, 0, 0.090], [[0, 0.87, 0], 0.112, accent, B.spine, B.spine, 0, 0.096], [[0, 0.95, 0], 0.106, accent, B.spine, B.chest, 0.5, 0.090], [[0, 0.962, 0], 0.098, accent, B.chest, B.chest, 0, 0.082]], 18);
    use(M.gloss, B.spine, main); m.torus(0, 0.908, 0, 0.108, 0.009, 22, 5, 0, TAU, 'y'); bow(0, 0.915, -0.115, 0.135, mix(accent, C.plum, 0.12), B.spine);
    if (fine) for (let k = 0; k < 7; k++) { const a = k * 2.4, y = 0.2 + (k * 0.618 % 1) * 0.5, r = 0.140 + (0.72 - y) * 0.075; blossom(Math.sin(a) * r, y, Math.cos(a) * r * 0.94, a, 0.020, trim, B.hips, B.skirt, clamp(1.15 - y * 1.2, 0, 1)); }
  } else if (O === 'coat') {
    const fur = mix(W, trim, 0.3);
    shell([[0.83, 0.124, 0.102, main], [0.92, 0.106, 0.090, main], [1.03, 0.118, 0.094, main], [1.10, 0.114, 0.084, main], [1.135, 0.080, 0.064, main]]);
    skirt([[0.87, 0.104, main, 0], [0.74, 0.168, main, 0.35], [0.56, 0.224, main, 0.8], [0.50, 0.238, main, 0.9]], 32, M.cloth, 0.025, 8);
    for (let k = 0; k < 22; k++) { const a = k / 22 * TAU; m.set({ mat: M.cloth, bone: B.hips, bone2: B.skirt, weight: 0.9 }); m.color(fur); m.ball(Math.sin(a) * 0.238, 0.50, Math.cos(a) * 0.224, 0.040, 0.030, 0.040, 7, 5); }
    for (let k = 0; k < 11; k++) { const a = k / 11 * TAU; use(M.cloth, B.chest, fur); m.ball(Math.sin(a) * 0.072, 1.14, Math.cos(a) * 0.062, 0.034, 0.030, 0.034, 8, 6); }
    sash(0.885, 0.108, accent); for (let k = 0; k < 3; k++) { use(M.gloss, B.chest, leather); m.ball(0, 1.07 - k * 0.058, 0.098, 0.030, 0.009, 0.008, 8, 4); use(M.gloss, B.chest, C.gold); m.ball(0.030, 1.07 - k * 0.058, 0.098, 0.009, 0.009, 0.009, 6, 4); }
  }
  else if (O === 'hoodie') {
    const dk = mix(main, C.plum, 0.12);
    shell([[0.785, 0.112, 0.092, trim], [0.82, 0.122, 0.102, trim], [0.823, 0.128, 0.106, main], [0.92, 0.120, 0.098, main], [1.03, 0.123, 0.097, main], [1.10, 0.116, 0.085, main], [1.135, 0.080, 0.064, main]]);
    use(M.cloth, B.chest, dk); m.ball(0, 1.090, -0.098, 0.098, 0.084, 0.054, 13, 9); m.color(main); m.torus(0, 1.138, -0.008, 0.068, 0.026, 20, 7, 0, TAU, 'y');
    use(M.cloth, B.spine, dk); m.ball(0, 0.885, 0.096, 0.066, 0.036, 0.014, 12, 7);
    for (const s of [1, -1]) { use(M.cloth, B.chest, W); m.tube([[s * 0.024, 1.125, 0.080], [s * 0.028, 1.07, 0.098], [s * 0.026, 1.015, 0.103]], 0.0055, 5); m.ball(s * 0.026, 1.008, 0.103, 0.009, 0.012, 0.009, 6, 4); }
    heart(0, 0.975, 0.102, 0.020, accent, B.chest);
  } else if (O === 'varsity') {
    shell([[0.80, 0.114, 0.094, trim], [0.835, 0.122, 0.102, trim], [0.838, 0.126, 0.105, main], [0.93, 0.116, 0.095, main], [1.03, 0.122, 0.097, main], [1.10, 0.115, 0.085, main], [1.135, 0.080, 0.064, main]]);
    use(M.cloth, B.hips, W); m.torus(0, 0.818, 0, 0.119, 0.006, 22, 5, 0, TAU, 'y'); use(M.cloth, B.chest, trim); m.torus(0, 1.140, 0, 0.066, 0.017, 20, 6, 0, TAU, 'y'); m.color(W); m.torus(0, 1.148, 0, 0.069, 0.006, 20, 5, 0, TAU, 'y');
    for (let k = 0; k < 5; k++) { use(M.gloss, k < 3 ? B.chest : B.spine, W); m.ball(0, 1.085 - k * 0.056, 0.089 + Math.sin(k * 0.8) * 0.010, 0.010, 0.010, 0.008, 7, 5); }
    use(M.cloth, B.chest, W); m.extrude(starOutline(0.036), 0.014, 0.055, 1.040, 0.090); m.color(accent); m.extrude(starOutline(0.024), 0.014, 0.055, 1.040, 0.095); m.color(W); m.push(0, 1.0, -0.092, Math.PI); m.extrude(heartShape(0.055), 0.014, 0, 0, 0); m.pop();
  } else if (O === 'denim') {
    skirt([[0.87, 0.090, main, 0], [0.80, 0.140, main, 0.25], [0.68, 0.225, main, 0.7], [0.60, 0.262, main, 0.88], [0.597, 0.265, trim, 0.88], [0.575, 0.272, trim, 0.9]], 44, M.cloth, 0.08, 10);
    shell([[0.875, 0.096, 0.080, jeanLight], [0.90, 0.100, 0.084, jeanLight], [0.903, 0.103, 0.086, jean], [1.03, 0.113, 0.090, jean], [1.10, 0.111, 0.080, jean], [1.135, 0.078, 0.062, jean]]);
    use(M.cloth, B.chest, trim); m.ball(0, 1.02, 0.064, 0.034, 0.110, 0.030, 10, 8); for (const s of [1, -1]) { use(M.cloth, B.chest, jeanLight); m.ball(s * 0.048, 1.135, 0.046, 0.034, 0.012, 0.030, 9, 5); m.ball(s * 0.066, 1.045, 0.076, 0.024, 0.008, 0.012, 8, 4); use(M.gloss, B.chest, C.gold); m.ball(s * 0.066, 1.040, 0.088, 0.007, 0.007, 0.006, 6, 4); }
    blossom(-0.070, 1.085, 0.074, -0.5, 0.017, accent, B.chest);
  } else if (O === 'track') {
    shell([[0.80, 0.112, 0.092, trim], [0.83, 0.118, 0.098, trim], [0.833, 0.121, 0.101, main], [0.93, 0.106, 0.087, main], [1.03, 0.114, 0.090, main], [1.10, 0.111, 0.080, main], [1.135, 0.078, 0.062, main]]);
    use(M.cloth, B.chest, trim); m.torus(0, 1.143, 0, 0.060, 0.020, 18, 6, 0, TAU, 'y'); tube(M.gloss, [[[0, 1.13, 0.068], 0.007, W, B.chest], [[0, 1.03, 0.091], 0.007, W, B.chest], [[0, 0.93, 0.089], 0.007, W, B.spine], [[0, 0.835, 0.102], 0.007, W, B.hips, B.spine, 0.6]], 6);
    use(M.gloss, B.chest, C.gold); m.ball(0, 1.100, 0.086, 0.007, 0.014, 0.006, 6, 4); use(M.cloth, B.chest, accent); m.extrude(starOutline(0.026), 0.012, 0.055, 1.045, 0.080); m.push(0, 1.02, -0.086, Math.PI); m.extrude(starOutline(0.050), 0.012, 0, 0, 0); m.pop();
  } else if (O === 'street') {
    shell([[0.735, 0.156, 0.126, trim], [0.752, 0.157, 0.127, trim], [0.755, 0.157, 0.127, main], [0.83, 0.142, 0.115, main], [0.89, 0.126, 0.104, main], [0.95, 0.120, 0.098, main], [1.04, 0.124, 0.098, main], [1.10, 0.118, 0.086, main], [1.135, 0.080, 0.064, main]]);
    use(M.cloth, B.chest, trim); m.torus(0, 1.140, 0, 0.066, 0.013, 18, 6, 0, TAU, 'y'); m.color(accent); m.extrude(starOutline(0.056), 0.012, 0, 1.005, 0.094); m.color(W); m.extrude(starOutline(0.034), 0.014, 0, 1.005, 0.098);
  } else if (O === 'disco') {
    sash(0.885, 0.088, C.gold); use(M.gloss, B.spine, C.gold); m.extrude(starOutline(0.040), 0.016, 0, 0.885, 0.080);
    for (const s of [1, -1]) { use(M.cloth, B.chest, trim); m.ball(s * 0.044, 1.128, 0.050, 0.042, 0.012, 0.032, 10, 5); use(M.glitter, s > 0 ? B.foreL : B.foreR, trim); m.torus(s * 0.173, 0.785, 0.008, 0.035, 0.014, 14, 6, 0, TAU, 'y'); }
    for (let k = 0; k < 9; k++) { const a = -1.2 + k * 0.3; use(M.gloss, B.chest, [C.rose, C.butter, C.sky][k % 3]); m.ball(Math.sin(a) * 0.088, 1.050 - Math.cos(a) * 0.030, Math.cos(a) * 0.072, 0.010, 0.010, 0.008, 6, 4); }
  }
  decorate();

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
    for (const s of [1, -1]) { use(M.skin, B.head, skin); m.ball(s * 0.186, HY - 0.03, -0.005, 0.022, 0.034, 0.024, 8, 6); if (H !== 'hijab') { use(M.gloss, B.head, accent); m.ball(s * 0.196, HY - 0.072, 0.004, 0.012, 0.012, 0.012, 7, 5); } }
  }

  // ------------------------------------------------------------ hair
  /** small tight coils scattered over the scalp */
  const coils = (n, rx, ry, rz, z0, size, keep) => { for (let k = 0; k < n; k++) { const y = 1 - (k + 0.5) / n * 1.8, r = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.39996, nx = Math.cos(a) * r, nz = Math.sin(a) * r; if (keep(nx, y, nz) && !(nz <= 0.05 && y > -0.45)) continue; m.set({ mat: M.hair, bone: B.head, bone2: B.head, weight: 0, tint: 0 }); m.color(k % 3 ? hair : mix(hair, W, 0.2)); const q2 = y < -0.55 ? 0.9 : 1; m.ball(nx * rx * q2, HY + 0.018 + y * ry, nz * rz * q2 + z0, size, size * 0.9, size, 6, 4); } };
  const hi = mix(hair, W, 0.26), lo = mix(hair, C.plum, 0.30), Hr = B.head;
  /** short paths get a rounded curve through their points, so locks fall in an arc instead of straight facets */
  const curve = (pts, w) => { const P = [], W2 = w ? [] : null, at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))]; for (let k = 0; k < pts.length - 1; k++) { P.push(pts[k]); P.push([0, 1, 2].map((c) => (9 * (at(k)[c] + at(k + 1)[c]) - at(k - 1)[c] - at(k + 2)[c]) / 16)); if (w) W2.push(w[k], (w[k] + w[k + 1]) / 2); } P.push(pts[pts.length - 1]); if (w) W2.push(w[w.length - 1]); return [P, W2]; };
  const lock = (path, r0, r1, c0 = hair, c1 = hi, w0 = null, seg = 7) => { const [pts, weights] = fine && path.length < 5 ? curve(path, w0) : [path, w0]; return tube(M.hair, pts.map((p, k) => {
    const t = k / (pts.length - 1), bulge = Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) * 0.35 + 0.65, w = weights ? weights[k] : 0; // w: 0 head, 1 hairA, 2 hairB
    return [p, (r0 + (r1 - r0) * t) * bulge, mix(c0, c1, t), w < 1 ? B.head : B.hairA, w < 1 ? B.hairA : B.hairB, w < 1 ? w : w - 1];
  }), seg); };
  if (H !== 'hijab') { // cap with a real hairline: front vertices tuck inside the forehead
    use(M.hair, Hr, hair); const first = m.count; m.ball(0, HY + 0.018, -0.012, 0.204, 0.208, 0.200, 28, 18, (cp) => mix(hair, hi, clamp(cp * 1.2 - 0.35, 0, 1) * (cp < 0.93 ? 1 : 0.4)));
    for (let k = first; k < m.count; k++) { const nx = m.p[k * 3] / 0.204, ny = (m.p[k * 3 + 1] - HY - 0.018) / 0.208, nz = (m.p[k * 3 + 2] + 0.012) / 0.2; const line = 0.50 - 1.25 * Math.pow(Math.abs(nx), 2.2); if (nz > 0.05 && ny < line) { const q = 0.86; m.p[k * 3] *= q; m.p[k * 3 + 1] = HY + (m.p[k * 3 + 1] - HY) * q; m.p[k * 3 + 2] *= q; } if (nz <= 0.05 && ny < -0.55) { m.p[k * 3] *= 0.86; m.p[k * 3 + 2] *= 0.9; } }
  }
  const fringe = (side = 1, n = 7) => { for (let k = 0; k < n; k++) { const t = k / (n - 1), x = (-0.135 + t * 0.27) * side, d = Math.abs(t - 0.35); lock([[0.045 * side, HY + 0.205, 0.045], [x * 0.75, HY + 0.172, 0.135], [x * 1.08, HY + 0.105, 0.172 - x * x * 1.6], [x * 1.22, HY + 0.040 - d * 0.055, 0.178 - x * x * 2.6]], 0.050, 0.030, hair, mix(hair, hi, 0.7), null, 8); } };
  const sideLocks = (len, r = 0.036) => { for (const s of [1, -1]) lock([[s * 0.12, HY + 0.14, 0.09], [s * 0.185, HY + 0.04, 0.085], [s * 0.198, HY - 0.08, 0.075], [s * 0.185, HY - len, 0.085]], r, 0.010, hair, hi); };
  const hair0 = m.count;
  if (H === 'waves' || H === 'halfup') {
    fringe(1); sideLocks(0.27, 0.042);
    // one soft S-wave that every lock shares, so from behind it reads as a flowing sheet and not as separate sticks
    for (let k = 0; k < 11; k++) { const a = -1.45 + k / 10 * 2.9, x = Math.sin(a) * 0.165, z = -Math.cos(a) * 0.150 - 0.012, pts = [[x * 0.7, HY + 0.10, z * 0.85]], wt = [0];
      for (let q = 1; q <= 8; q++) { const t = q / 8, flare = 1.10 + Math.sin(t * Math.PI) * 0.13 - t * t * 0.12, wave = Math.sin(t * TAU * 1.35 + k * 0.18) * 0.024 * Math.min(1, t * 2); pts.push([x * flare + Math.cos(a) * wave, HY + 0.10 - t * 0.71, z * flare - 0.035 * t + Math.sin(a) * wave]); wt.push(t * t * 0.6 + t * 1.4); }
      lock(pts, 0.074, 0.030, k & 1 ? hair : mix(hair, lo, 0.09), mix(hair, hi, 0.75), wt, 9); }
    if (H === 'halfup') { use(M.hair, Hr, hair); const cy = HY + 0.262, cz = -0.055; m.ball(0, cy, cz, 0.078, 0.070, 0.076, 14, 10); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; m.color(k & 1 ? hair : hi); m.ball(Math.cos(a) * 0.044, cy + 0.012 + (k % 2) * 0.012, cz + Math.sin(a) * 0.044, 0.040, 0.044, 0.040, 8, 6); } use(M.cloth, Hr, accent); m.torus(0, cy - 0.055, cz, 0.056, 0.016, 16, 6, 0, TAU, 'y'); }
  } else if (H === 'spacebuns') {
    fringe(1); sideLocks(0.24, 0.028);
    for (const s of [1, -1]) { const cx = s * 0.140, cy = HY + 0.222, cz = -0.020; use(M.hair, Hr, hair); m.ball(cx, cy, cz, 0.076, 0.072, 0.074, 14, 10); for (let k = 0; k < 11; k++) { const t = k / 10, a = t * TAU * 1.7, r = 0.064 * (1 - t * 0.85); m.color(k & 1 ? hair : hi); m.ball(cx + Math.cos(a) * r + s * t * 0.014, cy + 0.010 + t * 0.062, cz + Math.sin(a) * r, 0.030, 0.026, 0.030, 8, 6); } use(M.gloss, Hr, s > 0 ? accent : trim); m.torus(cx * 0.93, cy - 0.052, cz, 0.052, 0.013, 14, 5, 0, TAU, 'y'); }
    for (let k = 0; k < 7; k++) { const a = -1.3 + k / 6 * 2.6, x = Math.sin(a) * 0.180, z = -Math.cos(a) * 0.168 - 0.008; lock([[x * 0.8, HY + 0.08, z * 0.95], [x * 1.05, HY - 0.05, z * 1.08], [x * 0.95, HY - 0.155, z * 0.98]], 0.056, 0.018, k & 1 ? hair : mix(hair, lo, 0.2), hi, [0, 0.05, 0.15]); }
  } else if (H === 'mermaid') { // one big soft braid that comes forward over a shoulder, with flowers tucked in
    fringe(-1); sideLocks(0.22, 0.030); const N = 10;
    for (let k = 0; k < N; k++) { const t = k / (N - 1), x = 0.055 + 0.150 * Math.sin(Math.min(1, t * 1.7) * Math.PI / 2), y = HY - 0.04 - t * 0.56, z = -0.170 + 0.285 * Math.min(1, t * 1.55) - 0.02 * t, w = t * 1.7, r = 0.058 - Math.abs(t - 0.3) * 0.030;
      m.set({ mat: M.hair, bone: w < 1 ? Hr : B.hairA, bone2: w < 1 ? B.hairA : B.hairB, weight: w % 1, tint: 0 }); m.color(k & 1 ? hair : hi); for (const q of [-1, 1]) m.ball(x + q * r * 0.48, y + q * 0.010, z, r * 0.86, r * 0.92, r * 0.78, 10, 7);
      if (fine && k % 3 === 1) blossom(x + 0.030, y, z + r * 0.75, 0.2, 0.017, [accent, trim, C.butter][(k / 3 | 0) % 3], w < 1 ? Hr : B.hairA, w < 1 ? B.hairA : B.hairB, w % 1); }
    m.set({ mat: M.hair, bone: B.hairA, bone2: B.hairB, weight: 0.8 }); m.color(hi); m.ball(0.200, HY - 0.655, 0.098, 0.024, 0.050, 0.024, 9, 7); m.set({ mat: M.cloth }); m.color(accent); m.torus(0.202, HY - 0.612, 0.096, 0.024, 0.010, 12, 5, 0, TAU, 'y');
  } else if (H === 'crownbraid') {
    fringe(1, 6); sideLocks(0.21, 0.026);
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, x = Math.sin(a), z = Math.cos(a), y = HY + 0.140 - z * 0.020; use(M.hair, Hr, k & 1 ? hair : hi); for (const q of [-1, 1]) m.ball(x * (0.192 + q * 0.014), y + q * 0.017, z * (0.188 + q * 0.014) - 0.010, 0.034, 0.030, 0.034, 8, 6); }
    for (let k = 0; k < 5; k++) { const a = -0.9 + k * 0.45; blossom(Math.sin(a) * 0.222, HY + 0.140 - Math.cos(a) * 0.020, Math.cos(a) * 0.222 - 0.008, a, 0.017, [W, accent, C.butter][k % 3], Hr); }
    use(M.hair, Hr, hair); m.ball(0, HY - 0.060, -0.175, 0.086, 0.072, 0.056, 12, 8); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; m.color(k & 1 ? hair : hi); m.ball(Math.cos(a) * 0.050, HY - 0.060 + Math.sin(a) * 0.040, -0.205, 0.036, 0.034, 0.028, 8, 6); }
  } else if (H === 'pony') {
    fringe(-1); sideLocks(0.20, 0.026); use(M.cloth, Hr, accent); m.torus(0, HY + 0.17, -0.150, 0.046, 0.020, 14, 6, 0, TAU, 'y');
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, x = Math.cos(a) * 0.05, z = Math.sin(a) * 0.035; lock([[x * 0.4, HY + 0.15, -0.145], [x, HY + 0.25, -0.225 + z], [x * 1.5, HY + 0.17, -0.335 + z], [x * 1.8, HY - 0.02, -0.375 + z], [x * 1.7, HY - 0.22, -0.345 + z], [x * 0.6, HY - 0.42, -0.30 + z * 0.5]], 0.074, 0.014, k & 1 ? hair : mix(hair, lo, 0.22), hi, [0, 0.4, 0.8, 1.2, 1.7, 2], 9); }
  } else if (H === 'puffs') {
    for (const s of [1, -1]) { use(M.hair, Hr, hair); const cx = s * 0.175, cy = HY + 0.205, cz = -0.035; m.ball(cx, cy, cz, 0.112, 0.108, 0.108, 14, 10); for (let k = 0; k < 16; k++) { const y = 1 - (k + 0.5) / 8, r = Math.sqrt(1 - y * y), a = k * 2.4; m.color(k % 3 ? hair : hi); m.ball(cx + Math.cos(a) * r * 0.092, cy + y * 0.09, cz + Math.sin(a) * r * 0.09, 0.042, 0.040, 0.042, 8, 6); } use(M.gloss, Hr, accent); m.ball(s * 0.115, HY + 0.145, -0.010, 0.032, 0.032, 0.032, 9, 6); }
    coils(64, 0.205, 0.208, 0.200, -0.012, 0.030, (nx, ny, nz) => nz > 0.05 || ny < -0.45);
    for (let k = 0; k < 7; k++) { const a = -1.15 + k / 6 * 2.3; use(M.hair, Hr, k & 1 ? hair : hi); m.ball(Math.sin(a) * 0.168, HY + 0.125 - Math.abs(a) * 0.045, Math.cos(a) * 0.142, 0.030, 0.026, 0.026, 8, 6); }
  } else if (H === 'curls') {
    for (let k = 0; k < 46; k++) { const y = 1 - (k + 0.5) / 23 * 0.86, r = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.39996, nx = Math.cos(a) * r, nz = Math.sin(a) * r; if (nz > 0.28 && y < 0.62 - Math.abs(nx) * 0.75) continue; const swing = clamp((0.1 - y) * 0.7, 0, 0.6); m.set({ mat: M.hair, bone: Hr, bone2: B.hairA, weight: swing, tint: 0 }); m.color(k % 3 === 0 ? hi : k % 3 === 1 ? hair : mix(hair, lo, 0.35)); const s = 0.072 + (k % 4) * 0.007; m.ball(nx * 0.225, HY + 0.018 + y * 0.215, nz * 0.215 - 0.015, s, s * 0.94, s, 10, 7); }
    for (const s of [1, -1]) for (let k = 0; k < 4; k++) { m.set({ mat: M.hair, bone: Hr, bone2: B.hairA, weight: 0.2 + k * 0.2 }); m.color(k & 1 ? hair : hi); m.ball(s * (0.215 + (k & 1) * 0.02), HY - 0.05 - k * 0.062, -0.02 + (k & 1) * 0.025, 0.062 - k * 0.004, 0.058, 0.062, 9, 7); }
  } else if (H === 'braids') {
    fringe(1, 6); for (const s of [1, -1]) { for (let k = 0; k < 8; k++) { const t = k / 7, y = HY - 0.10 - t * 0.44, w = t * 1.8; m.set({ mat: M.hair, bone: w < 1 ? Hr : B.hairA, bone2: w < 1 ? B.hairA : B.hairB, weight: w % 1, tint: 0 }); m.color(k & 1 ? hair : hi); for (const q of [-1, 1]) m.ball(s * (0.178 + 0.030 * Math.sin(t * 2.6)) + q * 0.017, y + q * 0.008, 0.022 + t * 0.075, 0.036 - t * 0.010, 0.038, 0.034 - t * 0.008, 8, 6); } m.set({ bone: B.hairA, bone2: B.hairB, weight: 0.85 }); bowAt(s); }
    function bowAt(s) { const y = HY - 0.555, x = s * 0.200, z = 0.105, col = accent; m.set({ mat: M.cloth }); m.color(col); for (const q of [-1, 1]) m.ball(x + q * 0.030, y + 0.004, z, 0.030, 0.021, 0.014, 8, 6); m.color(W); m.ball(x, y, z + 0.006, 0.012, 0.013, 0.012, 7, 5); m.set({ mat: M.hair }); m.color(hi); m.ball(x, y - 0.040, z, 0.018, 0.034, 0.018, 8, 6); }
  } else if (H === 'bob') {
    fringe(-1, 6); for (let k = 0; k < 11; k++) { const a = -1.95 + k / 10 * 3.9, x = Math.sin(a) * 0.182, z = -Math.cos(a) * 0.165 - 0.004; lock([[x * 0.75, HY + 0.12, z * 0.8], [x * 1.10, HY + 0.0, z * 1.10], [x * 1.18, HY - 0.12, z * 1.18], [x * 1.0, HY - 0.215, z * 1.0]], 0.074, 0.030, k & 1 ? hair : mix(hair, lo, 0.25), hi, [0, 0.05, 0.15, 0.3]); }
  } else if (H === 'straight') {
    fringe(1, 7); sideLocks(0.33, 0.040);
    for (let k = 0; k < 11; k++) { const a = -1.5 + k / 10 * 3.0, x = Math.sin(a) * 0.175, z = -Math.cos(a) * 0.158 - 0.012; lock([[x * 0.6, HY + 0.13, z * 0.8], [x * 1.08, HY + 0.02, z * 1.12], [x * 1.12, HY - 0.16, z * 1.12 - 0.02], [x * 1.06, HY - 0.34, z - 0.04], [x * 1.00, HY - 0.52, z * 0.9 - 0.05], [x * 0.96, HY - 0.60, z * 0.85 - 0.05]], 0.070, 0.034, k & 1 ? hair : mix(hair, lo, 0.10), mix(hair, hi, 0.6), [0, 0.15, 0.6, 1.1, 1.6, 1.9], 9); }
  } else if (H === 'locs' || H === 'boxbraids') {
    const box = H === 'boxbraids', NL = box ? 28 : 24, thin = box ? 0.72 : 1;
    for (let k = 0; k < NL; k++) {
      const a = -2.2 + k / (NL - 1) * 4.4, sx = Math.sin(a), cz = -Math.cos(a), back = Math.abs(a) < 1.45, len = back ? (box ? 0.56 : 0.40) + (k % 3) * 0.04 : (box ? 0.42 : 0.27) + (k % 2) * 0.03;
      const pts = [[sx * 0.09, HY + 0.215, cz * 0.09 - 0.01], [sx * 0.19, HY + 0.135, cz * 0.18 - 0.012], [sx * 0.228, HY + 0.01, cz * 0.205 - 0.015], [sx * 0.232, HY - len * 0.5, cz * 0.20 - 0.02], [sx * 0.222, HY - len * 0.8, cz * 0.19 - 0.022], [sx * 0.215, HY - len, cz * 0.185 - 0.024]];
      tube(M.hair, pts.map((p, i) => { const w = [0, 0, 0.15, 0.6, 1.1, 1.5][i]; return [p, (i & 1 ? 0.031 : 0.027) * thin * (i === 5 ? 0.6 : 1), mix(k & 1 ? hair : mix(hair, lo, 0.3), hi, i / 9), w < 1 ? Hr : B.hairA, w < 1 ? B.hairA : B.hairB, w < 1 ? w : w - 1]; }), 6);
      if (box) { m.set({ mat: M.gloss, bone: B.hairA, bone2: B.hairB, weight: 0.5, tint: 0 }); m.color([accent, C.gold, trim][k % 3]); m.ball(...pts[5], 0.021, 0.024, 0.021, 7, 5); }
      if (fine && !box && k % 5 === 1) { m.set({ mat: M.gloss, bone: B.hairA, bone2: B.hairB, weight: 0.1, tint: 0 }); m.color(C.gold); m.torus(pts[4][0], pts[4][1], pts[4][2], 0.024, 0.010, 10, 5, 0, TAU, 'y'); }
    }
    for (let k = 0; k < 14; k++) { const a = k * 2.39996, r = 0.02 + (k / 14) * 0.11; use(M.hair, Hr, k & 1 ? hair : mix(hair, hi, 0.5)); m.ball(Math.cos(a) * r, HY + 0.228 - r * r * 1.6, Math.sin(a) * r - 0.02, 0.034, 0.022, 0.034, 8, 5); }
  } else if (H === 'afro') {
    const cy = HY + 0.075, cz = -0.045, R = 0.262;
    use(M.hair, Hr, hair); const first = m.count; m.ball(0, cy, cz, R, R * 0.95, R * 0.90, 24, 18);
    for (let k = first; k < m.count; k++) { const x = m.p[k * 3], y = m.p[k * 3 + 1], z = m.p[k * 3 + 2]; if (z > 0.06 && y < HY + 0.13 - x * x * 2.2) { m.p[k * 3] = x * 0.72; m.p[k * 3 + 2] = 0.06 + (z - 0.06) * 0.25; } } // open a round window for the face
    for (let k = 0; k < 120; k++) { const y = 1 - (k + 0.5) / 60, r = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.39996, x = Math.cos(a) * r * R, yy = cy + y * R * 0.95, z = cz + Math.sin(a) * r * R * 0.90; if (z > 0.05 && yy < HY + 0.17 - x * x * 2.2 || yy < HY - 0.13) continue; use(M.hair, Hr, k % 3 === 0 ? hi : k % 3 === 1 ? hair : mix(hair, lo, 0.3)); m.ball(x, yy, z, 0.043, 0.041, 0.043, 7, 5); }
  } else if (H === 'bantu') {
    coils(40, 0.204, 0.208, 0.200, -0.012, 0.022, (nx, ny, nz) => nz > 0.05 || ny < -0.4);
    for (const [ax, el] of [[0, 1.45], [1.15, 0.95], [-1.15, 0.95], [2.3, 0.75], [-2.3, 0.75], [Math.PI, 1.05], [1.75, 0.25], [-1.75, 0.25], [Math.PI, 0.20]]) {
      const c = Math.cos(el), dx = Math.sin(ax) * c, dy = Math.sin(el), dz = Math.cos(ax) * c;
      for (let j = 0; j < 4; j++) { const d = 1.02 + j * 0.13, r = 0.052 - j * 0.010; use(M.hair, Hr, j & 1 ? hi : hair); m.ball(dx * 0.205 * d, HY + 0.018 + dy * 0.208 * d, dz * 0.200 * d - 0.012, r, r * 0.82, r, 10, 7); }
    }
  } else if (H === 'cornrows') {
    for (let row = -3; row <= 3; row++) {
      const lane = row * 0.31;
      for (let k = 0; k < (fine ? 17 : 9); k++) { const t = k / (fine ? 16 : 8), ph = -0.93 + t * 3.55, cl = Math.cos(lane), x = Math.sin(lane) * 0.207, y = Math.cos(ph) * cl * 0.212, z = -Math.sin(ph) * cl * 0.204; use(M.hair, Hr, k & 1 ? hair : mix(hair, hi, 0.55)); m.ball(x, HY + 0.018 + y, z - 0.012, 0.022, 0.022, fine ? 0.026 : 0.040, 7, 5); }
      if (Math.abs(row) > 0) { const x = Math.sin(lane) * 0.19, pts = [[x, HY - 0.08, -0.15], [x * 1.1, HY - 0.17, -0.165], [x * 1.15, HY - 0.27, -0.160]]; lock(pts, 0.026, 0.018, hair, mix(hair, hi, 0.4), [0, 0.5, 1], 6); m.set({ mat: M.gloss, bone: B.hairA, bone2: B.hairA, weight: 0 }); m.color(row & 1 ? accent : C.gold); m.ball(x * 1.15, HY - 0.285, -0.160, 0.024, 0.022, 0.024, 8, 6); }
    }
  } else if (H === 'crop') {
    for (let k = 0; k < 9; k++) { const t = k / 8, x = -0.13 + t * 0.26; lock([[x * 0.5 - 0.02, HY + 0.222, -0.01], [x * 0.85, HY + 0.212, 0.095], [x + 0.025, HY + 0.155, 0.165 - x * x * 1.8], [x + 0.055, HY + 0.115, 0.172 - x * x * 2.4]], 0.040, 0.008, hair, hi, null, 7); }
    for (let k = 0; k < 8; k++) { const a = 0.9 + k / 7 * (TAU - 1.8), x = Math.sin(a) * 0.196, z = Math.cos(a) * 0.190 - 0.012; lock([[x * 0.35, HY + 0.228, z * 0.35], [x * 0.88, HY + 0.15, z * 0.92], [x * 1.03, HY + 0.02, z * 1.03]], 0.052, 0.014, hair, mix(hair, hi, 0.5), null, 7); }
    lock([[0.02, HY + 0.215, -0.02], [0.05, HY + 0.285, 0.01], [0.085, HY + 0.275, 0.07]], 0.030, 0.004, hair, hi, null, 7);
  } else if (H === 'hijab') { // a soft head covering: the cloth takes the outfit's colours, and no hair shows
    const veil = mix(main, trim, 0.22), shade = mix(veil, C.plum, 0.14), cy = HY + 0.006, rx = 0.213, ry = 0.224, rz = 0.205;
    // the face opening is an egg: broad at the forehead, narrower at the chin. Vertices inside it tuck into the head
    const open = (a) => { const c = Math.cos(a); return [Math.sin(a) * 0.158 * (1 + 0.10 * c), HY - 0.022 + c * 0.170]; };
    use(M.cloth, Hr, veil); const first = m.count; m.ball(0, cy, -0.010, rx, ry, rz, 40, 28, (cp, nx) => mix(shade, veil, clamp(0.80 + cp * 0.5 - Math.abs(Math.sin(nx * 6)) * 0.07, 0, 1)));
    for (let k = first; k < m.count; k++) { const x = m.p[k * 3], y = m.p[k * 3 + 1], z = m.p[k * 3 + 2], w = 0.158 * (1 + 0.10 * clamp((y - HY + 0.022) / 0.17, -1, 1)); if (z > 0.04 && (x / w) ** 2 + ((y - HY + 0.022) / 0.170) ** 2 < 1) { m.p[k * 3] = x * 0.78; m.p[k * 3 + 1] = HY + (y - HY) * 0.78; m.p[k * 3 + 2] = z * 0.76; } }
    const rim = []; for (let k = 0; k <= 40; k++) { const [x, y] = open(k / 40 * TAU), q2 = 1 - (x / rx) ** 2 - ((y - cy) / ry) ** 2; rim.push([x, y, Math.sqrt(Math.max(0.05, q2)) * rz - 0.012]); }
    use(M.cloth, Hr, mix(veil, W, 0.18)); m.tube(rim, 0.0135, 7);
    // the cloth falls softly down the back
    tube(M.cloth, [[[0, HY - 0.04, -0.125], 0.175, veil, Hr, Hr, 0, 0.080], [[0, 1.20, -0.115], 0.135, veil, Hr, B.chest, 0.5, 0.060], [[0, 1.10, -0.100], 0.150, veil, B.chest, B.chest, 0, 0.040], [[0, 0.99, -0.100], 0.100, shade, B.chest, B.chest, 0, 0.022], [[0, 0.93, -0.098], 0.020, shade, B.chest, B.chest, 0, 0.008]], 20);
    tube(M.cloth, [[[0, 1.255, -0.012], 0.135, veil, Hr, B.chest, 0.3, 0.120], [[0, 1.19, -0.004], 0.105, veil, B.chest, Hr, 0.4, 0.096], [[0, 1.13, -0.006], 0.142, veil, B.chest, B.chest, 0, 0.098], [[0, 1.085, -0.008], 0.170, veil, B.chest, B.chest, 0, 0.102], [[0, 1.040, -0.010], 0.150, shade, B.chest, B.chest, 0, 0.096]], 22, { capA: false });
    use(M.gloss, Hr, C.gold); m.ball(0.118, HY - 0.155, 0.098, 0.015, 0.015, 0.012, 8, 6);
  }

  // ------------------------------------------------------------ streaks: ribbons of colour down the hair, stronger at the tips
  const ST = STREAKS.find((x) => x.id === look.streak);
  if (ST && ST.id !== 'none' && H !== 'hijab') {
    const wheel = [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac], one = ST.color && hex(ST.color);
    for (let k = hair0; k < m.count; k++) {
      if (m.b[k * 5 + 3] !== M.hair) continue; const a = Math.atan2(m.p[k * 3], m.p[k * 3 + 2]), band = clamp((Math.cos(a * 6 + 0.9) - 0.15) * 2.4, 0, 1), tip = clamp((HY - 0.06 - m.p[k * 3 + 1]) / 0.30, 0, 1), w = Math.max(band * 0.85, tip * 0.9);
      const col = one || wheel[Math.floor((a / TAU + 0.5) * 11.99) % 6]; for (let c = 0; c < 3; c++) m.c[k * 4 + c] += (col[c] - m.c[k * 4 + c]) * w;
    }
  }

  // ------------------------------------------------------------ round the neck
  const NK = look.neck;
  if (NK && NK !== 'none') {
    const thick = ['hoodie', 'varsity', 'coat', 'rain', 'space', 'knight', 'track', 'street', 'skater', 'explore'].includes(O), rx = H === 'hijab' ? 0.178 : thick ? 0.116 : 0.096, rz = H === 'hijab' ? 0.120 : thick ? 0.108 : 0.092, back = H === 'hijab' ? 0.110 : 0.070;
    const ring = (a, drop, grow = 1) => [Math.sin(a) * rx * grow, 1.118 - (0.5 + 0.5 * Math.cos(a)) * drop, Math.cos(a) * (Math.cos(a) > 0 ? rz : back) * grow]; // a = 0 is the front, where it hangs lowest
    const loop = (drop, r, grow = 1) => { const pts = []; for (let k = 0; k <= 24; k++) pts.push(ring(k / 24 * TAU, drop, grow)); m.tube(pts, r, 5); }, front = ring(0, 0.075);
    if (NK === 'beads') for (let k = 0; k < 22; k++) { use(M.gloss, B.chest, [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac][k % 6]); m.ball(...ring(k / 22 * TAU, 0.070), 0.016, 0.016, 0.016, 7, 5); }
    if (NK === 'locket') { use(M.gloss, B.chest, C.gold); loop(0.075, 0.0055); heart(0, front[1] - 0.020, front[2] + 0.004, 0.026, C.rose, B.chest); }
    if (NK === 'scarf') { const wool = mix(accent, W, 0.15); for (let j = 0; j < 2; j++) { use(M.cloth, B.chest, j ? mix(wool, main, 0.35) : wool); const pts = []; for (let k = 0; k <= 20; k++) { const q = ring(k / 20 * TAU, 0.030, 0.93); pts.push([q[0], q[1] + 0.026 - j * 0.034, q[2]]); } m.tube(pts, 0.027, 8); } tube(M.cloth, [[[0.045, 1.075, rz + 0.008], 0.028, wool, B.chest, B.chest, 0, 0.016], [[0.055, 0.98, rz + 0.026], 0.032, wool, B.chest, B.chest, 0, 0.013], [[0.056, 0.90, rz + 0.022], 0.034, mix(wool, main, 0.35), B.chest, B.spine, 0.6, 0.012]], 10); }
    if (NK === 'bandana') { use(M.cloth, B.chest, accent); loop(0.030, 0.017); tube(M.cloth, [[[0, 1.100, rz * 0.96], 0.080, accent, B.chest, B.chest, 0, 0.012], [[0, 1.060, rz + 0.010], 0.052, accent, B.chest, B.chest, 0, 0.012], [[0, 1.015, rz + 0.014], 0.006, accent, B.chest, B.chest, 0, 0.006]], 12); for (const [x, y] of [[-0.030, 1.085], [0.030, 1.085], [0, 1.055]]) { use(M.cloth, B.chest, W); m.ball(x, y, rz + 0.017, 0.007, 0.007, 0.005, 6, 4); } }
    if (NK === 'garland') for (let k = 0; k < 13; k++) { const a = k / 13 * TAU, q = ring(a, 0.080, 1.03); blossom(...q, a, 0.026, [C.rose, C.butter, W, C.lilac][k % 4], B.chest); }
    if (NK === 'bowtie') bow(0, 1.105, rz + 0.006, 0.058, accent, B.chest);
    if (NK === 'medal') { for (const s of [1, -1]) { use(M.cloth, B.chest, s > 0 ? C.rose : C.sky); m.tube([[s * 0.060, 1.135, 0.010], [s * 0.045, 1.085, rz * 0.94], [s * 0.004, 0.990, rz + 0.012]], 0.010, 6); } use(M.gloss, B.chest, C.gold); m.ball(0, 0.965, rz + 0.016, 0.036, 0.036, 0.010, 16, 7); m.color(W); m.extrude(starOutline(0.024), 0.012, 0, 0.965, rz + 0.018); }
  }

  // ------------------------------------------------------------ extras
  const raise = (first, dy) => { for (let k = first; k < m.count; k++) m.p[k * 3 + 1] += dy; };
  const E = look.extra, big = { curls: 1.05, puffs: 1.05, afro: 1.24, hijab: 1.08, locs: 1.08, bantu: 1.06 }[H] ?? 1;
  if (E === 'bow') bow(H === 'pony' ? 0 : 0.115, HY + (H === 'pony' ? 0.21 : 0.205) * big, H === 'pony' ? -0.12 : 0.02, 0.115, main, Hr, M.glitter);
  if (E === 'flower') { const cs = [main, accent, trim, C.butter, C.blush]; for (let k = 0; k < 11; k++) { const a = k / 11 * TAU, r = 0.200 * big, x = Math.sin(a) * r, z = Math.cos(a) * r * 0.97 - 0.01, y = HY + 0.135 - Math.cos(a) * 0.012, c = cs[k % 5]; use(M.cloth, Hr, c); for (let q = 0; q < 5; q++) { const b = q / 5 * TAU; m.ball(x + Math.cos(b) * Math.cos(a) * 0.022, y + Math.sin(b) * 0.022, z - Math.cos(b) * Math.sin(a) * 0.022, 0.018, 0.018, 0.016, 6, 5); } use(M.gloss, Hr, C.gold); m.ball(x + Math.sin(a) * 0.014, y, z + Math.cos(a) * 0.014, 0.013, 0.013, 0.013, 6, 5); } }
  const lift = { afro: 0.105, hijab: 0.014, bantu: 0.03 }[H] ?? 0; // how far hats and ears ride up on tall hair
  if (E === 'ears') { const first = m.count; for (const s of [1, -1]) { tube(M.hair, [[[s * 0.105, HY + 0.155, 0.0], 0.062, hair, Hr, Hr, 0, 0.032], [[s * 0.125, HY + 0.225, 0.0], 0.042, hair, Hr, Hr, 0, 0.024], [[s * 0.140, HY + 0.290, 0.0], 0.006, hi, Hr, Hr, 0, 0.005]], 9); tube(M.cloth, [[[s * 0.107, HY + 0.170, 0.020], 0.038, C.blush, Hr, Hr, 0, 0.020], [[s * 0.124, HY + 0.222, 0.016], 0.024, C.blush, Hr, Hr, 0, 0.014], [[s * 0.137, HY + 0.265, 0.008], 0.004, C.blush, Hr, Hr, 0, 0.004]], 7); } raise(first, lift); }
  if (E === 'tiara') { const first = m.count; use(M.gloss, Hr, C.gold); const arc = []; for (let k = 0; k <= 14; k++) { const a = -1.35 + k / 14 * 2.7; arc.push([Math.sin(a) * 0.207 * big, HY + 0.135, Math.cos(a) * 0.200 * big - 0.01]); } m.tube(arc, 0.010, 6); for (let k = 0; k < 5; k++) { const a = -0.84 + k * 0.42, h = [0.030, 0.045, 0.075, 0.045, 0.030][k], x = Math.sin(a) * 0.207 * big, z = Math.cos(a) * 0.2 * big - 0.01; use(M.gloss, Hr, C.gold); m.tube([[x, HY + 0.13, z], [x, HY + 0.135 + h, z * 0.98]], 0.014, 6, 0.004); use(M.glitter, Hr, k === 2 ? main : trim); m.ball(x, HY + 0.145 + h, z, 0.017, 0.019, 0.017, 8, 6); } raise(first, lift * 0.7); }
  if (E === 'horn') { const rings = []; for (let k = 0; k <= 12; k++) { const t = k / 12; rings.push([[Math.sin(k * 1.9) * 0.005 * (1 - t), HY + 0.165 + t * 0.215, 0.105 + t * 0.075], 0.031 * (1 - t * 0.94) * (k & 1 ? 1.13 : 0.93), k & 1 ? C.gold : mix(C.gold, W, 0.6), Hr]); } tube(M.glitter, rings, 9); }
  const hatY = HY + 0.205 + lift + (H === 'curls' || H === 'locs' ? 0.03 : 0); // where a hat sits
  if (E === 'crown') { use(M.gloss, Hr, C.gold); m.torus(0, hatY + 0.012, -0.012, 0.098, 0.022, 24, 6, 0, TAU, 'y'); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, x = Math.sin(a) * 0.098, z = Math.cos(a) * 0.098 - 0.012; use(M.gloss, Hr, C.gold); m.tube([[x, hatY + 0.02, z], [x * 1.12, hatY + 0.105, z * 1.12 + 0.0015]], 0.028, 7, 0.004); use(M.glitter, Hr, k & 1 ? main : C.sky); m.ball(x * 1.14, hatY + 0.112, z * 1.14, 0.016, 0.016, 0.016, 8, 6); m.ball(x * 1.22, hatY + 0.014, z * 1.2, 0.014, 0.017, 0.014, 7, 5); } }
  if (E === 'beanie') { const y = hatY - 0.095, r = 0.214 * big, k0 = mix(main, W, 0.1); tube(M.cloth, [[[0, y, -0.014], r, k0, Hr], [[0, y + 0.065, -0.016], r * 0.95, k0, Hr], [[0, y + 0.125, -0.022], r * 0.72, k0, Hr], [[0, y + 0.162, -0.028], r * 0.30, k0, Hr]], 24); use(M.cloth, Hr, trim); m.torus(0, y + 0.012, -0.014, r, 0.024, 28, 7, 0, TAU, 'y'); use(M.cloth, Hr, W); m.ball(0, y + 0.202, -0.032, 0.052, 0.052, 0.052, 12, 8); for (let k = 0; k < 8; k++) { const a = k * 2.4; m.ball(Math.cos(a) * 0.038, y + 0.202 + ((k % 3) - 1) * 0.028, -0.032 + Math.sin(a) * 0.038, 0.022, 0.022, 0.022, 6, 4); } }
  if (E === 'sunhat') { const y = hatY - 0.055, straw = hex('#F2D58A'), dk = mix(straw, hex('#8A5A44'), 0.25); tube(M.cloth, [[[0, y, -0.02], 0.200 * big, straw, Hr], [[0, y + 0.06, -0.024], 0.175 * big, straw, Hr], [[0, y + 0.105, -0.028], 0.115 * big, straw, Hr], [[0, y + 0.118, -0.028], 0.045, straw, Hr]], 24); m.set({ mat: M.cloth, bone: Hr, bone2: Hr, weight: 0 }); m.loft([[0.19, 0.008, straw], [0.27, -0.004, straw], [0.335 , -0.026, dk], [0.347, -0.022, dk]].map(([r, dy, col]) => ({ p: [0, y + dy, -0.02], rx: r * big, col })), 36, { flat: true, capA: false, capB: false, open: true }); use(M.gloss, Hr, main); m.torus(0, y + 0.030, -0.021, 0.192 * big, 0.020, 28, 6, 0, TAU, 'y'); blossom(0.14 * big, y + 0.035, 0.12 * big, 0.85, 0.036, accent, Hr); }
  if (E === 'cap') { const y = hatY - 0.080, r = 0.236 * (H === 'curls' ? 1.13 : big), dk = mix(main, C.plum, 0.14); tube(M.cloth, [[[0, y, -0.016], r, main, Hr], [[0, y + 0.055, -0.018], r * 0.95, main, Hr], [[0, y + 0.105, -0.022], r * 0.70, main, Hr], [[0, y + 0.130, -0.026], r * 0.25, main, Hr]], 24); use(M.cloth, Hr, trim); m.ball(0, y + 0.016, r * 1.02, 0.116, 0.012, 0.110, 18, 6); use(M.cloth, Hr, dk); m.torus(0, y + 0.006, -0.016, r, 0.012, 28, 6, 0, TAU, 'y'); use(M.cloth, Hr, trim); m.ball(0, y + 0.136, -0.026, 0.020, 0.012, 0.020, 8, 5); use(M.gloss, Hr, C.gold); m.extrude(starOutline(0.042), 0.018, 0, y + 0.062, r * 0.93 - 0.018); }
  if (E === 'bucket') { const y = hatY - 0.050, dk = mix(main, C.plum, 0.10); tube(M.cloth, [[[0, y, -0.02], 0.212 * big, main, Hr], [[0, y + 0.080, -0.022], 0.190 * big, main, Hr], [[0, y + 0.095, -0.022], 0.150 * big, main, Hr], [[0, y + 0.098, -0.022], 0.040, main, Hr]], 26); for (const f of [1, -1]) { m.set({ mat: M.cloth, bone: Hr, bone2: Hr, weight: 0 }); const rows = [[0.205, 0.006, main], [0.245, -0.022, main], [0.285, -0.055, trim]]; m.loft((f > 0 ? rows : rows.map(([r, dy]) => [r - 0.004, dy - 0.008, dk]).reverse()).map(([r, dy, col]) => ({ p: [0, y + dy, -0.02], rx: r * big, col })), 32, { flat: true, capA: false, capB: false, open: true }); } use(M.cloth, Hr, accent); m.torus(0, y + 0.012, -0.020, 0.205 * big, 0.012, 28, 5, 0, TAU, 'y'); blossom(0.10 * big, y + 0.045, 0.158 * big, 0.55, 0.026, W, Hr); }
  if (E === 'bunny') { const first = m.count; use(M.cloth, Hr, main); m.torus(0, HY + 0.02, -0.012, 0.208 * big, 0.012, 24, 5, 0.25, Math.PI - 0.25, 'z'); for (const s of [1, -1]) { const tipX = s > 0 ? 0.165 : -0.105, bend = s > 0 ? 0.075 : 0.015; tube(M.cloth, [[[s * 0.070, HY + 0.195, -0.010], 0.030, W, Hr, Hr, 0, 0.020], [[s * 0.082, HY + 0.300, -0.012], 0.047, W, Hr, Hr, 0, 0.024], [[s * 0.098, HY + 0.390, -0.004], 0.040, W, Hr, Hr, 0, 0.020], [[tipX, HY + 0.440 - bend * 0.4, bend * 0.6], 0.012, W, Hr, Hr, 0, 0.010]], 12); tube(M.cloth, [[[s * 0.074, HY + 0.225, 0.010], 0.014, C.blush, Hr, Hr, 0, 0.008], [[s * 0.083, HY + 0.300, 0.012], 0.028, C.blush, Hr, Hr, 0, 0.008], [[s * 0.097, HY + 0.375, 0.014], 0.018, C.blush, Hr, Hr, 0, 0.008]], 10); } raise(first, lift); }
  if (E === 'daisy') { const x = 0.150 * big, y = HY + 0.115 + lift * 0.4, z = 0.110 * big, a = 0.85; for (let k = 0; k < 9; k++) { const b = k / 9 * TAU; use(M.cloth, Hr, k & 1 ? W : mix(W, main, 0.22)); m.ball(x + Math.cos(b) * Math.cos(a) * 0.050, y + Math.sin(b) * 0.050, z - Math.cos(b) * Math.sin(a) * 0.050, 0.030, 0.030, 0.022, 9, 6); } use(M.cloth, Hr, C.gold); m.ball(x + Math.sin(a) * 0.014, y, z + Math.cos(a) * 0.014, 0.034, 0.034, 0.030, 10, 7); }
  if (E === 'catphones') { const R = 0.214 * big + (H === 'puffs' ? 0.014 : 0); for (const s of [1, -1]) { tube(M.gloss, [[[s * R * 0.50, HY + R * 0.80, -0.022], 0.056, main, Hr, Hr, 0, 0.022], [[s * R * 0.60, HY + R * 1.10, -0.022], 0.034, main, Hr, Hr, 0, 0.016], [[s * R * 0.68, HY + R * 1.34, -0.022], 0.005, main, Hr, Hr, 0, 0.005]], 10); tube(M.glow, [[[s * R * 0.52, HY + R * 0.90, 0.000], 0.028, accent, Hr, Hr, 0, 0.006], [[s * R * 0.64, HY + R * 1.20, -0.008], 0.004, accent, Hr, Hr, 0, 0.004]], 7); } }
  if (E === 'phones' || E === 'catphones') { const R = 0.214 * big + (H === 'puffs' ? 0.014 : 0); use(M.gloss, Hr, main); m.torus(0, HY, -0.022, R, 0.016, 26, 6, 0.06, Math.PI - 0.06, 'z'); for (const s of [1, -1]) { use(M.gloss, Hr, main); m.ball(s * (R + 0.004), HY - 0.022, -0.016, 0.032, 0.064, 0.058, 12, 8); use(M.cloth, Hr, trim); m.ball(s * (R - 0.018), HY - 0.022, -0.016, 0.026, 0.056, 0.050, 10, 7); use(M.glow, Hr, accent); m.ball(s * (R + 0.034), HY - 0.022, -0.016, 0.008, 0.022, 0.022, 8, 5); } }
  if (E === 'clips') { const x = 0.135, y = HY + 0.14; for (let k = 0; k < 3; k++) { m.push((x + k * 0.026) * big, y - k * 0.040, (0.148 - k * 0.004) * big - (H === 'hijab' ? 0.004 : 0), 0.65); use(M.gloss, Hr, [C.gold, C.rose, C.sky][k]); m.extrude(starOutline(0.030), 0.012, 0, 0, 0); m.pop(); } }
  if (E === 'backpack') { const bag = mix(main, C.sky, 0.25); use(M.cloth, B.chest, bag); m.ball(0, 0.99, -0.135, 0.100, 0.118, 0.064, 14, 10); use(M.cloth, B.chest, trim); m.ball(0, 0.955, -0.192, 0.062, 0.052, 0.022, 10, 7); heart(0, 0.960, -0.214, 0.022, accent, B.chest); for (const s of [1, -1]) { use(M.cloth, B.chest, bag); m.tube([[s * 0.064, 1.05, -0.10], [s * 0.078, 1.14, -0.02], [s * 0.070, 1.09, 0.070], [s * 0.075, 0.97, 0.070], [s * 0.088, 0.92, -0.03]], 0.016, 6); use(M.cloth, B.chest, bag); m.ball(s * 0.052, 1.098, -0.135, 0.028, 0.028, 0.028, 8, 6); } }

  // ------------------------------------------------------------ glasses and hearing aids (their own rows: they go with any hat)
  const G = look.specs;
  if (G && G !== 'none') {
    const y = HY - 0.022, z = 0.190, rim = G === 'heart' ? C.rose : G === 'star' ? C.gold : G === 'square' ? mix(main, C.plum, 0.35) : G === 'shades' ? C.plum : G === 'cateye' ? C.rose : G === 'flower' ? C.mint : C.lilac;
    for (const s of [1, -1]) {
      const cx = s * 0.074; use(M.gloss, Hr, rim);
      if (G === 'round') m.torus(cx, y, z, 0.048, 0.0062, 26, 5, 0, TAU, 'z');
      else { const pts = []; const N = G === 'star' ? 10 : G === 'flower' ? 40 : 24; for (let k = 0; k <= N; k++) { let px, py; if (G === 'cateye') { const a = k / N * TAU, c = Math.cos(a), out = Math.max(0, s * c), sn = Math.sin(a); px = c * 0.054; py = sn * 0.036 + (sn > -0.3 ? out * out * 0.026 : 0); } else if (G === 'flower') { const a = k / N * TAU, r = 0.049 + 0.006 * Math.cos(a * 5); px = Math.sin(a) * r; py = Math.cos(a) * r; } else if (G === 'square' || G === 'shades') { const a = k / N * TAU, c = Math.cos(a), sn = Math.sin(a); px = Math.sign(c) * Math.pow(Math.abs(c), 0.45) * 0.050; py = Math.sign(sn) * Math.pow(Math.abs(sn), 0.45) * 0.041; } else if (G === 'heart') { const a = k / N * TAU; px = Math.pow(Math.sin(a), 3) * 0.053; py = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.0033 + 0.006; } else { const a = k / N * TAU, r = k & 1 ? 0.040 : 0.063; px = Math.sin(a) * r; py = Math.cos(a) * r - 0.003; } pts.push([cx + px, y + py, z - Math.abs(cx + px) * 0.05 + 0.004]); } m.tube(pts, 0.0062, 5); if (G === 'shades') { use(M.gloss, Hr, mix(C.plum, main, 0.25)); m.ball(cx, y, z - Math.abs(cx) * 0.05 + 0.002, 0.049, 0.040, 0.005, 14, 6); use(M.gloss, Hr, mix(C.lilac, W, 0.4)); m.ball(cx - 0.016, y + 0.014, z + 0.004, 0.010, 0.007, 0.003, 6, 4); } }
      m.tube([[s * 0.120, y + 0.008, z - 0.006], [s * 0.170, y + 0.008, 0.105], [s * 0.194, y - 0.004, 0.012]], 0.005, 5);
    }
    use(M.gloss, Hr, rim); m.tube([[-0.027, y + 0.008, z], [0, y + 0.022, z + 0.006], [0.027, y + 0.008, z]], 0.0055, 5);
  }
  const A = look.aid;
  if (A && A !== 'none') {
    const out = H === 'hijab' ? 0.222 : 0.205, col = A === 'star' ? C.gold : A === 'rose' ? C.rose : C.sky;
    for (const s of [1, -1]) { use(M.gloss, Hr, col); m.ball(s * out, HY - 0.012, -0.028, 0.017, 0.036, 0.018, 9, 7); m.tube([[s * out, HY + 0.018, -0.026], [s * (out + 0.004), HY + 0.028, -0.004], [s * out, HY - 0.026, 0.012]], 0.006, 5); use(M.gloss, Hr, mix(col, W, 0.5)); m.ball(s * (out + 0.002), HY - 0.034, 0.012, 0.012, 0.012, 0.012, 7, 5); if (A === 'star') { m.push(s * (out + 0.020), HY - 0.014, -0.028, s * Math.PI / 2); use(M.gloss, Hr, C.rose); m.extrude(starOutline(0.016), 0.006, 0, 0, 0); m.pop(); } }
  }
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
    else if (kind === 'dragonfly') { panel(leaf(0.50, 0.82, 0.075), W, [0.85, 1, 1]); panel(leaf(0.02, 0.76, 0.068), W, [0.9, 0.95, 1], 0.004); panel(leaf(0.50, 0.34, 0.022), [1, 0.95, 0.7], W, 0.008); panel(leaf(0.02, 0.32, 0.020), [1, 0.95, 0.7], W, 0.010); }
    else if (kind === 'petal') { for (let k = 0; k < 5; k++) { const a = 1.25 - k * 0.48, len = [0.58, 0.68, 0.62, 0.50, 0.40][k]; panel(leaf(a, len, 0.15 - k * 0.008, 16), k & 1 ? [1, 0.88, 0.94] : W, k & 1 ? W : [1, 0.86, 0.92], k * 0.004); } }
    else { panel(leaf(0.95, 0.72, 0.135), W, [0.9, 1, 1]); panel(leaf(0.22, 0.56, 0.115), W, [0.95, 0.95, 1], 0.004); panel(leaf(-0.55, 0.40, 0.085), W, [1, 0.95, 1], 0.008); }
  }
  return m.packRigged();
}

/** 512px sheet, 2x2: open, blink, happy, wow */
export function paintFace(look) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), iris = EYES[look.eye], dark = SKIN[look.skin][0] * 0.3 + SKIN[look.skin][1] * 0.59 + SKIN[look.skin][2] * 0.11 < 0.47;
  const lash = '#3A1F33', brow = `rgb(${mix(HAIR[look.hairCol], [0.2, 0.1, 0.16], 0.45).map((v) => (v * 255) | 0).join(',')})`;
  const EX = 47, EY = 4, shape = look.eyes || 'round', cheeks = look.cheeks || 'rosy'; g.lineCap = 'round'; g.lineJoin = 'round';
  const frame = (k, f) => { g.save(); g.beginPath(); g.rect((k & 1) * 256, (k >> 1) * 256, 256, 256); g.clip(); g.translate((k & 1) * 256 + 128, (k >> 1) * 256 + 128); f(); g.restore(); };
  const soft = (x, y, r, col, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const starAt = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU - Math.PI / 2, d = k & 1 ? r * 0.48 : r; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); g.fill(); };
  const heartAt = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.7, y - r * 0.1, x - r * 0.7, y - r * 1.35, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.7, y - r * 1.35, x + r * 1.7, y - r * 0.1, x, y + r); g.fill(); };
  const blush = () => {
    const col = dark ? '255,96,120' : '255,110,140';
    if (cheeks !== 'natural') for (const s of [-1, 1]) soft(s * 70, 38, 26, col, cheeks === 'rosy' ? 0.52 : 0.30);
    if (cheeks === 'freckles') { g.fillStyle = dark ? 'rgba(48,18,8,.55)' : 'rgba(150,78,45,.55)'; for (const s of [-1, 1]) for (const [x, y, r] of [[58, 32, 2.6], [70, 29, 2.2], [80, 36, 2.5], [64, 41, 2.2], [75, 44, 2.0], [18, 27, 1.9], [8, 30, 1.6]]) { g.beginPath(); g.arc(s * x, y, r, 0, TAU); g.fill(); } }
    if (cheeks === 'hearts') for (const s of [-1, 1]) heartAt(s * 72, 39, 11, '#FF4F8F');
    if (cheeks === 'stars') for (const s of [-1, 1]) { starAt(s * 72, 38, 13, '#FFCB57'); starAt(s * 86, 52, 6, '#FFE08A'); }
    if (cheeks === 'rainbow') { g.lineWidth = 4.5; for (const s of [-1, 1]) ['#FF5FA2', '#FFB199', '#FFE08A', '#8FE3C8', '#7CCBFF', '#B79CFF'].forEach((col, k) => { g.strokeStyle = col; g.beginPath(); g.arc(s * 72, 52, 25 - k * 4, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); }); }
  };
  /** face paint goes on over the cheeks and under the eyes, so it never hides an expression */
  const paint = () => {
    const P = look.paint, oval = (x, y, rx, ry, turn, col, a = 1) => { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, TAU); g.fill(); g.globalAlpha = 1; }, line = (pts, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); pts.length > 2 ? g.quadraticCurveTo(...pts[1], ...pts[2]) : g.lineTo(...pts[1]); g.stroke(); };
    if (P === 'butterfly') for (const s of [-1, 1]) {
      oval(s * 62, -16, 46, 34, s * -0.45, '#B79CFF', 0.95); oval(s * 60, 36, 32, 23, s * 0.5, '#FF7BB3', 0.95); oval(s * 66, -20, 34, 23, s * -0.45, '#7CCBFF', 0.95); oval(s * 62, 37, 20, 13, s * 0.5, '#FFE08A', 0.95);
      for (const [x, y] of [[92, -34], [98, -20], [82, 46]]) oval(s * x, y, 4, 4, 0, '#fff'); line([[s * 3, -34], [s * 8, -56], [s * 22, -62]], '#4A2355', 3); oval(s * 22, -62, 4, 4, 0, '#4A2355');
    }
    if (P === 'cat') { for (const s of [-1, 1]) { oval(s * 13, 38, 17, 13, 0, '#fff', 0.85); for (const [y, e] of [[30, 20], [39, 38], [48, 56]]) line([[s * 36, y + 3], [s * 66, y - 2], [s * 96, e]], dark ? '#FFF6EC' : '#4A2355', 3.4); } g.fillStyle = '#FF5FA2'; g.beginPath(); g.moveTo(-10, 20); g.quadraticCurveTo(0, 15, 10, 20); g.quadraticCurveTo(6, 31, 0, 32); g.quadraticCurveTo(-6, 31, -10, 20); g.fill(); }
    if (P === 'tiger') { for (const s of [-1, 1]) { oval(s * 68, 30, 38, 34, 0, '#FF9A3D', 0.85); oval(s * 52, -34, 40, 24, s * -0.2, '#FF9A3D', 0.85); oval(s * 14, 40, 18, 14, 0, '#fff', 0.9); for (const [x0, y0, x1, y1] of [[98, 14, 74, 20], [100, 30, 72, 34], [96, 46, 72, 46], [34, -66, 28, -48], [62, -60, 52, -46]]) line([[s * x0, y0], [s * (x0 + x1) / 2, (y0 + y1) / 2 - 3], [s * x1, y1]], '#4A2355', 6); } line([[0, -72], [0, -50]], '#4A2355', 6); g.fillStyle = '#4A2355'; g.beginPath(); g.ellipse(0, 24, 9, 6, 0, 0, TAU); g.fill(); }
    if (P === 'flowers') for (const [x, y, r, col] of [[80, -30, 11, '#FF7BB3'], [94, -4, 8, '#7CCBFF'], [80, 24, 9, '#FFE08A'], [66, 46, 7, '#B79CFF'], [58, -52, 8, '#FFE08A'], [-82, 34, 11, '#FF7BB3'], [-64, 50, 7, '#7CCBFF']]) { for (let k = 0; k < 5; k++) oval(x + Math.cos(k * 1.257) * r * 0.75, y + Math.sin(k * 1.257) * r * 0.75, r * 0.55, r * 0.55, 0, col); oval(x, y, r * 0.42, r * 0.42, 0, col === '#FFE08A' ? '#FF8E72' : '#FFCB57'); }
    if (P === 'glitter') for (const s of [-1, 1]) { for (let k = 0; k < 26; k++) { const a = -0.55 + (k * 0.618 % 1) * 2.0, r = 36 + (k * 0.377 % 1) * 20; oval(s * (48 + Math.cos(a) * r), 6 + Math.sin(a) * r, 2.2 + k % 3, 2.2 + k % 3, 0, ['#FF5FA2', '#FFCB57', '#7CCBFF', '#8FE3C8', '#B79CFF', '#fff'][k % 6], 0.95); } starAt(s * 88, 6, 9, '#FFCB57'); starAt(s * 66, 44, 7, '#fff'); }
    if (P === 'mask') { g.fillStyle = '#8E6BFF'; g.beginPath(); g.moveTo(0, -20); g.bezierCurveTo(30, -44, 82, -48, 112, -34); g.bezierCurveTo(108, 8, 92, 40, 56, 40); g.bezierCurveTo(28, 40, 14, 22, 0, 14); g.bezierCurveTo(-14, 22, -28, 40, -56, 40); g.bezierCurveTo(-92, 40, -108, 8, -112, -34); g.bezierCurveTo(-82, -48, -30, -44, 0, -20); g.fill(); g.strokeStyle = '#FFCB57'; g.lineWidth = 4; g.stroke(); starAt(0, -4, 9, '#FFCB57'); }
  };
  // brows are filled shapes: full at the inner end, tapering out, inner ends high so every face looks friendly
  const brows = (up = 0) => { g.fillStyle = brow; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 29, -43 - up); g.quadraticCurveTo(s * 50, -52 - up, s * 69, -33 - up); g.quadraticCurveTo(s * 50, -44 - up, s * 30, -36 - up); g.quadraticCurveTo(s * 26, -39 - up, s * 29, -43 - up); g.fill(); } };
  // eye outlines, drawn for the eye on the +x side; `top` alone is the lash line
  const top = (s) => {
    if (shape === 'almond') { g.moveTo(-s * 22, 7); g.bezierCurveTo(-s * 17, -22, s * 9, -30, s * 24, -9); }
    else if (shape === 'gentle') { g.moveTo(-s * 21, 1); g.bezierCurveTo(-s * 14, -19, s * 14, -19, s * 21, 1); }
    else if (shape === 'sparkle') g.ellipse(0, 1, 23, 28, 0, Math.PI * (s > 0 ? 1.04 : 1.96), Math.PI * (s > 0 ? 1.96 : 1.04), s < 0);
    else g.ellipse(0, 1, 21, 26, 0, Math.PI * (s > 0 ? 1.06 : 1.94), Math.PI * (s > 0 ? 1.94 : 1.06), s < 0);
  };
  const white = (s) => {
    g.beginPath();
    if (shape === 'almond') { top(s); g.bezierCurveTo(s * 20, 18, -s * 8, 30, -s * 22, 7); }
    else if (shape === 'gentle') { top(s); g.bezierCurveTo(s * 22, 30, -s * 22, 30, -s * 21, 1); }
    else if (shape === 'sparkle') g.ellipse(0, 1, 23, 28, 0, 0, TAU);
    else g.ellipse(0, 1, 20, 25, 0, 0, TAU);
    g.closePath();
  };
  const eye = (s, big = 1) => {
    g.save(); g.translate(s * EX, EY); g.scale(big, big);
    const ir = shape === 'sparkle' ? 18.5 : shape === 'almond' || shape === 'gentle' ? 15 : 16, iy = shape === 'gentle' ? 3 : 2;
    g.fillStyle = '#fff'; white(s); g.fill(); g.save(); g.clip();
    const q = g.createLinearGradient(0, -20, 0, 24); q.addColorStop(0, '#23122B'); q.addColorStop(0.45, iris); q.addColorStop(1, '#ffffff'); g.fillStyle = q; g.beginPath(); g.ellipse(-s * 1.5, iy, ir, ir * 1.34, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(35,18,43,.55)'; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = '#1C0E22'; g.beginPath(); g.ellipse(-s * 1.5, iy - 2, ir * 0.50, ir * 0.70, 0, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-6, -8, 6.5, 8, -0.3, 0, TAU); g.fill(); g.beginPath(); g.arc(6, 11, 3.4, 0, TAU); g.fill();
    if (shape === 'sparkle') starAt(8, -3, 6.5, '#fff');
    const shade = g.createLinearGradient(0, -24, 0, -6); shade.addColorStop(0, 'rgba(58,31,51,.35)'); shade.addColorStop(1, 'rgba(58,31,51,0)'); g.fillStyle = shade; g.fillRect(-26, -28, 52, 22); g.restore();
    g.strokeStyle = lash; g.lineWidth = shape === 'gentle' ? 7.5 : 6.5; g.beginPath(); top(s); g.stroke();
    const tips = shape === 'almond' ? [[22, -11, 10, -6], [18, -17, 7, -8]] : shape === 'gentle' ? [[19, -4, 10, -4], [15, -10, 8, -7]] : shape === 'sparkle' ? [[22, -10, 12, -6], [17, -19, 10, -9], [9, -25, 6, -9]] : [[20, -8, 11, -6], [16, -17, 9, -9], [10, -23, 5, -8]];
    g.lineWidth = 3.8; for (const [x, y, dx, dy] of tips) { g.beginPath(); g.moveTo(s * x, y); g.quadraticCurveTo(s * (x + dx * 0.7), y + dy * 0.2, s * (x + dx), y + dy); g.stroke(); }
    g.restore();
  };
  const lid = (s, up) => { g.strokeStyle = lash; g.lineWidth = 6.5; g.beginPath(); up ? g.arc(s * EX, EY + 13, 20, Math.PI * 1.14, Math.PI * 1.86) : g.arc(s * EX, EY - 8, 21, Math.PI * 0.14, Math.PI * 0.86); g.stroke(); g.lineWidth = 4; const y = up ? EY + 5 : EY + 1; for (const d of [0, 7]) { g.beginPath(); g.moveTo(s * (EX + 18 - d), y + d * 0.5); g.lineTo(s * (EX + 27 - d), y + (up ? -5 : 5) + d); g.stroke(); } };
  const lip = dark ? '#C24468' : '#E0527E';
  const smile = () => {
    g.strokeStyle = lip; g.lineWidth = 5.5; g.beginPath(); g.moveTo(-15, 49); g.quadraticCurveTo(0, 63, 15, 49); g.stroke();
    g.lineWidth = 3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 13, 46); g.quadraticCurveTo(s * 17, 47, s * 18, 51); g.stroke(); }
    g.strokeStyle = 'rgba(255,160,185,.55)'; g.lineWidth = 4; g.beginPath(); g.moveTo(-6, 61); g.quadraticCurveTo(0, 63, 6, 61); g.stroke();
  };
  const laugh = () => {
    g.fillStyle = '#A92C55'; g.beginPath(); g.moveTo(-19, 47); g.quadraticCurveTo(0, 53, 19, 47); g.quadraticCurveTo(15, 72, 0, 73); g.quadraticCurveTo(-15, 72, -19, 47); g.fill(); g.save(); g.clip();
    g.fillStyle = '#fff'; g.fillRect(-20, 44, 40, 11); g.fillStyle = '#FF9DB5'; g.beginPath(); g.ellipse(0, 71, 11, 7, 0, 0, TAU); g.fill(); g.restore();
    g.strokeStyle = lip; g.lineWidth = 3.5; g.beginPath(); g.moveTo(-20, 46); g.quadraticCurveTo(0, 53, 20, 46); g.stroke();
  };
  frame(0, () => { blush(); paint(); brows(); eye(-1); eye(1); smile(); });
  frame(1, () => { blush(); paint(); brows(-2); lid(-1, false); lid(1, false); smile(); });
  frame(2, () => { blush(); paint(); brows(4); lid(-1, true); lid(1, true); laugh(); });
  frame(3, () => { blush(); paint(); brows(8); eye(-1, 1.08); eye(1, 1.08); g.fillStyle = '#A92C55'; g.beginPath(); g.ellipse(0, 58, 9, 11, 0, 0, TAU); g.fill(); g.fillStyle = '#FF9DB5'; g.beginPath(); g.ellipse(0, 63, 6, 4, 0, 0, TAU); g.fill(); });
  return c;
}
