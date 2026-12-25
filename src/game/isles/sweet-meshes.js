// The moving things of Sweetwhirl Isle: teacups, wafer boats, the giant cupcake, wobbly jellies and candle
// flames. Each bone's origin is (0,0,0): the game writes every bone's matrix itself (as in playthings.js).
import { TAU } from '../../core/math.js';
import { hex, mix, C, PLAYERS } from '../../brand.js';
import { MeshBuilder, heartOutline, starOutline } from '../../gfx/meshbuilder.js';
import { W, CREAM, GOLD, RAINBOW, PINK, PINK2, WAFER, WAFER2, CHOCO, CHOCO2, BISCUIT, BISCUIT2, surf, facet, drip, sprinkle, cherry, flame } from '../../world/isles/sweet-kit.js';

const MAT = { cloth: 0, gloss: 5, glow: 6 };
const maker = (q) => {
  const m = new MeshBuilder(q), d = q < 1 ? 1 : 0;
  const bone = (b, mat = MAT.cloth) => { m.set({ bone: b, bone2: b, weight: 0, tint: 0, mat }); return m; };
  return { m, d, bone };
};
export const CUPS = 5, BOATS = 5;

// ---------------------------------------------------------------- five teacups on their saucers
export function buildCups(q = 1) {
  const { m, d, bone } = maker(q), g = d ? 18 : 32;
  const tones = [C.rose, C.sky, C.butter, C.mint, C.lilac];
  for (let k = 0; k < CUPS; k++) {
    const col = mix(tones[k], W, 0.25), trim = k === 2 ? PINK2 : W;
    bone(k, MAT.gloss).color(mix(col, W, 0.45)).lathe(0, 0, 0, [[0.01, 0.75], [0.04, 1.3], [0.2, 1.72], [0.24, 1.6], [0.14, 1.15], [0.13, 0.05]], g);
    m.color(GOLD).torus(0, 0.215, 0, 1.69, 0.045, g, d ? 4 : 6, 0, TAU, 'y');
    // the cup: out, over the lip, and down to the floor inside
    m.color(col).lathe(0, 0.12, 0, [[0, 0.78], [0.12, 0.86], [0.42, 1.18], [0.82, 1.32], [1.0, 1.36]], g, { capB: false });
    m.color(trim).lathe(0, 0.12, 0, [[1.0, 1.36], [1.07, 1.34], [1.09, 1.27], [1.03, 1.2]], g, { capB: false });
    m.color(mix(col, W, 0.65)).lathe(0, 0.12, 0, [[1.03, 1.2], [0.6, 1.08], [0.22, 0.9], [0.18, 0.05]], g);
    m.color(GOLD).torus(0, 1.205, 0, 1.3, 0.04, g, 5, 0, TAU, 'y');
    // a cushion to sit on and a handle
    m.color(k & 1 ? C.blush : C.butter).lathe(0, 0.3, 0, [[0, 0.52], [0.14, 0.55], [0.22, 0.4], [0.23, 0.04]], d ? 10 : 18);
    m.color(col).torus(-1.5, 0.66, 0, 0.36, 0.1, d ? 14 : 22, d ? 5 : 8, Math.PI * 0.35, Math.PI * 1.65, 'z');
    // hearts, stars or dots round the outside
    for (let i = 0, n = 8; i < n; i++) {
      const a = (i / n) * TAU + 0.3; if (Math.abs(a - Math.PI * 1.5) < 0.45) continue;
      m.push(0, 0, 0, a); m.color(trim);
      if (k % 3 === 0) m.extrude(heartOutline(0.19, d ? 10 : 16), 0.1, 0, 0.72, 1.28);
      else if (k % 3 === 1) m.extrude(starOutline(0.2, 0.1), 0.1, 0, 0.72, 1.28);
      else m.ball(0, 0.72, 1.28, 0.16, 0.16, 0.07, d ? 7 : 10, d ? 5 : 7);
      m.pop();
    }
  }
  return m.packRigged();
}

