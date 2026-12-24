// What moves near spawn: the carousel, the two balls and the friends who hide in the pots.
// Each is ONE mesh on ONE bone row, with every bone's origin at (0,0,0): the game writes each bone's
// matrix directly, so a bone can travel as well as turn. Vertices are therefore local to their bone.
import { TAU } from '../core/math.js';
import { hex, mix, C } from '../brand.js';
import { MeshBuilder, heartOutline, starOutline } from '../gfx/meshbuilder.js';
import { CAROUSEL, RAINBOW, PITCH } from '../world/playground.js';

const W = C.white, INK = hex('#3A1F33');
const M = { cloth: 0, skin: 1, gloss: 5, glow: 6 };

const maker = (q) => {
  const m = new MeshBuilder(q);
  const use = (mat, bone, col) => { m.set({ mat, bone, bone2: bone, weight: 0, tint: 0 }); m.color(col); return m; };
  return { m, use };
};
const eye = (use, bone, x, y, z, r) => {
  use(M.gloss, bone, INK).ball(x, y, z, r * 0.8, r, r * 0.6, 9, 7);
  use(M.glow, bone, W).ball(x + r * 0.25, y + r * 0.35, z + r * 0.5, r * 0.28, r * 0.3, r * 0.22, 6, 4);
};

// ---------------------------------------------------------------- the carousel: bone 0 turns, 1..6 are swans
export function buildCarousel(q = 1) {
  const { m, use } = maker(q), { r, deck, roof, seats } = CAROUSEL, big = q === 1 ? 48 : 24;
  // the deck: a flat flower with alternating petals
  use(M.cloth, 0, C.cream).lathe(0, 0, 0, [[0, r], [deck, r - 0.08], [deck + 0.001, 0.05]], big);
  for (let k = 0; k < seats * 2; k++) {
    const a = (k / (seats * 2)) * TAU;
    use(M.cloth, 0, k & 1 ? C.blush : mix(C.butter, W, 0.35));
    m.ball(Math.sin(a) * (r - 1.2), deck - 0.03, Math.cos(a) * (r - 1.2), 0.82, 0.07, 0.82, 12, 5);
  }
  // candy pole
  use(M.gloss, 0, W).cyl(0, 0, 0, 0.28, roof, 12);
  for (let k = 0; k < 7; k++) use(M.gloss, 0, k & 1 ? C.sky : C.rose).torus(0, 0.7 + k * 0.6, 0, 0.3, 0.07, 14, 5, 0, TAU, 'y');
  // the roof: a ring of coloured wedges up to a gold star
  const n = 12, R = 3.9, peak = roof + 1.7;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU, b = ((k + 1) / n) * TAU, col = k & 1 ? W : C.rose;
    const P = (t, rad, y) => [Math.sin(t) * rad, y, Math.cos(t) * rad];
    use(M.cloth, 0, col);
    m.quad(P(a, R, roof), P(b, R, roof), P(b, R * 0.55, roof + 0.95), P(a, R * 0.55, roof + 0.95), true);
    m.tri3(P(a, R * 0.55, roof + 0.95), P(b, R * 0.55, roof + 0.95), [0, peak, 0], true);
    use(M.cloth, 0, k & 1 ? C.lilac : C.butter).ball(...P((a + b) / 2, R * 0.97, roof - 0.03), 0.27, 0.25, 0.27, 9, 6);
    use(M.glow, 0, RAINBOW[k % 6]).ball(...P(a, R, roof - 0.12), 0.17, 0.17, 0.17, 7, 5);
  }
  use(M.gloss, 0, C.gold).extrude(starOutline(0.75, 0.36), 0.25, 0, peak + 0.65, 0);
  // swans: facing +z, their backs about 0.75 above the deck
  for (let k = 1; k <= seats; k++) {
    const col = mix([C.sky, C.lilac, C.mint, C.peach, C.blush, C.butter][k - 1], W, 0.42);
    use(M.gloss, k, col).ball(0, 0.4, -0.05, 0.42, 0.33, 0.68, 16, 11);
    m.ball(0, 0.56, -0.66, 0.2, 0.3, 0.2, 10, 8); // tail, tipped up
    for (const s of [-1, 1]) use(M.gloss, k, mix(col, W, 0.5)).ball(s * 0.4, 0.45, -0.14, 0.13, 0.24, 0.46, 10, 8);
    use(M.gloss, k, col).tube([[0, 0.45, 0.44], [0, 0.74, 0.74], [0, 1.08, 0.76], [0, 1.3, 0.66]], 0.17, 8, 0.11);
    m.ball(0, 1.36, 0.72, 0.2, 0.19, 0.24, 14, 10);
    use(M.gloss, k, hex('#FFB04F')).ball(0, 1.31, 0.99, 0.085, 0.06, 0.16, 8, 6);
    for (const s of [-1, 1]) eye(use, k, s * 0.14, 1.4, 0.88, 0.05);
    use(M.cloth, k, C.rose).ball(0, 0.73, -0.1, 0.28, 0.06, 0.32, 12, 6); // saddle cushion
    use(M.gloss, k, C.gold).extrude(heartOutline(0.09, 12), 0.05, 0, 1.56, 0.74);
    use(M.gloss, k, C.gold).cyl(0, 0.7, -0.45, 0.045, roof - 1, 6); // its golden pole
  }
  return m.packRigged();
}

