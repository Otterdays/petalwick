// The homes round Ribbon Plaza: a mushroom cottage, a teacup house, a turret house, a flower-pot house,
// a cupcake house, and the walk-in boutique. Every one can be climbed to a roof you can glide from.
// What a visit does (knocking, the mirror) is in src/game/homes.js.
//
// Each home is described once: its solids (what you stand on and bump into) are also what gets drawn
// as stairs, stools and rails, so what a child sees is what they can climb.
// Local space: +z is the front, facing the plaza. Every step is filled to the ground: no crawl spaces.
import { TAU } from '../core/math.js';
import { hex, mix, C } from '../brand.js';
import { heartOutline } from '../gfx/meshbuilder.js';

const W = C.white, CREAM = C.cream, GOLD = C.gold;
const GLOW = hex('#FFE7A6'), AQUA = hex('#CFF1FF'), LEAF = hex('#7FDDB0'), BARK = hex('#A9727E');
const S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);
const pale = (c, t = 0.6) => mix(c, W, t);
const rad = (deg) => (deg / 360) * TAU;
const polar = (deg, r) => [Math.sin(rad(deg)) * r, Math.cos(rad(deg)) * r];
const PETALS = [C.rose, C.butter, C.lilac, C.peach, C.sky, C.blush];

// ---------------------------------------------------------------- solids
const box = (x, z, hx, hz, y1, o = {}) => ({ x, z, hx, hz, y0: -1, y1, ry: 0, ...o });
const disc = (x, z, r, y1, o = {}) => ({ x, z, r, y0: -1, y1, ...o });
const RAIL = 0.85; // stops a walker, not a jumper

/** a straight flight along z, from the front (bottom) to the back (top), against the wall at x0 */
function flight({ x0, width = 1.5, from, to, top, n, landing = 1.2 }) {
  const cx = x0 + width / 2, len = (from - to) / n, steps = [];
  for (let k = 0; k < n; k++) {
    const last = k === n - 1, long = last ? landing : len, z = from - len * k - long / 2;
    steps.push(box(cx, z, width / 2, long / 2 + 0.03, (top * (k + 1)) / n, { part: 'step' }));
  }
  const rails = steps.map((s) => box(x0 + width + 0.1, s.z, 0.1, s.hz, s.y1 + RAIL, { part: 'rail', base: s.y1 }));
  return [...steps, ...rails];
}
/** steps that wind round a round wall, clockwise from a0 to a1 degrees */
function spiral({ r, width = 1.4, a0, a1, top, n }) {
  const span = (a1 - a0) / n, out = r + width, steps = [], rails = [];
  for (let k = 0; k < n; k++) {
    const a = a0 + span * (k + 0.5), [x, z] = polar(a, r + width / 2), y1 = (top * (k + 1)) / n;
    steps.push(box(x, z, width / 2 + 0.03, (rad(span) * out) / 2 + 0.02, y1, { ry: rad(a) + Math.PI / 2, part: 'step' }));
    const [px, pz] = polar(a, out + 0.1), hx = (rad(span) * (out + 0.1)) / 2;
    rails.push(box(px, pz, hx, 0.1, y1 + RAIL, { ry: rad(a), part: 'rail', base: y1 }));
  }
  return [...steps, ...rails];
}
/** a straight terrace rail from a to b, in short pieces so the camera can look past it */
function fence(ax, az, bx, bz, top) {
  const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 1.8), ry = Math.atan2(-(bz - az), bx - ax);
  return Array.from({ length: n }, (_, k) => {
    const q = (k + 0.5) / n;
    const o = { y0: top, ry, part: 'fence', base: top };
    return box(ax + (bx - ax) * q, az + (bz - az) * q, L / n / 2 + 0.02, 0.09, top + RAIL, o);
  });
}
const pad = (deg, dist, r, top, look, extra = {}) => {
  const [x, z] = polar(deg, dist);
  return disc(x, z, r, top, { part: look, ...extra });
};

