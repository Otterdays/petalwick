// The Moonpetal Observatory: ten crystal pillars round an open hall with the orrery in it, a balcony you can
// walk up to, a drum of glowing windows and three crystal spires. The dome and telescope on top turn, so
// they are a rigged mesh (moon-meshes.js). Everything here is in the prop's own space: front = +z, floor = 0.
import { PROPS, scallops, windowPane } from '../props.js';
import { OBS, RAMP, RAMP_STEP } from './moon-sites.js';
import { TAU, S, mix, light, deep, rev, shard, starGem, PEARL, SILVER, LILAC, VIOLET, INDIGO, NIGHT, MINT, GOLD, BUTTER, BLUSH, AQUA, ORCHID, MOONGLOW } from './moon-kit.js';

const H = OBS.balcony, RISE = H / RAMP.steps;
const N = RAMP.steps + RAMP.landing;
const at = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];
export const RAMP_STEPS = Array.from({ length: N }, (_, k) => {
  const a = RAMP.a0 + (k + 0.5) * RAMP_STEP, [x, z] = at(a, RAMP.r);
  return { k, a, x, z, ry: a + Math.PI / 2, hx: RAMP.half, hz: RAMP.r * RAMP_STEP / 2 + 0.07, top: Math.min(H, (k + 1) * RISE) };
});
const under = (top) => (top < 2.2 ? -1.5 : top - 0.45);
/** the gap in the balcony rail where the ramp arrives, in angles from the front */
export const GAP = [RAMP.a0 + (RAMP.steps - 3) * RAMP_STEP, RAMP.a0 + N * RAMP_STEP];
const inGap = (a) => { const q = ((a - GAP[0]) % TAU + TAU) % TAU; return q < GAP[1] - GAP[0]; };
const railed = (q) => q.top > 1.4 && q.top < H - 1.1;                  // the inner rail: not where the ramp meets the balcony
const SPIRES = [[-0.75, 10.5, AQUA], [-1.65, 8.5, ORCHID], [-2.45, 12.5, PEARL]].map(([a, h, col]) => ({ a, h, col, x: at(a, 13.9)[0], z: at(a, 13.9)[1] }));
const PIL = Array.from({ length: OBS.pillars }, (_, k) => { const a = ((k + 0.5) / OBS.pillars) * TAU, [x, z] = at(a, OBS.pillarR); return { k, a, x, z }; });

const solids = [
  { x: 0, z: 0, r: 10.9, y0: -2, y1: OBS.floor, platform: 1 },
  ...PIL.map((p) => ({ x: p.x, z: p.z, r: 0.66, y0: 0, y1: H - 0.6 })),
  { x: 0, z: 0, r: 6.3, y0: H - 0.45, y1: H, platform: 1 },
  ...Array.from({ length: 20 }, (_, k) => { const a = (k / 20) * TAU, [x, z] = at(a, 8.7); return { x, z, ry: a, hx: 1.82, hz: 2.5, y0: H - 0.45, y1: H, platform: 1 }; }),
  ...Array.from({ length: 36 }, (_, k) => { const a = (k / 36) * TAU, [x, z] = at(a, 11.15); return { a, x, z, ry: a, hx: 1.0, hz: 0.14, y0: H - 0.45, y1: H + 0.95 }; }).filter((q) => !inGap(q.a - 0.09) && !inGap(q.a + 0.09)),
  { x: 0, z: 0, r: OBS.drumR, y0: H, y1: H + 12 },
  ...RAMP_STEPS.map((q) => ({ x: q.x, z: q.z, ry: q.ry, hx: q.hx, hz: q.hz, y0: under(q.top), y1: q.top, platform: 1 })),
  ...RAMP_STEPS.flatMap((q) => [1, -1].filter((side) => side > 0 || railed(q)).map((side) => { const [x, z] = at(q.a, RAMP.r + side * (RAMP.half + 0.12)); return { x, z, ry: q.ry, hx: 0.12, hz: q.hz, y0: under(q.top), y1: q.top + 0.9 }; })),
  (() => { const a = GAP[1] + 0.012, [x, z] = at(a, RAMP.r + 0.12); return { x, z, ry: a + Math.PI / 2, hx: RAMP.half + 0.1, hz: 0.12, y0: H - 0.45, y1: H + 0.9 }; })(),
  ...SPIRES.map((s) => ({ x: s.x, z: s.z, r: 1.15, y0: -2, y1: s.h * 0.6 })),
];

