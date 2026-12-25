// Soft, layered greenery: ferns, reeds, plume grass, flower bushes, willows, beds, toadstools and hollow logs.
// Props are named plant... They are scattered last, with their own dice, in natural groups: at the foot of trees, along banks and
// shores, at path bends and round the edges of the far isles. Never on a road, a door or a spot where somebody stands.
// Small plants vanish at detail 2 and are very cheap at detail 1.
import { TAU, rng } from '../core/math.js';
import { hex, mix, C } from '../brand.js';
import { PROPS, puff } from './props.js';
import { ROAD_HALF } from './terrain.js';
import { layoutLife } from './life.js';
import { cleared } from './places.js';
import { farmClear } from './farm.js';
import { ISLES } from './isles/land.js';
import { W, CREAM, GOLD, S, blob, face, ribbon, daisy } from './small-shapes.js';

const G1 = hex('#5FD3A5'), G2 = hex('#86E3A8'), G3 = hex('#4FBF9B'), LIME = hex('#C6EE9A'), BARK = hex('#A9727E');

/** an arching leaf from the middle outwards */
function arch(m, a, r0, len, h, w, col, tip, sway, d) {
  const s = Math.sin(a), c = Math.cos(a), P = (t, y) => [s * (r0 + len * t), y, c * (r0 + len * t)];
  if (d) ribbon(m, [P(0, -0.05), P(0.45, h), P(1, h * 0.35)], [w * 0.5, w * 1.15, 0.02], col, tip, sway);
  else ribbon(m, [P(0, -0.05), P(0.25, h * 0.75), P(0.55, h), P(0.8, h * 0.8), P(1, h * 0.35)], [w * 0.25, w, w * 0.78, w * 0.62, 0.015], col, tip, sway);
}

PROPS.plantfern = {
  shadows: [{ x: 0, z: 0, r: 0.9, h: 0.6, k: 0.35 }], solids: [],
  build(m, d, v) {
    if (d === 2) return;
    const n = d ? 5 : 8, a0 = v * 9;
    for (let k = 0; k < n; k++) arch(m, a0 + (k / n) * TAU, 0.05, 1.15 + (k % 3) * 0.16, 0.72 + (k % 2) * 0.18, 0.27, k & 1 ? G1 : G3, k & 1 ? LIME : G2, 0.35, d);
    if (d) return;
    for (let k = 0; k < 4; k++) arch(m, a0 + 0.4 + k * 1.6, 0.02, 0.5, 1.05 + (k % 2) * 0.15, 0.15, G2, LIME, 0.4, 0);
    for (let k = 0; k < 2; k++) { const a = a0 + k * 3.3 + 1; m.color(LIME).torus(Math.sin(a) * 0.1, 0.92 + k * 0.18, Math.cos(a) * 0.1, 0.13, 0.04, 7, 3, -0.6, Math.PI * 1.5, 'z'); m.tube([[0, 0, 0], [Math.sin(a) * 0.23, 0.55, Math.cos(a) * 0.1], [Math.sin(a) * 0.1 + 0.13, 0.92 + k * 0.18, Math.cos(a) * 0.1]], 0.04, 3, 0.03); }
  },
};

