// Who lives on the farm. Two meshes, one bone row each. As in playthings.js, every bone's origin is
// (0,0,0) and the game writes each bone's matrix itself, so a part can travel as well as turn.
// Vertices are therefore local to their part: animals face +z, with y = 0 on the ground.
import { TAU } from '../core/math.js';
import { C, mix, hex, FARM } from '../brand.js';
import { skin, ball, limb, patch } from '../gfx/skin.js';
const soft = ball; // (little birds have a scaled ball() of their own)
import { MeshBuilder, heartOutline, starOutline } from '../gfx/meshbuilder.js';

const W = C.white, INK = FARM.ink;
const CLOTH = 0, SKIN = 1, GLOSS = 5, GLOW = 6, PLUSH = 8;
const both = (f) => [1, -1].flatMap(f);

/** bone numbers, one table for each row. 30 bones is all a row holds */
export const YARD = {
  cow: 0, cowHead: 1, cowFore: 2, cowHind: 3, cowTail: 4,
  cart: 5, wheelF: 6, wheelB: 7,
  sheep: 8, sheepN: 3,       // each: body, head, fluff A, fluff B
  pig: 20, pigN: 3,          // each: body, head
  goat: 26, goatHead: 27,
  bunny: 28, bunnyEars: 29,
};
export const COOPERS = {
  big: 0, bigHead: 1, bigWingL: 2, bigWingR: 3,
  hen: 4, henN: 2,           // each: body, head
  chick: 8, chickN: 4,
  duck: 12, duckHead: 13, duckling: 14, ducklingN: 3,
  egg: 17, eggN: 3,
  chum: 20, chumN: 3,        // what hatches: a pink chick, a butterfly, a star frog
  veg: 23, vegN: 4,          // pumpkin, carrot, giant bloom, strawberry
};
/** where things sit on the big ones, so the game can seat a child there */
export const COW_SADDLE = 1.45, HEN_SADDLE = 1.55, CART_SEAT = 0.9;
export const CART_SEATS = [[-0.42, 0.5], [0.42, 0.5], [-0.42, -0.55], [0.42, -0.55]]; // [x, z]
export const WHEEL_R = 0.34;

const HERO = 0.8, FAR = 0.4; // how finely the near and far meshes are cut
const maker = (q) => {
  const m = new MeshBuilder(q < 1 ? FAR : HERO);
  const use = (mat, bone, col) => { m.set({ mat, bone, bone2: bone, weight: 0, tint: 0 }); m.color(col); return m; };
  use.near = q >= 1;
  return { m, use };
};
/** one seamless soft body on one bone: see src/gfx/skin.js */
const plush = (use, m, bone, col, shapes, cell, melt, shade = 0.3) => { use(PLUSH, bone, col); skin(m, shapes, { cell: cell * 1.24, melt, shade }); };
/** a big friendly eye with a shine in it. The same as the ponies and the pots have */
const eye = (use, bone, x, y, z, r) => {
  use(GLOSS, bone, INK).ball(x, y, z, r * 0.8, r, r * 0.6, 8, 6);
  if (use.near) use(GLOW, bone, W).ball(x + r * 0.25, y + r * 0.35, z + r * 0.5, r * 0.28, r * 0.3, r * 0.22, 5, 4);
};
const face = (use, bone, x, y, z, r, cheek = true) => {
  for (const s of [-1, 1]) {
    eye(use, bone, s * x, y, z, r);
    if (cheek && use.near) use(SKIN, bone, hex('#FF9FBC')).ball(s * (x + r * 1.1), y - r * 1.5, z - r * 0.4, r * 0.85, r * 0.55, r * 0.5, 6, 4);
  }
};