function pillar(m, d, p) {
  m.push(p.x, 0, p.z, p.a);
  if (d === 2) { m.color(PEARL); rev(m, 0, 0, [[0, 0.7], [0.9, 0.45], [6, 0.42], [7.35, 0.65]], 6); m.pop(); return; }
  const g = S(d, 14, 8, 6);
  m.color(VIOLET); rev(m, 0, 0, [[0.45, 0.86], [0.68, 0.84], [0.76, 0.68, LILAC], [0.95, 0.62, PEARL]], g);
  m.color(PEARL); rev(m, 0, 0, [[0.9, 0.56], [2.4, 0.53], [4.2, 0.48], [6.0, 0.42]], S(d, 28, 10, 6), d === 0 ? (_, th) => [1 + 0.07 * Math.cos(th * 9)] : null);
  m.color(LILAC); rev(m, 0, 0, [[5.95, 0.45], [6.2, 0.66, PEARL], [6.38, 0.63, PEARL], [6.6, 0.8, LILAC], [7.36, 0.66, SILVER]], g);
  if (d === 0) { m.set({ gloss: 1 }).color(GOLD, 0.15); m.torus(0, 2.0, 0, 0.55, 0.07, 12, 4, 0, TAU, 'y'); m.torus(0, 5.9, 0, 0.46, 0.08, 12, 4, 0, TAU, 'y'); m.set({ gloss: 0 }); }
  // a moon lantern on the outer face
  m.color(GOLD, 0.2).tube([[0, 6.35, 0.5], [0, 6.45, 0.95], [0, 6.2, 1.05]], 0.05, 4);
  m.color(MOONGLOW, 0.95).ball(0, 5.9, 1.05, 0.26, 0.32, 0.26, S(d, 8, 5, 5), S(d, 6, 4, 4));
  if (d === 0) m.color(VIOLET).ball(0, 6.22, 1.05, 0.17, 0.07, 0.17, 8, 4);
  m.pop();
}
/** a pointed arch from one capital to the next, with a little crystal drop at the top */
function arch(m, d, a, b) {
  const pts = Array.from({ length: S(d, 13, 7, 4) }, (_, k, n = S(d, 13, 7, 4)) => { const t = k / (n - 1); return [a.x + (b.x - a.x) * t, 5.85 + 1.25 * (1 - Math.pow(Math.abs(2 * t - 1), 1.7)), a.z + (b.z - a.z) * t]; });
  m.color(PEARL).tube(pts, 0.2, S(d, 7, 5, 4));
  if (d > 1) return;
  if (d === 0) { m.color(GOLD, 0.15).tube(pts.map(([x, y, z]) => [x * 1.02, y - 0.3, z * 1.02]), 0.06, 4); }
  const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
  m.color(GOLD, 0.15).tube([[x, 7.05, z], [x, 6.3, z]], 0.025, 3);
  if (d === 0) { m.set({ gloss: 1, sparkle: 0.6 }); shard(m, [x, 5.75, z], [0, 1, 0], 0.6, 0.17, 4, AQUA); shard(m, [x, 5.8, z], [0, -1, 0], 0.35, 0.17, 4, AQUA); m.set({ gloss: 0, sparkle: 0 }); }
  else m.color(AQUA, 0.6).ball(x, 6.0, z, 0.16, 0.3, 0.16, 5, 4);
}

