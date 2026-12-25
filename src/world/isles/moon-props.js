// Moonpetal Isle's growing and standing things. Each prop's own space: ground = 0, front = +z.
import { PROPS, puff, rbox } from '../props.js';
import { FLOWERS, LEAF, leafCount, MOON_R, CAVE, CHOIR, DOCK, ARCH } from './moon-sites.js';
import { TAU, S, mix, light, deep, rev, sheet, shard, starGem, crescent, PEARL, SILVER, LILAC, VIOLET, INDIGO, NIGHT, MINT, TEAL, LEAF as GREEN, DEEPLEAF,
  GOLD, BUTTER, ROSE, BLUSH, SKY, PEACH, AQUA, ORCHID, MOONGLOW, CHOIR_COL, PETALS } from './moon-kit.js';

const at = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];
const pick = (list, v) => list[Math.min(list.length - 1, Math.floor(v * list.length))];
const BARK = mix(VIOLET, PEARL, 0.42);

/** a broad leaf or petal from `from` out along heading a: length, width, how much the tip rises, how it cups */
function leafSheet(m, from, a, len, wide, rise, cup, nu, nv, tone, two = true) {
  const s = Math.sin(a), c = Math.cos(a);
  sheet(m, (u, v) => {
    const side = (u - 0.5) * 2, w = wide * Math.pow(Math.max(0, Math.sin(Math.PI * (0.08 + v * 0.92))), 0.8) * (1 - v * 0.12), r = len * v;
    const x = side * w, y = rise * v * v + cup * side * side * Math.sin(Math.PI * v);
    return [from[0] + s * r - c * x, from[1] + y, from[2] + c * r + s * x];
  }, nu, nv, { two, tone });
}

// ---------------------------------------------------------------- giant moonflowers: walk up the leaves to the heart
const flowerAt = (v) => FLOWERS[Math.round(v * (FLOWERS.length - 1))];
export const leafStair = ([, , h, a0]) => {
  const n = leafCount(h);
  return Array.from({ length: n }, (_, k) => { const a = a0 + k * LEAF.turn, [x, z] = at(a, LEAF.r); return { k, a, x, z, top: ((k + 1) * h) / (n + 1) }; });
};
const flowerSolids = (v) => {
  const f = flowerAt(v), h = f[2];
  return [
    { x: 0, z: 0, r: 0.46, y0: -1, y1: h - 0.55 },
    { x: 0, z: 0, r: LEAF.head, y0: h - 0.42, y1: h, platform: 1 },
    ...leafStair(f).map((q) => ({ x: q.x, z: q.z, r: LEAF.size, y0: q.top < 2.2 ? -1 : q.top - 0.4, y1: q.top, platform: 1 })),
  ];
};
PROPS.moonflower = {
  shadows: [{ x: 0, z: 0, r: 3.2, h: 4, k: 0.4 }], solids: [], solidsFor: flowerSolids,
  build(m, d, v) {
    const f = flowerAt(v), [, , h, a0] = f, petal = pick(PETALS, v), g = S(d, 14, 8, 5);
    // a rosette of great leaves at the foot
    if (d < 2) for (let k = 0; k < S(d, 6, 4); k++) { m.color(k & 1 ? GREEN : DEEPLEAF); leafSheet(m, [0, 0.04, 0], a0 + 3.4 + k * 0.45, 2.1 - (k % 3) * 0.3, 0.55, 0.55, 0.16, S(d, 4, 2), S(d, 4, 3), (u, q) => mix(k & 1 ? GREEN : DEEPLEAF, MINT, q * 0.7)); }
    // the stem, with a silver vine winding up it
    m.set({ sway: 0 }).color(GREEN).tube([[0, -0.4, 0], [0.16, h * 0.34, 0.1], [-0.12, h * 0.68, -0.08], [0, h - 0.5, 0]], 0.46, S(d, 10, 7, 5), 0.34);
    if (d === 0) m.color(SILVER, 0.2).tube(Array.from({ length: Math.round(h * 8) + 4 }, (_, k, n = Math.round(h * 8) + 4) => { const t = k / (n - 1), [x, z] = at(a0 + t * h * 1.9, 0.52 - t * 0.1); return [x, t * (h - 0.7), z]; }), 0.055, 4);
    // the leaf stair
    for (const q of leafStair(f)) {
      const tone = q.k & 1 ? mix(GREEN, MINT, 0.55) : GREEN, tip = (_, th) => { const c = Math.max(0, Math.cos(th - q.a)); return [1 + 0.34 * c ** 8]; };
      m.color(tone);
      if (d === 2) { rev(m, q.x, q.z, [[q.top - 0.3, 0.3], [q.top, LEAF.size], [q.top, 0.05]], 6); continue; }
      rev(m, q.x, q.z, [[q.top - 0.34, 0.06, DEEPLEAF], ...(d ? [] : [[q.top - 0.27, 0.6, DEEPLEAF]]), [q.top - 0.13, LEAF.size * 0.96, GREEN], ...(d ? [] : [[q.top - 0.05, LEAF.size * 1.02, mix(tone, PEARL, 0.45)]]), [q.top, LEAF.size * 0.93, mix(tone, PEARL, 0.3)], [q.top, 0.04, light(tone, 0.28)]], S(d, 14, 7), tip);
      const [sx, sz] = at(q.a, 0.25);
      if (d === 0) m.color(DEEPLEAF).tube([[sx, q.top - 0.95, sz], [q.x * 0.55, q.top - 0.55, q.z * 0.55], [q.x, q.top - 0.28, q.z]], 0.15, S(d, 5, 3), 0.1);
      if (d === 0) {
        const tipAt = at(q.a, LEAF.r + LEAF.size * 1.18);
        m.color(light(tone, 0.45), 0.25).tube([[q.x * 0.7, q.top + 0.012, q.z * 0.7], [q.x * 1.3, q.top + 0.012, q.z * 1.3]], 0.04, 3);
        m.color(q.k % 3 === 0 ? BUTTER : AQUA, 0.95).ball(tipAt[0], q.top - 0.12, tipAt[1], 0.13, 0.15, 0.13, 5, 4);
      }
    }
    // the calyx and the broad heart to stand on
    m.color(DEEPLEAF); rev(m, 0, 0, [[h - 1.15, 0.34], [h - 0.85, 0.95, GREEN], [h - 0.5, 2.0, GREEN], [h - 0.22, 2.36, mix(petal, LILAC, 0.35)], [h - 0.05, 2.42, light(petal, 0.3)], [h, 2.26, petal]], S(d, 28, 14, 9));
    m.color(petal); rev(m, 0, 0, [[h, 2.26, petal], [h + 0.005, 1.7, mix(BUTTER, petal, 0.45)]], S(d, 28, 14, 9));
    m.color(BUTTER, 0.4); rev(m, 0, 0, [[h + 0.005, 1.7, mix(BUTTER, petal, 0.3)], [h + 0.008, 0.9, MOONGLOW], [h + 0.008, 0.05, BUTTER]], S(d, 28, 14, 9));
    if (d < 2) {
      for (let k = 0; k < 6; k++) { m.color(k & 1 ? mix(petal, ORCHID, 0.3) : light(petal, 0.4), 0.2); leafSheet(m, [0, h - 0.62, 0], a0 + 0.5 + k * (TAU / 6), 3.1, 0.75, 0.05, 0.22, S(d, 4, 2), S(d, 4, 2), (u, q) => mix(mix(petal, LILAC, 0.55), light(petal, 0.4), q)); }
      for (let k = 0; k < 14; k++) { const [x, z] = at((k / 14) * TAU + 0.2, 1.98 + (k & 1) * 0.16); m.color(k & 1 ? MOONGLOW : BUTTER, 0.9).ball(x, h + 0.05, z, 0.1, 0.09, 0.1, S(d, 5, 4), S(d, 4, 3)); }
    }
  },
};