// ---------------------------------------------------------------- shared shapes
/** soft-cornered box (the same superellipse as props.js rbox; kept here to avoid a circular import) */
function soft(m, x, y, z, w, h, dd, seg = 16, bevel = 0.25) {
  const wave = (_, th) => [1 / (Math.abs(Math.cos(th)) ** 5 + Math.abs(Math.sin(th)) ** 5) ** 0.2];
  const b = Math.min(bevel, h * 0.45), rx = w / 2, rz = dd / 2;
  m.loft([
    { p: [x, y, z], rx, rz }, { p: [x, y + h - b, z], rx, rz },
    { p: [x, y + h - b * 0.3, z], rx: rx - b * 0.3, rz: rz - b * 0.3 }, { p: [x, y + h, z], rx: rx - b, rz: rz - b },
  ], seg, { flat: true, wave, capA: false });
}
const arched = (w, h, n) => {
  const pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2 - w / 2]];
  for (let k = 1; k < n; k++) {
    const a = (k / n) * Math.PI;
    pts.push([(Math.cos(a) * w) / 2, h / 2 - w / 2 + (Math.sin(a) * w) / 2]);
  }
  pts.push([-w / 2, h / 2 - w / 2]);
  return pts;
};
/** a flat picture facing +z, front face only: it always sits against a wall */
function flat(m, pts, x, y, z) {
  const c = m.v(x, y, z, 0, 0, 1), a = m.count, n = pts.length;
  for (const [u, v] of pts) m.v(x + u, y + v, z, 0, 0, 1);
  for (let k = 0; k < n; k++) m.tri(c, a + k, a + ((k + 1) % n));
}
/** a lit window looking out along ry, r metres from the middle of (cx, cz) */
function pane(m, d, ry, r, y, w = 0.8, h = 1, { cx = 0, cz = 0, trim = CREAM, box: planter = false } = {}) {
  m.push(cx, 0, cz, ry);
  if (d === 2) m.color(GLOW, 0.95), flat(m, [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], 0, y, r);
  else {
    const n = S(d, 6, 3);
    m.color(trim).extrude(arched(w * 1.3, h * 1.22, n), 0.14, 0, y, r - 0.02);
    m.color(GLOW, 0.95); flat(m, arched(w, h, n), 0, y, r + 0.07);
    if (d === 0) {
      m.color(trim);
      flat(m, [[-w / 2, -0.04], [w / 2, -0.04], [w / 2, 0.04], [-w / 2, 0.04]], 0, y - h * 0.04, r + 0.08);
      flat(m, [[-0.04, -h / 2], [0.04, -h / 2], [0.04, h / 2], [-0.04, h / 2]], 0, y, r + 0.082);
      if (planter) flowerBox(m, 0, y - h * 0.66, r + 0.17, w * 1.35);
    }
  }
  m.pop();
}
function flowerBox(m, x, y, z, w) {
  m.color(C.peach); soft(m, x, y - 0.12, z, w, 0.26, 0.34, 8, 0.05);
  for (let k = 0; k < 4; k++) {
    m.color(PETALS[k % 6]).ball(x - w * 0.36 + k * w * 0.24, y + 0.2 + (k & 1) * 0.04, z, 0.14, 0.12, 0.14, 6, 4);
  }
  m.color(LEAF);
  for (let k = 0; k < 3; k++) m.ball(x - w * 0.24 + k * w * 0.24, y + 0.12, z + 0.05, 0.13, 0.09, 0.13, 5, 4);
}
function door(m, d, z, w, h, col) {
  const n = S(d, 7, 4, 2);
  m.color(CREAM).extrude(arched(w * 1.3, h * 1.12, n), 0.18, 0, h * 0.56, z);
  m.color(col).extrude(arched(w, h, n), 0.18, 0, h * 0.5 + 0.02, z + 0.08);
  if (d > 0) return;
  m.set({ gloss: 1 }).color(GOLD, 0.15).ball(w * 0.28, h * 0.45, z + 0.22, 0.08, 0.08, 0.08, 6, 4).set({ gloss: 0 });
  m.color(GLOW, 0.9); flat(m, heartOutline(0.22, 12), 0, h * 0.72, z + 0.175);
  m.color(pale(C.lilac, 0.3)); soft(m, 0, -0.3, z + 0.45, w * 1.6, 0.38, 0.8, 10, 0.08); // doorstep
}
/** a five-petal flower lying flat, or standing and facing +z */
function bloom(m, x, y, z, s, col, up = true) {
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * TAU, c = Math.cos(a) * s, q = Math.sin(a) * s;
    m.color(col).ball(x + c, y + (up ? 0 : q), z + (up ? q : 0), s * 0.72, up ? s * 0.3 : s * 0.72, up ? s * 0.72 : s * 0.3, 6, 4);
  }
  m.color(C.butter).ball(x, y + (up ? s * 0.2 : 0), z + (up ? 0 : s * 0.3), s * 0.5, s * 0.4, s * 0.5, 6, 4);
}
/** draw the stairs, stools and rails from the very solids a child stands on */
function climbables(m, d, solids, look) {
  const steps = solids.filter((s) => s.part === 'step'), stride = S(d, 1, 1, 3);
  for (let k = 0; k < steps.length; k += stride) {
    const s = steps[Math.min(steps.length - 1, k + stride - 1)];
    m.push(s.x, 0, s.z, s.ry);
    const x0 = -s.hx, x1 = s.hx, z0 = -s.hz, z1 = s.hz, y = s.y1;
    // near by, a tall step is a stack of sugar cubes rather than one blank pillar
    const layers = d === 0 ? Math.max(1, Math.round(y / 0.8)) : 1;
    for (let j = 0; j < layers; j++) {
      const lo = j ? (y * j) / layers : -0.6, hi = (y * (j + 1)) / layers;
      m.color((k + layers - j) & 1 ? look.step2 : look.step);
      m.quad([x0, lo, z1], [x1, lo, z1], [x1, hi, z1], [x0, hi, z1]);
      m.quad([x1, lo, z0], [x0, lo, z0], [x0, hi, z0], [x1, hi, z0]);
      m.quad([x1, lo, z1], [x1, lo, z0], [x1, hi, z0], [x1, hi, z1]);
      m.quad([x0, lo, z0], [x0, lo, z1], [x0, hi, z1], [x0, hi, z0]);
    }
    m.color(k & 1 ? look.step : look.step2);
    m.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);
    m.pop();
  }
  if (d > 1) return;
  for (const part of ['rail', 'fence']) {
    const rails = solids.filter((s) => s.part === part);
    for (const [k, s] of rails.entries()) {
      // the long side of a rail runs along its local x or z
      const along = s.hx > s.hz ? [s.hx, 0] : [0, s.hz], c = Math.cos(s.ry), q = Math.sin(s.ry);
      const dx = along[0] * c + along[1] * q, dz = -along[0] * q + along[1] * c;
      // a flight's rail slopes down toward the front, where it was made from
      const tilt = part === 'rail' ? (rails[k + 1] ? rails[k + 1].base - s.base : s.base - rails[k - 1].base) / 2 : 0;
      const front = part === 'rail' && s.hx < s.hz ? -1 : 1;
      m.color(look.rail, 0.1).tube([
        [s.x - dx * front, s.y1 - 0.05 - tilt, s.z - dz * front], [s.x + dx * front, s.y1 - 0.05 + tilt, s.z + dz * front],
      ], 0.08, 4);
      m.color(W).cyl(s.x, s.base - 0.1, s.z, 0.07, RAIL + 0.05, 4);
      if (d === 0 && k % 2 === 0) m.color(PETALS[(k / 2) % 6]).ball(s.x, s.y1 + 0.06, s.z, 0.13, 0.13, 0.13, 6, 4);
    }
  }
}
/** a little flower ring on the ground to hide the foot of a wall, and to finish the back */
function garden(m, d, r, a0 = 100, a1 = 260) {
  if (d > 0) return;
  for (let a = a0; a <= a1; a += 20) {
    const [x, z] = polar(a, r), col = PETALS[(a / 20) % 6 | 0];
    m.color(LEAF).ball(x, 0.1, z, 0.42, 0.3, 0.42, 6, 4);
    m.color(col).ball(x, 0.4, z, 0.17, 0.14, 0.17, 6, 4);
    m.color(pale(col, 0.4)).ball(x + 0.24, 0.3, z + 0.12, 0.12, 0.1, 0.12, 5, 4);
  }
}

