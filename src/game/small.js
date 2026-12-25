// What happens on the little islands: the stones chime, the bell buoys ring, the stone cat purrs, the petal volcano puffs, the tea
// splashes, and from the tall places petals drift off toward a floating garden you can glide to. Nothing here can be won or lost.
import { TAU } from '../core/math.js';
import { C, mix, hex } from '../brand.js';
import { CHIMES } from '../world/small.js';
import { FLOATS } from '../world/small-land.js';

const HUES = [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac];
const TEA = hex('#FFC2B5');
/** tall places a child can leap from, and the floating garden each one looks toward */
export const GLIDES = [
  { x: 122, z: -98, r: 16, high: 40, to: 'roots' },        // the top of Sugarfrost Peak
  { x: 0, z: -170, r: 14, high: 55, to: 'comet' },         // the castle's great tower
  { x: -193, z: 21, r: 9, high: 25, to: 'teapot' },        // up in the warm air by Rainbow Falls
];

export class Small {
  constructor(game) {
    this.g = game; const all = game.world.props, one = (t) => all.find((p) => p.type === t);
    const stones = one('isletstones');
    this.chimes = stones ? CHIMES.map(([a, b]) => ({ x: stones.x + a * Math.cos(stones.ry) + b * Math.sin(stones.ry), y: stones.y, z: stones.z - a * Math.sin(stones.ry) + b * Math.cos(stones.ry), at: 0 })) : [];
    this.buoys = all.filter((p) => p.type === 'isletbuoy').map((p) => ({ x: p.x, z: p.z, at: 0 }));
    this.cat = one('isletcat'); this.volcano = one('isletvolcano'); this.cup = one('isletteacup');
    this.purr = 0; this.puff = 0; this.drift = 0; this.inTea = new Uint8Array(8);
  }

  update(dt) {
    const g = this.g, t = g.time; this.drift -= dt; let volcano = false;
    for (const p of g.players) {
      if (p.ui || p.comet) continue;
      for (const [k, o] of GLIDES.entries()) if (p.y > o.high && Math.abs(p.x - o.x) < o.r && Math.abs(p.z - o.z) < o.r && this.drift <= 0) this.hint(p, k);
      if (p.x * p.x + p.z * p.z < 215 * 215) continue; // everything else is out at sea
      for (const [k, s] of this.chimes.entries()) if (t > s.at && Math.abs(p.x - s.x) < 1.7 && Math.abs(p.z - s.z) < 1.7 && p.y < s.y + 4) {
        s.at = t + 1.4; g.sound.fx('star', 0.8, p.slot); this.sparkle(s.x, s.y + 2.4 + (k % 3) * 0.55, s.z, HUES[k % 6], 14); g.rumble(p, 0.1, 0.3, 60);
      }
      for (const b of this.buoys) if (t > b.at && Math.abs(p.x - b.x) < 3.4 && Math.abs(p.z - b.z) < 3.4 && p.y < 5) {
        b.at = t + 3; g.sound.fx('count', 1, p.slot); this.sparkle(b.x, 2.6, b.z, C.butter, 10);
      }
      const c = this.cat;
      if (c && t > this.purr && Math.abs(p.x - c.x) < 6 && Math.abs(p.z - c.z) < 6 && p.y > c.y + 1.5 && p.grounded) {
        this.purr = t + 6; g.sound.fx('heart', 0.7, p.slot); g.rumble(p, 0.25, 0.1, 500);
        for (let k = 0; k < 7; k++) g.gfx.spawn(p.x + Math.sin(k * 0.9) * 1.6, p.y + 0.6 + (k % 3) * 0.5, p.z + Math.cos(k * 0.9) * 1.6, 0, 0.9, 0, { size: 0.36, col: mix(C.rose, C.white, (k % 3) * 0.3), life: 1.5, shape: 3, add: 0.35 });
      }
      const u = this.cup;
      if (u) {
        const wet = p.grounded && Math.abs(p.y - (u.y + 2.75)) < 0.12 && Math.hypot(p.x - u.x, p.z - u.z) < 3.8 ? 1 : 0;
        if (wet && !this.inTea[p.slot]) { g.sound.fx('splash', 0.8, p.slot); this.sparkle(p.x, p.y + 0.2, p.z, TEA, 18); }
        this.inTea[p.slot] = wet;
      }
      const v = this.volcano; if (v && Math.abs(p.x - v.x) < 45 && Math.abs(p.z - v.z) < 45) volcano = true;
    }
    if (volcano && (this.puff -= dt) <= 0) { // a soft cough of petals
      this.puff = 1.8; const v = this.volcano;
      for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; g.gfx.spawn(v.x, v.y + 8.8, v.z, Math.cos(a) * (1.6 + (k % 3)), 3 + (k % 4), Math.sin(a) * (1.6 + (k % 3)), { size: 0.34, col: mix(HUES[k % 2], C.white, (k % 3) * 0.25), life: 2.4, shape: 3, g: 3.2, add: 0.2, spin: 3 }); }
    }
  }

  /** a few petals that leave a tall place and float off toward a garden in the sky: glide after them */
  hint(p, k) {
    const o = GLIDES[k], to = FLOATS.find((f) => f.id === o.to); if (!to) return;
    this.drift = 0.14;
    const dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz) || 1, far = 4 + ((this.g.time * 9) % 18);
    this.g.gfx.spawn(p.x + (dx / d) * far, p.y + 1.6 + ((to.y - p.y) * far) / d, p.z + (dz / d) * far, (dx / d) * 6, ((to.y - p.y) / d) * 6, (dz / d) * 6, { size: 0.3, col: mix(HUES[Math.floor(this.g.time * 3) % 6], C.white, 0.35), life: 1.6, shape: 3, add: 0.5, spin: 2 });
  }

  sparkle(x, y, z, col, n) {
    for (let k = 0; k < n; k++) { const a = (k / n) * TAU; this.g.gfx.spawn(x, y, z, Math.cos(a) * 1.7, 0.8 + (k % 3) * 0.7, Math.sin(a) * 1.7, { size: 0.22, col: mix(col, C.white, (k % 3) * 0.3), life: 1, shape: k % 2 ? 4 : 0, g: 2, add: 0.6, spin: 4 }); }
  }
}
