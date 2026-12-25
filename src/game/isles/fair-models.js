// Everything at the fair that moves, as rigged meshes: a bone per moving part, every vertex local to its bone.
import { TAU } from '../../core/math.js';
import { hex, mix, C, PLAYERS } from '../../brand.js';
import { MeshBuilder } from '../../gfx/meshbuilder.js';
import { rbox } from '../../world/props.js';
import { W, CREAM, GOLD, ROSE, BUTTER, SKY, MINT, LILAC, PEACH, BLUSH, DEEP, BERRY, RED, PLANK, BRIGHT, tint, shade, revolve, bulb, star3d } from '../../world/isles/fair-kit.js';
import { CUPS, SWINGS, SWAN, BUMPER } from '../../world/isles/fair-plan.js';

const INK = hex('#3A1F33');
const M = { cloth: 0, skin: 1, gloss: 5, glow: 6, plush: 8 };
const maker = (q) => {
  const m = new MeshBuilder(q);
  const use = (mat, bone, col) => { m.set({ mat, bone, bone2: bone, weight: 0, tint: 0 }); m.color(col); return m; };
  return { m, use, n: (a, b) => (q >= 1 ? a : b) };
};
const around = (n, f) => { for (let k = 0; k < n; k++) { const a = (k / n) * TAU; f(Math.sin(a), Math.cos(a), k, a); } };

// ---------------------------------------------------------------- the coaster train: three star cars, two seats each
export const CAR_GAP = 2.9, CARS = 3;
export const CAR_SEAT = [0.37, 0.72, -0.25];      // sideways, up to the cushion, back (from the rail tops)
const CAR_COL = [[ROSE, BUTTER, CREAM], [BUTTER, ROSE, LILAC], [SKY, CREAM, BUTTER]];
export function buildCars(q = 1) {
  const { m, use, n } = maker(q);
  for (let car = 0; car < CARS; car++) {
    const [body, trim, soft] = CAR_COL[car], b = car;
    // a plump star for a chassis, one point to the front
    use(M.gloss, b, body);
    const k = (th) => 0.66 + 0.34 * Math.pow((Math.cos(th * 5) + 1) / 2, 1.6);
    m.loft([[0.08, 0.95], [0.11, 1.22], [0.24, 1.33], [0.36, 1.22], [0.42, 0.95]].map(([y, r]) => ({ p: [0, y, 0], rx: r, rz: r })), 40, { flat: true, wave: (_, th) => [k(th)] });
    use(M.gloss, b, shade(body, 0.1));
    for (const s of [1, -1]) rbox(m, s * 0.8, 0.34, -0.06, 0.22, 0.62, 1.66, { seg: n(20, 12), bevel: 0.1, pow: 3.4 });
    use(M.gloss, b, body); rbox(m, 0, 0.34, 0.72, 1.78, 0.62, 0.34, { seg: n(24, 14), bevel: 0.16, pow: 3.2 }); rbox(m, 0, 0.34, -0.78, 1.78, 0.56, 0.28, { seg: n(24, 14), bevel: 0.12, pow: 3.2 });
    m.ball(0, 0.66, 0.86, 0.72, 0.34, 0.42, n(18, 10), n(12, 7));
    use(M.cloth, b, soft); rbox(m, 0, 0.25, -0.05, 1.5, 0.15, 1.5, { seg: n(16, 10), bevel: 0.04, pow: 8 });
    // gold piping round the top of the tub
    use(M.gloss, b, GOLD);
    m.tube([[-0.82, 0.97, 0.62], [-0.83, 0.99, -0.1], [-0.82, 0.93, -0.7], [-0.55, 0.91, -0.9], [0, 0.93, -0.94], [0.55, 0.91, -0.9], [0.82, 0.93, -0.7], [0.83, 0.99, -0.1], [0.82, 0.97, 0.62]], 0.05, n(8, 5));
    m.tube([[-0.82, 0.97, 0.62], [-0.6, 1.0, 0.86], [0, 1.0, 0.94], [0.6, 1.0, 0.86], [0.82, 0.97, 0.62]], 0.05, n(8, 5));
    m.tube([[-0.78, 0.86, 0.18], [-0.72, 1.1, 0.34], [0, 1.14, 0.38], [0.72, 1.1, 0.34], [0.78, 0.86, 0.18]], 0.042, n(7, 5)); // the lap bar
    for (const s of [1, -1]) { // two seats
      const x = s * CAR_SEAT[0];
      use(M.cloth, b, mix(trim, W, 0.25)); rbox(m, x, 0.52, CAR_SEAT[2], 0.6, 0.2, 0.56, { seg: n(18, 10), bevel: 0.08 }); rbox(m, x, 0.6, -0.6, 0.6, 0.62, 0.18, { seg: n(18, 10), bevel: 0.09 });
      use(M.gloss, b, GOLD); star3d(m, x, 1.02, -0.71, 0.13, 0.04, GOLD);
    }
    // the face of the car: a star badge and two shining lamps
    use(M.glow, b, GOLD); star3d(m, 0, 0.7, 1.3, 0.3, 0.09, BUTTER);
    for (const s of [1, -1]) { use(M.glow, b, hex('#FFF3C0')).ball(s * 0.5, 0.56, 1.13, 0.13, 0.13, 0.1, n(12, 8), n(8, 6)); use(M.gloss, b, GOLD).torus(s * 0.5, 0.56, 1.14, 0.135, 0.025, n(16, 10), 5); }
    use(M.glow, b, W); around(n(10, 6), (sx, sz, i) => bulb(m, sx * 1.2 * k(Math.atan2(sx, sz)), 0.25, sz * 1.2 * k(Math.atan2(sx, sz)), 0.07, BRIGHT[i % 6]));
    // wheels, and the drawbar to the car behind
    use(M.cloth, b, hex('#5B3A6E'));
    for (const x of [-0.56, 0.56]) for (const z of [-0.6, 0.6]) m.torus(x, 0.17, z, 0.12, 0.065, n(14, 8), n(8, 5), 0, TAU, 'x');
    if (car < CARS - 1) { use(M.gloss, b, GOLD).tube([[0, 0.24, -1.0], [0, 0.24, -1.7]], 0.07, n(7, 5)); m.ball(0, 0.24, -1.7, 0.13, 0.13, 0.13, n(10, 6), n(7, 4)); }
    // a star on a wand at the back, so the next rider has something to follow
    use(M.gloss, b, CREAM).tube([[0, 0.9, -0.92], [0, 1.45, -1.02]], 0.035, n(6, 4)); use(M.glow, b, GOLD); star3d(m, 0, 1.6, -1.03, 0.22, 0.07, BUTTER);
  }
  return m.packRigged();
}

