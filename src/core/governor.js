// Keeps the game at 60 on a tiny GPU. It remembers a separate resolution for each screen layout, so going
// from four views to one (or back) is right from the very first frame. Order of sacrifice: resolution, flowers, distance detail.
import { clamp } from './math.js';
const HI60 = 14.4, LO60 = 11.8; // ms of GPU time out of a 16.7 ms frame; the rest belongs to the browser and Windows
export class Governor {
  constructor(gfx) { this.g = gfx; this.mem = {}; this.key = ''; this.wait = 0; this.frame = 16.7; this.min = 0.5; this.max = 1; this.flowers = 1; this.detail = 1; this.pace = 60; this.locked = false; this.late = 0; }
  /** the family's own limits (Settings > Visuals). Within them it still keeps the game at 60 */
  limits({ lo = 0.5, hi = 1, flowers = 1, detail = 1, pace = 60 }) {
    this.pace = pace; if (detail !== this.detail) { this.detail = detail; if (this.cur && !this.locked) this.apply(); }
    if (lo === this.min && hi === this.max && flowers === this.flowers) return; this.min = lo; this.max = hi; this.flowers = flowers;
    for (const c of [this.cur, ...Object.values(this.mem)]) if (c) this.fit(c); if (this.cur && !this.locked) this.apply();
  }
  fit(c) { c.s = clamp(c.s, this.min, this.max); c.d = Math.min(c.d, this.flowers); return c; }
  update(dt, key) {
    const g = this.g, room = 60 / this.pace, HI = HI60 * room, LO = LO60 * room; // calm 30 has twice the time for every picture
    this.frame += (dt * 1000 - this.frame) * 0.05; if (this.locked) return;
    if (key !== this.key) { this.mem[this.key] = this.cur; this.key = key; this.cur = this.fit(this.mem[key] || { s: { 1: 1, 2: 1, 3: 1, 4: 0.95, 5: 0.9 }[key[0]] || 0.9, d: 1, l: 1 }); g.gpuMs = 0; this.wait = 0.9; this.apply(); }
    if ((this.wait -= dt) > 0) return; const c = this.cur, t = g.gpuMs || (this.frame > 18.5 * room ? HI * 1.4 : (HI + LO) / 2); this.wait = 0.45;
    if (t > HI) { const over = t / HI; if (c.s > this.min) c.s = Math.max(this.min, c.s * clamp(1 / Math.sqrt(over), over > 1.4 ? 0.72 : 0.86, 0.97)) /* far too slow: one big step beats many small ones */; else if (c.d > 0.4) c.d -= 0.15; else c.l = Math.min(1.8, c.l + 0.1); this.apply(); }
    else if (t < LO) { if (c.l > 1) c.l = Math.max(1, c.l - 0.1); else if (c.d < this.flowers) c.d = Math.min(this.flowers, c.d + 0.1); else if (c.s < this.max) c.s = Math.min(this.max, c.s * clamp(Math.sqrt(LO / t), 1.01, 1.05)); else return; this.apply(); this.wait = 0.8; }
  }
  apply() { this.g.scale = this.cur.s; this.g.density = this.cur.d; this.g.lodBias = this.cur.l * this.detail; g0(this.g); }
}
const g0 = (g) => { g.scale = clamp(g.scale, 0.4, 1); };