// ---------------------------------------------------------------- the homes
const MUSHROOM = {
  front: 2.3,
  solids: [
    disc(0, 0, 2.15, 3.6),
    disc(0, 0, 3.35, 3.6, { y0: 3.5 }),
    disc(0, 0, 1.7, 4.1, { y0: 3.55 }),
    pad(55, 4.3, 0.95, 1.2, 'stool'),
    pad(100, 4.3, 0.95, 2.4, 'stool'),
    pad(285, 4.3, 1.0, 1.0, 'bouncy', { bounce: 1 }),
  ],
  stars: [[0, 0, 5.4], [0, 6.2, 4.8]],
  build(m, d, pal) {
    const cap = [C.rose, C.lilac][pal], g = S(d, 22, 14, 8);
    m.color(CREAM).lathe(0, -0.6, 0, [[0, 2.45], [1.0, 2.2], [2.6, 1.95], [4, 2.15]], g, { capB: false });
    m.color(pale(cap, 0.55)).lathe(0, 0, 0, [[3.45, 1.9], [3.15, 2.4], [3.2, 3.38]], g, { capB: false, open: true });
    m.set({ gloss: 0.5 }).color(cap)
      .lathe(0, 0, 0, [[3.2, 3.36], [3.45, 3.55], [3.6, 3.3], [3.66, 1.9], [3.9, 1.75], [4.12, 1.35], [4.18, 0.05]], g);
    m.set({ gloss: 0 });
    if (d < 2) {
      for (let k = 0; k < 9; k++) {
        const [x, z] = polar(k * 40 + 15, 2.65);
        m.color(W, 0.25).ball(x, 3.62, z, 0.42, 0.07, 0.42, S(d, 9, 6), 4);
      }
      m.color(W, 0.25).ball(0.5, 4.17, 0.2, 0.36, 0.06, 0.36, S(d, 9, 6), 4);
    }
    door(m, d, 2.3, 1.3, 2.2, cap);
    pane(m, d, rad(42), 2.14, 1.7, 0.6, 0.8, { box: true });
    pane(m, d, rad(-42), 2.14, 1.7, 0.6, 0.8, { box: true });
    for (const a of [140, 180, 220]) pane(m, d, rad(a), 2.1, a === 180 ? 2.3 : 1.7, 0.7, 0.9, { box: true });
    garden(m, d, 2.5, 120, 240);
    for (const s of MUSHROOM.solids) {
      if (s.part !== 'stool' && s.part !== 'bouncy') continue;
      const col = s.bounce ? C.sky : pale(cap, 0.25), y = s.y1, n = S(d, 14, 9, 6);
      m.color(CREAM).lathe(s.x, -0.5, s.z, [[0, s.r * 0.6], [y + 0.2, s.r * 0.45]], n, { capB: false });
      m.set({ gloss: s.bounce ? 0.7 : 0.3 }).color(col)
        .lathe(s.x, y, s.z, [[-0.42, s.r * 0.5], [-0.3, s.r * 1.08], [-0.05, s.r], [0, 0.05]], n);
      m.set({ gloss: 0 });
      if (d === 0) for (let k = 0; k < 4; k++) {
        const [x, z] = polar(k * 90 + 30, s.r * 0.6);
        m.color(W, 0.3).ball(s.x + x, y, s.z + z, 0.18, 0.04, 0.18, 7, 4);
      }
      if (s.bounce && d < 2) { m.color(C.butter, 0.4); m.torus(s.x, y - 0.28, s.z, s.r * 1.08, 0.08, 14, 4, 0, TAU, 'y'); }
    }
  },
};

const TEA_TOP = 4;
const TEACUP = {
  front: 2.6,
  solids: [
    disc(0, 0, 2.8, TEA_TOP),
    ...spiral({ r: 2.75, a0: 45, a1: 315, top: TEA_TOP, n: 12 }),
    // the rim, open where the stairs arrive and at the front, to leap from
    ...Array.from({ length: 16 }, (_, k) => k * 22.5 + 11.25).filter((a) => a > 30 && a < 270).map((a) => {
      const [x, z] = polar(a, 2.7);
      return box(x, z, 0.55, 0.1, TEA_TOP + 0.8, { ry: rad(a), y0: TEA_TOP, part: 'rim' });
    }),
  ],
  stars: [[0, 0, TEA_TOP + 1.3], [0, 6.2, TEA_TOP + 1]],
  build(m, d, pal) {
    const cup = [C.sky, C.lilac][pal], g = S(d, 24, 14, 8), top = TEA_TOP;
    const sh = TEACUP.solids;
    m.color(pale(cup, 0.5)).lathe(0, -0.6, 0, [[0, 4.6], [0.66, 4.7], [0.76, 4.45], [0.66, 2.5]], g, { capB: false });
    m.set({ gloss: 0.7 }).color(pale(cup, 0.2))
      .lathe(0, 0, 0, [[0, 2.45], [0.5, 2.4], [1.4, 2.6], [3, 2.75], [top + 0.05, 2.82], [top + 0.14, 2.72], [top, 2.58]], g, { capB: false });
    m.color(mix(C.peach, W, 0.35)).lathe(0, 0, 0, [[top - 0.01, 2.62], [top, 0.05]], g); // warm strawberry milk
    m.set({ gloss: 0 });
    if (d < 2) {
      m.set({ gloss: 1 }).color(GOLD, 0.15).torus(0, top + 0.07, 0, 2.78, 0.09, S(d, 30, 18), 4, 0, TAU, 'y'); m.set({ gloss: 0 });
      m.color(CREAM).torus(0, top - 0.02, 0, 1.3, 0.07, S(d, 18, 10), 4, 0.4, 4.6, 'y'); // a swirl in the tea
      for (let k = 0; k < S(d, 12, 6); k++) { // flowers painted round the cup
        const a = (k / S(d, 12, 6)) * 360 + 15, [x, z] = polar(a, 2.78);
        m.push(x, top - 0.55, z, rad(a)); m.color(k & 1 ? W : C.rose, 0.1); flat(m, heartOutline(0.3, 10), 0, 0, 0.02); m.pop();
      }
    }
    // the handle sits high enough to walk under
    m.push(0, 0, 0, rad(78));
    m.set({ gloss: 0.7 }).color(pale(cup, 0.2)).torus(0, 3.15, 2.7, 0.75, 0.2, S(d, 14, 8, 6), S(d, 7, 5, 4), -1.75, 1.75, 'x');
    m.set({ gloss: 0 }); m.pop();
    for (const s of sh) if (s.part === 'rim') {
      m.push(s.x, 0, s.z, s.ry);
      m.color(pale(cup, 0.2)).tube([[-s.hx, top + 0.75, 0], [s.hx, top + 0.75, 0]], 0.12, S(d, 6, 4, 3));
      if (d < 2) m.color(W).cyl(0, top, 0, 0.09, 0.75, 4);
      m.pop();
    }
    door(m, d, 2.56, 1.3, 2.25, C.rose);
    pane(m, d, rad(32), 2.66, 2.1, 0.55, 0.75, { box: true });
    pane(m, d, rad(-32), 2.66, 2.1, 0.55, 0.75, { box: true });
    for (const a of [110, 160, 215]) pane(m, d, rad(a), 2.72, 3.1, 0.55, 0.7);
    climbables(m, d, sh, { step: W, step2: pale(C.blush, 0.3), rail: GOLD });
    if (d < 2) for (let k = 0; k < 4; k++) { // steam, in puffs you could mistake for tiny clouds
      m.color(W, 0.35).ball(-0.9 + Math.sin(k * 2) * 0.35, top + 2.6 + k * 0.55, -0.9, 0.34 - k * 0.05, 0.3, 0.34 - k * 0.05, S(d, 8, 5), 4);
    }
    if (d === 0) { // two sugar lumps to sit on
      for (const [x, z] of [[-1.6, -0.6], [-1.0, -1.5]]) { m.color(W, 0.1); soft(m, x, top, z, 0.55, 0.4, 0.55, 8, 0.08); }
    }
  },
};

