// Guided ways through the air. A child steps in (or flies in) and is carried along: a launch blossom up, a rainbow slide
// down, a wind lane from ring to ring. Nothing to do, nothing to miss; Hop off always works, and wings open by themselves.
import { clamp, damp, TAU } from '../core/math.js';
import { C, mix } from '../brand.js';
import { getOn, getOff } from './rides.js';
import { along, BLOSSOMS, SLIDES, LANES } from '../world/sky-paths.js';

const SEAT = 0.78;                                            // a rider's seat is this far above their feet
const SPEED = { up: 42, slide: 21, wind: 23, swoop: 52 }, START = { up: 14, slide: 6, wind: 12, swoop: 14 };
const STEP_IN = 1.7, OFFER = 4.4, WAIT = { up: 0.35, slide: 0.08 }, CATCH = 4.2, REST = 6;
const RAIN = [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac], A = [0, 0, 0], B = [0, 0, 0];

export class Roads {
  constructor(sky) {
    this.s = sky; this.g = sky.g; this.doors = [...BLOSSOMS, ...SLIDES];
    this.rings = LANES.flatMap((l, n) => l.rings.map((at, k) => ({ l, n, k, at, s: 5 + (l.path.len - 10) * k / (l.rings.length - 1) })));
    for (const r of this.rings) if (r.l.swoop) r.s = [5, 45, 85][r.k];
  }
  /** begin at s metres along a path. kind: up, slide, wind */
  start(p, road, s = 0) {
    if (!getOn(this.g, p, this, { pose: road.kind === 'slide' ? 'sit' : 'glide', cam: road.kind === 'slide' ? [6.6, 1.5, -0.3] : [9.5, 1.2, -0.2] })) return false;
    p.road = { road, s, side: 0, v: START[road.swoop ? 'swoop' : road.kind], ring: 0 }; p.hopFrom.len = 0.35; p.hopFrom.y -= road.kind === 'wind' ? 0.6 : 0;
    this.g.fx(road.kind === 'slide' ? 'whoosh' : 'flutter', p); this.g.fx('whoosh', p); this.g.rumble(p, 0.3, 0.7, 260); this.s.chime(road.kind === 'slide' ? [12, 9, 7, 4, 0] : [0, 4, 7, 12, 16], 0.06);
    this.carry(p, 0, this.g); return true;
  }
  carry(p, dt, g) {
    const o = p.road, r = o.road, top = SPEED[r.swoop ? 'swoop' : r.kind], len = r.path.len, slide = r.kind === 'slide';
    const left = len - o.s, goal = r.kind === 'up' ? clamp(left * 0.9, 12, top) : r.kind === 'wind' ? clamp(left * 0.8, 11, top) : top; // arrive softly
    o.v = damp(o.v, goal, r.kind === 'up' && o.v > goal ? 5 : slide ? 1.1 : 1.6, dt); o.s += o.v * dt;
    const free = !p.ui, stick = free ? clamp(p.pad.x || 0, -1, 1) : 0, wide = slide ? 0.7 : 3; o.side = damp(o.side, stick * wide, 2.2, dt);
    along(r.path, o.s, A); along(r.path, o.s + 1.5, B); let dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2]; if (Math.abs(dx) + Math.abs(dz) < 1e-4) { along(r.path, o.s - 3, B); dx = A[0] - B[0]; dy = A[1] - B[1]; dz = A[2] - B[2]; }
    const l = Math.hypot(dx, dz) || 1, open = clamp(o.s / 8, 0, 1) * clamp(left / 10, 0, 1), side = o.side * open;
    p.x = A[0] - dz / l * side; p.z = A[2] + dx / l * side; p.y = A[1] + SEAT + (slide ? 0.24 + 0.6 * Math.abs(side / 1.5) ** 4 : 0);
    p.yaw = Math.atan2(dx, dz); p.speed = o.v; p.gliding = !slide; o.dy = dy / Math.hypot(l, dy); o.dx = dx / l; o.dz = dz / l;
    if (dt > 0 && Math.random() < dt * 34) g.gfx.spawn(p.x + (Math.random() - 0.5), p.y - 0.3 + Math.random() * 0.6, p.z + (Math.random() - 0.5), 0, 0.3, 0, { size: 0.34, col: slide ? RAIN[Math.floor(Math.random() * 6)] : mix(p.brand.color, C.white, Math.random() * 0.6), life: 1.3, shape: Math.random() < 0.6 ? 4 : 3, add: 0.7, spin: 3 });
    if (o.s >= len - 0.6) this.finish(p);
  }
  finish(p) {
    const r = p.road.road, o = p.road, g = this.g; p.road = null; p.skyRest = REST; p.gliding = false;
    if (r.land) { getOff(g, p, p.x, p.y - SEAT + 0.15, p.z); if (r.kind === 'slide') { p.vx = o.dx * 5; p.vz = o.dz * 5; } g.hearts(p); g.burst(p.x, p.y + 0.8, p.z, p.brand.color, 16, 3); this.s.chime([12, 16, 19], 0.07); this.s.arrive(p, r.to); return; }
    getOff(g, p, p.x, p.y - SEAT, p.z); p.vx = o.dx * 9; p.vz = o.dz * 9; g.hearts(p); this.s.chime([7, 12, 16, 19], 0.07); if (r.swoop || r.rings.length > 6) for (let k = 0; k < 3; k++) g.firework(p.x + (k - 1) * 5, p.y + 6, p.z, p.brand.color, k * 0.3);
  }
  unride(p) { const o = p.road; p.road = null; p.skyRest = REST; p.gliding = false; getOff(this.g, p, p.x, p.y - SEAT, p.z); if (o) { p.vx = o.dx * Math.min(9, o.v * 0.5); p.vz = o.dz * Math.min(9, o.v * 0.5); } }

  /** walking into a blossom or onto a slide, flying into a ring */
  update(dt) {
    for (const p of this.g.players) {
      if (p.mode !== 'ride') p.road = null; if (p.skyRest > 0) p.skyRest -= dt;
      if (p.mode !== 'foot' || p.comet || p.ui || p.y < 40) { p.doorT = 0; continue; }
      if (!p.grounded) { p.doorT = 0; if (!(p.skyRest > 0)) this.catch(p); continue; }
      let at = null; for (const d of this.doors) if (Math.abs(p.y - d.y) < 1 && Math.hypot(p.x - d.x, p.z - d.z) < STEP_IN) at = d;
      if (!at) { p.doorT = 0; if (p.skyDoor && Math.hypot(p.x - p.skyDoor.x, p.z - p.skyDoor.z) > 4) p.skyDoor = null; continue; }
      if (p.skyDoor === at) continue; // got off here a moment ago: walk away first
      if ((p.doorT = (p.doorT || 0) + dt) > WAIT[at.kind]) { p.doorT = 0; this.start(p, at); }
    }
  }
  catch(p) {
    const y = p.y + 0.9; for (const r of this.rings) { const q = r.at, dx = p.x - q[0], dy = y - q[1], dz = p.z - q[2]; if (Math.abs(dx) > CATCH || Math.abs(dy) > CATCH || Math.abs(dz) > CATCH || dx * dx + dy * dy + dz * dz > CATCH * CATCH) continue; if (r.k === r.l.rings.length - 1 && !r.l.swoop) continue; this.g.burst(...q, p.brand.color, 22, 5); this.start(p, r.l, r.s); return; }
  }
  offer(p, put) { if (p.y < 60) return; for (const d of this.doors) if (Math.abs(p.y - d.y) < 3 && Math.abs(p.x - d.x) < OFFER && Math.abs(p.z - d.z) < OFFER) put(d.x, d.y, d.z, OFFER, d.kind === 'up' ? { icon: '🌸', text: 'Fly up', go: () => this.start(p, d) } : { icon: '🌈', text: 'Slide down', go: () => this.start(p, d) }); }
  /** the pictures that say "this way": petals over blossoms, stars round rings */
  sparkle(dt) {
    const g = this.g; for (const d of this.doors) { if (!this.s.near(d.x, d.y, d.z, 60) || Math.random() > dt * 9) continue; const a = Math.random() * TAU, up = d.kind === 'up'; g.gfx.spawn(d.x + Math.sin(a) * 1.6, d.y + 0.4, d.z + Math.cos(a) * 1.6, Math.cos(a) * 1.4, up ? 5 : 1.2, -Math.sin(a) * 1.4, { size: 0.34, col: up ? mix(C.rose, C.butter, Math.random()) : RAIN[Math.floor(Math.random() * 6)], life: up ? 2.4 : 1.4, shape: up ? 3 : 4, spin: 3, add: 0.5 }); }
    for (const r of this.rings) { if (Math.random() > dt * 1.4 || !this.s.near(...r.at, 70)) continue; const n = r.l.rings[r.k + 1] || r.at, q = 0.4; const a = Math.random() * TAU; g.gfx.spawn(r.at[0] + Math.cos(a) * 2, r.at[1] + Math.sin(a) * 2, r.at[2], (n[0] - r.at[0]) * q, (n[1] - r.at[1]) * q, (n[2] - r.at[2]) * q, { size: 0.4, col: RAIN[r.k % 6], life: 2, shape: 4, add: 0.9 }); }
  }
}
