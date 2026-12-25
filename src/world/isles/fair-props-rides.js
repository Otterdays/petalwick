// The standing parts of the fair's rides: what turns, swings or bumps is in game/isles/fair-models.js.
import { TAU } from '../../core/math.js';
import { mix } from '../../brand.js';
import { PROPS, rbox } from '../props.js';
import { SWINGS, SWAN, CUPS, BUMPER, RINK, BOUNCE } from './fair-plan.js';
import { W, CREAM, GOLD, ROSE, BUTTER, SKY, MINT, LILAC, PEACH, BLUSH, DEEP, BERRY, BRIGHT, S, tint, shade, revolve, bulb, star3d, candy, strut, flag, garland, disc, foot } from './fair-kit.js';

const around = (n, f) => { for (let k = 0; k < n; k++) { const a = (k / n) * TAU; f(Math.sin(a), Math.cos(a), k, a); } };

// ---------------------------------------------------------------- the swing tower's mast
export const MAST = 13.2;
PROPS.fairswingtower = {
  shadows: [{ x: 0, z: 0, r: 2.2, h: 12, k: 0.5 }], solids: [{ x: 0, z: 0, r: 2.3, y0: -1, y1: 0.4, platform: 1 }, { x: 0, z: 0, r: 0.8, y0: 0, y1: MAST }], lamp: 4,
  build(m, d) {
    disc(m, 0, 0, 0, 2.35, 0.4, ROSE, d, tint(BUTTER, 0.25));
    m.color(LILAC).lathe(0, 0.4, 0, [[0, 1.35], [0.2, 1.25], [0.3, 1.0], [0.85, 0.8], [1.05, 0.68]], S(d, 24, 14, 8), { capB: false });
    candy(m, 0, 0, 1.4, MAST - 0.6, 0.52, ROSE, CREAM, d, 0.55);
    m.set({ gloss: 1 }); for (const y of [1.45, 4.2, SWINGS.high + 0.55, MAST - 0.6]) m.color(GOLD, 0.15).torus(0, y, 0, 0.58, 0.11, S(d, 20, 12, 8), S(d, 7, 5, 4), 0, TAU, 'y'); m.set({ gloss: 0 });
    // the top: a little onion dome, a great star you can see from the causeway, pennants
    revolve(m, 0, MAST - 0.6, 0, [[0, 0.62], [0.25, 0.98], [0.65, 1.02], [1.1, 0.7], [1.45, 0.3], [1.75, 0.08]], S(d, 24, 14, 8), (i, j) => ((j >> (d ? 0 : 1)) & 1 ? CREAM : BERRY));
    m.color(GOLD, 0.3).cyl(0, MAST + 1.1, 0, 0.07, 0.8, 6);
    star3d(m, 0, MAST + 2.45, 0, 0.85, 0.22, GOLD, 0.6);
    m.push(0, 0, 0, Math.PI / 2); star3d(m, 0, MAST + 2.45, 0, 0.84, 0.215, GOLD, 0.6); m.pop();
    around(S(d, 16, 8, 4), (sx, sz, k) => bulb(m, sx * 1.06, MAST - 0.05, sz * 1.06, S(d, 0.1, 0.15, 0.24), BRIGHT[k % 6]));
    if (d < 2) around(4, (sx, sz, k, a) => flag(m, sx * 1.9, 0.4, sz * 1.9, 1.9, BRIGHT[k], d, a));
    around(S(d, 18, 9, 0), (sx, sz, k) => bulb(m, sx * 2.15, 0.45, sz * 2.15, 0.1, BRIGHT[k % 6]));
  },
};

