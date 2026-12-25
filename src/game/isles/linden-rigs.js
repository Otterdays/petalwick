// What moves in Lindenlight: the clock's hands, doors, figures and bells; the two boats; the floating lanterns;
// the mill wheel, the maypole ribbons, the spinning top and whatever is in (or out of) the oven.
// One mesh per bone row, every bone's origin at 0,0,0: the game writes each matrix itself.
import { TAU } from '../../core/math.js';
import { hex, mix, C, PLAYERS } from '../../brand.js';
import { MeshBuilder, heartOutline, starOutline } from '../../gfx/meshbuilder.js';
import { gem } from '../../world/isles/linden-kit.js';
import { pretzel, WHEEL_AT } from '../../world/isles/linden-shops.js';
import { BELL_COLS, MAY_TOP } from '../../world/isles/linden-street.js';

const W = C.white, CREAM = C.cream, GOLD = C.gold, INK = hex('#4A2355');
const M = { cloth: 0, skin: 1, gloss: 5, glow: 6 };
const WOOD = hex('#96596E'), GLOW = hex('#FFD98C'), DOUGH = hex('#FFE9C4');

const maker = (q) => {
  const m = new MeshBuilder(q);
  const use = (mat, bone, col) => { m.set({ mat, bone, bone2: bone, weight: 0, tint: 0 }); m.color(col); return m; };
  return { m, use, fine: q >= 1 };
};

export const CLOCK_BONE = { hour: 0, minute: 1, doorL: 2, doorR: 3, figures: 4, bell: 8, pads: 9 };
export const ODD_BONE = { pretzel: 0, dough: 6, oven: 12, wheel: 17, ribbons: 18, top: 19 };
export const CARRY = 6, OVEN = 5, LANTERNS = 30, FIGURES = 4;

