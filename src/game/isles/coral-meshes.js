// What moves on Coral Crown Lagoon: the great turtle, the clam lids and their pearls, the sandcastle that
// children build, the fountain rainbow and the hammocks. Every bone's origin is its own joint: the game
// writes each bone's matrix directly (see bone() in coral.js), so a bone can travel as well as turn.
import { TAU } from '../../core/math.js';
import { hex, mix, C } from '../../brand.js';
import { MeshBuilder, heartOutline, starOutline } from '../../gfx/meshbuilder.js';
import * as K from '../../world/isles/coral-kit.js';
import { clamHalf } from '../../world/isles/coral-shore.js';
import { TOWERS, PIT, HAMMOCKS } from '../../world/isles/coral-plan.js';

const { W, GOLD, CORAL, APRICOT, TURQ, AQUA, PEARL, PINK, SAND, SAND2, WOOD2, INK, RAINBOW } = K;
const LIL = C.lilac, ROSE = C.rose, BUTTER = C.butter, CREAM = C.cream;
const MAT = { cloth: 0, skin: 1, gloss: 5, glow: 6 };

const maker = (q) => {
  const m = new MeshBuilder(q);
  const use = (mat, bone, col) => { m.set({ mat, bone, bone2: bone, weight: 0, tint: 0 }); if (col) m.color(col); return m; };
  return { m, use, d: q < 1 ? 1 : 0 };
};

// ---------------------------------------------------------------- the turtle: 0 shell, 1 head, 2..5 flippers, 6 tail
export const TURTLE_JOINTS = [[0, 0, 0], [0, 0.25, 2.55], [2.0, 0.12, 1.55], [-2.0, 0.12, 1.55], [1.75, 0.05, -1.9], [-1.75, 0.05, -1.9], [0, 0.18, -2.85]];
const SHELL = { x: 2.55, z: 3.05, h: 1.3, y: 0.18 };
export const shellTop = (x, z) => SHELL.y + SHELL.h * Math.sqrt(Math.max(0, 1 - (x / SHELL.x) ** 2 - (z / SHELL.z) ** 2));
/** five places to sit: [x, y, z] on the turtle */
export const TURTLE_SEATS = [[0, 0, 1.45], [1.2, 0, 0.15], [-1.2, 0, 0.15], [0.75, 0, -1.4], [-0.75, 0, -1.4]].map(([x, , z]) => [x, shellTop(x, z) + 0.24, z]);
const PLATES = [[0, 0], [0, 1.45], [0, -1.45], [1.25, 0.75], [-1.25, 0.75], [1.25, -0.75], [-1.25, -0.75], [0, 2.5], [0, -2.5], [1.9, 0], [-1.9, 0], [1.15, 1.95], [-1.15, 1.95], [1.15, -1.95], [-1.15, -1.95]];

