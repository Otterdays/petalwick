// Stations: a raised platform at carriage height, stairs, a canopy, a sign with its own picture, a bell post to
// call the train, benches and little things. A station record is made in index.js:
//   { id, icon, col, s, side (+1 left of the line, -1 right), sea, cross (s of the causeway beside a sea halt) }
import { mix, C, RAIL } from '../../brand.js';
import { TAU } from '../../core/math.js';
import { heartOutline, starOutline } from '../../gfx/meshbuilder.js';
import { frames, frameAt, sweep, cap, block, dome, bloom, pt } from './shapes.js';
import { PROPS } from '../props.js';

export const PLAT = { in: 1.82, out: 5.3, up: 0.97, half: 22, roof: 10, roofUp: 3.2, rise: 0.28, tread: 0.48 };
const S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);

/** a point of station st: lat metres out from the line on the platform side, up above the rail, at s + along */
export const spot = (line, st, along, lat, up = PLAT.up) => pt(frameAt(line, st.s + along), st.side * lat, up);
/** the yaw that faces from the platform back to the track */
export const faceTrack = (line, st, along = 0) => { const f = frameAt(line, st.s + along); return Math.atan2(-st.side * Math.cos(f.yaw), st.side * Math.sin(f.yaw)); };

/** stairs a child can walk: each { x, z, ry, hx, hz, top (world height), ground } */
export function stairs(line, st, ground) {
  const out = [], rail = frameAt(line, st.s).y, top = rail + PLAT.up, mid = (PLAT.in + 0.25 + PLAT.out) / 2;
  if (st.sea) { // one long flight inwards from the end by the causeway, down to the road's side
    const way = Math.sign(line.gap(st.s, st.cross)) || 1, at = way * (PLAT.half - 1.6), f = frameAt(line, st.s + at);
    for (let k = 1; k < 48; k++) {
      const lat = PLAT.out + (k - 0.5) * PLAT.tread, p = pt(f, st.side * lat, 0), g = Math.max(-0.5, ground(p[0], p[2])), y = top - k * PLAT.rise;
      if (y < g + 0.05) break;
      out.push({ x: p[0], z: p[2], ry: f.yaw, hx: PLAT.tread / 2, hz: 1.4, top: y, ground: g, across: true, rail: k });
    }
  } else for (const way of [-1, 1]) { // a flight off each end, along the line
    for (let k = 1; k < 48; k++) {
      const at = way * (PLAT.half + (k - 0.5) * PLAT.tread), f = frameAt(line, st.s + at), p = pt(f, st.side * mid, 0), y = top - k * PLAT.rise, g = ground(p[0], p[2]);
      if (y < g + 0.05) break;
      out.push({ x: p[0], z: p[2], ry: f.yaw, hx: (PLAT.out - PLAT.in - 0.25) / 2, hz: PLAT.tread / 2, top: y, ground: g, rail: k });
    }
  }
  return out;
}

