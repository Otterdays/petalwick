// Everything else that stands on Sweetwhirl Isle: the chocolate river with its fountain, bridge and jetty,
// stepping macarons, sweet trees, gingerbread houses, the doughnut arch, the baking stall and the teacup floor.
import { TAU, rng, lerp } from '../../core/math.js';
import { hex, mix, C } from '../../brand.js';
import { heartOutline, starOutline } from '../../gfx/meshbuilder.js';
import { PROPS, windowPane, bowShape, puff } from '../props.js';
import LAND, { RIVER, POOLS, CHOC, BANK, BRIDGE, JETTY, riverDist, toRiver } from './sweet-land.js';
import { W, CREAM, GOLD, S, RAINBOW, BERRY, CHOCO, CHOCO2, FROST, PINK, PINK2, GINGER, GINGER2, BISCUIT, BISCUIT2, WAFER, WAFER2, GLOW, LEAF, PISTA,
  surf, facet, drip, sprinkle, dollop, cherry, strawberry, striped, bent, candle, flame, gumdrop, block } from './sweet-kit.js';

const at = (x, z) => LAND.land(x, z, Math.hypot(x, z));
/** the ground as the game draws it: sampled every two metres and flat between (see terrain.js) */
const onGrid = (x, z) => {
  const i = Math.floor(x / 2), j = Math.floor(z / 2), u = x / 2 - i, v = z / 2 - j, H = (a, b) => at((i + a) * 2, (j + b) * 2);
  return u + v < 1 ? H(0, 0) + (H(1, 0) - H(0, 0)) * u + (H(0, 1) - H(0, 0)) * v : H(1, 1) + (H(0, 1) - H(1, 1)) * (1 - u) + (H(1, 0) - H(1, 1)) * (1 - v);
};

// ---------------------------------------------------------------- the chocolate river
/** the river as a smooth line: n points for every stretch of RIVER */
export const riverLine = (n = 8) => {
  const out = [];
  for (let k = 0; k < RIVER.length - 1; k++) {
    const p0 = RIVER[Math.max(0, k - 1)], p1 = RIVER[k], p2 = RIVER[k + 1], p3 = RIVER[Math.min(RIVER.length - 1, k + 2)];
    for (let i = 0; i < n; i++) {
      const t = i / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3)));
    }
  }
  out.push([...RIVER[RIVER.length - 1]]);
  return out;
};
export const RIVER_AT = RIVER[0]; // the prop stands on the spring; its heights are true heights
const DEEP = hex('#8A4E3A'), MILK = hex('#B87358'), SHINE = hex('#D9987A');
const BRIDGE_N = 16, BRIDGE_W = 1.75;
/** height of the bridge deck, s metres from its middle */
export const bridgeTop = (s) => BANK + 1.55 * Math.max(0, Math.cos((s / BRIDGE.half) * Math.PI / 2));
const bridgeSlabs = () => Array.from({ length: BRIDGE_N }, (_, k) => {
  const L = (BRIDGE.half * 2) / BRIDGE_N, s = -BRIDGE.half + (k + 0.5) * L;
  return { s, x: BRIDGE.x + BRIDGE.ux * s, z: BRIDGE.z + BRIDGE.uz * s, hz: L / 2 + 0.05, top: +Math.max(bridgeTop(s - L / 2), bridgeTop(s + L / 2)).toFixed(2) };
});
const BRIDGE_RY = Math.atan2(BRIDGE.ux, BRIDGE.uz);
export { JETTY };

const RIVER_SOLIDS = () => {
  const o = RIVER_AT, rel = (q) => ({ ...q, x: q.x - o[0], z: q.z - o[1] });
  return [
    ...bridgeSlabs().flatMap((q) => [
      rel({ x: q.x, z: q.z, ry: BRIDGE_RY, hx: BRIDGE_W, hz: q.hz, y0: q.top - 0.42, y1: q.top, platform: 1 }),
      ...[-1, 1].map((e) => rel({ x: q.x + BRIDGE.uz * e * (BRIDGE_W + 0.12), z: q.z - BRIDGE.ux * e * (BRIDGE_W + 0.12), ry: BRIDGE_RY, hx: 0.12, hz: q.hz, y0: q.top - 0.42, y1: q.top + 0.9 })),
    ]),
    rel({ x: JETTY.x, z: JETTY.z, ry: JETTY.ry, hx: JETTY.hx, hz: JETTY.hz, y0: BANK - 1.6, y1: BANK + 0.06, platform: 1 }),
    rel({ x: POOLS[0].x, z: POOLS[0].z, r: 2.1, y0: 0, y1: 8 }),
  ];
};

