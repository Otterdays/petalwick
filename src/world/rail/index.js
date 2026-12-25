// The railway, built from routes.js: heights, what holds each stretch up, stations, crossings, and the trees that
// make room. layoutRail(world, star) is called once, last, by World.layout(). The ground never changes.
import { LINES } from './routes.js';
import { Line } from './line.js';
import { PROPS } from '../props.js';
import { frameAt, pt } from './shapes.js';
import { track } from './track.js';
import { mound, ledge, earthSolids } from './earth.js';
import { viaduct, viaductSolids, snowArch, snowArchSolids, crossing, crossingSolids, CROSS } from './works.js';
import { station, stationSolids, stairs, spot, PLAT } from './stations.js';

export * from './routes.js';
/** what must stay empty round the rail: half the width, and from how far below to how far above the running face */
export const ENVELOPE = { half: 1.75, low: -0.1, high: 5.2 };
export const PEAK = { x: 122, z: -98 };
const PLANTS = new Set(['blossom', 'swirl', 'bush', 'pine', 'palm', 'rock', 'crystal', 'shell', 'glowshroom', 'bigshroom', 'sunflower']);
export const MAX_CUT = 70;
export const GRADE = 0.068; // the steepest the rail climbs: a storybook engine does not mind

/** the lines as last built: { id, line, stations, crossings, arches, segments, cut } */
export const BUILT = [];
const SEGS = [], STOPS = [], ARCHES = [], CROSSINGS = [];

const dryRoad = (world, x, z) => world.height(x, z) > 0.6 && Math.hypot(x, z) < 205 && Math.hypot(x - 122, z + 98) > 70; // a way on the island itself, clear of the mountain's climb: cross it on the level

/** lowest rail allowed at a place: a little above the land, high over the sea and higher still over a causeway */
function floorFor(world, line) {
  return (x, z, i) => {
    const yaw = line.yaw[i]; let g = -99, path = 99;
    for (const o of [-2.4, 0, 2.4]) { const px = x + Math.cos(yaw) * o, pz = z - Math.sin(yaw) * o; g = Math.max(g, world.height(px, pz)); path = Math.min(path, world.T.pathDist(px, pz), world.T.roadDist(px, pz)); }
    let low = g < -1.5 ? 4.8 : Math.max(g, 0) + 1.3;
    if (path < 4.5) low = dryRoad(world, x, z) ? Math.max(g, 0) + 0.55 : Math.max(low, Math.max(g, 0) + 6.6);
    return low;
  };
}

/** the s of every place the line passes over a causeway or a road */
function crossingsOf(world, line) {
  const out = [];
  for (let i = 0; i < line.n; i++) {
    const d = Math.min(world.T.pathDist(line.X[i], line.Z[i]), world.T.roadDist(line.X[i], line.Z[i])); if (d > 1.6) continue;
    const last = out[out.length - 1], s = i * line.ds;
    if (last && s - last.to < 6) { last.to = s; if (d < last.d) Object.assign(last, { d, s }); } else out.push({ s, d, from: s, to: s });
  }
  return out.map((c) => c.s);
}

function buildLine(world, def) {
  const line = new Line(def.points), ground = (x, z) => world.height(x, z), ways = crossingsOf(world, line);
  const stations = def.stations.map((q) => {
    let s = line.nearest(q.at[0], q.at[1], 40).s, cross = null;
    if (q.sea && ways.length) { // a sea halt stands just beside its causeway, on the side the data points to
      cross = ways.reduce((a, b) => (Math.abs(line.gap(s, b)) < Math.abs(line.gap(s, a)) ? b : a));
      s = line.wrap(cross + (Math.sign(line.gap(cross, s)) || 1) * 27);
    }
    const f = frameAt(line, s), inward = -(f.x * f.L[0] + f.z * f.L[2]) > 0 ? 1 : -1;
    return { ...q, s, cross, side: q.side === 'in' ? inward : -inward, line: def.id };
  });
  // on the island a road is crossed on the level: the rail dips to meet it, and eases away again
  const crossings = def.crossings.map((c) => ({ s: line.nearest(c.at[0], c.at[1], 30).s, half: CROSS.half }));
  for (const s of ways) { const p = line.at(s); if (dryRoad(world, p.x, p.z)) crossings.push({ s, half: 4.4, road: true }); }
  const dips = crossings.filter((c) => c.road).map((c) => { const p = line.at(c.s); return { s: c.s, half: c.half, y: world.height(p.x, p.z) + 0.55 }; });
  line.setHeights(floorFor(world, line), { levels: stations.map((q) => ({ from: q.s - PLAT.half - 2, to: q.s + PLAT.half + 2 })), dips, grade: GRADE,
    hard: (x, z, i) => { const yaw = line.yaw[i]; let g = 0; for (const o of [-2.2, -1, 0, 1, 2.2]) g = Math.max(g, world.height(x + Math.cos(yaw) * o, z - Math.sin(yaw) * o)); return g > 0 ? g + 0.5 : 0; } });
  for (const st of stations) { const f = frameAt(line, st.s); st.x = f.x; st.z = f.z; st.y = f.y; st.yaw = f.yaw; }
  return { id: def.id, def, line, stations, crossings, ways, ground, arches: [], segments: [], cut: [] };
}

