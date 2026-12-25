// The four big things of Lindenlight: the chiming clock tower, the great linden, the gate tower and the town walls.
// What moves on them (figures, hands, bell) is in src/game/isles/linden-rigs.js.
import { TAU } from '../../core/math.js';
import { hex, mix, C } from '../../brand.js';
import { heartOutline, starOutline } from '../../gfx/meshbuilder.js';
import { W, CREAM, GOLD, TIMBER, TIMBER2, WOOD, PLANK, STONE, STONE2, STONE3, LEAF, IRON, GLOW, PETALS, S, pale, deep, pick, rect, bar, fan, arch, disc, gem, block, roof, roofSolids, pane, door, lantern, garland, flowerBox, skirt } from './linden-kit.js';
import { frame, faces } from './linden-houses.js';

const ROSE = hex('#E8768C'), TEAL = hex('#54AEA7'), VIOLET = hex('#8C76CC'), BLUE = hex('#689BD4');
const BARK = hex('#A5707C'), BARK2 = hex('#8E5C6E');

// ================================================================ the chiming clock tower
export const TOWER = { faceY: 15.1, faceZ: 3.04, faceR: 2.15, balconyY: 8.95, trackZ: 3.95, doorX: 2.15, bellY: 20.7, bellZ: 2.2 };

function clockFace(m, d, y, z, r, still) {
  const seg = S(d, 36, 16, 8);
  const ring = (rad, col, zz) => { m.color(col); fan(m, Array.from({ length: seg }, (_, k) => [Math.cos((k / seg) * TAU) * rad, Math.sin((k / seg) * TAU) * rad]), 0, y, zz); };
  ring(r + 0.34, TIMBER, z + 0.01);
  ring(r, hex('#FFF3D6'), z + 0.03);
  if (d < 2) {
    ring(r * 0.42, hex('#BFD8F6'), z + 0.04);
    m.set({ gloss: 0.8 }).color(GOLD, 0.25).torus(0, y, z + 0.06, r + 0.08, 0.13, S(d, 36, 16), S(d, 6, 4));
    m.set({ gloss: 0 });
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * TAU, x = Math.sin(a) * r * 0.8, v = y + Math.cos(a) * r * 0.8;
      if (k % 3 === 0) { m.color(C.rose, 0.35); fan(m, heartOutline(0.2, S(d, 12, 8)), x, v, z + 0.06); } else { m.color(TIMBER, 0.1); gem(m, x, v, z + 0.06, 0.09, 0.09, 0.05); }
    }
    m.color(GOLD, 0.5); fan(m, starOutline(r * 0.2, r * 0.1, 8), 0, y, z + 0.07);
  }
  if (still) { m.color(TIMBER); bar(m, 0, y, r * 0.35, y + r * 0.3, 0.14, z + 0.1); bar(m, 0, y, -r * 0.2, y + r * 0.66, 0.1, z + 0.12); }
}