// ---------------------------------------------------------------- the cow, who pulls the hay cart
function cow(use, m) {
  const b = YARD.cow;
  plush(use, m, b, FARM.cow, [ball(0, 0.97, 0.22, 0.52, 0.48, 0.52), ball(0, 0.95, -0.4, 0.55, 0.5, 0.48), limb([0, 1.1, 0.5], [0, 1.18, 0.76], 0.3, 0.24), ball(0, 0.53, -0.25, 0.25, 0.14, 0.27, { col: FARM.muzzle }), ...both((s) => [limb([s * 0.11, 0.46, -0.25], [s * 0.11, 0.36, -0.25], 0.05, 0.035, { col: FARM.muzzle, melt: 0.05 })]),
    ...[[0.5, 1.05, -0.35, 0.3, 0.26, 0.28], [-0.5, 1.12, 0.12, 0.26, 0.3, 0.3], [-0.42, 0.85, -0.6, 0.26, 0.24, 0.26], [0.45, 0.8, 0.32, 0.22, 0.2, 0.22], [0.12, 1.4, -0.65, 0.24, 0.2, 0.24]].map((q) => patch(...q, FARM.cowPatch))], 0.085, 0.2, 0.2);
  use(CLOTH, b, C.rose).ball(0, 1.4, -0.08, 0.44, 0.09, 0.46, 14, 7);  // saddle blanket
  m.color(C.butter).ball(0, 1.45, -0.08, 0.3, 0.07, 0.32, 12, 6);
  use(GLOSS, b, C.gold).extrude(heartOutline(0.13, 12), 0.06, 0, 1.52, 0.34);
  for (const s of [-1, 1]) use(CLOTH, b, C.rose).tube([[s * 0.44, 1.38, -0.08], [s * 0.57, 1.0, -0.08]], 0.035, 4);
  const h = YARD.cowHead;
  plush(use, m, h, FARM.cow, [limb([0, 0, 0], [0, 0.18, 0.16], 0.26, 0.22), ball(0, 0.31, 0.28, 0.36, 0.33, 0.32), ball(0, 0.15, 0.55, 0.25, 0.165, 0.17, { col: FARM.muzzle }), ball(0, 0.62, 0.32, 0.12, 0.08, 0.12, { col: FARM.cowPatch, melt: 0.08 }),
    ...both((s) => [limb([s * 0.3, 0.44, 0.2], [s * 0.6, 0.4, 0.2], 0.09, 0.065, { melt: 0.08 }), patch(s * 0.5, 0.39, 0.27, 0.15, 0.05, 0.05, FARM.muzzle), patch(s * 0.27, 0.2, 0.52, 0.07, 0.05, 0.08, hex('#FF9FBC'))]), patch(-0.2, 0.42, 0.5, 0.19, 0.18, 0.22, FARM.cowPatch)], 0.06, 0.12);
  for (const s of [-1, 1]) {
    use(SKIN, h, mix(FARM.muzzle, INK, 0.35)).ball(s * 0.09, 0.19, 0.72, 0.03, 0.045, 0.02, 6, 4);
    use(GLOSS, h, mix(C.gold, W, 0.45)).tube([[s * 0.19, 0.58, 0.24], [s * 0.3, 0.73, 0.24], [s * 0.28, 0.85, 0.3]], 0.065, 7, 0.02);
  }
  face(use, h, 0.17, 0.38, 0.57, 0.072);
  use(CLOTH, h, C.lilac).torus(0, 0.06, 0.1, 0.27, 0.045, 14, 5, 0, TAU, 'y');
  use(GLOSS, h, C.gold).lathe(0, -0.3, 0.38, [[0, 0.13], [0.06, 0.1], [0.19, 0.07], [0.22, 0.02]], 9);
  for (const [bone, sz] of [[YARD.cowFore, 1], [YARD.cowHind, -1]]) for (const s of [-1, 1]) { // legs hang from the hip
    use(SKIN, bone, FARM.cow).tube([[s * 0.3, 0.08, 0], [s * 0.3, -0.5, 0.02 * sz]], 0.15, 9, 0.11);
    use(GLOSS, bone, FARM.roof).lathe(s * 0.3, -0.66, 0.02 * sz, [[0, 0.13], [0.16, 0.115], [0.18, 0.05]], 9);
  }
  use(SKIN, YARD.cowTail, FARM.cow).tube([[0, 0, 0], [0, -0.12, -0.22], [0, -0.55, -0.26]], 0.05, 6, 0.03);
  use(SKIN, YARD.cowTail, FARM.cowPatch).ball(0, -0.64, -0.26, 0.1, 0.15, 0.1, 8, 6);
}

// ---------------------------------------------------------------- the hay cart
function cart(use, m) {
  const b = YARD.cart;
  use(CLOTH, b, FARM.plank).box(0, 0.46, 0, 1.7, 0.16, 2.1);
  use(CLOTH, b, FARM.plank2).quad([-0.85, 0.46, -1.05], [0.85, 0.46, -1.05], [0.85, 0.46, 1.05], [-0.85, 0.46, 1.05]);
  for (const s of [-1, 1]) {
    use(CLOTH, b, C.blush).box(s * 0.86, 0.62, 0, 0.1, 0.34, 2.14);
    use(CLOTH, b, W).tube([[s * 0.86, 0.99, -1.07], [s * 0.86, 0.99, 1.07]], 0.05, 5);
  }
  use(CLOTH, b, C.blush).box(0, 0.62, -1.06, 1.8, 0.34, 0.1);
  for (let k = 0; k < 18; k += use.near ? 1 : 2) { // a bed of hay
    const x = ((k % 4) - 1.5) * 0.4, z = ((k / 4 | 0) - 2) * 0.42 + (k & 1) * 0.08;
    use(CLOTH, b, k % 3 ? FARM.straw : FARM.straw2).ball(x, 0.66, z, 0.27, 0.15 + (k % 3) * 0.02, 0.27, 7, 5);
  }
  for (const [x, z] of CART_SEATS) use(CLOTH, b, C.lilac).ball(x, CART_SEAT - 0.08, z, 0.26, 0.09, 0.26, 10, 5);
  use(CLOTH, b, FARM.wood).tube([[0, 0.55, 1.0], [0, 0.62, 2.2]], 0.07, 5);
  use(GLOSS, b, C.gold).extrude(starOutline(0.16), 0.08, 0, 0.8, -1.14);
  for (const bone of [YARD.wheelF, YARD.wheelB]) { // an axle and its two wheels, spinning about x
    use(CLOTH, bone, FARM.wood).tube([[-1.0, 0, 0], [1.0, 0, 0]], 0.055, 5);
    for (const x of [-1.0, 1.0]) {
      use(CLOTH, bone, FARM.roof).torus(x, 0, 0, WHEEL_R - 0.05, 0.07, 14, 6, 0, TAU, 'x');
      for (let k = 0; use.near && k < 3; k++) {
        const a = k / 3 * Math.PI, y = Math.cos(a) * 0.28, z = Math.sin(a) * 0.28;
        use(CLOTH, bone, W).tube([[x, y, z], [x, -y, -z]], 0.03, 4);
      }
      use(GLOSS, bone, C.gold).ball(x, 0, 0, 0.09, 0.09, 0.09, 7, 5);
    }
  }
}