// ---------------------------------------------------------------- the clock
/** a little wooden townsperson on a gilded disc, facing +z, about 1.4 tall */
function figure(use, bone, k, fine) {
  const dress = [C.rose, hex('#4FB6AC'), C.butter, C.lilac][k], trim = [CREAM, C.butter, hex('#689BD4'), C.blush][k], hair = [hex('#8E5330'), hex('#F2C76B'), hex('#5A3221'), hex('#D9543A')][k], skin = [hex('#FFE3D1'), hex('#D99A6C'), hex('#FAD1B5'), hex('#EDB98F')][k];
  const seg = fine ? 12 : 7;
  use(M.gloss, bone, GOLD).lathe(0, 0, 0, [[0, 0.34], [0.07, 0.32], [0.08, 0.02]], seg, { capB: false });
  use(M.cloth, bone, INK); for (const s of [-1, 1]) gem(use(M.cloth, bone, hex('#96596E')), s * 0.1, 0.12, 0.04, 0.085, 0.06, 0.13);
  if (k === 2) { // the miller: blue dungarees over a butter shirt
    for (const s of [-1, 1]) use(M.cloth, bone, trim).cyl(s * 0.1, 0.1, 0, 0.095, 0.36, seg);
    use(M.cloth, bone, trim).lathe(0, 0.42, 0, [[0, 0.22], [0.2, 0.2]], seg, { capB: false });
    use(M.cloth, bone, dress).lathe(0, 0.6, 0, [[0, 0.21], [0.2, 0.19], [0.3, 0.06]], seg, { capB: false });
  } else use(M.cloth, bone, dress).lathe(0, 0.18, 0, [[0, 0.34], [0.14, 0.29], [0.42, 0.18], [0.64, 0.17], [0.72, 0.06]], seg, { capB: false });
  if (k !== 2) use(M.cloth, bone, trim).torus(0, 0.6, 0, 0.19, 0.035, seg, 4, 0, TAU, 'y');
  for (const s of [-1, 1]) { use(M.cloth, bone, k === 2 ? C.butter : dress).tube([[s * 0.17, 0.82, 0], [s * 0.3, 0.66, 0.06], [s * 0.2, 0.62, 0.24]], 0.065, 6, 0.05); gem(use(M.skin, bone, skin), s * 0.19, 0.62, 0.26, 0.06); }
  use(M.skin, bone, skin).ball(0, 1.08, 0, 0.23, 0.22, 0.22, fine ? 14 : 8, fine ? 10 : 6);
  use(M.cloth, bone, hair).ball(0, 1.14, -0.05, 0.245, 0.21, 0.23, fine ? 12 : 7, fine ? 8 : 5);
  for (const s of [-1, 1]) { gem(use(M.gloss, bone, INK), s * 0.085, 1.08, 0.215, 0.028, 0.038, 0.016); gem(use(M.cloth, bone, C.blush), s * 0.14, 1.02, 0.185, 0.04, 0.025, 0.015); }
  use(M.cloth, bone, INK).tube([[-0.05, 0.99, 0.215], [0, 0.97, 0.225], [0.05, 0.99, 0.215]], 0.008, 3);
  if (k === 0) { use(M.cloth, bone, W).lathe(0, 1.28, 0, [[0, 0.15], [0.14, 0.14], [0.2, 0.21], [0.32, 0.16], [0.36, 0.02]], seg, { capB: false }); use(M.cloth, bone, W).lathe(0, 0.2, 0.06, [[0.04, 0.28], [0.4, 0.15]], seg, { capB: false }); pretzel(use(M.gloss, bone, W), 0, 0.66, 0.36, 0.32, fine ? 1 : 2, hex('#E79A3F')); }
  if (k === 1) { use(M.cloth, bone, trim).lathe(0, 1.27, -0.02, [[0, 0.24], [0.08, 0.2], [0.4, 0.02]], seg, { capB: false }); use(M.cloth, bone, WOOD).tube([[0.22, 0.62, 0.28], [0.34, 1.34, 0.34]], 0.022, 4); gem(use(M.glow, bone, GLOW), 0.34, 1.2, 0.42, 0.12, 0.15, 0.12); }
  if (k === 2) { use(M.cloth, bone, dress).lathe(0, 1.26, 0, [[0, 0.3], [0.05, 0.24], [0.14, 0.18], [0.2, 0.02]], seg, { capB: false }); use(M.cloth, bone, hex('#F1DCC0')).ball(-0.24, 0.92, -0.14, 0.22, 0.26, 0.2, seg, 6); }
  if (k === 3) { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; gem(use(M.cloth, bone, i & 1 ? C.butter : C.rose), Math.sin(a) * 0.2, 1.29, Math.cos(a) * 0.2 - 0.02, 0.055); } use(M.cloth, bone, WOOD).lathe(0, 0.5, 0.3, [[0, 0.09], [0.14, 0.15]], seg, { capB: false }); for (let i = 0; i < 4; i++) gem(use(M.cloth, bone, [C.rose, C.butter, C.sky, C.peach][i]), -0.07 + i * 0.047, 0.66 + (i & 1) * 0.04, 0.3, 0.055); }
}
function bellShape(use, bone, r, col, fine) { // hangs from 0,0,0
  const seg = fine ? 16 : 8;
  use(M.gloss, bone, col).lathe(0, -r * 1.75, 0, [[0, r], [r * 0.22, r * 0.86], [r * 0.9, r * 0.6], [r * 1.3, r * 0.46], [r * 1.5, r * 0.2], [r * 1.54, 0.01]], seg, { capB: false });
  use(M.gloss, bone, mix(col, INK, 0.35)).lathe(0, -r * 1.74, 0, [[0.02, 0.02], [0.03, r * 0.94]], seg, { capB: false });
  use(M.gloss, bone, GOLD).torus(0, -r * 1.73, 0, r * 0.98, r * 0.09, seg, 4, 0, TAU, 'y');
  use(M.gloss, bone, GOLD).ball(0, -r * 1.85, 0, r * 0.22, r * 0.22, r * 0.22, 7, 5);
  use(M.cloth, bone, C.rose).tube([[0, 0.02, 0], [0, -r * 0.24, 0]], r * 0.08, 4);
  for (const s of [-1, 1]) gem(use(M.cloth, bone, C.rose), s * r * 0.24, -r * 0.14, r * 0.05, r * 0.24, r * 0.15, r * 0.08);
}
export function buildClock(q = 1) {
  const { m, use, fine } = maker(q);
  // hands, pointing up, pivot at the middle of the face
  use(M.gloss, CLOCK_BONE.hour, WOOD).tube([[0, -0.3, 0], [0, 1.15, 0]], 0.1, 6, 0.07); use(M.gloss, CLOCK_BONE.hour, C.rose).extrude(heartOutline(0.26, 14), 0.08, 0, 1.3, 0);
  use(M.gloss, CLOCK_BONE.minute, WOOD).tube([[0, -0.42, 0.1], [0, 1.66, 0.1]], 0.07, 6, 0.045); use(M.gloss, CLOCK_BONE.minute, GOLD).extrude(starOutline(0.2, 0.09), 0.08, 0, 1.72, 0.1); use(M.gloss, CLOCK_BONE.minute, GOLD).ball(0, 0, 0.14, 0.17, 0.17, 0.12, fine ? 12 : 7, 6);
  // two doors: the hinge at x = 0, the left one reaching +x, the right one -x
  for (const [bone, s] of [[CLOCK_BONE.doorL, 1], [CLOCK_BONE.doorR, -1]]) {
    const pts = [[0, 0], [0.96, 0], [0.96, 1.36]]; for (let k = 1; k < 6; k++) { const a = (k / 6) * Math.PI; pts.push([0.48 + Math.cos(a) * 0.48, 1.36 + Math.sin(a) * 0.48]); } pts.push([0, 1.36]);
    const out = s > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse();
    use(M.cloth, bone, hex('#54AEA7')).extrude(out, 0.09, 0, 0, 0);
    use(M.glow, bone, GOLD).extrude(heartOutline(0.16, 12), 0.05, s * 0.48, 1.15, 0.05);
    use(M.gloss, bone, GOLD).ball(s * 0.82, 0.82, 0.08, 0.06, 0.06, 0.06, 6, 4);
  }
  for (let k = 0; k < FIGURES; k++) figure(use, CLOCK_BONE.figures + k, k, fine);
  bellShape(use, CLOCK_BONE.bell, 0.72, GOLD, fine);
  for (let k = 0; k < 5; k++) bellShape(use, CLOCK_BONE.pads + k, 0.36, BELL_COLS[k], fine);
  return m.packRigged();
}