PROPS.plantreeds = { // v >= 0.66 grows in the water: pads and irises
  shadows: [], solids: [],
  build(m, d, v) {
    if (d === 2) return;
    const wet = v >= 0.66, n = d ? 5 : 13;
    for (let k = 0; k < n; k++) {
      const a = k * 2.4 + v * 9, r = 0.12 + Math.sqrt(k / n) * 0.6, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 1.0 + (k * 7 % 5) * 0.2, lean = 0.18 + (k % 3) * 0.1;
      ribbon(m, [[x, -0.5, z], [x * 1.15, h * 0.6, z * 1.15], [x * (1.2 + lean), h, z * (1.2 + lean)]], [0.075, 0.06, 0.008], k & 1 ? G1 : G3, LIME, 0.6);
    }
    for (let k = 0; k < (d ? 2 : 4); k++) {
      const a = k * 1.9 + v * 5, x = Math.cos(a) * (0.2 + k * 0.09), z = Math.sin(a) * (0.2 + k * 0.09), h = 1.45 + (k % 3) * 0.28;
      m.set({ sway: 0.3 });
      if (!d) m.color(G2).tube([[x, -0.4, z], [x, h, z]], 0.028, 3);
      if (wet) { m.color(k & 1 ? C.lilac : C.sky, 0.1); for (let q = 0; q < (d ? 1 : 3); q++) { const b = q * 2.1; ribbon(m, [[x, h - 0.05, z], [x + Math.sin(b) * 0.17, h + 0.2, z + Math.cos(b) * 0.17], [x + Math.sin(b) * 0.3, h + 0.02, z + Math.cos(b) * 0.3]], [0.04, 0.12, 0.01], k & 1 ? C.lilac : C.sky, W, 0.3); } daisy(m, x, h + 0.04, z, 0.09, C.butter, 4, 0, null); }
      else { m.color(hex('#B9776E')).lathe(x, h - 0.1, z, [[0, 0.03], [0.07, 0.11], [0.4, 0.11], [0.47, 0.025]], d ? 4 : 7, { capB: false }); if (!d) m.color(C.butter).cyl(x, h + 0.36, z, 0.022, 0.18, 3, 0.004); }
      m.set({ sway: 0 });
    }
    if (wet) for (let k = 0; k < (d ? 2 : 3); k++) {
      const a = k * 2.3 + v * 7, x = Math.cos(a) * 1.15, z = Math.sin(a) * 1.15;
      m.color(k & 1 ? hex('#6FDDA6') : G2).lathe(x, 0, z, [[0.03, 0.55], [0.09, 0.5], [0.095, 0.03]], d ? 6 : 11);
      if (!k) { daisy(m, x, 0.12, z, 0.34, C.blush, d ? 4 : 7, 0, null); daisy(m, x, 0.22, z, 0.2, W, d ? 4 : 5, 0.5); }
    }
  },
};

PROPS.plantpampas = {
  shadows: [{ x: 0, z: 0, r: 0.85, h: 1.3, k: 0.35 }], solids: [],
  build(m, d, v) {
    if (d === 2) return;
    const n = d ? 6 : 15, plume = v < 0.34 ? CREAM : v < 0.67 ? hex('#FFC3DE') : hex('#E6D4FF');
    for (let k = 0; k < n; k++) arch(m, v * 9 + k * 2.4, 0.05, 0.65 + (k % 4) * 0.14, 0.95 + (k % 3) * 0.2, d ? 0.12 : 0.07, k & 1 ? hex('#9FDCA0') : hex('#7FCFA0'), hex('#E4F5B0'), 0.6, 1);
    for (let k = 0; k < (d ? 3 : 5); k++) {
      const a = v * 5 + k * 2.4, r = 0.12 + (k % 3) * 0.12, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 1.5 + (k % 3) * 0.32;
      m.set({ sway: 0.45 });
      if (!d) m.color(hex('#E4E0A0')).tube([[x * 0.3, 0, z * 0.3], [x, h, z]], 0.026, 3);
      m.color(plume, 0.06).loft([[0, 0.03, 0], [0.16, 0.14, 0.02], [0.45, 0.11, 0.07], [0.72, 0.015, 0.2]].map(([y, rr, out]) => ({ p: [x * (1 + out * 2), h - 0.12 + y, z * (1 + out * 2)], rx: rr, col: mix(plume, W, y * 0.5) })), d ? 4 : 7);
      m.set({ sway: 0 });
    }
  },
};

const HYDRA = [hex('#B9A6FF'), hex('#8FC4FF'), hex('#FFA8CB')];
PROPS.planthydrangea = {
  shadows: [{ x: 0, z: 0, r: 1.05, h: 0.9, k: 0.42 }], solids: [],
  build(m, d, v) {
    if (d === 2) return;
    const col = HYDRA[Math.floor(v * 3) % 3];
    if (d) blob(m, 0, 0.35, 0, 0.95, 0.55, 0.95, G3, 7, 4);
    else { blob(m, 0, 0.38, 0, 0.82, 0.58, 0.82, G3, 10, 6); for (let k = 0; k < 9; k++) arch(m, k * 0.7 + v * 5, 0.45, 0.6, 0.55 + (k % 3) * 0.12, 0.2, k & 1 ? G1 : G3, G2, 0.15, 1); }
    for (let k = 0; k < (d ? 4 : 6); k++) {
      const a = k * 2.4 + v * 7, r = k ? 0.55 : 0, x = Math.cos(a) * r, z = Math.sin(a) * r, y = k ? 0.8 + (k % 2) * 0.14 : 1.12, R = k ? 0.33 : 0.4, c = mix(col, k & 1 ? W : C.lilac, 0.18);
      m.set({ sway: 0.12 });
      blob(m, x, y, z, R, R * 0.82, R, c, d ? 5 : 9, d ? 3 : 6, 0.5);
      if (!d) for (let q = 0; q < 6; q++) { const t = q * 1.05 + k, up = q ? 0.6 : 1, o = q ? Math.sqrt(1 - up * up) : 0; daisy(m, x + Math.cos(t) * o * R, y + up * R * 0.78, z + Math.sin(t) * o * R, 0.13, mix(c, W, 0.55), 4, t, null); }
      m.set({ sway: 0 });
    }
  },
};