export const lindenclock = {
  shadows: [{ x: 0, z: 0, r: 7.6, h: 16, solid: 1 }],
  lamp: 3,
  solids: [
    { x: 0, z: 0.3, hx: 8.2, hz: 4.5, y0: -2, y1: 0.45, platform: 1 },
    { x: 0, z: 0, hx: 4.0, hz: 3.8, y0: -1, y1: 8.6 },
    { x: -5.7, z: 0, hx: 1.75, hz: 2.9, y0: -1, y1: 6.0 }, { x: 5.7, z: 0, hx: 1.75, hz: 2.9, y0: -1, y1: 6.0 },
    ...roofSolids(3.4, 5.8, 6.0, 3.4, { x: -5.7 }), ...roofSolids(3.4, 5.8, 6.0, 3.4, { x: 5.7 }),
    { x: 0, z: 0, hx: 3.1, hz: 2.95, y0: 8.5, y1: 22.8 },
    { x: 0, z: 3.9, hx: 3.7, hz: 1.0, y0: 8.45, y1: TOWER.balconyY, platform: 1 },
    { x: 0, z: 0, r: 3.0, y0: 22.8, y1: 25.6, platform: 1 },
    { x: -9.4, z: 2.6, r: 1.25, y0: -1, y1: 0.95, bounce: 1 }, // the big round drum: boing up to the balcony
  ],
  build(m, d) {
    m.glow *= 0.35; // lamplight, not a glare
    const wall = hex('#FFE6D8'), wall2 = hex('#FFF1D2'), g = S(d, 24, 12, 8), B = TOWER.balconyY;
    m.color(STONE2); block(m, 0, -1.2, 0.3, 16.4, 1.65, 9.0, 0.6, S(d, 3, 1, 0));
    m.color(STONE3); if (d < 2) rect(m, -7.4, 0.05, 7.4, 0.2, 4.82);

    // ---- two little gabled wings
    for (const s of [-1, 1]) {
      m.push(s * 5.7, 0, 0);
      m.color(wall2); block(m, 0, 0.4, 0, 3.5, 5.6, 5.8, 0.12, S(d, 2, 0, 0), { top: false });
      roof(m, d, { w: 3.5, len: 5.8, y: 6.0, rise: 3.5, col: ROSE, wall: wall2, over: 0.4 });
      frame(m, d, 1.75, 0.45, 3.1, 2.9, [0], false); frame(m, d, 1.75, 3.1, 6.0, 2.9, [0]);
      door(m, d, 0, 2.92, 1.25, 2.1, TEAL, { step: false });
      pane(m, d, 0, 3.7, 2.93, 1.15, 1.35, { round: true, shutter: TEAL, box: C.rose });
      pane(m, d, 0, 6.35, 2.91, 0.8, 1.0, { round: true });
      if (d < 2) {
        m.push(0, 0, 0, s * TAU / 4); for (const x of [-1.4, 1.4]) { pane(m, d, x, 1.2, 1.77, 0.8, 1.15, { round: true, box: C.butter }); pane(m, d, x, 3.9, 1.77, 0.8, 1.15, { shutter: TEAL }); } m.pop();
        m.push(0, 0, 0, Math.PI); pane(m, d, 0, 2.0, 2.92, 1.0, 1.3, { round: true }); pane(m, d, 0, 4.3, 2.92, 0.9, 1.1, {}); m.pop();
        m.set({ gloss: 1 }).color(GOLD, 0.3); gem(m, 0, 9.85, 3.0, 0.16, 0.38, 0.16); m.set({ gloss: 0 });
      }
      m.pop();
    }

    // ---- the hall, with its great arched doorway
    m.color(wall); block(m, 0, 0.4, 0, 8.0, 8.25, 7.6, 0.18, S(d, 2, 1, 0), { top: true });
    if (d < 2) {
      m.color(STONE); for (const x of [-3.62, 3.62]) block(m, x, 0.4, 3.62, 0.8, 4.4, 0.42, 0.1, S(d, 1, 0));
      m.color(STONE3); fan(m, arch(3.9, 4.6, S(d, 12, 6)), 0, 0.45, 3.82);
      m.color(TEAL); fan(m, arch(3.1, 4.15, S(d, 12, 6)), 0, 0.45, 3.85);
      m.color(deep(TEAL, 0.25)); rect(m, -0.05, 0.45, 0.05, 4.55, 3.87);
      if (d === 0) {
        for (const x of [-1.05, -0.55, 0.55, 1.05]) rect(m, x - 0.025, 0.55, x + 0.025, 3.6, 3.87);
        m.color(GLOW, 0.9); for (const x of [-0.78, 0.78]) fan(m, arch(0.62, 0.8, 8), x, 2.55, 3.89);
        m.set({ gloss: 1 }).color(GOLD, 0.2); for (const x of [-0.3, 0.3]) m.ball(x, 2.0, 3.95, 0.12, 0.12, 0.12, 8, 6); m.set({ gloss: 0 });
        for (let k = 0; k <= 10; k++) { const a = (k / 10) * Math.PI; m.color(k & 1 ? C.blush : CREAM); gem(m, Math.cos(a) * 1.78, 2.95 + Math.sin(a) * 1.9, 3.86, 0.2, 0.2, 0.09); }
      }
      for (const s of [-1, 1]) { pane(m, d, s * 2.85, 1.6, 3.81, 0.75, 1.5, { round: true, box: C.lilac }); pane(m, d, s * 2.55, 5.5, 3.81, 1.0, 1.35, { round: true, shutter: ROSE, box: C.rose }); doorLantern(m, d, s * 2.0, 3.9, 3.8); }
      pane(m, d, 0, 5.5, 3.81, 1.3, 1.55, { round: true, box: C.butter });
      frame(m, d, 4.0, 5.1, 8.45, 3.81, [-1.25, 1.25]);
      for (const s of [-1, 1]) { m.push(0, 0, 0, s * TAU / 4); frame(m, d, 3.8, 5.1, 8.45, 4.02, [0]); if (d === 0) for (const x of [-1.8, 1.8]) pane(m, d, x, 6.0, 4.02, 0.95, 1.3, { round: true }); m.pop(); }
      m.push(0, 0, 0, Math.PI); frame(m, d, 4.0, 0.5, 4.5, 3.82, [-1.3, 1.3]); frame(m, d, 4.0, 4.5, 8.45, 3.82, [-1.3, 1.3]); if (d === 0) for (const x of [-2.6, 0, 2.6]) { pane(m, d, x, 1.6, 3.82, 1.0, 1.4, { round: true, box: C.peach }); pane(m, d, x, 5.6, 3.82, 1.0, 1.4, { round: true }); } m.pop();
    }

    // ---- the balcony where the little figures walk
    m.color(TIMBER2); block(m, 0, B - 0.38, 3.95, 7.5, 0.38, 2.05, 0.18, S(d, 2, 1, 0), { under: true });
    if (d < 2) {
      m.color(PLANK); rect(m, -3.6, B - 0.3, 3.6, B - 0.1, 4.99);
      m.color(TIMBER); for (const x of [-3.1, -1.05, 1.05, 3.1]) m.tube([[x, B - 1.5, 3.82], [x, B - 0.95, 4.0], [x, B - 0.36, 4.75]], 0.11, S(d, 5, 3), 0.17);
      m.color(GOLD, 0.2).tube([[-3.66, B + 0.46, 4.86], [3.66, B + 0.46, 4.86]], 0.06, S(d, 5, 3));
      for (let k = 0; k <= S(d, 14, 7); k++) { const x = -3.6 + (k * 7.2) / S(d, 14, 7); m.color(W); m.box(x, B, 4.86, 0.07, 0.46, 0.07); if (d === 0 && k % 2 === 0) { m.color(pick(PETALS, (k / 14) % 1)); gem(m, x, B + 0.56, 4.86, 0.11, 0.11, 0.11); } }
    }

    // ---- the shaft and its clock faces
    m.color(wall2); block(m, 0, 8.6, 0, 6.2, 10.9, 5.9, 0.2, S(d, 2, 1, 0), { top: false });
    for (const s of [-1, 1]) { // the two doors the figures come out of
      m.color(TIMBER); fan(m, arch(1.25, 2.1, S(d, 8, 4, 3)), s * TOWER.doorX, B, 2.97);
      m.color(hex('#FFC17A'), 0.6); fan(m, arch(0.95, 1.85, S(d, 8, 4, 3)), s * TOWER.doorX, B, 2.99);
    }
    if (d < 2) { m.color(C.rose, 0.2); fan(m, heartOutline(0.5, S(d, 16, 8)), 0, 10.3, 2.99); m.color(GOLD, 0.4); for (const s of [-1, 1]) fan(m, starOutline(0.24, 0.11), s * 0.95, 10.65, 2.99); }
    clockFace(m, d, TOWER.faceY, 2.95, TOWER.faceR, false);
    for (const s of [-1, 1]) { m.push(0, 0, 0, s * TAU / 4); if (d < 2) { clockFace(m, d, TOWER.faceY, 3.1, 1.7, true); pane(m, d, 0, 10.2, 3.11, 0.9, 1.5, { round: true, box: C.sky }); frame(m, d, 3.1, 8.7, 12.4, 3.1, [-1.2, 1.2], false); } m.pop(); }
    m.push(0, 0, 0, Math.PI); if (d < 2) { clockFace(m, d, TOWER.faceY, 2.96, 1.7, true); pane(m, d, 0, 10.2, 2.96, 1.1, 1.6, { round: true }); frame(m, d, 3.1, 8.7, 12.4, 2.96, [-1.2, 1.2]); } m.pop();
    if (d < 2) for (const [y, over] of d ? [[19.4, 0.5]] : [[12.45, 0.14], [17.9, 0.14], [19.4, 0.5]]) { m.color(TIMBER); block(m, 0, y, 0, 6.2 + over, 0.3, 5.9 + over, 0.2, S(d, 2, 1), { under: true }); m.color(CREAM); block(m, 0, y + 0.28, 0, 6.34 + over, 0.12, 6.04 + over, 0.22, S(d, 2, 1)); }

    // ---- the bell loft, open on four sides
    m.color(wall); block(m, 0, 19.7, 0, 5.2, 3.3, 5.0, 0.16, S(d, 2, 0, 0), { top: false });
    faces(m, 5.2, 5.0, (half, z, k) => {
      m.color(CREAM); fan(m, arch(2.5, 2.85, S(d, 10, 5, 3)), 0, 19.85, z + 0.02);
      m.color(hex('#7A4A72')); fan(m, arch(2.05, 2.55, S(d, 10, 5, 3)), 0, 19.95, z + 0.04);
      if (d < 2) { m.color(TIMBER); rect(m, -1.15, 20.75, 1.15, 20.9, z + 0.06); for (const s of [-1, 1]) { m.color(TIMBER); rect(m, s * 1.95 - 0.09, 19.75, s * 1.95 + 0.09, 22.9, z + 0.02); } }
    });
    // ---- four little corner turrets
    for (const [x, z] of [[-3.05, 2.9], [3.05, 2.9], [3.05, -2.9], [-3.05, -2.9]]) {
      m.color(pale(wall, 0.3)).lathe(x, 17.6, z, [[0, 0.1], [0.9, 0.66], [1.0, 0.62], [4.7, 0.62], [4.85, 0.82]], S(d, 12, 8, 5), { capB: false });
      m.color(TEAL).lathe(x, 22.4, z, [[0, 0.95], [0.3, 0.76], [1.25, 0.35], [2.6, 0.03]], S(d, 12, 8, 5), { capB: false });
      if (d < 2) { m.color(GOLD, 0.4); gem(m, x, 25.1, z, 0.14, 0.26, 0.14); }
    }
    // ---- the onion roof, the spire and the weathercock
    m.color(TIMBER).lathe(0, 22.95, 0, [[0, 3.15], [0.14, 3.75], [0.34, 3.7]], g, { capB: false });
    m.set({ gloss: 0.4 }).color(VIOLET).lathe(0, 23.25, 0, [[0, 3.66], [0.7, 2.85], [1.7, 2.2], [2.3, 2.14]], g, { capB: false });
    m.color(mix(VIOLET, W, 0.14)).lathe(0, 25.55, 0, [[0, 2.14], [0.6, 2.42], [1.35, 2.38], [2.2, 1.9], [3.0, 1.05], [3.7, 0.5], [4.6, 0.3]], g, { capB: false });
    m.set({ gloss: 0 });
    if (d < 2) { m.color(GOLD, 0.25).torus(0, 25.55, 0, 2.17, 0.12, S(d, 28, 14), 4, 0, TAU, 'y'); for (let k = 0; k < S(d, 8, 4); k++) { const a = (k / S(d, 8, 4)) * TAU + TAU / 16; m.color(GOLD, 0.6); gem(m, Math.sin(a) * 2.38, 23.9, Math.cos(a) * 2.38, 0.14, 0.2, 0.14); } }
    m.set({ gloss: 1 }).color(GOLD, 0.35).ball(0, 30.5, 0, 0.45, 0.45, 0.45, S(d, 12, 8, 6), S(d, 9, 6, 4));
    m.cyl(0, 30.6, 0, 0.08, 2.0, S(d, 6, 4, 3));
    fan(m, starOutline(0.75, 0.34), 0, 33.0, 0.02); m.push(0, 0, 0, Math.PI); fan(m, starOutline(0.75, 0.34), 0, 33.0, 0.02); m.pop();
    m.set({ gloss: 0 });

    // ---- the bouncy drum, and garlands to welcome you
    m.color(hex('#FFD9E6')).lathe(-9.4, -0.4, 2.6, [[0, 1.2], [1.15, 1.24]], S(d, 18, 10, 6), { capB: false });
    m.set({ gloss: 0.6 }).color(C.rose).lathe(-9.4, 0.75, 2.6, [[0, 1.32], [0.12, 1.34], [0.2, 1.15], [0.24, 0.02]], S(d, 24, 12, 6));
    m.set({ gloss: 0 });
    if (d < 2) { m.color(GOLD, 0.3).torus(-9.4, 0.77, 2.6, 1.33, 0.08, S(d, 24, 12), 4, 0, TAU, 'y'); m.color(W, 0.3); fan(m, starOutline(0.4, 0.18), -9.4, 0.3, 3.86); }
    garland(m, d, [-7.4, 6.1, 2.95], [-4.0, 8.2, 3.9], 0.7, 4, 0.24);
    garland(m, d, [4.0, 8.2, 3.9], [7.4, 6.1, 2.95], 0.7, 4, 0.24);
  },
};
function doorLantern(m, d, x, y, z) {
  if (d > 1) return;
  m.color(IRON).tube([[x, y, z], [x, y + 0.18, z + 0.2], [x, y + 0.04, z + 0.34]], 0.035, 3);
  lantern(m, d, x, y + 0.05, z + 0.34, 0.24, GLOW);
}

