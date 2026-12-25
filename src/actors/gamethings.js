// What moves in the game room. Each mesh is rigged: every bone's origin is at (0,0,0) of its own part and
// game/gameroom.js writes each bone's matrix directly (position, turn and size). Vertices are local to
// their bone, in the room's own directions (+z front). Several meshes share a bone row, see BONES.
import { TAU } from '../core/math.js';
import { hex, mix, C, PLAYERS } from '../brand.js';
import { MeshBuilder, heartOutline, starOutline } from '../gfx/meshbuilder.js';
import { rbox } from '../world/props.js';
import { RUN, FLOWER_COL } from '../world/gameroom.js';

const W = C.white, INK = hex('#3A1F33'), CREAM = C.cream, GOLD = C.gold;
const M = { cloth: 0, skin: 1, gloss: 5, glow: 6 };

// one colour and one shape for each child, in seat order
export const SEAT_COL = PLAYERS.slice(0, 5).map((p) => p.color);
export const SEAT_EMBLEM = PLAYERS.slice(0, 5).map((p) => p.emblem);

/** bone rows 140..143 and who has which bones in them */
export const ROWS_USED = { dance: 140, bowl: 141, paint: 142, garden: 143 };
export const BONES = {
  tile: 0, tilesPerColour: 5, tileColours: 6,                 // row 140: 30
  pin: 0, laugh: 6, ball: 12, marble: 15, flap: 25, wheel: 27, bell: 28, // row 141
  splat: 0, splatsPerColour: 5, blob: 25,                     // row 142: 25 splats, 5 flying blobs of paint
  frog: 0, frogHead: 1, lid: 2, tongue: 4, bag: 5, flower: 15, halo: 20, cap: 25, // row 143
};

export const maker = (q) => {
  const m = new MeshBuilder(q);
  const use = (mat, bone, col) => { m.set({ mat, bone, bone2: bone, weight: 0, tint: 0 }); m.color(col); return m; };
  return { m, use };
};

