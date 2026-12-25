// Everything on the airship that moves: propellers and flags, lanterns that change colour, the ship's wheel,
// bells, levers, the chandelier, the cake, the map's glow, the petal lift. Each mesh is one bone row; a bone's
// vertices sit round its own pivot, so the game can place it anywhere.
import { TAU } from '../core/math.js';
import { mix, C } from '../brand.js';
import { MeshBuilder, heartOutline, starOutline } from '../gfx/meshbuilder.js';
import { ENV, envPoint, envProfile, LAMPS, LAMP_H, deckHalf } from '../world/airship-plan.js';
import { TILES, TILE_COL, TABLE } from '../world/airship-rooms.js';
import { W, CREAM, GOLD, GLOW, WOOD, RAINBOW, pale, ringFlat, picture, circle, rug } from '../world/airship-kit.js';

export const PART_ROW = { outer: 136, lamps: 137, inner: 138, lift: 139 };
const M = { cloth: 0, gloss: 5, glow: 6 };

/** bones: outer */
export const PROPS_AT = [[-13.7, -2.3, -16], [13.7, -2.3, -16], [-13.7, -2.3, 17], [13.7, -2.3, 17]];
export const TAIL_PROP = [0, ENV.y - 1.5, ENV.z - ENV.b - 1.4];
const top = (z) => ENV.y + ENV.ry * envProfile((z - ENV.z) / (z < ENV.z ? ENV.b : ENV.f));
/** flags: [x, y, z] of the top of each pole, and how long the pole is below it */
export const FLAGS = [[0, top(-12) + 3, -12], [0, top(3) + 3.6, 3], [0, top(17) + 3, 17], [-7.15, 8.9, 26.15], [7.15, 8.9, 26.15], [0, 3.3, 40.6], [-6.6, 5.0, -28], [6.6, 5.0, -28]];
/** lanterns that hang by themselves under the hull and the balloon */
export const HANGING = [
  ...[-18, -6, 6, 18].flatMap((z) => [-1, 1].map((s) => [s * (deckHalf(z) * 0.62), -7.6 + (Math.abs(z) > 12 ? 1.2 : 0), z])),
  ...[-20, -10, 2, 14, 24].flatMap((z) => [-1, 1].map((s) => { const p = envPoint((z - ENV.z) / (z < ENV.z ? ENV.b : ENV.f), s > 0 ? 0.42 : TAU - 0.42); return [p[0], p[1] - 1.1, p[2]]; })),
];
/** bones: inner */
export const BONE = { wheel: 0, bell: 1, lever: 4, chandelier: 6, spoon: 7, plate: 8, oven: 9, tile: 10, slice: 17, note: 22 };

const maker = () => {
  const m = new MeshBuilder();
  const use = (bone, col, mat = M.cloth, tint = 0) => { m.set({ mat, bone, bone2: bone, weight: 0, tint }); m.color(col); return m; };
  return { m, use };
};

export function buildOuter() {
  const { m, use } = maker();
  const prop = (bone, R, blades) => {
    use(bone, GOLD, M.gloss).ball(0, 0, 0, R * 0.2, R * 0.2, R * 0.24, 12, 8);
    m.ball(0, 0, -R * 0.26, R * 0.1, R * 0.1, R * 0.14, 8, 6);
    for (let k = 0; k < blades; k++) {
      const a = (k / blades) * TAU, c = Math.cos(a), s = Math.sin(a), P = (r, w, z) => [c * r - s * w, s * r + c * w, z];
      const col = k & 1 ? CREAM : C.rose;
      use(bone, col, M.gloss).loft([
        { p: P(R * 0.15, 0, 0), rx: R * 0.06, rz: R * 0.05 }, { p: P(R * 0.45, R * 0.08, 0.04), rx: R * 0.17, rz: R * 0.045 },
        { p: P(R * 0.8, R * 0.1, 0.02), rx: R * 0.2, rz: R * 0.035 }, { p: P(R, R * 0.04, 0), rx: R * 0.05, rz: R * 0.02 },
      ], 8);
    }
  };
  for (let k = 0; k < 4; k++) prop(k, 2.3, 4);
  prop(4, 3.4, 5);
  FLAGS.forEach((_, k) => { // pennants, streaming along +x from their pole
    const bone = 5 + k, col = RAINBOW[k % 6], n = 4, L = 2.6, H = 1.3;
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n, wave = (t) => Math.sin(t * Math.PI * 1.6) * 0.22 * t;
      const P = (t, v) => [L * t, -H * (0.5 + (v - 0.5) * (1 - t * 0.85)), wave(t)];
      use(bone, i & 1 ? pale(col, 0.45) : col, M.glow).quad(P(a, 1), P(b, 1), P(b, 0), P(a, 0), true);
    }
    use(bone, GOLD, M.gloss).ball(0, 0.12, 0, 0.14, 0.14, 0.14, 8, 6);
  });
  return m.packRigged();
}