export function buildTurtle(q = 1) {
  const { m, use, d } = maker(q), skin = hex('#9FE7BC'), skin2 = hex('#C9F4D0'), shell = hex('#3FBFB4'), seam = hex('#2E9AA6');
  const ring = (u, v) => { const a = u * TAU, r = Math.cos(v * Math.PI / 2); return [Math.sin(a) * SHELL.x * r, Math.cos(a) * SHELL.z * r]; };
  use(MAT.gloss, 0);
  K.grid(m, d ? 20 : 36, d ? 5 : 9, (u, v) => { const [x, z] = ring(u, v); return [x, SHELL.y + SHELL.h * Math.sin(v * Math.PI / 2), z]; }, (u, v) => mix(seam, shell, v * 0.8));
  use(MAT.cloth, 0);
  K.grid(m, d ? 20 : 32, d ? 4 : 6, (u, v) => { const [x, z] = ring(u, v); return [x, SHELL.y - 0.72 * Math.sin(v * Math.PI / 2), z]; }, (u, v) => mix(mix(CREAM, BUTTER, 0.35), skin, 1 - v), true);
  // the plates of the shell: rounded six-sided tiles in sea-glass colours
  use(MAT.gloss, 0);
  for (const [k, [cx, cz]] of PLATES.entries()) {
    const R = k < 7 ? 0.68 : 0.46, col = [hex('#8FF0D2'), hex('#7CD8F0'), hex('#B7F2B0'), hex('#C6B6FF')][k % 4];
    K.grid(m, d ? 6 : 12, d ? 2 : 3, (u, v) => {
      const a = u * TAU, hexR = Math.cos(Math.PI / 6) / Math.cos((a % (Math.PI / 3)) - Math.PI / 6), r = R * (1 - v) * (0.7 * hexR + 0.3);
      const x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r, e = 1 - (1 - v) ** 3;
      return [x, shellTop(x * 0.985, z * 0.985) + 0.015 + 0.11 * e, z];
    }, (u, v) => mix(mix(col, C.plum, 0.08), mix(col, W, 0.45), v));
  }
  // a golden rim with pearls
  const rim = []; for (let k = 0; k <= (d ? 20 : 36); k++) { const [x, z] = ring(k / (d ? 20 : 36), 0); rim.push([x * 1.01, SHELL.y, z * 1.01]); }
  use(MAT.gloss, 0, mix(BUTTER, GOLD, 0.3)); K.stem(m, rim, 0.19, d ? 5 : 7);
  if (!d) for (let k = 0; k < 16; k++) { const [x, z] = ring((k + 0.5) / 16, 0); use(MAT.glow, 0, PEARL).ball(x * 1.05, SHELL.y + 0.07, z * 1.05, 0.13, 0.13, 0.13, 6, 4); }
  // five cushions to sit on, each with a little shell to lean against
  for (const [k, [x, y, z]] of TURTLE_SEATS.entries()) {
    const col = [ROSE, BUTTER, LIL, APRICOT, TURQ][k];
    use(MAT.cloth, 0, col).lathe(x, y - 0.3, z, [[0, 0.44], [0.16, 0.52], [0.24, 0.42], [0.25, 0.02]], d ? 10 : 16);
    use(MAT.gloss, 0); m.push(x, y - 0.14, z - 0.46); K.shell(m, 1, { R: 0.62, ribs: d ? 4 : 5, half: 1.2, col: mix(col, W, 0.35), depth: 0.12, rim: null, nv: d ? 2 : 3 }); m.pop();
  }
  // the head: round, friendly, with a shell crown
  use(MAT.skin, 1, skin); K.stem(m, [[0, -0.05, -0.2], [0, 0.35, 0.45], [0, 0.72, 0.9]], 0.62, d ? 8 : 12, 0.55);
  m.ball(0, 0.95, 1.2, 1.02, 0.9, 0.98, d ? 14 : 24, d ? 9 : 16, (cp) => mix(skin, skin2, Math.max(0, -cp)));
  for (const s of [-1, 1]) {
    use(MAT.gloss, 1, W).ball(s * 0.47, 1.14, 1.98, 0.28, 0.31, 0.15, d ? 8 : 14, d ? 6 : 10);
    use(MAT.gloss, 1, INK).ball(s * 0.46, 1.12, 2.08, 0.2, 0.23, 0.1, d ? 8 : 12, d ? 6 : 9);
    use(MAT.glow, 1, W).ball(s * 0.46 + 0.07, 1.21, 2.17, 0.075, 0.08, 0.04, 7, 5);
    use(MAT.glow, 1, W).ball(s * 0.46 - 0.07, 1.04, 2.17, 0.033, 0.035, 0.02, 5, 4);
    use(MAT.cloth, 1, C.blush).ball(s * 0.72, 0.78, 1.9, 0.19, 0.12, 0.09, 8, 6);
    use(MAT.skin, 1, mix(skin, C.plum, 0.12)).torus(s * 0.47, 1.3, 1.99, 0.3, 0.035, d ? 6 : 10, 4, Math.PI * 0.2, Math.PI * 0.8);
  }
  use(MAT.skin, 1, mix(C.plum, skin, 0.15)).torus(0, 0.86, 2.1, 0.33, 0.045, d ? 8 : 16, 5, Math.PI * 1.17, Math.PI * 1.83);
  use(MAT.gloss, 1); m.push(0, 1.66, 1.25); K.shell(m, 1, { R: 0.55, ribs: d ? 5 : 7, half: 1.35, col: PINK, depth: 0.14, nv: 3 }); m.pop();
  use(MAT.glow, 1, PEARL).ball(0, 1.74, 1.34, 0.16, 0.16, 0.16, 8, 6);
  // flippers: broad paddles with pale freckles
  const paddle = (bone, side, len, wide, back) => {
    const dirx = side * Math.sin(back), dirz = Math.cos(back), px = dirz * side, pz = -dirx * side;
    const P = (under) => (u, v) => {
      const k = u * 2 - 1, w = wide * Math.sin(Math.PI * Math.min(0.97, v * 0.8 + 0.14)) * k, r = len * v;
      return [dirx * r + px * w, 0.12 * Math.sin(v * Math.PI) - 0.14 * v * v + (under ? -0.1 : 0.14) * (1 - k * k) * (1 - v * 0.6), dirz * r + pz * w];
    };
    // u runs "across" so that across x along points up for either side
    use(MAT.skin, bone);
    K.grid(m, d ? 5 : 9, d ? 5 : 9, P(false), (u, v) => mix(skin, mix(TURQ, skin, 0.4), v), side < 0);
    K.grid(m, d ? 5 : 9, d ? 5 : 9, P(true), (u, v) => mix(skin2, skin, v), side > 0);
    if (!d) for (const [t, o, s] of [[0.35, 0.3, 0.2], [0.6, -0.25, 0.16], [0.78, 0.15, 0.11]]) m.color(skin2).ball(dirx * len * t + px * wide * o, 0.12 * Math.sin(t * Math.PI) - 0.14 * t * t + 0.13, dirz * len * t + pz * wide * o, s, 0.04, s, 8, 4);
  };
  paddle(2, 1, 2.35, 0.82, 1.15); paddle(3, -1, 2.35, 0.82, 1.15); paddle(4, 1, 1.5, 0.62, 2.45); paddle(5, -1, 1.5, 0.62, 2.45);
  use(MAT.skin, 6, skin); K.stem(m, [[0, 0, 0.3], [0, 0.02, -0.4], [0, 0.18, -0.85]], 0.34, d ? 6 : 9, 0.05);
  return m.packRigged();
}

