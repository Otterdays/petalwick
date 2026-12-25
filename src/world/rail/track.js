// Ballast, sleepers and rails for a stretch of line. The rail's running face is at height 0 of the frame.
import { mix, RAIL, C } from '../../brand.js';
import { frames, frameAt, sweep, block, dome } from './shapes.js';

export const GAUGE = 1.5, SLEEPER_EVERY = 0.8;
export const BED = { rail: 0.16, sleeper: -0.3, crown: -0.27, foot: -0.58, top: 1.42, base: 1.78 }; // heights under the running face, and half widths

const hash = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

/** the shaped rail: foot, web and head, with a bright running face */
const RAILS = (at) => [[at - 0.085, -0.16, RAIL.steel], [at - 0.028, -0.085, RAIL.steel], [at - 0.052, -0.03, RAIL.steel], [at - 0.036, 0, RAIL.steelHi], [at + 0.036, 0, RAIL.steelHi], [at + 0.052, -0.03, RAIL.steel], [at + 0.028, -0.085, RAIL.steel], [at + 0.085, -0.16, RAIL.steel]];
const RAILS1 = (at) => [[at - 0.07, -0.16, RAIL.steel], [at - 0.05, 0, RAIL.steelHi], [at + 0.05, 0, RAIL.steelHi], [at + 0.07, -0.16, RAIL.steel]];

/** the multiples of step that lie in [s0, s1): sleepers and such keep their places across segment joins */
export const every = (s0, s1, step, off = 0) => { const out = []; for (let k = Math.ceil((s0 - off) / step - 1e-6); k * step + off < s1 - 1e-6; k++) out.push([k * step + off, k]); return out; };

export function track(m, d, line, s0, s1, O) {
  m.set({ gloss: 0, sparkle: 0, emissive: 0 });
  // the bed: a flat crown with sloping shoulders, mottled so it reads as stones
  const F = frames(line, s0, s1, d === 0 ? 2 : d === 1 ? 3 : 6);
  const bed = (k) => {
    const h = hash(Math.round(F[k].s * 3.7)), top = d < 2 ? mix(RAIL.gravel, RAIL.gravel2, h * 0.8) : mix(RAIL.gravel2, RAIL.sleeper, 0.25);
    return [[-BED.base, BED.foot, mix(RAIL.gravel2, RAIL.stoneLo, h * 0.5)], [-BED.top, BED.crown, top], [BED.top, BED.crown, top], [BED.base, BED.foot, mix(RAIL.gravel2, RAIL.stoneLo, h * 0.5)]];
  };
  sweep(m, F, bed, O);
  if (d === 2) return;
  for (const [s, k] of every(s0, s1, d === 0 ? SLEEPER_EVERY : SLEEPER_EVERY * 2)) {
    const f = frameAt(line, s), col = k & 1 ? RAIL.sleeper : RAIL.sleeper2;
    if (d === 1) { block(m, f, -1.25, 1.25, BED.sleeper, -0.16, -0.17, 0.17, O, { faces: 't', col }); continue; }
    block(m, f, -1.27, 1.27, BED.sleeper, -0.155, -0.15, 0.15, O, { topIn: 0.035, col });
    for (const at of [-GAUGE / 2, GAUGE / 2]) block(m, f, at - 0.15, at + 0.15, -0.16, -0.135, -0.075, 0.075, O, { topIn: 0.02, faces: 't', col: RAIL.ink }); // the chair the rail sits in
  }
  if (d === 0) for (const [s, k] of every(s0, s1, 0.9, 0.4)) { // loose stones on the shoulders
    const h = hash(k * 1.7), side = k & 1 ? 1 : -1, f = frameAt(line, s), at = (1.5 + h * 0.2) * side;
    const y = BED.crown - (Math.abs(at) - BED.top) / (BED.base - BED.top) * (BED.crown - BED.foot);
    m.col = h > 0.5 ? RAIL.stone : RAIL.gravel;
    dome(m, f.x + f.L[0] * at - O[0], f.y + y - 0.03 - O[1], f.z + f.L[2] * at - O[2], 0.09 + h * 0.06, 0.07, 0.09 + hash(k) * 0.05, 4, m.col, mix(m.col, C.white, 0.3), h * 6);
  }
  const R = frames(line, s0, s1, d === 0 ? 2 : 4);
  m.set({ gloss: d === 0 ? 0.9 : 0.4 });
  for (const at of [-GAUGE / 2, GAUGE / 2]) sweep(m, R, d === 0 ? RAILS(at) : RAILS1(at), O, { smooth: d === 0 });
  m.set({ gloss: 0 });
}