// ---------------------------------------------------------------- the boats: bone 0 and 1, +z is the prow, the water is y = 0
export const SEATS_IN_BOAT = [[0, 1.7], [-0.28, 0.82], [0.28, -0.05], [-0.28, -0.9], [0.28, -1.75]];
export function buildBoats(q = 1) {
  const { m, use, fine } = maker(q), n = fine ? 18 : 9, L = 3.15;
  const sets = [[hex('#E8768C'), CREAM, hex('#54AEA7')], [hex('#689BD4'), CREAM, C.butter]];
  sets.forEach(([hull, trim, cushion], bone) => {
    const at = (i) => {
      const z = -L + (2 * L * i) / n, u = Math.abs(z / L);
      return { z, w: 1.02 * Math.max(0.1, 1 - u ** 3.2) ** 0.7, g: 0.6 + 0.6 * u ** 4, k: -0.28 + 0.62 * u ** 3 };
    };
    for (let i = 0; i < n; i++) {
      const a = at(i), b = at(i + 1);
      const chine = (s) => [s * s.w * 0.86, 0.04 + Math.max(0, s.k), s.z];
      for (const s of [1, -1]) {
        const A = [[0, a.k, a.z], [s * a.w * 0.86, Math.max(a.k, 0.04), a.z], [s * a.w, a.g, a.z]], B = [[0, b.k, b.z], [s * b.w * 0.86, Math.max(b.k, 0.04), b.z], [s * b.w, b.g, b.z]];
        for (const [lo, hi, col] of [[0, 1, mix(hull, INK, 0.2)], [1, 2, hull]]) {
          use(M.gloss, bone, col);
          s > 0 ? m.quad(B[lo], A[lo], A[hi], B[hi]) : m.quad(A[lo], B[lo], B[hi], A[hi]);
        }
        // the inside face
        const Ai = [s * a.w * 0.72, 0.2, a.z], Bi = [s * b.w * 0.72, 0.2, b.z];
        use(M.cloth, bone, mix(trim, hull, 0.25));
        s > 0 ? m.quad(Ai, Bi, B[2], A[2]) : m.quad(Bi, Ai, A[2], B[2]);
      }
      use(M.cloth, bone, i & 1 ? hex('#E8B49C') : hex('#DDA48E'));
      m.quad([-b.w * 0.72, 0.2, b.z], [b.w * 0.72, 0.2, b.z], [a.w * 0.72, 0.2, a.z], [-a.w * 0.72, 0.2, a.z]);
    }
    for (const s of [1, -1]) {
      use(M.gloss, bone, trim).tube(Array.from({ length: n + 1 }, (_, i) => [s * at(i).w, at(i).g, at(i).z]), 0.085, fine ? 6 : 4);
      use(M.gloss, bone, GOLD).tube(Array.from({ length: n - 1 }, (_, i) => [s * (at(i + 1).w * 0.945 + 0.012), 0.34 + (at(i + 1).g - 0.6) * 0.55, at(i + 1).z]), 0.035, 3);
      if (fine) for (const z of [-1.2, 1.2]) { use(M.gloss, bone, CREAM); m.push(s * 1.03, 0, z, s * Math.PI / 2); m.extrude(heartOutline(0.17, 12), 0.04, 0, 0.42, 0); m.pop(); }
    }
    // a curled swan-neck prow with a gold bauble, and a lantern on a crook at the stern
    const white = mix(hull, W, 0.82); // a swan's neck and head at the prow
    use(M.gloss, bone, white).tube([[0, 0.95, 3.0], [0, 1.45, 3.42], [0, 2.0, 3.36], [0, 2.3, 3.12]], 0.2, fine ? 9 : 5, 0.11);
    use(M.gloss, bone, white).ball(0, 2.38, 3.2, 0.2, 0.19, 0.25, fine ? 12 : 7, fine ? 9 : 5);
    use(M.gloss, bone, hex('#FFAE4F')).ball(0, 2.3, 3.47, 0.085, 0.065, 0.17, 8, 6);
    for (const s of [-1, 1]) { use(M.gloss, bone, INK).ball(s * 0.145, 2.43, 3.33, 0.04, 0.052, 0.04, 6, 5); gem(use(M.glow, bone, W), s * 0.17, 2.455, 3.355, 0.014); }
    use(M.gloss, bone, GOLD).lathe(0, 2.52, 3.16, [[0, 0.11], [0.13, 0.15], [0.14, 0.02]], 8, { capB: false });
    for (const s of [-1, 1]) use(M.gloss, bone, white).loft([{ p: [s * 0.82, 0.78, 1.5], rx: 0.05, rz: 0.2 }, { p: [s * 1.1, 0.98, 0.3], rx: 0.06, rz: 0.34 }, { p: [s * 1.12, 1.02, -0.8], rx: 0.04, rz: 0.2 }, { p: [s * 1.06, 1.2, -1.5], rx: 0.01, rz: 0.03 }], fine ? 8 : 5);
    use(M.gloss, bone, hull).tube([[0, 1.05, -3.02], [0, 1.75, -3.3], [0, 2.25, -3.16], [0, 2.3, -2.82]], 0.11, fine ? 7 : 4, 0.06);
    use(M.glow, bone, GLOW).ball(0, 1.98, -2.82, 0.21, 0.25, 0.21, fine ? 10 : 6, fine ? 7 : 5);
    use(M.gloss, bone, WOOD).lathe(0, 2.18, -2.82, [[0, 0.16], [0.12, 0.02]], 8, { capB: false });
    for (const [x, z] of SEATS_IN_BOAT) {
      use(M.cloth, bone, cushion).ball(x, 0.42, z, 0.34, 0.11, 0.3, fine ? 12 : 7, fine ? 6 : 4);
      use(M.cloth, bone, WOOD).box(x, 0.2, z, 0.5, 0.18, 0.42);
    }
  });
  return m.packRigged();
}

