// The five things to do a few steps from where everybody starts: the Blossom Carousel, the Heart
// Goal, the Rainbow Slide, the Petal Piano and the Peekaboo Pots. This file is what stands still
// (props, solids and where they go). What happens is in game/activities.js, what moves is in
// actors/playthings.js. Same prop rules as props.js. Nothing here touches the island's dice, so
// every old tree stays where children know it.
import { TAU, ease, lerp } from '../core/math.js';
import { hex, mix, C } from '../brand.js';
import { heartOutline, starOutline } from '../gfx/meshbuilder.js';
import { PROPS, rbox } from './props.js';

const W = C.white, CREAM = C.cream, GOLD = C.gold;
const S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);
export const RAINBOW = [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac];
const LEAF = hex('#7FDDB0');

// ---------------------------------------------------------------- where, and how big
// Everything stays more than 14 m from the fountain at (0, 10) and within a few seconds of spawn.
export const CAROUSEL = { x: -14, z: -5, r: 4, deck: 0.35, seatR: 2.85, seats: 6, roof: 5 };
export const PITCH = {
  balls: [{ x: -3.5, z: 28, r: 0.8 }, { x: 0.5, z: 29.5, r: 0.5 }],
  goal: { x: -3, z: 35.5, w: 6, h: 3, depth: 1.5 },
};
export const SLIDE = { x: 20, z: 16, top: 3, end: 0.35, deck: 1.3, ramp: 6.2, chute: 7.2, steps: 12, width: 0.8 };
export const PIANO = { x: 0, z: -10.5, keys: 8, gap: 1.75, w: 1.55, len: 3, h: 0.14 };
export const POTS = { x: -21, z: 10, ring: 4, n: 5, rim: 1.02, scale: 0.82 };

export const keyX = (k) => PIANO.x + (k - (PIANO.keys - 1) / 2) * PIANO.gap;
export const potAt = (k) => {
  const a = (k / POTS.n) * TAU + 0.3;
  return [POTS.x + Math.cos(a) * POTS.ring, POTS.z + Math.sin(a) * POTS.ring];
};
/** height of the chute above the ground, t = 0 at the top, 1 at the bottom */
export const chuteHeight = (t) => SLIDE.end + (SLIDE.top - SLIDE.end) * (1 - lerp(t, ease(t), 0.7));

// ---------------------------------------------------------------- Blossom Carousel (the part that stays put)
PROPS.merrybase = {
  shadows: [{ x: 0, z: 0, r: 4.6, h: 2.5, k: 0.35 }],
  solids: [
    { x: 0, z: 0, r: CAROUSEL.r, y0: -1, y1: CAROUSEL.deck, platform: 1 },
    { x: 0, z: 0, r: 0.45, y0: 0, y1: CAROUSEL.roof },
  ],
  build(m, d) {
    const g = S(d, 36, 22, 12);
    m.color(CREAM).lathe(0, -0.3, 0, [[0, 4.75], [0.42, 4.6], [0.46, 4.05], [0.3, 4.02]], g, { capB: false });
    if (d > 1) return;
    for (let k = 0; k < 24; k += S(d, 1, 2)) {
      const a = (k / 24) * TAU;
      m.color(k & 1 ? C.butter : C.blush, 0.3);
      m.ball(Math.sin(a) * 4.4, 0.17, Math.cos(a) * 4.4, 0.17, 0.12, 0.17, S(d, 6, 5), 4);
    }
  },
};

