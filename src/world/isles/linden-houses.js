// Five half-timbered houses, no two alike: a tall front gable, a long house with dormers, a jettied house with an
// oriel window, a house with a round turret and a stepped gable. v picks the paint.
// Local space: +z is the street front.
import { TAU } from '../../core/math.js';
import { hex, mix, C } from '../../brand.js';
import { heartOutline } from '../../gfx/meshbuilder.js';
import { W, CREAM, GOLD, TIMBER, WOOD, STONE, STONE2, STONE3, LEAF, IRON, GLOW, S, pale, deep, pick, rect, bar, fan, arch, gem, block, roof, roofSolids, pane, door, lantern, flowerBox, skirt } from './linden-kit.js';

const WALLS = ['#FFDCE3', '#DCF0E1', '#FFEBBE', '#E7DBFA', '#D8EBFB', '#FFDDC6'].map(hex);
const ROOFS = ['#E8768C', '#54AEA7', '#8C76CC', '#EE876F', '#689BD4', '#B76499'].map(hex);
const SHUT = ['#57ACA2', '#E5758C', '#7596D8', '#53A483', '#E99455', '#9576CC'].map(hex);
const BOX = [C.rose, C.butter, C.lilac, C.peach, C.blush, C.sky];
const paint = (v, off) => { const i = Math.min(5, Math.floor(v * 6)); return { wall: WALLS[i], roof: ROOFS[(i + off) % 6], shut: SHUT[(i + off * 5) % 6], bloom: BOX[(i + off * 2) % 6] }; };

/** timbers on one face, `half` wide each way from the middle, at depth z: rails, posts and corner braces */
export function frame(m, d, half, y0, y1, z, posts, braces = true) {
  if (d > 1) return;
  const t = 0.17, a = z + 0.02;
  m.color(TIMBER);
  rect(m, -half + 0.12, y0, half - 0.12, y0 + t, a);
  rect(m, -half + 0.12, y1 - t, half - 0.12, y1, a);
  for (const x of [-half + 0.2, half - 0.2, ...posts]) rect(m, x - t / 2, y0, x + t / 2, y1, a + 0.008);
  if (d === 0 && braces) for (const s of [-1, 1]) {
    const x0 = s * (half - 0.28), x1 = s * Math.max(Math.abs(posts.find((p) => Math.sign(p) === s) ?? half - 1.1) + 0.1, 0.1);
    bar(m, x0, y0 + 0.2, x1, y1 - 0.2, 0.13, a + 0.014);
  }
}
/** run a drawing on the four faces of a w x dd body: f(half width of that face, its depth, which) */
export function faces(m, w, dd, f) {
  for (let k = 0; k < 4; k++) { m.push(0, 0, 0, (k * TAU) / 4); f(k & 1 ? dd / 2 : w / 2, k & 1 ? w / 2 : dd / 2, k); m.pop(); }
}
function body(m, d, w, dd, h, wall) {
  m.color(STONE2); block(m, 0, -0.9, 0, w + 0.24, 1.4, dd + 0.24, 0.3, S(d, 2, 1, 0));
  m.color(wall); block(m, 0, 0.45, 0, w, h - 0.45, dd, 0.14, S(d, 2, 1, 0), { top: false });
}
function chimney(m, d, x, y, z, col) {
  if (d === 2) { m.color(col); m.box(x, y, z, 0.6, 1.7, 0.6); return; }
  m.color(mix(col, STONE, 0.45)); block(m, x, y, z, 0.62, 1.6, 0.62, 0.1, S(d, 1, 0));
  m.color(STONE3); block(m, x, y + 1.55, z, 0.84, 0.18, 0.84, 0.12, S(d, 1, 0));
  if (d === 0) { m.color(col); m.cyl(x, y + 1.7, z, 0.17, 0.34, 6, 0.13); }
}
function doorLamp(m, d, x, y, z) {
  if (d > 1) return;
  if (d === 0) m.color(IRON).tube([[x, y + 0.1, z], [x, y + 0.24, z + 0.22], [x, y + 0.05, z + 0.34]], 0.03, 3);
  lantern(m, d, x, y + 0.06, z + 0.34, 0.17, GLOW);
}
const houseShadow = (r, h) => [{ x: 0, z: 0, r, h, solid: 1 }];
const bodySolid = (w, dd, h, o = {}) => ({ x: 0, z: 0, hx: w / 2, hz: dd / 2, y0: -1, y1: h, ...o });