PROPS.plantrose = {
  shadows: [{ x: 0, z: 0, r: 0.9, h: 0.9, k: 0.4 }], solids: [],
  build(m, d, v) {
    if (d === 2) return;
    const col = [C.rose, C.blush, C.peach, hex('#FF7FA0')][Math.floor(v * 4) % 4], leaf = hex('#55C295');
    blob(m, 0, 0.45, 0, 0.72, 0.62, 0.72, leaf, d ? 7 : 11, d ? 4 : 7);
    if (!d) { blob(m, 0.45, 0.28, 0.25, 0.45, 0.4, 0.45, leaf, 8, 5); blob(m, -0.42, 0.26, -0.22, 0.48, 0.4, 0.48, leaf, 8, 5); for (let k = 0; k < 6; k++) arch(m, k * 1.05 + v, 0.5, 0.45, 0.45, 0.13, G3, G2, 0.2, 1); }
    for (let k = 0; k < (d ? 5 : 10); k++) {
      const a = k * 2.4 + v * 8, up = 1 - (k / 11) * 0.85, o = Math.sqrt(1 - up * up), x = Math.cos(a) * o * 0.76, z = Math.sin(a) * o * 0.76, y = 0.45 + up * 0.66;
      if (d) { daisy(m, x, y, z, 0.2, col, 4, a, null); continue; }
      m.color(mix(col, C.plum, 0.08), 0.05).lathe(x, y - 0.06, z, [[0, 0.03], [0.07, 0.15], [0.16, 0.175]], 7, { capB: false, open: true });
      blob(m, x, y + 0.08, z, 0.1, 0.085, 0.1, mix(col, W, 0.22), 6, 4);
    }
  },
};

PROPS.plantwisteria = {
  shadows: [{ x: 0, z: 0, r: 2.2, h: 4, k: 0.4 }], solids: [{ x: 0, z: 0, r: 0.3, y0: 0, y1: 3 }],
  build(m, d, v) {
    const col = [hex('#C3A4FF'), hex('#FFB3D6'), hex('#A9D8FF')][Math.floor(v * 3) % 3];
    m.color(BARK).tube([[0, -0.4, 0], [0.32, 1.1, 0.05], [-0.18, 2.2, -0.05], [0, 3.1, 0]], 0.3, S(d, 8, 5, 4), 0.13);
    if (d === 2) { blob(m, 0, 3.6, 0, 1.9, 0.85, 1.9, col, 6, 4); blob(m, 0, 2.6, 0, 1.7, 1.1, 1.7, mix(col, W, 0.25), 6, 4); return; }
    m.set({ sway: 0.25 });
    if (d) { puff(m, 0, 3.65, 0, 1.6, mix(G2, col, 0.25), 2); puff(m, 1.1, 3.35, 0.4, 0.9, col, 2); puff(m, -1.1, 3.4, -0.4, 0.95, col, 2); }
    else {
      blob(m, 0, 3.7, 0, 1.55, 0.82, 1.55, hex('#8FE3A8'), 14, 9);
      for (let k = 0; k < 5; k++) { const a = k * 1.26 + v * 6; blob(m, Math.cos(a) * 1.15, 3.5 + (k % 2) * 0.22, Math.sin(a) * 1.15, 0.85, 0.52, 0.85, k & 1 ? col : mix(col, W, 0.3), 10, 6); }
    }
    const n = d ? 8 : 18;
    for (let k = 0; k < n; k++) { // hanging clusters, long and short
      const a = (k / n) * TAU + v * 3, r = 1.2 + (k * 3 % 4) * 0.22, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 3.4, len = 1.0 + (k * 5 % 4) * 0.34, c = k % 3 ? col : mix(col, W, 0.35);
      if (d) ribbon(m, [[x, y, z], [x * 1.05, y - len * 0.45, z * 1.05], [x * 1.03, y - len, z * 1.03]], [0.12, 0.2, 0.02], c, mix(c, W, 0.4), 0.9);
      else { m.set({ sway: 0.55 }); m.color(c, 0.1).loft([[0, 0.05], [0.2, 0.2], [0.38, 0.11], [0.56, 0.15], [0.76, 0.08], [1, 0.012]].map(([t, rr]) => ({ p: [x * (1 + t * 0.06), y - t * len, z * (1 + t * 0.06)], rx: rr, col: mix(c, W, t * 0.45) })), 5); }
    }
    m.set({ sway: 0 });
  },
};