// ================================================================ the great linden
export const HANG = [ // where the lanterns hang: [angle, distance, height, colour]
  [0.2, 4.6, 6.6, 0], [0.9, 6.0, 7.2, 1], [1.5, 3.4, 5.6, 2], [2.2, 5.6, 6.4, 3], [2.9, 4.0, 5.9, 4], [3.5, 6.1, 7.4, 5],
  [4.1, 3.7, 6.3, 0], [4.7, 5.5, 6.0, 1], [5.3, 4.4, 7.0, 2], [5.95, 5.9, 6.6, 3], [1.2, 2.3, 5.0, 4], [3.9, 2.2, 5.2, 5], [5.6, 2.6, 4.8, 1], [2.55, 2.9, 7.2, 0],
];
export const lindentree = {
  shadows: [{ x: 0, z: 0, r: 7.2, h: 13, k: 0.4 }], lamp: 4.2,
  solids: [{ x: 0, z: 0, r: 1.25, y0: -1, y1: 5 }, { x: 0, z: 0, r: 2.85, y0: -1, y1: 0.5, platform: 1 }, { x: 5.6, z: 2.4, r: 1.3, y0: -1, y1: 0.85, bounce: 1 }],
  build(m, d) {
    const g = S(d, 24, 12, 7);
    m.color(BARK).lathe(0, -0.6, 0, [[0, 2.1], [0.75, 1.65], [1.3, 1.22], [2.4, 0.98], [3.8, 0.95], [4.9, 1.2], [6.6, 0.5]], g, { capB: false, wave: d === 0 ? (r, th) => [1 + 0.09 * Math.cos(th * 7 + r) * (r < 4 ? 1 : 0.4)] : null });
    const boughs = [[0.4, 4.2, 9.2], [2.0, 4.6, 8.6], [3.3, 3.8, 9.6], [4.5, 4.4, 8.8], [5.6, 3.6, 9.4]];
    for (const [a, r, y] of boughs.slice(0, S(d, 5, 5, 3))) m.color(BARK2).tube([[0, 3.6, 0], [Math.sin(a) * r * 0.35, 5.6, Math.cos(a) * r * 0.35], [Math.sin(a) * r, y - 1.2, Math.cos(a) * r]], 0.55, S(d, 8, 5, 4), 0.18);
    if (d < 2) for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + 0.3; m.color(BARK).tube([[Math.sin(a) * 0.9, 0.9, Math.cos(a) * 0.9], [Math.sin(a) * 1.9, 0.56, Math.cos(a) * 1.9], [Math.sin(a) * 3.0, -0.1, Math.cos(a) * 3.0]], 0.34, S(d, 6, 4), 0.1); }
    // the round bench
    if (d < 2) {
      m.color(TIMBER2).lathe(0, 0, 0, [[0.02, 2.66], [0.4, 2.7]], g, { capB: false });
      m.color(PLANK).lathe(0, 0, 0, [[0.4, 2.86], [0.5, 2.86], [0.52, 2.74], [0.52, 1.85]], g, { capB: false });
      if (d === 0) for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; m.color(k & 1 ? C.blush : pale(C.sky, 0.3)); block(m, Math.sin(a) * 2.3, 0.5, Math.cos(a) * 2.3, 0.5, 0.11, 0.5, 0.2, 2); }
    } else m.color(PLANK).lathe(0, 0, 0, [[0.5, 2.8], [0.51, 0.9]], g, { capB: false });
    // the crown: a great round head of leaves, deeper underneath and sunlit on top
    const greens = [hex('#77CD8C'), hex('#8FD886'), hex('#A9E08A'), hex('#66C295')];
    const clump = (x, y, z, r, col, seg, rings) => {
      const hi = mix(col, hex('#FFF4A8'), 0.45), lo = mix(col, C.plum, 0.24);
      const from = m.count;
      m.ball(x, y, z, r, r * 0.82, r, seg, rings, (cp) => (cp > 0 ? mix(col, hi, cp * cp) : mix(col, lo, -cp)));
      if (d < 2) for (let k = from; k < m.count; k++) { // ruffle it, so the edge reads as leaves
        const px = m.p[k * 3], py = m.p[k * 3 + 1], pz = m.p[k * 3 + 2], w = 0.3 * (Math.sin(px * 2.7 + pz * 1.3) * Math.sin(py * 3.1 - pz * 2.2) + Math.sin(px * 1.4 - py * 2.3) * 0.5);
        m.p[k * 3] += m.n[k * 3] * w; m.p[k * 3 + 1] += m.n[k * 3 + 1] * w; m.p[k * 3 + 2] += m.n[k * 3 + 2] * w;
      }
    };
    m.set({ sway: 0.22 });
    clump(0, 11.0, 0, 4.3, greens[0], S(d, 24, 12, 9), S(d, 15, 8, 6));
    for (let k = 0; k < 8; k++) { if (d === 2 && k & 1) continue; const a = (k / 8) * TAU + 0.2; clump(Math.sin(a) * 4.2, 9.4 + (k % 3) * 0.55, Math.cos(a) * 4.2, d === 2 ? 3.1 : 2.55 + (k & 1) * 0.35, greens[k % 4], S(d, 15, 9, 6), S(d, 10, 6, 5)); }
    for (let k = 0; k < 5; k++) { if (d === 2) break; const a = (k / 5) * TAU + 0.9; clump(Math.sin(a) * 2.8, 13.0 + (k & 1) * 0.4, Math.cos(a) * 2.8, 2.15, greens[(k + 2) % 4], S(d, 14, 8), S(d, 9, 5)); }
    clump(0.3, 14.4, -0.2, d === 2 ? 2.6 : 2.3, greens[2], S(d, 15, 9, 6), S(d, 10, 6, 4));
    if (d < 2) {
      for (let k = 0; k < S(d, 200, 36); k++) { // leaf sprigs and pale-gold linden flowers all over
        const y = 1 - 2 * ((k + 0.5) / S(d, 200, 36)), rr = Math.sqrt(1 - y * y), a = k * 2.39996, x = Math.cos(a) * rr, z = Math.sin(a) * rr, gold = k % 5 === 0;
        if (gold) m.color(k % 10 ? hex('#FFF6C9') : hex('#FFE98E'), 0.2); else m.color(y > 0.1 ? mix(greens[k % 4], hex('#FFF4A8'), y * 0.3) : mix(greens[k % 4], C.plum, 0.08 - y * 0.14));
        const R = 6.0 + Math.sin(k * 7.3) * 0.45, sz = gold ? S(d, 0.13, 0.3) : S(d, 0.34, 0.6);
        gem(m, x * R, 10.9 + y * 3.8, z * R, sz, sz * 0.8, sz);
      }
      if (d === 0) for (let k = 0; k < 22; k++) { // heart-shaped leaves dangling round the skirts
        const a = k * 0.83, r = 5.0 + (k % 5) * 0.34;
        m.push(Math.sin(a) * r, 0, Math.cos(a) * r, a); m.color(mix(greens[k % 4], W, 0.2)); const pts = heartOutline(0.3, 9);
        fan(m, pts, 0, 7.9 + (k % 3) * 0.28, 0.02); m.push(0, 0, 0, Math.PI); fan(m, pts, 0, 7.9 + (k % 3) * 0.28, 0.02); m.pop(); m.pop();
      }
    }
    // lanterns on long strings, swaying
    m.set({ sway: 0.1 });
    const cols = [hex('#FFC45E'), hex('#FF8FB4'), hex('#FFE27A'), hex('#C3A0FF'), hex('#8FD8FF'), hex('#FF9E80')];
    for (const [k, [a, r, y, c]] of HANG.entries()) {
      if (d === 2 && k % 2) continue;
      const x = Math.sin(a) * r, z = Math.cos(a) * r;
      if (d === 0) { m.color(IRON); m.tube([[x, y, z], [x, 8.6, z]], 0.018, 3); }
      lantern(m, d, x, y, z, k % 3 === 0 ? 0.5 : 0.4, cols[c]);
    }
    m.set({ sway: 0 });
    // the springy cushion beside the tree
    m.color(hex('#FFF0C9')).lathe(5.6, -0.4, 2.4, [[0, 1.2], [1.0, 1.3]], S(d, 18, 10, 6), { capB: false });
    m.set({ gloss: 0.5 }).color(C.lilac).lathe(5.6, 0.6, 2.4, [[0, 1.3], [0.14, 1.38], [0.25, 1.1], [0.27, 0.02]], S(d, 24, 12, 6));
    m.set({ gloss: 0 });
    if (d < 2) { m.color(C.butter, 0.4).torus(5.6, 0.64, 2.4, 1.37, 0.08, S(d, 24, 12), 4, 0, TAU, 'y'); m.color(W, 0.3); disc(m, 5.6, 0.88, 2.4, 0.42, S(d, 14, 8)); }
    skirt(m, d, 0, 0, 3.3, 3.3, 22, 0.3);
  },
};