const TOWER = { x: -1.15, z: -1.05, r: 1.25, y: 6.1 };
const DECK = 3.6;
const TURRET = {
  front: 2.3,
  solids: [
    box(0, 0, 2.3, 2.2, DECK),
    ...flight({ x0: 2.3, from: 2.9, to: -1.35, top: DECK, n: 10, landing: 1.3 }),
    disc(TOWER.x, TOWER.z, TOWER.r, TOWER.y),
    disc(0.75, -1.05, 0.65, 4.85, { part: 'cushion', y0: DECK }),
    ...fence(-2.2, 2.1, -0.75, 2.1, DECK), ...fence(0.75, 2.1, 2.2, 2.1, DECK), // the gap is for leaping
    ...fence(-2.2, 2.1, -2.2, -0.1, DECK),
    ...fence(0.1, -2.1, 2.2, -2.1, DECK),
    ...fence(2.2, 2.1, 2.2, -0.6, DECK),
  ],
  stars: [[TOWER.x, TOWER.z, TOWER.y + 1.2], [0, 5.8, DECK + 1.6]],
  build(m, d) {
    const wall = pale(C.butter, 0.45), roof = C.rose, t = TOWER, g = S(d, 16, 11, 7), sh = TURRET.solids;
    m.color(CREAM); soft(m, 0, -0.8, 0, 4.9, 1.1, 4.7, S(d, 16, 12, 8), 0.1);
    m.color(wall); soft(m, 0, 0.3, 0, 4.6, 3.1, 4.4, S(d, 20, 12, 8), 0.2);
    m.color(C.peach); soft(m, 0, 3.3, 0, 4.85, 0.3, 4.65, S(d, 20, 12, 8), 0.08);
    // the turret: two more storeys, a lookout, and a hat floating on four ribbons
    m.color(pale(C.lilac, 0.45)).lathe(t.x, -0.5, t.z, [[0, t.r + 0.12], [0.8, t.r - 0.03], [t.y + 0.1, t.r - 0.03],
      [t.y + 0.3, t.r + 0.12], [t.y + 0.5, t.r + 0.1]], g, { capB: false });
    m.color(CREAM).lathe(t.x, 0, t.z, [[t.y - 0.02, t.r + 0.02], [t.y, 0.05]], g);
    if (d < 2) for (let k = 0; k < S(d, 14, 8); k++) {
      const [x, z] = polar((k / S(d, 14, 8)) * 360, t.r + 0.08);
      m.color(k & 1 ? W : C.blush).ball(t.x + x, t.y + 0.5, t.z + z, 0.2, 0.17, 0.2, 6, 4);
    }
    for (const a of [45, 135, 225, 315]) {
      const [x, z] = polar(a, t.r - 0.1);
      if (d < 2) m.color(GOLD, 0.2).cyl(t.x + x, t.y, t.z + z, 0.06, 2.8, 4);
    }
    m.color(roof).lathe(t.x, 8.8, t.z, [[0, 1.85], [0.25, 1.65], [1.1, 0.85], [2.0, 0.3], [2.7, 0.03]], g, { capB: false, open: true });
    m.set({ gloss: 1 }).color(GOLD, 0.3).ball(t.x, 11.6, t.z, 0.2, 0.2, 0.2, S(d, 8, 5, 4), 4).set({ gloss: 0 });
    for (const [a, y] of [[0, 4.9], [-90, 4.9], [180, 2.2], [180, 4.9], [-90, 2.2]]) {
      pane(m, d, rad(a), t.r - 0.03, y, 0.55, 0.85, { cx: t.x, cz: t.z });
    }
    door(m, d, 2.22, 1.3, 2.2, roof);
    pane(m, d, 0, 2.2, 1.85, 0.6, 0.85, { cx: -1.55, box: true });
    pane(m, d, 0, 2.2, 1.85, 0.6, 0.85, { cx: 1.55, box: true });
    for (const x of [-0.9, 1.1]) pane(m, d, Math.PI, 2.2, 1.9, 0.8, 1, { cx: x, box: true });
    pane(m, d, -Math.PI / 2, 2.3, 1.9, 0.8, 1, { cz: 0.8, box: true });
    climbables(m, d, sh, { step: pale(C.lilac, 0.55), step2: pale(C.blush, 0.45), rail: GOLD });
    const c = sh.find((s) => s.part === 'cushion');
    m.color(C.sky).lathe(c.x, DECK, c.z, [[0, c.r * 0.8], [0.35, c.r * 1.02], [1.0, c.r * 0.98], [1.25, c.r * 0.7], [1.25, 0.05]], S(d, 14, 9, 6));
    if (d === 0) bloom(m, c.x, c.y1 + 0.02, c.z, 0.2, W);
  },
};

