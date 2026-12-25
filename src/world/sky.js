// Everything high above: places from about 60 m up to 1000 m. Props that float are cut into their own layers (see World.mesh),
// so they cost nothing to a child on the ground. Where things are: sky-paths.js. How the eight big places look: sky-places.js.
import { PROPS, rbox, bowShape } from './props.js';
import { starOutline } from '../gfx/meshbuilder.js';
import { TAU, C, W, S, TONE, RAINBOW, mix, hex, sky, floor, cloud, land, tree, bloom, pour, crystals } from './sky-kit.js';
import { HOUSES, NEST, OLD_TREE, PERCH } from './sky-places.js';
import { TIERS, T, FOOT, DOCK, BLOSSOMS, SLIDES, LANES, PIECE, SPOUTS, ISLETS_UP, PILLOWS, at, local } from './sky-paths.js';

/** places with a name: { key, icon, name, x, z, r, y } in world coordinates */
export const SKY_SPOTS = TIERS.map((t) => ({ key: 'sky' + t.id, icon: t.icon, name: t.name, x: t.x, z: t.z, r: t.r + 5, y: t.y }));
const GOLD = C.gold, KIND = { skyvillage: 'village', skyfalls: 'falls', skyorchard: 'orchard', skywhalerest: 'whale', skygarden: 'garden', skypinwheel: 'pinwheel', skystars: 'stars', skymoon: 'moon' };