// ---------------------------------------------------------------- the pictures on the signs
const EMBLEM = {
  meadow: (m, d) => { for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; m.color(C.white).ball(Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0.03, 0.15, 0.15, 0.05, S(d, 8, 5), 4); } m.color(RAIL.gold).ball(0, 0, 0.08, 0.16, 0.16, 0.08, S(d, 10, 6), 5); },
  sweet: (m, d) => { m.color(C.butter).extrude([[-0.28, -0.02], [-0.2, -0.36], [0.2, -0.36], [0.28, -0.02]], 0.08); for (const [x, y, r, c] of [[-0.18, 0.06, 0.18, C.rose], [0.18, 0.06, 0.18, C.rose], [0, 0.18, 0.21, C.blush], [0, 0.36, 0.09, RAIL.berry]]) m.color(c).ball(x, y, 0.05, r, r * 0.85, 0.09, S(d, 9, 6), 4); },
  cove: (m, d) => { for (let k = 0; k < 6; k++) { const a = -1.1 + k * 0.44; m.color(k & 1 ? C.peach : C.blush).ball(Math.sin(a) * 0.24, Math.cos(a) * 0.24 - 0.12, 0.04, 0.09, 0.22, 0.06, S(d, 7, 5), 4); } m.color(C.white).ball(0, -0.2, 0.09, 0.12, 0.1, 0.08, 8, 5); },
  frost: (m) => { for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI; m.color(C.white, 0.3).tube([[-Math.cos(a) * 0.38, -Math.sin(a) * 0.38, 0.06], [Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0.06]], 0.045, 5); } for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; m.color(RAIL.ice).ball(Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.06, 0.08, 0.08, 0.05, 6, 4); } },
  linden: (m, d) => { m.color(RAIL.lamp, 1).ball(0, -0.02, 0.06, 0.2, 0.26, 0.1, S(d, 10, 6), 6); m.color(C.rose).extrude([[-0.24, 0.2], [0, 0.4], [0.24, 0.2]].reverse(), 0.12, 0, 0, 0.06); m.color(RAIL.gold).extrude([[-0.16, -0.36], [0.16, -0.36], [0.12, -0.26], [-0.12, -0.26]], 0.12, 0, 0, 0.06); },
  moon: (m, d) => { const n = S(d, 14, 9), out = [], a0 = -1.9, a1 = 1.9; for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; out.push([-Math.cos(a) * 0.38 + 0.06, Math.sin(a) * 0.38]); } for (let k = n; k >= 0; k--) { const a = a0 + (a1 - a0) * k / n; out.push([-Math.cos(a) * 0.17 - 0.06, Math.sin(a) * 0.34]); } m.color(C.butter, 0.6); for (let k = 0; k < n; k++) { const A = out[k], B = out[k + 1], D = out[out.length - 1 - k], E = out[out.length - 2 - k]; m.quad([A[0], A[1], 0.08], [D[0], D[1], 0.08], [E[0], E[1], 0.08], [B[0], B[1], 0.08], true); } m.color(C.white, 0.4).extrude(starOutline(0.11, 0.05), 0.05, 0.2, 0.06, 0.08); },
  wood: (m, d) => { m.color(RAIL.cream).ball(0, -0.18, 0.04, 0.12, 0.22, 0.08, 8, 5); m.color(C.lilac).ball(0, 0.08, 0.05, 0.36, 0.22, 0.12, S(d, 12, 8), 6); for (const [x, y] of [[-0.17, 0.12], [0.14, 0.17], [0.02, 0.02]]) m.color(C.white).ball(x, y, 0.16, 0.055, 0.045, 0.03, 6, 4); },
  coral: (m, d) => { m.color(C.peach).ball(-0.05, 0, 0.05, 0.28, 0.2, 0.09, S(d, 12, 8), 6); m.color(RAIL.berry).extrude([[0.19, 0], [0.42, -0.2], [0.42, 0.2]], 0.07, 0, 0, 0.05); m.color(C.white).ball(-0.18, 0.05, 0.14, 0.055, 0.055, 0.03, 6, 4); m.color(RAIL.ink).ball(-0.19, 0.05, 0.17, 0.028, 0.028, 0.02, 6, 4); },
};