// ---------------------------------------------------------------- the sky swings: bone 0 the crown, 1.. the chairs
export function buildSwings(q = 1) {
  const { m, use, n } = maker(q), L = SWINGS.chain, A = SWINGS.arm;
  use(M.gloss, 0, ROSE);
  revolve(m, 0, 0, 0, [[0.05, 4.25], [0.35, 3.95], [0.95, 2.6], [1.45, 1.25], [1.72, 0.66]], n(24, 16), (i, j) => ((j >> (q >= 1 ? 0 : 1)) & 1 ? CREAM : ROSE), { inside: true });
  revolve(m, 0, 0, 0, [[-0.2, 0.68], [0.05, 0.82], [0.4, 0.68]], n(20, 12), GOLD);
  revolve(m, 0, 0, 0, [[1.68, 0.7], [1.9, 0.82], [2.05, 0.6]], n(20, 12), GOLD);
  around(n(24, 12), (sx, sz, k) => { use(M.cloth, 0, k & 1 ? BUTTER : SKY).ball(sx * 4.24, -0.02, sz * 4.24, 0.52, 0.3, 0.52, n(10, 6), n(6, 4)); use(M.glow, 0, W); bulb(m, sx * 4.34, -0.34, sz * 4.34, 0.11, BRIGHT[k % 6]); });
  around(SWINGS.seats, (sx, sz) => {
    use(M.gloss, 0, GOLD).tube([[sx * 0.65, 0.1, sz * 0.65], [sx * A, 0.04, sz * A]], 0.09, n(8, 5)); m.ball(sx * A, 0.0, sz * A, 0.15, 0.13, 0.15, n(10, 6), n(7, 4));
  });
  around(n(12, 6), (sx, sz, k) => { use(M.glow, 0, W); bulb(m, sx * 2.6, 1.08, sz * 2.6, 0.1, BRIGHT[(k + 2) % 6]); });
  const cols = [SKY, BUTTER, MINT, LILAC, PEACH, BLUSH];
  for (let k = 0; k < SWINGS.seats; k++) {
    const b = k + 1, c = cols[k % 6];
    use(M.gloss, b, GOLD);
    for (const x of [-0.42, 0.42]) { m.tube([[x * 0.35, -0.04, 0], [x, -0.9, 0], [x, -L + 0.3, -0.12]], 0.028, n(5, 4)); }
    use(M.gloss, b, c); rbox(m, 0, -L - 0.06, 0, 0.86, 0.17, 0.62, { seg: n(18, 10), bevel: 0.07 });
    rbox(m, 0, -L + 0.06, -0.34, 0.86, 0.66, 0.14, { seg: n(18, 10), bevel: 0.07 });
    for (const x of [-0.42, 0.42]) rbox(m, x, -L + 0.06, -0.06, 0.1, 0.3, 0.5, { seg: n(12, 8), bevel: 0.04 });
    use(M.gloss, b, GOLD).tube([[-0.42, -L + 0.36, 0.16], [0, -L + 0.34, 0.34], [0.42, -L + 0.36, 0.16]], 0.03, n(6, 4));
    use(M.glow, b, GOLD); star3d(m, 0, -L + 0.52, -0.43, 0.2, 0.05, BUTTER); star3d(m, 0, -L - 0.2, 0, 0.14, 0.05, BUTTER);
  }
  return m.packRigged();
}