// ---------------------------------------------------------------- Heart Goal
const G = PITCH.goal;
const netPosts = Array.from({ length: 9 }, (_, k) => ({
  x: -G.w / 2 + (k * G.w) / 8, z: G.depth, r: 0.3, y0: 0, y1: 2.4,
}));
PROPS.heartgoal = {
  shadows: [{ x: -G.w / 2, z: 0, r: 0.5, h: 3, k: 0.4 }, { x: G.w / 2, z: 0, r: 0.5, h: 3, k: 0.4 }],
  // thin posts only: a wall as wide as the net would shove the camera about
  solids: [...[-1, 1].map((s) => ({ x: (s * G.w) / 2, z: 0, r: 0.24, y0: 0, y1: G.h })), ...netPosts],
  build(m, d) {
    const hw = G.w / 2, sides = S(d, 8, 6, 4);
    for (const s of [-1, 1]) {
      m.color(W).cyl(s * hw, -0.2, 0, 0.2, G.h + 0.2, sides);
      if (d < 2) for (let k = 0; k < 4; k++) {
        m.color(C.rose).cyl(s * hw, 0.35 + k * 0.75, 0, 0.215, 0.32, sides);
      }
      m.set({ gloss: 1 }).color(GOLD, 0.4).ball(s * hw, G.h + 0.2, 0, 0.3, 0.3, 0.3, sides, 5);
      m.set({ gloss: 0 });
      m.color(W).tube([[s * hw, G.h, 0], [s * hw, 2.4, G.depth], [s * hw, -0.2, G.depth]], 0.09, S(d, 5, 4, 3));
    }
    const points = S(d, 9, 7, 5), bar = Array.from({ length: points }, (_, k) => {
      const t = k / (points - 1);
      return [-hw + G.w * t, G.h + Math.sin(t * Math.PI) * 0.55, 0];
    });
    m.color(C.rose).tube(bar, 0.18, sides);
    m.color(W).tube([[-hw, 2.4, G.depth], [hw, 2.4, G.depth]], 0.09, S(d, 5, 4, 3));
    m.set({ gloss: 1 }).color(C.rose, 0.45).extrude(heartOutline(0.7, S(d, 20, 14, 8)), 0.3, 0, G.h + 1.3, 0);
    m.set({ gloss: 0 });
    // the net: ribbons you can see through
    const n = S(d, 12, 6, 3);
    m.color(mix(C.sky, W, 0.55), 0.1);
    for (let k = 1; k < n; k++) {
      const x = -hw + (G.w * k) / n;
      m.tube([[x, 0, G.depth], [x, 2.4, G.depth], [x, G.h + Math.sin((k / n) * Math.PI) * 0.55, 0.05]], 0.025, 3);
    }
    if (d < 2) for (const y of [0.7, 1.5]) m.tube([[-hw, y, G.depth], [hw, y, G.depth]], 0.025, 3);
    // the goal line, painted on the ground
    for (let k = 0; k < 11; k++) {
      m.color(k & 1 ? C.butter : W, 0.15);
      m.quad([-hw + k * (G.w / 11), 0.03, 0.14], [-hw + (k + 1) * (G.w / 11), 0.03, 0.14],
        [-hw + (k + 1) * (G.w / 11), 0.03, -0.14], [-hw + k * (G.w / 11), 0.03, -0.14]);
    }
  },
};
PROPS.ballring = { // where each ball waits, so you know where it will come back to
  shadows: [], solids: [],
  build(m, d, v) {
    m.color(v < 0.5 ? C.rose : C.sky, 0.25).torus(0, 0.03, 0, v < 0.5 ? 1.15 : 0.75, 0.07, S(d, 28, 16, 10), 4, 0, TAU, 'y');
  },
};

// ---------------------------------------------------------------- Rainbow Slide
// Walk up the steps at one end, whee down the other. Local +z is the steps, -z the chute.
const rampSteps = Array.from({ length: SLIDE.steps }, (_, k) => {
  const run = SLIDE.ramp / SLIDE.steps;
  return { z: SLIDE.deck + SLIDE.ramp - (k + 0.5) * run, hz: run / 2 + 0.05, top: ((k + 1) * SLIDE.top) / SLIDE.steps };
});
const CHUTE_N = 24;
const chuteSteps = Array.from({ length: CHUTE_N }, (_, k) => {
  const run = SLIDE.chute / CHUTE_N;
  return { z: -SLIDE.deck - (k + 0.5) * run, hz: run / 2 + 0.05, top: chuteHeight((k + 0.5) / CHUTE_N) };
});
const under = (top) => (top < 2.2 ? -1 : top - 0.45);
const rail = (q, x, up) => ({ x, z: q.z, hx: 0.11, hz: q.hz, y0: under(q.top), y1: q.top + up });