export function station(m, d, line, st, O, ground) {
  const col = C[st.col] || C.rose, side = st.side, H = PLAT.half;
  const F = frames(line, st.s - H, st.s + H, S(d, 2, 4, 11)), rail = F[0].y, top = PLAT.up;
  const P = (along, lat, up) => { const p = spot(line, st, along, lat, up); return [p[0] - O[0], p[1] - O[1], p[2] - O[2]]; };
  m.set({ gloss: 0, sparkle: 0, emissive: 0 });
  // ---- the platform: a stone wall under a tiled top with a bright safety stripe
  const depth = (k, lat) => { if (st.sea) return top - 0.75; const p = pt(F[k], side * lat, 0); return Math.min(top - 0.6, ground(p[0], p[2]) - rail - 0.4); };
  const sect = (list) => (side > 0 ? list : list.map(([lat, up, c]) => [-lat, up, c]).reverse());
  const A = PLAT.in, B = PLAT.out;
  sweep(m, F, (k) => sect([[A + 0.14, depth(k, A), RAIL.stoneLo], [A + 0.05, top - 0.24, RAIL.stone2], [A - 0.05, top - 0.2, mix(RAIL.stone, C.white, 0.4)], [A - 0.05, top, mix(RAIL.stone, C.white, 0.4)]]), O);
  sweep(m, F, sect([[A - 0.05, top, C.white], [A + 0.2, top, C.white]]), O);
  sweep(m, F, sect([[A + 0.2, top, RAIL.gold], [A + 0.38, top, RAIL.gold]]), O);
  sweep(m, F, (k) => { const tile = mix(col, RAIL.cream, k & 1 ? 0.72 : 0.6); return sect([[A + 0.38, top, tile], [B - 0.25, top, tile]]); }, O);
  sweep(m, F, (k) => sect([[B - 0.25, top, mix(col, C.white, 0.2)], [B + 0.06, top, mix(col, C.white, 0.2)], [B + 0.06, top - 0.2, RAIL.stone], [B, top - 0.25, RAIL.stone2], [B + (st.sea ? 0 : 0.14), depth(k, B), RAIL.stoneLo]]), O);
  if (st.sea) sweep(m, F, sect([[B, top - 0.75, RAIL.stoneLo], [A + 0.14, top - 0.75, RAIL.stoneLo]]), O);
  for (const [k, way] of [[0, -1], [F.length - 1, 1]]) cap(m, F[k], sect([[A + 0.14, depth(k, A), RAIL.stone2], [A, top - 0.01, RAIL.stone2], [B, top - 0.01, RAIL.stone2], [B + 0.1, depth(k, B), RAIL.stone2]]), way, O, RAIL.stone2);
  if (d === 0) for (let a = -H + 2; a < H; a += 4) { // little arches in the outer wall
    const f = frameAt(line, st.s + a); block(m, f, side * (B + 0.02) - 0.09, side * (B + 0.02) + 0.09, st.sea ? top - 0.7 : depth(Math.min(F.length - 1, Math.round((a + H) / 2)), B), top - 0.2, -0.28, 0.28, O, { topIn: 0.03, col: mix(RAIL.stone, C.white, 0.3) });
  }
  // ---- piers under a sea halt
  if (st.sea) for (const a of [-H + 3, -H / 3, H / 3, H - 3]) {
    const f = frameAt(line, st.s + a), c = pt(f, side * 4.1, 0), g = Math.max(-6, ground(c[0], c[2]) - 1) - O[1];
    m.push(c[0] - O[0], 0, c[2] - O[2], f.yaw); const y1 = rail + top - 0.75 - O[1];
    m.color(RAIL.stone2).lathe(0, g, 0, [[0, 1.0], [Math.max(0.4, 0.3 - O[1] - g), 0.9], [y1 - g - 0.6, 0.55], [y1 - g - 0.2, 0.85], [y1 - g, 0.9]], S(d, 12, 8, 5)); m.pop();
  }
  // ---- stairs, with a handrail on the far side
  const steps = stairs(line, st, ground);
  for (const q of steps) {
    if (d === 2 && q.rail % 3) continue;
    const tread = mix(col, RAIL.cream, q.rail & 1 ? 0.55 : 0.75), y = q.top - O[1], low = (st.sea ? q.top - 0.45 : q.ground - 0.4) - O[1];
    m.push(q.x - O[0], 0, q.z - O[2], q.ry);
    const k = d === 2 ? 3 : 1, hx = q.across ? q.hx * k : q.hx, hz = q.across ? q.hz : q.hz * k;
    m.color(st.sea ? RAIL.stone2 : RAIL.stone).box(0, low, 0, hx * 2, Math.max(0.1, y - low - 0.07), hz * 2);
    m.color(tread).box(0, y - 0.08, 0, hx * 2 + 0.06, 0.08, hz * 2 + 0.05);
    m.pop();
  }
  if (d < 2) { // golden rails beside the stairs
    const flights = st.sea ? [steps] : [-1, 1].map((w) => steps.filter((q) => Math.sign((q.x - frameAt(line, st.s).x) * frameAt(line, st.s).F[0] + (q.z - frameAt(line, st.s).z) * frameAt(line, st.s).F[2]) === w));
    for (const flight of flights) {
      if (flight.length < 2) continue;
      for (const edge of st.sea ? [-1, 1] : [1]) {
        const at = (q) => {
          const c = Math.cos(q.ry), sn = Math.sin(q.ry);
          if (q.across) return [q.x + sn * edge * (q.hz - 0.08) - O[0], q.top - O[1], q.z + c * edge * (q.hz - 0.08) - O[2]];
          return [q.x + c * side * (q.hx - 0.08) - O[0], q.top - O[1], q.z - sn * side * (q.hx - 0.08) - O[2]];
        };
        const line3 = flight.filter((_, k) => k % 4 === 0 || k === flight.length - 1).map((q) => { const p = at(q); return [p[0], p[1] + 0.9, p[2]]; });
        m.set({ gloss: 0.8 }).color(RAIL.gold).tube(line3, 0.055, S(d, 6, 4)); m.set({ gloss: 0 });
        for (let k = 0; k < flight.length; k += 4) { const p = at(flight[k]); m.color(C.white).cyl(p[0], p[1] - 0.05, p[2], 0.055, 0.95, S(d, 6, 4)); if (d === 0) m.color(RAIL.gold).ball(p[0], p[1] + 0.94, p[2], 0.09, 0.09, 0.09, 6, 4); }
      }
    }
  }
  // ---- railings on the sea side and the far end
  if (st.sea && d < 2) {
    const way = Math.sign(line.gap(st.s, st.cross)) || 1, open = (a) => Math.abs(a - way * (H - 1.6)) < 1.9;
    const posts = [];
    for (let a = -H + 0.3; a <= H - 0.2; a += 2.17) if (!open(a)) posts.push([a, B - 0.1]);
    for (let l = A + 1; l < B; l += 1.1) posts.push([-way * (H - 0.15), l]);
    for (const [a, l] of posts) { const p = P(a, l, top); m.color(C.white).cyl(p[0], p[1], p[2], 0.06, 0.9, S(d, 6, 4)); if (d === 0) m.color(col).ball(p[0], p[1] + 0.95, p[2], 0.1, 0.1, 0.1, 6, 4); }
    m.set({ gloss: 0.8 }).color(RAIL.gold);
    for (const [a0, a1] of [[-H + 0.3, way > 0 ? H - 3.5 : -H + 1.7 - 2], [way > 0 ? H + 2 : -H + 3.5, H - 0.3]]) if (a1 - a0 > 1) m.tube(Array.from({ length: 5 }, (_, k) => P(a0 + (a1 - a0) * k / 4, B - 0.1, top + 0.88)), 0.05, S(d, 6, 4));
    m.tube([P(-way * (H - 0.15), A + 0.9, top + 0.88), P(-way * (H - 0.15), B - 0.1, top + 0.88)], 0.05, S(d, 6, 4));
    m.set({ gloss: 0 });
  }
  canopy(m, d, line, st, O, col);
  furniture(m, d, line, st, O, col);
}