/** what holds up each metre of the line */
function kinds(world, R) {
  const { line } = R, n = line.n;
  const kind = Array.from({ length: n }, (_, i) => {
    const x = line.X[i], z = line.Z[i], y = line.Y[i], yaw = line.yaw[i]; let low = 99, high = -99;
    for (const o of [-2.2, 0, 2.2]) { const h = world.height(x + Math.cos(yaw) * o, z - Math.sin(yaw) * o); low = Math.min(low, h); high = Math.max(high, h); }
    if (R.stations.some((q) => q.sea && Math.abs(line.gap(q.s, i * line.ds)) < PLAT.half + 3)) return 'deck';
    if (Math.min(world.T.pathDist(x, z), world.T.roadDist(x, z)) < 6 && !dryRoad(world, x, z)) return 'deck';
    if (low < 0.25 || y - high > 4.2) return 'deck';
    return Math.hypot(x - PEAK.x, z - PEAK.z) < 66 && y - low > 1.5 ? 'ledge' : 'mound';
  });
  // no stubs: a run shorter than 9 m joins its neighbours (a viaduct wins over land)
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < n; i++) {
    if (kind[i] === kind[(i + n - 1) % n]) continue;
    let k = 0; while (k < n && kind[(i + k) % n] === kind[i]) k++;
    if (k < 9) { const before = kind[(i + n - 1) % n], after = kind[(i + k) % n], to = before === 'deck' || after === 'deck' || kind[i] === 'deck' ? 'deck' : before; for (let j = 0; j < k; j++) kind[(i + j) % n] = to; }
  }
  return kind;
}