// ---------------------------------------------------------------- the lantern tree
PROPS.moonwillow = {
  shadows: [{ x: 0, z: 0, r: 4.6, h: 5, k: 0.35 }], solids: [{ x: 0, z: 0, r: 0.8, y0: -1, y1: 5 }],
  build(m, d) {
    m.color(BARK).tube([[0, -0.5, 0], [0.3, 1.4, 0.12], [-0.22, 2.9, -0.1], [0.05, 4.5, 0]], 0.72, S(d, 12, 8, 6), 0.4);
    if (d < 2) for (let k = 0; k < 6; k++) { const a = k * 1.06 + 0.4, [x, z] = at(a, 1.35), [mx, mz] = at(a, 0.62); m.color(deep(BARK, 0.1)).tube([[mx * 0.6, 0.85, mz * 0.6], [mx, 0.25, mz], [x, -0.12, z]], 0.24, S(d, 6, 4), 0.06); }
    for (let k = 0; k < 10; k++) {                          // a branch out to every hook
      const a = (k / 10) * TAU + 0.3, [ex, ez] = at(a, 3.9), [mx, mz] = at(a, 2.0);
      if (d === 2 && k % 2) continue;
      m.color(BARK).tube([[0, 4.05, 0], [mx, 4.95, mz], [ex * 0.9, 4.45, ez * 0.9], [ex, 3.75, ez]], 0.2, S(d, 7, 4, 3), 0.055);
      if (d === 0) { m.set({ gloss: 1 }).color(GOLD, 0.25).tube([[ex, 3.78, ez], [ex, 3.45, ez], [ex * 1.02, 3.3, ez * 1.02]], 0.035, 4); m.set({ gloss: 0 }); }
    }
    m.set({ sway: 0.35 });
    const clouds = [[0, 6.3, 0, 1.75], [0.2, 7.45, -0.1, 1.15], [1.7, 5.75, 0.55, 1.3], [-1.55, 5.95, -0.6, 1.35], [0.35, 5.7, -1.8, 1.25], [-0.45, 5.65, 1.75, 1.3],
      [1.45, 6.55, -0.95, 1.0], [-1.05, 6.65, 0.95, 1.05], [2.55, 5.05, -0.85, 0.85], [-2.5, 5.15, 0.75, 0.9], [-1.5, 5.05, -2.1, 0.85], [1.35, 5.0, 2.2, 0.85]];
    const tones = [mix(LILAC, PEARL, 0.35), PEARL, mix(AQUA, PEARL, 0.35), mix(ORCHID, PEARL, 0.35), SILVER, mix(LILAC, BLUSH, 0.45)];
    for (const [k, [x, y, z, r]] of clouds.slice(0, S(d, 12, 8, 4)).entries()) puff(m, x, y, z, r, tones[k % 6], d, 0.82);
    // weeping strands of little silver leaves, ending above head height
    const n = S(d, 26, 12, 8);
    for (let k = 0; k < n; k++) {
      const a = k * 2.4, r = 2.0 + (k % 5) * 0.34, [x, z] = at(a, r), low = 3.55 + ((k * 7) % 5) * 0.14, [ix, iz] = at(a, r * 0.84), col = k % 3 === 0 ? AQUA : k % 3 === 1 ? LILAC : SILVER;
      m.set({ sway: 0.7 });
      if (d === 0) m.color(mix(col, VIOLET, 0.3)).tube([[ix, 5.35, iz], [x, 4.75, z], [x, low, z]], 0.022, 3);
      for (let q = 0; q < S(d, 4, 3, 2); q++) { const y = 4.95 - (q * (4.95 - low)) / (S(d, 4, 3, 2) - 1); m.color(light(col, q * 0.08), 0.18).ball(x, y, z, S(d, 0.12, 0.15, 0.2), S(d, 0.23, 0.3, 0.4), S(d, 0.12, 0.15, 0.2), 4, 3); }
      if (d === 0 && k % 3 === 0) { m.color(MOONGLOW, 0.95).ball(x, low - 0.18, z, 0.09, 0.11, 0.09, 6, 4); }
    }
    m.set({ sway: 0.25 });
    if (d < 2) for (let k = 0; k < S(d, 18, 8); k++) { const a = k * 2.4, t = (k + 0.5) / S(d, 18, 8), [x, z] = at(a, 3.0 * Math.sqrt(t)); m.color(k & 1 ? MOONGLOW : BLUSH, 0.85).ball(x, 8.05 - t * 1.9, z, 0.16, 0.16, 0.16, 5, 3); }
    m.set({ sway: 0 });
  },
};