// ---------------------------------------------------------------- clams: bones 0..4 lids, 5..9 pearls
export const LID_AT = [0, 0.56, -0.95], PEARL_AT = [0, 0.88, 0.02];
export const CLAM_COLS = [PINK, AQUA, mix(LIL, W, 0.3), C.peach, mix(BUTTER, W, 0.2)];
export function buildClams(q = 1) {
  const { m, use, d } = maker(q);
  for (let k = 0; k < 5; k++) {
    const col = CLAM_COLS[k];
    use(MAT.gloss, k);
    clamHalf(m, d ? 1 : 0, (v) => 0.82 * Math.sin(v * Math.PI) * (1 - 0.12 * v) + 0.07 * v, col, mix(col, PEARL, 0.65));
    use(MAT.gloss, k, mix(col, W, 0.4)).ball(0, 0.04, -0.03, 0.34, 0.2, 0.18, d ? 8 : 12, d ? 5 : 8);
    use(MAT.glow, 5 + k, mix(PEARL, col, 0.2)).ball(0, 0, 0, 0.42, 0.42, 0.42, d ? 12 : 20, d ? 8 : 14, (cp) => mix(PEARL, col, Math.max(0, -cp) * 0.6));
    use(MAT.glow, 5 + k, W).ball(0.14, 0.2, 0.3, 0.09, 0.09, 0.05, 7, 5);
  }
  return m.packRigged();
}