function ramp(m, d) {
  const group = S(d, 1, 2, 5);
  for (let k = 0; k < N; k += group) {
    const list = RAMP_STEPS.slice(k, k + group), q = list[list.length >> 1], top = list[list.length - 1].top, lo = top < 2.2 ? -0.4 : top - 0.38 - (group - 1) * RISE;
    m.color((k / group) & 1 ? light(LILAC, 0.45) : PEARL);
    m.push(q.x, 0, q.z, q.ry);
    const hz = q.hz * list.length, hx = q.hx;
    m.box(0, lo, 0, hx * 2, top - lo, hz * 2);
    m.color(VIOLET).quad([-hx, lo, -hz], [hx, lo, -hz], [hx, lo, hz], [-hx, lo, hz]);
    if (d === 0) { m.set({ gloss: 1 }).color(GOLD, 0.2).tube([[-hx, top - 0.03, -hz + 0.04], [hx, top - 0.03, -hz + 0.04]], 0.05, 4); m.set({ gloss: 0 }); }
    m.pop();
  }
  // slender crystal stilts under the high part
  for (let k = 9; k < N; k += 5) {
    const q = RAMP_STEPS[k], h = q.top - 0.38;
    m.color(SILVER).cyl(q.x, -0.4, q.z, 0.22, h + 0.4, S(d, 8, 5, 4), 0.14);
    if (d < 2) { m.color(VIOLET).ball(q.x, 0.05, q.z, 0.45, 0.22, 0.45, S(d, 8, 6, 5), 4); m.color(AQUA, 0.6).ball(q.x, h - 0.35, q.z, 0.22, 0.3, 0.22, S(d, 8, 6, 4), S(d, 6, 4, 3)); }
  }
  if (d > 1) return;
  for (const side of [1, -1]) {
    const run = RAMP_STEPS.filter((q) => (side > 0 ? true : railed(q)));
    if (d && side < 0) continue;
    const p = (q) => { const [x, z] = at(q.a, RAMP.r + side * (RAMP.half + 0.05)); return [x, q.top + 0.9, z]; };
    const line = run.filter((_, k) => k % S(d, 3, 6) === 0 || k === run.length - 1).map(p);
    m.set({ gloss: 1 }).color(GOLD, 0.15).tube(line, 0.085, S(d, 5, 3)); m.set({ gloss: 0 });
    for (let k = 0; k < run.length; k += 3) {
      const [x, y, z] = p(run[k]);
      m.color(PEARL).cyl(x, y - 1.0, z, 0.07, 1.0, S(d, 5, 3));
      if (d === 0) { const gem = (k / 3) & 1; m.color(gem ? BLUSH : AQUA, 0.5).ball(x, y + 0.14, z, 0.15, 0.17, 0.15, 7, 5); }
    }
  }
  // the end of the landing
  const a = GAP[1], e = (r) => { const [x, z] = at(a, r); return [x, H + 0.9, z]; };
  m.set({ gloss: 1 }).color(GOLD, 0.15).tube([e(RAMP.r - RAMP.half), e(RAMP.r + RAMP.half)], 0.085, 5); m.set({ gloss: 0 });
  for (const r of [RAMP.r - RAMP.half, RAMP.r, RAMP.r + RAMP.half]) { const [x, y, z] = e(r); m.color(PEARL).cyl(x, H - 0.05, z, 0.07, 0.95, 5); }
}

function spire(m, d, s) {
  m.push(s.x, 0, s.z, s.a);
  m.set({ gloss: 0.9, sparkle: d < 2 ? 0.7 : 0 });
  if (d < 2) { m.color(VIOLET).ball(0, 0, 0, 1.6, 0.8, 1.6, S(d, 12, 8, 6), S(d, 7, 5, 4), (cp) => (cp > 0 ? mix(VIOLET, PEARL, cp * 0.4) : deep(VIOLET, -cp * 0.2))); }
  m.color(s.col, 0.38); shard(m, [0, -0.2, 0], [0, 1, 0.07], s.h, 0.95, S(d, 6, 5, 4), s.col);
  if (d < 2) { shard(m, [-0.7, -0.1, 0.1], [-0.28, 1, 0.1], s.h * 0.5, 0.55, 6, mix(s.col, LILAC, 0.4)); shard(m, [0.75, -0.1, 0.3], [0.34, 1, 0.16], s.h * 0.38, 0.45, 6, mix(s.col, AQUA, 0.4)); shard(m, [0.1, -0.1, -0.75], [0, 1, -0.36], s.h * 0.3, 0.4, 5, s.col); }
  m.set({ gloss: 0, sparkle: 0 });
  if (d < 2) { m.set({ gloss: 1 }); starGem(m, 0, s.h + 0.4, s.h * 0.07, 0.55, BUTTER, 0.2, 0.9); m.set({ gloss: 0 }); }
  m.pop();
}

