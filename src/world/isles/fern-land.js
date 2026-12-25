// Fernwild Isle: the lie of the land. Pure numbers, no props: terrain.js reads this before anything is built.
// All coordinates here are local: 0, 0 is the middle of the isle. The coast and beach are made by terrain.js outside r - 14.
// The places the props and the game share are written down here, once. +z is where the causeway arrives.
import { fbm, noise, sat, smooth, lerp } from '../../core/math.js';
import { hex, mix } from '../../brand.js';

const AT = { x: 131, z: -325, r: 78 };

/** Heart Hill: a soft green volcano with a crater you can walk into. It puffs hearts, never smoke. */
export const HILL = { x: 4, z: -36, r: 25, rim: 7.5, h: 16, bowl: 2.8 };
export const FALLS = { x: -28, z: -17, ry: Math.atan2(6, 5.5) };
export const POOL = { x: -22, z: -11.5, r: 5.4 };
export const POND = { x: -42, z: 6, r: 3.2 };
export const STREAM = [[-25, -7.5], [-27.5, -3.5], [-32, -0.8], [-36.5, 1.2], [-40.5, 4.6]];
export const NEST = { x: -30, z: 22, r: 3.6 };
export const DRUMS = { x: 20, z: 24, r: 3.7, n: 6, top: 0.55 };
export const PERCH = { x: 8, z: 28, top: 0.45 };
/** the three canopy trees: [x, z, deck height above their foot]; and the foot of each ramp */
export const TREES = [[34, 17, 6], [45, -1, 9], [30, -12, 6]];
export const DECK_R = 3.3;
export const RAMP_FOOT = [[26.5, 33.5], [18.8, -13]];
/** the mud slide, from the top down to the puddle */
export const MUD = [[13.2, -33.6], [16.8, -33.8], [20.6, -32.4], [24, -30], [27.4, -28.6], [31.4, -27]];
/** the long neck's walk round the isle: it starts where it rests, by the causeway, and goes anticlockwise seen from above */
export const LOOP = [[9, 48], [-7, 50], [-27, 44], [-42, 31], [-52, 10], [-49, -16], [-37, -40], [-19, -53], [0, -58], [18, -55], [34, -46], [49, -27], [56, -2], [50, 24], [34, 43]];