// ---------------------------------------------------------------- the crystal cave you can walk into
const rock = (a, v) => 1 + 0.075 * Math.sin(a * 7 + v * 9) * Math.sin(a * 3 - v * 5) + 0.05 * Math.sin(a * 13 + v * 17);
const dome = (R, H, rough = 1) => (a, v) => { const p = v * Math.PI / 2, k = 1 + (rock(a, v) - 1) * rough * (1 - v * v * v), r = Math.cos(p) * R * k; return [Math.sin(a) * r, Math.sin(p) * H * k - 0.25 * (1 - v), Math.cos(a) * r]; };
const caveWall = Array.from({ length: 26 }, (_, k) => CAVE.door + 0.08 + (k / 25) * (TAU - 2 * CAVE.door - 0.16)).map((a) => { const [x, z] = at(a, CAVE.r); return { x, z, r: 0.98, y0: -1, y1: 4.4 }; });
function crystalClump(m, d, x, y, z, s, col, up = [0, 1, 0]) {
  m.set({ gloss: 1, sparkle: 1 }); m.color(col, 0.5);
  shard(m, [x, y, z], up, 1.5 * s, 0.3 * s, S(d, 6, 5, 4), col);
  if (d < 2) { shard(m, [x + 0.3 * s, y, z], [up[0] + 0.45, up[1], up[2] + 0.1], 0.95 * s, 0.2 * s, 5, mix(col, AQUA, 0.35)); shard(m, [x - 0.25 * s, y, z + 0.15 * s], [up[0] - 0.4, up[1], up[2] + 0.3], 0.75 * s, 0.17 * s, 5, mix(col, ORCHID, 0.35)); }
  m.set({ gloss: 0, sparkle: 0 });
}
PROPS.mooncave = {
  shadows: [{ x: 0, z: -1, r: 7.6, h: 5, k: 0.3, solid: 1 }],
  solids: [...caveWall, { x: 0, z: 0, r: 4.6, y0: 5.4, y1: 6.5, platform: 1 }],
  build(m, d) {
    const D = CAVE.door, nu = S(d, 32, 18, 14), nv = S(d, 10, 5, 5), split = S(d, 4, 2, 2) / S(d, 10, 5, 5), outer = dome(7.7, 6.8), inner = dome(6.6, 5.7, 0.55);
    const sky = (u, v) => mix(mix(VIOLET, INDIGO, 0.5), NIGHT, Math.min(1, v * 1.6));
    // the outside is cut stone: flat facets, each its own shade, mossy towards the top
    const STONE = [mix(VIOLET, SILVER, 0.45), mix(VIOLET, SILVER, 0.7), mix(INDIGO, SILVER, 0.5), mix(VIOLET, PEARL, 0.55)];
    const hill = (a0, a1, v0, cols, rows) => {
      const P = (i, j) => { const a = a0 + ((a1 - a0) * i) / cols, v = v0 + ((1 - v0) * j) / rows, p = outer(a, v), q = 1 + 0.055 * Math.sin(a * 23 + j * 2.7) * Math.sin(j * 5.1 + a * 11) * (1 - v); return [p[0] * q, p[1], p[2] * q]; };
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const v = v0 + ((1 - v0) * (j + 0.5)) / rows, base = STONE[(i * 7 + j * 3) % 4], tone = v > 0.62 ? mix(base, mix(MINT, PEARL, 0.25), Math.min(1, (v - 0.62) * 3.2)) : base;
        const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), e = P(i, j + 1);
        m.color(tone); m.tri3(a, b, e); if (j < rows - 1) { m.color(mix(tone, PEARL, 0.12)); m.tri3(b, c, e); }
      }
    };
    const cols = S(d, 26, 16, 12), rows = S(d, 7, 5, 4), cut = Math.round(rows * 0.4);
    hill(D, TAU - D, 0, cols, rows); hill(-D, D, cut / rows, Math.max(2, Math.round((cols * D) / Math.PI)), rows - cut);
    const wall = (f, flip, tone) => {
      sheet(m, (u, v) => f(D + u * (TAU - 2 * D), v), nu, nv, { flip, tone });
      sheet(m, (u, v) => f(-D + u * 2 * D, split + v * (1 - split)), Math.max(2, Math.round(nu * D / Math.PI)), nv - Math.round(split * nv), { flip, tone });
    };
    m.color(NIGHT, 0.12); wall(inner, true, sky);
    // the mouth: an arch of round stones over where the two skins part
    const boulder = (x, y, z, r, tone, moss = 0) => m.ball(x, y, z, r, r * 0.82, r * 0.9, S(d, 8, 6, 5), S(d, 6, 4, 4), (cp) => (cp > 0.55 && moss ? mix(tone, MINT, moss) : cp > 0 ? mix(tone, PEARL, cp * 0.35) : deep(tone, -cp * 0.22)));
    const mid = (a, v) => { const p = outer(a, v), q = inner(a, v); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]; };
    const up = cut / rows, steps = S(d, 5, 4, 3);
    const lip = [
      ...Array.from({ length: steps }, (_, k) => mid(D, (k / steps) * up)),
      ...Array.from({ length: steps + 1 }, (_, k) => mid(D - (k / steps) * 2 * D, up)),
      ...Array.from({ length: steps }, (_, k) => mid(-D, up - ((k + 1) / steps) * up)),
    ];
    for (const [k, [x, y, z]] of lip.entries()) boulder(x, y + 0.25, z, (d ? 0.95 : 0.72) + ((k * 5) % 3) * 0.1, STONE[(k * 3) % 4], k === steps + Math.floor(steps / 2) ? 0.6 : 0);
    // boulders heaped round the foot, the two biggest beside the way in
    const n0 = S(d, 14, 10, 6);
    for (let k = 0; k < n0; k++) { const a = D + 0.12 + (k / (n0 - 1)) * (TAU - 2 * D - 0.24), big = k === 0 || k === n0 - 1, r = big ? 1.55 : 0.75 + ((k * 7) % 4) * 0.22, [x, z] = at(a, big ? 7.5 : 7.6); boulder(x, r * 0.3, z, r, STONE[(k * 3 + 1) % 4], k % 3 === 0 ? 0.7 : 0); }
    for (const s of [-1, 1]) { const [x, z] = at(s * (D + 0.14), 8.1); crystalClump(m, d, x, 0.7, z, 1.3, s > 0 ? AQUA : ORCHID, [x * 0.04, 1, z * 0.04]); }
    if (d < 2) { m.color(MOONGLOW, 0.9); m.push(0, 0, 0); const top = outer(0, up + 0.12); starGem(m, 0, top[1] + 0.35, top[2] * 1.02 + 0.15, 0.55, BUTTER, 0.25, 0.85); m.pop(); }
    // crystals breaking out of the hill
    const n = S(d, 13, 9, 5);
    for (let k = 0; k < n; k++) {
      const a = D + 0.55 + (k / n) * (TAU - 2 * D - 1.1), v = 0.18 + ((k * 5) % 7) * 0.085, p = outer(a, v), col = [AQUA, ORCHID, LILAC, BLUSH][k % 4];
      crystalClump(m, d, p[0] * 0.95, p[1] * 0.95, p[2] * 0.95, 1.25 + (k % 3) * 0.45, col, [p[0] / 7.9, 0.5 + p[1] / 6.9, p[2] / 7.9]);
    }
    crystalClump(m, d, 0, 6.6, 0, 2.3, PEARL);
    if (d === 2) return;
    // inside: clusters round the floor and hanging from the roof, and a glowing geode at the back
    for (let k = 0; k < S(d, 9, 4); k++) {
      const a = D + 0.5 + (k / S(d, 9, 4)) * (TAU - 2 * D - 1), [x, z] = at(a, 5.85), col = CHOIR_COL[(k * 3) % 7];
      crystalClump(m, d, x, -0.05, z, 0.8 + (k % 3) * 0.3, light(col, 0.25), [-x * 0.05, 1, -z * 0.05]);
    }
    for (let k = 0; k < S(d, 12, 3); k++) { const a = k * 2.4, p = inner(a, 0.5 + (k % 4) * 0.1), col = [AQUA, ORCHID, BUTTER, BLUSH][k % 4]; m.set({ gloss: 1, sparkle: 1 }).color(col, 0.7); shard(m, p, [-p[0] * 0.04, -1, -p[2] * 0.04], 0.9 + (k % 3) * 0.35, 0.2, 5, col); m.set({ gloss: 0, sparkle: 0 }); }
    const back = -6.05;
    m.color(VIOLET).torus(0, 1.9, back + 0.1, 1.5, 0.42, S(d, 22, 14), S(d, 8, 5), 0, TAU, 'z');
    m.color(MOONGLOW, 0.95).ball(0, 1.9, back - 0.05, 1.25, 1.25, 0.3, S(d, 20, 12), S(d, 12, 8), (cp) => mix(ORCHID, AQUA, cp * 0.5 + 0.5));
    for (let k = 0; k < 9; k++) { const t = (k / 9) * TAU, dir = [Math.cos(t), Math.sin(t), 0.4]; m.set({ gloss: 1, sparkle: 1 }).color(AQUA, 0.55); shard(m, [Math.cos(t) * 1.55, 1.9 + Math.sin(t) * 1.55, back + 0.15], dir, 0.85 + (k & 1) * 0.45, 0.22, 5, k & 1 ? AQUA : LILAC); m.set({ gloss: 0, sparkle: 0 }); }
    if (d === 0) for (let k = 0; k < 40; k++) { const p = inner(k * 2.4, 0.35 + ((k * 13) % 50) / 90); m.color(k & 1 ? MOONGLOW : AQUA, 1).ball(p[0] * 0.985, p[1] * 0.985, p[2] * 0.985, 0.07, 0.07, 0.07, 5, 3); }
  },
};