function buildRiver(m, d) {
  const [ox, oz] = RIVER_AT, line = riverLine(S(d, 8, 4, 3)), wide = 4.25;
  m.ao = null;
  const normalAt = (k) => { const a = line[Math.max(0, k - 1)], b = line[Math.min(line.length - 1, k + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; };
  const choc = (u, v, x, z) => { const s = Math.sin(v * 9 + Math.sin(u * 37) * 2.4 + u * 23); return s > 0.62 ? mix(MILK, SHINE, (s - 0.62) * 1.4) : s < -0.5 ? DEEP : mix(DEEP, MILK, 0.45); };
  // ---- the flowing chocolate
  m.set({ gloss: 0.9, sway: 0.14 });
  const nv = S(d, 8, 3, 2);
  surf(m, line.length - 1, nv, (u, v) => {
    const k = Math.round(u * (line.length - 1)), [nx, nz] = normalAt(k), o = (v - 0.5) * 2 * wide, x = line[k][0] + nx * o, z = line[k][1] + nz * o;
    return [x - ox, CHOC, z - oz, 0, 1, 0, choc(u, v, x, z)];
  });
  for (const [i, p] of POOLS.entries()) {
    surf(m, S(d, 30, 18, 10), S(d, 4, 2, 1), (u, v) => {
      const a = u * TAU, r = (p.r - 0.5) * v + 0.02, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, s = Math.sin(a * 3 + r * 1.7 + i);
      return [x - ox, CHOC + 0.045, z - oz, 0, 1, 0, s > 0.55 ? MILK : s < -0.5 ? DEEP : mix(DEEP, MILK, 0.45)];
    });
  }
  m.set({ gloss: 0, sparkle: 0, sway: 0 });

  // ---- the chocolate fountain in the spring
  {
    const [x, z] = [POOLS[0].x - ox, POOLS[0].z - oz], g = S(d, 20, 14, 8);
    const tiers = [[2.25, CHOC + 1.35], [1.55, CHOC + 2.85], [0.95, CHOC + 4.15]];
    m.color(CREAM).lathe(x, 1.8, z, [[0, 1.1], [1.6, 0.6], [3.8, 0.45], [5.6, 0.3]], S(d, 14, 9, 6), { capB: false });
    for (const [k, [r, y]] of tiers.entries()) {
      m.color(mix(PINK, W, 0.35)).lathe(x, y - 0.55, z, [[0, 0.45], [0.35, r * 0.8], [0.55, r + 0.12], [0.66, r], [0.55, r - 0.12]], g, { capB: false });
      m.set({ gloss: 1 }).color(MILK, 0.12).lathe(x, y - 0.02, z, [[0, r - 0.1], [0.04, 0.05]], g);
      drip(m, x, y + 0.06, z, r - 0.02, 0.5, DEEP, 9 - k, d + (d < 2 ? 1 : 0), k * 3, 0.2);
      // the curtain of chocolate pouring from the dish into the one below
      const low = k ? tiers[k - 1][1] : CHOC;
      m.set({ sway: 0.08 });
      surf(m, S(d, 36, 20, 10), S(d, 3, 2, 1), (u, v) => {
        const a = u * TAU, sn = Math.sin(a), cs = Math.cos(a), rr = r + 0.3 - 0.24 * v * v + Math.cos(a * 12 + k) * 0.05;
        return [x + sn * rr, low + (y - 0.3 - low) * v, z + cs * rr, sn, 0.15, cs, Math.cos(a * 6 + k * 2) > 0.45 ? SHINE : Math.cos(a * 12 + k) > 0 ? MILK : DEEP];
      });
      m.set({ gloss: 0, sway: 0 });
    }
    dollop(m, x, CHOC + 4.2, z, 0.55, W, d); cherry(m, x, CHOC + 4.85, z, 0.36, d);
  }

  // ---- a lip of cream where the chocolate meets the land, over the edge of the ground
  if (d < 2) {
    const shore = riverLine(S(d, 6, 3));
    for (const e of [-1, 1]) {
      let pts = [];
      const lay = () => { if (pts.length > 2) m.color(mix(BISCUIT, W, 0.55), 0.06).tube(pts, 0.24, S(d, 5, 4)); pts = []; };
      for (let k = 0; k < shore.length; k++) {
        const a = shore[Math.max(0, k - 1)], b = shore[Math.min(shore.length - 1, k + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * e, nz = dx / l * e;
        let lo = 1.5, hi = 6;
        for (let i = 0; i < 9; i++) { const mid = (lo + hi) / 2; if (onGrid(shore[k][0] + nx * mid, shore[k][1] + nz * mid) > CHOC) hi = mid; else lo = mid; }
        const x = shore[k][0] + nx * hi, z = shore[k][1] + nz * hi;
        if (POOLS.some((p) => Math.hypot(x - p.x, z - p.z) < p.r - 1.4) || hi > 5.6) { lay(); continue; }
        pts.push([x - ox, CHOC + 0.03, z - oz]);
      }
      lay();
    }
    for (const [i, p] of POOLS.entries()) {
      let pts = [];
      const lay = () => { if (pts.length > 2) m.color(mix(BISCUIT, W, 0.55), 0.06).tube(pts, 0.24, S(d, 5, 4)); pts = []; };
      for (let k = 0, n = S(d, 40, 22); k <= n; k++) {
        const a = (k / n) * TAU, nx = Math.sin(a), nz = Math.cos(a);
        let lo = 1, hi = p.r + 2;
        for (let j = 0; j < 9; j++) { const mid = (lo + hi) / 2; if (onGrid(p.x + nx * mid, p.z + nz * mid) > CHOC) hi = mid; else lo = mid; }
        const x = p.x + nx * hi, z = p.z + nz * hi;
        if (toRiver(x, z) < 2.9 || hi > p.r + 1.6) { lay(); continue; }
        pts.push([x - ox, CHOC + 0.05, z - oz]);
      }
      lay();
    }
  }

  // ---- marshmallows and cream bobbing about
  if (d < 2) {
    const R = rng(9), spots = [[POOLS[1].x - 2.5, POOLS[1].z + 2.5], [POOLS[1].x + 3, POOLS[1].z - 2], [POOLS[1].x + 1, POOLS[1].z + 3.6], [POOLS[1].x + 4, POOLS[1].z + 1.4], [POOLS[0].x - 3.4, POOLS[0].z - 2], [POOLS[0].x + 1.6, POOLS[0].z + 3.6], [POOLS[0].x + 3.8, POOLS[0].z + 0.6]];
    for (const [k, [px, pz]] of spots.entries()) {
      m.set({ sway: 0.3 }).color(k % 3 ? W : PINK).lathe(px - ox, CHOC - 0.1, pz - oz, [[0, 0.34], [0.08, 0.4], [0.34, 0.4], [0.43, 0.32], [0.45, 0.03]], S(d, 12, 8));
      m.set({ sway: 0 });
    }
    // gumdrops along both banks, on true ground
    const banks = riverLine(3);
    for (let k = 2; k < banks.length - 2; k += 5) for (const e of [-1, 1]) {
      const a = banks[k - 1], b = banks[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, o = 5.3 + R() * 0.8, x = banks[k][0] - dz / l * o * e, z = banks[k][1] + dx / l * o * e, r = 0.3 + R() * 0.3, tone = RAINBOW[Math.floor(R() * 6)];
      if (riverDist(x, z) < 5 || R() < 0.25 || Math.hypot(x - BRIDGE.x, z - BRIDGE.z) < 7.5 || Math.hypot(x - JETTY.x, z - JETTY.z) < 7 || Math.hypot(x + 5, z - 31) < 7) continue;
      gumdrop(m, x - ox, at(x, z) - 0.04, z - oz, r, tone, d + 1);
    }
  }

  // ---- the wafer bridge
  const slabs = bridgeSlabs(), stride = S(d, 1, 4, 4);
  for (let k = 0; k < slabs.length; k += stride) {
    const g = slabs.slice(k, k + stride), a = g[0], b = g[g.length - 1], s = (a.s + b.s) / 2, hz = (b.s - a.s) / 2 + a.hz, top = Math.max(...g.map((q) => q.top));
    const x = BRIDGE.x + BRIDGE.ux * s - ox, z = BRIDGE.z + BRIDGE.uz * s - oz;
    m.color((k / stride) & 1 ? WAFER : mix(WAFER, W, 0.35));
    block(m, x, top - 0.36, z, BRIDGE_W, hz - 0.03, top, BRIDGE_RY, S(d, 0.07, 0.05, 0.02));
    if (d === 0) { // the waffle pattern
      m.push(x, 0, z, BRIDGE_RY);
      m.color(WAFER2); for (const u of [-1.05, -0.35, 0.35, 1.05]) m.quad([u - 0.05, top + 0.008, hz * 0.75], [u + 0.05, top + 0.008, hz * 0.75], [u + 0.05, top + 0.008, -hz * 0.75], [u - 0.05, top + 0.008, -hz * 0.75]);
      m.pop();
    }
  }
  for (const e of [-1, 1]) {
    const edge = (s, up) => [BRIDGE.x + BRIDGE.ux * s + BRIDGE.uz * e * (BRIDGE_W + 0.1) - ox, bridgeTop(s) + up, BRIDGE.z + BRIDGE.uz * s - BRIDGE.ux * e * (BRIDGE_W + 0.1) - oz];
    const run = (up, r, col, sides) => { const pts = []; for (let i = 0, n = S(d, 16, 8, 4); i <= n; i++) pts.push(edge(lerp(-BRIDGE.half, BRIDGE.half, i / n), up)); m.color(col).tube(pts, r, sides); };
    run(-0.3, 0.22, CHOCO, S(d, 5, 4, 3));
    run(0.95, 0.12, PINK2, S(d, 5, 4, 3));
    for (let i = 0, n = S(d, 6, 6, 2); i <= n; i++) {
      const s = lerp(-BRIDGE.half + 0.15, BRIDGE.half - 0.15, i / n), p = edge(s, -0.2), q = edge(s, 0.98);
      striped(m, [p, q], 0.13, W, C.rose, S(d, 6, 4, 3), S(d, 0.38, 0.6, 1.2));
      if (i === 0 || i === n) gumdrop(m, q[0], q[1], q[2], 0.3, i ? C.mint : C.butter, d + 1); else if (d === 0) m.color(GOLD, 0.2).ball(q[0], q[1] + 0.08, q[2], 0.16, 0.16, 0.16, 6, 4);
    }
  }

  // ---- the jetty, where the wafer boats wait
  {
    const [x, z] = [JETTY.x - ox, JETTY.z - oz];
    m.push(x, 0, z, JETTY.ry);
    const n = S(d, 13, 6, 2), L = (JETTY.hz * 2) / n;
    for (let k = 0; k < n; k++) { m.color(k & 1 ? BISCUIT : BISCUIT2); block(m, 0, BANK - (d ? 0.14 : 0.24), -JETTY.hz + (k + 0.5) * L, JETTY.hx, L / 2 - 0.025, BANK + 0.06, 0, S(d, 0.05, 0.03, 0.01)); }
    for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) {
      const px = sx * (JETTY.hx - 0.05), pz = sz * (JETTY.hz - 0.15);
      striped(m, [[px, BANK - 1.5, pz], [px, BANK + 0.62, pz]], 0.13, W, C.sky, S(d, 6, 4, 3), S(d, 0.42, 0.7, 1.2));
      if (d < 2) gumdrop(m, px, BANK + 0.62, pz, 0.2, sz ? C.butter : C.rose, d + 1);
    }
    for (const [sz, col] of [[-0.5, C.rose], [0.55, C.sky]]) { // doughnut lifebuoys hung on the posts
      m.color(col).torus(-JETTY.hx + 0.12, BANK + 0.32, sz * (JETTY.hz - 1), 0.36, 0.13, S(d, 14, 8, 6), S(d, 6, 4, 3), 0, TAU, 'x');
      if (d === 0) for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.4; m.color(W).ball(-JETTY.hx + 0.12, BANK + 0.32 + Math.sin(a) * 0.36, sz * (JETTY.hz - 1) + Math.cos(a) * 0.36, 0.15, 0.15, 0.15, 7, 4); }
    }
    // a sign with a little boat on it
    striped(m, [[0.9, BANK, -JETTY.hz + 0.5], [0.9, BANK + 2.3, -JETTY.hz + 0.5]], 0.11, W, C.rose, S(d, 6, 4, 3), S(d, 0.4, 0.7, 1.2));
    m.color(CREAM).ball(0.9, BANK + 2.7, -JETTY.hz + 0.5, 0.85, 0.62, 0.14, S(d, 18, 12, 8), S(d, 10, 7, 5));
    if (d < 2) for (const f of [-1, 1]) { // on both faces
      const zz = -JETTY.hz + 0.5 + f * 0.15;
      m.color(CHOCO).extrude([[-0.5, -0.06], [-0.32, -0.3], [0.32, -0.3], [0.5, -0.06]], 0.06, 0.9, BANK + 2.62, zz);
      m.color(PINK2).extrude([[-0.02, -0.02], [0.38, -0.02], [-0.02, 0.4]], 0.06, 0.9, BANK + 2.66, zz);
      m.color(CHOCO2).box(0.86, BANK + 2.56, zz, 0.06, 0.5, 0.05);
    }
    m.pop();
  }
}
PROPS.sweetriver = { shadows: [], solids: RIVER_SOLIDS(), build: buildRiver };

// ---------------------------------------------------------------- stepping macarons
const SHELLS = [C.rose, C.mint, C.lilac, C.butter, C.sky, C.peach].map((c) => mix(c, W, 0.22));
const pickAt = (list, v) => list[Math.min(list.length - 1, Math.floor(v * list.length))];
export function macaron(m, x, y, z, r, col, d) {
  const g = S(d, 18, 12, 9), fill = mix(col, W, 0.75), dk = mix(col, C.plum, 0.1), hi = mix(col, W, 0.3);
  m.color(col).lathe(x, y, z, [[0, r * 0.6, dk], [r * 0.1, r * 0.94, dk], [r * 0.24, r, col]], g, { capB: false, capA: true });
  m.color(fill).lathe(x, y + r * 0.24, z, [[0, r * 0.96], [r * 0.08, r * 1.0], [r * 0.17, r * 0.95]], g, { capB: false });
  m.color(col).lathe(x, y + r * 0.4, z, [[0, r, col], [r * 0.15, r * 0.95, col], [r * 0.26, r * 0.7, hi], [r * 0.3, 0.04, hi]], g);
  if (d === 0) for (const h of [0.22, 0.41]) m.color(mix(col, W, 0.14)).loft(Array.from({ length: 29 }, (_, k) => { const a = (k / 28) * TAU; return { p: [x + Math.sin(a) * r * 0.95, y + r * h + Math.sin(k * 2.4) * r * 0.012, z + Math.cos(a) * r * 0.95], rx: r * (k & 1 ? 0.085 : 0.05) }; }), 5, { capA: false, capB: false });
}
PROPS.sweetmacaron = {
  shadows: [], solids: [{ x: 0, z: 0, r: 0.98, y0: -1.3, y1: 0.55, platform: 1 }],
  build(m, d, v) {
    m.ao = null;
    const col = pickAt(SHELLS, v);
    macaron(m, 0, -0.13, 0, 0.98, col, d);
    m.color(CREAM).lathe(0, -0.9, 0, [[0, 0.42], [0.8, 0.34]], S(d, 10, 7, 5), { capB: false }); // a sugar stalk into the river bed
      },
};

// ---------------------------------------------------------------- sweet trees
const LOLLY = [['#FF5FA2', '#FFF6EC'], ['#7CCBFF', '#FFF6EC'], ['#FFB199', '#FFE08A'], ['#B79CFF', '#FFD3E4'], ['#8FE3C8', '#FFF6EC'], ['#FF86B7', '#FFE08A']].map((p) => p.map(hex));
PROPS.sweetlolly = {
  shadows: [{ x: 0, z: 0, r: 1.3, h: 4.5 }], solids: [{ x: 0, z: 0, r: 0.35, y0: 0, y1: 4 }],
  build(m, d, v) {
    const [a, b] = pickAt(LOLLY, v), y = 3.35, R = 1.45;
    striped(m, [[0, -0.4, 0], [0, y - R + 0.15, 0]], 0.16, W, mix(a, W, 0.3), S(d, 6, 4, 3), S(d, 0.55, 0.9, 2.4));
    m.set({ sway: 0.12, gloss: 0.8 });
    m.color(a).ball(0, y, 0, R, R, 0.34, S(d, 18, 10, 7), S(d, 9, 6, 4));
    if (d < 2) { m.color(mix(a, C.plum, 0.12)).torus(0, y, 0, R - 0.02, 0.15, S(d, 20, 12), S(d, 4, 3), 0, TAU, 'z'); }
    if (d < 2) for (const f of [-1, 1]) { // the whirl, front and back
      const pts = [], n = S(d, 25, 11), turns = 2.2;
      for (let k = 0; k <= n; k++) {
        const t = k / n, q = t * turns * TAU * f + v * 6, rr = t * R * 0.86;
        pts.push([Math.cos(q) * rr, y + Math.sin(q) * rr, f * (0.34 * Math.sqrt(Math.max(0.05, 1 - (rr / R) ** 2)) + 0.01)]);
      }
      m.color(b, 0.12); bent(m, pts, 0.085, S(d, 4, 3), 0.16);
    } else m.color(b).torus(0, y, 0, R * 0.5, 0.16, 8, 4, 0, TAU, 'z');
    m.set({ sway: 0, gloss: 0 });
    if (d === 0) bowShape(m, 0, y - R - 0.12, 0.22, 0.52, b === W ? C.butter : b, 2);
    if (d < 1) gumdrop(m, 0.45, 0, 0.2, 0.26, a, 2);
  },
};
const FLOSS = [['#FFA9D0', '#FFC9E2'], ['#A9DCFF', '#D0EEFF'], ['#CDB4FF', '#E6D8FF'], ['#FFC9B0', '#FFE2CF'], ['#B7EFD6', '#DCFAEC']].map((p) => p.map(hex));
PROPS.sweetfloss = {
  shadows: [{ x: 0, z: 0, r: 2.2, h: 4.6 }], solids: [{ x: 0, z: 0, r: 0.4, y0: 0, y1: 4 }],
  build(m, d, v) {
    const [a, b] = pickAt(FLOSS, v);
    striped(m, [[0, -0.4, 0], [0.06, 1.3, 0], [0, 2.7, 0]], 0.2, CREAM, mix(a, C.rose, 0.3), S(d, 6, 4, 3), S(d, 0.62, 1.1, 3), 0.3);
    m.set({ sway: 0.35, sparkle: d < 2 ? 0.3 : 0 });
    const fluff = (x, y, z, r, col) => m.color(col, 0.06).ball(x, y, z, r, r * 0.86, r, S(d, 9, 7, 6), S(d, 6, 5, 4), (cp, nx) => (cp > 0 ? mix(col, W, cp * 0.55) : mix(col, mix(col, C.plum, 0.25), -cp)));
    fluff(0, 3.85, 0, 1.5, a);
    const n = S(d, 6, 4, 2);
    for (let k = 0; k < n; k++) { const q = (k / n) * TAU + v * 6; fluff(Math.cos(q) * 1.2, 3.3 + (k % 2) * 0.35, Math.sin(q) * 1.2, 0.85, k & 1 ? b : a); }
    if (d === 0) { fluff(0.55, 4.75, 0.2, 0.75, b); fluff(-0.6, 4.6, -0.3, 0.7, b); }
    else fluff(0, 4.8, 0, 0.8, b);
    m.set({ sway: 0, sparkle: 0 });
  },
};

PROPS.sweetgumdrop = {
  shadows: [{ x: 0, z: 0, r: 1, h: 0.9, k: 0.45 }], solids: [{ x: 0, z: 0, r: 0.75, y0: 0, y1: 0.9 }],
  build(m, d, v) {
    const k = Math.floor(v * 6);
    m.color(FROST).lathe(0, -0.15, 0, [[0, 1.2], [0.2, 1.1], [0.24, 0.05]], S(d, 16, 10, 7));
    gumdrop(m, 0, 0.1, 0, 0.66, RAINBOW[k % 6], d);
    gumdrop(m, 0.66, 0.08, 0.34, 0.4, RAINBOW[(k + 2) % 6], d + 1);
    if (d < 2) { gumdrop(m, -0.55, 0.08, 0.45, 0.32, RAINBOW[(k + 4) % 6], d); gumdrop(m, -0.45, 0.08, -0.6, 0.27, RAINBOW[(k + 1) % 6], d); }
  },
};

// ---------------------------------------------------------------- gingerbread
/** a wall face cut into a grid (so the keyhole can open it), facing u x v; neighbours share their corners */
function sheet(m, d, o, u, v, nx, ny) {
  const a = S(d, Math.ceil(nx * 0.7), Math.ceil(nx / 4), 1), b = S(d, Math.ceil(ny * 0.6), Math.ceil(ny / 4), 1);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  surf(m, a, b, (p, q) => [o[0] + u[0] * p + v[0] * q, o[1] + u[1] * p + v[1] * q, o[2] + u[2] * p + v[2] * q, ...n]);
}
/** icing piped in a wavy line from a to b, with a drop under every wave */
function piping(m, d, a, b, r, drop) {
  if (d > 1) return;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(L / S(d, 1.2, 2.6)));
  const P = (t) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t);
  m.color(W, 0.1).tube([a, b], r, S(d, 4, 3));
  for (let k = 0; k < n; k++) { const p = P((k + 0.5) / n); m.color(W, 0.1).ball(p[0], p[1] - drop * (k & 1 ? 0.45 : 0.85), p[2], r * 1.6, drop * (k & 1 ? 0.65 : 1.05), r * 1.6, 4, 3); }
}
/** a steep gingerbread roof, ridge along x, with scalloped sugar tiles and icing on every edge */
function gable(m, d, hx, hz, y, rise, over, col) {
  const Hz = hz + over, Hx = hx + over * 0.7, ny = y - over * (rise / Hz) * 0.6, top = y + rise;
  for (const e of [-1, 1]) {
    const n = [0, Hz, e * (top - ny)], l = Math.hypot(n[1], n[2]), ne = [0, n[1] / l, n[2] / l];
    // the tiles: rows of rounded scallops
    surf(m, S(d, 15, 8, 4), S(d, 12, 6, 3), (u, v) => {
      const x = -Hx + u * Hx * 2, row = v * 6, f = row - Math.floor(row), scallop = d < 2 ? 0.13 * f + 0.04 * Math.abs(Math.sin((x * 2.4) + Math.floor(row) * 1.57)) : 0;
      const tone = (Math.floor(row) & 1) ? col : mix(col, W, 0.22);
      return [x, ny + (top - ny) * v + scallop * ne[1], e * Hz * (1 - v) + scallop * ne[2], 0, ne[1], ne[2], tone];
    });
    // the underside
    m.color(mix(GINGER, CREAM, 0.4));
    surf(m, S(d, 7, 4, 2), S(d, 4, 2, 1), (u, v) => [-Hx + u * Hx * 2, ny + (top - ny) * v - 0.09, e * Hz * (1 - v) * 0.98, 0, -ne[1], -ne[2]]);
    piping(m, d, [-Hx, ny, e * Hz], [Hx, ny, e * Hz], 0.11, 0.24);
    for (const s of [-1, 1]) piping(m, d, [s * Hx, ny, e * Hz], [s * Hx, top + 0.05, 0], 0.13, 0.08);
  }
  m.color(W, 0.12).tube([[-Hx, top + 0.06, 0], [Hx, top + 0.06, 0]], 0.22, S(d, 6, 5, 4));
  for (let k = 0, n = S(d, 7, 5, 3); k < n; k++) gumdrop(m, lerp(-Hx + 0.3, Hx - 0.3, k / (n - 1)), top + 0.18, 0, 0.27, RAINBOW[k % 6], d + 1);
  // the gable ends
  for (const s of [-1, 1]) {
    const x = s * hx;
    const rows = S(d, 4, 2, 1);
    for (let k = 0; k < rows; k++) {
      const a = k / rows, b = (k + 1) / rows, za = hz * (1 - a), zb = hz * (1 - b), ya = y + rise * a * 0.93, yb = y + rise * b * 0.93;
      m.color(GINGER);
      if (k === rows - 1) facet(m, [x, ya, -za], [x, ya, za], [x, yb, 0], [x - s, ya, 0]);
      else { facet(m, [x, ya, -za], [x, ya, za], [x, yb, zb], [x - s, ya, 0]); facet(m, [x, ya, -za], [x, yb, zb], [x, yb, -zb], [x - s, ya, 0]); }
    }
    if (d < 2) { m.color(PINK2, 0.2); m.push(x + s * 0.08, y + rise * 0.34, 0, s * Math.PI / 2); m.extrude(heartOutline(0.42, S(d, 18, 10)), 0.14, 0, 0, 0); m.pop(); }
  }
}
/** a sweet frame round a lit window, facing +z */
function sweetWindow(m, d, x, y, z, w, h) {
  windowPane(m, x, y, z, w, h, d);
  if (d > 1) return;
  m.color(W).quad([x - 0.03, y - h / 2, z + 0.12], [x + 0.03, y - h / 2, z + 0.12], [x + 0.03, y + h * 0.3, z + 0.12], [x - 0.03, y + h * 0.3, z + 0.12]);
  m.quad([x - w / 2, y - 0.03, z + 0.121], [x + w / 2, y - 0.03, z + 0.121], [x + w / 2, y + 0.03, z + 0.121], [x - w / 2, y + 0.03, z + 0.121]);
  if (d) return;
  m.color(PINK2); // shutters and a window box of gumdrops
  for (const s of [-1, 1]) block(m, x + s * (w / 2 + 0.24), y - h / 2, z, 0.18, 0.06, y + h * 0.42, 0, 0.03);
  m.color(W); block(m, x, y - h / 2 - 0.22, z + 0.1, w / 2 + 0.18, 0.17, y - h / 2 - 0.02, 0, 0.05);
  for (let k = 0; k < 3; k++) gumdrop(m, x - w / 2 + (k + 0.5) * (w / 3), y - h / 2 - 0.05, z + 0.12, 0.13, RAINBOW[k * 2 % 6], 1);
}
function candyDoor(m, d, x, z, w, h, col) {
  const pts = [[-w / 2, 0], [w / 2, 0], [w / 2, h - w / 2]], n = S(d, 8, 4, 2);
  for (let k = 1; k < n; k++) { const a = (k / n) * Math.PI; pts.push([Math.cos(a) * w / 2, h - w / 2 + Math.sin(a) * w / 2]); }
  pts.push([-w / 2, h - w / 2]);
  m.color(W).extrude(pts.map(([a, b]) => [a * 1.24, b * 1.09]), 0.12, x, 0, z);
  m.color(col).extrude(pts, 0.14, x, 0, z + 0.04);
  if (d < 2) { m.color(GOLD, 0.2).ball(x + w * 0.28, h * 0.42, z + 0.16, 0.08, 0.08, 0.08, 8, 6); m.color(W).extrude(heartOutline(w * 0.17, 12), 0.04, x, h * 0.66, z + 0.13); }
}

const ICING_ROOF = ['#FF8FB8', '#9BD7FF', '#C0A6FF', '#FFB07A'].map(hex);
PROPS.sweetcottage = {
  shadows: [{ x: 0, z: 0, r: 3, h: 4.5, solid: 1 }],
  solids: [{ x: 0, z: 0, hx: 2.2, hz: 1.8, y0: 0, y1: 3.2 }, { x: 0, z: 0, hx: 1.6, hz: 0.9, y0: 3.2, y1: 4.1, platform: 1 }],
  build(m, d, v) {
    const roof = pickAt(ICING_ROOF, v), hx = 2.1, hz = 1.7, H = 2.6;
    m.color(FROST).lathe(0, -0.3, 0, [[0, 3.3], [0.34, 3.05], [0.4, 0.1]], S(d, 26, 16, 9)); // a doorstep of sugar snow
    m.color(GINGER);
    for (const e of [-1, 1]) {
      sheet(m, d, e > 0 ? [-hx, 0, hz] : [hx, 0, -hz], [e * hx * 2, 0, 0], [0, H, 0], 8, 5);
      sheet(m, d, e > 0 ? [hx, 0, hz] : [-hx, 0, -hz], [0, 0, -e * hz * 2], [0, H, 0], 6, 5);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) striped(m, [[sx * hx, -0.2, sz * hz], [sx * hx, H + 0.1, sz * hz]], 0.2, W, C.rose, S(d, 7, 5, 4), S(d, 0.45, 1.2, 1.4));
    gable(m, d, hx, hz, H, 1.95, 0.5, roof);
    candyDoor(m, d, -0.55, hz + 0.03, 1.05, 1.85, mix(roof, C.plum, 0.12));
    sweetWindow(m, d, 1.0, 1.35, hz + 0.05, 0.75, 0.95);
    for (const s of [-1, 1]) { m.push(0, 0, 0, s * Math.PI / 2); sweetWindow(m, d, 0, 1.35, hx + 0.03, 0.75, 0.95); m.pop(); }
    m.push(0, 0, 0, Math.PI); sweetWindow(m, d, 0.1, 1.35, hz + 0.05, 0.9, 0.95); m.pop();
    // a chimney of stacked biscuits, puffing floss
    m.color(BISCUIT2); block(m, 1.15, 3, -0.55, 0.34, 0.34, 4.6, 0, 0.07);
    if (!d) drip(m, 1.15, 4.66, -0.55, 0.36, 0.3, W, 6, 1, 2);
    m.set({ sway: 0.5 });
    if (d < 2) for (let k = 0; k < 3; k++) m.color(k & 1 ? W : PINK, 0.15).ball(1.15 + k * 0.28, 5.1 + k * 0.5, -0.55 - k * 0.1, 0.3 + k * 0.09, 0.27 + k * 0.08, 0.3 + k * 0.09, 7, 5);
    m.set({ sway: 0 });
    // gumdrop garden by the door
    if (d < 2) for (const [x, z, r, c] of [[-1.75, 2.15, 0.3, C.mint], [0.35, 2.3, 0.24, C.butter], [1.9, 2.2, 0.32, C.lilac]]) gumdrop(m, x, 0.05, z, r, c, d + 1);
  },
};

// ---------------------------------------------------------------- the house you can walk into
const WALL_H = 3.25, HX = 4.2, HZ = 3.4, DOOR = 1.45;
const run = (x0, z0, x1, z1) => { // a wall in short pieces: the camera looks straight past them
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 2.2), along = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  return Array.from({ length: n }, (_, k) => ({ x: x0 + (x1 - x0) * (k + 0.5) / n, z: z0 + (z1 - z0) * (k + 0.5) / n, hx: along ? L / n / 2 : 0.17, hz: along ? 0.17 : L / n / 2, y0: -1, y1: WALL_H }));
};
export const HOUSE_BED = { x: -2.75, z: -2.05, hx: 1.05, hz: 0.95 };
PROPS.sweethouse = {
  shadows: [{ x: 0, z: -HZ, r: 3, h: 4 }, { x: -HX, z: 0, r: 2, h: 3.5 }, { x: HX, z: 0, r: 2, h: 3.5 }],
  solids: [
    ...run(-HX, -HZ, HX, -HZ), ...run(-HX, -HZ, -HX, HZ), ...run(HX, -HZ, HX, HZ), ...run(-HX, HZ, -DOOR, HZ), ...run(DOOR, HZ, HX, HZ),
    { x: 0, z: 0, hx: HX, hz: HZ, y0: WALL_H, y1: 4.2, platform: 1 }, { x: 0, z: 0, hx: HX, hz: 1.4, y0: 4.2, y1: 5.2, platform: 1 },
    { ...HOUSE_BED, y0: -1, y1: 0.55, bounce: 1 },
    { x: 1.5, z: -0.9, r: 0.85, y0: 0, y1: 0.95 },
    { x: 3.55, z: -1.6, hx: 0.45, hz: 1.2, y0: 0, y1: 2.1 },
  ],
  build(m, d) {
    const inside = hex('#FFE3EE'), H = WALL_H, t = 0.17;
    // the floor: chequered biscuit
    const nx = S(d, 8, 4, 1), nz = S(d, 6, 3, 1), w = (HX * 2) / nx, l = (HZ * 2) / nz;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = -HX + i * w, z = -HZ + j * l;
      m.color((i + j) & 1 ? BISCUIT : mix(PINK, CREAM, 0.6), 0.12).quad([x, 0.05, z + l], [x + w, 0.05, z + l], [x + w, 0.05, z], [x, 0.05, z]);
    }
    // walls: gingerbread outside, icing pink inside
    const face = (o, u, inward) => {
      const out = [-inward[0] * t, 0, -inward[2] * t], into = [inward[0] * t, 0, inward[2] * t];
      m.color(GINGER); sheet(m, d, [o[0] + u[0] + out[0], -0.3, o[2] + u[2] + out[2]], [-u[0], 0, -u[2]], [0, H + 0.3, 0], 10, 6);
      m.color(inside, 0.2); sheet(m, d, [o[0] + into[0], 0.05, o[2] + into[2]], u, [0, H - 0.05, 0], 10, 6);
    };
    face([-HX, 0, -HZ], [HX * 2, 0, 0], [0, 0, 1]);
    face([-HX, 0, HZ], [0, 0, -HZ * 2], [1, 0, 0]);
    face([HX, 0, -HZ], [0, 0, HZ * 2], [-1, 0, 0]);
    face([-DOOR, 0, HZ], [-(HX - DOOR), 0, 0], [0, 0, -1]);
    face([HX, 0, HZ], [-(HX - DOOR), 0, 0], [0, 0, -1]);
    // over the door
    m.color(GINGER); sheet(m, d, [-DOOR, 2.65, HZ + t], [DOOR * 2, 0, 0], [0, H - 2.65, 0], 6, 2);
    m.color(inside, 0.2); sheet(m, d, [DOOR, 2.65, HZ - t], [-DOOR * 2, 0, 0], [0, H - 2.65, 0], 6, 2);
    m.color(W).tube([[-DOOR, 2.65, HZ], [DOOR, 2.65, HZ]], t + 0.03, S(d, 8, 5, 4));
    for (const s of [-1, 1]) striped(m, [[s * DOOR, -0.2, HZ], [s * DOOR, 2.75, HZ]], 0.24, W, C.rose, S(d, 7, 5, 4), S(d, 0.45, 1.2, 1.4));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) striped(m, [[sx * HX, -0.2, sz * HZ], [sx * HX, H + 0.1, sz * HZ]], 0.27, W, C.rose, S(d, 7, 5, 4), S(d, 0.5, 1.2, 1.4));
    gable(m, d, HX, HZ, H, 2.35, 0.65, hex('#FF9AC0'));
    // lit windows, seen from both sides
    for (const s of [-1, 1]) {
      sweetWindow(m, d, s * 2.8, 1.55, HZ + t + 0.02, 0.95, 1.25);
      for (const [x, z] of [[s * HX, 1.0]]) { m.push(x + s * (t + 0.02), 0, z, s * Math.PI / 2); sweetWindow(m, d, 0, 1.55, 0, 0.95, 1.25); m.pop(); m.push(x - s * (t + 0.02), 0, z, -s * Math.PI / 2); if (!d) windowPane(m, 0, 1.55, 0, 0.95, 1.25, d); m.pop(); }
    }
    m.push(0, 0, -HZ - t - 0.02, Math.PI); for (const x of [-2.2, 2.2]) sweetWindow(m, d, x, 1.55, 0, 0.95, 1.25); m.pop();
    // a sign over the door
    if (d < 2) { m.color(W).ball(0, 3.05, HZ + t + 0.1, 0.62, 0.36, 0.12, S(d, 18, 12), S(d, 9, 6)); m.color(C.rose, 0.3).extrude(heartOutline(0.24, 14), 0.08, 0, 3.04, HZ + t + 0.23); }
    if (d > 0) return; // the inside is only seen from close by
    // ---- inside: a hearth, a bed to bounce on, a table with a cake, a dresser of jars
    m.color(CHOCO2); block(m, 0.1, 0, -HZ + 0.45, 1.25, 0.28, 2.2, 0, 0.1);
    m.color(W); block(m, 0.1, 2.2, -HZ + 0.52, 1.45, 0.38, 2.4, 0, 0.07);
    m.color(hex('#4A2A3C')); block(m, 0.1, 0.06, -HZ + 0.62, 0.8, 0.14, 1.35, 0, 0.2);
    for (let k = 0; k < 3; k++) flame(m, -0.3 + k * 0.36, 0.3, -HZ + 0.8, 0.18 + (k % 2) * 0.05, 1);
    m.color(CHOCO).tube([[-0.5, 0.2, -HZ + 0.82], [0.7, 0.26, -HZ + 0.84]], 0.11, 6);
    for (let k = 0; k < 3; k++) candle(m, -0.8 + k * 0.9, 2.4, -HZ + 0.5, 0.35, 0.08, RAINBOW[k * 2], 1);
    {
      const B = HOUSE_BED;
      m.color(GINGER2); block(m, B.x, 0, B.z, B.hx, B.hz, 0.3, 0, 0.07);
      m.color(W); block(m, B.x, 0.3, B.z, B.hx - 0.06, B.hz - 0.06, 0.52, 0, 0.14);
      m.color(PINK2); block(m, B.x + 0.28, 0.42, B.z, B.hx - 0.3, B.hz - 0.02, 0.57, 0, 0.1);
      m.color(FROST).ball(B.x - 0.66, 0.6, B.z, 0.3, 0.16, 0.6, S(d, 12, 8), S(d, 8, 5));
      m.color(GINGER2); block(m, B.x - B.hx, 0, B.z, 0.12, B.hz, 1.15, 0, 0.1);
      for (const s of [-1, 1]) gumdrop(m, B.x - B.hx, 1.15, B.z + s * (B.hz - 0.12), 0.17, C.butter, d);
    }
    m.color(CREAM).lathe(1.5, 0.05, -0.9, [[0, 0.45], [0.1, 0.16], [0.72, 0.12], [0.82, 0.82], [0.9, 0.85], [0.92, 0.05]], S(d, 20, 12));
    m.color(PINK).lathe(1.5, 0.97, -0.9, [[0, 0.4], [0.3, 0.4], [0.34, 0.05]], S(d, 16, 10)); drip(m, 1.5, 1.3, -0.9, 0.4, 0.18, W, 7, 1, 1);
    cherry(m, 1.5, 1.36, -0.9, 0.12, d);
    for (const s of [-1, 1]) { m.color(RAINBOW[s > 0 ? 4 : 2]).lathe(1.5 + s * 1.15, 0.02, -0.45, [[0, 0.3], [0.4, 0.22], [0.5, 0.36], [0.6, 0.05]], S(d, 14, 9)); }
    m.color(GINGER2); block(m, 3.65, 0, -1.6, 0.32, 1.15, 2.05, 0, 0.08);
    for (let j = 0; j < 3; j++) {
      m.color(W); block(m, 3.4, 0.55 + j * 0.6, -1.6, 0.14, 1.1, 0.62 + j * 0.6, 0, 0.02);
      for (let k = 0; k < 4; k++) { const z = -2.45 + k * 0.56; m.set({ gloss: 1 }).color(RAINBOW[(j + k) % 6], 0.15).lathe(3.38, 0.62 + j * 0.6, z, [[0, 0.14], [0.1, 0.17], [0.34, 0.09]], 7); m.set({ gloss: 0 }); }
    }
    m.color(C.lilac, 0.15).lathe(-0.2, 0.05, 0.9, [[0.012, 1.5], [0.02, 0.05]], S(d, 26, 14));
    m.color(CREAM, 0.15).lathe(-0.2, 0.05, 0.9, [[0.022, 1.05], [0.03, 0.05]], S(d, 26, 14));
    m.color(C.rose, 0.15); m.push(-0.2, 0.09, 0.9); const hp = heartOutline(0.55, 20); for (let k = 0; k < hp.length; k++) { const p = hp[k], q = hp[(k + 1) % hp.length]; facet(m, [0, 0, 0], [p[0], 0, -p[1]], [q[0], 0, -q[1]], [0, -1, 0]); } m.pop();
  },
};