// ---------------------------------------------------------------- wafer boats
export function buildBoats(q = 1) {
  const { m, d, bone } = maker(q), sails = [C.rose, C.sky, C.mint, C.lilac, C.butter];
  const L = 1.5, Wd = 0.82;
  // half-length profile: a rounded stern and a pointed bow
  const beam = (t) => Math.pow(Math.max(0, 1 - Math.abs(t) ** (t > 0 ? 2 : 3.2)), t > 0 ? 0.75 : 0.5);
  for (let k = 0; k < BOATS; k++) {
    bone(k);
    const n = d ? 12 : 22, sheer = (t) => 0.3 + 0.2 * Math.max(0, t) ** 3 + 0.08 * Math.max(0, -t) ** 4;
    // the hull: two courses of wafer with a waffle of darker lines
    surf(m, n * 2, d ? 4 : 8, (u, v) => {
      const s = u < 0.5 ? 1 : -1, t = (u < 0.5 ? u * 4 - 1 : 1 - (u - 0.5) * 4), bw = Wd * beam(t), a = v * Math.PI / 2;
      const x = s * bw * Math.sin(a), y = -0.22 + (sheer(t) + 0.22) * (1 - Math.cos(a)), z = t * L;
      const tone = (Math.floor(v * 4.01) + Math.floor(u * 16.01)) & 1 ? WAFER : mix(WAFER, WAFER2, 0.55);
      return [x, y, z, s * Math.sin(a), -Math.cos(a), t * 0.5 * Math.abs(t), tone];
    });
    // the deck inside and a chocolate gunwale
    surf(m, n, 1, (u, v) => { const t = u * 2 - 1, bw = Wd * beam(t) * 0.97; return [bw * (v * 2 - 1), 0.2, t * L * 0.98, 0, 1, 0, Math.floor(u * 9) & 1 ? BISCUIT : BISCUIT2]; });
    for (const s of [-1, 1]) {
      surf(m, n, 1, (u, v) => { const t = u * 2 - 1, bw = Wd * beam(t) * 0.97; return [s * bw, 0.2 + (sheer(t) - 0.2) * v, t * L * 0.98, -s, 0.2, 0, WAFER2]; });
      const rim = []; for (let i = 0, p = d ? 10 : 20; i <= p; i++) { const t = (i / p) * 1.98 - 0.99; rim.push([s * Wd * beam(t), sheer(t), t * L]); }
      m.color(CHOCO).tube(rim, 0.085, d ? 5 : 8);
    }
    m.color(CHOCO2).tube([[0, sheer(1), L * 0.99], [0, 0.78, L * 1.06], [0, 0.92, L * 0.96]], 0.09, 8, 0.05);
    bone(k, MAT.gloss).color(sails[k]).ball(0, 0.98, L * 0.93, 0.12, 0.12, 0.12, 10, 8);
    // mast, pennant and a cushion
    bone(k).color(W).cyl(0, 0.2, -L * 0.68, 0.05, 1.7, 8);
    m.color(sails[k]).tri3([0, 1.85, -L * 0.68], [0, 1.45, -L * 0.68], [0, 1.65, -L * 0.68 - 0.72], true);
    bone(k, MAT.gloss).color(GOLD).ball(0, 1.93, -L * 0.68, 0.09, 0.09, 0.09, 8, 6);
    bone(k).color(sails[k]).lathe(0, 0.2, -0.15, [[0, 0.42], [0.12, 0.44], [0.2, 0.3], [0.21, 0.03]], d ? 10 : 18);
    m.color(W).extrude(heartOutline(0.14, 12), 0.05, 0, 0.55, -L * 0.68 + 0.07);
    for (const s of [-1, 1]) m.color(mix(sails[k], W, 0.35)).ball(s * (Wd + 0.02), 0.12, 0, 0.06, 0.17, 0.17, 8, 6); // round badges on the sides
  }
  return m.packRigged();
}