// ---------------------------------------------------------------- ways up and down
PROPS.skylift = { // the balloon's deck by the plaza: a round flower of planks, two lamps, a sign with a cloud on it
  shadows: [{ x: 0, z: 0, r: 3, h: 1, k: 0.5 }], solids: [{ x: 0, z: 0, r: 3.1, y0: -1, y1: 0.36, platform: 1 }, { x: -3.5, z: -1.6, r: 0.25, y0: 0, y1: 3 }, { x: 3.5, z: -1.6, r: 0.25, y0: 0, y1: 3 }], lamp: 3,
  build(m, d) {
    m.ao = null; const seg = S(d, 36, 18, 10); m.color(C.cream).lathe(0, -1, 0, [[0, 3.3], [1.1, 3.2], [1.3, 3.1], [1.36, 2.95], [1.361, 0.05]], seg);
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; m.color(k & 1 ? C.blush : mix(C.sky, W, 0.35)).ball(Math.sin(a) * 2.1, 0.33, Math.cos(a) * 2.1, 0.62, 0.08, 0.82, S(d, 12, 7, 5), S(d, 5, 4, 3)); } m.color(GOLD, 0.2).torus(0, 0.33, 0, 3.02, 0.1, seg, S(d, 6, 4, 3), 0, TAU, 'y'); if (d < 2) { m.color(GOLD, 0.3).lathe(0, 0.34, 0, [[0, 0.95], [0.08, 0.8], [0.081, 0.05]], S(d, 18, 10)); }
    for (const s of [-1, 1]) { m.color(W).lathe(s * 3.5, -0.4, -1.6, [[0, 0.26], [0.5, 0.15], [3.1, 0.11]], S(d, 10, 6, 4)); m.color(hex('#FFE7A6'), 0.95).ball(s * 3.5, 3, -1.6, 0.34, 0.4, 0.34, S(d, 12, 8, 5), S(d, 9, 6, 4)); if (d < 2) { m.color(GOLD, 0.2).torus(s * 3.5, 2.62, -1.6, 0.22, 0.07, 12, 5, 0, TAU, 'y'); bowShape(m, s * 3.5, 2.2, -1.45, 0.38, s < 0 ? C.rose : C.sky, d); } }
    // the sign between the lamps: a cloud, and an arrow up
    if (d < 2) { m.color(W).tube([[-3.5, 2.75, -1.6], [0, 3.6, -1.6], [3.5, 2.75, -1.6]], 0.08, 5); m.color(C.sky, 0.3); for (const [x, y, r] of [[0, 3.5, 0.72], [-0.75, 3.35, 0.5], [0.75, 3.35, 0.52]]) m.ball(x, y, -1.6, r, r * 0.85, 0.26, S(d, 16, 9), S(d, 10, 6)); m.color(W, 0.7); m.extrude([[-0.12, -0.42], [0.12, -0.42], [0.12, 0.05], [0.36, 0.05], [0, 0.45], [-0.36, 0.05], [-0.12, 0.05]], 0.16, 0, 3.48, -1.32); }
  },
};
PROPS.skydock = sky({ // where the balloon waits at Cotton Hollow
  solids: [floor(0, 0, 3.6, 0)],
  build(m, d) { cloud(m, d, [[0, -1.9, 0, 3.7, 0.5], [2.2, -2, 1.4, 1.8, 0.7], [-2.2, -2, 1.2, 1.9, 0.7], [0.2, -2.1, -2.4, 1.8, 0.7], [0, -3, 0, 2.6, 0.7]], { cell: 0.95 }); m.color(hex('#FFD9C0')).lathe(0, -0.35, 0, [[0, 3.5], [0.3, 3.55], [0.35, 3.4], [0.351, 0.05]], S(d, 30, 16, 9)); m.color(GOLD, 0.5).torus(0, 0, 0, 3.45, 0.1, S(d, 30, 16, 9), S(d, 5, 4, 3), 0, TAU, 'y'); },
});
PROPS.skyblossom = sky({ // step in, and it throws you to the next isle
  solids: [],
  build(m, d) {
    for (const [n, r, rise, w, col, o] of [[8, 2.75, 0.62, 0.92, C.rose, 0], [8, 2.0, 0.95, 0.72, C.blush, 0.39], [6, 1.15, 0.7, 0.45, C.butter, 0.1]]) for (let k = 0; k < n; k++) { const a = k / n * TAU + o, s = Math.sin(a), c = Math.cos(a); if (d && r < 1.5 || d === 2 && (k & 1)) continue; m.color(col, 0.55).loft([{ p: [s * 0.25, 0.04, c * 0.25], rx: w * 0.35, rz: 0.1 }, { p: [s * r * 0.62, 0.16 + rise * 0.18, c * r * 0.62], rx: w, rz: 0.1, col: mix(col, W, 0.25) }, { p: [s * r * 0.93, 0.1 + rise * 0.7, c * r * 0.93], rx: w * 0.72, rz: 0.08, col: mix(col, W, 0.45) }, { p: [s * r, 0.1 + rise, c * r], rx: 0.05, rz: 0.04 }], S(d, 6, 5, 4), { capA: false, capB: false }); }
    m.color(GOLD, 0.8).lathe(0, 0, 0, [[0.05, 0.85], [0.2, 0.75], [0.27, 0.4], [0.28, 0.03]], S(d, 20, 10, 6));
    if (d < 2) for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; m.color(W, 0.8).ball(Math.sin(a) * 0.62, 0.24, Math.cos(a) * 0.62, 0.1, 0.07, 0.1, 5, 4); }
  },
});
const SLIDE_W = 1.5, UP = -1; // which way a strip of slide looks
PROPS.skyslide = sky({ raw: true, // one piece of one rainbow slide: v = slide * 100 + piece. Points are in the world, so it is put at 0, 0, 0
  build(m, d, v) {
    const s = SLIDES[Math.floor(v / 100)] || SLIDES[0], P = s.path.pts, i0 = (Math.floor(v) % 100) * PIECE, i1 = Math.min(P.length - 1, i0 + PIECE), O = P[Math.min(P.length - 1, i0 + (PIECE >> 1))];
    if (i1 <= i0) return; const step = S(d, 1, 2, 6), idx = []; for (let k = i0; k < i1; k += step) idx.push(k); idx.push(i1);
    const rows = idx.map((k) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], p = P[k], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, x = (b[2] - a[2]) / l, z = -(b[0] - a[0]) / l; return { p: [p[0] - O[0], p[1] - O[1], p[2] - O[2]], x, z }; });
    const lift = (u) => 0.62 * Math.abs(u) ** 3.4, at2 = (r, u, y) => [r.p[0] + r.x * u * SLIDE_W, r.p[1] + lift(u) + y, r.p[2] + r.z * u * SLIDE_W]; // a trough: flat in the middle, curling up at the sides
    const strip = (u0, u1, y0, y1, col, e, side) => { // two vertices a row, smooth along the way
      m.color(col, e); const base = m.count; for (const [k, r] of rows.entries()) { const a = at2(r, u0, y0), b = at2(r, u1, y1), f = at2(rows[Math.min(rows.length - 1, k + 1)], u0, y0), g = at2(rows[Math.max(0, k - 1)], u0, y0), X = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], T2 = [f[0] - g[0], f[1] - g[1], f[2] - g[2]], n = [X[1] * T2[2] - X[2] * T2[1], X[2] * T2[0] - X[0] * T2[2], X[0] * T2[1] - X[1] * T2[0]], l = side / Math.hypot(...n); m.v(...a, n[0] * l, n[1] * l, n[2] * l); m.v(...b, n[0] * l, n[1] * l, n[2] * l); }
      for (let k = 0; k < rows.length - 1; k++) { const a = base + k * 2; side > 0 ? m.quadI(a, a + 1, a + 3, a + 2) : m.quadI(a, a + 2, a + 3, a + 1); } };
    m.set({ ground: 0.03 }); for (let c = 0; c < 6; c++) strip(-1 + c / 3, -1 + (c + 1) / 3, 0, 0, RAINBOW[c], 0.6, UP);
    strip(-1.12, -1, 0.1, 0, W, 0.5, UP); strip(1, 1.12, 0, 0.1, W, 0.5, UP); strip(-1.12, 1.12, -0.3, -0.3, mix(TONE.cloudLow, W, 0.35), 0.45, -UP); strip(-1.12, -1.12, 0.1, -0.3, W, 0.5, -UP); strip(1.12, 1.12, -0.3, 0.1, W, 0.5, -UP); m.set({ ground: 0 });
    if (d < 1) { const r = rows[rows.length >> 1], q = r.p; cloud(m, d, [[q[0], q[1] - 1.1, q[2], 1.5, 0.6], [q[0] + r.x * 1.3, q[1] - 1.2, q[2] + r.z * 1.3, 1, 0.7], [q[0] - r.x * 1.3, q[1] - 1.25, q[2] - r.z * 1.3, 1.05, 0.7]], { cell: 1 }); for (const e of [-1, 1]) for (let k = 0; k < rows.length; k += 8) m.color(GOLD, 0.8).ball(...at2(rows[k], e * 1.06, 0.1), 0.2, 0.2, 0.2, 5, 3); }
  },
});
PROPS.skygate = sky({ // over the top of every slide
  solids: [{ x: -2.3, z: 0, r: 0.3, y0: 0, y1: 3 }, { x: 2.3, z: 0, r: 0.3, y0: 0, y1: 3 }],
  build(m, d) { for (const [k, c] of RAINBOW.entries()) if (d < 2 || k % 2 === 0) m.color(c, 0.6).torus(0, 1.7, 0, 2.55 - k * 0.17, 0.12, S(d, 18, 11, 7), S(d, 4, 3, 3), 0, Math.PI, 'z'); for (const s of [-1, 1]) { m.color(W).cyl(s * 2.15, -0.1, 0, 0.42, 1.8, S(d, 14, 8, 5), 0.5); cloud(m, d, [[s * 2.3, 0.1, 0, 0.85, 0.75], [s * 2.9, 0, 0.2, 0.6, 0.75], [s * 1.8, 0, -0.35, 0.5, 0.75]], { cell: 0.6 }); } if (d < 2) { m.color(GOLD, 0.8).extrude(starOutline(0.6, 0.29), 0.24, 0, 4.7, 0); } },
});
PROPS.windring = sky({ // a hoop of cloud and ribbon: fly in, and the wind takes you along. Fly through along +z
  build(m, d, v) {
    const c = RAINBOW[Math.floor(v * 6) % 6], R = 3; m.color(mix(c, W, 0.15), 0.7).torus(0, 0, 0, R, 0.17, S(d, 28, 18, 10), S(d, 5, 3, 3)); if (d) return;
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + Math.PI / 2; m.color(k ? W : GOLD, 0.75).ball(Math.cos(a) * R, Math.sin(a) * R, 0, 0.36, 0.36, 0.3, 7, 5); }
    for (const s of [-1, 1]) m.color(mix(c, W, 0.35), 0.6).tube([[s * 1.7, -2.5, 0], [s * 2, -3.4, -0.6], [s * 1.6, -4.2, -1.5], [s * 2.1, -5, -2.6]], 0.14, 3, 0.03);
  },
});