// ---------------------------------------------------------------- the sandcastle: 0..11 towers, 12 keep, 13 walls, 14 flags
const TONES = [hex('#FFD9A0'), hex('#F6C788'), hex('#FFE4B5'), hex('#EFBB80')];
export const towerHeight = (k) => 1.35 + (k % 3) * 0.32;
const rel = TOWERS.map(([x, z]) => [x - PIT[0], z - PIT[1]]);
function sandTower(m, use, d, bone, r, h, k) {
  const col = TONES[k % 4], g = d ? 9 : 16;
  use(MAT.cloth, bone, col).lathe(0, -0.1, 0, [[0, r * 1.45, TONES[1]], [0.3, r * 1.08], [h * 0.82, r * 0.9, TONES[2]], [h * 0.88, r * 1.18], [h + 0.1, r * 1.18, TONES[2]], [h + 0.11, r * 0.02]], g);
  if (!d) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + k; m.color(TONES[2]).ball(Math.sin(a) * r * 0.98, h + 0.14, Math.cos(a) * r * 0.98, r * 0.24, r * 0.3, r * 0.24, 6, 5); }
  if (k % 2 === 0) { // a pointed roof with a shell on the tip
    use(MAT.cloth, bone, TONES[3]).lathe(0, h + 0.1, 0, [[0, r * 0.95], [r * 0.7, r * 0.6, TONES[0]], [r * 1.9, 0.03]], g, { capB: false });
    use(MAT.gloss, bone, [PINK, AQUA, LIL][k % 3]).ball(0, h + 0.1 + r * 1.9, 0, 0.11, 0.11, 0.11, 7, 5);
  } else use(MAT.gloss, bone, [PINK, AQUA, LIL][k % 3]).ball(0, h + 0.22, 0, r * 0.42, r * 0.3, r * 0.42, d ? 8 : 12, d ? 5 : 7);
  if (d) return;
  const out = Math.atan2(rel[k % 12][0], rel[k % 12][1]);
  m.push(0, 0, 0, out);
  use(MAT.cloth, bone, hex('#B9835A')).extrude([[-0.14, 0], [0.14, 0], [0.14, 0.22], [0.07, 0.32], [-0.07, 0.32], [-0.14, 0.22]], 0.08, 0, h * 0.46, r * 0.95);
  use(MAT.gloss, bone, [ROSE, TURQ, BUTTER, LIL][k % 4]).ball(0, h * 0.24, r * 1.08, 0.1, 0.1, 0.06, 7, 5);
  m.pop();
}
export function buildCastle(q = 1) {
  const { m, use, d } = maker(q);
  for (let k = 0; k < 12; k++) sandTower(m, use, d, k, 0.46, towerHeight(k), k);
  // the great keep in the middle
  const g = d ? 12 : 26;
  use(MAT.cloth, 12, TONES[0]).lathe(0, -0.1, 0, [[0, 2.0, TONES[1]], [0.4, 1.62], [1.9, 1.45, TONES[2]], [2.05, 1.7], [2.45, 1.7, TONES[2]], [2.46, 1.0, TONES[0]], [3.7, 0.9], [3.85, 1.12, TONES[2]], [4.1, 1.12], [4.11, 0.05]], g);
  for (let i = 0; i < (d ? 6 : 10); i++) { const a = (i / (d ? 6 : 10)) * TAU; m.color(TONES[2]).ball(Math.sin(a) * 1.58, 2.52, Math.cos(a) * 1.58, 0.24, 0.3, 0.24, 6, 5); }
  use(MAT.cloth, 12, TONES[3]).lathe(0, 4.1, 0, [[0, 0.95], [0.6, 0.6, TONES[0]], [2.0, 0.03]], g, { capB: false });
  use(MAT.glow, 12, PEARL).ball(0, 6.2, 0, 0.3, 0.3, 0.3, 10, 7);
  for (const a of [0.8, 2.35, 3.9, 5.5]) { m.push(Math.sin(a) * 1.55, 0, Math.cos(a) * 1.55); use(MAT.cloth, 12, TONES[1]).lathe(0, 0, 0, [[0, 0.52], [3.0, 0.4], [3.2, 0.55], [3.21, 0.4], [4.1, 0.03]], d ? 8 : 12, { capB: false }); use(MAT.gloss, 12, [PINK, AQUA, LIL, BUTTER][Math.floor(a) % 4]).ball(0, 4.12, 0, 0.13, 0.13, 0.13, 6, 5); m.pop(); }
  use(MAT.cloth, 12, hex('#B9835A')).extrude([[-0.42, 0], [0.42, 0], [0.42, 0.65], [0.3, 0.92], [0, 1.02], [-0.3, 0.92], [-0.42, 0.65]], 0.12, 0, 0, 1.64);
  use(MAT.gloss, 12, ROSE).extrude(heartOutline(0.3, d ? 10 : 18), 0.12, 0, 1.55, 1.56);
  // walls between the towers, with a gate on the side the children come from
  for (let k = 0; k < 12; k++) {
    const [ax, az] = rel[k], [bx, bz] = rel[(k + 1) % 12], len = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax), gate = k === 5;
    m.push((ax + bx) / 2, 0, (az + bz) / 2, ry);
    if (gate) { use(MAT.cloth, 13, TONES[2]).torus(0, 0.55, 0, len * 0.34, 0.16, d ? 8 : 14, 6, 0, Math.PI, 'z'); use(MAT.gloss, 13, BUTTER).extrude(starOutline(0.24), 0.1, 0, 1.42, 0); }
    else {
      use(MAT.cloth, 13, TONES[k % 2]).box(0, -0.1, 0, len - 0.6, 0.82, 0.36);
      for (let i = 0; i < 3; i++) m.color(TONES[2]).box((i - 1) * len * 0.22, 0.72, 0, len * 0.12, 0.2, 0.4);
      if (!d) use(MAT.gloss, 13, [PINK, AQUA, LIL][k % 3]).ball(0, 0.32, 0.2, 0.13, 0.11, 0.07, 7, 5).ball(0, 0.32, -0.2, 0.13, 0.11, 0.07, 7, 5);
    }
    m.pop();
  }
  // flags on every second tower and on the keep
  const flag = (x, y, z, col, s) => {
    use(MAT.cloth, 14, WOOD2); K.stem(m, [[x, y, z], [x, y + 1.0 * s, z]], 0.035, 4);
    use(MAT.cloth, 14, col); m.quad([x, y + 0.98 * s, z], [x + 0.7 * s, y + 0.8 * s, z], [x + 0.68 * s, y + 0.7 * s, z], [x, y + 0.52 * s, z], true);
  };
  for (let k = 0; k < 12; k += 2) flag(rel[k][0], towerHeight(k) + 0.85, rel[k][1], RAINBOW[k / 2], 1);
  flag(0, 6.3, 0, ROSE, 1.6);
  return m.packRigged();
}