// ---------------------------------------------------------------- stepping moons
PROPS.moonstep = {
  shadows: [], solids: [{ x: 0, z: 0, r: MOON_R, y0: -3, y1: 0, platform: 1 }],
  build(m, d, v) {
    const g = S(d, 22, 14, 9), R = MOON_R, top = v * 2; m.ao = null;
    m.color(VIOLET); rev(m, 0, 0, [[-0.95, 0.06], [-0.82, 0.55, INDIGO], [-0.52, 1.08, VIOLET], [-0.24, R + 0.02, SILVER], [-0.07, R + 0.03, PEARL], [0, R - 0.14, PEARL], [0.002, 0.05, mix(PEARL, BUTTER, 0.35)]], g);
    m.color(MOONGLOW, 0.75).torus(0, -0.2, 0, R + 0.02, 0.055, S(d, 22, 12, 9), S(d, 4, 3, 3), 0, TAU, 'y');
    if (d === 0) for (let k = 0; k < 4; k++) { const [x, z] = at(k * 2.4 + v * 7, 0.25 + (k % 3) * 0.3), r = 0.3 - (k % 3) * 0.07; m.color(mix(SILVER, LILAC, 0.45)).torus(x, -0.005, z, r, 0.035, 11, 4, 0, TAU, 'y'); }
    // its own light lying on the water
    m.color(mix(AQUA, PEARL, 0.4), 0.55); rev(m, 0, 0, [[0.035 - top, R * 0.95], [0.035 - top, R * 0.6, MOONGLOW]], g);
  },
};

