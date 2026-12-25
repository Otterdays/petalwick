// Moonpetal Isle: the lie of the land. Pure numbers, no props: terrain.js reads this before anything is built.
// All coordinates here are local: 0, 0 is the middle of the isle. The coast and beach are made by terrain.js outside r - 14.
import { fbm, noise, smooth, lerp, TAU } from '../../core/math.js';
import { hex, mix } from '../../brand.js';
import { OBS, POOL, CHOIR, FLOWERS, WILLOW, CAVE, PLAZA, DOCK, choirAt } from './moon-sites.js';

const SILVER = hex('#DEDAF8'), PEARL = hex('#F2EFFF'), LILAC = hex('#C3B2F6'), VIOLET = hex('#A696E8'), INDIGO = hex('#8A84D8'),
  MINT = hex('#A8E8DC'), ROSE = hex('#F3BCE4'), BED = hex('#8FC6E6'), DUST = hex('#C9C6EC');
const CHOIR_TINT = ['#FF9CC6', '#FFC1A3', '#FFE08A', '#9BE8CE', '#8FD2FF', '#B9A0FF', '#F0A8EE'].map(hex);

const ring = (d, at, w) => 1 - smooth(w * 0.5, w, Math.abs(d - at));
const dist = (x, z, o) => Math.hypot(x - o.x, z - o.z);