// ================================================================ stairs
const RAIL = 0.9;
/** a flight of walkable slabs from [x, z, height] to [x, z, height] */
function flight(a, b, w, rise = 0.27) {
  const [ax, az, ah] = a, [bx, bz, bh] = b, dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
  const n = Math.ceil((bh - ah) / rise - 1e-6), ry = Math.atan2(dx, dz);
  return Array.from({ length: n }, (_, k) => {
    const q = (k + 0.5) / n;
    return { x: ax + dx * q, z: az + dz * q, ry, hx: w / 2, hz: L / n / 2 + 0.06, top: ah + ((bh - ah) * (k + 1)) / n };
  });
}
const under = (top) => (top < 2.3 ? -2 : top - 0.45); // low steps are filled to the ground
const stepSolid = (q) => ({ x: q.x, z: q.z, ry: q.ry, hx: q.hx, hz: q.hz, y0: under(q.top), y1: q.top, platform: 1 });
const sideRails = (steps, sides) => steps.flatMap((q) => sides.map((s) => {
  const off = s * (q.hx + 0.12);
  return { x: q.x + Math.cos(q.ry) * off, z: q.z - Math.sin(q.ry) * off, ry: q.ry, hx: 0.12, hz: q.hz, y0: under(q.top), y1: q.top + RAIL };
}));
function drawFlight(m, d, steps, sides) {
  const stride = S(d, 1, 3, 5);
  for (let k = 0; k < steps.length; k += stride) {
    const group = steps.slice(k, k + stride), mid = group[group.length >> 1], top = group[group.length - 1].top, hz = mid.hz * group.length;
    const lo = top < 2.3 ? -0.6 : group[0].top - 0.42;
    m.push(mid.x, 0, mid.z, mid.ry);
    m.color((k / stride) & 1 ? PLANK : mix(PLANK, C.blush, 0.3));
    const x = mid.hx;
    m.quad([-x, top, hz], [x, top, hz], [x, top, -hz], [-x, top, -hz]);
    m.color(TIMBER2);
    m.quad([x, lo, hz], [x, lo, -hz], [x, top, -hz], [x, top, hz]); m.quad([-x, lo, -hz], [-x, lo, hz], [-x, top, hz], [-x, top, -hz]);
    m.quad([x, lo, -hz], [-x, lo, -hz], [-x, top, -hz], [x, top, -hz]); m.quad([-x, lo, hz], [x, lo, hz], [x, top, hz], [-x, top, hz]);
    if (top >= 2.3) m.quad([-x, lo, -hz], [x, lo, -hz], [x, lo, hz], [-x, lo, hz]);
    m.pop();
  }
  if (d > 1) return;
  for (const s of sides) {
    const at = (q) => { const off = s * (q.hx + 0.07); return [q.x + Math.cos(q.ry) * off, q.top + RAIL - 0.08, q.z - Math.sin(q.ry) * off]; };
    const line = steps.filter((_, k) => k % S(d, 4, 8) === 0 || k === steps.length - 1);
    m.color(TIMBER).tube(line.map(at), 0.09, S(d, 5, 3));
    for (const [k, q] of line.entries()) {
      const [x, y, z] = at(q);
      m.color(CREAM); m.box(x, q.top - 0.15, z, 0.12, RAIL + 0.08, 0.12);
      if (d === 0 && k % 2 === 0) { m.color(pick(PETALS, (k / 6) % 1)); gem(m, x, y + 0.2, z, 0.14, 0.16, 0.14); }
    }
  }
}

