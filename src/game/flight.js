// More to do in the air. Rings give a little lift and light the way to the next one; warm updrafts carry a glider
// up; the dance button twirls; two friends gliding side by side paint a ribbon. Nothing to fail, nothing to lose.
import { TAU, damp, clamp } from '../core/math.js';
import { C, mix } from '../brand.js';
import { ROUTES, UPDRAFTS, UPDRAFT_R, RING_R } from '../world/flight.js';
import { SPOUTS } from '../world/sky-paths.js';

const WARM = [...UPDRAFTS, ...SPOUTS]; // those of the high isles start at u.y instead of the ground

const GRAV = 22;                              // the pull the updraft has to carry (as in player.js)
export const RISE = 7, RISE_CATCH = 4;        // m/s upward in the warm air, how quickly it takes hold
export const RING_LIFT = 7, RING_KICK = 1.08; // m/s of lift and a touch of speed through a ring
export const RING_REACH = RING_R + 0.9;       // generous: brushing a ring counts
const LIT = 30;                               // seconds a ring remembers being flown through
const TWIRL_HOP = 4;                          // m/s; one little hop per flight
const RIBBON = 9;                             // gliders this close paint a ribbon between them
const NOTICE = 80;                            // metres within which the warm air shows itself
const MID = 0.9;                              // the doll's middle above its feet

export class Flight {
  constructor(game) {
    this.g = game; this.t = 0; this.tick = 0;
    this.rings = ROUTES.flatMap((route, r) => route.map(([x, y, z], k) => ({ x, y, z, r, k, lit: -1e9, next: route[k + 1] || null })));
    this.done = ROUTES.map(() => -1e9);
  }

  update(dt) {
    const g = this.g; this.t += dt;
    for (const p of g.players) {
      if (p.grounded) { p.hopped = false; }
      if (p.ui || p.comet) continue;
      if (p.mode === 'foot') this.updraft(p, dt);
      this.through(p);
      if (p.trick && Math.random() < dt * 30) g.gfx.spawn(p.x, p.y + MID, p.z, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2,
        { size: 0.22, col: mix(p.brand.color, C.white, 0.4), life: 0.8, shape: 4, add: 0.9 });
    }
    if ((this.tick -= dt) <= 0) { this.tick = 0.09; this.air(); this.ribbon(); this.trail(); }
  }

  updraft(p, dt) {
    if (!p.gliding) return;
    for (const u of WARM) {
      if (Math.abs(p.x - u.x) > UPDRAFT_R || Math.abs(p.z - u.z) > UPDRAFT_R || p.y > u.top + 2 || p.y < (u.y ?? -9) - 1) continue;
      const rise = (u.rise || RISE) * clamp((u.top - p.y) / 6, 0, 1); // near the top it just holds you there
      p.vy = damp(p.vy, rise, RISE_CATCH, dt) + (p.vy > 0 ? GRAV * dt : 0); p.flutter = 1; return;
    }
  }

  through(p) {
    if (p.grounded && p.mode === 'foot') { p.ringAt = null; return; }
    for (const o of this.rings) {
      const dx = p.x - o.x, dy = p.y + MID - o.y, dz = p.z - o.z;
      if (dx * dx + dy * dy + dz * dz > RING_REACH * RING_REACH) { if (p.ringAt === o && dx * dx + dy * dy + dz * dz > RING_REACH * RING_REACH * 2) p.ringAt = null; continue; }
      if (p.ringAt === o) continue;
      p.ringAt = o; this.pass(p, o);
    }
  }