function segments(world, R) {
  const { line } = R, n = line.n, ds = line.ds, kind = kinds(world, R);
  let start = 0; while (start < n && kind[start] === kind[(start + n - 1) % n]) start++;
  const runs = [];
  for (let k = 0; k < n;) { const i = (start + k) % n; let len = 1; while (k + len < n && kind[(start + k + len) % n] === kind[i]) len++; runs.push({ kind: kind[i], s0: i * ds, s1: i * ds + len * ds }); k += len; }
  const near = (s, list, within) => list.some((c) => Math.abs(line.gap(c, s)) < within);
  const out = [];
  for (const [r, run] of runs.entries()) {
    const prev = runs[(r + runs.length - 1) % runs.length].kind, next = runs[(r + 1) % runs.length].kind, len = run.s1 - run.s0;
    let cuts;
    if (run.kind === 'deck') { // piers about every 11.5 m, but never near a causeway: there one wide arch spans it
      const m = Math.max(1, Math.round(len / 11.5));
      cuts = Array.from({ length: m + 1 }, (_, k) => run.s0 + (len * k) / m);
      for (const c of R.ways) {
        const at = run.s0 + line.ahead(run.s0, c); if (at > run.s1 + 7 && at < line.len) continue;
        cuts = cuts.filter((s, k) => k === 0 || k === cuts.length - 1 || Math.abs(line.gap(c, s)) > 11);
        for (const s of [at - 7.6, at + 7.6]) if (s > run.s0 + 2.5 && s < run.s1 - 2.5) cuts.push(s);
      }
      cuts.sort((a, b) => a - b);
    } else { const m = Math.max(1, Math.ceil(len / 12)); cuts = Array.from({ length: m + 1 }, (_, k) => run.s0 + (len * k) / m); }
    for (let k = 0; k < cuts.length - 1; k++) out.push({ kind: run.kind, s0: cuts[k], s1: cuts[k + 1], open0: k === 0 && prev !== run.kind, open1: k === cuts.length - 2 && next !== run.kind });
  }
  let decks = 0, mounds = 0;
  for (const g of out) {
    const mid = frameAt(line, (g.s0 + g.s1) / 2);
    g.line = line; g.ground = R.ground; g.x = mid.x; g.y = mid.y; g.z = mid.z; g.R = R;
    g.snowy = Math.hypot(mid.x - PEAK.x, mid.z - PEAK.z) < 66;
    if (g.kind === 'deck') {
      const base = (s) => { const f = frameAt(line, s); return Math.max(-4, world.height(f.x, f.z) - 0.6); };
      g.base = base(g.s0); g.endPier = g.open1; if (g.endPier) g.base1 = base(g.s1);
      decks++; g.lamp = decks % 2 === 0 && !near((g.s0 + g.s1) / 2, R.stations.map((q) => q.s), PLAT.half + 8) ? (decks % 4 ? 1 : -1) : 0;
      const st = R.stations.find((q) => Math.abs(line.gap(q.s, (g.s0 + g.s1) / 2)) < PLAT.half + 4); if (st) g.noRail = st.side;
    } else {
      mounds++; if (mounds % 4 === 1) g.drain = mounds & 2 ? 1 : -1;
      if (mounds % 9 === 4 && !near(g.s0, R.stations.map((q) => q.s), 40)) g.mile = mounds & 1 ? 1 : -1;
      // nothing grows where a platform, its stairs or a crossing's steps stand
      g.clear = [...R.stations.map((q) => ({ s: q.s, half: PLAT.half + 11, side: q.side })), ...R.crossings.flatMap((c) => [-1, 1].map((side) => ({ s: c.s, half: c.half + 0.7, side })))];
    }
  }
  return out;
}

function clearPlants(world, R) {
  const { line } = R, keep = [];
  for (const st of R.stations) {
    for (let a = -PLAT.half - 2; a <= PLAT.half + 2; a += 4) for (const lat of [3, 5.5, 7]) keep.push(spot(line, st, a, lat));
    for (const q of stairs(line, st, R.ground)) keep.push([q.x, 0, q.z]);
  }
  for (const c of R.crossings) for (const side of [-1, 1]) for (const lat of [3, 5]) keep.push(pt(frameAt(line, c.s), side * lat, 0));
  const found = [];
  for (const p of world.props) {
    if (!PLANTS.has(p.type)) continue;
    const big = p.type === 'bigshroom' ? 2.4 : p.type === 'palm' || p.type === 'blossom' ? 0.8 : 0;
    const near = line.nearest(p.x, p.z, 8 + big);
    let d = near && near.y - p.y < 11 && p.y - near.y < 6 ? near.d - big : 99;
    for (const [x, , z] of keep) if (Math.abs(x - p.x) < 4 && Math.abs(z - p.z) < 4) d = Math.min(d, Math.hypot(x - p.x, z - p.z));
    if (d < (p.type === 'sunflower' ? 3 : 4.6)) found.push([d, p]);
  }
  found.sort((a, b) => a[0] - b[0]);
  const gone = new Set(found.slice(0, MAX_CUT).map(([, p]) => p));
  if (!gone.size) return;
  const solidAt = [];
  for (const p of gone) { const c = Math.cos(p.ry), sn = Math.sin(p.ry); for (const q of PROPS[p.type].solidsFor?.(p.v) ?? PROPS[p.type].solids) solidAt.push([p.x + (q.x * c + q.z * sn) * p.s, p.z + (-q.x * sn + q.z * c) * p.s]); }
  const lost = (s) => solidAt.some(([x, z]) => Math.abs(s.x - x) < 1e-6 && Math.abs(s.z - z) < 1e-6);
  world.props = world.props.filter((p) => !gone.has(p));
  world.solids = world.solids.filter((s) => !lost(s));
  for (const cell of world.hash) for (let k = cell.length - 1; k >= 0; k--) if (lost(cell[k])) cell.splice(k, 1);
  R.cut = [...gone];
}