// ---------------------------------------------------------------- the singing crystals' seats
PROPS.moonchime = {
  shadows: [{ x: 0, z: 0, r: 1.3, h: 0.6, k: 0.35 }],
  solids: [{ x: 0, z: 0, r: 1.25, y0: -0.5, y1: 0.28, platform: 1 }, { x: 0, z: 0, r: 0.55, y0: 0, y1: 3.2 }],
  build(m, d, v) {
    const col = CHOIR_COL[Math.round(v * (CHOIR.n - 1))], g = S(d, 20, 12, 9);
    m.color(VIOLET); rev(m, 0, 0, [[-0.25, 1.3], [0.16, 1.26], [0.27, 1.12, PEARL], [0.29, 0.66, PEARL], [0.36, 0.56, col], [0.37, 0.05, light(col, 0.4)]], g);
    if (d === 2) return;
    m.color(col, 0.7).torus(0, 0.28, 0, 0.92, 0.055, g, 4, 0, TAU, 'y');
    if (d === 0) for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + v * 5, [x, z] = at(a, 0.78); m.color(light(col, 0.2), 0.45); shard(m, [x, 0.22, z], [x * 0.5, 1, z * 0.5], 0.42 + (k & 1) * 0.2, 0.11, 5, light(col, 0.2)); }
  },
};

