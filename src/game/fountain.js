// Play in the Wishing Fountain: splash about, pop up from a pad, and make a wish at the very top. Water dances to the music.
import { TAU } from '../core/math.js';
import { C, mix } from '../brand.js';
import { POOL, WATER, TIERS, PADS, HEART_Y } from '../world/fountain.js';

const POP = 15.5;               // m/s off a pad: high enough for the top tier, low enough to steer
const NEAR = 45;                // nobody within this many metres: the water rests
const WISH_AGAIN = 12;          // seconds before the same child's next wish
const JETS = 8, DROPS = 26;     // nozzles round the rim, droplets a second (more when friends are in the water)
const WET = [0.80, 0.96, 1];

export class Fountain {
  constructor(game, at) { this.g = game; this.at = at; this.beat = 0; this.debt = 0; this.jet = 0; this.allT = 0; this.wade = new Float32Array(8); this.wishes = new Float32Array(8); }

  update(dt) {
    const g = this.g, o = this.at; if (!o) return; let close = false, inside = 0, up = 0;
    for (const p of g.players) {
      const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), y = p.y - o.y; if (d < NEAR) close = true;
      if (p.mode !== 'foot' || p.comet || p.ui || d > POOL + 0.4) continue;
      inside++; if (!p.grounded) continue;
      if (y > TIERS[0].y - 0.1) up++;
      if (y > TIERS[2].y - 0.1 && y < TIERS[2].y + 0.3) this.wish(p);
      else if (y < 0.3) this.splash(p, dt);
      else if (y < 0.7) for (const q of PADS) if (Math.hypot(dx - q.x, dz - q.z) < q.r) this.pop(p, q);
    }
    if (!close) return;
    if (up > 1 && up === g.players.length && g.time > this.allT) { // everybody climbed up together
      this.allT = g.time + 30; for (let k = 0; k < 5; k++) g.firework(o.x + Math.sin(k * 1.3) * 7, o.y + 13 + (k % 2) * 3, o.z + Math.cos(k * 1.3) * 7, g.players[k % up].brand.color, k * 0.35, 0);
    }
    this.water(dt, inside);
  }
  tint(k) { const P = this.g.players; return P.length ? mix(WET, P[k % P.length].brand.color, 0.35) : WET; }

  splash(p, dt) {
    if (p.speed < 1 || (this.wade[p.slot] -= dt * p.speed) > 0) return; this.wade[p.slot] = 1.5; const y = this.at.y + WATER;
    this.g.sound.fx('splash', 0.35, p.slot);
    for (let k = 0; k < 6; k++) { const a = Math.random() * TAU; this.g.gfx.spawn(p.x, y, p.z, Math.cos(a) * 1.8, 2 + Math.random() * 1.6, Math.sin(a) * 1.8, { size: 0.17, col: WET, life: 0.6, shape: 7, g: 9, add: 0.3 }); }
  }
  pop(p, q) {
    const g = this.g, col = g.players.length && p.brand.color; Object.assign(p, { vy: POP, y: p.y + 0.05, grounded: false, coyote: 0, buffer: 0, flutter: 1, air: 0, gliding: false, dance: -1, emote: null });
    g.fx('boing', p); g.rumble(p, 0.4, 0.7, 140);
    for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; g.gfx.spawn(this.at.x + q.x + Math.cos(a) * 0.5, p.y, this.at.z + q.z + Math.sin(a) * 0.5, Math.cos(a), 6 + (k % 3) * 2.5, Math.sin(a), { size: 0.3, col: mix(WET, col, k & 1 ? 0.5 : 0), life: 0.9, shape: k & 1 ? 0 : 7, g: 10, add: 0.4 }); }
  }
  wish(p) {
    const g = this.g, o = this.at; if (g.time < this.wishes[p.slot]) return; this.wishes[p.slot] = g.time + WISH_AGAIN;
    g.firework(o.x, o.y + HEART_Y + 6, o.z, p.brand.color, 0, 0); g.hearts(p); g.fx('star', p); g.rumble(p, 0.2, 0.7, 250);
    if (g.paint.stamp(o.x, o.z, 13, p.brand.color, p.slot)) g.dirtySave = true;
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; g.gfx.spawn(o.x, o.y + HEART_Y, o.z, Math.cos(a) * 4, 2, Math.sin(a) * 4, { size: 0.34, col: mix(p.brand.color, C.white, (k & 1) * 0.6), life: 1.6, shape: k & 1 ? 2 : 4, g: 2, spin: 2, add: 0.3 }); }
  }
  /** arcs from the rim, and a crown that jumps on the beat */
  water(dt, inside) {
    const g = this.g, o = this.at, s = g.gfx, lift = 1 + Math.min(inside, 4) * 0.12;
    this.debt = Math.min(6, this.debt + dt * DROPS * (1 + inside * 0.35));
    while (this.debt >= 1) {
      this.debt--; const k = this.jet = (this.jet + 1) % JETS, a = k / JETS * TAU, x = Math.sin(a), z = Math.cos(a), w = 0.92 + Math.random() * 0.16;
      s.spawn(o.x + x * 5.3, o.y + 0.5, o.z + z * 5.3, -x * 3.4 * w, 5.6 * lift * w, -z * 3.4 * w, { size: 0.26, col: this.tint(k), life: 1.05, shape: k & 1 ? 7 : 0, g: 9.5, add: 0.35 });
    }
    const b = Math.floor(g.sound.beat()); if (b === this.beat) return; this.beat = b;
    const n = b % 4 === 0 ? 14 : 8, v = (b % 4 === 0 ? 5.4 : 3.6) * lift;
    for (let k = 0; k < n; k++) { const a = k / n * TAU + b * 0.4; s.spawn(o.x, o.y + HEART_Y + 0.6, o.z, Math.cos(a) * 2.2, v, Math.sin(a) * 2.2, { size: 0.3, col: this.tint(b), life: 1.3, shape: 7, g: 8, add: 0.4 }); }
  }
}