// ---------------------------------------------------------------- paper lanterns: bone k is in the colour of player k % 5
export function buildLanterns(q = 1) {
  const { m, use, fine } = maker(q), seg = fine ? 10 : 6;
  for (let k = 0; k < LANTERNS; k++) {
    const col = PLAYERS[k % PLAYERS.length]?.color ?? C.peach, paper = mix(col, hex('#FFF2C4'), 0.42);
    use(M.glow, k, paper).lathe(0, -0.42, 0, [[0, 0.2], [0.12, 0.36], [0.42, 0.46], [0.72, 0.38], [0.86, 0.22]], seg, { capB: false });
    use(M.glow, k, hex('#FFF3BE')).lathe(0, -0.415, 0, [[0.01, 0.02], [0.02, 0.2]], seg, { capB: false });
    use(M.cloth, k, col).lathe(0, 0.42, 0, [[0, 0.25], [0.08, 0.22], [0.14, 0.02]], seg, { capB: false });
    use(M.cloth, k, col).torus(0, -0.43, 0, 0.2, 0.035, seg, 3, 0, TAU, 'y');
    if (fine) { use(M.glow, k, col).extrude(heartOutline(0.14, 10), 0.02, 0, 0.0, 0.47); gem(use(M.cloth, k, GOLD), 0, -0.68, 0, 0.045, 0.16, 0.045); gem(use(M.cloth, k, col), 0, -0.53, 0, 0.05); }
  }
  return m.packRigged();
}