// ---------------------------------------------------------------- the doughnut arch
const DR = 7.7, DT = 1.5;
PROPS.sweetdonut = {
  shadows: [{ x: -DR, z: 0, r: 1.6, h: 5 }, { x: DR, z: 0, r: 1.6, h: 5 }],
  solids: [{ x: -DR, z: 0, r: 1.5, y0: -2, y1: 4 }, { x: DR, z: 0, r: 1.5, y0: -2, y1: 4 }],
  build(m, d) {
    m.ao = null;
    const dough = hex('#F3BE7C'), crust = hex('#D99756'), ice = hex('#FF94C2'), Y = 0.2;
    const at = (t, phi, r) => { const c = Math.cos(t), s = Math.sin(t), cp = Math.cos(phi), sp = Math.sin(phi); return [c * (DR + cp * r), Y + s * (DR + cp * r), sp * r, c * cp, s * cp, sp]; };
    surf(m, S(d, 36, 20, 10), S(d, 20, 11, 7), (u, v) => {
      const phi = v * TAU, q = at(u * (Math.PI + 0.24) - 0.12, phi, DT);
      q.push(mix(dough, crust, Math.max(0, -Math.cos(phi)) * 0.8 + 0.15 * Math.max(0, Math.cos(phi * 2))));
      return q;
    });
    const half = (t, side) => 1.8 + 0.3 * Math.sin(t * 17 + side) + 0.14 * Math.sin(t * 7 + side * 2);
    m.set({ gloss: 0.7 });
    surf(m, S(d, 52, 24, 12), S(d, 10, 7, 4), (u, v) => {
      const t = u * (Math.PI - 0.2) + 0.1, phi = lerp(-half(t, 2), half(t, 0), v), edge = Math.abs(v - 0.5) * 2;
      const q = at(t, phi, DT + 0.1 - 0.06 * edge * edge * edge); q.push(mix(mix(ice, W, 0.25), ice, edge)); return q;
    });
    m.set({ gloss: 0 });
    if (d < 2) {
      const R = rng(31), n = S(d, 60, 18);
      for (let k = 0; k < n; k++) {
        const t = 0.2 + R() * (Math.PI - 0.4), phi = (R() - 0.5) * 2.6, q = at(t, phi, DT + 0.09);
        sprinkle(m, [q[0], q[1], q[2]], [q[3], q[4], q[5]], R() * TAU, 0.46, k % 7 === 0 ? W : RAINBOW[k % 6]);
      }
    }
    for (const s of [-1, 1]) {
      m.color(FROST).lathe(s * DR, -0.4, 0, [[0, 2.35], [0.55, 2.1], [0.72, 1.4]], S(d, 24, 14, 9), { capB: true });
      if (d < 2) for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + s; gumdrop(m, s * DR + Math.sin(a) * 1.85, 0.12, Math.cos(a) * 1.85, 0.34 + (k % 2) * 0.1, RAINBOW[k % 6], d + 1); }
    }
    bowShape(m, 0, Y + DR + DT + 0.55, 0, 1.25, C.rose, d);
    if (d < 2) { m.push(0, 0, 0, Math.PI); bowShape(m, 0, Y + DR + DT + 0.55, 0.05, 1.25, C.rose, d); m.pop(); }
  },
};