// ---------------------------------------------------------------- the crescent gate over the causeway
const gate = (t) => { const a = t * Math.PI; return [-Math.cos(a) * ARCH.half, 0.9 + Math.pow(Math.sin(a), 0.82) * 8.1, 0]; };
PROPS.moonarch = {
  shadows: [{ x: -ARCH.half, z: 0, r: 1.3, h: 7, k: 0.45 }, { x: ARCH.half, z: 0, r: 1.3, h: 7, k: 0.45 }],
  solids: [-1, 1].map((s) => ({ x: s * ARCH.half, z: 0, r: 0.95, y0: -1, y1: 6 })),
  build(m, d) {
    const n = S(d, 28, 14, 8), thick = (t) => 0.3 + 0.72 * Math.sin(t * Math.PI) ** 2;
    m.color(SILVER).loft(Array.from({ length: n + 1 }, (_, k) => { const t = k / n; return { p: gate(t), rx: thick(t), rz: thick(t) * 0.72, col: mix(mix(VIOLET, SILVER, Math.min(1, Math.sin(t * Math.PI) * 1.6)), PEARL, Math.sin(t * Math.PI) ** 3) }; }), S(d, 16, 8, 6), { capA: false, capB: false });
    m.set({ gloss: 1 }).color(GOLD, 0.25);
    for (const z of [1, -1]) m.tube(Array.from({ length: n + 1 }, (_, k) => { const t = 0.03 + (k / n) * 0.94, p = gate(t); return [p[0], p[1], z * thick(t) * 0.76]; }), 0.085, S(d, 6, 4, 3));
    for (const t of d > 1 ? [] : [0.11, 0.24, 0.37, 0.63, 0.76, 0.89]) m.loft([-0.016, 0.016].map((e) => ({ p: gate(t + e), rx: thick(t) * 1.1, rz: thick(t) * 0.82 })), S(d, 16, 8), { capA: false, capB: false });
    m.set({ gloss: 0 });
    if (d === 0) for (const [k, t] of [0.175, 0.305, 0.435, 0.565, 0.695, 0.825].entries()) { const [x, y] = gate(t), col = [AQUA, BLUSH, BUTTER][k % 3]; for (const z of [1, -1]) m.color(col, 0.8).ball(x, y, z * thick(t) * 0.74, 0.2, 0.2, 0.12, 8, 5); }
    for (const s of [-1, 1]) {
      const x = s * ARCH.half;
      m.color(VIOLET); rev(m, x, 0, [[-0.4, 1.3], [0.35, 1.25], [0.45, 1.05, PEARL], [0.9, 0.9, PEARL], [1.05, 1.0, LILAC], [1.2, 0.7, LILAC], [1.25, 0.05, SILVER]], S(d, 20, 9, 7));
      if (d < 2) { m.color(MOONGLOW, 0.95).ball(x, 0.75, 1.0, 0.24, 0.24, 0.16, 8, 6); m.color(MOONGLOW, 0.95).ball(x, 0.75, -1.0, 0.24, 0.24, 0.16, 8, 6); for (let k = 0; k < S(d, 4, 2); k++) { const [a, b] = at(k * 1.6 + 0.6, 0.85); crystalClump(m, d + 1, x + a, 1.1, b, 0.6, k & 1 ? AQUA : ORCHID); } }
    }
    m.set({ gloss: 1 }); m.color(GOLD, 0.3); rev(m, 0, 0, [[9.5, 0.55], [9.85, 0.3], [10.05, 0.42], [10.1, 0.02]], S(d, 12, 8, 6));
    crescent(m, -0.05, 11.55, 0, 1.55, 0.7, mix(BUTTER, PEARL, 0.25), 0.9, S(d, 22, 12, 8), Math.PI * 0.18); starGem(m, 0.75, 11.45, 0, 0.5, PEARL, 0.3, 0.95); m.set({ gloss: 0 });
    if (d === 2) return;
    for (const [t, drop, col] of [[0.27, 1.2, BLUSH], [0.5, 1.35, AQUA], [0.73, 1.2, ORCHID], ...(d ? [] : [[0.38, 2.0, BUTTER], [0.62, 2.0, BUTTER]])]) {
      const [x, y] = gate(t); m.set({ sway: 0.3 });
      m.color(GOLD, 0.2).tube([[x, y - thick(t) + 0.1, 0], [x, y - thick(t) - drop, 0]], 0.025, 3);
      starGem(m, x, y - thick(t) - drop - 0.38, 0, 0.46, col, 0.2, 0.85); m.set({ sway: 0 });
    }
  },
};

// ---------------------------------------------------------------- lamps along the paths
PROPS.moonlamp = {
  shadows: [{ x: 0, z: 0, r: 0.4, h: 2.6, k: 0.35 }], solids: [{ x: 0, z: 0, r: 0.25, y0: 0, y1: 2.8 }], lamp: 2.95,
  build(m, d) {
    m.color(VIOLET); rev(m, 0, 0, [[-0.2, 0.42], [0.16, 0.36], [0.26, 0.2, PEARL], [0.5, 0.11, SILVER], [2.45, 0.075, SILVER], [2.6, 0.14, LILAC]], S(d, 10, 6, 4));
    m.set({ gloss: 1 }).color(GOLD, 0.25).torus(0, 2.98, 0, 0.44, 0.065, S(d, 12, 8, 6), S(d, 5, 4, 3), Math.PI * 0.92, Math.PI * 2.08, 'z'); m.set({ gloss: 0 });
    m.color(MOONGLOW, 1).ball(0, 2.98, 0, 0.3, 0.31, 0.3, S(d, 10, 7, 5), S(d, 7, 5, 4));
    if (d === 0) { starGem(m, 0, 3.48, 0, 0.17, BUTTER, 0.08, 0.8); m.color(GOLD, 0.3).torus(0, 2.55, 0, 0.14, 0.035, 12, 4, 0, TAU, 'y'); }
  },
};