// ---------------------------------------------------------------- filling the sky
PROPS.skypillow = sky({ // a cloud you can bounce on
  solids: [{ x: 0, z: 0, r: 3.1, y0: 3, y1: 0, platform: 1, bounce: 1 }],
  build(m, d, v) { const c = RAINBOW[Math.floor(v * 6) % 6]; cloud(m, d, [[0, -1.25, 0, 3.1, 0.42], [2.1, -1.6, 0.7, 1.6, 0.7], [-2, -1.6, 0.9, 1.7, 0.7], [0.3, -1.7, -1.9, 1.7, 0.7], [0, -2, 1.7, 1.5, 0.7]], { cell: 0.9, top: mix(c, W, 0.6), warm: mix(c, W, 0.35) }); m.color(c, 0.6).torus(0, -0.02, 0, 1.7, 0.13, S(d, 24, 12, 8), S(d, 5, 4, 3), 0, TAU, 'y'); if (d < 2) m.color(W, 0.7).torus(0, 0, 0, 0.85, 0.1, S(d, 16, 9), 4, 0, TAU, 'y'); },
});
PROPS.skyislet = sky({ // small floating isles near and far: a fairy tower, a blossom, or a spring
  solids: [floor(0, 0, 9, 0)], solidsFor: (v) => [floor(0, 0, 9, 0), v < 0.33 ? { x: 0, z: -2.5, r: 2.2, y0: 0, y1: 9 } : { x: -1, z: -3, r: 0.8, y0: 0, y1: 6 }],
  build(m, d, v) {
    const k = Math.floor(v * 3) % 3; land(m, d, { r: 9, seed: 1 + v * 13, depth: 13, drops: 4, fine: 0.62, crystals: [RAINBOW[Math.floor(v * 17) % 6], C.lilac], vines: false, grass: [TONE.grass, hex('#A5E88E'), hex('#8FE0C2')][k] });
    if (k === 0) { const g = S(d, 18, 10, 6), tower = (x, z, r, h, c) => { m.color(TONE.pearl).lathe(x, -0.3, z, [[0, r * 1.15], [h * 0.8, r * 0.9], [h * 0.86, r * 1.15], [h, r * 1.15]], g); m.color(c).lathe(x, h - 0.35, z, [[0, r * 1.45], [r * 0.3, r * 1.3], [r * 1.5, r * 0.6], [r * 3.2, 0.03]], g, { capB: false }); m.color(GOLD, 0.7).ball(x, h - 0.3 + r * 3.2, z, r * 0.18, r * 0.2, r * 0.18, 7, 5); if (d < 1) for (const a of [0, 2.1, 4.2]) m.color(TONE.glass, 0.95).ball(x + Math.sin(a) * r * 0.95, h * 0.55, z + Math.cos(a) * r * 0.95, r * 0.26, r * 0.42, r * 0.2, 8, 6); }; tower(0, -2.5, 1.9, 8, C.rose); tower(-3.4, -1, 1.1, 5, C.lilac); tower(3.2, -1.2, 1.2, 5.8, C.sky); if (d < 2) { m.color(C.lilac); rbox(m, 0, 0, -0.55, 1.2, 1.9, 0.5, { seg: 14, bevel: 0.45 }); } }
    else tree(m, d, -1, 0, -3, k === 1 ? 1.9 : 1.5, { crown: k === 1 ? C.blush : C.lilac, seed: v * 9, lean: 0.5 });
    if (k === 2) { m.color(TONE.water, 0.5).set({ gloss: 1, sparkle: 1 }); m.lathe(4, 0.05, 1, [[0, 2.6], [0.06, 2.4], [0.061, 0.05]], S(d, 22, 12, 7)); m.set({ gloss: 0, sparkle: 0 }); m.push(8.9, 0, 1.2, Math.PI / 2); pour(m, d, 2.4, 26); m.pop(); m.color(TONE.water, 0.5).quad([5.8, 0.1, 2.3], [9.3, 0.1, 2.4], [9.3, 0.1, 0], [5.8, 0.1, -0.3], true); }
    crystals(m, d, 5.4, -4.5, 0.9, [C.lilac, C.rose]); if (d === 0) for (let q = 0; q < 8; q++) { const a = q * 2.4 + v * 9, x = Math.sin(a) * 6.8, z = Math.cos(a) * 6.8; if (k !== 2 || x < 2) bloom(m, d, x, 0, z, 1, RAINBOW[q % 6]); }
  },
});