// ---------------------------------------------------------------- two big bouncy balls, bone 0 and 1
export function buildBalls(q = 1) {
  const { m, use } = maker(q);
  const sets = [[C.rose, W, C.butter, W, C.sky, W], [C.mint, C.butter, C.lilac, C.mint, C.butter, C.lilac]];
  PITCH.balls.forEach(({ r }, bone) => {
    const col = sets[bone], seg = q === 1 ? 24 : 12;
    use(M.gloss, bone, W);
    // beach-ball wedges: one colour per slice, so you can see it rolling
    m.q = 1; // wedges need exactly `seg` slices
    m.ball(0, 0, 0, r, r, r, seg, q === 1 ? 14 : 8, (cp, nx, nz) => {
      const a = (Math.atan2(nx, nz) + TAU) % TAU;
      return col[Math.floor((a / TAU) * 6 + 0.001) % 6];
    });
    m.q = q;
    for (const s of [-1, 1]) {
      use(M.gloss, bone, C.gold).ball(0, s * r * 0.97, 0, r * 0.24, r * 0.07, r * 0.24, 12, 5);
    }
  });
  return m.packRigged();
}

// ---------------------------------------------------------------- who is in the pots: our own little friends
export const FRIENDS = 5;
const head = (use, bone, col, belly) => {
  use(M.skin, bone, col).ball(0, 0.5, 0, 0.5, 0.47, 0.45, 18, 13);
  use(M.skin, bone, col).ball(0, 0.02, 0, 0.42, 0.34, 0.38, 14, 9);
  use(M.skin, bone, belly).ball(0, 0.34, 0.33, 0.25, 0.18, 0.18, 12, 8); // muzzle
  for (const s of [-1, 1]) {
    use(M.skin, bone, hex('#FF9FBC')).ball(s * 0.34, 0.39, 0.33, 0.085, 0.055, 0.05, 8, 5); // cheeks
    use(M.skin, bone, col).ball(s * 0.34, 0.08, 0.5, 0.14, 0.11, 0.13, 9, 7); // paws over the rim
  }
};
const eyes = (use, bone, y = 0.57, z = 0.41, x = 0.17) => { for (const s of [-1, 1]) eye(use, bone, s * x, y, z, 0.085); };
const nose = (use, bone, col, y = 0.4, z = 0.5) => use(M.gloss, bone, col).ball(0, y, z, 0.055, 0.04, 0.035, 8, 5);
const BUILD = [
  (use, b) => { // bunny
    const col = hex('#FFF4F8');
    head(use, b, col, W); eyes(use, b); nose(use, b, C.rose);
    for (const s of [-1, 1]) {
      use(M.skin, b, col).ball(s * 0.2, 1.22, -0.02, 0.13, 0.42, 0.09, 10, 9);
      use(M.skin, b, C.blush).ball(s * 0.2, 1.22, 0.05, 0.07, 0.31, 0.045, 8, 7);
    }
  },
  (use, b) => { // chick
    const col = hex('#FFE26E');
    head(use, b, col, hex('#FFF0A8')); eyes(use, b);
    use(M.gloss, b, hex('#FF9E4A')).ball(0, 0.39, 0.53, 0.13, 0.075, 0.13, 10, 6);
    for (const [x, y, rz] of [[0, 1.07, 0.09], [-0.12, 1.0, 0.07], [0.12, 1.0, 0.07]]) {
      use(M.skin, b, col).ball(x, y, 0, 0.07, 0.15, rz, 8, 6);
    }
  },
  (use, b) => { // frog
    const col = hex('#8FE39C');
    head(use, b, col, hex('#D9FFC9'));
    for (const s of [-1, 1]) {
      use(M.skin, b, col).ball(s * 0.25, 0.93, 0.12, 0.2, 0.2, 0.18, 12, 9);
      eye(use, b, s * 0.25, 0.95, 0.27, 0.095);
    }
    use(M.gloss, b, INK).tube([[-0.14, 0.4, 0.49], [0, 0.34, 0.52], [0.14, 0.4, 0.49]], 0.022, 5);
  },
  (use, b) => { // kitten
    const col = hex('#C9B4FF');
    head(use, b, col, W); eyes(use, b); nose(use, b, C.rose);
    for (const s of [-1, 1]) {
      use(M.skin, b, col).cone(s * 0.29, 0.84, 0, 0.18, 0.36, 10);
      use(M.skin, b, C.blush).cone(s * 0.29, 0.86, 0.09, 0.09, 0.22, 8);
      for (const up of [0.03, -0.05]) use(M.gloss, b, INK).tube([[s * 0.22, 0.36 + up, 0.47], [s * 0.55, 0.38 + up * 2, 0.34]], 0.012, 4);
    }
  },
  (use, b) => { // bear cub
    const col = hex('#FFC093');
    head(use, b, col, hex('#FFEBD6')); eyes(use, b); nose(use, b, INK, 0.43, 0.51);
    for (const s of [-1, 1]) {
      use(M.skin, b, col).ball(s * 0.36, 0.91, -0.02, 0.19, 0.19, 0.12, 12, 8);
      use(M.skin, b, C.blush).ball(s * 0.36, 0.91, 0.08, 0.1, 0.1, 0.05, 9, 6);
    }
  },
];
export function buildFriends(q = 1) {
  const { m, use } = maker(q);
  BUILD.forEach((f, bone) => {
    f(use, bone);
    if (bone < 2 || bone === 3) { // a bow or two, the brand flourish
      for (const s of [-1, 1]) use(M.cloth, bone, C.rose).ball(s * 0.11 + 0.24, 0.92, 0.3, 0.11, 0.08, 0.06, 9, 6);
      use(M.cloth, bone, W).ball(0.24, 0.92, 0.34, 0.045, 0.05, 0.04, 7, 5);
    }
  });
  return m.packRigged();
}