function canopy(m, d, line, st, O, col) {
  const R = PLAT.roof, top = PLAT.up + PLAT.roofUp, side = st.side;
  const P = (along, lat, up) => { const p = spot(line, st, along, lat, up); return [p[0] - O[0], p[1] - O[1], p[2] - O[2]]; };
  const sect = (list) => (side > 0 ? list : list.map(([lat, up, c]) => [-lat, up, c]).reverse());
  const stripes = S(d, 18, 10, 1), pale = mix(col, C.white, 0.75);
  for (let k = 0; k < stripes; k++) { // a soft curved roof in stripes
    const F = frames(line, st.s - R + (2 * R / stripes) * k, st.s - R + (2 * R / stripes) * (k + 1), 4), c = k & 1 ? pale : col;
    const curve = d < 2 ? [[2.15, top, c], [2.75, top + 0.42, c], [3.75, top + 0.62, mix(c, C.white, 0.2)], [4.75, top + 0.45, c], [5.55, top + 0.02, c]] : [[2.15, top, c], [3.75, top + 0.6, c], [5.55, top, c]];
    sweep(m, F, sect(curve), O, { smooth: true });
    sweep(m, F, sect([...curve].reverse().map(([l, u]) => [l, u - 0.09, mix(RAIL.cream, col, 0.12)])), O, { smooth: true }); // the ceiling
  }
  for (const [a, way] of [[-R, -1], [R, 1]]) cap(m, frameAt(line, st.s + a), sect([[2.15, top - 0.05, col], [2.75, top + 0.42, col], [3.75, top + 0.62, col], [4.75, top + 0.45, col], [5.55, top - 0.05, col]]), way, O, mix(col, C.white, 0.45));
  if (d < 2) for (const [lat, up] of [[2.15, top - 0.03], [5.55, top - 0.02]]) { // scallops along both eaves and a golden bead
    const n = S(d, 36, 18);
    for (let k = 0; k < n; k++) {
      const a = -R + (2 * R / n) * (k + 0.5), w = R / n;
      const pts = [P(a - w, lat, up), ...Array.from({ length: 4 }, (_, i) => P(a - w * Math.cos(((i + 1) / 5) * Math.PI), lat, up - w * 0.85 * Math.sin(((i + 1) / 5) * Math.PI))), P(a + w, lat, up)];
      m.col = k & 1 ? C.white : mix(col, C.white, 0.15);
      for (let i = 1; i < pts.length - 1; i++) m.tri3(pts[0], pts[i], pts[i + 1], true);
    }
    m.set({ gloss: 0.8 }).color(RAIL.gold).tube(Array.from({ length: 6 }, (_, i) => P(-R + 2 * R * i / 5, lat, up + 0.02)), 0.055, S(d, 6, 4)); m.set({ gloss: 0 });
  }
  for (const a of [-R + 1, -3, 3, R - 1]) { // posts with curled brackets
    const p = P(a, 4.85, PLAT.up);
    m.color(RAIL.navy2).lathe(p[0], p[1], p[2], [[0, 0.2], [0.25, 0.14], [0.4, 0.085], [PLAT.roofUp - 0.15, 0.07], [PLAT.roofUp, 0.13], [PLAT.roofUp + 0.45, 0.07]], S(d, 8, 6, 4));
    if (d < 2) m.color(RAIL.gold).tube([P(a, 4.8, PLAT.up + 2.35), P(a, 4.35, PLAT.up + 2.6), P(a, 3.9, PLAT.up + 3.15), P(a, 3.75, PLAT.up + PLAT.roofUp + 0.5)], 0.035, 4);
  }
  for (const a of [-6, 0, 6]) { // lanterns hanging under the roof
    const p = P(a, 3.7, top + 0.45);
    if (d < 2) m.color(RAIL.brass).tube([p, [p[0], p[1] - 0.45, p[2]]], 0.02, 3);
    m.color(RAIL.lamp, 1).ball(p[0], p[1] - 0.64, p[2], 0.18, 0.21, 0.18, S(d, 10, 6, 5), S(d, 7, 5, 4));
    m.color(RAIL.gold).lathe(p[0], p[1] - 0.46, p[2], [[0, 0.22], [0.08, 0.14], [0.14, 0.03]], S(d, 8, 5, 4));
  }
  if (d < 2) { m.color(RAIL.gold, 0.4); const p = P(0, 2.2, top + 0.34); m.push(p[0], p[1], p[2], faceTrack(line, st)); m.extrude(starOutline(0.34, 0.16), 0.08, 0, 0.1, 0.05); m.pop(); }
}