const HEAD = 3.6;
const FLOWERPOT = {
  front: 2.3,
  solids: [
    disc(0, 0, 2.35, HEAD),
    disc(0, 0, 3.3, HEAD, { y0: HEAD - 0.1 }),
    disc(0, 0, 1.2, 4.1, { y0: HEAD - 0.05 }),
    pad(75, 4.2, 1.05, 1.2, 'leaf'),
    pad(122, 4.2, 1.05, 2.4, 'leaf'),
  ],
  stars: [[0, 0, 5.4], [0, 6, HEAD + 1.2]],
  build(m, d) {
    const pot = mix(C.peach, C.rose, 0.18), g = S(d, 20, 12, 8);
    m.color(pot).lathe(0, -0.6, 0, [[0, 1.95], [0.6, 1.95], [3.5, 2.4]], g, { capB: false });
    m.color(pale(pot, 0.3)).lathe(0, 0, 0, [[2.75, 2.42], [2.8, 2.68], [3.3, 2.72], [3.42, 2.5]], g, { capB: false });
    // one enormous flower for a roof
    const n = 9;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 360 + 12, P = (r, y) => { const [x, z] = polar(a, r); return [x, y, z]; };
      m.color(k & 1 ? C.blush : mix(C.rose, W, 0.3), 0.05).loft([
        { p: P(0.6, 3.42), rx: 0.5, rz: 0.12 }, { p: P(2.3, 3.45), rx: 1.25, rz: 0.13 },
        { p: P(3.2, 3.5), rx: 0.85, rz: 0.11 }, { p: P(3.62, 3.72), rx: 0.12, rz: 0.05 },
      ], S(d, 9, 6, 4));
    }
    m.color(C.butter).lathe(0, 0, 0, [[3.45, 2.5], [HEAD - 0.01, 2.3], [HEAD, 0.05]], g);
    m.color(GOLD, 0.15).lathe(0, 0, 0, [[HEAD, 1.3], [3.95, 1.22], [4.1, 0.9], [4.14, 0.05]], g);
    if (d < 2) for (let k = 0; k < S(d, 16, 7); k++) {
      const [x, z] = polar(k * 137.5, 0.22 * Math.sqrt(k + 0.5));
      m.color(W, 0.3).ball(x, 4.13, z, 0.09, 0.07, 0.09, 5, 4);
    }
    door(m, d, 2.3, 1.25, 2.15, C.lilac);
    for (const a of [-44, 40]) pane(m, d, rad(a), 2.2, 1.8, 0.55, 0.75, { box: true });
    for (const a of [160, 205, 265]) pane(m, d, rad(a), 2.22, 1.9, 0.65, 0.85, { box: true });
    garden(m, d, 2.6, 160, 320);
    for (const s of FLOWERPOT.solids) {
      if (s.part !== 'leaf') continue;
      const y = s.y1, deg = Math.atan2(s.x, s.z), n2 = S(d, 14, 9, 6);
      if (d < 2) m.color(mix(LEAF, C.mint, 0.4)).tube([[s.x * 0.5, -0.4, s.z * 0.5], [s.x * 0.9, y * 0.4, s.z * 0.9], [s.x, y - 0.1, s.z]], 0.34, S(d, 7, 5, 4), 0.26);
      m.color(LEAF).lathe(s.x, y, s.z, [[-0.3, 0.35], [-0.16, s.r * 1.02], [0, s.r * 0.95], [0, 0.05]], n2);
      if (d === 2) continue;
      m.push(s.x, 0, s.z, deg);
      m.color(pale(LEAF, 0.5)).tube([[0, y + 0.02, -s.r * 0.8], [0, y + 0.02, s.r * 0.8]], 0.05, 4);
      m.color(LEAF).ball(0, y - 0.12, s.r, 0.3, 0.1, 0.45, 6, 4);
      m.pop();
      if (d === 0) bloom(m, s.x * 0.62, y * 0.45, s.z * 0.62, 0.16, C.lilac);
    }
  },
};