// ---------------------------------------------------------------- the baking stall
export const CUPCAKE = { z: 2.1, y: 0.62 }; // where the giant cupcake is built, in front of the stall
PROPS.sweetbakery = {
  shadows: [{ x: 0, z: -1.3, r: 3, h: 3.6, k: 0.45 }, { x: 0, z: CUPCAKE.z, r: 1.6, h: 0.8 }],
  solids: [
    { x: 0, z: -1.2, hx: 2.7, hz: 0.6, y0: 0, y1: 1.05 }, { x: 0, z: -2.5, hx: 2.9, hz: 0.25, y0: 0, y1: 2.6 },
    ...[-3, 3].flatMap((x) => [{ x, z: -0.55, r: 0.18, y0: 0, y1: 4 }, { x, z: -2.5, r: 0.18, y0: 0, y1: 4 }]),
    { x: 0, z: CUPCAKE.z, r: 1.55, y0: 0, y1: 3.4 },
  ],
  build(m, d) {
    const g = S(d, 20, 12, 8);
    // the table and its cloth
    m.color(mix(C.sky, W, 0.55)); block(m, 0, -0.1, -1.2, 2.7, 0.6, 0.86, 0, 0.1);
    m.color(W); block(m, 0, 0.86, -1.2, 2.85, 0.74, 1.0, 0, 0.06);
    if (d < 1) for (let k = 0; k < 14; k++) { const x = -2.6 + k * 0.4; m.color(k & 1 ? PINK2 : W).ball(x, 0.86, -0.47, 0.21, 0.2, 0.06, S(d, 7, 5), S(d, 4, 3)); }
    // posts and the striped awning
    for (const x of [-3, 3]) for (const [z, h] of [[-0.55, 3.35], [-2.5, 3.85]]) striped(m, [[x, -0.3, z], [x, h, z]], 0.17, W, C.rose, S(d, 7, 5, 4), S(d, 0.45, 0.8, 1.6));
    const n = S(d, 12, 6, 4), sw = 6.8 / n;
    for (let k = 0; k < n; k++) {
      const x = -3.4 + k * sw, col = k & 1 ? W : PINK2;
      m.color(col).quad([x, 3.22, -0.12], [x + sw, 3.22, -0.12], [x + sw, 3.95, -2.75], [x, 3.95, -2.75], true);
      if (d < 1) m.ball(x + sw / 2, 3.18, -0.12, sw / 2, 0.24, 0.09, S(d, 7, 5), S(d, 4, 3));
    }
    for (const x of [-3, 3]) { m.color(GLOW, 0.95).ball(x, 2.75, -0.3, 0.24, 0.3, 0.24, S(d, 10, 7, 5), S(d, 7, 5, 4)); if (d < 2) m.color(PINK2).lathe(x, 3.0, -0.3, [[0, 0.2], [0.12, 0.03]], 8); }
    // the back wall: a dresser of sweet jars
    m.color(mix(C.lilac, W, 0.55)); block(m, 0, -0.1, -2.5, 2.9, 0.22, 2.55, 0, 0.1);
    for (const y of [1.45, 2.05]) { m.color(W); block(m, 0, y - 0.07, -2.22, 2.75, 0.2, y, 0, 0.02); }
    if (d < 1) for (let k = 0, n = 6; k < n; k++) for (const [j, y] of [1.45, 2.05].entries()) {
      const x = -2.4 + k * (4.8 / (n - 1)), c = RAINBOW[(k + j * 3) % 6];
      m.set({ gloss: 1 }).color(c, 0.12).lathe(x, y, -2.18, [[0, 0.14], [0.08, 0.2], [0.38, 0.1]], S(d, 8, 6)); m.set({ gloss: 0 });
      m.color(W).lathe(x, y + 0.38, -2.18, [[0, 0.13], [0.09, 0.02]], S(d, 8, 6));
    }
    // on the table: bowl and whisk, rolling pin, eggs, flour, a tray of biscuits
    m.color(C.mint).lathe(-1.7, 1.0, -1.15, [[0, 0.22], [0.12, 0.36], [0.4, 0.55], [0.46, 0.56], [0.44, 0.48], [0.34, 0.4]], g, { capB: false });
    m.color(CREAM).lathe(-1.7, 1.3, -1.15, [[0, 0.45], [0.07, 0.05]], g);
    if (d < 1) {
      for (let k = 0; k < 4; k++) m.color(mix(C.lilac, W, 0.2)).torus(-1.55 + k * 0.001, 1.55, -1.1, 0.14 - k * 0.012, 0.015, 10, 3, 0, TAU, k & 1 ? 'x' : 'z');
      m.color(PINK2).tube([[-1.55, 1.68, -1.1], [-1.28, 2.05, -1.0]], 0.055, 6);
      striped(m, [[0.55, 1.11, -0.9], [1.45, 1.11, -1.25]], 0.11, BISCUIT2, BISCUIT, 10, 2);
      for (const [a, b] of [[0.55, -0.9], [1.45, -1.25]]) m.color(C.rose).ball(a + (a - 1) * 0.28, 1.11, b - (a - 1) * 0.11, 0.1, 0.09, 0.09, 8, 6);
      for (let k = 0; k < 4; k++) m.color(k & 1 ? CREAM : hex('#FFE0C4')).ball(-0.6 + k * 0.19, 1.1, -1.45 + (k % 2) * 0.2, 0.1, 0.125, 0.1, 9, 7);
      m.color(CREAM).lathe(2.15, 1.0, -1.25, [[0, 0.3], [0.3, 0.36], [0.55, 0.22], [0.66, 0.27]], g);
      m.color(C.rose).torus(2.15, 1.55, -1.25, 0.23, 0.04, 14, 5, 0, TAU, 'y');
      for (let k = 0; k < 5; k++) { m.color(BISCUIT); m.push(-0.5 + k * 0.28, 1.05, -0.8, k); m.extrude(starOutline(0.14, 0.08).map(([a, b]) => [a, b]), 0.1, 0, 0.05, 0); m.pop(); }
    }
    // the cake stand in front, waiting for its cupcake
    m.color(mix(C.butter, W, 0.35)).lathe(0, -0.1, CUPCAKE.z, [[0, 1.1], [0.12, 0.95], [0.3, 0.45], [0.55, 0.5], [0.64, 1.62], [0.74, 1.7], [0.72, 1.55], [0.72, 0.05]], S(d, 30, 18, 10));
    if (d < 2) for (let k = 0, q = S(d, 16, 8); k < q; k++) { const a = (k / q) * TAU; m.color(W).ball(Math.sin(a) * 1.68, 0.6, CUPCAKE.z + Math.cos(a) * 1.68, 0.15, 0.15, 0.15, S(d, 6, 5), S(d, 4, 3)); }
    // the sign on top: a cupcake you can see from across the lawn
    m.color(PINK2).lathe(0, 3.95, -1.9, [[0, 0.42], [0.62, 0.64]], S(d, 24, 14, 8), { capB: false });
    if (d < 1) for (let k = 0, q = 14; k < q; k++) { const a = (k / q) * TAU; m.color(W).tube([[Math.sin(a) * 0.43, 3.97, -1.9 + Math.cos(a) * 0.43], [Math.sin(a) * 0.65, 4.57, -1.9 + Math.cos(a) * 0.65]], 0.035, 4); }
    dollop(m, 0, 4.55, -1.9, 0.66, mix(C.butter, W, 0.5), d);
    cherry(m, 0.08, 5.35, -1.9, 0.22, d + 1);
  },
};