// ---------------------------------------------------------------- odds and ends
export function buildOdds(q = 1) {
  const { m, use, fine } = maker(q);
  for (let k = 0; k < CARRY; k++) {
    pretzel(use(M.gloss, ODD_BONE.pretzel + k, W), 0, 0, 0, 0.56, fine ? 0 : 1, hex('#E2934A'));
    use(M.skin, ODD_BONE.dough + k, DOUGH).ball(0, 0, 0, 0.2, 0.14, 0.18, fine ? 11 : 7, fine ? 7 : 5);
    use(M.skin, ODD_BONE.dough + k, mix(DOUGH, W, 0.4)).ball(0.07, 0.08, 0.04, 0.09, 0.07, 0.09, 8, 5);
    for (const s of [-1, 1]) gem(use(M.gloss, ODD_BONE.dough + k, INK), s * 0.06, 0.02, 0.175, 0.018, 0.024, 0.012);
  }
  for (let k = 0; k < OVEN; k++) pretzel(use(M.gloss, ODD_BONE.oven + k, W), 0, 0.26, 0, 0.55, fine ? 1 : 2, hex('#E2934A'));
  // the mill wheel: it turns about x
  const R = WHEEL_AT.r, wood = hex('#B9776E'), dark = hex('#96596E'), seg = fine ? 32 : 16;
  for (const x of [-0.5, 0.5]) { use(M.cloth, ODD_BONE.wheel, dark).torus(x, 0, 0, R - 0.45, 0.11, seg, fine ? 6 : 4, 0, TAU, 'x'); use(M.cloth, ODD_BONE.wheel, wood).torus(x, 0, 0, R - 1.3, 0.07, fine ? 24 : 12, 4, 0, TAU, 'x'); }
  for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; for (const x of [-0.5, 0.5]) use(M.cloth, ODD_BONE.wheel, wood).tube([[x, 0, 0], [x, Math.sin(a) * (R - 0.45), Math.cos(a) * (R - 0.45)]], 0.085, fine ? 6 : 4); }
  for (let k = 0; k < 16; k++) { // paddles, each a little scoop
    const a = (k / 16) * TAU, P = (r, t, x) => [x, Math.sin(a + t) * r, Math.cos(a + t) * r];
    use(M.cloth, ODD_BONE.wheel, k & 1 ? hex('#B97C72') : hex('#A2675F'));
    m.quad(P(R - 0.6, 0, -0.68), P(R - 0.6, 0, 0.68), P(R, 0.02, 0.68), P(R, 0.02, -0.68), true);
    m.quad(P(R, 0.02, -0.68), P(R, 0.02, 0.68), P(R + 0.06, 0.13, 0.68), P(R + 0.06, 0.13, -0.68), true);
  }
  use(M.gloss, ODD_BONE.wheel, GOLD).tube([[-0.72, 0, 0], [0.72, 0, 0]], 0.34, fine ? 14 : 8);
  use(M.gloss, ODD_BONE.wheel, C.rose); for (const s of [-1, 1]) { m.push(s * 0.74, 0, 0, s * Math.PI / 2); m.extrude(starOutline(0.3, 0.15), 0.06, 0, 0, 0); m.pop(); }
  // maypole ribbons: eight, sweeping down and out from the crown
  const cols = [C.rose, C.butter, C.sky, C.lilac, C.mint, C.peach, C.blush, C.butter], N = fine ? 12 : 6;
  for (let k = 0; k < 8; k++) {
    const a0 = (k / 8) * TAU, P = (t, side) => { const a = a0 + t * 0.9 + side * (0.15 - t * 0.1), r = 0.9 + t * 1.9; return [Math.sin(a) * r, MAY_TOP - 0.3 - (MAY_TOP - 1.7) * t ** 0.85 - Math.sin(t * Math.PI) * 0.5, Math.cos(a) * r]; };
    use(M.cloth, ODD_BONE.ribbons, cols[k]);
    for (let i = 0; i < N; i++) m.quad(P(i / N, -0.5), P((i + 1) / N, -0.5), P((i + 1) / N, 0.5), P(i / N, 0.5), true);
    const [x, y, z] = P(1, 0); gem(use(M.glow, ODD_BONE.ribbons, mix(cols[k], W, 0.2)), x, y - 0.2, z, 0.17, 0.22, 0.17);
  }
  // the toy stall's spinning top
  use(M.gloss, ODD_BONE.top, C.rose).lathe(0, 0, 0, [[0, 0.01], [0.16, 0.2], [0.22, 0.21]], fine ? 14 : 8, { capB: false });
  use(M.gloss, ODD_BONE.top, C.butter).lathe(0, 0.22, 0, [[0, 0.21], [0.08, 0.12], [0.1, 0.02]], fine ? 14 : 8, { capB: false });
  use(M.gloss, ODD_BONE.top, hex('#54AEA7')).cyl(0, 0.3, 0, 0.03, 0.16, 6); for (let k = 0; k < 3; k++) gem(use(M.gloss, ODD_BONE.top, C.sky), Math.sin(k * 2.1) * 0.19, 0.2, Math.cos(k * 2.1) * 0.19, 0.05);
  return m.packRigged();
}