// ---------------------------------------------------------------- little glowing flowers, tall bells and crystals
const BLOOM = [AQUA, ORCHID, mix(BUTTER, PEACH, 0.3), BLUSH, mix(SKY, PEARL, 0.25)];
PROPS.moonbloom = {
  shadows: [{ x: 0, z: 0, r: 0.8, h: 1, k: 0.25 }], solids: [],
  build(m, d, v) {
    const col = pick(BLOOM, v);
    for (let k = 0; k < 3; k++) {
      const a = k * 2.2 + v * 9, [x, z] = at(a, k ? 0.55 : 0), h = [1.55, 0.95, 0.7][k], s = [1, 0.72, 0.6][k], lx = x * 1.35, lz = z * 1.35;
      if (d === 2) { m.color(col, 0.55).ball(lx, h, lz, 0.34 * s, 0.22 * s, 0.34 * s, 5, 3); continue; }
      if (d === 1 && k > 0) { m.color(col, 0.45).ball(lx, h, lz, 0.3 * s, 0.18 * s, 0.3 * s, 5, 3); continue; }
      m.set({ sway: 0.3 }).color(DEEPLEAF).tube([[x, -0.2, z], [x * 1.1, h * 0.55, z * 1.1], [lx, h - 0.06, lz]], 0.055 * s + 0.015, 3);
      if (d === 0 && k === 0) { m.color(GREEN); leafSheet(m, [x, 0.02, z], a + 1.3, 0.85, 0.22, 0.35, 0.05, 2, 3, null); }
      const n = d === 0 ? (k ? 4 : 5) : 4;
      for (let q = 0; q < n; q++) { m.color(col, 0.35); leafSheet(m, [lx, h - 0.08, lz], (q / n) * TAU + a, 0.55 * s, (n > 4 ? 0.22 : 0.27) * s, 0.34 * s, 0.07 * s, 2, S(d, 3, 1), (u, t) => mix(mix(col, VIOLET, 0.35), light(col, 0.45), t)); }
      m.color(MOONGLOW, 1).ball(lx, h + 0.06 * s, lz, 0.14 * s, 0.13 * s, 0.14 * s, 5, S(d, 4, 3));
    }
    m.set({ sway: 0 });
  },
};
PROPS.moonbell = {
  shadows: [{ x: 0.6, z: 0, r: 1, h: 2.5, k: 0.3 }], solids: [{ x: 0, z: 0, r: 0.22, y0: 0, y1: 3 }],
  build(m, d, v) {
    const col = pick([AQUA, ORCHID, BLUSH, mix(SKY, LILAC, 0.5)], v), path = [[0, -0.2, 0], [0.04, 1.8, 0], [0.4, 3.1, 0], [1.15, 3.55, 0], [1.9, 3.2, 0]];
    m.set({ sway: 0.2 }).color(TEAL).tube(path, 0.15, S(d, 6, 4, 3), 0.05);
    if (d < 2) for (let k = 0; k < 3; k++) { m.color(k & 1 ? GREEN : DEEPLEAF); leafSheet(m, [0, 0.02, 0], k * 2.2 + v * 6, 1.25, 0.32, 0.8, 0.1, 2, S(d, 4, 2), null); }
    for (const [x, y, s] of [[0.42, 2.75, 0.85], [1.12, 3.2, 1.05], [1.92, 2.85, 1.2]]) {
      if (d < 2) m.color(TEAL).tube([[x, y + 0.34 * s, 0], [x, y + 0.02, 0]], 0.03, 3);
      m.color(col, 0.5); rev(m, x, 0, [[y - 0.62 * s, 0.4 * s, light(col, 0.55)], ...(d ? [] : [[y - 0.5 * s, 0.34 * s, col]]), [y - 0.2 * s, 0.27 * s, col], [y - 0.02, 0.16 * s, mix(col, VIOLET, 0.3)], [y + 0.04, 0.02, mix(col, VIOLET, 0.3)]], S(d, 10, 7, 5), d === 0 ? (r, th) => [1 + (r === 0 ? 0.16 * Math.cos(th * 5) : 0)] : null);
      if (d < 2) { if (d === 0) { m.color(col, 0.75); rev(m, x, 0, [[y - 0.05, 0.02], [y - 0.55 * s, 0.33 * s, MOONGLOW]], 10); } m.color(MOONGLOW, 1).ball(x, y - 0.55 * s, 0, 0.1 * s, 0.13 * s, 0.1 * s, 5, S(d, 4, 3)); }
    }
    m.set({ sway: 0 });
  },
};
PROPS.mooncrystal = {
  shadows: [{ x: 0, z: 0, r: 1.1, h: 1.8, k: 0.4 }], solids: [{ x: 0, z: 0, r: 0.8, y0: -0.5, y1: 1.6 }],
  build(m, d, v) {
    const col = pick([AQUA, ORCHID, mix(LILAC, PEARL, 0.2), BLUSH, mix(MINT, PEARL, 0.15)], v), turn = v * 17;
    if (d < 2) m.ball(0, 0.05, 0, 0.95, 0.42, 0.95, S(d, 11, 8), S(d, 7, 5), (cp) => (cp > 0.45 ? mix(VIOLET, MINT, 0.55) : cp > 0 ? mix(VIOLET, PEARL, cp * 0.35) : deep(VIOLET, -cp * 0.2)));
    m.set({ gloss: 1, sparkle: 0.9 }).color(col, 0.34);
    shard(m, [0, 0, 0], [Math.sin(turn) * 0.14, 1, Math.cos(turn) * 0.14], 2.3, 0.4, S(d, 6, 5, 4), col);
    if (d < 2) for (let k = 0; k < S(d, 4, 2); k++) { const [x, z] = at(turn + k * 1.6, 0.45); shard(m, [x * 0.7, 0, z * 0.7], [x * 1.3, 1, z * 1.3], 0.8 + ((k * 7) % 3) * 0.32, 0.2 + (k & 1) * 0.05, 5, mix(col, k & 1 ? LILAC : PEARL, 0.3)); }
    m.set({ gloss: 0, sparkle: 0 });
  },
};