// ---------------------------------------------------------------- the sheep and the things a brush can do
const PUFFS = [[0, 0.86, 0], [0.27, 0.7, 0.16], [-0.27, 0.7, 0.16], [0.29, 0.68, -0.17], [-0.29, 0.68, -0.17],
  [0, 0.77, -0.33], [0, 0.8, 0.25], [0.31, 0.49, 0], [-0.31, 0.49, 0], [0, 0.55, -0.44], [0, 0.44, 0.34]];
/** bigger, sillier coats. Style numbers match the order in STYLES */
export const STYLES = [
  ['candy', 'rainbow'], ['sunshine', 'blossom'], ['cloud', 'stripes'],
];
const RAINBOW = [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac];
const COATS = {
  candy(use, m, bone) {
    PUFFS.forEach(([x, y, z], k) => use(CLOTH, bone, k & 1 ? C.blush : mix(C.lilac, W, 0.45))
      .ball(x * 1.45, 0.62 + (y - 0.62) * 1.5, z * 1.35, 0.23, 0.22, 0.23, 9, 6));
    use(CLOTH, bone, C.blush).ball(0, 1.3, 0, 0.17, 0.16, 0.17, 9, 6);
    use(GLOSS, bone, C.rose).ball(0, 1.5, 0, 0.09, 0.09, 0.09, 7, 5);
  },
  rainbow(use, m, bone) {
    for (let k = 0; k < 6; k++) {
      const a = (k / 5 - 0.5) * 2.2;
      use(CLOTH, bone, RAINBOW[k]).ball(0, 0.62 + Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.17, 0.2, 0.13, 8, 6);
      for (const s of [-1, 1]) m.ball(s * 0.32, 0.62 + Math.cos(a) * 0.26, Math.sin(a) * 0.43, 0.14, 0.16, 0.12, 7, 5);
    }
  },
  sunshine(use, m, bone) {
    for (let k = 0; k < 10; k++) {
      const a = k / 10 * TAU;
      use(CLOTH, bone, k & 1 ? C.butter : C.peach).ball(Math.sin(a) * 0.55, 0.68 + Math.cos(a) * 0.5, 0.04, 0.17, 0.17, 0.2, 8, 6);
    }
    use(CLOTH, bone, C.butter).ball(0, 0.68, -0.08, 0.46, 0.44, 0.4, 12, 9);
    use(GLOW, bone, C.gold).extrude(starOutline(0.28), 0.1, 0, 1.45, 0);
  },
  blossom(use, m, bone) {
    PUFFS.forEach(([x, y, z], k) => {
      use(CLOTH, bone, mix(C.mint, W, 0.4)).ball(x * 1.2, 0.62 + (y - 0.62) * 1.25, z * 1.2, 0.2, 0.19, 0.2, 8, 6);
      const px = x * 1.55, py = 0.62 + (y - 0.62) * 1.7, pz = z * 1.55;
      for (let j = 0; use.near && j < 4; j++) use(CLOTH, bone, RAINBOW[k % 3 === 0 ? 0 : k % 3 === 1 ? 2 : 5])
        .ball(px + Math.cos(j * 1.57) * 0.07, py, pz + Math.sin(j * 1.57) * 0.07, 0.065, 0.035, 0.065, 5, 4);
      use(GLOSS, bone, C.gold).ball(px, py + 0.03, pz, 0.04, 0.04, 0.04, 5, 4);
    });
  },
  cloud(use, m, bone) {
    const col = mix(C.sky, W, 0.6);
    PUFFS.forEach(([x, y, z], k) => use(CLOTH, bone, k % 3 ? col : W).ball(x * 1.8, 0.68 + (y - 0.62) * 1.35, z * 1.6, 0.3, 0.24, 0.3, 9, 6));
    use(CLOTH, bone, W).ball(0, 0.72, 0, 0.55, 0.4, 0.55, 12, 9);
  },
  stripes(use, m, bone) {
    for (let k = 0; k < 6; k++) {
      const z = -0.45 + k * 0.17, r = 0.5 * Math.sqrt(1 - (z / 0.62) ** 2);
      use(CLOTH, bone, RAINBOW[k]).torus(0, 0.6, z, r, 0.11, 14, 6);
    }
    for (const s of [-1, 1]) use(CLOTH, bone, C.rose).ball(s * 0.15, 1.2, 0.1, 0.17, 0.12, 0.08, 9, 6);
    use(CLOTH, bone, W).ball(0, 1.2, 0.12, 0.07, 0.08, 0.07, 6, 5);
  },
};
function sheep(use, m, k) {
  const b = YARD.sheep + k * 4, h = b + 1;
  for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) {
    use(SKIN, b, FARM.sheepFace).tube([[s * 0.2, 0.4, z], [s * 0.2, 0.05, z]], 0.075, 7, 0.06);
    use(GLOSS, b, FARM.roof).ball(s * 0.2, 0.05, z + 0.02, 0.08, 0.055, 0.09, 6, 4);
  }
  plush(use, m, b, FARM.wool, [ball(0, 0.6, -0.02, 0.36, 0.31, 0.42), ...Array.from({ length: 26 }, (_, i) => { const y = 1 - (i + 0.5) / 13, r = Math.sqrt(1 - y * y), a = i * 2.4; return ball(Math.cos(a) * r * 0.34, 0.6 + y * 0.28, Math.sin(a) * r * 0.4 - 0.02, 0.135, 0.125, 0.135, { col: i & 1 ? FARM.wool : W }); })], 0.052, 0.05, 0.45); // one curly fleece
  plush(use, m, h, FARM.sheepFace, [ball(0, 0.02, 0.12, 0.195, 0.2, 0.19), ball(0, -0.06, 0.26, 0.11, 0.09, 0.08), ...both((s) => [limb([s * 0.16, 0.07, 0.06], [s * 0.34, 0.0, 0.06], 0.062, 0.045), patch(s * 0.115, -0.02, 0.27, 0.04, 0.028, 0.05, hex('#FF9FBC'))])], 0.042, 0.06);
  for (const [x, y, r] of [[0, 0.2, 0.12], [-0.11, 0.16, 0.09], [0.11, 0.16, 0.09]]) use(CLOTH, h, W).ball(x, y, 0.1, r, r, r, 7, 5);
  face(use, h, 0.085, 0.05, 0.295, 0.046);
  use(GLOSS, h, C.rose).ball(0, -0.035, 0.34, 0.028, 0.02, 0.015, 6, 4);
  STYLES[k].forEach((name, i) => COATS[name](use, m, b + 2 + i));
}