export function buildLamps() {
  const { m, use } = maker();
  const lamp = (x, y, z, r) => {
    use(0, W, M.glow, 1).ball(x, y, z, r, r * 1.08, r, 8, 5);
    use(0, GOLD, M.gloss).cyl(x, y - r * 1.2, z, r * 0.38, r * 0.2, 4, r * 0.5);
    m.cyl(x, y + r * 0.98, z, r * 0.5, r * 0.2, 4, r * 0.34);
  };
  for (const [x, z] of LAMPS) lamp(x, LAMP_H + 0.29, z, 0.3);
  for (const [x, y, z] of HANGING) {
    lamp(x, y, z, 0.48);
    use(0, C.cream).cyl(x, y + 0.55, z, 0.025, 1.0, 3);
  }
  return m.packRigged();
}

export function buildInner() {
  const { m, use } = maker();
  // the ship's wheel, facing -z
  use(BONE.wheel, WOOD, M.gloss).torus(0, 0, 0, 0.82, 0.1, 24, 6);
  use(BONE.wheel, GOLD, M.gloss).torus(0, 0, -0.02, 0.62, 0.035, 18, 3);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU, c = Math.cos(a), s = Math.sin(a);
    use(BONE.wheel, WOOD, M.gloss).tube([[0, 0, 0], [c * 0.82, s * 0.82, 0]], 0.055, 5);
    m.tube([[c * 0.86, s * 0.86, 0], [c * 1.1, s * 1.1, 0]], 0.05, 6, 0.085);
    use(BONE.wheel, RAINBOW[k % 6], M.glow).ball(c * 1.14, s * 1.14, 0, 0.085, 0.085, 0.085, 7, 5);
  }
  use(BONE.wheel, GOLD, M.gloss).ball(0, 0, 0, 0.2, 0.2, 0.16, 12, 8);
  use(BONE.wheel, C.rose, M.glow).extrude(heartOutline(0.12, 12), 0.06, 0, 0, -0.17);
  // three bells, each hanging from its own pivot
  for (let k = 0; k < 3; k++) {
    const b = BONE.bell + k;
    use(b, GOLD, M.gloss).lathe(0, -0.72, 0, [[0, 0.4], [0.07, 0.36], [0.2, 0.27], [0.45, 0.22], [0.56, 0.12], [0.6, 0.02]], 14, { open: true });
    use(b, C.plum).ball(0, -0.72, 0, 0.09, 0.09, 0.09, 6, 5);
    use(b, [C.rose, C.mint, C.sky][k], M.gloss).cyl(0, -0.14, 0, 0.035, 0.18, 5);
    m.torus(0, -0.42, 0, 0.245, 0.035, 14, 4, 0, TAU, 'y');
  }
  // two levers with sweet knobs
  for (let k = 0; k < 2; k++) {
    const b = BONE.lever + k;
    use(b, GOLD, M.gloss).cyl(0, 0, 0, 0.05, 0.6, 7);
    use(b, k ? C.sky : C.rose, M.gloss).ball(0, 0.68, 0, 0.14, 0.14, 0.14, 10, 8);
    use(b, CREAM, M.gloss).ball(0, 0, 0, 0.11, 0.07, 0.11, 8, 5);
  }
  // the chandelier: two golden tiers of flower lamps and hanging jewels
  const ch = BONE.chandelier;
  use(ch, GOLD, M.gloss).lathe(0, -1.5, 0, [[0, 0.08], [0.15, 0.3], [0.35, 0.12], [1.05, 0.08], [1.25, 0.26], [1.45, 0.06]], 12);
  for (const [R, y, n] of [[1.55, -1.25, 9], [0.9, -0.55, 6]]) {
    use(ch, GOLD, M.gloss).torus(0, y, 0, R, 0.07, 20, 4, 0, TAU, 'y');
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU, x = Math.sin(a) * R, z = Math.cos(a) * R;
      use(ch, GOLD, M.gloss).tube([[0, y - 0.25, 0], [x * 0.5, y - 0.38, z * 0.5], [x, y, z]], 0.035, 3);
      use(ch, C.blush, M.gloss).lathe(x, y + 0.02, z, [[0, 0.07], [0.08, 0.17], [0.13, 0.19]], 8);
      use(ch, GLOW, M.glow).ball(x, y + 0.24, z, 0.085, 0.15, 0.085, 6, 4);
      use(ch, RAINBOW[k % 6], M.glow).ball(x, y - 0.3, z, 0.07, 0.11, 0.07, 5, 4);
    }
  }
  use(ch, C.sky, M.glow).ball(0, -1.66, 0, 0.16, 0.24, 0.16, 8, 7);
  // the wooden spoon in the mixing bowl
  use(BONE.spoon, WOOD, M.gloss).tube([[0, 0, 0], [0.16, 0.42, 0]], 0.04, 5);
  m.ball(0, -0.03, 0, 0.11, 0.06, 0.09, 8, 5);
  // the cake: a plate, and five slices that can be shared one by one
  use(BONE.plate, CREAM, M.gloss).lathe(0, 0, 0, [[0, 0.2], [0.09, 0.14], [0.14, 0.78], [0.17, 0.76]], 22);
  for (let k = 0; k < 5; k++) {
    const b = BONE.slice + k, a0 = (k / 5) * TAU + 0.02, a1 = ((k + 1) / 5) * TAU - 0.02, n = 5;
    const P = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
    for (const [r, y0, y1, side, lid] of [[0.64, 0.17, 0.36, C.butter, C.rose], [0.64, 0.36, 0.47, C.rose, C.blush], [0.4, 0.47, 0.7, C.butter, pale(C.lilac, 0.2)]]) {
      for (let i = 0; i < n; i++) {
        const a = a0 + ((a1 - a0) * i) / n, c = a0 + ((a1 - a0) * (i + 1)) / n;
        use(b, side).quad(P(a, r, y0), P(c, r, y0), P(c, r, y1), P(a, r, y1));
        use(b, lid, M.gloss).tri3([0, y1, 0], P(a, r, y1), P(c, r, y1));
      }
      use(b, pale(side, 0.35)).quad(P(a0, 0, y0), P(a0, r, y0), P(a0, r, y1), P(a0, 0, y1), true);
      m.quad(P(a1, r, y0), P(a1, 0, y0), P(a1, 0, y1), P(a1, r, y1), true);
    }
    const mid = (a0 + a1) / 2, c = P(mid, 0.27, 0.7);
    use(b, RAINBOW[k]).cyl(c[0], 0.7, c[2], 0.022, 0.17, 5);
    use(b, GLOW, M.glow).ball(c[0], 0.93, c[2], 0.035, 0.065, 0.035, 6, 5);
    use(b, C.rose, M.gloss).ball(...P(mid, 0.55, 0.52), 0.065, 0.065, 0.065, 7, 5);
  }
  // the warm light in the oven window
  use(BONE.oven, C.peach, M.glow);
  picture(m, [0, 0, 0], [0, 0, 1], [0, 1, 0], [1, 0, 0], circle(1, 14, 0.42, 0.23));
  // a golden ring and a star that light up on each tile of the map
  TILES.forEach((t, k) => {
    const b = BONE.tile + k;
    use(b, mix(TILE_COL[k], W, 0.3), M.glow);
    ringFlat(m, 0, 0, 0, t.r * 0.84, t.r * 1.03, 14);
    use(b, GOLD, M.glow).extrude(starOutline(0.22, 0.1), 0.06, 0, 1.0, 0);
  });
  return m.packRigged();
}