// ---------------------------------------------------------------- the teacup floor
export const CUP_R = 4.6, CUP_DECK = 0.36;
PROPS.sweetteacups = {
  shadows: [{ x: 0, z: 0, r: 2, h: 4.5 }],
  solids: [
    { x: 0, z: 0, r: 7.3, y0: -2, y1: CUP_DECK, platform: 1 }, { x: 0, z: 0, r: 1.75, y0: CUP_DECK, y1: 4 },
    ...Array.from({ length: 5 }, (_, k) => { const a = (k / 5) * TAU + 0.63; return { x: Math.sin(a) * 6.95, z: Math.cos(a) * 6.95, r: 0.2, y0: CUP_DECK, y1: 5 }; }),
  ],
  build(m, d) {
    const seg = S(d, 36, 22, 14);
    m.color(CREAM).lathe(0, -0.5, 0, [[0, 7.55], [0.7, 7.45], [0.86, 7.25]], seg, { capB: false });
    // a flower of tiles
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * TAU, b = ((k + 1) / 20) * TAU, col = k & 1 ? mix(PINK, W, 0.45) : mix(C.sky, W, 0.55);
      const P = (t, r) => [Math.sin(t) * r, CUP_DECK, Math.cos(t) * r], n = S(d, 3, 2, 1);
      m.color(col);
      for (let i = 0; i < n; i++) { const u = lerp(a, b, i / n), v = lerp(a, b, (i + 1) / n); m.quad(P(u, 1.6), P(u, 7.28), P(v, 7.28), P(v, 1.6)); }
    }
    m.color(W).lathe(0, CUP_DECK + 0.004, 0, [[0, 1.65], [0.005, 0.05]], S(d, 30, 18, 10));
    m.set({ gloss: 1 }).color(GOLD, 0.15).torus(0, CUP_DECK - 0.02, 0, 7.3, 0.12, seg, S(d, 6, 4, 3), 0, TAU, 'y'); m.set({ gloss: 0 });
    // the great teapot in the middle
    const g = S(d, 24, 16, 10), pot = mix(C.lilac, W, 0.35);
    m.set({ gloss: 0.9 });
    m.color(pot).lathe(0, CUP_DECK, 0, [[0, 0.9], [0.2, 1.05], [0.55, 1.6], [1.25, 1.85], [2.0, 1.55], [2.4, 0.95], [2.5, 0.9]], g, { capB: true });
    m.color(mix(pot, W, 0.5)).lathe(0, CUP_DECK + 2.5, 0, [[0, 1.0], [0.14, 0.95], [0.42, 0.6], [0.55, 0.15]], g);
    m.color(GOLD, 0.15).ball(0, CUP_DECK + 3.28, 0, 0.27, 0.27, 0.27, S(d, 12, 8, 6), S(d, 9, 6, 4));
    m.color(pot).tube([[1.6, CUP_DECK + 1.1, 0], [2.35, CUP_DECK + 1.5, 0], [2.6, CUP_DECK + 2.3, 0]], 0.36, S(d, 10, 7, 5), 0.17);
    m.torus(-1.85, CUP_DECK + 1.4, 0, 0.66, 0.17, S(d, 20, 12, 8), S(d, 8, 5, 4), 0, TAU, 'z');
    if (d < 1) {
      for (const y of [0.42, 2.02]) m.color(GOLD, 0.15).torus(0, CUP_DECK + y, 0, y < 1 ? 1.43 : 1.55, 0.07, S(d, 30, 18), 5, 0, TAU, 'y');
      for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; m.push(0, 0, 0, a); m.color(k & 1 ? PINK2 : W, 0.15).extrude(heartOutline(0.3, S(d, 16, 10)), 0.14, 0, CUP_DECK + 1.3, 1.83); m.pop(); }
    }
    m.set({ gloss: 0 });
    // five candy posts and ribbons of bunting up to the lid
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU + 0.63, x = Math.sin(a) * 6.95, z = Math.cos(a) * 6.95;
      striped(m, [[x, CUP_DECK - 0.1, z], [x, 5.2, z]], 0.16, W, C.rose, S(d, 7, 5, 4), S(d, 0.55, 0.9, 2.4));
      m.color(GLOW, 0.9).ball(x, 5.5, z, 0.34, 0.34, 0.34, S(d, 12, 8, 6), S(d, 9, 6, 4));
      if (d > 0) continue;
      const P = (t) => [x * (1 - t), 5.25 + t * 1.55 - Math.sin(t * Math.PI) * 0.9, z * (1 - t)], pts = [];
      for (let i = 0; i <= 6; i++) pts.push(P(i / 6));
      m.color(W).tube(pts, 0.035, 3);
      for (let i = 1, n = S(d, 11, 6); i < n; i++) {
        const t = i / n, p = P(t), q = P(t + 0.045);
        m.color(RAINBOW[(i + k) % 6], 0.15);
        m.tri3([p[0], p[1], p[2]], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.5, (p[2] + q[2]) / 2], [q[0], q[1], q[2]], true);
      }
    }
    m.color(W).cyl(0, CUP_DECK + 3.3, 0, 0.08, 3.2, S(d, 8, 5, 4));
    m.set({ gloss: 1 }).color(GOLD, 0.6).extrude(starOutline(0.55, 0.27), 0.18, 0, 7.15, 0).set({ gloss: 0 });
  },
};