// ---------------------------------------------------------------- the swan boat's frame and the little fence round its swing
const H = SWAN.pivot, ZL = 1.95, FX = 7.9, FZ = 2.75, GAP = 2.3;
const fence = [[-FX, -FZ, -FX, FZ], [FX, -FZ, FX, FZ], [-FX, -FZ, -GAP, -FZ], [GAP, -FZ, FX, -FZ], [-FX, FZ, -GAP, FZ], [GAP, FZ, FX, FZ]];
PROPS.fairswingframe = {
  shadows: [-1, 1].flatMap((x) => [-1, 1].map((z) => ({ x: x * 2.7, z: z * ZL, r: 0.4, h: 5, k: 0.35 }))),
  solids: [...[-1, 1].flatMap((x) => [-1, 1].map((z) => ({ x: x * 2.75, z: z * (ZL + 0.12), r: 0.34, y0: 0, y1: 3 }))),
    ...fence.map(([ax, az, bx, bz]) => ({ x: (ax + bx) / 2, z: (az + bz) / 2, hx: Math.max(0.1, Math.abs(bx - ax) / 2), hz: Math.max(0.1, Math.abs(bz - az) / 2), y0: 0, y1: 0.75 }))],
  build(m, d) {
    for (const z of [-ZL, ZL]) {
      for (const x of [-1, 1]) {
        m.color(x * z > 0 ? ROSE : BERRY).tube([[x * 2.75, -0.3, z * 1.06], [x * 1.35, H * 0.55, z * 1.02], [x * 0.18, H, z]], S(d, 0.26, 0.27, 0.32), S(d, 9, 6, 4), 0.17);
        if (d < 2) { foot(m, x * 2.75, 0, z * 1.06, 0.45, 0.35, LILAC, d); for (let k = 1; k < 7; k += S(d, 1, 2)) { const t = k / 7.5; bulb(m, x * (2.75 - t * 2.57), t * H, z + Math.sign(z) * 0.33, 0.1, BRIGHT[k % 6]); } }
      }
      m.color(CREAM).tube([[-1.62, H * 0.45, z], [1.62, H * 0.45, z]], 0.11, S(d, 7, 5, 4));
      const out = z + Math.sign(z) * 0.3;
      star3d(m, 0, H + 0.1, out, 0.95, 0.24, GOLD, 0.45); if (d < 2) star3d(m, 0, H + 0.1, out + Math.sign(z) * 0.2, 0.4, 0.12, CREAM, 0.8);
    }
    m.set({ gloss: 1 }).color(GOLD, 0.15).tube([[0, H, -ZL - 0.2], [0, H, ZL + 0.2]], 0.16, S(d, 10, 7, 5)); m.set({ gloss: 0 });
    if (d < 2) garland(m, [0, H - 0.3, -ZL], [0, H - 0.3, ZL], 0.18, 0.55, d, 0.09);
    // the fence: round posts with gold tops and a soft rope
    for (const [ax, az, bx, bz] of fence) {
      const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.8));
      for (let i = 0; i <= n; i += d > 1 ? n : 1) {
        const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
        m.color(CREAM).cyl(x, -0.1, z, 0.085, 0.85, S(d, 8, 5, 4)); if (d < 2) m.color(GOLD, 0.2).ball(x, 0.82, z, 0.12, 0.12, 0.12, S(d, 7, 5), S(d, 5, 4));
        if (i < n && d < 2) { const x2 = ax + ((bx - ax) * (i + 1)) / n, z2 = az + ((bz - az) * (i + 1)) / n; m.color(ROSE).tube([[x, 0.72, z], [(x + x2) / 2, 0.52, (z + z2) / 2], [x2, 0.72, z2]], 0.035, 4); }
      }
    }
  },
};

// ---------------------------------------------------------------- the ground the teacups turn on
PROPS.fairteadeck = {
  shadows: [{ x: 0, z: 0, r: CUPS.r + 0.6, h: 1.2, k: 0.25 }],
  solids: [{ x: 0, z: 0, r: CUPS.r + 0.3, y0: -1, y1: CUPS.deck, platform: 1 }],
  build(m, d) {
    disc(m, 0, 0, 0, CUPS.r + 0.55, 0.2, LILAC, d, tint(LILAC, 0.45));
    around(S(d, 20, 20, 10), (sx, sz, k) => {
      m.color(k & 1 ? BLUSH : BUTTER).ball(sx * (CUPS.r + 0.62), 0.08, sz * (CUPS.r + 0.62), 0.66, 0.26, 0.66, S(d, 10, 7, 5), S(d, 6, 4, 3));
      if (d < 2) bulb(m, sx * (CUPS.r + 0.95), 0.36, sz * (CUPS.r + 0.95), 0.11, BRIGHT[k % 6]);
    });
  },
};