// ================================================================ the gate tower
export const WALK = 4.4, LOOKOUT = 8.0;
const LOWER = flight([-21, -3.4, 0], [-11, -3.4, WALK], 1.9);
const UPPER = flight([-9, -3.4, WALK], [2.4, -3.4, LOOKOUT], 1.9);
const PAD1 = { x: -10, z: -2.8, hx: 1.05, hz: 1.6, y0: WALK - 0.45, y1: WALK, platform: 1 };
const PAD2 = { x: 3.4, z: -3.3, hx: 1.05, hz: 1.05, y0: LOOKOUT - 0.45, y1: LOOKOUT, platform: 1 };
const DECK = { x: 0.2, z: -0.1, hx: 4.2, hz: 2.2, y0: LOOKOUT - 0.45, y1: LOOKOUT, platform: 1 };
const rail = (x, z, hx, hz, y) => ({ x, z, hx, hz, y0: y - 0.3, y1: y + RAIL });
const TURRET = { x: 5.9, z: 1.35, r: 1.85 };
const RAILS = [
  rail(-10, -4.45, 1.1, 0.1, WALK),
  rail(3.4, -4.45, 1.1, 0.1, LOOKOUT), rail(4.5, -2.2, 0.1, 2.2, LOOKOUT), rail(0.2, 2.15, 4.2, 0.1, LOOKOUT), rail(-4.05, -0.1, 0.1, 2.2, LOOKOUT), rail(-1.1, -2.32, 3.0, 0.1, LOOKOUT),
];
export const lindengate = {
  shadows: [{ x: -5.9, z: 0.6, r: 3, h: 14, solid: 1 }, { x: 5.9, z: 0.6, r: 3, h: 14, solid: 1 }],
  solids: [
    { x: -5.8, z: 0, hx: 1.8, hz: 2.4, y0: -1, y1: WALK, platform: 1 }, { x: 5.8, z: 0, hx: 1.8, hz: 2.4, y0: -1, y1: WALK, platform: 1 },
    { x: 0, z: 0, hx: 4.05, hz: 2.4, y0: 3.75, y1: WALK, platform: 1 },
    { x: -TURRET.x, z: TURRET.z, r: TURRET.r, y0: WALK, y1: 11.2 }, { x: TURRET.x, z: TURRET.z, r: TURRET.r, y0: WALK, y1: 11.2 },
    rail(-5.8, 2.3, 1.8, 0.1, WALK), rail(5.8, 2.3, 1.8, 0.1, WALK), rail(0, 2.3, 4.05, 0.1, WALK),
    DECK, PAD1, PAD2, ...RAILS,
    ...LOWER.map(stepSolid), ...UPPER.map(stepSolid), ...sideRails(LOWER, [-1, 1]), ...sideRails(UPPER, [-1, 1]).filter((r) => !(r.x < -8.2 && r.z > -3.4)),
  ],
  build(m, d) {
    const wall = hex('#EAD3E0'), g = S(d, 24, 12, 8);
    for (const s of [-1, 1]) {
      m.color(wall); block(m, s * 5.8, -0.9, 0, 3.6, WALK + 0.9, 4.8, 0.22, S(d, 2, 1, 0), { top: true });
      if (d < 2) { m.color(STONE); block(m, s * 4.2, -0.3, 0, 0.55, 2.3, 5.0, 0.14, S(d, 1, 0)); stones(m, d, s * 5.8, 1.6, 2.41, 3.4); m.push(0, 0, 0, Math.PI); stones(m, d, -s * 5.8, 1.6, 2.41, 3.4); m.pop(); }
    }
    // the arch: two faces and the round underside
    const n = S(d, 14, 8, 5), foot = 1.9, crown = 3.78, curve = (x) => foot + (crown - foot) * Math.sqrt(Math.max(0, 1 - (x / 4) ** 2));
    for (let k = 0; k < n; k++) {
      const x0 = -4 + (8 * k) / n, x1 = -4 + (8 * (k + 1)) / n, y0 = curve(x0), y1 = curve(x1);
      for (const s of [-1, 1]) {
        m.color(wall); s > 0 ? m.quad([x0, y0, 2.4], [x1, y1, 2.4], [x1, WALK, 2.4], [x0, WALK, 2.4]) : m.quad([x1, y1, -2.4], [x0, y0, -2.4], [x0, WALK, -2.4], [x1, WALK, -2.4]);
        if (d < 2) { m.color(k & 1 ? ROSE : CREAM); const z = s * 2.43, a = [x0, y0 - 0.02, z], b = [x1, y1 - 0.02, z], c = [x1, y1 + 0.38, z], e = [x0, y0 + 0.38, z]; s > 0 ? m.quad(a, b, c, e) : m.quad(b, a, e, c); }
      }
      m.color(deep(wall, 0.2)); m.quad([x0, y0, -2.4], [x1, y1, -2.4], [x1, y1, 2.4], [x0, y0, 2.4]);
    }
    // the walkway's planks
    m.color(PLANK); m.quad([-7.55, WALK + 0.012, 2.35], [7.55, WALK + 0.012, 2.35], [7.55, WALK + 0.012, -2.35], [-7.55, WALK + 0.012, -2.35]);
    if (d < 2) {
      m.color(CREAM); for (const z of [-2.44, 2.44]) m.tube([[-7.6, WALK, z], [7.6, WALK, z]], 0.13, S(d, 6, 4));
      for (const z of [2.3]) for (let x = -7.2; x <= 7.3; x += 1.2) { if (Math.abs(Math.abs(x) - TURRET.x) < 1.5) continue; m.color(wall); block(m, x, WALK, z, 0.62, 0.62, 0.3, 0.1, S(d, 1, 0)); m.color(ROSE); block(m, x, WALK + 0.6, z, 0.74, 0.14, 0.42, 0.12, S(d, 1, 0)); }
      // the town's sign over the arch: a heart in a five-petalled flower, facing out and in
      for (const [ry, z] of [[0, 2.47], [Math.PI, 2.47]]) {
        m.push(0, 0, 0, ry);
        m.color(CREAM); fan(m, Array.from({ length: 30 }, (_, k) => { const a = (k / 30) * TAU, r = 0.78 * (1 + 0.2 * Math.cos(a * 5)); return [Math.sin(-a) * r, Math.cos(a) * r]; }), 0, 4.22, z);
        m.color(C.rose, 0.35); fan(m, heartOutline(0.46, 14), 0, 4.22, z + 0.03);
        m.color(IRON); if (d === 0) m.tube([[0, 3.8, z - 0.2], [0, 3.5, z - 0.2]], 0.03, 3);
        m.pop();
      }
      lantern(m, d, 0, 3.72, 0, 0.45, GLOW);
    }
    // the two round turrets
    for (const s of [-1, 1]) {
      const x = s * TURRET.x, z = TURRET.z, r = TURRET.r;
      m.color(STONE2).lathe(x, -0.9, z, [[0, r + 0.25], [1.7, r + 0.12]], g, { capB: false });
      m.color(pale(wall, 0.35)).lathe(x, 0.8, z, [[0, r + 0.06], [9.4, r - 0.08], [10.2, r + 0.28], [10.5, r + 0.3]], g, { capB: false });
      if (d < 2) for (const y of [4.3, 7.6]) m.color(TIMBER).lathe(x, y, z, [[0, r - 0.04], [0.02, r + 0.1], [0.24, r + 0.1], [0.26, r - 0.08]], g, { capB: false });
      m.color(deep(TEAL, 0.25)).lathe(x, 11.15, z, [[0, r], [0.2, r + 0.62]], g, { capB: false });
      m.color(TEAL).lathe(x, 11.35, z, [[0, r + 0.62], [0.3, r + 0.4], [1.3, r * 0.75], [2.8, r * 0.36], [4.9, 0.04]], g, { capB: false });
      m.set({ gloss: 1 }).color(GOLD, 0.35).ball(x, 16.4, z, 0.24, 0.24, 0.24, S(d, 10, 6, 5), S(d, 7, 5, 4)); m.set({ gloss: 0 });
      m.color(IRON); if (d < 2) m.cyl(x, 16.5, z, 0.04, 1.1, 4);
      m.set({ sway: 0.55 }).color(s < 0 ? C.rose : C.butter).tri3([x, 17.6, z], [x, 17.0, z], [x + 1.4, 17.3, z], true); m.set({ sway: 0 });
      for (const [a, y] of [[0, 2.0], [0, 5.3], [0, 8.6], [s * 1.2, 8.6], [s * 1.2, 5.3], [Math.PI, 8.6], [-s * 1.3, 8.6]]) {
        if (d === 2 && y < 8) continue;
        m.push(x, 0, z, a); pane(m, d, 0, y, r - 0.02 + (y < 3 ? 0.08 : 0), 0.66, 1.1, { round: true, box: y === 5.3 ? C.rose : null }); m.pop();
      }
    }
    // the lookout
    m.color(TIMBER2); block(m, DECK.x, LOOKOUT - 0.38, DECK.z, DECK.hx * 2 + 0.2, 0.38, DECK.hz * 2 + 0.2, 0.12, S(d, 1, 0, 0), { under: true });
    m.color(PLANK); m.quad([-4, LOOKOUT + 0.012, 2.1], [4.4, LOOKOUT + 0.012, 2.1], [4.4, LOOKOUT + 0.012, -2.3], [-4, LOOKOUT + 0.012, -2.3]);
    for (const x of [-3.7, 3.9]) { m.color(TIMBER); block(m, x, WALK, -2.25, 0.3, LOOKOUT - WALK - 0.3, 0.3, 0.06, S(d, 1, 0, 0)); }
    for (const p of [PAD1, PAD2]) {
      m.color(TIMBER2); block(m, p.x, p.y1 - 0.38, p.z, p.hx * 2, 0.38, p.hz * 2, 0.1, S(d, 1, 0, 0), { under: true });
      m.color(PLANK); m.quad([p.x - p.hx + 0.05, p.y1 + 0.012, p.z + p.hz - 0.05], [p.x + p.hx - 0.05, p.y1 + 0.012, p.z + p.hz - 0.05], [p.x + p.hx - 0.05, p.y1 + 0.012, p.z - p.hz + 0.05], [p.x - p.hx + 0.05, p.y1 + 0.012, p.z - p.hz + 0.05]);
    }
    if (d < 2) {
      for (const r of RAILS) {
        const along = r.hx > r.hz, a = along ? [r.x - r.hx, r.y1 - 0.08, r.z] : [r.x, r.y1 - 0.08, r.z - r.hz], b = along ? [r.x + r.hx, r.y1 - 0.08, r.z] : [r.x, r.y1 - 0.08, r.z + r.hz];
        m.color(TIMBER).tube([a, b], 0.09, S(d, 5, 3));
        const count = Math.max(2, Math.round((along ? r.hx : r.hz) * 2 / S(d, 1.1, 2.6)));
        for (let k = 0; k <= count; k++) { const t = k / count, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t; m.color(CREAM); m.box(x, r.y1 - RAIL, z, 0.12, RAIL - 0.05, 0.12); if (d === 0 && k % 2 === 0) { m.color(pick(PETALS, (k / 7) % 1)); gem(m, x, r.y1 + 0.08, z, 0.13, 0.15, 0.13); } }
      }
      if (d === 0) garland(m, d, [-4.6, 10.6, 2.6], [4.6, 10.6, 2.6], 1.3, 7, 0.34);
      for (const s of [-1, 1]) lantern(m, d, s * 4.4, 3.4, 2.75, 0.34, GLOW);
    }
    drawFlight(m, d, LOWER, [-1, 1]); drawFlight(m, d, UPPER, [-1, 1]);
  },
};
/** a scatter of darker stones on a wall face, so it reads as masonry */
function stones(m, d, x, y, z, w) {
  if (d > 0) return;
  for (let k = 0; k < 9; k++) {
    const u = x - w / 2 + ((k * 0.618) % 1) * (w - 0.6) + 0.3, v = y - 1.5 + ((k * 0.377 + 0.1) % 1) * 3.6;
    m.color(k & 1 ? STONE : STONE3); fan(m, [[-0.28, -0.13], [0.28, -0.13], [0.34, 0], [0.28, 0.13], [-0.28, 0.13], [-0.34, 0]], u, v, z + 0.005 + k * 0.0006);
  }
}

