// Coral Crown Lagoon: the lie of the land. Pure numbers, no props: terrain.js reads this before anything is built.
// All coordinates here are local: 0, 0 is the middle of the isle. The coast and beach are made by terrain.js outside r - 14.
import { fbm, lerp, smooth, noise } from '../../core/math.js';
import { hex, mix } from '../../brand.js';

export const GROUND = 2.6;   // height of the dry ring
/** a place on the isle from a bearing in degrees (0 is +z, 90 is +x) and a distance */
export const at = (deg, r) => [Math.sin(deg * Math.PI / 180) * r, Math.cos(deg * Math.PI / 180) * r];
export const ENTRY = 155;    // the bearing the causeway comes in on; the palace faces it

export const LANTERN = [0, -52];
export const ARRIVE = at(ENTRY, 50);
export const TOWER = at(105, 57), TWIN = at(62, 55), SHIP = at(28, 57), PIT = at(358, 56), FOUNT = at(312, 56);
export const HUTS = [215, 237, 259].map((a) => at(a, 57));

// places kept flat for buildings; everywhere else the sand may rise into dunes
const FLAT = [[...ARRIVE, 9], [...LANTERN, 7], [...at(ENTRY, 36), 7], [...TOWER, 11], [...TWIN, 9], [...at(48, 57), 8],
  [...SHIP, 12], [...at(25, 47), 6], [...PIT, 11], [...FOUNT, 10], ...HUTS.map((h) => [...h, 8]), ...HUTS.map((_, k) => [...at(215 + k * 22, 49), 4])];

/** the lagoon bed and shore, by distance from the middle */
const profile = (q) => (q < 17 ? -2.7 : q < 26 ? lerp(-2.7, -0.9, smooth(17, 26, q)) : q < 31 ? lerp(-0.9, 1.35, smooth(26, 31, q)) : lerp(1.35, GROUND, smooth(31, 36, q)));

const ring = (pts) => pts.map(([a, r]) => at(a, r));
const SEA = { shallow: hex('#93EFDC'), deep: hex('#3FC3D6'), foam: hex('#E4FFF4'), reef: [hex('#FF93B4'), hex('#B79CFF'), hex('#FFC27A')] };
const SANDS = { a: hex('#FFE9C8'), b: hex('#FFD9BE'), c: hex('#FFF4E2'), wet: hex('#F4CFA4'), rose: hex('#FFC9D6'), lilac: hex('#D9C9FF'), mint: hex('#BDF0DC'), edge: hex('#FF9FC6') };

/** a round mosaic: scalloped rings of colour, for the plazas */
function mosaic(x, z, cx, cz, R, cols) {
  const dx = x - cx, dz = z - cz, q = Math.hypot(dx, dz); if (q > R + 0.6) return null;
  const a = Math.atan2(dz, dx), wave = Math.abs(Math.sin(a * 6)) * 0.9, band = Math.floor((q + wave) / (R / 5));
  let c = cols[((band % cols.length) + cols.length) % cols.length];
  const line = Math.abs(((q + wave) / (R / 5)) % 1 - 0.5) > 0.4;
  if (line) c = SANDS.c;
  if (q > R - 0.7) c = SANDS.edge;
  return { c, k: 1 - smooth(R, R + 0.6, q), grow: 0 };
}

export default {
  id: 'coral', name: 'Coral Crown Lagoon', icon: '🐠', x: -164, z: 309, r: 78, color: '#5FD6D0', grass: '#A8E8B8',
  lantern: LANTERN,                   // where its Heart Lantern stands
  way: [[-78,112],[-98,162],[-118,214],[-136,248],[-142.5,262]], // the causeway from the first island, in world coordinates
  paths: [
    // the ring walk round the lagoon
    ring(Array.from({ length: 19 }, (_, k) => [ENTRY + k * 20, 45])),
    // from the welcome arch straight down to the pearl bridge
    [at(ENTRY, 51.8), at(ENTRY, 45), at(ENTRY, 37)],
    // to the turtle jetty
    [at(270, 45), at(270, 38)],
  ],
  /** height in metres at a local point; q = distance from the middle */
  land(x, z, q) {
    let h = profile(q);
    if (q > 34) {
      let open = smooth(34, 40, q) * smooth(4, 9, Math.abs(q - 45)); // the ring walk stays level
      for (const [fx, fz, r] of FLAT) open *= smooth(r, r + 5, Math.hypot(x - fx, z - fz));
      h += Math.max(-0.15, (fbm(x * 0.065 + 11, z * 0.065 + 3, 3) - 0.42) * 7) * open;
    }
    return h;
  },
  /** paint your own ground: return { c: [r, g, b], k: how strongly 0..1, grow: flowers 0..1 }, or null for grass */
  ground(x, z, h, n1, n2) {
    const q = Math.hypot(x, z);
    if (q < 30.5 && h < 0.45) { // the lagoon bed: turquoise, with soft reefs and lacy light
      let c = mix(SEA.shallow, SEA.deep, smooth(-0.3, -2.4, h) || smooth(0.3, 2.4, -h));
      const blot = noise(x * 0.23 + 4, z * 0.23);
      if (blot > 0.66 && q > 14) c = mix(c, SEA.reef[Math.floor(noise(x * 0.07, z * 0.07 + 9) * 7) % 3], smooth(0.66, 0.78, blot) * 0.8);
      const lace = Math.abs(Math.sin(x * 0.55 + Math.sin(z * 0.4) * 2) + Math.sin(z * 0.62 + Math.sin(x * 0.35) * 2));
      c = mix(c, SEA.foam, (1 - smooth(0, 0.35, lace)) * 0.35);
      return { c: mix(c, SANDS.a, smooth(-0.35, 0.45, h)), k: 1, grow: 0 };
    }
    const m = mosaic(x, z, ...ARRIVE, 8.5, [SANDS.rose, SANDS.a, SANDS.mint, SANDS.a, SANDS.lilac])
      || mosaic(x, z, ...FOUNT, 9, [SEA.shallow, SANDS.c, SANDS.rose, SANDS.c, SANDS.mint]);
    if (m) return m;
    { // the sandcastle pit: raked wet sand
      const d = Math.hypot(x - PIT[0], z - PIT[1]);
      if (d < 9) return { c: mix(SANDS.wet, SANDS.a, 0.5 + 0.5 * Math.sin(d * 3.4)), k: 1 - smooth(7.8, 9, d), grow: 0 };
    }
    // pale coral sand with wind ripples; meadows of mint grass here and there inland
    const meadow = smooth(0.54, 0.62, fbm(x * 0.05 + 31, z * 0.05 + 7, 3)) * smooth(36, 40, q) * smooth(1.6, 2.4, h);
    let c = mix(SANDS.a, SANDS.b, smooth(0.35, 0.7, n1));
    const ripple = Math.sin((x * 0.8 + z * 0.5) * 1.5 + Math.sin(z * 0.23) * 4 + n1 * 6);
    c = mix(c, SANDS.c, smooth(0.55, 1, ripple) * 0.75);
    if (q < 36) c = mix(c, SANDS.wet, (1 - smooth(0.4, 1.3, h)) * 0.7);
    if (n2 > 0.82) c = mix(c, SANDS.rose, (n2 - 0.82) * 3);
    return { c, k: 1 - meadow * 0.92, grow: meadow * 0.9 };
  },
};