// ---------------------------------------------------------------- the giant cupcake, one bone per thing added
export const PART = { case: 0, sponge: 1, frost: 2, top: 2 + PLAYERS.length, sprinkles: 2 + PLAYERS.length * 2, count: 3 + PLAYERS.length * 2 };
const emblemOutline = (name, s, n) => {
  if (name === 'heart') return heartOutline(s, n);
  if (name === 'star') return starOutline(s * 1.1, s * 0.52);
  if (name === 'moon') return [...Array.from({ length: 11 }, (_, k) => { const a = 0.6 + (k / 10) * 4.9; return [Math.cos(a) * s, Math.sin(a) * s]; }), ...Array.from({ length: 9 }, (_, k) => { const a = 5.0 - ((k + 1) / 10) * 3.7; return [s * 0.42 + Math.cos(a) * s * 0.78, s * 0.04 + Math.sin(a) * s * 0.72]; })];
  return Array.from({ length: n * 2 }, (_, k) => { const a = (k / (n * 2)) * TAU, r = s * (0.55 + 0.5 * Math.abs(Math.sin(a * 2))); return [Math.cos(a) * r, Math.sin(a) * r]; }); // four leaves
};
const frostAt = (u, phi) => { // the piped swirl: three coils that narrow to a curl
  const a = u * 2.8 * TAU, R = 0.95 * Math.pow(1 - u, 0.9) + 0.03, y = 1.55 + u * 1.25, rad = 0.52 * (1 - u * 0.7) * (1 + 0.12 * Math.cos(phi * 6));
  const o = [Math.sin(a), 0, Math.cos(a)], c = Math.cos(phi), s = Math.sin(phi);
  return [o[0] * (R + c * rad), y + s * rad, o[2] * (R + c * rad), o[0] * c, s, o[2] * c];
};
export function buildCupcake(q = 1) {
  const { m, d, bone } = maker(q), g = d ? 24 : 48;
  // the pleated paper case
  bone(PART.case);
  surf(m, d ? 56 : 112, 3, (u, v) => {
    const a = u * TAU, pleat = 1 + 0.055 * Math.cos(a * 28), r = (1.02 + 0.36 * v) * pleat;
    return [Math.sin(a) * r, v * 0.95, Math.cos(a) * r, Math.sin(a) + Math.cos(a) * 0.8 * Math.sin(a * 28), -0.3, Math.cos(a) - Math.sin(a) * 0.8 * Math.sin(a * 28), Math.cos(a * 28) > 0 ? mix(C.sky, W, 0.35) : C.sky];
  });
  m.color(W).torus(0, 0.95, 0, 1.39, 0.05, g, 5, 0, TAU, 'y');
  // the sponge, risen and golden
  bone(PART.sponge).color(hex('#F4C070')).lathe(0, 0.8, 0, [[0, 1.3], [0.15, 1.45, hex('#E9A858')], [0.42, 1.36, hex('#F4C070')], [0.66, 1.0, hex('#FFD48A')], [0.8, 0.5, hex('#FFDC9A')], [0.84, 0.05, hex('#FFDC9A')]], g);
  if (!d) for (let k = 0; k < 26; k++) { const a = k * 2.4, r = 1.0 + (k % 4) * 0.1; m.color(CHOCO).ball(Math.sin(a) * r, 0.8 + (1.5 - r) * 0.95, Math.cos(a) * r, 0.08, 0.06, 0.08, 6, 4); }
  // icing in each player's own colour
  for (const [i, p] of PLAYERS.entries()) {
    const col = mix(p.color, W, 0.38), hi = mix(p.color, W, 0.66);
    bone(PART.frost + i, MAT.gloss);
    surf(m, d ? 44 : 84, d ? 10 : 18, (u, v) => { const phi = v * TAU, s = frostAt(u, phi); s.push(mix(col, hi, 0.5 + 0.5 * Math.sin(phi))); return s; });
    m.color(col).lathe(0, 1.45, 0, [[0, 0.95], [0.5, 0.55], [1.0, 0.25], [1.35, 0.05]], d ? 14 : 24);
    // and a sweet in the shape of their badge to stand on top
    bone(PART.top + i, MAT.gloss).color(W).cyl(0, 2.8, 0, 0.06, 0.55, 8);
    const o = emblemOutline(p.emblem, 0.48, d ? 12 : 20);
    m.color(p.color); m.extrude(o, 0.22, 0, 3.72, 0);
    m.color(W); m.extrude(o.map(([x, y]) => [x * 0.55, y * 0.55]), 0.3, 0, 3.72, 0);
  }
  // sprinkles, a ring of cherries
  bone(PART.sprinkles);
  for (let k = 0, n = d ? 50 : 120; k < n; k++) {
    const u = 0.03 + ((k * 0.618) % 1) * 0.82, phi = 0.25 + ((k * 0.377) % 1) * 2.6, s = frostAt(u, phi);
    sprinkle(m, [s[0], s[1], s[2]], [s[3], s[4], s[5]], k * 1.7, 0.2, RAINBOW[k % 6]);
  }
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.5; bone(PART.sprinkles); cherry(m, Math.sin(a) * 1.22, 1.34, Math.cos(a) * 1.22, 0.17, 1); }
  return m.packRigged();
}