PROPS.plantivy = { // stones wrapped in ivy
  shadows: [{ x: 0, z: 0, r: 1.1, h: 0.8, k: 0.42 }], solids: [{ x: 0, z: 0, r: 0.7, y0: 0, y1: 0.95 }],
  build(m, d, v) {
    if (d === 2) return;
    const stone = [hex('#D9CBF0'), hex('#C9D4F2'), hex('#E8D8EA')][Math.floor(v * 3) % 3];
    const rocks = [[0, 0.32, 0, 0.8, 0.66, 0.72], [0.72, 0.18, 0.28, 0.48, 0.38, 0.46], [-0.6, 0.14, -0.35, 0.4, 0.3, 0.42]];
    rocks.slice(0, d ? 2 : 3).forEach(([x, y, z, rx, ry, rz]) => blob(m, x, y, z, rx, ry, rz, stone, d ? 7 : 11, d ? 4 : 7, 0.4, 0.22));
    const n = d ? 8 : 30;
    for (let k = 0; k < n; k++) { // little leaves lying on the stones, climbing in two tongues
      const [x, y, z, rx, ry, rz] = rocks[k % 5 === 4 ? 1 : 0], t = (k % 10) / 10, a = v * 9 + (k % 2 ? 2.6 : 0) + Math.sin(k * 1.7) * 0.7, b = -0.25 + t * 1.55;
      const nx = Math.cos(a) * Math.cos(b), ny = Math.sin(b), nz = Math.sin(a) * Math.cos(b), px = x + nx * rx * 1.05, py = y + ny * ry * 1.05, pz = z + nz * rz * 1.05, s = 0.14 + (k % 3) * 0.035;
      let ux = -nz, uz = nx; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l; const vx = ny * uz, vy = nz * ux - nx * uz, vz = -ny * ux;
      const col = k % 3 === 0 ? G3 : k % 3 === 1 ? G1 : G2, at = (p, q, c) => m.v(px + ux * p * s + vx * q * s, py + vy * q * s, pz + uz * p * s + vz * q * s, nx, ny * 0.8 + 0.3, nz, 0, 0, c);
      const a0 = at(0, -1, col), a1 = at(-0.85, 0.1, col), a2 = at(0, 1.1, mix(col, W, 0.35)), a3 = at(0.85, 0.1, col);
      face(m, a0, a1, a2); face(m, a0, a2, a3);
    }
    if (!d) for (let k = 0; k < 4; k++) daisy(m, Math.cos(k * 1.8 + v) * 0.5, 0.82 - (k % 2) * 0.2, Math.sin(k * 1.8 + v) * 0.5, 0.11, k & 1 ? W : C.blush, 5, k);
  },
};