  pass(p, o) {
    const g = this.g; o.lit = this.t;
    if (p.mode === 'foot') { p.vy = Math.max(p.vy, RING_LIFT); p.vx *= RING_KICK; p.vz *= RING_KICK; p.flutter = 1; }
    else if (p.mode === 'pony' && p.ride) p.ride.vy = Math.max(p.ride.vy || 0, RING_LIFT);
    g.burst(o.x, o.y, o.z, p.brand.color, 18, 4); g.rumble(p, 0.1, 0.4, 90);
    g.acts?.note(523 * 2 ** ([0, 4, 7, 12, 16][o.k % 5] / 12), 0.7, 0.12, 'triangle');
    if (o.next) for (let k = 1; k < 14; k++) { // a glowing trail that leads on to the next ring
      const u = k / 14; g.gfx.spawn(o.x + (o.next[0] - o.x) * u, o.y + (o.next[1] - o.y) * u, o.z + (o.next[2] - o.z) * u, 0, 0.15, 0,
        { size: 0.42, col: mix(p.brand.color, C.white, 0.35), life: 2.6, shape: k & 1 ? 4 : 0, add: 0.9, delay: k * 0.05 });
    }
    const route = this.rings.filter((q) => q.r === o.r);
    if (route.every((q) => this.t - q.lit < LIT) && this.t - this.done[o.r] > LIT) { // flown the whole way, alone or between friends
      this.done[o.r] = this.t; for (let k = 0; k < 3; k++) g.firework(o.x + (k - 1) * 4, o.y + 4 + k, o.z, p.brand.color, k * 0.3); g.hearts(p);
    }
  }

  /** petals spiralling up where the air is warm, and a shimmer on rings somebody has lit */
  air() {
    const g = this.g, near = (x, z) => g.players.some((p) => Math.abs(p.x - x) < NOTICE && Math.abs(p.z - z) < NOTICE);
    for (const u of WARM) {
      if (!near(u.x, u.z) || Math.random() > 0.6 || (u.y && !g.players.some((p) => Math.abs(p.y - u.y) < NOTICE))) continue;
      const a = this.t * 2.2 + u.x + Math.random() * 1.2, r = 1.4 + Math.random() * 1.4, base = u.y ?? g.world.height(u.x, u.z);
      g.gfx.spawn(u.x + Math.sin(a) * r, base + Math.random() * 3, u.z + Math.cos(a) * r, Math.cos(a) * 1.2, 4 + Math.random() * 2, -Math.sin(a) * 1.2,
        { size: 0.24, col: Math.random() < 0.5 ? C.blush : C.butter, life: Math.min(5, (u.top - base) / 5), shape: 3, spin: 4, add: 0.35 });
    }
    for (const o of this.rings) {
      if (!near(o.x, o.z) || Math.random() > (this.t - o.lit < LIT ? 0.35 : 0.04)) continue;
      const a = Math.random() * TAU; g.gfx.spawn(o.x + Math.cos(a) * RING_R * 0.9, o.y + Math.sin(a) * RING_R * 0.9, o.z, 0, 0.2, 0, { size: 0.35, col: C.white, life: 0.9, shape: 4, add: 1 });
    }
  }

  ribbon() {
    const P = this.g.players;
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const a = P[i], b = P[j]; if (!a.gliding || !b.gliding || Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > RIBBON) continue;
      for (let k = 1; k < 6; k++) { const u = k / 6, w = Math.sin(this.t * 6 + k) * 0.25; this.g.gfx.spawn(a.x + (b.x - a.x) * u, a.y + MID + (b.y - a.y) * u + w, a.z + (b.z - a.z) * u, 0, -0.15, 0,
        { size: 0.3, col: k & 1 ? a.brand.color : b.brand.color, life: 1.8, shape: 0, add: 0.6 }); }
    }
  }

  /** a thin sparkle behind each glider, in their own colour */
  trail() {
    for (const p of this.g.players) if (p.gliding && p.speed > 6) this.g.gfx.spawn(p.x, p.y + MID * 0.7, p.z, 0, 0, 0,
      { size: 0.2, col: mix(p.brand.color, C.white, 0.3), life: 1.1, shape: 4, add: 0.8 });
  }

  /** the dance button in mid-air: a twirl, and every third time a loop */
  trick(p) {
    if (p.mode !== 'foot' || p.grounded || p.swim || p.trick) return false;
    p.tricks = (p.tricks || 0) + 1; p.trick = { t: 0, kind: p.tricks % 3 === 0 ? 1 : 0 };
    if (!p.hopped) { p.hopped = true; p.vy = Math.max(p.vy, TWIRL_HOP); }
    this.g.fx('flutter', p); this.g.burst(p.x, p.y + MID, p.z, p.brand.color, 10, 2.5);
    return true;
  }
}
