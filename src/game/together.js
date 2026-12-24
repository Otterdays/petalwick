// Things to do together. Both are cooperative, start with the dance button, and never move a child:
//  * Parade: dance near townsfolk or Puffkins, then walk. They fall in line behind you, to the beat.
//  * Dance ribbon: two friends dancing near each other tie a ribbon of bloom between them.
import { clamp, dampAngle } from '../core/math.js';
import { C, mix } from '../brand.js';

export const PARADE_MAX = 14, PARADE_GAP = 1.15;   // how many may follow one leader, metres between them
export const PARADE_START = 9, PARADE_PICKUP = 4;  // who hears the dance, who joins a passing parade
export const PARADE_REST = 25;                     // a leader standing this long sends everyone home, happily
export const RIBBON_REACH = 7;                     // dancers this close are dancing together
const STEP = 0.3, TRAIL = 96, NOTE = 6;

export class Together {
  constructor(game) { this.g = game; this.beat = 0; this.together = 0; this.links = 0; }

  /** may this Puffkin or neighbour fall in behind p? A friend's own Puffkin stays with that friend. */
  join(p, o, reach) {
    const m = p.march; if (o.lead || m.list.length >= PARADE_MAX || (o.pal !== null && o.pal !== undefined && o.pal !== p.slot)) return;
    if (Math.hypot(o.x - p.x, o.z - p.z) > reach || Math.abs(o.y - p.y) > 3) return;
    o.lead = p; m.list.push(o); this.g.fx('pop'); this.note(o, p, 1.4);
  }
  gather(p, reach) { for (const o of this.g.npcs) this.join(p, o, reach); for (const o of this.g.folk.list) this.join(p, o, reach); for (const o of this.g.wild.flock) this.join(p, o, reach); for (const o of this.g.puffs) this.join(p, o, reach); for (const o of this.g.farm.flock) this.join(p, o, reach); }
  start(p) {
    p.march = { list: [], trail: new Float32Array(TRAIL * 2), head: 0, count: 1, age: 0 }; p.march.trail[0] = p.x; p.march.trail[1] = p.z;
    this.gather(p, PARADE_START); if (!p.march.list.length) { p.march = null; return; }
    this.g.fx('march'); this.g.hearts(p);
  }
  stop(p) { if (!p.march) return; for (const o of p.march.list) { o.lead = null; o.t = 0; o.away = 0; } p.march = null; }
  clear() { for (const p of this.g.players) this.stop(p); }

  /** where follower o should stand: a point on the leader's footsteps, or null until the leader has walked far enough */
  spot(o, out) {
    const m = o.lead.march, k = m.list.indexOf(o), back = Math.round((k + 1) * PARADE_GAP / STEP); if (back >= m.count) return null;
    const i = (m.head - back + TRAIL) % TRAIL; out[0] = m.trail[i * 2]; out[1] = m.trail[i * 2 + 1]; return out;
  }
  note(o, p, up) { this.g.gfx.spawn(o.x, o.y + up, o.z, (Math.random() - 0.5) * 0.5, 0.9, (Math.random() - 0.5) * 0.5, { size: 0.3, col: mix(p.brand.color, C.white, 0.25), life: 1.1, shape: NOTE, add: 0.15 }); }

  update(dt) {
    const g = this.g, b = Math.floor(g.sound.beat()), fresh = b !== this.beat; this.beat = b;
    for (const p of g.players) {
      const calling = p.mode === 'foot' && !p.comet && !p.ui && p.dance >= 0 && p.danceT > 1;
      if (!p.march) { if (calling) this.start(p); if (!p.march) continue; }
      const m = p.march; m.age += dt;
      for (let k = m.list.length - 1; k >= 0; k--) { const o = m.list[k]; if (Math.hypot(o.x - p.x, o.z - p.z) > 30) { o.lead = null; o.t = o.away = 0; m.list.splice(k, 1); } } // a straggler just goes home
      if (p.mode !== 'foot' || p.comet || p.ui === 'dress' || p.pad.hit.back || !m.list.length || (p.idleT > PARADE_REST && p.dance < 0)) { this.stop(p); continue; }
      const i = m.head * 2, dx = p.x - m.trail[i], dz = p.z - m.trail[i + 1];
      if (dx * dx + dz * dz > STEP * STEP) { m.head = (m.head + 1) % TRAIL; m.trail[m.head * 2] = p.x; m.trail[m.head * 2 + 1] = p.z; m.count = Math.min(TRAIL, m.count + 1); }
      this.gather(p, calling ? PARADE_START : PARADE_PICKUP);
      if (fresh && p.speed > 1) { this.g.fx('march', p); this.note(p, p, 2.2); const o = m.list[b % m.list.length]; if (o) this.note(o, p, 1.5); }
    }
    this.ribbon(fresh);
  }

  /** a neighbour marching behind a leader, or strolling home afterwards. Returns true while walking. */
  walk(n, dt, spot = this.g.spotAt) {
    const W = this.g.world; let x = n.hx, z = n.hz;
    if (n.lead) { if (!this.spot(n, spot)) return false; [x, z] = spot; }
    let d = Math.hypot(x - n.x, z - n.z);
    if (!n.lead) {
      if (d < 0.25) { n.away = 0; return false; }
      n.away = (n.away || 0) + dt; // never leave anyone stuck behind a wall: a puff of petals and they are home
      if (d > 35 || n.away > 14) { this.g.burst(n.x, n.y + 1, n.z, C.blush, 10, 1.6); n.x = x; n.z = z; n.y = W.surface(x, z, 99); n.away = 0; return false; }
    } else if (d < 0.2) return false;
    const s = Math.min(d, clamp(d * 2.4, 1.2, n.lead ? 9 : 2.4) * dt), nx = (x - n.x) / d, nz = (z - n.z) / d;
    n.yaw = dampAngle(n.yaw, Math.atan2(nx, nz), 10, dt); n.x += nx * s; n.z += nz * s; W.push(n, 0.32);
    n.y = Math.max(-0.62, W.surface(n.x, n.z, n.y + 0.2)); n.phase = (n.phase || 0) + s * 2.2;
    return s > dt * 0.6;
  }

  /** friends dancing near each other tie a ribbon of bloom between them, once a beat */
  ribbon(fresh) {
    if (!fresh) return; const g = this.g, P = g.players; let links = 0;
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const a = P[i], b = P[j]; if (a.dance < 0 || b.dance < 0 || Math.hypot(a.x - b.x, a.z - b.z) > RIBBON_REACH || Math.abs(a.y - b.y) > 2) continue;
      links++;
      for (let k = 1; k <= 5; k++) {
        const t = k / 6, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, who = (k + this.beat) & 1 ? a : b, arc = Math.sin(t * Math.PI);
        if (g.paint.stamp(x, z, 1.6, who.brand.color, who.slot)) g.dirtySave = true;
        g.gfx.spawn(x, a.y + (b.y - a.y) * t + 1 + arc * 1.2, z, 0, 0.25, 0, { size: 0.24, col: mix(who.brand.color, C.white, 0.2), life: 0.8, shape: k === 3 ? 2 : 4, add: 0.4 });
      }
      if (!this.links) { g.fx('heart'); g.rumble(a, 0.1, 0.5, 120); g.rumble(b, 0.1, 0.5, 120); }
      if (this.together % 8 === 7) g.firework((a.x + b.x) / 2, Math.max(a.y, b.y) + 7, (a.z + b.z) / 2, a.brand.color, 0, 0);
    }
    this.links = links; this.together = links ? this.together + 1 : 0;
  }
}