// ---------------------------------------------------------------- the bumper clouds' padded ring
PROPS.fairbumper = {
  shadows: [], lamp: 3,
  solids: [0, 1, 2, 3].map((k) => { const a = (k / 4 + 0.125) * TAU; return { x: Math.sin(a) * (BUMPER.r + 0.55), z: Math.cos(a) * (BUMPER.r + 0.55), r: 0.3, y0: 0, y1: 3.4 }; }),
  build(m, d) {
    const n = S(d, 36, 24, 16), R = BUMPER.r;
    around(n, (sx, sz, k, a) => { // fat cushions end to end
      const b = a + TAU / n * 0.96, c = BRIGHT[[0, 1, 2, 3, 4, 5][k % 6]];
      m.color(c).tube([[sx * R, 0.14, sz * R], [Math.sin((a + b) / 2) * (R + 0.05), 0.17, Math.cos((a + b) / 2) * (R + 0.05)], [Math.sin(b) * R, 0.14, Math.cos(b) * R]], S(d, 0.3, 0.28, 0.3), S(d, 8, 5, 4));
    });
    around(4, (_x, _z, k) => {
      const a = (k / 4 + 0.125) * TAU, x = Math.sin(a) * (R + 0.55), z = Math.cos(a) * (R + 0.55);
      candy(m, x, z, -0.2, 3.3, 0.15, SKY, CREAM, d);
      foot(m, x, 0, z, 0.36, 0.3, LILAC, d);
      // a puffy cloud lamp on top
      m.color(W, 0.35).ball(x, 3.55, z, 0.46, 0.34, 0.46, S(d, 12, 8, 5), S(d, 8, 5, 4));
      if (d < 2) for (const [dx, dy, r] of [[-0.42, -0.06, 0.29], [0.42, -0.04, 0.31], [0.05, 0.2, 0.3]]) m.ball(x + dx * Math.cos(a), 3.55 + dy, z - dx * Math.sin(a), r, r * 0.85, r, S(d, 10, 6), S(d, 7, 4));
      star3d(m, x, 4.3, z, 0.3, 0.09, GOLD, 0.6);
    });
    for (const k of [0, 2]) { // swags of light between two pairs of posts, leaving two ways in
      const a = (k / 4 + 0.125) * TAU, b = a + TAU / 4, P = (t) => [Math.sin(t) * (R + 0.55), 3.15, Math.cos(t) * (R + 0.55)];
      if (d < 2) garland(m, P(a), P(b), 0.55, 0.8, d, 0.1, k);
    }
  },
};

