// Starspin Fair: the lie of the land. Pure numbers, no props: terrain.js reads this before anything is built.
// All coordinates here are local: 0, 0 is the middle of the isle. The coast and beach are made by terrain.js outside r - 14.
import { hex, mix, C } from '../../brand.js';
import { ISLE, LANTERN, PATHS, land, RINK, BUMPER, CUPS, TENT, SWINGS, SWAN, BUTTON, BOUNCE, BALLOONS, POPCORN, FLOSS } from './fair-plan.js';

const CREAM = hex('#FBE9DC'), PINK = hex('#FFC3DA'), ROSE = hex('#FF8FBE'), LILAC = hex('#CDBBFA'), BUTTER = hex('#FFE29A'), MINT = hex('#B9EBD8'), SKY = hex('#BDE6FF'), ICE = hex('#DCF3FF'), PEACH = hex('#FFCDB8'), RED = hex('#F9A0B4');
const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const out = { c: CREAM, k: 1, grow: 0 };
const paint = (c, k = 1) => { out.c = c; out.k = k; out.grow = 0; return out; };
/** how much a point is inside a five-point star: below 1 inside */
const starness = (dx, dz, R, r) => { const d = Math.hypot(dx, dz), a = Math.atan2(dx, dz), t = Math.abs((((a / (Math.PI * 2 / 5)) % 1) + 1) % 1 - 0.5) * 2; return d / (r + (R - r) * t * t); };

// round pads under the rides: centre, radius, middle colour, rim colour
const PADS = [[CUPS, CUPS.r + 2, MINT, PINK], [SWINGS, 8.4, BUTTER, ROSE], [SWAN, 7.8, SKY, LILAC], [BUTTON, 3.8, BUTTER, LILAC], [BOUNCE, 3.4, LILAC, BUTTER],
  [BALLOONS, 4.4, SKY, ROSE], [POPCORN, 5.2, BUTTER, ROSE], [FLOSS, 5, PINK, LILAC]];

export default {
  id: 'fair', name: 'Starspin Fair', icon: '🎢', x: ISLE.x, z: ISLE.z, r: ISLE.r, color: '#FFD166', grass: '#A6E3B0',
  lantern: LANTERN,                     // where its Heart Lantern stands
  way: [[132,-4],[176,-44],[222,-84],[270,-122],[317,-148]], // the causeway from the first island, in world coordinates
  paths: PATHS,                         // more paths, each a list of local [x, z]
  /** height in metres at a local point; q = distance from the middle */
  land,
  /** paint your own ground: return { c: [r, g, b], k: how strongly 0..1, grow: flowers 0..1 }, or null for grass */
  ground(x, z, h, n1, n2) {
    if (h < 1.6) return null;
    // the skating ring: pale ice with swirls
    let d = Math.hypot(x - RINK.x, z - RINK.z);
    if (d < RINK.r + 1.1) {
      const a = Math.atan2(z - RINK.z, x - RINK.x), swirl = 0.5 + 0.5 * Math.sin(a * 3 + d * 1.35);
      if (d > RINK.r) return paint(mix(LILAC, C.white, 0.2));
      const s = starness(x - RINK.x, z - RINK.z, 4.6, 2);                          // a great star under the ice
      if (s < 1.12) return paint(s > 1 ? C.white : s > 0.86 ? mix(SKY, LILAC, 0.5) : mix(ICE, PINK, 0.35 + n1 * 0.25));
      return paint(mix(ICE, mix(SKY, LILAC, n1), sm(0.45, 0.9, swirl) * 0.85));
    }
    d = Math.hypot(x - BUMPER.x, z - BUMPER.z);
    if (d < BUMPER.r + 1) return paint(d > BUMPER.r - 0.5 ? ROSE : starness(x - BUMPER.x, z - BUMPER.z, 5.4, 2.4) < 1 ? mix(LILAC, C.white, 0.45) : mix(LILAC, PINK, sm(2, 7, d) * 0.4));
    d = Math.hypot(x - TENT.x, z - TENT.z);
    if (d < TENT.r + 1.2) return paint(d > TENT.r ? BUTTER : Math.floor(d / 1.7) & 1 ? mix(PEACH, CREAM, 0.45) : mix(BUTTER, CREAM, 0.55));
    for (const [at, r, mid, rim] of PADS) {
      d = Math.hypot(x - at.x, z - at.z); if (d > r) continue;
      const a = Math.atan2(z - at.z, x - at.x), petal = Math.floor((a / (Math.PI * 2) + 1) * 16) & 1;
      return paint(d > r - 0.6 ? rim : mix(mid, CREAM, petal ? 0.55 : 0.15));
    }
    // the fairground itself: rings of cream and pink round a great star at the lantern
    const dx = x, dz = z - 4, edge = 29 + 2.2 * Math.sin(Math.atan2(dz, dx) * 8);
    d = Math.hypot(dx, dz);
    if (d > edge + 1.4) return null;
    if (d > edge) return paint(mix(ROSE, PINK, n2), sm(edge + 1.4, edge + 0.6, d));
    const s = starness(x - LANTERN[0], z - LANTERN[1], 11.5, 5);
    if (s < 1) return paint(s > 0.9 ? ROSE : s > 0.55 ? mix(BUTTER, CREAM, 0.1) : mix(PEACH, BUTTER, 0.4));
    if (s < 1.1) return paint(C.white);
    const ring = Math.floor(d / 3.6), a = Math.atan2(dz, dx), tile = (Math.floor((a / (Math.PI * 2) + 1) * (8 + ring * 6)) + ring) & 1;
    const col = ring & 1 ? (tile ? PINK : mix(PINK, CREAM, 0.5)) : tile ? CREAM : mix(CREAM, LILAC, 0.28);
    return paint(Math.abs(d / 3.6 - Math.round(d / 3.6)) < 0.05 ? RED : mix(col, CREAM, n2 * 0.2));
  },
};