// ---------------------------------------------------------------- teacups (bone 0 the deck, 1..3 cups) and the swan boat (bone 4)
export const CUP_SEAT = [0.62, 0.62];             // from the middle of a cup, height above the deck
export const BOAT_SEATS = [[0.52, 1.75, -1], [-0.52, 1.75, -1], [0.52, 0, 1], [-0.52, 0, 1], [0.52, -1.75, 1], [-0.52, -1.75, 1]]; // across, along, facing
export const BOAT_SEAT_Y = 0.78;                  // above the bottom of the hull
export function buildRides(q = 1) {
  const { m, use, n } = maker(q), R = CUPS.r, D = CUPS.deck;
  use(M.cloth, 0, MINT);
  revolve(m, 0, 0, 0, [[0.18, R + 0.05], [D - 0.04, R], [D, R - 0.12]], n(48, 24), GOLD);
  revolve(m, 0, 0, 0, [[D, R - 0.12], [D + 0.004, R * 0.62], [D + 0.008, 1.3], [D + 0.01, 0.02]], n(48, 24), (i, j) => (i === 0 ? ((j >> (q >= 1 ? 2 : 1)) & 1 ? LILAC : tint(LILAC, 0.4)) : i === 1 ? ((j >> (q >= 1 ? 2 : 1)) & 1 ? tint(BUTTER, 0.3) : CREAM) : BLUSH));
  // the great teapot in the middle
  use(M.gloss, 0, CREAM);
  m.lathe(0, D, 0, [[0, 0.5], [0.12, 0.42], [0.22, 0.6], [0.55, 0.92], [0.95, 0.95], [1.3, 0.7], [1.45, 0.45], [1.5, 0.02]], n(24, 14), { capB: false });
  use(M.gloss, 0, ROSE); m.lathe(0, D + 1.46, 0, [[0, 0.5], [0.1, 0.46], [0.22, 0.2], [0.26, 0.02]], n(20, 12), { capB: false }); m.ball(0, D + 1.82, 0, 0.16, 0.16, 0.16, n(12, 8), n(8, 5));
  m.torus(0, D + 0.95, 0, 0.945, 0.06, n(32, 18), n(6, 4), 0, TAU, 'y'); m.torus(0, D + 0.56, 0, 0.93, 0.045, n(32, 18), n(6, 4), 0, TAU, 'y');
  use(M.gloss, 0, CREAM); m.tube([[0.8, D + 0.55, 0], [1.2, D + 0.75, 0], [1.35, D + 1.15, 0], [1.6, D + 1.42, 0]], 0.2, n(10, 6), 0.09);
  m.tube([[-0.82, D + 1.15, 0], [-1.3, D + 1.2, 0], [-1.42, D + 0.8, 0], [-0.9, D + 0.55, 0]], 0.12, n(9, 6));
  use(M.gloss, 0, ROSE); around(n(8, 5), (sx, sz) => m.ball(sx * 0.93, D + 0.78, sz * 0.93, 0.13, 0.13, 0.13, n(8, 6), n(6, 4)));
  const cups = [ROSE, SKY, BUTTER];
  for (let k = 0; k < CUPS.n; k++) {
    const b = k + 1, c = cups[k];
    use(M.gloss, b, c);
    revolve(m, 0, 0, 0, [[0.01, 0.9], [0.07, 1.42], [0.12, 1.52]], n(32, 16), CREAM);                               // saucer
    revolve(m, 0, 0, 0, [[0.12, 1.52], [0.16, 1.4], [0.13, 0.02]], n(32, 16), CREAM);
    revolve(m, 0, 0, 0, [[0.12, 0.72], [0.3, 1.06], [0.62, 1.24], [0.98, 1.3]], n(32, 18), (i, j) => (j % (q >= 1 ? 4 : 3) === 0 ? CREAM : c));
    revolve(m, 0, 0, 0, [[0.97, 1.24], [0.6, 1.17], [0.32, 0.98], [0.2, 0.02]].reverse(), n(32, 18), tint(c, 0.55), { outside: false, inside: true });
    use(M.gloss, b, GOLD).torus(0, 0.99, 0, 1.28, 0.06, n(36, 20), n(7, 5), 0, TAU, 'y');
    around(n(10, 8), (sx, sz, i) => { if (Math.abs(sx) > 0.93) return; use(M.cloth, b, i & 1 ? tint(c, 0.4) : CREAM).ball(sx * 1.24, 0.56, sz * 1.24, 0.27, 0.34, 0.12 + 0.15 * Math.abs(sx), n(9, 6), n(7, 4)); });
    use(M.gloss, b, c).tube([[1.22, 0.85, 0], [1.68, 0.88, 0], [1.72, 0.45, 0], [1.14, 0.4, 0]], 0.11, n(9, 6));
    for (const s of [1, -1]) { // a cushion bench on either side
      use(M.cloth, b, ROSE === c ? BUTTER : ROSE); rbox(m, 0, 0.38, s * CUP_SEAT[0], 0.82, 0.24, 0.48, { seg: n(18, 10), bevel: 0.09 });
      use(M.cloth, b, tint(c, 0.25)); rbox(m, 0, 0.5, s * 0.98, 0.86, 0.6, 0.18, { seg: n(18, 10), bevel: 0.08 });
    }
    use(M.gloss, b, GOLD); m.cyl(0, 0.2, 0, 0.09, 0.82, n(10, 6)); m.torus(0, 1.04, 0, 0.3, 0.055, n(20, 12), n(7, 4), 0, TAU, 'y');
    around(4, (sx, sz) => m.tube([[0, 1.02, 0], [sx * 0.3, 1.04, sz * 0.3]], 0.025, 4));
  }
  buildBoat(m, use, n, 4);
  return m.packRigged();
}