export function layoutSky(world, star) {
  for (const [type, id] of Object.entries(KIND)) { const t = T[id]; world.put(type, t.x, t.z, { y: t.y, ry: t.ry }); }
  const wish = (t, a, b, up) => { const [x, z] = local(t, a, b); star(x, z, 1.3 + up, t.y); };

  world.put('skylift', FOOT.x, FOOT.z, { ry: Math.atan2(-FOOT.x, 14 - FOOT.z) + Math.PI });
  world.put('skydock', DOCK[0], DOCK[2], { y: T.village.y });
  for (const b of BLOSSOMS) world.put('skyblossom', b.x, b.z, { y: b.y });
  for (const [n, s] of SLIDES.entries()) {
    const P = s.path.pts; for (let k = 0; k * PIECE < P.length - 1; k++) { const o = P[Math.min(P.length - 1, k * PIECE + (PIECE >> 1))]; world.put('skyslide', o[0], o[2], { y: o[1], v: n * 100 + k }); }
    world.put('skygate', s.x, s.z, { y: s.y, ry: Math.atan2(P[2][0] - P[0][0], P[2][2] - P[0][2]) });
  }
  let hue = 0; for (const l of LANES) for (const [k, [x, y, z]] of l.rings.entries()) { const a = l.rings[Math.max(0, k === l.rings.length - 1 ? k - 1 : k)], b = l.rings[Math.min(l.rings.length - 1, k === l.rings.length - 1 ? k : k + 1)]; world.put('windring', x, z, { y, ry: Math.atan2(b[0] - a[0], b[2] - a[2]), v: ((hue++ % 6) + 0.5) / 6 }); }
  for (const u of SPOUTS) world.put('updraft', u.x, u.z, { y: u.y + 0.02 });
  for (const [k, [x, z, y]] of PILLOWS.entries()) { world.put('skypillow', x, z, { y, v: ((k % 6) + 0.5) / 6 }); if (k % 2) star(x, z, 7, y); }
  for (const [k, [x, z, y, s, kind]] of ISLETS_UP.entries()) { world.put('skyislet', x, z, { y, s, ry: Math.atan2(-x, -z), v: (kind + 0.1 + 0.08 * (k % 9)) / 3 }); if (k > 5) { const a = Math.atan2(-x, -z); star(x + Math.sin(a) * 5 * s, z + Math.cos(a) * 5 * s, 1.3, y); } }

  // wish stars: five or six on every isle, and one wherever a child has climbed to
  for (const t of TIERS) { const n = 4; for (let k = 0; k < n; k++) { const a = t.ry + (k - 1.5) * 0.5, [x, , z] = at(t, a, 5 + (k & 1) * 3.6); if (Math.hypot(x - t.x, z - t.z) > 0) star(x, z, 1.3, Math.max(t.y, world.surface(x, z, t.y + 9))); /* on a rock, not in it */ } }
  for (const [x, z] of HOUSES) wish(T.village, x, z, 0); wish(T.village, 41, 0, 0); wish(T.village, -41, 0, 0); // one in every house
  wish(T.falls, 0, -13.5, 5.4); wish(T.orchard, 1.8, OLD_TREE.z + 1.6, NEST); wish(T.orchard, -1.8, OLD_TREE.z + 1.4, NEST); wish(T.whale, 0, -21, 0.3); wish(T.garden, 3.2, -10, 2.6);
  wish(T.pinwheel, 6, -6, 0); wish(T.stars, 3.2, -9, 0.44); wish(T.moon, PERCH.x, PERCH.z, PERCH.y); wish(T.moon, PERCH.x + 1.8, PERCH.z, PERCH.y); wish(T.moon, 5, -6, 0);
}