/** five petal seats (bones 0-4) and the springy heart of the launch flower (bone 5) */
export function buildLift() {
  const { m, use } = maker();
  for (let k = 0; k < 5; k++) {
    const col = [C.rose, C.butter, C.lilac, C.mint, C.sky][k];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU, P = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
      use(k, i & 1 ? pale(col, 0.3) : col, M.gloss).loft([
        { p: P(0.2, 0), rx: 0.22, rz: 0.08 }, { p: P(0.7, 0.04), rx: 0.46, rz: 0.08 }, { p: P(1.05, 0.2), rx: 0.3, rz: 0.06 }, { p: P(1.2, 0.42), rx: 0.03, rz: 0.02 },
      ], 8);
    }
    use(k, GOLD, M.gloss).lathe(0, -0.06, 0, [[0, 0.3], [0.08, 0.52], [0.16, 0.48], [0.18, 0.02]], 14);
    use(k, pale(col, 0.55), M.glow).lathe(0, -0.5, 0, [[0, 0.02], [0.2, 0.14], [0.44, 0.3]], 10);
  }
  use(5, C.butter, M.gloss).lathe(0, 0, 0, [[0, 0.95], [0.12, 0.9], [0.22, 0.6], [0.25, 0.02]], 18);
  use(5, C.rose, M.glow);
  rug(m, 0, 0.265, 0, starOutline(0.55, 0.26));
  return m.packRigged();
}