// ---------------------------------------------------------------- A: a tall front gable
export const lindengable = {
  shadows: houseShadow(3.9, 8), lamp: 2.2,
  solids: [bodySolid(5.6, 5.4, 4.7), ...roofSolids(5.6, 5.4, 4.7, 4.3)],
  build(m, d, v) {
    m.glow *= 0.45; // lamplight, not a glare
    const p = paint(v, 0), w = 5.6, dd = 5.4, h = 4.7;
    body(m, d, w, dd, h, p.wall);
    faces(m, w, dd, (half, z, k) => {
      frame(m, d, half, 0.5, 2.55, z, k === 0 ? [-0.25] : [0], k !== 0);
      frame(m, d, half, 2.55, h, z, [0]);
      if (d < 2) { m.color(TIMBER); rect(m, -half, 2.42, half, 2.66, z + 0.045); }
    });
    roof(m, d, { w, len: dd, y: h, rise: 4.3, col: p.roof, wall: p.wall, over: 0.55 });
    door(m, d, -1.35, dd / 2 + 0.02, 1.3, 2.25, p.shut);
    pane(m, d, 1.3, 0.95, dd / 2 + 0.02, 1.3, 1.15, { shutter: p.shut, box: p.bloom });
    for (const x of [-1.3, 1.3]) pane(m, d, x, 3.05, dd / 2 + 0.03, 0.9, 1.15, { shutter: p.shut, box: p.bloom, round: true });
    pane(m, d, 0, 5.3, dd / 2 + 0.01, 1.05, 1.25, { round: true, box: p.bloom });
    if (d < 2) {
      frame(m, d, 1.9, 4.7, 5.05, dd / 2 + 0.005, [], false);
      m.color(TIMBER); bar(m, -2.3, 4.95, -0.75, 6.9, 0.15, dd / 2 + 0.03); bar(m, 2.3, 4.95, 0.75, 6.9, 0.15, dd / 2 + 0.03); bar(m, -1.1, 7.0, 1.1, 7.0, 0.15, dd / 2 + 0.035);
      m.color(C.rose, 0.3); fan(m, heartOutline(0.3, S(d, 14, 8)), 0, 7.55, dd / 2 + 0.04);
      m.push(0, 0, 0, Math.PI);
      for (const x of [-1.3, 1.3]) pane(m, d, x, 3.05, dd / 2 + 0.03, 0.9, 1.05, { shutter: p.shut });
      pane(m, d, 0, 0.95, dd / 2 + 0.02, 1.4, 1.1, { box: p.bloom });
      pane(m, d, 0, 5.3, dd / 2 + 0.01, 0.9, 1.0, { round: true });
      m.pop();
      for (const s of [-1, 1]) { m.push(0, 0, 0, s * TAU / 4); pane(m, d, -1.1, 3.05, w / 2 + 0.02, 0.85, 1.05, { shutter: p.shut }); pane(m, d, 1.1, 1.0, w / 2 + 0.02, 0.85, 1.05, { shutter: p.shut,  }); m.pop(); }
      m.set({ gloss: 1 }).color(GOLD, 0.3); gem(m, 0, h + 4.62, dd / 2 + 0.3, 0.14, 0.34, 0.14); m.set({ gloss: 0 });
    }
    chimney(m, d, 1.5, h + 1.3, -1.3, p.roof);
    doorLamp(m, d, -0.42, 2.0, dd / 2);
    skirt(m, d, 0.2, -0.1, w / 2 + 0.25, dd / 2 + 0.25, 14, v);
  },
};