/** the swan boat hangs from the origin: its bottom is SWAN.len below, its length runs along z */
function buildBoat(m, use, n, b) {
  const y = -SWAN.len;
  use(M.gloss, b, W);
  const hull = [[-2.75, 0.2, 0.2, 0.75], [-2.35, 0.72, 0.36, 0.5], [-1.6, 1.08, 0.42, 0.42], [0, 1.2, 0.44, 0.4], [1.6, 1.08, 0.42, 0.42], [2.35, 0.72, 0.36, 0.5], [2.75, 0.2, 0.2, 0.75]];
  m.loft(hull.map(([z, rx, rz, cy]) => ({ p: [0, y + cy, z], rx, rz, col: hex('#FFF8FC') })), n(24, 14));
  // the sides, piped in gold, higher at both ends
  for (const s of [1, -1]) {
    const rail = [[-2.65, 0.14, 1.34], [-2.2, 0.78, 1.18], [-1.1, 1.12, 1.02], [0, 1.2, 0.98], [1.1, 1.12, 1.02], [2.2, 0.78, 1.18], [2.65, 0.14, 1.34]];
    use(M.gloss, b, mix(W, BLUSH, 0.35));
    for (let i = 0; i + 1 < rail.length; i++) { const [z0, x0, h0] = rail[i], [z1, x1, h1] = rail[i + 1]; m.quad([s * x0 * 0.92, y + 0.5, z0], [s * x1 * 0.92, y + 0.5, z1], [s * x1, y + h1, z1], [s * x0, y + h0, z0], true); }
    use(M.gloss, b, GOLD).tube(rail.map(([z, x, h]) => [s * x, y + h, z]), 0.075, n(8, 5));
    // wings: three long feathers each side
    for (let i = 0; i < 3; i++) {
      use(M.gloss, b, mix(W, i === 1 ? SKY : LILAC, 0.12 + i * 0.1));
      m.tube([[s * 1.22, y + 0.72 - i * 0.13, 1.2], [s * 1.42, y + 0.9 - i * 0.14, -0.3], [s * 1.34, y + 1.18 - i * 0.15, -1.5], [s * 1.12, y + 1.55 - i * 0.2, -2.25 - i * 0.12]], 0.2 - i * 0.02, n(9, 6), 0.035);
    }
    use(M.glow, b, GOLD); m.push(s * 1.33, y + 0.55, 0.5, s * Math.PI / 2); star3d(m, 0, 0, 0, 0.3, 0.08, BUTTER); m.pop();
  }
  // neck and head
  use(M.gloss, b, W).tube([[0, y + 0.7, 2.4], [0, y + 1.15, 3.05], [0, y + 2.0, 3.05], [0, y + 2.6, 2.7], [0, y + 2.78, 2.9]], 0.34, n(14, 8), 0.19);
  m.ball(0, y + 2.8, 3.0, 0.3, 0.28, 0.34, n(16, 9), n(11, 6));
  use(M.gloss, b, hex('#FFA64D')).tube([[0, y + 2.78, 3.26], [0, y + 2.7, 3.55], [0, y + 2.55, 3.72]], 0.13, n(9, 6), 0.025);
  for (const s of [1, -1]) { use(M.gloss, b, INK).ball(s * 0.22, y + 2.9, 3.2, 0.055, 0.075, 0.05, 8, 6); use(M.glow, b, W).ball(s * 0.245, y + 2.93, 3.24, 0.02, 0.025, 0.018, 5, 4); use(M.cloth, b, BLUSH).ball(s * 0.25, y + 2.73, 3.15, 0.06, 0.045, 0.05, 7, 5); }
  use(M.gloss, b, GOLD).lathe(0, y + 3.05, 2.95, [[0, 0.16], [0.08, 0.17], [0.1, 0.02]], n(12, 8), { capB: false }); for (const x of [-0.11, 0, 0.11]) m.cone(x, y + 3.12, 2.95, 0.05, 0.17 + (x ? 0 : 0.06), n(8, 5));
  use(M.cloth, b, ROSE).torus(0, y + 1.6, 3.14, 0.29, 0.06, n(18, 10), n(7, 4), 0, TAU, 'y');
  for (let i = -1; i <= 1; i++) use(M.gloss, b, mix(W, LILAC, 0.2)).tube([[i * 0.18, y + 0.75, -2.45], [i * 0.42, y + 1.35, -2.95], [i * 0.55, y + 1.95 - Math.abs(i) * 0.2, -2.9], [i * 0.5, y + 2.2 - Math.abs(i) * 0.25, -2.55]], 0.2, n(9, 6), 0.04);
  for (const [sx, sz, face] of BOAT_SEATS) {
    use(M.cloth, b, sz === 0 ? BUTTER : LILAC); rbox(m, sx, y + BOAT_SEAT_Y - 0.2, sz, 0.66, 0.2, 0.56, { seg: n(16, 10), bevel: 0.07 });
    rbox(m, sx, y + BOAT_SEAT_Y - 0.1, sz - face * 0.34, 0.66, 0.58, 0.14, { seg: n(16, 10), bevel: 0.06 });
  }
  // the arms up to the axle: two at each end of the boat, and lights along them
  for (const s of [1, -1]) {
    use(M.gloss, b, GOLD);
    for (const z of [-2.15, 2.15]) m.tube([[s * 1.55, 0, z * 0.02], [s * 1.55, y * 0.5, z * 0.55], [s * 1.35, y + 0.75, z * 0.92]], 0.085, n(8, 5));
    m.ball(s * 1.55, 0, 0, 0.3, 0.3, 0.3, n(14, 8), n(9, 6));
    use(M.glow, b, W); for (let i = 1; i < 6; i++) { const t = i / 6; bulb(m, s * 1.62, y * t, 2.15 * 0.95 * t * (i & 1 ? 1 : -1), 0.1, BRIGHT[i % 6]); }
  }
}