const SIDE = mix(C.lilac, W, 0.35);
PROPS.rainbowslide = {
  shadows: [{ x: 0, z: 0, r: 2, h: 4 }, { x: 0, z: 4.5, r: 1.2, h: 1.5, k: 0.4 }, { x: 0, z: -4.5, r: 1.2, h: 1.5, k: 0.4 }],
  solids: [
    { x: 0, z: 0, hx: 1.25, hz: SLIDE.deck, y0: SLIDE.top - 0.45, y1: SLIDE.top, platform: 1 },
    ...rampSteps.map((q) => ({ x: 0, z: q.z, hx: 1, hz: q.hz, y0: under(q.top), y1: q.top, platform: 1 })),
    ...chuteSteps.map((q) => ({ x: 0, z: q.z, hx: SLIDE.width, hz: q.hz, y0: -1, y1: q.top, platform: 1 })),
    ...rampSteps.flatMap((q) => [rail(q, -1.12, 0.8), rail(q, 1.12, 0.8)]),
    ...chuteSteps.flatMap((q) => [rail(q, -SLIDE.width - 0.11, 0.5), rail(q, SLIDE.width + 0.11, 0.5)]),
    ...[-1, 1].map((s) => ({ x: s * 1.34, z: 0, hx: 0.11, hz: SLIDE.deck, y0: SLIDE.top - 0.45, y1: SLIDE.top + 0.8 })),
  ],
  build(m, d) {
    const H = SLIDE.top, dk = SLIDE.deck, sides = S(d, 7, 5, 4);
    m.ao = null;
    // steps, one colour each, filled to the ground so there is nothing to crawl under
    const stride = S(d, 1, 2, 4), run = SLIDE.ramp / SLIDE.steps;
    for (let k = 0; k < SLIDE.steps; k += stride) {
      const g = rampSteps.slice(k, k + stride), top = g[g.length - 1].top;
      const z = (g[0].z + g[g.length - 1].z) / 2;
      m.color(RAINBOW[(k / stride) % 6]);
      rbox(m, 0, -0.2, z, 2.06, top + 0.2, run * g.length + 0.06, { seg: S(d, 10, 8, 4), bevel: 0.09, pow: 8 });
    }
    if (d < 2) for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { // soft clouds round its feet
      const z = -dk - SLIDE.chute + 0.7 + k * 2.2;
      m.color(mix(k & 1 ? C.blush : C.sky, W, 0.6), 0.1);
      m.ball(s * 1.05, 0.12, z, 0.46, 0.36, 0.56, S(d, 9, 6), S(d, 6, 4));
      m.ball(s * 1.12, 0.05, z + 0.55, 0.32, 0.26, 0.38, S(d, 8, 5), S(d, 5, 4));
    }
    // the deck and its four legs
    m.color(CREAM).box(0, H - 0.3, 0, 2.6, 0.3, dk * 2);
    m.quad([-1.3, H - 0.3, -dk], [1.3, H - 0.3, -dk], [1.3, H - 0.3, dk], [-1.3, H - 0.3, dk]);
    for (const x of [-1.15, 1.15]) for (const z of [-dk + 0.15, dk - 0.15]) {
      m.color(W).cyl(x, -0.2, z, 0.14, H, sides);
    }
    // a little heart roof, so it can be spotted over people's heads
    for (const x of [-1.25, 1.25]) m.color(W).cyl(x, H, 0, 0.09, 2.3, sides);
    m.color(C.blush).tube([[-1.25, H + 2.3, 0], [0, H + 2.9, 0], [1.25, H + 2.3, 0]], 0.14, sides);
    m.set({ gloss: 1 }).color(C.rose, 0.6).extrude(heartOutline(0.55, S(d, 18, 12, 8)), 0.25, 0, H + 3.45, 0);
    m.set({ gloss: 0 });
    // the chute: six rainbow lanes running all the way down
    const n = S(d, 16, 8, 4), lane = (SLIDE.width * 2) / 6;
    const at = (t) => [-dk - t * SLIDE.chute, chuteHeight(t) + 0.02];
    m.set({ gloss: 0.8 });
    for (let k = 0; k < n; k++) {
      const [z0, y0] = at(k / n), [z1, y1] = at((k + 1) / n);
      for (let l = 0; l < 6; l += S(d, 1, 1, 2)) {
        const x0 = -SLIDE.width + l * lane, x1 = x0 + lane * S(d, 1, 1, 2);
        m.color(mix(RAINBOW[l], W, 0.15), 0.12).quad([x1, y0, z0], [x1, y1, z1], [x0, y1, z1], [x0, y0, z0]);
      }
      // the side of the chute, down to the ground
      m.color(SIDE);
      for (const s of [-1, 1]) {
        const x = s * SLIDE.width;
        const a = [x, -0.2, z0], b = [x, -0.2, z1], c = [x, y1, z1], e = [x, y0, z0];
        if (s > 0) m.quad(a, b, c, e); else m.quad(b, a, e, c);
      }
    }
    m.color(SIDE).quad([SLIDE.width, -0.2, -dk - SLIDE.chute], [-SLIDE.width, -0.2, -dk - SLIDE.chute],
      [-SLIDE.width, SLIDE.end, -dk - SLIDE.chute], [SLIDE.width, SLIDE.end, -dk - SLIDE.chute]);
    m.set({ gloss: 0 });
    if (d < 2) for (const s of [-1, 1]) { // hearts and stars painted down the sides
      m.push(s * (SLIDE.width + 0.03), 0, 0, (s * Math.PI) / 2);
      for (let k = 0; k < 3; k++) {
        const t = 0.12 + k * 0.22, y = chuteHeight(t) * 0.55;
        const shape = k & 1 ? starOutline(0.34, 0.17) : heartOutline(0.34, S(d, 16, 10));
        m.color(k & 1 ? C.butter : C.rose, 0.25).extrude(shape, 0.04, s * (dk + t * SLIDE.chute), y, 0);
      }
      m.pop();
    }
    // rounded rims to hold on to
    for (const s of [-1, 1]) {
      const x = s * (SLIDE.width + 0.08);
      const points = S(d, 13, 7, 4), rim = Array.from({ length: points }, (_, k) => {
        const [z, y] = at(k / (points - 1));
        return [x, y + 0.34, z];
      });
      m.color(W).tube(rim, 0.14, sides);
      m.color(GOLD, 0.3).tube([[s * 1.15, 0.8, dk + SLIDE.ramp], [s * 1.15, H + 0.8, dk], [s * 1.25, H + 0.8, -dk + 0.1]], 0.09, sides);
      if (d < 2) for (let k = 0; k <= 2; k++) {
        const t = k / 2, z = dk + SLIDE.ramp * (1 - t), y = t * H;
        m.color(W).cyl(s * 1.15, Math.max(-0.2, y - 0.3), z, 0.07, y > 0 ? 1.1 : 1, 4);
        m.color(RAINBOW[k * 2]).ball(s * 1.15, y + 0.95, z, 0.17, 0.17, 0.17, 6, 4);
      }
    }
    // a soft cushion at the bottom
    m.color(C.blush).lathe(0, -0.1, -dk - SLIDE.chute - 0.7, [[0, 1.05], [0.16, 0.95], [0.2, 0.05]], S(d, 18, 12, 8));
  },
};