// ---------------------------------------------------------------- wobbly jellies
export const JELLY_TONES = ['#FF6FA8', '#8FE06A', '#FFB347', '#A98BFF', '#5FD0F0', '#FF8E72', '#FFD84D'].map(hex);
export function buildJellies(n, q = 1) {
  const { m, d, bone } = maker(q);
  for (let k = 0; k < n; k++) {
    const col = JELLY_TONES[k % JELLY_TONES.length], lo = mix(col, C.plum, 0.12), hi = mix(col, W, 0.55);
    bone(k, MAT.gloss);
    // a fluted mould: ten ridges, two tiers
    const prof = [[0, 1.42], [0.12, 1.5], [0.55, 1.3], [0.78, 1.16], [0.84, 0.94], [0.92, 0.92], [1.2, 0.82], [1.4, 0.55], [1.47, 0.05]];
    surf(m, d ? 30 : 60, prof.length - 1, (u, v) => {
      const a = u * TAU, i = Math.round(v * (prof.length - 1)), [y, r] = prof[i], f = i === 0 || i === prof.length - 1 ? 0 : 0.085, rr = r * (1 + f * Math.cos(a * 10));
      const p = prof[Math.max(0, i - 1)], n2 = prof[Math.min(prof.length - 1, i + 1)], dy = n2[0] - p[0], dr = n2[1] - p[1];
      const slope = f * 10 * Math.sin(a * 10);
      return [Math.sin(a) * rr, y, Math.cos(a) * rr, (Math.sin(a) + Math.cos(a) * slope) * dy, -dr, (Math.cos(a) - Math.sin(a) * slope) * dy, i < 2 ? lo : mix(col, hi, Math.max(0, y - 0.3) * 0.55 + Math.max(0, Math.cos(a * 10)) * 0.2)];
    });
    bone(k, MAT.gloss).color(W, 0.35).ball(-0.55, 0.95, 0.85, 0.12, 0.2, 0.07, 8, 6);
    bone(k).color(CREAM).lathe(0, 1.42, 0, [[0, 0.56], [0.14, 0.58], [0.22, 0.36], [0.33, 0.38], [0.46, 0.14], [0.55, 0.03]], d ? 12 : 22);
    cherry(m, 0, 1.9, 0, 0.21, d);
    // happy closed eyes and pink cheeks: a friendly pudding
    for (const s of [-1, 1]) {
      bone(k).color(C.plum).torus(s * 0.33, 0.58, 1.38, 0.13, 0.038, d ? 8 : 12, 4, 0, Math.PI, 'z');
      m.color(mix(C.rose, W, 0.2)).ball(s * 0.6, 0.4, 1.33, 0.14, 0.09, 0.06, 8, 6);
    }
    m.color(C.plum).torus(0, 0.44, 1.45, 0.13, 0.034, d ? 8 : 12, 4, Math.PI, TAU, 'z');
  }
  return m.packRigged();
}

// ---------------------------------------------------------------- candle flames: bones 0..n-1
export function buildFlames(n, q = 1) {
  const { m, d, bone } = maker(q);
  for (let k = 0; k < n; k++) { bone(k, MAT.glow); flame(m, 0, 0, 0, k === n - 1 ? 0.55 : 0.23, d); }
  return m.packRigged();
}