/** how far out on the hill, with soft flutes so the slopes are not a plain cone */
export function hillD(x, z) {
  const dx = x - HILL.x, dz = z - HILL.z, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
  return d * (1 + 0.055 * Math.sin(a * 7 + d * 0.16) * smooth(4, 12, d));
}
function hillHeight(x, z) {
  const d = hillD(x, z), { r, rim, h, bowl } = HILL;
  if (d >= r) return 0;
  const lip = 0.7 * Math.exp(-(((d - rim) / 1.3) ** 2));
  if (d >= rim) return h * ((r - d) / (r - rim)) ** 1.35 + lip;
  const u = d / rim;
  return h - bowl * (1 - u * u) + lip;
}
/** distance to a path of [x, z] points */
export function along(path, x, z) {
  let best = 1e9;
  for (let k = 0; k < path.length - 1; k++) {
    const [ax, az] = path[k], [bx, bz] = path[k + 1], dx = bx - ax, dz = bz - az, t = sat(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
/** flat places for things to stand on: [x, z, radius, height, soft edge] */
const FLATS = [
  [POOL.x, POOL.z, 7, 3.25, 5], [-27.5, -3.5, 2.6, 3.25, 4], [-32, -0.8, 2.6, 3.25, 4], [-36.5, 1.2, 2.6, 3.25, 4], [POND.x, POND.z, 4.6, 3.25, 4],
  [FALLS.x, FALLS.z, 7, 3.25, 5], [NEST.x, NEST.z, 5.5, 3.5, 5], [DRUMS.x, DRUMS.z, 6, 3.55, 4], [PERCH.x, PERCH.z, 3, 3.6, 3],
  ...TREES.map(([x, z]) => [x, z, 4.6, 3.4, 4]), ...RAMP_FOOT.map(([x, z]) => [x, z, 2.5, 3.4, 3]),
];
function land(x, z, q) {
  let h = 3.4 + (fbm(x * 0.035 + 131, z * 0.035 - 325, 3) - 0.5) * 2.2 * Math.min(1, q / 30);
  for (const [fx, fz, r, y, soft] of FLATS) {
    const d = Math.hypot(x - fx, z - fz);
    if (d < r + soft) h = lerp(y, h, smooth(r, r + soft, d));
  }
  return h + hillHeight(x, z);
}
/** the height the terrain mesh really has at a local point: the same 2 m triangles as terrain.js, for things that hug the slope */
export function gridHeight(x, z) {
  const gx = (x + AT.x + 512) / 2, gz = (z + AT.z + 512) / 2, i = Math.floor(gx), j = Math.floor(gz), u = gx - i, v = gz - j;
  const at = (a, b) => { const lx = a * 2 - 512 - AT.x, lz = b * 2 - 512 - AT.z; return land(lx, lz, Math.hypot(lx, lz)); };
  const p = at(i + 1, j), r = at(i, j + 1);
  if (u + v < 1) { const o = at(i, j); return o + (p - o) * u + (r - o) * v; }
  const d = at(i + 1, j + 1);
  return d + (r - d) * (1 - u) + (p - d) * (1 - v);
}

/** the flowery trail that winds up Heart Hill: s 0 at the foot to 1 at the rim */
export const TRAIL_TURNS = 1.2, TRAIL_FROM = 23.5;
export function trailAt(s) {
  const a = Math.PI / 2 + s * TRAIL_TURNS * Math.PI * 2, d = TRAIL_FROM - (TRAIL_FROM - HILL.rim - 0.3) * s;
  return [HILL.x + Math.cos(a) * d, HILL.z + Math.sin(a) * d];
}
function trailDist(x, z) {
  const dx = x - HILL.x, dz = z - HILL.z, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
  if (d > TRAIL_FROM + 2) return 9;
  let best = 9;
  const base = ((a - Math.PI / 2) / (Math.PI * 2) + 2) % 1;
  for (let n = 0; n < 2; n++) {
    const s = (base + n) / TRAIL_TURNS;
    if (s <= 1) best = Math.min(best, Math.abs(d - (TRAIL_FROM - (TRAIL_FROM - HILL.rim - 0.3) * s)));
  }
  return best;
}

const LUSH = hex('#5FCB8C'), LIGHT = hex('#A9E78E'), DEEP = hex('#3FAE8A'), BLUEGREEN = hex('#52C4B0');
const WARM = hex('#EDBBA6'), ROSY = hex('#FF9FB4'), GLOW = hex('#FF7FB8'), CREAM = hex('#FFE9C8'), PEBBLE = hex('#F6C9B8');
const SAND = hex('#F7D8AE'), STRAW = hex('#EFD488'), BED = hex('#57B9AE'), MOSS = hex('#47B488'), MUDDY = hex('#C68A80');

function ground(x, z, h, n1, n2) {
  if (h < 2) return null; // the beach is the beach
  const patchy = noise(x * 0.16 + 9, z * 0.16 - 4);
  let c = mix(LUSH, LIGHT, smooth(0.36, 0.66, n1)), grow = 1, k = 0.92;
  c = mix(c, DEEP, smooth(0.58, 0.82, patchy));
  c = mix(c, BLUEGREEN, smooth(0.62, 0.86, noise(x * 0.07 - 21, z * 0.07 + 5)) * 0.8);
  c = mix(c, LIGHT, n2 * 0.18);

  const d = hillD(x, z);
  if (d < HILL.r + 1) { // the hill: leafy ribs below, warm rose rock above, a glowing bowl on top
    const t = sat((h - 3.6) / HILL.h), a = Math.atan2(z - HILL.z, x - HILL.x);
    const rib = 0.5 + 0.5 * Math.sin(a * 7 + d * 0.16 + 1.57);
    c = mix(c, mix(DEEP, LIGHT, rib), smooth(0.04, 0.2, t) * 0.75);
    c = mix(c, mix(WARM, hex('#D9B0E0'), 1 - rib), smooth(0.5, 0.78, t + (n1 - 0.5) * 0.24));
    c = mix(c, ROSY, smooth(0.8, 0.95, t + (n1 - 0.5) * 0.12));
    if (d < HILL.rim + 0.8) {
      c = mix(c, GLOW, 1 - smooth(2.5, HILL.rim - 0.8, d));
      c = mix(c, CREAM, smooth(1.4, 0.3, Math.abs(d - HILL.rim)));
    }
    grow = 1 - smooth(0.25, 0.6, t);
    k = 0.96;
    const tr = trailDist(x, z);
    if (tr < 1.6 && d > HILL.rim - 0.5) {
      const w = 1 - smooth(0.9, 1.5, tr);
      c = mix(c, mix(CREAM, PEBBLE, smooth(0.5, 0.8, noise(x * 1.3, z * 1.3))), w); grow *= 1 - w;
    }
  }
  const mud = along(MUD, x, z);
  if (mud < 2.6) { const w = 1 - smooth(1.4, 2.4, mud); c = mix(c, mix(MUDDY, PEBBLE, n2 * 0.4), w); grow *= 1 - w; k = 0.96; }
  const end = Math.hypot(x - MUD[MUD.length - 1][0], z - MUD[MUD.length - 1][1]);
  if (end < 4) { const w = 1 - smooth(2.4, 3.8, end); c = mix(c, MUDDY, w); grow *= 1 - w; }

  const water = Math.min(Math.hypot(x - POOL.x, z - POOL.z) - POOL.r, Math.hypot(x - POND.x, z - POND.z) - POND.r, along(STREAM, x, z) - 1.1);
  if (water < 2.2) {
    c = mix(c, MOSS, (1 - smooth(0.6, 2.2, water)) * 0.85);
    if (water < 0.2) { c = mix(c, BED, 1 - smooth(-0.4, 0.2, water)); grow = 0; k = 1; } else grow *= smooth(0.2, 1.4, water);
  }
  const drums = Math.hypot(x - DRUMS.x, z - DRUMS.z);
  if (drums < 7) {
    const w = 1 - smooth(5.4, 6.4, drums + (n1 - 0.5) * 2);
    let s = mix(SAND, PEBBLE, smooth(0.4, 0.7, noise(x * 0.8, z * 0.8)) * 0.6);
    s = mix(s, hex('#FFB7C9'), smooth(0.5, 0.15, Math.abs(drums - 1.8)));
    c = mix(c, s, w); grow *= 1 - w; k = 0.96;
  }
  const nest = Math.hypot(x - NEST.x, z - NEST.z);
  if (nest < 6) { const w = 1 - smooth(3.6, 5.4, nest + (n2 - 0.5) * 1.5); c = mix(c, mix(STRAW, SAND, n2), w); grow *= 1 - w; }
  return { c, k, grow };
}

export default {
  id: 'fern', name: 'Fernwild Isle', icon: '🦕', x: AT.x, z: AT.z, r: AT.r, color: '#8BD67A', grass: '#7FCF8A',
  lantern: [0, 12],                     // where its Heart Lantern stands
  way: [[40, -112], [66, -164], [88, -214], [112, -272], [131, -325]], // the causeway from the first island, in world coordinates
  paths: [                              // more paths, each a list of local [x, z]
    [[0, 0], [-8, 8], [-16, 17], [-24, 21]],            // to the egg nest
    [[0, 0], [9, 9], [14, 17], [17, 21]],                // to the drum ring
    [[0, 0], [-7, -4], [-13, -6.5], [-17, -8]],          // to the waterfall pool
  ],
  /** height in metres at a local point; q = distance from the middle */
  land,
  /** paint your own ground: return { c: [r, g, b], k: how strongly 0..1, grow: flowers 0..1 }, or null for grass */
  ground,
};