// ---------------------------------------------------------------- Petal Piano
PROPS.petalkey = {
  shadows: [],
  solids: [{ x: 0, z: 0, hx: PIANO.w / 2, hz: PIANO.len / 2, y0: -0.5, y1: PIANO.h, platform: 1 }],
  build(m, d, v) {
    const col = RAINBOW[Math.floor(v * PIANO.keys) % 6], hz = PIANO.len / 2;
    m.ao = null;
    m.color(col, 0.18);
    rbox(m, 0, -0.1, 0, PIANO.w, PIANO.h + 0.1, PIANO.len, { seg: S(d, 20, 12, 8), bevel: 0.07, pow: 4 });
    if (d > 1) return;
    m.color(CREAM, 0.3);
    rbox(m, 0, PIANO.h - 0.06, -hz + 0.55, PIANO.w * 0.66, 0.08, 0.75, { seg: S(d, 14, 10), bevel: 0.03, pow: 3 });
    for (let k = 0; k < 5; k++) { // a five-petal flower at the far end of each key
      const a = (k / 5) * TAU;
      m.color(col, 0.6).ball(Math.sin(a) * 0.2, PIANO.h + 0.03, -hz + 0.55 + Math.cos(a) * 0.2, 0.14, 0.05, 0.14, S(d, 7, 5), 4);
    }
    m.color(GOLD, 0.6).ball(0, PIANO.h + 0.05, -hz + 0.55, 0.11, 0.07, 0.11, S(d, 7, 5), 4);
  },
};