// ---------------------------------------------------------------- a plate for a jelly to wobble on
export const JELLY_H = 1.5;
PROPS.sweetjelly = {
  shadows: [{ x: 0, z: 0, r: 1.9, h: 1.4 }], solids: [{ x: 0, z: 0, r: 1.45, y0: 0, y1: JELLY_H + 0.15, bounce: 1 }],
  build(m, d) {
    const g = S(d, 20, 12, 10);
    m.color(W).lathe(0, -0.2, 0, [[0, 1.6], [0.2, 1.55], [0.3, 2.1], [0.4, 2.18], [0.44, 2.0], [0.44, 0.05]], g);
    if (d < 2) m.color(PINK2).torus(0, 0.18, 0, 2.13, 0.055, g, 5, 0, TAU, 'y');
    if (d === 0) for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; m.color(k & 1 ? C.butter : C.lilac).ball(Math.sin(a) * 1.82, 0.17, Math.cos(a) * 1.82, 0.15, 0.04, 0.15, 6, 3); }
    if (d === 2) m.color(mix(C.rose, W, 0.35)).lathe(0, 0.1, 0, [[0, 1.4], [1.1, 1.05], [1.45, 0.05]], 9); // far away the jelly is part of the plate
  },
};

// ---------------------------------------------------------------- a candy cane lamp
PROPS.sweetlamp = {
  shadows: [{ x: 0, z: 0, r: 0.35, h: 3.2, k: 0.4 }], solids: [{ x: 0, z: 0, r: 0.2, y0: 0, y1: 3 }], lamp: 2.9,
  build(m, d) {
    const n = S(d, 5, 4, 3), pts = [[0, -0.3, 0], [0, 2.9, 0]];
    for (let k = 1; k <= n; k++) { const a = (k / n) * Math.PI; pts.push([0.55 - Math.cos(a) * 0.55, 2.9 + Math.sin(a) * 0.55, 0]); }
    pts.push([1.1, 2.7, 0]);
    striped(m, pts, 0.13, W, C.rose, S(d, 6, 4, 3), S(d, 0.48, 0.8, 1.6));
    m.color(FROST).lathe(0, -0.1, 0, [[0, 0.45], [0.18, 0.4], [0.28, 0.14]], S(d, 10, 8, 6));
    m.set({ gloss: 1 }).color(GLOW, 1).ball(1.1, 2.35, 0, 0.34, 0.37, 0.34, S(d, 10, 8, 6), S(d, 7, 5, 4)); m.set({ gloss: 0 });
    m.color(PINK2).lathe(1.1, 2.62, 0, [[0, 0.3], [0.1, 0.2], [0.17, 0.03]], S(d, 8, 6, 5));
      },
};