export default {
  id: 'moon', name: 'Moonpetal Isle', icon: '🌙', x: -317, z: -148, r: 78, color: '#A99BFF', grass: '#80BFD6',
  lantern: [0, 12],                     // where its Heart Lantern stands
  way: [[-138,-24],[-178,-52],[-222,-86],[-272,-122],[-317,-148]], // the causeway from the first island, in world coordinates
  paths: [
    [[0, 0], [-7, -2.5], [-13, -8], [-20.5, -11.5]],                                                 // up to the observatory
    [[0, 0], [-2, -12], [-4, -25], [6, -20], [12, -12], [22, -6.5], [11, -1.5], [0, 0]],        // by the crystals, the pool and the moon boat
    [[0, 0], [3, 13], [5, 21], [6, 24]],                                                             // into the moonflower garden
    [[5, 21], [-3, 27], [-13, 29], [-22, 27], [-30, 22], [-23, 12], [-13, 6], [0, 0]],               // round by the lantern tree and the cave
  ],
  /** height in metres at a local point; q = distance from the middle */
  land(x, z, q) {
    let h = 3.4 + (fbm(x * 0.03 - 317, z * 0.03 - 148, 3) - 0.5) * 2.2 * Math.min(1, q / 30);
    // low dreaming hills round the back, so the isle has a shape against the sky
    const rim = smooth(48, 60, q) * (1 - smooth(62, 76, q));
    h += rim * Math.max(0, -(x * 0.45 + z * 0.9) / (q || 1)) * 3.4;
    // the observatory: two broad terraces
    const o = dist(x, z, OBS);
    h = lerp(h, 6.3, 1 - smooth(23, OBS.foot, o));
    h = lerp(h, 9.4, 1 - smooth(OBS.top, 21, o));
    // the crater pool: a raised lip, a shallow floor under the sea's own water
    const p = dist(x, z, POOL);
    if (p < POOL.rim + 4) {
      h += Math.max(0, 1 - Math.abs(p - POOL.rim) / 3.2) * 0.8;
      h = lerp(-0.46, h, smooth(POOL.r - 0.5, POOL.rim - 1, p));
    }
    // a soft mound under the lantern tree, flat floors where children play
    h += Math.max(0, 1 - dist(x, z, WILLOW) / 8) ** 2 * 1.1;
    for (const [o2, r, y] of [[CAVE, 9, 3.4], [CHOIR, 8.5, 3.4], [DOCK, 6, 3.4]]) h = lerp(h, y, 1 - smooth(r, r + 6, dist(x, z, o2)));
    for (const [fx, fz] of FLOWERS) h = lerp(h, 3.4, 1 - smooth(4, 8, Math.hypot(x - fx, z - fz)));
    return h;
  },
  /** paint your own ground: return { c: [r, g, b], k: how strongly 0..1, grow: flowers 0..1 }, or null for grass */
  ground(x, z, h, n1, n2) {
    const o = dist(x, z, OBS);
    if (o < OBS.foot + 1) {
      const a = Math.atan2(x - OBS.x, z - OBS.z);
      if (o < 16.4) { // a pale silver court with a twelve-petal star
        const petal = 13 + Math.abs(Math.cos(a * 6)) * 2.6;
        let c = mix(SILVER, PEARL, smooth(petal - 0.3, petal + 0.3, o));
        c = mix(c, LILAC, Math.max(ring(o, 11.9, 0.7), ring(o, 16, 0.6)));
        return { c, k: 1, grow: 0 };
      }
      const face = smooth(17.2, 18.2, o) * (1 - smooth(20.4, 21.4, o)) + smooth(23.4, 24.6, o) * (1 - smooth(27.4, 28.8, o));
      let c = mix(MINT, mix(VIOLET, INDIGO, n2 * 0.5), face); // terrace walls in violet stone
      c = mix(c, PEARL, Math.max(ring(o, 17.1, 0.6), ring(o, 23.2, 0.7)));
      const k = (1 - smooth(27, OBS.foot + 1, o)) * (0.55 + face * 0.4);
      return { c, k, grow: face > 0.3 ? 0 : 0.9 };
    }
    const p = dist(x, z, POOL);
    if (p < POOL.rim + 3) {
      const a = Math.atan2(x - POOL.x, z - POOL.z);
      let c = mix(BED, DUST, smooth(POOL.r - 2, POOL.r + 1.5, p));
      c = mix(c, PEARL, ring(p, POOL.r + 1.3, 1.1));                                                  // a silver tide line
      for (const [r, tone] of [[11.3, VIOLET], [12.4, LILAC]]) c = mix(c, tone, ring(p, r + Math.sin(a * 5 + r) * 0.25, 0.75));
      const stone = ring(p, POOL.rim + 0.3, 2.1) * smooth(0.06, 0.16, Math.abs(Math.sin(a * 17))); c = mix(c, mix(SILVER, PEARL, noise(Math.round(a * 5.4) * 7, 3)), stone);
      const crater = smooth(0.62, 0.72, noise(x * 0.55, z * 0.55)); c = mix(c, VIOLET, crater * 0.3 * (1 - stone) * smooth(POOL.r + 1, POOL.r + 3, p));
      return { c, k: 1 - smooth(POOL.rim, POOL.rim + 3, p), grow: p > POOL.rim ? 0.6 : 0 };
    }
    const ch = dist(x, z, CHOIR);
    if (ch < 11) {
      let c = mix(SILVER, LILAC, Math.max(ring(ch, CHOIR.r, 0.5), ring(ch, 2.4, 0.5), ring(ch, 9.3, 0.6)));
      for (let k = 0; k < CHOIR.n; k++) { const [cx, cz] = choirAt(k); c = mix(c, CHOIR_TINT[k], 1 - smooth(1.7, 2.1, Math.hypot(x - cx, z - cz))); }
      return { c, k: 1 - smooth(9.6, 11, ch), grow: ch < 9.6 ? 0 : 0.7 };
    }
    const pl = dist(x, z, PLAZA);
    if (pl < PLAZA.r + 1) { // the moon rosette the causeway opens on to
      const a = Math.atan2(x - PLAZA.x, z - PLAZA.z), petal = 7 + Math.abs(Math.cos(a * 4)) * 3;
      let c = mix(SILVER, PEARL, smooth(petal - 0.3, petal + 0.3, pl));
      const moon = Math.hypot(x - PLAZA.x - 1.2, z - PLAZA.z + 0.6); c = mix(c, LILAC, (1 - smooth(4.4, 4.8, pl)) * smooth(3.4, 3.8, moon)); // a crescent in the middle
      c = mix(c, VIOLET, ring(pl, PLAZA.r - 0.4, 0.6));
      return { c, k: 1 - smooth(PLAZA.r, PLAZA.r + 1, pl), grow: 0 };
    }
    for (const [fx, fz] of FLOWERS) {
      const d = Math.hypot(x - fx, z - fz);
      if (d < 6) return { c: mix(mix(MINT, LILAC, smooth(3.6, 4.6, d)), ROSE, ring(d, 4.5, 0.9) * 0.8), k: (1 - smooth(4.8, 6, d)) * 0.8, grow: d < 4 ? 0.2 : 1 };
    }
    const cv = dist(x, z, CAVE);
    if (cv < 9.5) return { c: mix(INDIGO, LILAC, smooth(0.45, 0.65, noise(x * 0.8, z * 0.8))), k: 1 - smooth(7.6, 9.5, cv), grow: cv < 7.6 ? 0 : 0.5 };
    const w = dist(x, z, WILLOW);
    if (w < 8) return { c: mix(LILAC, SILVER, ring(w, WILLOW.hr, 1.2)), k: (1 - smooth(4.5, 8, w)) * 0.75, grow: 0.8 };
    // everywhere else: moonlit drifts across the meadow
    const drift = smooth(0.52, 0.75, fbm(x * 0.07 + 11, z * 0.07 - 5, 3)), streak = 0.5 + 0.5 * Math.sin((x + z * 0.6) * 0.22 + n1 * 4);
    return { c: mix(LILAC, mix(SILVER, ROSE, n2 * 0.4), streak), k: drift * 0.55, grow: 1 };
  },
};