// ---------------------------------------------------------------- shapes
const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n }, (_, k) => { const a = a0 + ((a1 - a0) * k) / (n - 1); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
const ring = (cx, cy, r, n) => Array.from({ length: n }, (_, k) => { const a = (k / n) * TAU; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
/** flat pieces of an emblem, about s across the half: each {pts counter-clockwise, c centre} */
export function emblemParts(kind, s, n = 16) {
  if (kind === 'heart') return [{ pts: heartOutline(s * 0.98, n), c: [0, 0] }];
  if (kind === 'star') return [{ pts: starOutline(s * 1.15, s * 0.55), c: [0, 0] }];
  if (kind === 'clover') {
    return [...[Math.PI / 2, Math.PI * 7 / 6 + 0.1, -Math.PI / 6 - 0.1].map((a) => { const c = [Math.cos(a) * s * 0.5, Math.sin(a) * s * 0.5 + s * 0.08]; return { pts: ring(c[0], c[1], s * 0.5, Math.max(8, n - 4)), c }; }),
      { pts: [[-s * 0.11, -s * 1.05], [s * 0.11, -s * 1.05], [s * 0.05, 0], [-s * 0.05, 0]], c: [0, -s * 0.55] }];
  }
  if (kind === 'flower') {
    return Array.from({ length: 5 }, (_, k) => { const a = Math.PI / 2 + (k / 5) * TAU, c = [Math.cos(a) * s * 0.62, Math.sin(a) * s * 0.62]; return { pts: ring(c[0], c[1], s * 0.42, Math.max(8, n - 4)), c }; })
      .concat({ pts: ring(0, 0, s * 0.45, n), c: [0, 0] });
  }
  if (kind === 'spark') return [{ pts: starOutline(s * 1.2, s * 0.32, 4), c: [0, 0] }];
  if (kind === 'diamond') return [{ pts: [[0, s * 1.2], [-s * 0.82, 0], [0, -s * 1.2], [s * 0.82, 0]], c: [0, 0] }];
  // moon: a crescent, cut into slices so it can be filled
  const out = arc(-s * 0.08, 0, s * 1.02, -Math.PI * 0.62, Math.PI * 0.62, n), from = out[0], to = out[out.length - 1];
  const bite = out.map((_, k) => { const t = k / (n - 1), y = from[1] + (to[1] - from[1]) * t; return [from[0] + Math.sin(t * Math.PI) * s * 0.42, y]; });
  const parts = [];
  for (let k = 0; k < n - 1; k++) {
    const pts = [bite[k], out[k], out[k + 1], bite[k + 1]].filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-6);
    parts.push({ pts, c: pts.reduce((c, p) => [c[0] + p[0] / pts.length, c[1] + p[1] / pts.length], [0, 0]), strip: true });
  }
  return parts;
}
/** fill the pieces of an emblem. plane 'xy' faces +z, 'xz' faces up (its top points to -z) */
export function flat(m, parts, x, y, z, plane = 'xy', lift = 0.0015) {
  const up = plane === 'xz';
  parts.forEach((part, i) => {
    const h = part.strip ? 0 : i * lift; // overlapping pieces never share a depth
    const at = ([u, v]) => (up ? m.v(x + u, y + h, z - v, 0, 1, 0) : m.v(x + u, y + v, z + h, 0, 0, 1));
    const c = at(part.c), first = m.count, n = part.pts.length;
    for (const p of part.pts) at(p);
    for (let k = 0; k < n; k++) m.tri(c, first + k, first + ((k + 1) % n));
  });
}
const eye = (use, bone, x, y, z, r) => {
  use(M.gloss, bone, INK).ball(x, y, z, r * 0.82, r, r * 0.6, 9, 7);
  use(M.glow, bone, W).ball(x + r * 0.25, y + r * 0.36, z + r * 0.5, r * 0.28, r * 0.3, r * 0.22, 6, 4);
};

// ---------------------------------------------------------------- the dance floor's lights: five of each child's colour, five of white-gold
export function tileMesh(m, use) {
  for (let c = 0; c < BONES.tileColours; c++) for (let i = 0; i < BONES.tilesPerColour; i++) {
    const b = BONES.tile + c * BONES.tilesPerColour + i, col = c < 5 ? SEAT_COL[c] : hex('#FFE9A0');
    use(M.glow, b, mix(col, C.plum, 0.1));
    rbox(m, 0, -0.012, 0, 0.82, 0.024, 0.82, { seg: 24, bevel: 0.01, pow: 8 });
    use(M.glow, b, mix(col, W, 0.3)); // a paler heart of light
    rbox(m, 0, 0.0, 0, 0.66, 0.016, 0.66, { seg: 16, bevel: 0.006, pow: 5 });
    use(M.glow, b, mix(col, W, 0.93));
    flat(m, emblemParts(c < 5 ? SEAT_EMBLEM[c] : 'spark', 0.19, m.q === 1 ? 16 : 10), 0, 0.019, 0, 'xz', 0.0012);
  }
}

// ---------------------------------------------------------------- six plush pins, each a different little friend, and three balls
const PIN_COL = [C.rose, C.sky, C.mint, C.butter, C.lilac, C.peach];
const HEAD_Y = 0.66, HEAD_R = 0.185;
export function pinMesh(m, use) {
  for (let k = 0; k < 6; k++) {
    const b = BONES.pin + k, col = PIN_COL[k], fur = mix(CREAM, col, 0.12), g = 18;
    use(M.skin, b, fur).lathe(0, 0, 0, [[0, 0.13], [0.04, 0.175], [0.17, 0.215], [0.3, 0.19], [0.42, 0.12], [0.5, 0.105], [0.54, 0.12]], g, { capB: false, capA: true });
    use(M.skin, b, fur).ball(0, HEAD_Y, 0, HEAD_R, HEAD_R * 0.97, HEAD_R, g, 13);
    use(M.skin, b, mix(col, W, 0.45)).ball(0, 0.2, 0.15, 0.125, 0.13, 0.08, 12, 8); // tummy
    // a scarf with a knot and two tails
    use(M.cloth, b, col).torus(0, 0.485, 0, 0.122, 0.036, g, 6, 0, TAU, 'y');
    use(M.cloth, b, mix(col, W, 0.25)).ball(0.06, 0.47, 0.125, 0.04, 0.036, 0.03, 9, 7);
    for (const [dx, len] of [[0.045, 0.14], [0.095, 0.11]]) use(M.cloth, b, col).tube([[0.06, 0.465, 0.14], [dx, 0.465 - len * 0.6, 0.175], [dx + 0.01, 0.465 - len, 0.2]], 0.014, 5, 0.026);
    for (const s of [-1, 1]) {
      use(M.skin, b, fur).ball(s * 0.19, 0.28, 0.06, 0.05, 0.075, 0.055, 8, 6); // paws
      use(M.skin, b, fur).ball(s * 0.085, 0.022, 0.12, 0.062, 0.034, 0.08, 8, 5); // feet
      eye(use, b, s * 0.066, HEAD_Y + 0.025, HEAD_R - 0.022, 0.034);
      use(M.skin, b, hex('#FF9FBC')).ball(s * 0.115, HEAD_Y - 0.035, HEAD_R - 0.045, 0.034, 0.022, 0.02, 9, 6);
    }
    use(M.gloss, b, INK).tube([[-0.035, HEAD_Y - 0.033, HEAD_R - 0.004], [0, HEAD_Y - 0.052, HEAD_R - 0.001], [0.035, HEAD_Y - 0.033, HEAD_R - 0.004]], 0.008, 5);
    // ears and tufts: how you tell them apart
    const top = HEAD_Y + HEAD_R;
    if (k === 0) for (const s of [-1, 1]) { // bunny
      use(M.skin, b, fur).ball(s * 0.075, top + 0.1, -0.01, 0.05, 0.14, 0.035, 10, 9);
      use(M.skin, b, C.blush).ball(s * 0.075, top + 0.1, 0.02, 0.026, 0.1, 0.016, 8, 7);
    } else if (k === 1) for (const s of [-1, 1]) { // bear
      use(M.skin, b, fur).ball(s * 0.135, top - 0.03, -0.01, 0.075, 0.075, 0.045, 12, 9);
      use(M.skin, b, C.blush).ball(s * 0.135, top - 0.03, 0.028, 0.04, 0.04, 0.02, 9, 7);
    } else if (k === 2) for (const s of [-1, 1]) { // frog-hat bumps
      use(M.skin, b, col).ball(s * 0.085, top - 0.005, 0.02, 0.07, 0.066, 0.065, 12, 9);
      eye(use, b, s * 0.085, top + 0.008, 0.075, 0.03);
    } else if (k === 3) for (const [x, h] of [[-0.05, 0.05], [0, 0.085], [0.05, 0.05]]) { // chick tuft
      use(M.skin, b, mix(col, C.gold, 0.4)).ball(x, top + h * 0.5, 0, 0.026, h, 0.026, 8, 8);
    } else if (k === 4) for (const s of [-1, 1]) { // kitten
      use(M.skin, b, fur).cone(s * 0.115, top - 0.07, 0, 0.072, 0.16, 12);
      use(M.skin, b, C.blush).cone(s * 0.115, top - 0.055, 0.034, 0.036, 0.1, 9);
    } else { // a flower on top
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; use(M.cloth, b, col).ball(Math.sin(a) * 0.06, top + 0.012, Math.cos(a) * 0.06, 0.045, 0.028, 0.045, 9, 6); }
      use(M.gloss, b, GOLD).ball(0, top + 0.03, 0, 0.034, 0.028, 0.034, 9, 6);
    }
    // the laughing face: it covers the everyday one. Its own bone, size 0 when not laughing
    const f = BONES.laugh + k, z = HEAD_R + 0.014;
    for (const s of [-1, 1]) {
      use(M.skin, f, fur).ball(s * 0.066, HEAD_Y + 0.025, HEAD_R - 0.01, 0.042, 0.046, 0.024, 10, 8);
      use(M.gloss, f, INK).tube([[s * 0.1, HEAD_Y + 0.012, z - 0.012], [s * 0.066, HEAD_Y + 0.05, z], [s * 0.032, HEAD_Y + 0.012, z - 0.002]], 0.01, 5);
    }
    use(M.gloss, f, hex('#8A2E55')).ball(0, HEAD_Y - 0.052, HEAD_R - 0.008, 0.046, 0.034, 0.02, 12, 8);
    use(M.gloss, f, hex('#FF86AE')).ball(0, HEAD_Y - 0.066, HEAD_R + 0.004, 0.028, 0.016, 0.01, 9, 6);
  }
  for (let k = 0; k < 3; k++) { // the balls: soft wedges in two colours with a stitched cap at each side
    const b = BONES.ball + k, two = [[C.rose, CREAM], [C.sky, C.butter], [C.mint, C.lilac]][k], seg = 18, R = 0.2;
    use(M.gloss, b, W);
    const q = m.q; m.q = 1;
    m.ball(0, 0, 0, R, R, R, q === 1 ? seg : 12, q === 1 ? 12 : 9, (cp, nx, nz) => two[Math.floor(((Math.atan2(nx, nz) + TAU) % TAU) / TAU * 6 + 0.001) % 2]);
    m.q = q;
    for (const s of [-1, 1]) {
      use(M.gloss, b, GOLD).ball(0, s * R * 0.96, 0, 0.055, 0.018, 0.055, 12, 5);
      use(M.gloss, b, W).extrude(starOutline(0.07, 0.033), 0.012, 0, 0, s * (R + 0.002));
    }
  }
}

// ---------------------------------------------------------------- marbles, the two gates, the spinning flower and the bell
export function marbleMesh(m, use) {
  const R = RUN.r;
  for (let c = 0; c < 5; c++) for (let i = 0; i < 2; i++) {
    const b = BONES.marble + c * 2 + i, col = SEAT_COL[c];
    use(M.glow, b, col).ball(0, 0, 0, R, R, R, 16, 11);
    use(M.glow, b, mix(col, W, 0.9));
    flat(m, emblemParts(SEAT_EMBLEM[c], 0.052, 14), 0, 0, R + 0.004, 'xy', 0.001);
    use(M.gloss, b, mix(col, W, 0.55)).torus(0, 0, 0, R * 0.98, 0.012, 20, 4, 0, TAU, 'z');
  }
  for (let k = 0; k < 2; k++) { // a gate: an arrow that leans the way it will send the next marble; its foot is the origin
    const b = BONES.flap + k;
    use(M.gloss, b, W).tube([[0, 0, 0], [0, 0.19, 0]], 0.034, 8, 0.03);
    use(M.glow, b, C.gold).extrude([[-0.105, 0.17], [0.105, 0.17], [0, 0.34]], 0.05, 0, 0, 0);
    use(M.gloss, b, C.rose).ball(0, 0, 0.02, 0.058, 0.058, 0.05, 12, 8);
  }
  for (let k = 0; k < 6; k++) { // the spinning flower
    const a = (k / 6) * TAU, x = Math.cos(a) * 0.12, y = Math.sin(a) * 0.12;
    use(M.gloss, BONES.wheel, [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac][k]).ball(x, y, 0, 0.075, 0.075, 0.028, 12, 8);
  }
  use(M.gloss, BONES.wheel, CREAM).ball(0, 0, 0.022, 0.055, 0.055, 0.04, 12, 8);
  for (const s of [-1, 1]) use(M.gloss, BONES.wheel, INK).ball(s * 0.019, 0.01, 0.061, 0.008, 0.011, 0.006, 6, 4);
  // the bell, hanging from its origin
  use(M.gloss, BONES.bell, GOLD).lathe(0, -0.25, 0, [[0, 0.135], [0.03, 0.125], [0.11, 0.085], [0.18, 0.058], [0.21, 0.012]], 18, { capB: true, capA: false });
  use(M.gloss, BONES.bell, mix(GOLD, C.plum, 0.3)).ball(0, -0.255, 0, 0.038, 0.038, 0.038, 9, 7);
  use(M.gloss, BONES.bell, GOLD).torus(0, -0.022, 0, 0.022, 0.009, 10, 5, 0, TAU, 'z');
  use(M.cloth, BONES.bell, C.rose).ball(-0.032, -0.052, 0.04, 0.032, 0.022, 0.015, 8, 5);
  use(M.cloth, BONES.bell, C.rose).ball(0.032, -0.052, 0.04, 0.032, 0.022, 0.015, 8, 5);
}

// ---------------------------------------------------------------- paint: 25 splats and 5 flying blobs
/** an irregular puddle outline, different for every splat */
const puddle = (seed, r, n) => Array.from({ length: n }, (_, k) => {
  const a = (k / n) * TAU, w = 1 + 0.2 * Math.sin(a * 5 + seed * 2.1) + 0.11 * Math.sin(a * 8 + seed * 5.3);
  return [Math.cos(a) * r * w, Math.sin(a) * r * w];
});
export function paintMesh(m, use) {
  for (let c = 0; c < 5; c++) for (let i = 0; i < BONES.splatsPerColour; i++) {
    const b = BONES.splat + c * BONES.splatsPerColour + i, col = SEAT_COL[c], seed = c * 7 + i * 3 + 1, n = m.q === 1 ? 36 : 20;
    use(M.glow, b, mix(col, W, 0.34));
    flat(m, [{ pts: puddle(seed, 0.3, n), c: [0, 0] }], 0, 0, 0);
    use(M.glow, b, mix(col, W, 0.12));
    flat(m, [{ pts: puddle(seed + 2, 0.23, n), c: [0, 0] }], 0, 0, 0.002);
    use(M.glow, b, col);
    flat(m, emblemParts(SEAT_EMBLEM[c], 0.165, m.q === 1 ? 20 : 10), 0, 0, 0.005, 'xy', 0.0006);
    // flung drops round the edge, each on a little tail
    for (let k = 0; k < 6; k++) {
      const a = seed * 1.7 + k * (TAU / 6) + Math.sin(seed + k * 3) * 0.3, d = 0.38 + 0.07 * Math.sin(seed * 3 + k * 2), r = 0.022 + 0.02 * ((k + seed) % 3) / 2;
      use(M.glow, b, mix(col, W, k & 1 ? 0.12 : 0.34));
      flat(m, [{ pts: ring(Math.cos(a) * d, Math.sin(a) * d, r, 8), c: [Math.cos(a) * d, Math.sin(a) * d] }], 0, 0, 0.001 + k * 0.0001);
      if (k & 1) flat(m, [{ pts: [[Math.cos(a) * d - Math.sin(a) * r * 0.6, Math.sin(a) * d + Math.cos(a) * r * 0.6], [Math.cos(a) * 0.24 - Math.sin(a) * 0.008, Math.sin(a) * 0.24 + Math.cos(a) * 0.008], [Math.cos(a) * 0.24 + Math.sin(a) * 0.008, Math.sin(a) * 0.24 - Math.cos(a) * 0.008], [Math.cos(a) * d + Math.sin(a) * r * 0.6, Math.sin(a) * d - Math.cos(a) * r * 0.6]], c: [Math.cos(a) * (d + 0.24) / 2, Math.sin(a) * (d + 0.24) / 2] }], 0, 0, 0.0014);
    }
    use(M.glow, b, mix(col, W, 0.8)); // a wet shine
    flat(m, [{ pts: ring(-0.085, 0.075, 0.026, 10), c: [-0.085, 0.075] }], 0, 0, 0.014);
    flat(m, [{ pts: ring(-0.045, 0.108, 0.012, 8), c: [-0.045, 0.108] }], 0, 0, 0.0145);
  }
  for (let c = 0; c < 5; c++) { // the blob in the air
    const b = BONES.blob + c, col = SEAT_COL[c];
    use(M.gloss, b, col).ball(0, 0, 0, 0.11, 0.11, 0.11, 12, 9);
    for (const [x, y, z, r] of [[0.08, 0.05, 0, 0.055], [-0.07, -0.06, 0.03, 0.05], [0.01, 0.08, -0.06, 0.045]]) m.ball(x, y, z, r, r, r, 8, 6);
    use(M.glow, b, W).ball(-0.04, 0.05, 0.09, 0.024, 0.024, 0.014, 7, 5);
  }
}

// ---------------------------------------------------------------- the frog, the beanbags, the singing heads and the button caps
const FROG = hex('#7FDB8E'), FROG_D = hex('#56C07A'), BELLY = hex('#E6FFC9'), MOUTH = hex('#8A2E5A'), TONGUE = hex('#FF7FA8');
/** the frog faces +z. The head hinges at (0, HINGE_Y, -0.22) of the frog */
export const HINGE = [0, 1.02, -0.3], LID_AT = [0.3, 0.55, 0.42], LID_R = 0.19, MOUTH_AT = [0, 1.03, 0.45];
export function frogMesh(m, use) {
  const b = BONES.frog;
  use(M.skin, b, FROG).ball(0, 0.5, -0.08, 0.74, 0.47, 0.64, 34, 22);
  use(M.skin, b, FROG).lathe(0, 0.72, -0.01, [[0, 0.66], [0.1, 0.62], [0.17, 0.57]], 34, { capB: false }); // the neck up to the lip
  use(M.skin, b, BELLY).ball(0, 0.47, 0.21, 0.56, 0.45, 0.42, 30, 20);
  for (const [x, y, r] of [[-0.2, 0.58, 0.07], [0.14, 0.34, 0.05], [0.25, 0.62, 0.035]]) use(M.skin, b, mix(BELLY, C.butter, 0.6)).ball(x, y, 0.21 + Math.sqrt(Math.max(0, 1 - (x / 0.56) ** 2 - ((y - 0.47) / 0.45) ** 2)) * 0.42 - 0.008, r, r, 0.02, 12, 8);
  for (const s of [-1, 1]) {
    use(M.skin, b, FROG).ball(s * 0.64, 0.31, -0.14, 0.27, 0.31, 0.43, 18, 13); // haunches
    use(M.skin, b, FROG_D).ball(s * 0.7, 0.085, 0.26, 0.2, 0.075, 0.24, 14, 9); // back feet
    for (let k = -1; k <= 1; k++) use(M.skin, b, FROG_D).ball(s * 0.7 + k * 0.12, 0.065, 0.48 - Math.abs(k) * 0.04, 0.066, 0.055, 0.078, 10, 7);
    use(M.skin, b, FROG).tube([[s * 0.4, 0.7, 0.24], [s * 0.46, 0.4, 0.52], [s * 0.34, 0.1, 0.62]], 0.17, 12, 0.075); // front legs
    use(M.skin, b, FROG).ball(s * 0.345, 0.11, 0.62, 0.1, 0.09, 0.11, 12, 8);
    for (let k = -1; k <= 1; k++) use(M.skin, b, FROG).ball(s * 0.34 + k * 0.085, 0.052, 0.72 - Math.abs(k) * 0.035, 0.054, 0.046, 0.062, 9, 7);
  }
  for (const [x, y, z, r] of [[-0.55, 0.82, -0.3, 0.07], [-0.34, 0.96, -0.42, 0.045], [0.5, 0.86, -0.36, 0.06]]) use(M.skin, b, FROG_D).ball(x, y, z, r, r * 0.6, r, 10, 6);
  // the lower jaw: a broad lip and, inside it, the dark of the mouth
  use(M.skin, b, FROG).lathe(0, 0.88, 0.02, [[0, 0.5], [0.07, 0.62], [0.13, 0.63], [0.15, 0.55]], 34, { capB: false });
  use(M.cloth, b, MOUTH).lathe(0, 0.9, 0.02, [[0, 0.57], [0.11, 0.54], [0.115, 0.01]], 30);
  use(M.gloss, b, hex('#FF9CC6')).torus(0, 1.025, 0.02, 0.585, 0.03, 36, 7, 0, TAU, 'y');
  // tongue (its own bone: flops and curls)
  use(M.gloss, BONES.tongue, TONGUE).ball(0, 0, 0.17, 0.2, 0.038, 0.26, 18, 10);
  use(M.gloss, BONES.tongue, mix(TONGUE, C.plum, 0.18)).tube([[0, 0.035, -0.03], [0, 0.038, 0.33]], 0.011, 5);

  // the head, built round its hinge
  const h = BONES.frogHead, at = (x, y, z) => [x - HINGE[0], y - HINGE[1], z - HINGE[2]];
  use(M.skin, h, FROG).lathe(0, 1.04 - HINGE[1], 0.02 - HINGE[2], [[0, 0.62], [0.1, 0.63], [0.22, 0.55], [0.34, 0.4], [0.42, 0.22], [0.455, 0.02]], 34, { capA: true });
  use(M.cloth, h, MOUTH).lathe(0, 1.025 - HINGE[1], 0.02 - HINGE[2], [[0, 0.02], [0.004, 0.55], [0.016, 0.6]], 30, { capB: false });
  for (const s of [-1, 1]) {
    const [x, y, z] = at(s * LID_AT[0], HINGE[1] + LID_AT[1], HINGE[2] + LID_AT[2]);
    use(M.skin, h, FROG).ball(x, y - 0.075, z - 0.05, 0.215, 0.2, 0.19, 20, 14);
    use(M.gloss, h, W).ball(x, y, z, 0.165, 0.165, 0.15, 22, 16);
    use(M.gloss, h, INK).ball(x - s * 0.015, y - 0.005, z + 0.122, 0.082, 0.092, 0.045, 16, 11);
    use(M.glow, h, W).ball(x - s * 0.015 + 0.028, y + 0.035, z + 0.162, 0.027, 0.028, 0.016, 8, 6);
    use(M.glow, h, W).ball(x - s * 0.015 - 0.028, y - 0.032, z + 0.163, 0.011, 0.012, 0.008, 6, 4);
    use(M.skin, h, hex('#FF9FBC')).ball(...at(s * 0.37, 1.19, 0.44), 0.085, 0.055, 0.035, 12, 8);
    use(M.gloss, h, FROG_D).ball(...at(s * 0.075, 1.32, 0.56), 0.022, 0.018, 0.016, 7, 5);
    // eyelids: a cap that rolls down over the eye
    const l = BONES.lid + (s + 1) / 2;
    use(M.skin, l, FROG).lathe(0, 0, 0, [[0.025, LID_R * 0.99], [LID_R * 0.55, LID_R * 0.85], [LID_R * 0.86, LID_R * 0.54], [LID_R + 0.006, 0.01]], 22, { capB: false });
    use(M.skin, l, FROG).torus(0, 0.025, 0, LID_R * 0.99, 0.012, 22, 5, 0, TAU, 'y');
    const on = (x, z) => [x, Math.sqrt(Math.max(0, (LID_R + 0.008) ** 2 - x * x - z * z)) * 0.99, z]; // a happy closed-eye line: it faces front when the lid is down
    use(M.gloss, l, INK).tube([on(-0.08, 0.045), on(-0.04, 0), on(0, -0.018), on(0.04, 0), on(0.08, 0.045)], 0.012, 5);
  }
  { const [x, y, z] = at(-0.02, 1.48, 0.04); // a little golden crown, between the eyes
    use(M.gloss, h, GOLD).lathe(x + 0.02, y, z, [[0, 0.13], [0.07, 0.14]], 18, { capB: false });
    for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; use(M.gloss, h, GOLD).cone(x + 0.02 + Math.sin(a) * 0.125, y + 0.06, z + Math.cos(a) * 0.125, 0.045, 0.11, 8); use(M.glow, h, [C.rose, C.sky, C.lilac, C.rose, C.mint][k]).ball(x + 0.02 + Math.sin(a) * 0.142, y + 0.035, z + Math.cos(a) * 0.142, 0.02, 0.02, 0.02, 7, 5); }
  }
}
export function bagMesh(m, use) {
  for (let c = 0; c < 5; c++) for (let i = 0; i < 2; i++) {
    const b = BONES.bag + c * 2 + i, col = SEAT_COL[c];
    use(M.cloth, b, col);
    rbox(m, 0, -0.06, 0, 0.19, 0.12, 0.19, { seg: 24, bevel: 0.055, pow: 5, foot: 0.7 });
    use(M.cloth, b, mix(col, W, 0.55)).tube([[-0.085, 0.0, -0.085], [0.085, 0.0, -0.085], [0.085, 0.0, 0.085], [-0.085, 0.0, 0.085], [-0.085, 0.0, -0.085]], 0.01, 5);
    use(M.glow, b, mix(col, W, 0.9));
    flat(m, emblemParts(SEAT_EMBLEM[c], 0.046, 14), 0, 0.0625, 0, 'xz', 0.0008);
  }
}
export function flowerMesh(m, use) {
  for (let k = 0; k < 5; k++) {
    const b = BONES.flower + k, col = FLOWER_COL[k], pale = mix(col, W, 0.45), n = [6, 5, 7, 8, 6][k];
    // petals, each its own flower's shape
    for (let i = 0; i < n; i++) {
      const a = Math.PI / 2 + (i / n) * TAU, c = Math.cos(a), s = Math.sin(a);
      const P = (r, z, w, t) => ({ p: [c * r, s * r, z], rx: w, rz: t });
      const wide = [0.135, 0.15, 0.1, 0.085, 0.125][k], long = [0.36, 0.38, 0.4, 0.37, 0.35][k], tip = k === 1 ? 0.012 : wide * 0.55;
      use(M.cloth, b, i & 1 ? col : mix(col, W, 0.18));
      m.loft([P(0.1, -0.01, 0.045, 0.025), P(long * 0.62, 0.01, wide, 0.035), P(long * 0.9, 0.035, wide * (k === 1 ? 0.45 : 0.85), 0.028), P(long + (k === 1 ? 0.05 : 0.02), 0.06, tip, 0.012)], 10, { capA: false });
    }
    for (let i = 0; i < n; i++) { // a second ring behind, peeping through
      const a = Math.PI / 2 + ((i + 0.5) / n) * TAU;
      use(M.cloth, b, pale).ball(Math.cos(a) * 0.24, Math.sin(a) * 0.24, -0.04, 0.095, 0.095, 0.022, 9, 5);
    }
    // the singing face
    use(M.skin, b, mix(C.butter, W, 0.35)).ball(0, 0, 0.02, 0.17, 0.17, 0.09, 20, 12);
    use(M.gloss, b, GOLD).torus(0, 0, 0.045, 0.165, 0.018, 22, 5, 0, TAU, 'z');
    for (const s of [-1, 1]) {
      use(M.gloss, b, INK).tube([[s * 0.085, 0.02, 0.102], [s * 0.056, 0.052, 0.11], [s * 0.028, 0.02, 0.108]], 0.01, 5);
      use(M.skin, b, hex('#FF9FBC')).ball(s * 0.098, -0.03, 0.088, 0.03, 0.02, 0.015, 9, 6);
    }
    use(M.gloss, b, MOUTH).tube([[-0.036, -0.038, 0.104], [-0.018, -0.054, 0.108], [0, -0.059, 0.11], [0.018, -0.054, 0.108], [0.036, -0.038, 0.104]], 0.008, 5);
    // the halo, a ring of light behind the flower; size 0 until it sings
    const g = BONES.halo + k; // (and with it the wide-open mouth, so a flower only opens its mouth to sing)
    use(M.gloss, g, MOUTH).ball(0, -0.05, 0.11, 0.038, 0.044, 0.016, 12, 9);
    use(M.gloss, g, TONGUE).ball(0, -0.068, 0.121, 0.025, 0.017, 0.008, 8, 5);
    use(M.glow, g, mix(col, W, 0.45)).torus(0, 0, -0.06, 0.48, 0.024, 30, 4, 0, TAU, 'z');
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; use(M.glow, g, mix(col, W, 0.7)); flat(m, emblemParts('spark', 0.045), Math.cos(a) * 0.59, Math.sin(a) * 0.59, -0.05); }
  }
}
/** the push buttons' caps: bone cap + kind */
export const CAP_COL = [C.rose, C.sky, C.mint, C.butter, C.lilac];
export function capMesh(m, use) {
  CAP_COL.forEach((col, k) => {
    const b = BONES.cap + k;
    use(M.gloss, b, mix(col, W, 0.08)).lathe(0, 0, 0, [[0, 0.165], [0.05, 0.165], [0.095, 0.12], [0.115, 0.01]], 24, { capA: true });
    use(M.glow, b, mix(col, W, 0.8));
    flat(m, emblemParts(k === 0 ? 'heart' : k === 4 ? 'flower' : 'spark', 0.052, 14), 0, 0.119, 0, 'xz', 0.0006);
  });
}

export const MESHES = {
  gtiles: { fn: tileMesh, row: 'dance' }, gpins: { fn: pinMesh, row: 'bowl' }, gmarble: { fn: marbleMesh, row: 'bowl' }, gpaint: { fn: paintMesh, row: 'paint' },
  gfrog: { fn: frogMesh, row: 'garden' }, gbags: { fn: bagMesh, row: 'garden' }, gflower: { fn: flowerMesh, row: 'garden' }, gcaps: { fn: capMesh, row: 'garden' },
};
export function buildGameMesh(name, q = 1) { const { m, use } = maker(q); MESHES[name].fn(m, use); return m.packRigged(); }