const CAKE = 3.6;
const CUPCAKE = {
  front: 2.6,
  solids: [
    disc(0, 0, 2.7, CAKE),
    disc(0, 0, 1.75, 4.15, { y0: CAKE }),
    disc(0, 0, 0.95, 4.65, { y0: 4.15 }),
    disc(0, 0, 0.42, 5.3, { y0: 4.65 }),
    pad(78, 3.7, 1.0, 1.2, 'candy'),
    pad(123, 3.8, 1.0, 2.4, 'candy'),
    pad(278, 3.85, 1.0, 1.0, 'puff', { bounce: 1 }),
  ],
  stars: [[0, -1.9, CAKE + 1.4], [0, 6, CAKE + 1.2]],
  build(m, d) {
    const paper = C.mint, icing = mix(C.blush, W, 0.25), g = S(d, 28, 16, 8);
    const fluted = d < 2 ? (_, th) => [1 + 0.035 * Math.cos(th * 14)] : null;
    m.color(paper).lathe(0, -0.6, 0, [[0, 2.2], [0.6, 2.25], [3.9, 2.6]], g, { capB: false, wave: fluted });
    m.color(pale(paper, 0.55)).lathe(0, 0, 0, [[0.02, 2.33], [0.3, 2.34]], g, { capB: false });
    m.set({ gloss: 0.5 }).color(icing)
      .lathe(0, 0, 0, [[3.1, 2.55], [3.2, 2.85], [3.45, 2.88], [CAKE, 2.62], [CAKE, 0.05]], S(d, 24, 14, 8));
    m.color(W).lathe(0, 0, 0, [[CAKE, 1.8], [3.95, 1.83], [4.15, 1.6], [4.15, 0.05]], S(d, 22, 12, 7));
    m.color(icing).lathe(0, 0, 0, [[4.15, 1.0], [4.45, 1.02], [4.65, 0.82], [4.65, 0.05]], S(d, 18, 10, 6));
    m.set({ gloss: 1 }).color(C.rose, 0.15).ball(0, 4.95, 0, 0.46, 0.42, 0.46, S(d, 12, 8, 5), S(d, 9, 6, 4));
    if (d < 2) m.color(LEAF).tube([[0, 5.3, 0], [0.12, 5.7, 0], [0.4, 5.95, 0.05]], 0.05, 4);
    m.set({ gloss: 0 });
    if (d < 2) for (let k = 0; k < S(d, 16, 8); k++) { // drips
      const a = (k / S(d, 16, 8)) * 360, [x, z] = polar(a, 2.66);
      m.color(icing).ball(x, 3.14 - (k % 3) * 0.1, z, 0.24, 0.3 + (k % 3) * 0.08, 0.24, 6, 5);
    }
    if (d === 0) for (let k = 0; k < 22; k++) { // sprinkles
      const [x, z] = polar(k * 137.5, 1.85 + (k % 4) * 0.2);
      m.push(x, CAKE + 0.02, z, k * 1.7);
      m.color(PETALS[k % 6], 0.2).box(0, 0, 0, 0.26, 0.06, 0.08); m.pop();
    }
    door(m, d, 2.52, 1.3, 2.2, C.rose);
    if (d < 2) for (let k = 0; k < 6; k++) { // striped awning
      const q = -1.2 + k * 0.48;
      m.color(k & 1 ? W : C.rose).quad([q - 0.24, 2.35, 3.45], [q + 0.24, 2.35, 3.45], [q + 0.24, 2.8, 2.5], [q - 0.24, 2.8, 2.5], true);
    }
    for (const a of [-40, 40]) pane(m, d, rad(a), 2.48, 1.85, 0.55, 0.75, { box: true });
    for (const a of [155, 200, 240]) pane(m, d, rad(a), 2.52, 2, 0.65, 0.85, { box: true });
    garden(m, d, 2.75, 150, 250);
    for (const s of CUPCAKE.solids) {
      if (s.part !== 'candy' && s.part !== 'puff') continue;
      const y = s.y1, n = S(d, 16, 10, 7);
      if (s.part === 'puff') { // a bouncy marshmallow
        m.set({ gloss: 0.3 }).color(pale(C.blush, 0.55))
          .lathe(s.x, -0.4, s.z, [[0, s.r * 0.9], [0.5, s.r * 1.04], [y + 0.2, s.r], [y + 0.38, s.r * 0.8], [y + 0.4, 0.05]], n);
        m.set({ gloss: 0 });
        if (d < 2) { m.color(C.sky, 0.3); m.torus(s.x, y - 0.3, s.z, s.r * 1.03, 0.1, 14, 4, 0, TAU, 'y'); }
        continue;
      }
      const col = y > 2 ? C.lilac : C.butter;
      m.color(W).lathe(s.x, -0.4, s.z, [[0, s.r * 0.62], [y + 0.2, s.r * 0.62]], n, { capB: false });
      m.set({ gloss: 0.6 }).color(col).lathe(s.x, y, s.z, [[-0.45, s.r * 0.8], [-0.3, s.r], [-0.08, s.r], [0, s.r * 0.88], [0, 0.05]], n);
      m.set({ gloss: 0 });
      if (d < 2) { m.color(C.rose); m.torus(s.x, y + 0.01, s.z, s.r * 0.5, 0.07, S(d, 14, 8), 4, 0, TAU * 0.85, 'y'); }
    }
  },
};

const KINDS = [
  [0.08, MUSHROOM, 0], [0.17, TEACUP, 0], [0.25, TURRET, 0], [0.4, FLOWERPOT, 0],
  [0.6, CUPCAKE, 0], [0.7, MUSHROOM, 1], [1.01, TEACUP, 1],
];
const kindOf = (v) => KINDS.find((k) => v < k[0]) || KINDS[KINDS.length - 1];
export const homeKind = (v) => [MUSHROOM, TEACUP, TURRET, FLOWERPOT, CUPCAKE].indexOf(kindOf(v)[1]);

// ---------------------------------------------------------------- the boutique: an open-front dolls' house
export const FLOOR = 0.35, ROOF = 5.25;
export const MIRROR = { x: 0, z: -2.2 };
const HALF_W = 4.8, HALF_D = 3.6, FRONT_POSTS = [-4.55, -1.55, 1.55, 4.55];
// walls are cut into short pieces: the camera looks straight past them and the keyhole opens a window
const WALLS = [
  ...[-3.6, -1.2, 1.2, 3.6].map((x) => box(x, -3.45, 1.2, 0.16, ROOF)),
  ...[-2.2, 0, 2.2].flatMap((z) => [-1, 1].map((s) => box(s * 4.65, z, 0.16, 1.14, ROOF))),
];
const FURNITURE = {
  sofa: box(-3.2, -2.8, 1.2, 0.5, FLOOR + 0.5),
  rack: box(3.25, -2.95, 1.15, 0.35, FLOOR + 1.9),
  counter: box(-4.1, 1.0, 0.42, 0.85, FLOOR + 1.0),
};
const BOUTIQUE_SOLIDS = [
  box(0, 0, HALF_W, HALF_D, FLOOR, { part: 'floor' }),
  box(0, 0, HALF_W, HALF_D, ROOF, { y0: ROOF - 0.1 }),
  ...WALLS,
  ...FRONT_POSTS.map((x) => disc(x, 3.35, 0.25, ROOF)), // too close together for a car, plenty for a child
  ...Object.values(FURNITURE),
  ...flight({ x0: HALF_W, from: 3.7, to: -2.0, top: ROOF, n: 15, landing: 1.4 }),
  ...fence(-4.7, 3.45, -1.1, 3.45, ROOF), ...fence(1.1, 3.45, 4.7, 3.45, ROOF),
  ...fence(-4.7, 3.45, -4.7, -3.45, ROOF),
  ...fence(-4.7, -3.45, 4.7, -3.45, ROOF),
  ...fence(4.7, 3.45, 4.7, -1.7, ROOF),
];