// ---------------------------------------------------------------- piglets, the goat and the bunny
function piglet(use, m, k) {
  const b = YARD.pig + k * 2, h = b + 1, col = k === 1 ? mix(FARM.pig, W, 0.35) : FARM.pig;
  plush(use, m, b, col, [ball(0, 0.31, 0.08, 0.23, 0.225, 0.22), ball(0, 0.31, -0.12, 0.24, 0.23, 0.22), ...both((s) => [-0.18, 0.15].map((z) => limb([s * 0.135, 0.22, z], [s * 0.14, 0.055, z], 0.08, 0.058))), ...(k === 2 ? [patch(0.13, 0.42, -0.12, 0.16, 0.14, 0.17, FARM.pig2)] : [])], 0.046, 0.08);
  for (const s of [-1, 1]) for (const z of [-0.18, 0.15]) {
    use(GLOSS, b, FARM.pig2).ball(s * 0.14, 0.035, z + 0.015, 0.062, 0.035, 0.065, 6, 4);
  }
  use(SKIN, b, FARM.pig2).tube([[0, 0.36, -0.33], [0.06, 0.44, -0.39], [-0.02, 0.49, -0.36], [0.02, 0.43, -0.34], [0.07, 0.49, -0.41]], 0.022, 5);
  plush(use, m, h, col, [ball(0, 0.04, 0.08, 0.2, 0.19, 0.18), limb([0, 0, 0.2], [0, -0.005, 0.27], 0.09, 0.085, { col: FARM.pig2, melt: 0.04 }), ...both((s) => [limb([s * 0.12, 0.17, 0.06], [s * 0.18, 0.29, 0.1], 0.065, 0.018, { melt: 0.04 }), patch(s * 0.145, 0.24, 0.12, 0.035, 0.06, 0.035, FARM.pig2), patch(s * 0.135, 0.0, 0.2, 0.04, 0.028, 0.05, hex('#FF9FBC'))])], 0.038, 0.06);
  for (const s of [-1, 1]) {
    use(SKIN, h, mix(FARM.pig2, INK, 0.4)).ball(s * 0.033, 0, 0.352, 0.016, 0.027, 0.01, 5, 4);
  }
  face(use, h, 0.085, 0.09, 0.23, 0.04);
}
function goat(use, m) {
  const b = YARD.goat, h = YARD.goatHead;
  plush(use, m, b, FARM.goat, [ball(0, 0.57, 0.1, 0.235, 0.25, 0.26), ball(0, 0.56, -0.15, 0.245, 0.24, 0.25), limb([0, 0.66, 0.2], [0, 0.78, 0.32], 0.17, 0.12), limb([0, 0.7, -0.34], [0, 0.87, -0.46], 0.06, 0.028), ...both((s) => [-0.23, 0.2].map((z) => limb([s * 0.14, 0.5, z], [s * 0.16, 0.08, z], 0.085, 0.048))), patch(0, 0.76, -0.15, 0.2, 0.16, 0.24, FARM.wood)], 0.052, 0.09);
  for (const s of [-1, 1]) for (const z of [-0.23, 0.2]) {
    use(GLOSS, b, FARM.roof).ball(s * 0.16, 0.045, z + 0.012, 0.06, 0.05, 0.07, 6, 4);
  }
  use(CLOTH, b, C.sky).torus(0, 0.72, 0.27, 0.13, 0.03, 12, 5, 0, TAU, 'y');
  use(GLOSS, b, C.gold).ball(0, 0.6, 0.38, 0.055, 0.06, 0.055, 7, 5);
  plush(use, m, h, FARM.goat, [limb([0, -0.1, -0.06], [0, 0.04, 0.05], 0.12, 0.11), ball(0, 0.1, 0.1, 0.17, 0.165, 0.165), ball(0, 0.03, 0.25, 0.1, 0.085, 0.105), limb([0, -0.03, 0.27], [0, -0.17, 0.24], 0.045, 0.012, { col: W, melt: 0.03 }), ...both((s) => [limb([s * 0.13, 0.13, 0.05], [s * 0.33, 0.05, 0.05], 0.055, 0.03, { melt: 0.04 }), patch(s * 0.11, 0.03, 0.25, 0.04, 0.03, 0.05, hex('#FF9FBC'))])], 0.04, 0.06);
  for (const s of [-1, 1]) {
    use(GLOSS, h, C.gold).tube([[s * 0.07, 0.23, 0.07], [s * 0.11, 0.38, 0.0], [s * 0.14, 0.42, -0.12]], 0.045, 6, 0.012);
  }
  use(GLOSS, h, C.rose).ball(0, 0.05, 0.35, 0.03, 0.022, 0.018, 6, 4);
  face(use, h, 0.082, 0.14, 0.245, 0.042);
}
function bunny(use, m) {
  const b = YARD.bunny, e = YARD.bunnyEars, col = hex('#F3EAFF');
  plush(use, m, b, col, [ball(0, 0.2, -0.05, 0.19, 0.18, 0.22), ball(0, 0.38, 0.13, 0.155, 0.142, 0.14), ball(0, 0.345, 0.235, 0.075, 0.052, 0.05, { col: W }), ball(0, 0.22, -0.28, 0.085, 0.085, 0.08, { col: W, melt: 0.02 }), ...both((s) => [ball(s * 0.095, 0.05, 0.13, 0.055, 0.048, 0.1, { melt: 0.03 }), ball(s * 0.135, 0.1, -0.11, 0.08, 0.1, 0.12), patch(s * 0.12, 0.34, 0.22, 0.036, 0.025, 0.05, hex('#FF9FBC'))])], 0.036, 0.06);
  for (const s of [-1, 1]) {
    use(SKIN, e, col).ball(s * 0.075, 0.17, -0.01, 0.052, 0.19, 0.035, 8, 8);
    use(SKIN, e, C.blush).ball(s * 0.075, 0.17, 0.022, 0.03, 0.14, 0.018, 6, 6);
  }
  face(use, b, 0.066, 0.42, 0.245, 0.033);
  use(GLOSS, b, C.rose).ball(0, 0.37, 0.295, 0.022, 0.016, 0.012, 6, 4);
}
export function buildYard(q = 1) {
  const { m, use } = maker(q);
  cow(use, m); cart(use, m);
  for (let k = 0; k < YARD.sheepN; k++) sheep(use, m, k);
  for (let k = 0; k < YARD.pigN; k++) piglet(use, m, k);
  goat(use, m); bunny(use, m);
  return m.packRigged();
}