// ---------------------------------------------------------------- the rainbow over the fountains: bone 10 of the hammocks' row
export function buildBow(q = 1) {
  const { m, use, d } = maker(q);
  for (const [k, col] of RAINBOW.entries()) use(MAT.glow, 10, col).torus(0, 0, 0, 7.2 - k * 0.38, 0.2, d ? 20 : 44, d ? 4 : 6, 0, Math.PI, 'z');
  for (const s of [-1, 1]) for (const [x, y, r] of [[0, 0.3, 0.85], [0.75, 0.05, 0.6], [-0.75, 0.1, 0.62], [0.2, 0.8, 0.55]]) use(MAT.glow, 10, hex('#FDF2FF')).ball(s * 6.25 + x, y, 0.05, r, r * 0.85, r * 0.8, d ? 8 : 12, d ? 5 : 8);
  return m.packRigged();
}

// ---------------------------------------------------------------- hammocks: beds are bones 0..4, posts 5..9
export const ROPE_Y = 1.3, SAG = 0.62;
export function buildSwings(q = 1) {
  const { m, use, d } = maker(q);
  for (let k = 0; k < HAMMOCKS.length; k++) {
    const cols = [[ROSE, PINK], [TURQ, CREAM], [LIL, CREAM], [APRICOT, BUTTER], [TURQ, AQUA]][k % 5];
    const P = (under) => (u, v) => { const x = (u * 2 - 1) * 1.3, z = (v * 2 - 1) * 0.55 * (1 - 0.45 * (x / 1.3) ** 4); return [x, -SAG + 0.42 * (x / 1.3) ** 4 + 0.2 * (z / 0.55) ** 2 - (under ? 0.05 : 0), z]; };
    const tone = (u) => cols[Math.floor(u * 8.999) & 1];
    use(MAT.cloth, k);
    // u runs towards +x, v towards +z: the plain grid faces down
    K.grid(m, d ? 9 : 18, d ? 3 : 5, P(false), tone, true); K.grid(m, d ? 9 : 18, d ? 3 : 5, P(true), (u) => mix(tone(u), C.plum, 0.15));
    for (const s of [-1, 1]) {
      use(MAT.cloth, k, SAND2);
      for (const z of [-0.3, 0, 0.3]) K.stem(m, [[s * 1.3, -SAG + 0.42 + 0.06, z], [s * 1.62, 0, 0]], 0.022, 3);
      use(MAT.cloth, k, cols[0]); K.stem(m, [[s * 1.3, -SAG + 0.47, -0.3], [s * 1.3, -SAG + 0.47, 0.3]], 0.055, 5);
      if (!d) for (let i = 0; i < 6; i++) m.color(cols[1]).ball((i - 2.5) * 0.36, -SAG + 0.12 + 0.2 * ((i - 2.5) / 3.6) ** 4, s * 0.55, 0.055, 0.09, 0.055, 5, 4);
      // the post: a bent coral with a pearl
      use(MAT.gloss, 5 + k, k & 1 ? CORAL : mix(LIL, W, 0.2)); K.stem(m, [[s * 1.86, -ROPE_Y - 0.15, 0], [s * 1.72, -ROPE_Y * 0.4, 0], [s * 1.62, 0.04, 0]], 0.14, d ? 5 : 8, 0.09);
      use(MAT.glow, 5 + k, PEARL).ball(s * 1.62, 0.12, 0, 0.13, 0.13, 0.13, d ? 6 : 10, d ? 4 : 7);
    }
    use(MAT.cloth, k, mix(cols[1], W, 0.5)).ball(-0.82, -SAG + 0.2, 0, 0.3, 0.14, 0.34, d ? 8 : 12, d ? 5 : 7);
  }
  return m.packRigged();
}