// ---------------------------------------------------------------- the moon boat's landing
export const DOCK_POSTS = [-2.3, -2.95, 2.95, 2.3].map((a) => at(a, DOCK.r - 0.35));
PROPS.moondock = {
  shadows: [{ x: 0, z: 0, r: 4.4, h: 0.6, k: 0.25, solid: 1 }],
  solids: [{ x: 0, z: 0, r: DOCK.r, y0: -1, y1: DOCK.deck, platform: 1 }, ...DOCK_POSTS.map(([x, z]) => ({ x, z, r: 0.22, y0: 0, y1: 2.3 }))],
  build(m, d) {
    const g = S(d, 48, 26, 12), y = DOCK.deck;
    m.color(VIOLET); rev(m, 0, 0, [[-0.4, 4.4], [0.3, 4.38], [0.41, 4.24, PEARL], [y, 4.02, PEARL], [y, 2.6, SILVER], [y, 0.05, SILVER]], g);
    m.color(MOONGLOW, 0.8); for (const r of d ? [2.4] : [2.4, 1.35]) m.torus(0, y, 0, r, 0.055, g, 4, 0, TAU, 'y');
    if (d < 2) {
      if (d === 0) m.color(AQUA, 0.7).torus(0, y, 0, 3.6, 0.05, g, 4, 0, TAU, 'y');
      for (let k = 0; k < 8; k++) { const [x, z] = at((k / 8) * TAU + 0.39, 3.0); m.color(k & 1 ? BUTTER : PEARL, 0.8).ball(x, y + 0.02, z, 0.2, 0.04, 0.2, 7, 4); }
    }
    for (const [x, z] of DOCK_POSTS) {
      m.color(SILVER); rev(m, x, z, [[y - 0.05, 0.24], [y + 0.25, 0.12, PEARL], [1.95, 0.09, PEARL], [2.07, 0.18, LILAC]], S(d, 10, 6, 4));
      m.color(MOONGLOW, 1).ball(x, 2.33, z, 0.25, 0.3, 0.25, S(d, 12, 8, 5), S(d, 8, 6, 4));
      if (d < 2) { m.color(VIOLET); rev(m, x, z, [[2.55, 0.3], [2.65, 0.18], [2.85, 0.02]], S(d, 10, 6)); }
    }
    if (d < 2) {
      const rail = (a0, a1, lift) => Array.from({ length: S(d, 13, 7) }, (_, k, n = S(d, 13, 7)) => { const t = k / (n - 1), [x, z] = at(a0 + (a1 - a0) * t, DOCK.r - 0.35); return [x, y + 0.8 + Math.sin(t * Math.PI) * lift, z]; });
      m.set({ gloss: 1 }).color(GOLD, 0.2).tube(rail(-2.95, -2.3, 0.15), 0.07, 5); m.tube(rail(2.3, 2.95, 0.15), 0.07, 5); m.set({ gloss: 0 });
    }
  },
};

// ---------------------------------------------------------------- moon-cradle benches
PROPS.moonbench = {
  shadows: [{ x: 0, z: -0.3, r: 1.5, h: 1.2, k: 0.35 }],
  solids: [-0.85, 0, 0.85].map((x) => ({ x, z: 0, r: 0.48, y0: -0.5, y1: 0.55 })),
  build(m, d) {
    // a great crescent, horns up, to lean back into
    m.set({ gloss: 1 }); crescent(m, 0, 1.6, -0.5, 1.45, 0.42, mix(BUTTER, PEARL, 0.3), 0.45, S(d, 18, 10, 6), Math.PI / 2); m.set({ gloss: 0 });
    m.color(VIOLET); rbox(m, 0, 0.2, 0.02, 2.5, 0.22, 0.95, { seg: S(d, 16, 10, 6), bevel: 0.08 });
    m.color(mix(LILAC, PEARL, 0.25)); rbox(m, 0, 0.38, 0.04, 2.3, 0.2, 0.82, { seg: S(d, 16, 10, 6), bevel: 0.09 });
    if (d === 2) return;
    for (const x of [-0.95, 0.95]) { m.color(SILVER); rev(m, x, 0.02, [[-0.2, 0.24], [0.04, 0.2], [0.12, 0.11], [0.24, 0.13]], S(d, 8, 5)); }
    if (d === 0) { for (const s of [-1, 1]) { m.set({ gloss: 1 }); starGem(m, s * 1.36, 1.95, -0.45, 0.2, s > 0 ? BLUSH : AQUA, 0.1, 0.8); m.set({ gloss: 0 }); } m.color(BLUSH).ball(-0.75, 0.68, -0.14, 0.3, 0.24, 0.17, 9, 6); m.color(AQUA).ball(0.75, 0.68, -0.14, 0.3, 0.24, 0.17, 9, 6); }
  },
};