// ================================================================ a length of town wall (v > 0.5: with a round tower at its +x end; v > 0.75: at its -x end)
export const WALL_LEN = 6;
export const lindenwall = {
  shadows: [{ x: 0, z: 0, r: 2.6, h: 5, solid: 1 }],
  solids: [{ x: 0, z: 0, hx: WALL_LEN / 2 + 0.05, hz: 1.2, y0: -1, y1: WALK, platform: 1 }, rail(0, 1.08, WALL_LEN / 2, 0.14, WALK)],
  solidsFor: (v) => (v > 0.5 ? [...lindenwall.solids, { x: v > 0.75 ? -WALL_LEN / 2 - 1.3 : WALL_LEN / 2 + 1.3, z: 0, r: 1.85, y0: -1, y1: 7 }] : lindenwall.solids),
  build(m, d, v) {
    m.glow *= 0.35; // lamplight, not a glare
    const wall = hex('#EAD3E0'), L = WALL_LEN;
    m.color(STONE2); block(m, 0, -1.2, 0, L + 0.02, 1.9, 2.66, 0.1, S(d, 1, 0, 0));
    m.color(wall); m.box(0, 0.6, 0, L + 0.02, WALK - 0.6, 2.4);
    m.color(PLANK); m.quad([-L / 2, WALK + 0.012, 1.18], [L / 2, WALK + 0.012, 1.18], [L / 2, WALK + 0.012, -1.18], [-L / 2, WALK + 0.012, -1.18]);
    for (let x = -L / 2 + 1; x < L / 2; x += 2) {
      m.color(wall); block(m, x, WALK, 0.98, 0.72, 0.62, 0.36, 0.12, S(d, 1, 0, 0));
      m.color(ROSE); block(m, x, WALK + 0.6, 0.98, 0.86, 0.16, 0.5, 0.14, S(d, 1, 0, 0));
    }
    if (d < 2) {
      m.color(CREAM); for (const z of [-1.24, 1.24]) m.tube([[-L / 2, WALK, z], [L / 2, WALK, z]], 0.12, S(d, 5, 3));
      for (const s of [1, -1]) {
        m.push(0, 0, 0, s > 0 ? 0 : Math.PI);
        stones(m, d, 0, 2.0, 1.2, L * 0.55);
        m.color(TIMBER); rect(m, -L / 2, 3.25, L / 2, 3.42, 1.215);
        if (s < 0) for (const x of [-1.5, 1.5]) { m.color(TIMBER); rect(m, x - 0.08, 3.42, x + 0.08, WALK - 0.1, 1.215); }
        if (d === 0 || s > 0) pane(m, d, 0, 2.0, 1.21, 0.5, 0.9, { round: true, cross: false });
        if (s > 0) for (const x of [-1.5, 1.5]) { // ribbon banners on the outer side
          const col = x < 0 ? C.rose : BLUE, z = 1.245; m.color(col); rect(m, x - 0.42, 1.9, x + 0.42, 3.85, z); m.tri3([x - 0.42, 1.9, z], [x, 1.45, z], [x + 0.42, 1.9, z]);
          m.color(C.butter); rect(m, x - 0.42, 3.62, x + 0.42, 3.75, z + 0.008); m.color(CREAM); if (d === 0) fan(m, heartOutline(0.24, 12), x, 2.8, z + 0.012);
          m.color(TIMBER); m.tube([[x - 0.52, 3.9, z], [x + 0.52, 3.9, z]], 0.05, 4);
        }
        m.pop();
      }
      if (d === 0) { m.push(0, 0, 0, Math.PI); flowerBox(m, 0, 1.85, 1.2, 1.2, C.rose, d); m.pop(); for (let k = 0; k < 5; k++) { m.color(k & 1 ? LEAF : hex('#A4DE86')); gem(m, -2.4 + k * 1.2, 0.75, 1.35, 0.42, 0.3, 0.26); if (k % 2) { m.color(pick(PETALS, (k * 0.23) % 1)); gem(m, -2.4 + k * 1.2, 1.02, 1.5, 0.13, 0.11, 0.11); } } }
    }
    if (v > 0.5) {
      const x = v > 0.75 ? -L / 2 - 1.3 : L / 2 + 1.3, g = S(d, 24, 12, 8);
      m.color(STONE2).lathe(x, -1.2, 0, [[0, 1.95], [1.9, 1.85]], g, { capB: false });
      m.color(pale(wall, 0.3)).lathe(x, 0.6, 0, [[0, 1.78], [5.4, 1.7], [6.0, 2.0], [6.2, 2.02]], g, { capB: false });
      m.color(deep(BLUE, 0.25)).lathe(x, 6.75, 0, [[0, 1.7], [0.18, 2.35]], g, { capB: false });
      m.color(BLUE).lathe(x, 6.93, 0, [[0, 2.35], [0.3, 2.15], [1.2, 1.4], [2.6, 0.7], [4.2, 0.04]], g, { capB: false });
      m.set({ gloss: 1 }).color(GOLD, 0.35); gem(m, x, 11.35, 0, 0.2, 0.34, 0.2); m.set({ gloss: 0 });
      if (d < 2) for (let k = 0; k < 4; k++) { m.push(x, 0, 0, (k * TAU) / 4 + 0.4); pane(m, d, 0, 4.4, 1.73, 0.55, 0.95, { round: true }); if (d === 0 && k % 2 === 0) pane(m, d, 0, 2.0, 1.78, 0.5, 0.8, { round: true, box: C.butter }); m.pop(); }
    }
  },
};