// ---------------------------------------------------------------- small things: bumper clouds 0..5, balloons, treats, spotlights
export const SLOTS = PLAYERS.length;
export const BITS = { cloud: 0, balloon: BUMPER.n, corn: BUMPER.n + SLOTS, floss: BUMPER.n + SLOTS * 2, lamp: BUMPER.n + SLOTS * 3 };
export const CLOUD_SEAT = [0.78, -0.18];
export const BALLOON_UP = 1.55;
export function buildBits(q = 1) {
  const { m, use, n } = maker(q);
  const coats = [hex('#FFEFF7'), hex('#D9F1FF'), hex('#FFF1C4'), hex('#DBF7EA'), hex('#EADFFF'), hex('#FFE1D3')];
  for (let k = 0; k < BUMPER.n; k++) {
    const b = BITS.cloud + k, c = coats[k % 6], low = mix(c, LILAC, 0.4), tone = (cp) => mix(c, cp > 0 ? W : low, Math.abs(cp) * 0.6);
    use(M.plush, b, c);
    m.ball(0, 0.36, 0, 0.82, 0.3, 0.94, n(16, 10), n(9, 6), tone);
    for (const [x, y, z, r] of [[0.56, 0.4, 0.62, 0.4], [-0.56, 0.4, 0.62, 0.4], [0.76, 0.42, 0.02, 0.4], [-0.76, 0.42, 0.02, 0.4], [0.62, 0.5, -0.62, 0.44], [-0.62, 0.5, -0.62, 0.44], [0, 0.42, 0.9, 0.42], [0.3, 0.86, -0.82, 0.36], [-0.3, 0.86, -0.82, 0.36], [0, 1.02, -0.86, 0.38]])
      m.ball(x, y, z, r, r * 0.88, r, n(11, 8), n(8, 5), tone);
    use(M.cloth, b, [ROSE, SKY, BUTTER, MINT, LILAC, PEACH][k % 6]); rbox(m, 0, CLOUD_SEAT[0] - 0.2, CLOUD_SEAT[1], 0.64, 0.2, 0.56, { seg: n(18, 10), bevel: 0.09 });
    // a sweet face on the front, and a star to steer by
    for (const s of [1, -1]) { use(M.gloss, b, INK).ball(s * 0.19, 0.55, 1.27, 0.065, 0.085, 0.04, n(10, 7), n(8, 5)); use(M.glow, b, W).ball(s * 0.212, 0.585, 1.305, 0.022, 0.028, 0.016, 6, 4); use(M.cloth, b, hex('#FF9DBB')).ball(s * 0.37, 0.43, 1.23, 0.09, 0.055, 0.045, n(8, 6), n(6, 4)); }
    use(M.gloss, b, INK).tube([[-0.09, 0.44, 1.31], [0, 0.39, 1.325], [0.09, 0.44, 1.31]], 0.017, 5);
    use(M.gloss, b, GOLD).tube([[0, 0.55, 0.55], [0, 0.94, 0.4]], 0.04, 6); star3d(m, 0, 1.02, 0.4, 0.17, 0.055, GOLD);
    use(M.glow, b, GOLD); star3d(m, 0, 1.52, -0.92, 0.17, 0.05, BUTTER); use(M.gloss, b, CREAM).tube([[0, 1.2, -0.88], [0, 1.42, -0.92]], 0.022, 4);
  }
  for (let k = 0; k < SLOTS; k++) {
    const b = BITS.balloon + k, col = PLAYERS[k].color;
    use(M.cloth, b, CREAM).tube([[0, 0, 0], [0.05, 0.4, 0.02], [-0.04, 0.82, 0], [0, BALLOON_UP - 0.4, 0]], 0.009, 3);
    use(M.gloss, b, col); m.ball(0, BALLOON_UP, 0, 0.33, 0.39, 0.33, n(16, 9), n(12, 7), (cp) => mix(col, cp > 0 ? W : C.plum, Math.abs(cp) * (cp > 0 ? 0.3 : 0.14)));
    m.ball(0, BALLOON_UP - 0.4, 0, 0.045, 0.04, 0.045, 7, 4); use(M.glow, b, mix(col, W, 0.75)).ball(-0.13, BALLOON_UP + 0.15, 0.27, 0.045, 0.08, 0.03, 7, 5);
    use(M.glow, b, W); star3d(m, 0, BALLOON_UP, 0.345, 0.12, 0.025, mix(col, W, 0.7)); star3d(m, 0, BALLOON_UP, -0.345, 0.12, 0.025, mix(col, W, 0.7));
  }
  for (let k = 0; k < SLOTS; k++) { // a cup of popcorn
    const b = BITS.corn + k;
    use(M.cloth, b, RED); revolve(m, 0, 0, 0, [[0, 0.085], [0.24, 0.135]], n(12, 8), (i, j) => (j & 1 ? CREAM : RED));
    use(M.gloss, b, GOLD).torus(0, 0.24, 0, 0.135, 0.012, n(14, 8), 4, 0, TAU, 'y');
    for (const [x, y, z] of [[0, 0.3, 0], [0.07, 0.26, 0.03], [-0.07, 0.26, 0.02], [0.02, 0.27, -0.07], [-0.02, 0.27, 0.07], [0.03, 0.34, 0.02]]) use(M.plush, b, y > 0.3 ? tint(BUTTER, 0.55) : BUTTER).ball(x, y, z, 0.055, 0.05, 0.055, n(7, 5), n(5, 4));
  }
  for (let k = 0; k < SLOTS; k++) { // a stick of candy floss in the child's colour
    const b = BITS.floss + k, col = mix(PLAYERS[k].color, W, 0.5), tone = (cp) => mix(col, W, Math.max(0, cp) * 0.5);
    use(M.cloth, b, CREAM).tube([[0, -0.12, 0], [0, 0.3, 0]], 0.016, 5);
    use(M.plush, b, col);
    for (const [x, y, z, r] of [[0, 0.42, 0, 0.17], [0.1, 0.5, 0.02, 0.12], [-0.1, 0.48, -0.02, 0.12], [0.02, 0.58, 0, 0.13], [-0.03, 0.38, 0.1, 0.09], [0.04, 0.4, -0.1, 0.09]]) m.ball(x, y, z, r, r * 0.9, r, n(10, 7), n(7, 5), tone);
  }
  for (let k = 0; k < 4; k++) { // the big top's spotlights: a gold can looking along +z
    const b = BITS.lamp + k;
    use(M.gloss, b, GOLD).loft([[-0.28, 0.1], [-0.22, 0.2], [0.12, 0.24], [0.28, 0.33], [0.32, 0.31]].map(([z, r]) => ({ p: [0, 0, z], rx: r })), n(16, 10), { capB: false });
    use(M.glow, b, hex('#FFF6C8')).ball(0, 0, 0.25, 0.26, 0.26, 0.08, n(14, 8), n(8, 5));
    use(M.gloss, b, DEEP).torus(0, 0, -0.02, 0.27, 0.035, n(18, 10), 5);
  }
  return m.packRigged();
}
