// What holds the track up on land: round grass mounds with stone feet and flowers, sheer stone ledges on the
// mountain, and retaining walls where the land stands higher than the rail. And the solids that make them walkable.
// ground(x, z) is the island's height. Nothing here changes the ground: it all sits on top of it.
import { mix, C, RAIL } from '../../brand.js';
import { TAU } from '../../core/math.js';
import { starOutline } from '../../gfx/meshbuilder.js';
import { frames, frameAt, sweep, cap, block, dome, bloom, pt } from './shapes.js';
import { every } from './track.js';

export const CROWN = -0.55, SHOULDER = 1.9, SLOPE = 1.1; // the flat top of a mound, under the running face
const FLOWERS = [C.rose, C.blush, C.butter, C.lilac, C.white, C.peach, C.sky];
const hash = (n) => { const v = Math.sin(n * 311.7 + 1.3) * 43758.5453; return v - Math.floor(v); };

/** where the slope of a mound meets the land on one side: how far out, and how high (below the running face) */
export function foot(f, side, ground) {
  let lat = SHOULDER + 0.15, g = 0;
  for (; lat < 5.6; lat += 0.2) {
    const p = pt(f, side * lat, 0); g = ground(p[0], p[2]) - f.y;
    if (g >= CROWN - (lat - SHOULDER) * SLOPE) break;
  }
  const p = pt(f, side * lat, 0);
  return [lat, Math.min(CROWN - 0.05, ground(p[0], p[2]) - f.y)];
}

/** is the land beside the line higher than the rail on this side? then a wall holds it back */
export const cutting = (f, side, ground) => { const p = pt(f, side * 3.4, 0); return ground(p[0], p[2]) > f.y - 0.3; };

export const CUT_AT = 3.0;
const cutWall = (m, d, F, side, ground, O, snowy) => {
  const top = F.map((f) => { const p = pt(f, side * (CUT_AT + 0.7), 0); return Math.max(-0.2, ground(p[0], p[2]) - f.y + 0.3); });
  const cap1 = snowy ? RAIL.snow : RAIL.stone;
  sweep(m, F, (k) => {
    const lo = [side * CUT_AT, CROWN, RAIL.stoneLo], hi = [side * CUT_AT, top[k], RAIL.stone2], out = [side * (CUT_AT + 0.55), top[k], cap1], back = [side * (CUT_AT + 0.62), top[k] - 0.8, RAIL.stone2];
    return side > 0 ? [lo, hi, out, back] : [back, out, hi, lo];
  }, O);
  // a floor between the track and the wall, so there is no gap to drop into
  sweep(m, F, side > 0 ? [[1.7, CROWN - 0.02, RAIL.gravel2], [CUT_AT, CROWN - 0.02, RAIL.gravel2]] : [[-CUT_AT, CROWN - 0.02, RAIL.gravel2], [-1.7, CROWN - 0.02, RAIL.gravel2]], O);
};