// ---------------------------------------------------------------- hens big and small
function bird(use, m, body, head, s, col, tail) { // s: 1 = a little hen
  const P = (x, y, z) => [x * s, y * s, z * s], ball = (x, y, z, rx, ry, rz, a = 10, b = 7) => m.ball(x * s, y * s, z * s, rx * s, ry * s, rz * s, a, b);
  const S = (x, y, z, rx, ry, rz, o) => soft(x * s, y * s, z * s, rx * s, ry * s, rz * s, o);
  plush(use, m, body, col, [S(0, 0.28, 0, 0.195, 0.185, 0.2), S(0, 0.31, -0.12, 0.15, 0.15, 0.16), S(0, 0.38, 0.12, 0.11, 0.12, 0.1), ...[-1, 0, 1].map((k) => S(k * 0.075, 0.45 + (k ? 0 : 0.03), -0.25, 0.06, 0.12, 0.06, { col: k ? col : tail, melt: 0.04 * s })), ...both((q) => [S(q * 0.185, 0.29, -0.03, 0.045, 0.1, 0.14, { col: mix(col, W, 0.4), melt: 0.025 * s })])], 0.044 * s, 0.07 * s);
  for (const x of use.near ? [-1, 1] : []) {
    use(GLOSS, body, FARM.beak).tube([P(x * 0.08, 0.14, 0), P(x * 0.085, 0.02, 0.01)], 0.022 * s, 5);
    for (const t of [-1, 0, 1]) m.tube([P(x * 0.085, 0.02, 0.01), P(x * 0.085 + t * 0.045, 0.012, 0.09)], 0.016 * s, 4);
  }
  use(SKIN, head, col); ball(0, 0.02, 0.02, 0.125, 0.12, 0.12, 12, 9);
  use(GLOSS, head, C.rose); for (const [y, z, r] of [[0.15, 0.06, 0.045], [0.165, 0.0, 0.05], [0.14, -0.06, 0.04]]) ball(0, y, z, r * 0.75, r, r, 7, 5);
  ball(0, -0.06, 0.13, 0.025, 0.045, 0.025, 6, 5);
  use(GLOSS, head, FARM.beak); ball(0, -0.005, 0.15, 0.048, 0.03, 0.055, 8, 5);
  face(use, head, 0.055 * s, 0.035 * s, 0.115 * s, 0.03 * s);
}
function bigHen(use, m) {
  const { big, bigHead, bigWingL, bigWingR } = COOPERS, col = FARM.hen;
  plush(use, m, big, col, [ball(0, 0.96, 0, 0.66, 0.56, 0.66), ball(0, 1.05, 0.36, 0.45, 0.47, 0.42), ball(0, 1.12, -0.5, 0.42, 0.4, 0.34), ...[-2, -1, 0, 1, 2].map((k) => limb([k * 0.13, 1.2, -0.68], [k * 0.25, 1.68 - Math.abs(k) * 0.11, -0.86], 0.12, 0.1, { col: k & 1 ? C.blush : C.butter, melt: 0.08 }))], 0.095, 0.2);
  use(CLOTH, big, C.rose).ball(0, 1.5, -0.12, 0.37, 0.11, 0.4, 14, 7); // her saddle cushion
  m.color(C.lilac).ball(0, 1.56, -0.42, 0.24, 0.14, 0.1, 10, 6);
  use(GLOSS, big, C.gold).extrude(heartOutline(0.1, 12), 0.06, 0, 1.62, 0.22);
  for (const s of [-1, 1]) {
    use(GLOSS, big, FARM.beak).tube([[s * 0.27, 0.52, 0], [s * 0.3, 0.06, 0.03]], 0.075, 7, 0.06);
    for (const t of [-1, 0, 1]) m.tube([[s * 0.3, 0.06, 0.03], [s * 0.3 + t * 0.17, 0.04, 0.32]], 0.05, 5, 0.03);
  }
  plush(use, m, bigHead, col, [limb([0, -0.42, -0.16], [0, -0.05, 0.02], 0.32, 0.26), ball(0, 0.06, 0.05, 0.34, 0.33, 0.32), ...both((s) => [patch(s * 0.24, -0.03, 0.27, 0.07, 0.05, 0.09, hex('#FF9FBC'))])], 0.065, 0.12);
  for (const [y, z, r] of [[0.42, 0.17, 0.12], [0.46, 0.02, 0.14], [0.4, -0.14, 0.11]]) use(GLOSS, bigHead, C.rose).ball(0, y, z, r * 0.7, r, r, 10, 7);
  m.ball(0, -0.17, 0.36, 0.07, 0.12, 0.07, 8, 6);
  use(GLOSS, bigHead, FARM.beak).ball(0, -0.01, 0.39, 0.13, 0.08, 0.15, 12, 8);
  face(use, bigHead, 0.15, 0.11, 0.33, 0.075);
  for (const [bone, s] of [[bigWingL, 1], [bigWingR, -1]]) { // hinged at the shoulder
    use(SKIN, bone, mix(col, W, 0.45)).ball(s * 0.1, -0.2, -0.06, 0.13, 0.34, 0.44, 12, 9);
    for (let k = 0; k < 3; k++) use(SKIN, bone, k & 1 ? C.blush : C.butter).ball(s * 0.14, -0.4 + k * 0.03, -0.22 - k * 0.14, 0.07, 0.15, 0.11, 7, 5);
  }
}
function chick(use, m, bone, col) {
  plush(use, m, bone, col, [ball(0, 0.13, -0.01, 0.105, 0.1, 0.115), ball(0, 0.26, 0.05, 0.088, 0.083, 0.083), limb([0, 0.33, 0.045], [0.012, 0.385, 0.02], 0.016, 0.007, { melt: 0.03 }), limb([0, 0.15, -0.1], [0, 0.2, -0.16], 0.04, 0.012), ...both((s) => [ball(s * 0.098, 0.145, -0.02, 0.026, 0.055, 0.075, { melt: 0.02 })])], 0.03, 0.04);
  for (const s of [-1, 1]) {
    use(GLOSS, bone, FARM.beak).ball(s * 0.045, 0.02, 0.03, 0.035, 0.018, 0.05, 5, 4);
    eye(use, bone, s * 0.037, 0.275, 0.118, 0.022);
    use(SKIN, bone, col);
  }
  use(GLOSS, bone, FARM.beak).ball(0, 0.245, 0.135, 0.028, 0.018, 0.032, 6, 4);
}
function ducks(use, m) {
  const { duck, duckHead, duckling, ducklingN } = COOPERS, col = W;
  plush(use, m, duck, col, [ball(0, 0.11, -0.04, 0.21, 0.165, 0.27), ball(0, 0.13, 0.14, 0.14, 0.14, 0.13), limb([0, 0.16, -0.25], [0, 0.32, -0.38], 0.1, 0.025), ...both((s) => [ball(s * 0.18, 0.16, -0.06, 0.055, 0.09, 0.19, { col: mix(col, C.sky, 0.25), melt: 0.03 })])], 0.045, 0.08);
  plush(use, m, duckHead, col, [limb([0, -0.14, -0.05], [0, 0.04, 0.02], 0.08, 0.07), ball(0, 0.08, 0.04, 0.12, 0.115, 0.115)], 0.034, 0.05);
  use(GLOSS, duckHead, FARM.beak).ball(0, 0.05, 0.19, 0.075, 0.03, 0.09, 9, 5);
  face(use, duckHead, 0.055, 0.11, 0.13, 0.028);
  use(CLOTH, duckHead, C.lilac); for (const s of [-1, 1]) m.ball(s * 0.05, 0.2, 0.02, 0.055, 0.035, 0.028, 7, 5);
  for (let k = 0; k < ducklingN; k++) {
    const b = duckling + k;
    plush(use, m, b, FARM.chick, [ball(0, 0.06, -0.01, 0.1, 0.085, 0.13), ball(0, 0.18, 0.08, 0.077, 0.074, 0.074), limb([0, 0.08, -0.1], [0, 0.14, -0.17], 0.04, 0.012)], 0.03, 0.045);
    use(GLOSS, b, FARM.beak).ball(0, 0.17, 0.155, 0.035, 0.017, 0.042, 6, 4);
    for (const s of [-1, 1]) eye(use, b, s * 0.033, 0.2, 0.138, 0.018);
  }
}
// ---------------------------------------------------------------- eggs, and what comes out of them
function eggs(use, m) {
  const { egg, chum } = COOPERS;
  [[hex('#FFF4E0'), C.rose], [hex('#DDF6FF'), C.lilac], [hex('#E3FBEF'), C.gold]].forEach(([shell, spot], k) => {
    use(GLOSS, egg + k, shell).ball(0, 0.16, 0, 0.14, 0.18, 0.14, 14, 11);
    for (let j = 0; j < 6; j++) {
      const a = j * 2.4, y = 0.09 + (j % 3) * 0.07, r = 0.14 * Math.sqrt(1 - ((y - 0.16) / 0.18) ** 2);
      use(GLOSS, egg + k, spot).ball(Math.sin(a) * r, y, Math.cos(a) * r, 0.032, 0.032, 0.032, 6, 4);
    }
  });
  chick(use, m, chum, hex('#FFB7D8'));
  const fly = chum + 1; // butterfly: flat bright wings, seen from above and in front
  use(SKIN, fly, hex('#8E6BFF')).ball(0, 0, 0, 0.035, 0.035, 0.14, 8, 6);
  m.ball(0, 0.03, 0.14, 0.05, 0.05, 0.05, 7, 5);
  for (const s of [-1, 1]) {
    use(GLOW, fly, C.blush).ball(s * 0.17, 0.05, 0.07, 0.16, 0.025, 0.13, 10, 5);
    use(GLOW, fly, C.sky).ball(s * 0.12, 0.035, -0.1, 0.12, 0.022, 0.09, 8, 5);
    use(GLOW, fly, C.butter).ball(s * 0.21, 0.08, 0.08, 0.05, 0.015, 0.045, 6, 4);
    eye(use, fly, s * 0.028, 0.045, 0.18, 0.016);
  }
  const frog = chum + 2, col = hex('#8FE39C');
  use(SKIN, frog, col).ball(0, 0.11, -0.02, 0.13, 0.1, 0.14, 10, 8);
  for (const s of [-1, 1]) {
    m.ball(s * 0.075, 0.21, 0.07, 0.058, 0.058, 0.055, 8, 6);
    m.ball(s * 0.12, 0.035, -0.04, 0.06, 0.035, 0.1, 7, 5);
    m.ball(s * 0.075, 0.025, 0.12, 0.04, 0.022, 0.055, 6, 4);
    eye(use, frog, s * 0.075, 0.22, 0.115, 0.032);
    use(SKIN, frog, col);
  }
  use(GLOSS, frog, INK).tube([[-0.05, 0.12, 0.112], [0, 0.1, 0.122], [0.05, 0.12, 0.112]], 0.009, 4);
  use(GLOW, frog, C.gold).extrude(starOutline(0.075), 0.035, 0, 0.29, -0.01);
}
// ---------------------------------------------------------------- the giant vegetables
function veg(use, m) {
  const b = COOPERS.veg;
  for (let k = 0; k < 7; k++) { // pumpkin
    const a = k / 7 * TAU;
    use(GLOSS, b, k & 1 ? FARM.orange : mix(FARM.orange, C.butter, 0.3)).ball(Math.sin(a) * 0.34, 0.58, Math.cos(a) * 0.34, 0.44, 0.56, 0.44, 12, 10);
  }
  use(CLOTH, b, FARM.leaf).tube([[0, 1.05, 0], [0.08, 1.35, 0], [0.26, 1.46, 0]], 0.11, 7, 0.06);
  m.ball(-0.26, 1.16, 0.1, 0.27, 0.05, 0.17, 9, 5);
  face(use, b, 0.2, 0.68, 0.76, 0.085, false);
  const c = b + 1; // carrot, mostly out of the ground
  use(GLOSS, c, FARM.orange).lathe(0, 0, 0, [[0, 0.16], [0.35, 0.28], [1.1, 0.42], [1.5, 0.43], [1.72, 0.3], [1.78, 0.02]], 14);
  for (let k = 0; k < 3; k++) use(CLOTH, c, mix(FARM.orange, FARM.ink, 0.12)).torus(0, 0.6 + k * 0.38, 0, 0.34 + k * 0.04, 0.022, 14, 4, 0.4 + k, 2.4 + k, 'y');
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * TAU, x = Math.sin(a), z = Math.cos(a);
    use(CLOTH, c, k & 1 ? FARM.leaf : hex('#A8E6A0')).tube([[0, 1.7, 0], [x * 0.2, 2.2, z * 0.2], [x * 0.55, 2.45, z * 0.55]], 0.07, 6, 0.14);
  }
  face(use, c, 0.15, 1.3, 0.41, 0.07, false);
  const f = b + 2; // a bloom taller than a child
  use(CLOTH, f, FARM.leaf).tube([[0, 0, 0], [0.1, 1.0, 0], [-0.04, 1.9, 0], [0, 2.5, 0.05]], 0.11, 8, 0.08);
  for (const s of [-1, 1]) m.ball(s * 0.38, 0.8 + s * 0.2, 0, 0.36, 0.07, 0.18, 10, 6);
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * TAU;
    use(CLOTH, f, k & 1 ? C.rose : C.blush).ball(Math.cos(a) * 0.52, 2.55 + Math.sin(a) * 0.52, 0.08, 0.31, 0.31, 0.12, 10, 7);
  }
  use(GLOW, f, C.butter).ball(0, 2.55, 0.18, 0.36, 0.36, 0.17, 14, 9);
  face(use, f, 0.13, 2.62, 0.34, 0.06);
  const s = b + 3; // strawberry
  use(GLOSS, s, hex('#FF5F86')).lathe(0, 0, 0, [[0, 0.12], [0.25, 0.42], [0.65, 0.68], [1.0, 0.66], [1.2, 0.45], [1.26, 0.04]], 16);
  for (let k = 0; use.near && k < 18; k++) {
    const y = 0.3 + (k % 4) * 0.23, a = k * 2.4, r = y < 0.65 ? 0.42 + (y - 0.25) * 0.65 : 0.68;
    use(GLOSS, s, C.butter).ball(Math.sin(a) * r, y, Math.cos(a) * r, 0.04, 0.055, 0.04, 5, 4);
  }
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * TAU;
    use(CLOTH, s, FARM.leaf).ball(Math.sin(a) * 0.3, 1.27, Math.cos(a) * 0.3, 0.2, 0.05, 0.2, 8, 5);
  }
  use(CLOTH, s, FARM.leaf).tube([[0, 1.25, 0], [0.04, 1.55, 0]], 0.06, 6, 0.04);
  face(use, s, 0.18, 0.82, 0.65, 0.075, false);
}
export function buildCoopers(q = 1) {
  const { m, use } = maker(q), { hen, henN, chick: chicks, chickN } = COOPERS;
  bigHen(use, m);
  for (let k = 0; k < henN; k++) bird(use, m, hen + k * 2, hen + k * 2 + 1, 1.1, k ? hex('#EFE4FF') : hex('#FFCDB8'), k ? C.lilac : C.peach);
  for (let k = 0; k < chickN; k++) chick(use, m, chicks + k, FARM.chick);
  ducks(use, m); eggs(use, m); veg(use, m);
  return m.packRigged();
}