// ---------------------------------------------------------------- B: a long low house with two dormers
function dormer(m, d, x, z0, y0, p) {
  const w = 1.5, h = 1.15, back = 1.7;
  m.color(p.wall); block(m, x, y0 - 0.5, z0 - back / 2, w, h + 0.5, back, 0.08, S(d, 1, 0, 0), { top: false });
  m.push(x, 0, z0 - back / 2); roof(m, d, { w, len: back, y: y0 + h, rise: 0.95, over: 0.24, gover: 0.2, col: p.roof, wall: p.wall, ridge: d === 0 }); m.pop();
  pane(m, d, x, y0 + 0.1, z0 + 0.01, 0.78, 0.92, { round: true, box: p.bloom });
}
export const lindendormer = {
  shadows: houseShadow(4.4, 7), lamp: 2.2,
  solids: [bodySolid(7.2, 5.0, 4.1), ...roofSolids(5.0, 7.2, 4.1, 3.8, { ry: Math.PI / 2 })],
  build(m, d, v) {
    m.glow *= 0.45; // lamplight, not a glare
    const p = paint(v, 1), w = 7.2, dd = 5.0, h = 4.1;
    body(m, d, w, dd, h, p.wall);
    faces(m, w, dd, (half, z, k) => {
      frame(m, d, half, 0.5, 2.35, z, k & 1 ? [0] : [-1.0, 1.0], k !== 0);
      frame(m, d, half, 2.35, h, z, k & 1 ? [0] : [-1.0, 1.0], true);
    });
    m.push(0, 0, 0, TAU / 4); roof(m, d, { w: dd, len: w, y: h, rise: 3.8, col: p.roof, wall: p.wall, cuts: 2 }); m.pop();
    door(m, d, 0, dd / 2 + 0.02, 1.35, 2.2, p.shut);
    for (const x of [-2.3, 2.3]) {
      pane(m, d, x, 0.85, dd / 2 + 0.02, 1.15, 1.05, { shutter: p.shut, box: p.bloom });
      pane(m, d, x, 2.7, dd / 2 + 0.03, 0.95, 0.95, { shutter: p.shut, box: p.bloom });
    }
    pane(m, d, 0, 2.75, dd / 2 + 0.03, 0.8, 0.85, { round: true });
    for (const x of [-1.75, 1.75]) dormer(m, d, x, 2.42, 4.62, p);
    if (d < 2) {
      m.push(0, 0, 0, Math.PI); for (const x of [-2.3, 0, 2.3]) pane(m, d, x, 1.0, dd / 2 + 0.02, 0.9, 1.0, {  }); for (const x of [-2.3, 2.3]) pane(m, d, x, 2.75, dd / 2 + 0.03, 0.85, 0.85, {}); m.pop();
      for (const s of [-1, 1]) { m.push(0, 0, 0, s * TAU / 4); pane(m, d, 0, 2.9, w / 2 + 0.02, 0.95, 1.05, { round: true, shutter: p.shut }); pane(m, d, 0, 4.9, w / 2 + 0.02, 0.7, 0.8, { round: true }); m.pop(); }
    }
    for (const s of [-1, 1]) chimney(m, d, s * 2.9, h + 1.9, -0.6, p.roof);
    doorLamp(m, d, 0.95, 1.95, dd / 2);
    skirt(m, d, 0, 0, w / 2 + 0.25, dd / 2 + 0.25, 18, v);
  },
};