/** a round grass mound from s0 to s1 */
export function mound(m, d, line, seg, O, ground) {
  const F = frames(line, seg.s0, seg.s1, d === 0 ? 2 : d === 1 ? 4 : 6);
  const L = F.map((f) => foot(f, 1, ground)), R = F.map((f) => foot(f, -1, ground));
  m.set({ gloss: 0, sparkle: 0, emissive: 0 });
  const green = (k, c) => mix(c, RAIL.grassHi, hash(Math.round(F[k].s * 2.3)) * 0.35);
  const side = (k, sgn) => {
    const [lat, y] = sgn > 0 ? L[k] : R[k], low = [sgn * (lat + 0.12), y - 0.25, green(k, RAIL.grassLo)];
    if (d === 2) return [low, [sgn * SHOULDER, CROWN, green(k, RAIL.grass)]];
    const mid = [sgn * ((lat + SHOULDER) / 2 + 0.22), (y + CROWN) / 2 + 0.08, green(k, RAIL.grass)];
    const sh = [sgn * (SHOULDER + 0.3), CROWN - 0.12, green(k, RAIL.grassHi)], top = [sgn * (SHOULDER - 0.1), CROWN, green(k, RAIL.grassHi)];
    return d === 0 ? [low, mid, sh, top] : [low, sh, top];
  };
  sweep(m, F, (k) => [...side(k, -1), [0, CROWN - 0.02, green(k, RAIL.grass)], ...side(k, 1).reverse()], O, { smooth: true });
  // where a mound stops (at a bridge or a ledge) its end is closed
  for (const [k, way, open] of [[0, -1, seg.open0], [F.length - 1, 1, seg.open1]]) if (open) {
    const sec = [...side(k, -1), [0, CROWN - 0.02, RAIL.grass], ...side(k, 1).reverse()];
    cap(m, F[k], sec, way, O, mix(RAIL.grassLo, RAIL.wood, 0.25));
  }
  for (const s of [1, -1]) if (F.some((f) => cutting(f, s, ground))) cutWall(m, d, F, s, ground, O, seg.snowy);
  if (d === 2) return;
  const taken = (at, s) => seg.clear?.some((c) => c.side === s && Math.abs(line.gap(c.s, at)) < c.half);
  // the stone foot
  for (const s of [1, -1]) for (const [at, k] of every(seg.s0, seg.s1, d === 0 ? 1.25 : 2.8, s > 0 ? 0 : 0.6)) {
    if (taken(at, s)) continue;
    const f = frameAt(line, at), [lat, y] = foot(f, s, ground), h = hash(k * 2 + s), p = pt(f, s * (lat + 0.02), y - 0.08);
    const col = seg.snowy ? mix(RAIL.stone, RAIL.snow, h * 0.6) : h > 0.6 ? RAIL.stone : h > 0.3 ? RAIL.stone2 : mix(RAIL.stone, C.blush, 0.3);
    m.col = col; dome(m, p[0] - O[0], p[1] - O[1], p[2] - O[2], 0.3 + h * 0.16, 0.28 + hash(k * 7 + s) * 0.14, 0.28 + h * 0.1, d === 0 ? 7 : 4, mix(col, C.plum, 0.12), mix(col, C.white, 0.45), h * 6);
  }
  // flowers and tufts on the slopes (snow lumps up on the mountain)
  for (const s of [1, -1]) for (const [at, k] of every(seg.s0, seg.s1, d === 0 ? 0.85 : 4, s > 0 ? 0.3 : 0.7)) {
    if (taken(at, s)) continue;
    const f = frameAt(line, at), [lat, y] = foot(f, s, ground), h = hash(k * 13 + s * 5), t = 0.15 + hash(k * 3 + s) * 0.7;
    const la = SHOULDER + 0.3 + (lat - SHOULDER - 0.2) * t, up = CROWN - 0.12 + (y - CROWN + 0.12) * t + 0.09;
    const p = pt(f, s * la, up), N = [f.L[0] * s * 0.62, 0.78, f.L[2] * s * 0.62];
    if (seg.snowy) { if (h < 0.5) { m.col = RAIL.snow; dome(m, p[0] - O[0], p[1] - 0.12 - O[1], p[2] - O[2], 0.3 + h * 0.3, 0.16, 0.25 + h * 0.2, 5, RAIL.ice, C.white, h * 6); } continue; }
    const col = FLOWERS[Math.floor(hash(k * 5 + s * 2) * FLOWERS.length)];
    bloom(m, [p[0] - O[0], p[1] - O[1], p[2] - O[2]], N, 0.11 + h * 0.07, col, RAIL.gold);
    if (d === 0 && h > 0.62) { // a tuft of grass beside it
      const q = pt(f, s * (la + 0.1), up - 0.09, 0.35);
      for (let b = -1; b <= 1; b++) { m.col = RAIL.grassHi; m.tri3([q[0] - O[0] - 0.06, q[1] - O[1], q[2] - O[2]], [q[0] - O[0] + b * 0.11, q[1] - O[1] + 0.3, q[2] - O[2] + b * 0.05], [q[0] - O[0] + 0.06, q[1] - O[1], q[2] - O[2]], true); }
    }
  }
  if (seg.drain && !taken((seg.s0 + seg.s1) / 2, seg.drain)) drain(m, d, line, seg, O, ground);
  if (seg.mile && !taken((seg.s0 + seg.s1) / 2, seg.mile)) milestone(m, d, frameAt(line, (seg.s0 + seg.s1) / 2), seg.mile, O);
}