PROPS.plantbed = { // v < 0.5 tulips, else lavender
  shadows: [{ x: 0, z: 0, r: 1.2, h: 0.4, k: 0.3 }], solids: [],
  build(m, d, v) {
    if (d === 2) return;
    const tulip = v < 0.5;
    m.color(hex('#C9909A')).lathe(0, -0.25, 0, [[0, 1.2], [0.31, 1.12], [0.37, 0.9], [0.38, 0.05]], d ? 9 : 18);
    if (!d) for (let k = 0; k < 11; k++) { const a = (k / 11) * TAU; blob(m, Math.cos(a) * 1.12, 0.08, Math.sin(a) * 1.12, 0.17, 0.13, 0.17, k & 1 ? CREAM : hex('#E3D3F2'), 6, 4); }
    const n = d ? 7 : tulip ? 17 : 19;
    for (let k = 0; k < n; k++) {
      const a = k * 2.4, r = Math.sqrt((k + 0.5) / n) * 0.9, x = Math.cos(a) * r, z = Math.sin(a) * r, h = tulip ? 0.52 + (k % 3) * 0.08 : 0.42 + (k % 4) * 0.07;
      const col = tulip ? [C.rose, C.butter, C.peach, hex('#FF8FC0')][Math.floor(v * 16 + (r > 0.55 ? 1 : 0)) % 4] : k % 3 ? C.lilac : hex('#A98BF5');
      m.set({ sway: 0.12 });
      if (!d) { ribbon(m, [[x, 0.05, z], [x, h, z]], [0.03, 0.025], G3); if (k % 2 === 0) ribbon(m, [[x, 0.08, z], [x + Math.cos(a) * 0.16, h * 0.72, z + Math.sin(a) * 0.16]], [0.07, 0.008], G1, G2); }
      if (tulip) m.color(col, 0.06).lathe(x, h - 0.04, z, [[0, 0.03], [0.08, 0.12], [0.2, 0.115], [0.27, 0.07]], d ? 4 : 7, { capB: true });
      else m.color(col, 0.08).lathe(x, h - 0.06, z, [[0, 0.035], [0.13, 0.095], [0.32, 0.07], [0.46, 0.01]], d ? 3 : 6, { capB: false });
      m.set({ sway: 0 });
    }
  },
};

PROPS.planttoad = { // a fairy ring of toadstools
  shadows: [], solids: [],
  build(m, d, v) {
    if (d === 2) return;
    const col = [C.rose, C.peach, hex('#FF7F8E'), C.lilac][Math.floor(v * 4) % 4], n = d ? 6 : 9;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + v * 3, x = Math.cos(a) * 1.15, z = Math.sin(a) * 1.15, s = 0.7 + (k * 5 % 4) * 0.17, h = 0.32 * s, R = 0.24 * s;
      if (!d) m.color(CREAM).lathe(x, -0.1, z, [[0, R * 0.42], [h * 0.5, R * 0.28], [h + 0.1, R * 0.34]], 6, { capB: false });
      m.color(col, 0.12).lathe(x, h - 0.03, z, d ? [[0, R], [R * 0.75, 0.02]] : [[0, R * 0.55], [0.02, R], [R * 0.38, R * 0.86], [R * 0.68, R * 0.48], [R * 0.76, 0.012]], d ? 5 : 10, { capB: false });
      if (!d) for (let q = 0; q < 3; q++) { const b = q * 2.1 + k; daisy(m, x + Math.cos(b) * R * 0.5, h + R * 0.6, z + Math.sin(b) * R * 0.5, R * 0.2, W, 3, b, null); }
    }
    if (!d) for (let k = 0; k < 5; k++) daisy(m, Math.cos(k * 1.3) * 0.5, 0.06, Math.sin(k * 1.3) * 0.5, 0.13, k & 1 ? W : C.butter, 5, k);
  },
};