function furniture(m, d, line, st, O, col) {
  const up = PLAT.up, face = faceTrack(line, st);
  const at = (along, lat, f) => { const p = spot(line, st, along, lat, up); m.push(p[0] - O[0], p[1] - O[1], p[2] - O[2], face); f(); m.pop(); };
  // the sign: a round board in the station's colour with its own picture
  at(-13.5, 4.55, () => {
    for (const x of [-0.62, 0.62]) m.color(RAIL.navy2).lathe(x, 0, 0, [[0, 0.14], [0.2, 0.08], [2.05, 0.055]], S(d, 7, 5, 4));
    const n = S(d, 22, 14, 8), disc = Array.from({ length: n }, (_, k) => { const a = (k / n) * TAU; return [Math.cos(a) * 0.78, Math.sin(a) * 0.78]; });
    m.color(RAIL.gold).extrude(disc.map(([a, b]) => [a * 1.12, b * 1.12]), 0.1, 0, 2.35, -0.02);
    m.color(col).extrude(disc, 0.1, 0, 2.35, 0.03);
    m.color(mix(col, RAIL.deep, 0.35)).extrude(disc.map(([a, b]) => [a * 0.74, b * 0.74]), 0.06, 0, 2.35, 0.07);
    m.push(0, 2.35, 0.09, 0, 1.3); EMBLEM[st.id]?.(m, d); m.pop();
    if (d < 2) { m.color(RAIL.gold); m.tube([[-0.62, 1.95, 0], [0, 1.45, 0], [0.62, 1.95, 0]], 0.04, 4); m.color(C.white, 0.2).extrude(starOutline(0.18, 0.085), 0.08, 0, 3.38, 0); }
  });
  // the bell post: a lantern box with a big friendly button; the bell itself swings (game)
  at(12.5, 4.45, () => {
    m.color(RAIL.navy).lathe(0, 0, 0, [[0, 0.26], [0.18, 0.2], [0.28, 0.1], [2.3, 0.09], [2.4, 0.14]], S(d, 10, 7, 5));
    m.color(RAIL.gold).tube([[0, 2.3, 0], [0, 2.62, 0.18], [0, 2.6, 0.55], [0, 2.42, 0.62]], 0.045, S(d, 6, 4, 3));
    m.color(RAIL.cream); m.loft([{ p: [0, 0.95, 0.06], rx: 0.22, rz: 0.12 }, { p: [0, 1.42, 0.06], rx: 0.22, rz: 0.12 }, { p: [0, 1.5, 0.06], rx: 0.1, rz: 0.06 }], S(d, 10, 7, 5), { flat: true });
    m.color(C.rose, 0.55).ball(0, 1.2, 0.18, 0.13, 0.13, 0.07, S(d, 10, 7, 5), S(d, 6, 4, 4));
    if (d < 2) m.color(RAIL.gold, 0.3).extrude(heartOutline(0.07, 10), 0.03, 0, 1.2, 0.26);
  });
  if (d === 2) return;
  for (const [along, v] of [[-6, 0.1], [6.5, 0.6]]) at(along, 4.55, () => PROPS.bench.build(m, d, v));
  at(17.5, 4.3, () => { // somebody's luggage
    for (const [x, y, w, h, c] of [[0, 0, 1.0, 0.45, C.peach], [0.05, 0.45, 0.75, 0.38, col], [-0.02, 0.83, 0.45, 0.3, C.butter]]) {
      m.color(c).loft([{ p: [x, y, 0], rx: w / 2 - 0.04, rz: 0.24 }, { p: [x, y + 0.05, 0], rx: w / 2, rz: 0.28 }, { p: [x, y + h - 0.05, 0], rx: w / 2, rz: 0.28 }, { p: [x, y + h, 0], rx: w / 2 - 0.05, rz: 0.23 }], 8, { flat: true, wave: (_, t) => [1 / (Math.abs(Math.cos(t)) ** 6 + Math.abs(Math.sin(t)) ** 6) ** (1 / 6)] });
      if (d === 0) m.color(RAIL.wood2).box(x - w * 0.22, y, 0, 0.07, h + 0.015, 0.59).box(x + w * 0.22, y, 0, 0.07, h + 0.015, 0.59);
    }
  });
  for (const along of [-20.5, 20.5]) at(along, 4.6, () => { // tubs of flowers
    m.color(col).lathe(0, 0, 0, [[0, 0.34], [0.06, 0.42], [0.55, 0.52], [0.66, 0.56], [0.68, 0.42]], S(d, 12, 8));
    m.color(RAIL.grassLo).ball(0, 0.78, 0, 0.46, 0.26, 0.46, S(d, 10, 7), 5);
    for (let k = 0; k < S(d, 9, 4); k++) { const a = k * 2.4, r = k ? 0.3 : 0; bloom(m, [Math.cos(a) * r, 1.02 - r * 0.25, Math.sin(a) * r], [Math.cos(a) * r, 0.9, Math.sin(a) * r], 0.15, [C.rose, C.butter, C.lilac, C.white, C.peach][k % 5], RAIL.gold); }
  });
  if (st.id === 'meadow' || st.id === 'frost') at(st.id === 'meadow' ? -2 : 9.5, 4.35, () => cocoaCart(m, d, col));
}