PROPS.moonobservatory = {
  shadows: [{ x: 0, z: 0, r: 10.6, h: 9, k: 0.32, solid: 1 }, ...SPIRES.map((s) => ({ x: s.x, z: s.z, r: 1.4, h: s.h * 0.7, k: 0.4 }))],
  solids,
  build(m, d) {
    const seg = S(d, 60, 32, 14);
    // the plinth: two soft steps and a pale floor
    m.color(VIOLET); rev(m, 0, 0, [[-1.4, 11.4], [0, 11.4], [0.14, 11.32, PEARL], [0.22, 11.02, PEARL], [0.25, 10.86, LILAC], [0.43, 10.84, LILAC], [0.5, 10.62, PEARL], [0.5, 0.05, SILVER]], seg);
    m.ao = null;
    if (d < 2) {
      m.set({ gloss: 1 }).color(GOLD, 0.2);
      for (const r of [10.0, 7.2, 3.4]) m.torus(0, 0.49, 0, r, 0.07, S(d, 60, 30), 4, 0, TAU, 'y');
      m.set({ gloss: 0 });
      const n = 12;                                          // a twelve-pointed star in the floor
      for (let k = 0; k < n; k++) {
        const a = (k / n) * TAU, p = (t, r) => { const [x, z] = at(t, r); return [x, 0.53, z]; };
        m.color(k & 1 ? LILAC : mix(VIOLET, LILAC, 0.4)).tri3(p(a, 7.0), p(a - Math.PI / n, 3.5), p(a, 3.5));
        m.tri3(p(a, 7.0), p(a, 3.5), p(a + Math.PI / n, 3.5));
      }
      if (d === 0) for (let k = 0; k < 12; k++) { const [x, z] = at((k / 12) * TAU + 0.13, 8.9 + (k % 3) * 0.5); m.color(k % 3 ? AQUA : BUTTER, 0.85).ball(x, 0.5, z, 0.14, 0.05, 0.14, 6, 4); }
    }
    for (const p of PIL) pillar(m, d, p);
    if (d < 2) for (const p of PIL) arch(m, d, p, PIL[(p.k + 1) % PIL.length]);
    // the balcony: a night sky underneath, a walkway on top
    m.color(NIGHT); rev(m, 0, 0, [[7.32, 0.05], [7.32, 5.2, mix(NIGHT, INDIGO, 0.5)], [7.32, 10.62, INDIGO]], seg);
    m.color(SILVER); rev(m, 0, 0, [[7.32, 10.6], [7.44, 11.12, PEARL], [7.62, 11.3, LILAC], [7.9, 11.26, LILAC], [8.0, 11.04, PEARL], [8.0, 6.0, SILVER], [8.0, 0.05, SILVER]], seg);
    if (d < 2) {
      for (let k = 0; k < S(d, 52, 16); k++) { // stars painted under the balcony
        const [x, z] = at(k * 2.4, 1.4 + 8.4 * Math.sqrt((k + 0.5) / S(d, 52, 16))), r = 0.16 + (k % 4) * 0.06;
        m.color(k % 5 ? MOONGLOW : AQUA, 1).quad([x - r, 7.3, z], [x, 7.3, z - r], [x + r, 7.3, z], [x, 7.3, z + r]);
      }
      if (d === 0) scallops(m, 11.14, 7.38, 52, 0.31, LILAC, PEARL, 1);
      m.set({ gloss: 1 }).color(GOLD, 0.2).torus(0, 7.99, 0, 8.7, 0.08, S(d, 60, 30), 4, 0, TAU, 'y'); m.set({ gloss: 0 });
      // the parapet: posts, a gold rail, a gap where you come up
      const a0 = GAP[1], span = TAU - (GAP[1] - GAP[0]);
      m.set({ gloss: 1 }).color(GOLD, 0.15);
      m.torus(0, 8.9, 0, 11.1, 0.1, S(d, 56, 30), S(d, 6, 4), a0 - Math.PI / 2, a0 + span - Math.PI / 2, 'y');
      m.set({ gloss: 0 });
      const posts = S(d, 30, 15);
      for (let k = 0; k <= posts; k++) {
        const [x, z] = at(a0 + (k / posts) * span, 11.1);
        m.color(PEARL); rev(m, x, z, [[7.95, 0.13], [8.2, 0.09], [8.7, 0.08], [8.9, 0.13]], S(d, 5, 3));
        if (d === 0 && k % 4 === 0) { m.color(k % 8 ? AQUA : BLUSH, 0.7).ball(x, 9.16, z, 0.17, 0.2, 0.17, 8, 6); }
      }
    }
    // the drum, its windows and the ledge the dome turns on
    m.color(VIOLET); rev(m, 0, 0, [[8.0, 6.3], [8.3, 6.26], [8.42, 6.0, PEARL], [10.85, 5.9, PEARL], [11.02, 6.34, LILAC], [11.42, 6.56, LILAC], [11.62, 6.34, PEARL], [11.66, 4.6, SILVER], [11.7, 0.05, INDIGO]], seg);
    if (d < 2) {
      for (let k = 0; k < 10; k++) { m.push(0, 0, 0, (k / 10) * TAU); windowPane(m, 0, 9.55, 5.9, 1.25, 1.7, d); m.pop(); }
      m.set({ gloss: 1 }).color(GOLD, 0.2).torus(0, 8.42, 0, 6.05, 0.1, S(d, 48, 24), 4, 0, TAU, 'y'); m.torus(0, 10.85, 0, 5.98, 0.1, S(d, 48, 24), 4, 0, TAU, 'y'); m.set({ gloss: 0 });
      if (d === 0) scallops(m, 6.5, 11.05, 34, 0.24, PEARL, BLUSH, 1);
      for (let k = 0; k < 10; k++) { const a = ((k + 0.5) / 10) * TAU, [x, z] = at(a, 6.06); m.color(LILAC); rev(m, x, z, [[8.4, 0.24], [10.6, 0.18], [10.95, 0.3]], S(d, 8, 5)); if (d === 0) { m.push(x, 0, z, a); starGem(m, 0, 10.2, 0.24, 0.24, BUTTER, 0.1, 0.8); m.pop(); } }
    } else {
      m.color(MOONGLOW, 0.8); for (let k = 0; k < 6; k++) { m.push(0, 0, 0, (k / 6) * TAU); m.quad([-0.6, 8.9, 5.99], [0.6, 8.9, 5.99], [0.6, 10.4, 5.99], [-0.6, 10.4, 5.99]); m.pop(); }
    }
    ramp(m, d);
    for (const s of SPIRES) spire(m, d, s);
  },
};