PROPS.notepost = { // two tall golden notes, so anyone can see these pads make music
  shadows: [{ x: 0, z: 0, r: 0.6, h: 3, k: 0.45 }],
  solids: [{ x: 0, z: 0, r: 0.3, y0: 0, y1: 2.6 }],
  build(m, d, v) {
    const col = v < 0.5 ? C.rose : C.sky, sides = S(d, 8, 6, 4), seg = S(d, 12, 8, 6), rings = S(d, 9, 6, 4);
    m.color(CREAM).lathe(0, -0.2, 0, [[0, 0.55], [0.4, 0.4], [0.46, 0.05]], seg);
    m.color(W).cyl(0, 0.2, 0, 0.07, 1.1, sides);
    m.set({ gloss: 1 }).color(col, 0.3);
    for (const x of [-0.42, 0.42]) {
      m.ball(x - 0.17, 1.42 + x * 0.25, 0, 0.3, 0.22, 0.18, seg, rings);
      m.color(GOLD, 0.3).cyl(x + 0.07, 1.42 + x * 0.25, 0, 0.065, 1.2, sides);
      m.color(col, 0.3);
    }
    m.color(GOLD, 0.3).tube([[-0.35, 2.52, 0], [0.49, 2.73, 0]], 0.13, sides);
    m.set({ gloss: 0 });
  },
};

// ---------------------------------------------------------------- Peekaboo Pots
const POT_COL = [C.rose, C.sky, C.butter, C.mint, C.lilac];
PROPS.peekpot = {
  shadows: [{ x: 0, z: 0, r: 0.9, h: 1.3 }],
  solids: [{ x: 0, z: 0, r: 0.75, y0: 0, y1: POTS.rim }],
  build(m, d, v) {
    const col = POT_COL[Math.floor(v * 5) % 5], g = S(d, 18, 12, 8), rim = POTS.rim;
    m.color(col).lathe(0, -0.15, 0, [[0, 0.5], [0.4, 0.72], [0.85, 0.76], [rim - 0.05, 0.68]], g, { capB: false });
    m.color(mix(col, W, 0.45)).lathe(0, rim - 0.2, 0, [[0, 0.72], [0.06, 0.86], [0.2, 0.86], [0.26, 0.7]], g, { capB: false });
    m.color(hex('#A9727E')).lathe(0, rim - 0.06, 0, [[0, 0.72], [0.02, 0.05]], g);
    // long leaves spilling over the side
    const leaves = S(d, 6, 4, 3);
    for (let k = 0; k < leaves; k++) {
      const a = (k / leaves) * TAU + 0.7, at = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
      m.color(k & 1 ? LEAF : mix(LEAF, C.butter, 0.35), 0.08).loft([
        { p: at(0.66, rim - 0.02), rx: 0.12, rz: 0.07 }, { p: at(0.9, rim + 0.06), rx: 0.27, rz: 0.11 },
        { p: at(1.08, rim - 0.1), rx: 0.22, rz: 0.1 }, { p: at(1.15, rim - 0.22), rx: 0.1, rz: 0.06 },
      ], S(d, 8, 6, 4));
    }
    if (d > 1) return;
    m.set({ gloss: 1 }).color(W, 0.2).extrude(starOutline(0.24, 0.12), 0.08, 0, 0.45, 0.76);
    m.set({ gloss: 0 });
  },
};

// ---------------------------------------------------------------- layout
/** star(x, z, up, y) comes from World.layout, so these two join the list after the old stars */
export function layoutPlayground(world, star) {
  world.put('merrybase', CAROUSEL.x, CAROUSEL.z);
  world.put('heartgoal', PITCH.goal.x, PITCH.goal.z);
  PITCH.balls.forEach((b, k) => world.put('ballring', b.x, b.z, { v: k / 2 }));
  const slide = world.put('rainbowslide', SLIDE.x, SLIDE.z);
  for (let k = 0; k < PIANO.keys; k++) world.put('petalkey', keyX(k), PIANO.z, { v: (k + 0.5) / PIANO.keys });
  for (const [k, x] of [keyX(0) - 1.55, keyX(PIANO.keys - 1) + 1.55].entries()) {
    world.put('notepost', x, PIANO.z - 0.8, { v: k / 2 });
  }
  for (let k = 0; k < POTS.n; k++) {
    const [x, z] = potAt(k);
    world.put('peekpot', x, z, { v: (k + 0.5) / POTS.n, s: POTS.scale, ry: Math.atan2(POTS.x - x, POTS.z - z) });
  }
  star(SLIDE.x, SLIDE.z, 1.2, slide.y + SLIDE.top);
  star(POTS.x, POTS.z);
}