// ---------------------------------------------------------------- C: jettied, with an oriel window
export const lindenoriel = {
  shadows: houseShadow(4.1, 8), lamp: 2.2,
  solids: [bodySolid(5.2, 4.6, 2.7), bodySolid(6.0, 5.5, 5.2, { y0: 2.6 }), ...roofSolids(6.0, 5.5, 5.2, 3.7)],
  build(m, d, v) {
    m.glow *= 0.45; // lamplight, not a glare
    const p = paint(v, 2), w = 5.2, dd = 4.6, W2 = 6.0, D2 = 5.5, mid = 2.7, h = 5.2;
    body(m, d, w, dd, mid, mix(p.wall, STONE3, 0.55));
    m.color(p.wall); block(m, 0, mid, 0, W2, h - mid, D2, 0.14, S(d, 2, 1, 0), { top: false, under: true });
    if (d < 2) {
      m.color(TIMBER); block(m, 0, mid - 0.06, 0, W2 + 0.1, 0.22, D2 + 0.1, 0.14, 1, { top: true });
      if (d === 0) for (const s of [-1, 1]) for (const x of [-2.5, -0.9, 0.9, 2.5]) { // carved corbels under the jetty
        m.color(TIMBER); const z = s * (dd / 2);
        m.tube([[x, mid - 0.62, z], [x, mid - 0.34, z + s * 0.14], [x, mid - 0.1, z + s * 0.42]], 0.1, 5, 0.15);
      }
    }
    faces(m, W2, D2, (half, z, k) => frame(m, d, half, mid + 0.14, h, z, k === 0 ? [-1.25, 1.25] : [0]));
    if (d < 2) faces(m, w, dd, (half, z, k) => { if (k) { m.color(TIMBER); rect(m, -half + 0.1, 0.5, -half + 0.26, mid, z + 0.02); rect(m, half - 0.26, 0.5, half - 0.1, mid, z + 0.02); } });
    roof(m, d, { w: W2, len: D2, y: h, rise: 3.7, col: p.roof, wall: p.wall, over: 0.5 });
    door(m, d, -1.4, dd / 2 + 0.02, 1.25, 2.15, p.shut);
    pane(m, d, 0.95, 0.8, dd / 2 + 0.02, 1.8, 1.2, { box: p.bloom });
    // the oriel: three faces of window under a little pointed hat
    const z0 = D2 / 2, seg = 1.0, push = 0.72;
    const face = (ax, az, bx, bz, draw) => { m.push((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(-(bz - az), bx - ax)); draw(Math.hypot(bx - ax, bz - az)); m.pop(); };
    const pts = [[-1.3, z0 - 0.05], [-seg * 0.6, z0 + push], [seg * 0.6, z0 + push], [1.3, z0 - 0.05]];
    for (let k = 0; k < 3; k++) face(...pts[k], ...pts[k + 1], (L) => {
      m.color(p.wall); rect(m, -L / 2, 3.0, L / 2, 4.95, 0);
      pane(m, d, 0, 3.4, 0, L * 0.62, 1.2, { cross: true });
      if (d < 2) { m.color(TIMBER); rect(m, -L / 2, 2.98, L / 2, 3.16, 0.03); rect(m, -L / 2, 4.82, L / 2, 4.98, 0.03); rect(m, -L / 2, 3.0, -L / 2 + 0.11, 4.95, 0.035); rect(m, L / 2 - 0.11, 3.0, L / 2, 4.95, 0.035); }
    });
    // floor and cap of the bay
    m.color(deep(p.roof, 0.15));
    m.quad([pts[0][0], 3.0, pts[0][1]], [pts[3][0], 3.0, pts[3][1]], [pts[2][0], 3.0, pts[2][1]], [pts[1][0], 3.0, pts[1][1]]);
    m.color(p.roof); const tip = [0, 6.35, z0 + 0.1];
    for (let k = 0; k < 3; k++) m.tri3([pts[k][0] * 1.14, 4.95, pts[k][1] + (k === 1 ? 0.14 : 0.04)], [pts[k + 1][0] * 1.14, 4.95, pts[k + 1][1] + (k === 1 ? 0.14 : 0.04)], tip);
    if (d < 2) {
      m.color(TIMBER).tube([[0, 2.25, z0 - 0.45], [0, 2.7, z0 + 0.1], [0, 3.0, z0 + 0.55]], 0.14, 5, 0.3);
      m.color(GOLD, 0.3); gem(m, 0, 6.45, z0 + 0.1, 0.11, 0.24, 0.11);
      flowerBox(m, 0, 3.22, z0 + push - 0.02, 1.3, p.bloom, d);
      pane(m, d, 0, 6.1, D2 / 2 + 0.01, 0.8, 0.9, { round: true });
      for (const s of [-1, 1]) { pane(m, d, s * 2.2, 3.4, D2 / 2 + 0.03, 0.72, 1.15, { shutter: null, box: p.bloom }); }
      m.push(0, 0, 0, Math.PI); for (const x of [-1.5, 1.5]) pane(m, d, x, 3.4, D2 / 2 + 0.02, 0.95, 1.15, { shutter: p.shut,  }); pane(m, d, 0, 0.9, dd / 2 + 0.02, 1.2, 1.1, {}); pane(m, d, 0, 6.0, D2 / 2 + 0.01, 0.75, 0.85, { round: true }); m.pop();
      for (const s of [-1, 1]) { m.push(0, 0, 0, s * TAU / 4); pane(m, d, -1.2, 3.4, W2 / 2 + 0.02, 0.85, 1.15, { shutter: p.shut }); pane(m, d, 1.2, 3.4, W2 / 2 + 0.02, 0.85, 1.15, { shutter: p.shut }); pane(m, d, 0, 0.9, w / 2 + 0.02, 1.0, 1.05, {  }); m.pop(); }
    }
    chimney(m, d, -1.7, h + 1.25, -1.2, p.roof);
    doorLamp(m, d, -0.48, 1.9, dd / 2);
    skirt(m, d, 0, 0, w / 2 + 0.3, dd / 2 + 0.3, 14, v);
  },
};

// ---------------------------------------------------------------- D: a house with a round turret
const TR = 1.45;
export const lindenturret = {
  shadows: houseShadow(4.2, 9), lamp: 2.2,
  solids: [bodySolid(5.4, 4.8, 4.1), { x: 2.6, z: 2.2, r: TR, y0: -1, y1: 6.5 }, ...roofSolids(4.8, 5.4, 4.1, 3.5, { ry: Math.PI / 2 })],
  build(m, d, v) {
    m.glow *= 0.45; // lamplight, not a glare
    const p = paint(v, 3), w = 5.4, dd = 4.8, h = 4.1, g = S(d, 24, 10, 6);
    body(m, d, w, dd, h, p.wall);
    faces(m, w, dd, (half, z, k) => { frame(m, d, half, 0.5, 2.35, z, k & 1 ? [0] : [-0.2], k !== 0); frame(m, d, half, 2.35, h, z, [0]); });
    m.push(0, 0, 0, TAU / 4); roof(m, d, { w: dd, len: w, y: h, rise: 3.5, col: p.roof, wall: p.wall }); m.pop();
    // the turret
    m.color(STONE2).lathe(2.6, -0.9, 2.2, [[0, TR + 0.14], [1.4, TR + 0.1]], g, { capB: false });
    m.color(pale(p.wall, 0.4)).lathe(2.6, 0.45, 2.2, [[0, TR], [5.55, TR - 0.04]], g, { capB: false });
    if (d < 2) for (const y of [2.45, 4.35, 5.85]) m.color(TIMBER).lathe(2.6, y, 2.2, [[0, TR - 0.02], [0.02, TR + 0.08], [0.2, TR + 0.08], [0.22, TR - 0.02]], g, { capB: false });
    m.color(deep(p.roof, 0.25)).lathe(2.6, 6.0, 2.2, [[0, TR - 0.05], [0.12, TR + 0.5]], g, { capB: false });
    m.color(p.roof).lathe(2.6, 6.12, 2.2, [[0, TR + 0.5], [0.2, TR + 0.34], [1.1, TR * 0.72], [2.3, TR * 0.34], [3.7, 0.04]], g, { capB: false });
    m.set({ gloss: 1 }).color(GOLD, 0.3).ball(2.6, 9.95, 2.2, 0.2, 0.2, 0.2, S(d, 8, 5, 5), S(d, 6, 4, 4)); m.set({ gloss: 0 });
    if (d < 2) {
      m.color(IRON); m.cyl(2.6, 10.05, 2.2, 0.035, 0.8, 4);
      m.set({ sway: 0.5 }).color(p.shut).tri3([2.62, 10.85, 2.2], [2.62, 10.4, 2.2], [3.55, 10.6, 2.2], true); m.set({ sway: 0 });
      for (const [a, y] of [[0.25, 3.0], [1.35, 3.0], [0.8, 4.75], [-0.3, 4.75], [1.9, 4.75], [0.8, 1.0]]) { m.push(2.6, 0, 2.2, a); pane(m, d, 0, y, TR - 0.02, 0.62, 0.95, { round: true, box: y === 3.0 ? p.bloom : null }); m.pop(); }
    }
    door(m, d, -1.3, dd / 2 + 0.02, 1.3, 2.2, p.shut);
    pane(m, d, -1.3, 2.75, dd / 2 + 0.03, 1.0, 1.0, { shutter: p.shut, box: p.bloom });
    pane(m, d, 0.45, 2.75, dd / 2 + 0.03, 0.62, 1.0, { box: p.bloom });
    pane(m, d, 0.45, 0.9, dd / 2 + 0.02, 0.72, 1.05, { box: p.bloom });
    if (d < 2) {
      m.push(0, 0, 0, Math.PI); for (const x of [-1.4, 1.4]) { pane(m, d, x, 0.95, dd / 2 + 0.02, 0.95, 1.05, { shutter: p.shut,  }); pane(m, d, x, 2.8, dd / 2 + 0.03, 0.95, 0.95, { shutter: p.shut }); } m.pop();
      for (const s of [-1, 1]) { m.push(0, 0, 0, s * TAU / 4); pane(m, d, s > 0 ? 0.6 : -0.6, 2.8, w / 2 + 0.02, 0.9, 1.0, { shutter: p.shut,  }); pane(m, d, 0, 4.75, w / 2 + 0.02, 0.75, 0.85, { round: true }); m.pop(); }
    }
    chimney(m, d, -1.8, h + 1.4, -0.9, p.roof);
    doorLamp(m, d, -0.35, 1.95, dd / 2);
    skirt(m, d, -0.6, 0, w / 2 - 0.2, dd / 2 + 0.3, 12, v);
  },
};

// ---------------------------------------------------------------- E: a narrow house with a stepped gable
const STEPS = [[4.9, 4.8, 0.85], [3.9, 5.65, 0.85], [2.9, 6.5, 0.85], [1.9, 7.35, 0.85], [0.95, 8.2, 0.8]]; // width, foot, height
export const lindenstep = {
  shadows: houseShadow(3.8, 8), lamp: 2.2,
  solids: [bodySolid(4.8, 6.0, 4.8), { x: 0, z: 2.8, hx: 1.95, hz: 0.25, y0: 4.7, y1: 6.5 }, { x: 0, z: 2.8, hx: 0.95, hz: 0.25, y0: 6.4, y1: 8.2 }, ...roofSolids(4.8, 5.6, 4.8, 3.4)],
  build(m, d, v) {
    m.glow *= 0.45; // lamplight, not a glare
    const p = paint(v, 4), w = 4.8, dd = 6.0, h = 4.8;
    body(m, d, w, dd, h, p.wall);
    m.push(0, 0, -0.3); roof(m, d, { w, len: dd - 0.6, y: h, rise: 3.4, col: p.roof, wall: p.wall, over: 0.4, gover: 0.15 }); m.pop();
    for (const [sw, y, sh] of STEPS) {
      m.color(p.wall); block(m, 0, y - 0.04, dd / 2 - 0.22, sw, sh, 0.5, 0.06, S(d, 1, 0, 0), { top: false });
      m.color(CREAM); block(m, 0, y + sh - 0.04, dd / 2 - 0.22, sw + 0.24, 0.16, 0.7, 0.07, S(d, 1, 0, 0));
      if (d === 0 && sw > 1) for (const s of [-1, 1]) { m.color(p.roof); gem(m, s * (sw / 2 - 0.16), y + sh + 0.26, dd / 2 - 0.22, 0.13, 0.2, 0.13); }
    }
    m.set({ gloss: 1 }).color(GOLD, 0.3); gem(m, 0, 9.55, dd / 2 - 0.22, 0.19, 0.42, 0.19); m.set({ gloss: 0 });
    door(m, d, 0, dd / 2 + 0.04, 1.6, 2.35, p.shut);
    for (const x of [-1.6, 1.6]) pane(m, d, x, 0.9, dd / 2 + 0.04, 0.8, 1.3, { round: true, box: p.bloom });
    for (const x of [-1.35, 0, 1.35]) pane(m, d, x, 3.0, dd / 2 + 0.05, 0.82, 1.3, { round: true, box: p.bloom });
    for (const x of [-0.85, 0.85]) pane(m, d, x, 5.1, dd / 2 + 0.06, 0.8, 1.0, { round: true, shutter: null });
    pane(m, d, 0, 6.8, dd / 2 + 0.06, 0.7, 0.9, { round: true });
    if (d < 2) {
      m.color(CREAM); for (const y of [2.6, 4.72]) rect(m, -w / 2, y, w / 2, y + 0.16, dd / 2 + 0.05);
      m.color(TIMBER); block(m, 0, 7.95, dd / 2 + 0.25, 0.16, 0.16, 0.8, 0.03, 0); // the hoist beam
      lantern(m, d, 0, 7.95, dd / 2 + 0.55, 0.24, GLOW);
      faces(m, w, dd, (half, z, k) => { if (k === 0) return; frame(m, d, half, 0.5, 2.6, z, [0]); frame(m, d, half, 2.6, h, z, [0]); });
      for (const s of [-1, 1]) { m.push(0, 0, 0, s * TAU / 4); for (const x of [-1.4, 1.4]) { pane(m, d, x, 1.0, w / 2 + 0.02, 0.85, 1.1, { shutter: p.shut }); pane(m, d, x, 3.1, w / 2 + 0.02, 0.85, 1.05, { shutter: p.shut,  }); } m.pop(); }
      m.push(0, 0, 0, Math.PI); pane(m, d, 0, 3.1, dd / 2 + 0.02, 1.2, 1.1, {  }); pane(m, d, 0, 5.5, dd / 2 - 0.27, 0.8, 0.9, { round: true }); m.pop();
    }
    chimney(m, d, -1.3, h + 1.5, -1.6, p.roof);
    for (const s of [-1, 1]) doorLamp(m, d, s * 1.0, 2.0, dd / 2);
    skirt(m, d, 0, -0.2, w / 2 + 0.3, dd / 2 + 0.15, 12, v);
  },
};

export const HOUSES = { lindengable, lindendormer, lindenoriel, lindenturret, lindenstep };