/** a little round stone with a golden star, to count the miles by */
function milestone(m, d, f, side, O) {
  const p = pt(f, side * 2.15, CROWN - 0.05), x = p[0] - O[0], y = p[1] - O[1], z = p[2] - O[2];
  m.color(RAIL.cream).lathe(x, y, z, [[0, 0.3], [0.62, 0.26], [0.8, 0.18], [0.86, 0.02]], d === 0 ? 10 : 6, { capB: false });
  m.color(RAIL.navy2).lathe(x, y + 0.22, z, [[0, 0.3], [0.2, 0.285]], d === 0 ? 10 : 6, { capB: false });
  if (d === 0) { m.set({ gloss: 0.8 }).color(RAIL.gold, 0.4).extrude(starOutline(0.17, 0.08), 0.62, x, y + 0.66, z).set({ gloss: 0 }); }
}

/** a little arched stone drain through the foot of a mound */
function drain(m, d, line, seg, O, ground) {
  const f = frameAt(line, (seg.s0 + seg.s1) / 2), s = seg.drain, [lat, y] = foot(f, s, ground);
  const rise = CROWN - y; if (rise < 1.0) return;
  const at = SHOULDER + 0.2 + Math.max(0, (CROWN - (y + 0.95)) / SLOPE) + 0.25, n = d === 0 ? 9 : 5, R = 0.55;
  const P = (a, r, out) => { const p = pt(f, s * (at + out), y + Math.sin(a) * r, Math.cos(a) * r * s); return [p[0] - O[0], p[1] - O[1], p[2] - O[2]]; };
  m.col = RAIL.ink;
  for (let k = 0; k < n; k++) m.tri3(P(0, 0, 0.04), P(((k + 1) / n) * Math.PI, R - 0.1, 0.04), P((k / n) * Math.PI, R - 0.1, 0.04));
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI, b = ((k + 1) / n) * Math.PI - 0.035;
    m.col = k & 1 ? RAIL.stone : mix(RAIL.stone, C.white, 0.35);
    m.quad(P(a, R - 0.12, 0.2), P(b, R - 0.12, 0.2), P(b, R + 0.2, 0.2), P(a, R + 0.2, 0.2));
    if (d === 0) { m.quad(P(a, R + 0.2, 0.2), P(b, R + 0.2, 0.2), P(b, R + 0.2, -0.4), P(a, R + 0.2, -0.4)); m.col = RAIL.stoneLo; m.quad(P(a, R - 0.12, -0.3), P(b, R - 0.12, -0.3), P(b, R - 0.12, 0.2), P(a, R - 0.12, 0.2)); }
  }
}

const groundBeside = (f, lat, ground) => { const p = pt(f, lat, 0); return ground(p[0], p[2]) - f.y; };