// ---------------------------------------------------------------- the skating ring: a low rail, a music box and strings of light
const RAIL = 20, GAPS = [0, 1, 10, 11];                      // two wide ways in
const railAt = (k) => { const a = (k / RAIL) * TAU + 0.16; return [Math.sin(a) * (RINK.r + 0.35), Math.cos(a) * (RINK.r + 0.35)]; };
const HORN = { x: -(RINK.r + 1.9), z: 0 };
PROPS.fairrink = {
  shadows: [{ x: HORN.x, z: HORN.z, r: 0.9, h: 2.5, k: 0.4 }], lamp: 3.4,
  solids: [{ x: HORN.x, z: HORN.z, r: 0.75, y0: 0, y1: 1.3 }, ...[2, 6, 12, 16].map((k) => ({ x: railAt(k)[0], z: railAt(k)[1], r: 0.2, y0: 0, y1: 3.6 }))],
  build(m, d) {
    for (let k = 0; k < RAIL; k++) {
      const [x, z] = railAt(k), [x2, z2] = railAt(k + 1);
      if (GAPS.includes(k) && GAPS.includes((k + RAIL - 1) % RAIL)) continue;
      m.color(CREAM).cyl(x, -0.1, z, 0.08, 0.58, S(d, 8, 5, 4)); if (d < 2) m.color(GOLD, 0.2).ball(x, 0.55, z, 0.12, 0.12, 0.12, S(d, 7, 5), S(d, 5, 4));
      if (!GAPS.includes(k)) m.color(k & 1 ? SKY : LILAC).tube([[x, 0.4, z], [(x + x2) / 2, 0.36, (z + z2) / 2], [x2, 0.4, z2]], 0.06, S(d, 6, 4, 3));
    }
    const tall = [2, 6, 12, 16];
    for (const [i, k] of tall.entries()) {
      const [x, z] = railAt(k);
      candy(m, x, z, 0, 3.5, 0.11, LILAC, CREAM, d);
      m.color(W, 0.8).ball(x, 3.72, z, 0.24, 0.24, 0.24, S(d, 10, 6, 4), S(d, 7, 5, 3));
      if (d < 2) { star3d(m, x, 4.14, z, 0.24, 0.07, GOLD, 0.6); const [x2, z2] = railAt(tall[(i + 1) % 4]); if (i % 2 === 0) garland(m, [x, 3.4, z], [x2, 3.4, z2], 0.5, 0.75, d, 0.09, i); }
    }
    // the music box: a drum, and a great golden horn that sings to the skaters
    const { x, z } = HORN;
    m.color(ROSE).lathe(x, -0.1, z, [[0, 0.78], [0.14, 0.7], [0.75, 0.66], [0.86, 0.78], [1.0, 0.7]], S(d, 20, 12, 8), { capB: true });
    m.color(CREAM).lathe(x, 0.9, z, [[0, 0.56], [0.12, 0.5], [0.14, 0.02]], S(d, 20, 12, 8), { capB: false });
    if (d < 2) { around(10, (sx, sz, k) => bulb(m, x + sx * 0.72, 0.5, z + sz * 0.72, 0.08, BRIGHT[k % 6])); }
    m.set({ gloss: 1 }).color(GOLD, 0.12);
    m.tube([[x, 1.0, z], [x - 0.1, 1.5, z], [x + 0.1, 1.85, z], [x + 0.5, 2.05, z]], 0.09, S(d, 8, 5, 4), 0.14);
    const bell = [[x + 0.45, 2.04, 0.14], [x + 0.85, 2.18, 0.26], [x + 1.15, 2.34, 0.46], [x + 1.32, 2.46, 0.72]], g = S(d, 18, 10, 6);
    m.loft(bell.map(([px, py, r]) => ({ p: [px, py, z], rx: r })), g, { capA: false, capB: false });
    m.color(shade(GOLD, 0.2), 0.2).loft([...bell].reverse().map(([px, py, r]) => ({ p: [px - 0.02, py, z], rx: r * 0.93 })), g, { capA: false, capB: false });
    m.set({ gloss: 0 });
    for (const [dx, dy, c] of [[1.9, 3.0, ROSE], [2.35, 2.55, SKY], [2.0, 3.6, BUTTER]]) { // three notes floating out
      m.color(c, 0.5).ball(x + dx, dy, z, 0.16, 0.12, 0.09, S(d, 8, 5, 4), S(d, 6, 4, 3)); if (d < 2) { strut(m, [x + dx + 0.13, dy + 0.02, z], [x + dx + 0.13, dy + 0.55, z], 0.035, c); m.ball(x + dx + 0.24, dy + 0.48, z, 0.13, 0.07, 0.05, 6, 4); }
    }
  },
};

// ---------------------------------------------------------------- the bouncing star
PROPS.fairbounce = {
  shadows: [{ x: 0, z: 0, r: BOUNCE.r + 0.2, h: 1, k: 0.35 }],
  solids: [{ x: 0, z: 0, r: BOUNCE.r, y0: -0.5, y1: 0.5, platform: 1, bounce: 1 }],
  build(m, d) {
    const r = BOUNCE.r;
    around(S(d, 8, 6, 4), (sx, sz) => { m.color(CREAM).tube([[sx * r, -0.1, sz * r], [sx * (r - 0.12), 0.42, sz * (r - 0.12)]], 0.12, S(d, 7, 5, 4)); if (d < 2) foot(m, sx * r, 0, sz * r, 0.2, 0.14, LILAC, d); });
    m.set({ gloss: 1 }).color(ROSE).torus(0, 0.42, 0, r - 0.08, 0.17, S(d, 40, 20, 12), S(d, 9, 6, 4), 0, TAU, 'y'); m.set({ gloss: 0 });
    revolve(m, 0, 0, 0, [[0.4, r - 0.15], [0.47, r * 0.7], [0.5, r * 0.25], [0.51, 0.02]], S(d, 40, 20, 10), (i, j) => (i === 0 ? CREAM : (j >> (d ? 0 : 1)) & 1 ? LILAC : tint(LILAC, 0.45)));
    // a gold star sewn in the middle, and lights round the rim
    const o = (k) => { const a = (k / 10) * TAU, q = k % 2 ? r * 0.26 : r * 0.58; return [Math.sin(a) * q, 0.54, Math.cos(a) * q]; };
    m.color(BUTTER, 0.55); for (let k = 0; k < 10; k++) m.tri3([0, 0.56, 0], o(k), o(k + 1));
    around(S(d, 16, 8, 0), (sx, sz, k) => bulb(m, sx * (r + 0.02), 0.6, sz * (r + 0.02), 0.09, BRIGHT[k % 6]));
  },
};