/** a wall face cut into a grid: the keyhole works per vertex, so a plain big quad would never open */
function sheet(m, d, o, u, v, nx, ny) {
  const a = S(d, nx, Math.ceil(nx / 4), 1), b = S(d, ny, Math.ceil(ny / 4), 1);
  const P = (i, j) => [0, 1, 2].map((k) => o[k] + (u[k] * i) / a + (v[k] * j) / b);
  for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) m.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1));
}
function dressForm(m, x, y, z, col, s, d) {
  m.color(col).lathe(x, y, z, [[0, 0.5 * s], [0.15 * s, 0.46 * s], [0.65 * s, 0.14 * s], [1.0 * s, 0.21 * s], [1.15 * s, 0.1 * s]], S(d, 10, 6, 5));
  if (d === 0) m.color(W).ball(x, y + 1.25 * s, z, 0.1 * s, 0.12 * s, 0.1 * s, 6, 4);
}
function buildBoutique(m, d) {
  const out = hex('#FFC6DC'), inside = pale(C.lilac, 0.62), trim = W, top = ROOF;
  // floor: a plinth with a checked top
  m.color(CREAM); soft(m, 0, -0.8, 0, HALF_W * 2 + 0.2, 0.8 + FLOOR - 0.02, HALF_D * 2 + 0.2, S(d, 16, 12, 8), 0.06);
  if (d < 2) {
    const nx = S(d, 10, 4), nz = S(d, 8, 3), w = 9.2 / nx, l = 6.9 / nz;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = -4.6 + i * w, z = -3.45 + j * l;
      m.color((i + j) & 1 ? pale(C.blush, 0.5) : CREAM, 0.1); // the floor keeps a little lamplight
      m.quad([x, FLOOR, z + l], [x + w, FLOOR, z + l], [x + w, FLOOR, z], [x, FLOOR, z]);
    }
  } else m.color(CREAM).quad([-4.6, FLOOR, 3.45], [4.6, FLOOR, 3.45], [4.6, FLOOR, -3.45], [-4.6, FLOOR, -3.45]);
  // walls, inside and out
  const h = top - 0.3 + 0.2;
  m.color(inside, 0.14); sheet(m, d, [-4.5, 0.2, -3.3], [9, 0, 0], [0, h, 0], 14, 8);
  m.color(out); sheet(m, d, [4.8, -0.4, -3.6], [-9.6, 0, 0], [0, top + 0.3, 0], 14, 8);
  for (const s of [-1, 1]) {
    m.color(inside, 0.14); sheet(m, d, [s * 4.5, 0.2, s * 3.3], [0, 0, -s * 6.6], [0, h, 0], 10, 8);
    m.color(out); sheet(m, d, [s * 4.8, -0.4, s * 3.6], [0, 0, -s * 7.2], [0, top + 0.3, 0], 10, 8);
    m.color(trim).cyl(s * 4.65, -0.4, -3.45, 0.2, top + 0.4, S(d, 8, 6, 4));
  }
  // ceiling and roof terrace
  m.color(pale(C.butter, 0.6)); sheet(m, d, [-4.6, top - 0.2, -3.45], [9.2, 0, 0], [0, 0, 6.9], 12, 9);
  m.color(pale(C.blush, 0.35)); sheet(m, d, [-4.95, top, 3.75], [9.9, 0, 0], [0, 0, -7.5], 12, 9);
  if (d < 2) for (const [x, z, w, l] of [[0, 3.65, 10, 0.3], [0, -3.65, 10, 0.3], [-4.85, 0, 0.3, 7.6], [4.85, 0, 0.3, 7.6]]) {
    m.color(trim).box(x, top - 0.3, z, w, 0.29, l);
  }
  // the open front: four candy columns and a striped, scalloped awning high overhead
  for (const x of FRONT_POSTS) {
    m.color(trim).lathe(x, 0, 3.35, [[0, 0.3], [FLOOR + 0.15, 0.2], [4.8, 0.17], [top - 0.2, 0.32]], S(d, 10, 7, 5), { capB: false });
    if (d === 0) for (let k = 0; k < 7; k++) m.color(C.rose).ball(x + Math.sin(k * 1.9) * 0.16, 0.9 + k * 0.55, 3.35 + Math.cos(k * 1.9) * 0.16, 0.09, 0.09, 0.09, 6, 4);
  }
  const stripes = S(d, 16, 10, 4), sw = 9.8 / stripes;
  for (let k = 0; k < stripes; k++) {
    const x = -4.9 + k * sw;
    m.color(k & 1 ? W : C.rose).quad([x, 4.55, 4.35], [x + sw, 4.55, 4.35], [x + sw, top - 0.05, 3.62], [x, top - 0.05, 3.62], true);
    if (d < 2) m.ball(x + sw / 2, 4.55, 4.35, sw / 2, 0.22, 0.1, S(d, 7, 5), 4);
  }
  // the big bow rides over the leaping place, on two golden poles
  for (const s of [-1, 1]) m.color(GOLD, 0.2).cyl(s * 1.1, top, 3.45, 0.08, 2.9, S(d, 6, 4, 4));
  m.color(GOLD, 0.2).tube([[-1.1, 8.1, 3.45], [1.1, 8.1, 3.45]], 0.08, S(d, 6, 4, 4));
  for (const s of [-1, 1]) {
    m.color(C.rose, 0.15).ball(s * 1.05, 8.6, 3.45, 1.0, 0.68, 0.4, S(d, 12, 8, 5), S(d, 8, 5, 4));
    if (d < 2) m.tube([[s * 0.2, 8.3, 3.5], [s * 0.8, 7.75, 3.55]], 0.16, 5, 0.24);
  }
  m.color(pale(C.rose, 0.4), 0.2).ball(0, 8.55, 3.55, 0.4, 0.42, 0.36, S(d, 9, 6, 5), S(d, 6, 4, 3));
  // a sunbathing rug and flowers in the corners of the roof terrace
  m.color(pale(C.lilac, 0.35)).lathe(0, top, 0, [[0.012, 1.7], [0.02, 0.05]], S(d, 22, 12, 7));
  m.color(pale(C.butter, 0.3)).lathe(0, top, 0, [[0.022, 1.1], [0.03, 0.05]], S(d, 22, 12, 7));
  if (d === 0) for (const [x, z] of [[-4, 2.7], [4, 2.7], [-4, -2.7], [3.4, -0.3]]) bloom(m, x, top + 0.05, z, 0.3, C.rose);
  climbables(m, d, BOUTIQUE_SOLIDS, { step: pale(C.lilac, 0.45), step2: pale(C.blush, 0.35), rail: GOLD });
  // outside walls: round windows with little dresses, and finished all the way round
  for (const x of [-2.6, 0, 2.6]) pane(m, d, Math.PI, 3.62, 2.3, 1.1, 1.4, { cx: x, box: true });
  for (const z of [-1.6, 1.4]) pane(m, d, -Math.PI / 2, 4.82, 2.3, 1.1, 1.4, { cz: z, box: true });
  pane(m, d, Math.PI, 3.62, 4.2, 0.6, 0.7, { cx: -1.3 });
  pane(m, d, Math.PI, 3.62, 4.2, 0.6, 0.7, { cx: 1.3 });
  if (d < 2) {
    m.push(0, 0, 0, Math.PI); m.color(C.rose, 0.2); flat(m, heartOutline(0.55, 16), 0, 4.3, 3.64); m.pop();
  }
  furnish(m, d);
}
function furnish(m, d) {
  const F = FLOOR, { sofa, rack, counter } = FURNITURE;
  // the mirror: stand here to dress up
  m.color(GOLD, 0.15).torus(0, 2.15, -3.22, 1, 0.13, S(d, 24, 14, 8), S(d, 6, 4, 3));
  m.set({ gloss: 1, sparkle: 0.6 }).color(AQUA, 0.35).ball(0, 2.15, -3.29, 0.98, 0.98, 0.06, S(d, 20, 12, 8), 6);
  m.set({ gloss: 0, sparkle: 0 });
  if (d > 1) return;
  for (let k = 0; k < 8; k++) { // warm bulbs round the glass
    const [x, y] = polar(k * 45 + 22, 1.2);
    m.color(GLOW, 1).ball(x, 2.15 + y, -3.18, 0.11, 0.11, 0.11, 6, 4);
  }
  // a round rug
  m.color(C.lilac).lathe(0, F, -0.2, [[0.012, 1.9], [0.02, 0.05]], S(d, 24, 12));
  m.color(CREAM).lathe(0, F, -0.2, [[0.022, 1.3], [0.03, 0.05]], S(d, 24, 12));
  m.color(C.rose);
  if (d === 0) { m.push(0, F + 0.035, -0.2); lieFlat(m, heartOutline(0.75, 16)); m.pop(); }
  // sofa
  m.color(C.sky); soft(m, sofa.x, F, sofa.z, sofa.hx * 2, 0.5, sofa.hz * 2, S(d, 14, 10), 0.16);
  m.color(pale(C.sky, 0.25)); soft(m, sofa.x, F + 0.35, sofa.z - 0.34, sofa.hx * 2, 0.9, 0.36, S(d, 14, 10), 0.2);
  for (const s of [-1, 1]) { m.color(C.rose); m.ball(sofa.x + s * 0.7, F + 0.65, sofa.z - 0.05, 0.32, 0.26, 0.18, 8, 5); }
  // a rail of dresses
  for (const s of [-1, 1]) m.color(GOLD).cyl(rack.x + s * rack.hx, F, rack.z, 0.05, 1.9, 4);
  m.color(GOLD, 0.15).tube([[rack.x - rack.hx, F + 1.9, rack.z], [rack.x + rack.hx, F + 1.9, rack.z]], 0.05, 4);
  [C.rose, C.mint, C.butter, C.lilac, C.peach].forEach((c, k) => dressForm(m, rack.x - 0.8 + k * 0.4, F + 0.7, rack.z, c, 0.95, d));
  // a counter with cupcakes
  m.color(pale(C.mint, 0.3)); soft(m, counter.x, F, counter.z, counter.hx * 2, 0.95, counter.hz * 2, S(d, 14, 10), 0.08);
  m.color(W); soft(m, counter.x, F + 0.92, counter.z, counter.hx * 2 + 0.1, 0.1, counter.hz * 2 + 0.1, S(d, 14, 10), 0.03);
  for (let k = 0; k < 3; k++) {
    const z = counter.z - 0.5 + k * 0.5;
    m.color(C.peach).cyl(counter.x, F + 1.02, z, 0.11, 0.14, 6, 0.15);
    m.color(PETALS[k * 2 % 6]).ball(counter.x, F + 1.24, z, 0.17, 0.14, 0.17, 6, 4);
  }
  // hanging lights, high enough to jump under
  for (const x of [-2.4, 2.4]) {
    m.color(GOLD).cyl(x, 4.55, -0.6, 0.03, 0.5, 4);
    m.color(GLOW, 1).ball(x, 4.45, -0.6, 0.26, 0.22, 0.26, S(d, 8, 5), 5);
    if (d === 0) for (let k = 0; k < 5; k++) { const [a, b] = polar(k * 72, 0.45); m.color(GLOW, 1).ball(x + a, 4.55, -0.6 + b, 0.09, 0.09, 0.09, 5, 4); }
  }
  // pictures on the side walls
  if (d === 0) for (const s of [-1, 1]) {
    m.push(s * 4.48, 0, -0.9, -s * Math.PI / 2);
    m.color(GOLD).extrude(arched(1.0, 1.3, 5), 0.06, 0, 2.4, 0);
    bloom(m, 0, 2.4, 0.06, 0.17, s < 0 ? C.rose : C.sky, false);
    m.pop();
  }
}
/** an outline laid on the ground, its top toward the back */
function lieFlat(m, pts) {
  const c = m.v(0, 0, 0, 0, 1, 0), a = m.count, n = pts.length;
  for (const [x, u] of pts) m.v(x, 0, -u, 0, 1, 0);
  for (let k = 0; k < n; k++) m.tri(c, a + k, a + ((k + 1) % n));
}