PROPS.plantlog = { // a hollow log with moss and mushrooms
  shadows: [{ x: 0, z: 0, r: 1.3, h: 0.9 }], solids: [{ x: 0, z: 0, hx: 1.35, hz: 0.55, ry: 0, y0: 0, y1: 0.95, platform: 1 }],
  build(m, d, v) {
    if (d === 2) return;
    const seg = d ? 7 : 16, bark = hex('#B98088'), wood = hex('#F2C9A8'), y = 0.46;
    const ring = (x, r, col) => ({ p: [x, y, 0], rx: r, col });
    m.color(bark).loft((d ? [[-1.45, 0.58], [1.45, 0.54]] : [[-1.45, 0.6], [-1.1, 0.53], [0, 0.55], [1.2, 0.52], [1.45, 0.57]]).map(([x, r]) => ring(x, r, bark)), seg, { capA: false, capB: false });
    m.color(hex('#6E4560')).loft([ring(1.44, 0.4, hex('#6E4560')), ring(-1.44, 0.4, hex('#6E4560'))], seg, { capA: false, capB: false }); // the inside, seen from either end
    for (const x of [-1.45, 1.45]) {
      const n = x < 0 ? -1 : 1, r0 = x < 0 ? 0.6 : 0.57, ids = [];
      for (let k = 0; k <= seg; k++) { const a = (k / seg) * TAU, c = Math.cos(a), s = Math.sin(a); ids.push([m.v(x, y + c * r0, s * r0, n, 0, 0, 0, 0, mix(wood, C.plum, 0.08)), m.v(x, y + c * 0.4, s * 0.4, n, 0, 0, 0, 0, mix(wood, W, 0.25))]); }
      for (let k = 0; k < seg; k++) { face(m, ids[k][0], ids[k + 1][0], ids[k + 1][1]); face(m, ids[k][0], ids[k + 1][1], ids[k][1]); }
    }
    for (const [x, rx] of d ? [[-0.3, 0.7]] : [[-0.6, 0.55], [0.15, 0.42], [0.85, 0.3]]) blob(m, x, 0.97, 0.02, rx, 0.13, 0.36, hex('#A6EBC0'), d ? 6 : 10, d ? 4 : 5);
    if (d) return;
    m.color(bark).tube([[0.5, 0.8, -0.2], [0.75, 1.15, -0.45], [0.8, 1.35, -0.5]], 0.12, 6, 0.07); daisy(m, 0.82, 1.4, -0.5, 0.2, C.blush, 5, 0);
    for (const [x, z, s] of [[-1.1, 0.72, 1], [-0.75, 0.82, 0.65], [1.0, -0.75, 0.85]]) { m.color(CREAM).cyl(x, -0.1, z, 0.06 * s, 0.34 * s + 0.1, 5); m.color(C.peach, 0.15).lathe(x, 0.32 * s, z, [[0, 0.2 * s], [0.08 * s, 0.18 * s], [0.17 * s, 0.01]], 9, { capB: false }); }
  },
};

// ================================================================== where they grow
const BIG = ['blossom', 'swirl', 'pine', 'bigshroom'];          // the foot of these is a good place
const FRIENDLY = new Set([...BIG, 'bush', 'rock', 'glowshroom', 'palm', 'shell', 'crystal']); // grass and flowers may crowd these
const R_OF = { plantfern: 1.1, plantreeds: 1.2, plantpampas: 0.9, planthydrangea: 1.0, plantrose: 0.9, plantwisteria: 2.2, plantivy: 1.1, plantbed: 1.2, planttoad: 1.3, plantlog: 1.5 };
const SOLID = new Set(['plantwisteria', 'plantivy', 'plantlog']);

/** everywhere a plant must keep away from: things, people, animals, stars and lamps */
function taken(world) {
  const cell = 8, map = new Map(), key = (x, z) => Math.floor(x / cell) * 4096 + Math.floor(z / cell);
  const add = (x, z, r, hard = 0) => { const k = key(x, z); if (!map.has(k)) map.set(k, []); map.get(k).push([x, z, r, hard]); };
  for (const p of world.props) {
    if (p.type.startsWith('plant') || p.y > world.height(p.x, p.z) + 6) continue;
    let reach = 0.6; for (const q of PROPS[p.type].solids) reach = Math.max(reach, Math.hypot(q.x, q.z) + (q.r || Math.hypot(q.hx, q.hz)));
    reach *= p.s;
    const friendly = FRIENDLY.has(p.type);
    add(p.x, p.z, friendly ? (p.type === 'bigshroom' ? 1.0 : BIG.includes(p.type) || p.type === 'palm' ? 0.55 : 0.8) * p.s : p.type === 'house' ? 8 : p.type === 'lamp' || p.type === 'fence' || p.type === 'sunflower' || p.type === 'lily' ? reach + 0.6 : Math.max(5, reach + 2.5));
  }
  const keep = [...world.spawn, ...world.ponySpots, ...world.npcSpots].map(([x, z]) => [x, z, 4]).concat(world.carSpots.map(([x, z]) => [x, z, 6]));
  for (const [x, z, r] of keep) add(x, z, r, 1);
  const life = layoutLife(world);
  for (const h of life.herds) for (const [x, z] of h.spots) add(x, z, 1.6, 1);
  for (const f of life.flocks) for (const [x, z] of f) add(x, z, 2.4, 1);
  for (const f of life.folk) if (f.x !== undefined) add(f.x, f.z, (f.r || 0) + 2.4, 1);
  for (const [x, y, z] of world.stars) if (y - world.height(x, z) < 5) add(x, z, 1.6, 1);
  return {
    add,
    free(x, z, r, solid) {
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
        const list = map.get(key(x + a * cell, z + b * cell)); if (!list) continue;
        for (const [px, pz, pr, hard] of list) { const need = pr + (hard && solid ? r + 1.2 : r * 0.7); if ((x - px) ** 2 + (z - pz) ** 2 < need * need) return false; }
      }
      return true;
    },
  };
}