/** a sheer stone ledge with a cornice and buttresses, for the mountainside */
export function ledge(m, d, line, seg, O, ground) {
  const F = frames(line, seg.s0, seg.s1, d === 0 ? 2 : d === 1 ? 4 : 6);
  m.set({ gloss: 0, sparkle: 0, emissive: 0 });
  const cut = [-1, 1].map((s) => F.some((f) => cutting(f, s, ground)));
  const G = [-1, 1].map((s) => F.map((f) => Math.min(CROWN - 0.3, groundBeside(f, s * 2.55, ground) - 0.5)));
  const stone = (k, c) => mix(c, RAIL.stone2, hash(Math.round(F[k].s * 1.9) + 4) * 0.5);
  const side = (k, s) => {
    const y = G[s > 0 ? 1 : 0][k];
    const low = [s * 2.6, y, stone(k, RAIL.stoneLo)], neck = [s * 2.25, CROWN - 0.3, stone(k, RAIL.stone)], lip = [s * 2.45, CROWN - 0.26, RAIL.stone], top = [s * 2.45, CROWN, seg.snowy ? RAIL.snow : RAIL.stone];
    return d === 2 ? [low, top] : [low, neck, lip, top];
  };
  const sec = (k) => [...(cut[0] ? [[-1.9, CROWN, stone(k, RAIL.stone)]] : side(k, -1)), [-1.9, CROWN, seg.snowy ? RAIL.snow : RAIL.stone], [1.9, CROWN, seg.snowy ? RAIL.snow : RAIL.stone], ...(cut[1] ? [[1.9, CROWN, stone(k, RAIL.stone)]] : side(k, 1).reverse())];
  sweep(m, F, sec, O);
  for (const [k, way, open] of [[0, -1, seg.open0], [F.length - 1, 1, seg.open1]]) if (open) cap(m, F[k], sec(k), way, O, RAIL.stone2);
  for (const [s, i] of [[-1, 0], [1, 1]]) if (cut[i]) cutWall(m, d, F, s, ground, O, seg.snowy);
  if (d === 2) return;
  for (const s of [-1, 1]) if (!cut[s > 0 ? 1 : 0]) for (const [at, k] of every(seg.s0, seg.s1, 4, 2)) { // buttresses
    const f = frameAt(line, at), y = Math.min(CROWN - 0.6, groundBeside(f, s * 2.9, ground) - 0.4);
    block(m, f, Math.min(s * 2.1, s * 2.85), Math.max(s * 2.1, s * 2.85), y, CROWN - 0.3, -0.45, 0.45, O, { topIn: 0.18, col: RAIL.stone2, topCol: seg.snowy ? RAIL.snow : RAIL.stone });
  }
  if (seg.snowy && d === 0) for (const s of [-1, 1]) if (!cut[s > 0 ? 1 : 0]) for (const [at, k] of every(seg.s0, seg.s1, 1.1, s > 0 ? 0.2 : 0.7)) {
    const f = frameAt(line, at), h = hash(k * 9 + s), p = pt(f, s * 2.3, CROWN - 0.05);
    m.col = RAIL.snow; dome(m, p[0] - O[0], p[1] - O[1], p[2] - O[2], 0.22 + h * 0.22, 0.12 + h * 0.08, 0.35, 5, RAIL.ice, C.white, f.yaw);
  }
}

/** boxes, in world coordinates, that a child can walk up. { x, z, hx, hz, ry, y0, y1 } */
export function earthSolids(line, seg, ground) {
  const out = [], n = Math.max(1, Math.round((seg.s1 - seg.s0) / 3)), len = (seg.s1 - seg.s0) / n;
  for (let i = 0; i < n; i++) {
    const f = frameAt(line, seg.s0 + (i + 0.5) * len), hz = len / 2 + 0.12;
    const box = (lat0, lat1, y1, y0 = -4) => { const p = pt(f, (lat0 + lat1) / 2, 0); out.push({ x: p[0], z: p[2], ry: f.yaw, hx: Math.abs(lat1 - lat0) / 2, hz, y0, y1, platform: 0 }); };
    const top = f.y - 0.26, cutL = cutting(f, 1, ground), cutR = cutting(f, -1, ground);
    box(-1.75, 1.75, top);
    for (const [s, cut] of [[1, cutL], [-1, cutR]]) {
      if (cut) { // a wall the other side of a little floor
        box(s * 1.75, s * CUT_AT, f.y + CROWN);
        const p = pt(f, s * (CUT_AT + 0.7), 0); box(s * CUT_AT, s * (CUT_AT + 0.55), Math.max(f.y - 0.2, ground(p[0], p[2]) + 0.3));
      } else if (seg.kind === 'ledge') box(s * 1.75, s * 2.45, f.y + CROWN);
      else {
        box(s * 1.75, s * (SHOULDER + 0.2), f.y + CROWN);
        for (let j = 1; j <= 8; j++) { // steps down the slope
          const a = SHOULDER + 0.2 + (j - 1) * 0.45, b = a + 0.45, y1 = f.y + CROWN - j * 0.5, p = pt(f, s * (a + b) / 2, 0);
          if (y1 < ground(p[0], p[2]) + 0.15) break;
          box(s * a, s * b, y1);
        }
      }
    }
  }
  return out;
}