// ---------------------------------------------------------------- the two props
export const house = {
  shadows: [{ x: 0, z: 0, r: 4.3, h: 6, solid: 1 }],
  solids: MUSHROOM.solids, // the true ones depend on the variant:
  solidsFor: (v) => kindOf(v)[1].solids,
  starsFor: (v) => kindOf(v)[1].stars,
  frontFor: (v) => kindOf(v)[1].front,
  build(m, d, v) {
    const [, kind, pal] = kindOf(v);
    m.ao = null;
    kind.build(m, d, pal);
  },
};
export const boutique = {
  shadows: [{ x: 0, z: 0, r: 6.2, h: 6, solid: 1 }],
  solids: BOUTIQUE_SOLIDS,
  starsFor: () => [[0, -1, ROOF + 1.3], [0, 6.6, ROOF + 0.8], [0, 0, FLOOR + 3.3]],
  build(m, d) { m.ao = null; buildBoutique(m, d); },
};

/** stars over every roof: the reward for climbing. Called once, after the island's own stars. */
export function homeStars(world, star) {
  const defs = { house, boutique };
  for (const p of world.props) {
    const def = defs[p.type]; if (!def) continue;
    const c = Math.cos(p.ry), s = Math.sin(p.ry);
    for (const [x, z, up] of def.starsFor(p.v)) star(p.x + x * c + z * s, p.z - x * s + z * c, up, p.y);
  }
}