function cocoaCart(m, d, col) {
  m.color(RAIL.wood).loft([{ p: [0, 0.45, 0], rx: 0.82, rz: 0.4 }, { p: [0, 0.55, 0], rx: 0.9, rz: 0.46 }, { p: [0, 1.05, 0], rx: 0.9, rz: 0.46 }], S(d, 16, 10), { flat: true, wave: (_, t) => [1 / (Math.abs(Math.cos(t)) ** 5 + Math.abs(Math.sin(t)) ** 5) ** 0.2] });
  m.color(RAIL.cream).box(0, 1.04, 0, 1.95, 0.08, 1.02);
  for (const x of [-0.6, 0.6]) for (const z of [-0.5, 0.5]) { m.color(RAIL.deep).torus(x, 0.3, z, 0.24, 0.055, S(d, 14, 9), S(d, 6, 4), 0, TAU, 'z'); m.color(RAIL.gold).ball(x, 0.3, z, 0.07, 0.07, 0.07, 6, 4); if (d === 0) for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI; m.tube([[x - Math.cos(a) * 0.22, 0.3 - Math.sin(a) * 0.22, z], [x + Math.cos(a) * 0.22, 0.3 + Math.sin(a) * 0.22, z]], 0.02, 3); } }
  m.set({ gloss: 1 }).color(RAIL.brass).lathe(-0.45, 1.1, 0, [[0, 0.24], [0.06, 0.28], [0.45, 0.28], [0.56, 0.18], [0.6, 0.06], [0.7, 0.07]], S(d, 14, 9)); m.set({ gloss: 0 });
  for (let k = 0; k < 4; k++) { const x = 0.1 + (k % 2) * 0.34, z = -0.2 + Math.floor(k / 2) * 0.36, c = [C.rose, C.sky, C.mint, C.lilac][k]; m.color(c).cyl(x, 1.12, z, 0.1, 0.18, S(d, 10, 7), 0.12); m.color(RAIL.wood2).ball(x, 1.3, z, 0.1, 0.025, 0.1, 7, 4); m.color(C.white).ball(x + 0.03, 1.33, z, 0.045, 0.035, 0.045, 5, 4); if (d === 0) m.color(c).torus(x + 0.13, 1.21, z, 0.06, 0.018, 8, 4, -1.6, 1.6, 'z'); }
  for (const x of [-0.88, 0.88]) m.color(C.white).cyl(x, 1.05, -0.4, 0.035, 1.25, 5);
  const n = S(d, 7, 5);
  for (let k = 0; k < n; k++) { const x0 = -1.05 + (2.1 / n) * k, x1 = x0 + 2.1 / n; m.color(k & 1 ? C.white : col); m.quad([x0, 2.2, 0.55], [x1, 2.2, 0.55], [x1, 2.5, -0.45], [x0, 2.5, -0.45], true); m.tri3([x0, 2.2, 0.55], [(x0 + x1) / 2, 2.0, 0.56], [x1, 2.2, 0.55], true); }
}