/** put one of our props with its own solids (world coordinates) and ground shadows */
function place(world, type, index, at, solids, shadows, item) {
  item.local = solids.map((q) => ({ ...q, x: q.x - at.x, z: q.z - at.z, y0: q.y0 - at.y, y1: q.y1 - at.y, bounce: 0, soft: type === 'railbed' || type === 'railcross' ? 1 : 0 }));
  const p = world.put(type, at.x, at.z, { y: at.y, v: index });
  p.shadows = shadows;
  return p;
}

export function layoutRail(world, star) {
  BUILT.length = 0; SEGS.length = 0; STOPS.length = 0; ARCHES.length = 0; CROSSINGS.length = 0;
  for (const def of LINES) {
    const R = buildLine(world, def), { line, ground } = R;
    R.segments = segments(world, R);
    clearPlants(world, R);
    for (const g of R.segments) {
      const shade = [];
      if (g.kind !== 'deck') for (let s = g.s0 + 1.5; s < g.s1; s += 3) { const f = frameAt(line, s); shade.push({ x: f.x, z: f.z, r: 3.2, h: 1.2, k: 0.05, solid: 1 }); }
      const solids = g.kind === 'deck' ? viaductSolids(line, g) : earthSolids(line, g, ground);
      place(world, 'railbed', SEGS.push(g) - 1, g, solids, shade, g);
    }
    for (const st of R.stations) {
      const f = frameAt(line, st.s), item = { st, R };
      place(world, 'railstation', STOPS.push(item) - 1, f, stationSolids(line, st, ground), st.sea ? [] : [-18, -6, 6, 18].map((a) => { const p = spot(line, st, a, 3.6); return { x: p[0], z: p[2], r: 3.4, h: 2.6, k: 0.35, solid: 1 }; }), item);
      for (const a of [-19.5, 9.8]) { const p = spot(line, st, a, 4.95); world.put('lamp', p[0], p[2], { y: p[1] }); }
    }
    for (const c of R.crossings) {
      const f = frameAt(line, c.s), item = { s: c.s, R };
      c.x = f.x; c.y = f.y; c.z = f.z; c.yaw = f.yaw;
      item.half = c.half;
      place(world, 'railcross', CROSSINGS.push(item) - 1, f, crossingSolids(line, c.s, ground, c.half), [], item);
    }
    const frost = R.stations.find((q) => q.id === 'frost');
    if (frost) for (const a of [-52, -43, -34, 34, 43, 52]) {
      const s = line.wrap(frost.s + a), f = frameAt(line, s), item = { s, R, k: ARCHES.length };
      R.arches.push(s);
      place(world, 'railarch', ARCHES.push(item) - 1, f, snowArchSolids(line, s), [], item);
    }
    BUILT.push(R);
  }
}

// ---------------------------------------------------------------- the props (v is the number of the piece)
const build = (list, f) => (m, d, v) => { const g = list[v | 0]; if (!g) return; m.ao = null; m.glow = 0; f(m, d, g); };
const solidsFor = (list) => (v) => list[v | 0]?.local || [];

PROPS.railbed = {
  shadows: [], solids: [], solidsFor: solidsFor(SEGS),
  build: build(SEGS, (m, d, g) => {
    const O = [g.x, g.y, g.z];
    if (g.kind === 'deck') viaduct(m, d, g.line, g, O); else if (g.kind === 'ledge') ledge(m, d, g.line, g, O, g.ground); else mound(m, d, g.line, g, O, g.ground);
    track(m, d, g.line, g.s0, g.s1, O);
  }),
};
PROPS.railstation = { shadows: [], solids: [], solidsFor: solidsFor(STOPS), build: build(STOPS, (m, d, g) => station(m, d, g.R.line, g.st, [g.st.x, g.st.y, g.st.z], g.R.ground)) };
PROPS.railcross = { shadows: [], solids: [], solidsFor: solidsFor(CROSSINGS), build: build(CROSSINGS, (m, d, g) => { const f = frameAt(g.R.line, g.s); crossing(m, d, g.R.line, g.s, [f.x, f.y, f.z], g.R.ground, g.half); }) };
PROPS.railarch = { shadows: [], solids: [], solidsFor: solidsFor(ARCHES), build: build(ARCHES, (m, d, g) => { const f = frameAt(g.R.line, g.s); snowArch(m, d, g.R.line, g.s, [f.x, f.y, f.z], g.k); }) };
