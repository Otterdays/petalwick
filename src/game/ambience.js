// What the air sounds like where the children are: waves near a shore, a murmur near falling water, leaves under trees.
import { clamp } from '../core/math.js';
import { REGIONS } from '../world/terrain.js';
import { SITES } from '../world/places.js';

const FALLING = [[0, 10, 14], [SITES.falls.x, SITES.falls.z, 26], [24, -120, 8], [-24, -120, 8]]; // x, z, how far it carries
const LEAFY = { wood: 1, fern: 1, meadow: 0.6, lake: 0.5, linden: 0.4, plaza: 0.3 };
const EVERY = 0.5, AROUND = 14; // seconds; metres to look for water
export const regionAt = (x, z) => REGIONS.find((g) => Math.hypot(x - g.x, z - g.z) < g.r)?.id;

export class Ambience {
  constructor(game) { this.g = game; this.t = 0; this.env = { shore: 0, water: 0, leaves: 0 }; }
  update(dt) {
    const g = this.g; if ((this.t -= dt) > 0 || !g.players.length) return; this.t = EVERY; const e = { shore: 0, water: 0, leaves: 0 };
    for (const p of g.players) {
      const high = clamp(1 - (p.y - 8) / 30, 0, 1); if (!high) continue; let wet = 0;
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; if (g.world.height(p.x + Math.cos(a) * AROUND, p.z + Math.sin(a) * AROUND) < -0.3) wet++; }
      e.shore = Math.max(e.shore, Math.min(1, wet / 3) * high); e.leaves = Math.max(e.leaves, (LEAFY[regionAt(p.x, p.z)] || 0) * high);
      for (const [x, z, far] of FALLING) e.water = Math.max(e.water, clamp(1.4 - Math.hypot(p.x - x, p.z - z) / far, 0, 1) * high);
    }
    this.env = e; g.sound.place?.(g.players, regionAt, e);
  }
}