/** boxes to walk on and posts to bump into, in world coordinates */
export function stationSolids(line, st, ground) {
  const out = [], H = PLAT.half, f0 = frameAt(line, st.s), rail = f0.y, top = rail + PLAT.up;
  for (let i = 0; i < 11; i++) {
    const a = -H + (2 * H / 11) * (i + 0.5), f = frameAt(line, st.s + a), p = pt(f, st.side * (PLAT.in + PLAT.out) / 2, 0);
    out.push({ x: p[0], z: p[2], ry: f.yaw, hx: (PLAT.out - PLAT.in) / 2, hz: H / 11 + 0.1, y0: st.sea ? top - 0.75 : -5, y1: top, platform: st.sea ? 1 : 0 });
  }
  for (const q of stairs(line, st, ground)) out.push({ x: q.x, z: q.z, ry: q.ry, hx: q.hx, hz: q.hz + 0.02, y0: st.sea ? (q.top < 3 ? -5 : q.top - 0.5) : -5, y1: q.top, platform: 1 });
  const post = (along, lat, r, tall) => { const p = spot(line, st, along, lat); out.push({ x: p[0], z: p[2], r, ry: 0, hx: 0, hz: 0, y0: top - 0.1, y1: top + tall, platform: 0 }); };
  for (const a of [-PLAT.roof + 1, -3, 3, PLAT.roof - 1]) post(a, 4.85, 0.12, 3.2);
  post(-14.12, 4.55, 0.1, 2); post(-12.88, 4.55, 0.1, 2); post(12.5, 4.45, 0.16, 2.4);
  for (const a of [-6, 6.5]) { const p = spot(line, st, a, 4.6), f = frameAt(line, st.s + a); out.push({ x: p[0], z: p[2], ry: f.yaw, hx: 0.35, hz: 1.0, y0: top - 0.1, y1: top + 0.55, platform: 0 }); }
  if (st.sea) { // a railing along the back and the far end stops a stroll into the sea, not a jump
    const way = Math.sign(line.gap(st.s, st.cross)) || 1, gap = way * (H - 1.6);
    for (const [a0, a1] of [[-H, gap - 1.5], [gap + 1.5, H]]) if (a1 - a0 > 0.5) for (let k = 0, n = Math.ceil((a1 - a0) / 4); k < n; k++) {
      const a = a0 + (a1 - a0) * (k + 0.5) / n, p = spot(line, st, a, PLAT.out), f = frameAt(line, st.s + a);
      out.push({ x: p[0], z: p[2], ry: f.yaw, hx: 0.1, hz: (a1 - a0) / n / 2, y0: top - 0.1, y1: top + 0.85, platform: 0 });
    }
    const p = spot(line, st, -way * H, (PLAT.in + PLAT.out) / 2), f = frameAt(line, st.s - way * H);
    out.push({ x: p[0], z: p[2], ry: f.yaw, hx: (PLAT.out - PLAT.in) / 2, hz: 0.1, y0: top - 0.1, y1: top + 0.85, platform: 0 });
  }
  return out;
}