// ---------------------------------------------------------------- the orrery's stand, in the middle of the hall
PROPS.moonorrery = {
  shadows: [{ x: 0, z: 0, r: 2.4, h: 1 }],
  solids: [{ x: 0, z: 0, r: 2.45, y0: -0.5, y1: 0.3, platform: 1 }, { x: 0, z: 0, r: 1.55, y0: -0.5, y1: 0.55, platform: 1 }, { x: 0, z: 0, r: 0.62, y0: 0, y1: 6.2 }],
  build(m, d) {
    const g = S(d, 36, 20, 10); m.ao = null;
    m.color(VIOLET); rev(m, 0, 0, [[-0.05, 2.55], [0.22, 2.52], [0.31, 2.34, PEARL], [0.33, 1.66, PEARL], [0.5, 1.58, LILAC], [0.55, 1.42, PEARL], [0.56, 0.05, SILVER]], g);
    m.set({ gloss: 1 });
    m.color(GOLD, 0.12); rev(m, 0, 0, [[0.54, 0.75], [0.8, 0.5], [1.0, 0.3, BUTTER], [2.3, 0.24, BUTTER], [2.5, 0.4], [2.72, 0.22, BUTTER], [4.7, 0.16], [4.95, 0.34], [5.05, 0.01, BUTTER]], S(d, 16, 10, 6));
    if (d < 2) {
      m.color(GOLD, 0.2); m.torus(0, 0.33, 0, 2.08, 0.05, S(d, 40, 22), 4, 0, TAU, 'y');
      for (const [y, r] of [[3.0, 0.3], [3.4, 0.28], [3.8, 0.26], [4.2, 0.24], [4.6, 0.22]]) m.torus(0, y, 0, r, 0.05, S(d, 14, 9), 4, 0, TAU, 'y');
      m.set({ gloss: 1, sparkle: 0.5 });
      for (let k = 0; k < 12; k++) { const [x, z] = at((k / 12) * TAU, 2.08); m.color([BLUSH, BUTTER, MINT, AQUA, LILAC, ORCHID][k % 6], 0.55).ball(x, 0.4, z, 0.14, 0.12, 0.14, S(d, 8, 5), S(d, 6, 4)); }
    }
    m.set({ gloss: 0, sparkle: 0 });
  },
};