export function layoutFoliage(world) {
  const r = rng(20270114), T = world.T, map = taken(world), lake = { x: -112, z: -82 };
  world.plantFrom = world.props.length;
  /** dry, off every road and path, out of the courts, and nothing in the way */
  const fits = (type, x, z, { wet = false, isle = false } = {}) => {
    const h = world.height(x, z), rad = R_OF[type], solid = SOLID.has(type);
    if (wet ? h > -0.08 || h < -0.55 : h < (type === 'plantreeds' ? 0.12 : 0.75)) return false;
    if (T.roadDist(x, z) < ROAD_HALF + rad + (solid ? 2.2 : 1.1) || T.pathDist(x, z) < ROAD_HALF + rad + (solid ? 2.2 : 1.1)) return false;
    if (!isle && (Math.hypot(x, z - 10) < 40 || Math.hypot(x, z + 140) < 31 || cleared(x, z) || farmClear(x, z))) return false;
    for (const q of world.lanternSpots) if (Math.hypot(x - q[0], z - q[1]) < 5.5) return false;
    // the paths of lily pads across Mirror Lake start from these three bearings
    const dl = Math.hypot(x - lake.x, z - lake.z); if (dl < 36) { const a = Math.atan2(z - lake.z, x - lake.x); for (const b of [0.44, 2.4, -1.7]) if (Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) * dl < 4.5) return false; }
    if (!wet && Math.abs(world.height(x + rad, z) - world.height(x - rad, z)) + Math.abs(world.height(x, z + rad) - world.height(x, z - rad)) > rad * 1.3) return false;
    return map.free(x, z, rad, solid);
  };
  const count = {};
  const plant = (type, x, z, o = {}, how = {}) => {
    if (!fits(type, x, z, how)) return false;
    const s = o.s ?? 0.85 + r() * 0.35, y = how.wet ? 0 : world.height(x, z) - 0.04;
    world.put(type, x, z, { v: o.v ?? r(), s, ry: o.ry ?? r() * TAU, y });
    map.add(x, z, R_OF[type] * s * 0.65, SOLID.has(type) ? 1 : 0); count[type] = (count[type] || 0) + 1;
    return true;
  };
  /** one or two kinds together: a lead, then friends round it */
  const group = (x, z, lead, friends, n, how = {}) => {
    if (!plant(lead, x, z, {}, how)) return 0;
    let made = 1; const v = r();
    for (let k = 0; k < n * 4 && made <= n; k++) {
      const type = friends[made % friends.length], a = r() * TAU, d = (R_OF[lead] + R_OF[type]) * (0.62 + r() * 0.5);
      if (plant(type, x + Math.cos(a) * d, z + Math.sin(a) * d, { s: 0.65 + r() * 0.3, v: type === lead ? v : r() }, how)) made++;
    }
    return made;
  };
  const budget = (tries, groups, f) => { for (let k = 0, made = 0; k < tries && made < groups; k++) if (f()) made++; };
  const onIsland = (lo, hi) => { const a = r() * TAU, d = Math.sqrt(lo * lo + r() * (hi * hi - lo * lo)); return [Math.cos(a) * d, Math.sin(a) * d]; };

  // --- round Mirror Lake: reeds on the bank, water plants in the shallows
  budget(400, 12, () => { const a = r() * TAU, d = 24 + r() * 12, x = lake.x + Math.cos(a) * d, z = lake.z + Math.sin(a) * d; return group(x, z, 'plantreeds', ['plantreeds', 'plantfern'], 1); });
  budget(400, 7, () => { const a = r() * TAU, d = 23 + r() * 9, x = lake.x + Math.cos(a) * d, z = lake.z + Math.sin(a) * d; return plant('plantreeds', x, z, { v: 0.67 + r() * 0.32 }, { wet: true }); });
  // --- the sea shore
  budget(900, 13, () => { const a = r() * TAU; for (let d = 236; d > 150; d -= 1) { const x = Math.cos(a) * d, z = Math.sin(a) * d, h = world.height(x, z); if (h > 0.5 + r() * 1.2) return group(x, z, r() < 0.5 ? 'plantpampas' : 'plantreeds', ['plantpampas', 'plantreeds'], 1); } return 0; });
  // --- at the foot of trees
  const trees = world.props.slice(0, world.plantFrom).filter((p) => BIG.includes(p.type) && Math.hypot(p.x, p.z) < 205);
  budget(600, 44, () => {
    const t = trees[Math.floor(r() * trees.length)], a = r() * TAU, wood = Math.hypot(t.x + 138, t.z - 58) < 55;
    const lead = wood ? (r() < 0.5 ? 'planttoad' : r() < 0.7 ? 'plantfern' : 'plantlog') : ['plantfern', 'plantfern', 'planthydrangea', 'planttoad', 'plantrose'][Math.floor(r() * 5)];
    const d = (t.type === 'bigshroom' ? 1.6 : 1.1) + R_OF[lead] * 0.8;
    return group(t.x + Math.cos(a) * d, t.z + Math.sin(a) * d, lead, ['plantfern', lead === 'planttoad' ? 'plantfern' : lead], 1);
  });
  // --- beds and roses at the bends of roads, on the outside of the turn
  const bends = [];
  for (const road of T.roads) for (let k = 6; k < road.length - 6; k += 3) {
    const a = road[k - 5], b = road[k], c = road[k + 5], t = Math.atan2((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]), (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]));
    if (Math.abs(t) > 0.16) { const dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz) || 1, side = t > 0 ? 1 : -1; bends.push([b[0] + dz / l * side * (ROAD_HALF + 3), b[1] - dx / l * side * (ROAD_HALF + 3)]); }
  }
  budget(300, 18, () => { const [x, z] = bends[Math.floor(r() * bends.length)]; const lead = ['plantbed', 'plantbed', 'plantrose', 'planthydrangea'][Math.floor(r() * 4)]; return group(x + (r() - 0.5) * 4, z + (r() - 0.5) * 4, lead, [lead === 'plantbed' ? 'plantrose' : lead, 'plantbed'], lead === 'plantbed' ? 1 : 2); });
  // --- willows where there is room, each with something soft at its feet
  budget(900, 11, () => { const [x, z] = onIsland(50, 196); return group(x, z, 'plantwisteria', ['plantfern', 'planthydrangea', 'plantbed'], 2); });
  // --- ivy stones, plume grass and lavender out in the open
  budget(900, 14, () => { const [x, z] = onIsland(42, 200); return group(x, z, 'plantivy', ['plantfern', 'plantpampas'], 1); });
  budget(900, 10, () => { const [x, z] = onIsland(48, 196); return group(x, z, 'plantpampas', ['plantpampas', 'plantbed'], 2); });
  budget(900, 5, () => { const [x, z] = onIsland(45, 190); return group(x, z, 'plantlog', ['plantfern', 'planttoad'], 2); });
  // --- the welcome: a few showy bushes just outside the plaza, where every game starts
  budget(500, 10, () => { const [x, z] = onIsland(0, 20), a = Math.atan2(z, x), d = 41 + r() * 9; return group(Math.cos(a) * d, 10 + Math.sin(a) * d, r() < 0.5 ? 'planthydrangea' : 'plantrose', ['plantbed', 'plantfern'], 1); });

  // --- the edges of the far isles, only where nothing else stands
  for (const i of ISLES) budget(160, 7, () => {
    const a = r() * TAU, d = i.r * (0.62 + r() * 0.26), x = i.x + Math.cos(a) * d, z = i.z + Math.sin(a) * d;
    const lead = ['plantpampas', 'plantfern', 'planthydrangea', 'plantreeds', 'plantrose'][Math.floor(r() * 5)];
    return group(x, z, lead, [lead, 'plantfern'], 1, { isle: true });
  });
  return count;
}
