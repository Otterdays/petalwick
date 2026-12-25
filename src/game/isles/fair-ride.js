// What every ride at the fair shares: seats, bone writing, a doll that leans with its seat and a soft way down.
import { clamp, TAU } from '../../core/math.js';
import { C, mix } from '../../brand.js';
import { BONE0, ROW_W } from '../../gfx/layout.js';
import { getOn, getOff } from '../rides.js';

export const FLOAT = 3.2;                       // the fastest a child falls after hopping off, m/s

export const cross = (a, b, o = [0, 0, 0]) => { const x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0]; o[0] = x; o[1] = y; o[2] = z; return o; };
export const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };
export const frameAt = () => ({ p: [0, 0, 0], x: [1, 0, 0], u: [0, 1, 0], t: [0, 0, 1], yaw: 0 });
/** turn a level frame to face `yaw` */
export const level = (f, x, y, z, yaw) => { f.p[0] = x; f.p[1] = y; f.p[2] = z; f.t[0] = Math.sin(yaw); f.t[1] = 0; f.t[2] = Math.cos(yaw); f.u[0] = 0; f.u[1] = 1; f.u[2] = 0; f.x[0] = Math.cos(yaw); f.x[1] = 0; f.x[2] = -Math.sin(yaw); f.yaw = yaw; return f; };
/** the point `a` sideways, `b` up, `c` forward in a frame */
export const point = (f, a, b, c, o = [0, 0, 0]) => { for (let i = 0; i < 3; i++) o[i] = f.p[i] + f.x[i] * a + f.u[i] * b + f.t[i] * c; return o; };

/** write one bone of a fair row: columns are side, up, forward; s scales (0 hides it) */
export function bone(out, row, b, p, x, u, t, s = 1) {
  const o = row * ROW_W * 4 + (BONE0 + b * 3) * 4;
  for (let i = 0; i < 3; i++) { const q = o + i * 4; out[q] = x[i] * s; out[q + 1] = u[i] * s; out[q + 2] = t[i] * s; out[q + 3] = p[i]; }
}
export const rowTint = (out, row, glow) => { const o = row * ROW_W * 4; out[o] = out[o + 1] = out[o + 2] = 1; out[o + 3] = glow; out[o + 4] = 0; };

/** a ride with seats. Subclasses give seatFrame(i) -> frame of the seat, its p at the top of the cushion */
export class Seats {
  constructor(fair, n) { this.fair = fair; this.g = fair.g; this.who = Array(n).fill(null); this.f = frameAt(); this.doll = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 }; }
  riders() { let n = 0; for (const p of this.who) if (p) n++; return n; }
  /** forget anybody who left by another door (flew to a friend, left the game) */
  sweep() { for (let i = 0; i < this.who.length; i++) { const p = this.who[i]; if (p && (p.host !== this || p.mode !== 'ride' || !this.g.players.includes(p))) this.who[i] = null; } }
  /** the free seat closest to this child, or -1 */
  freeNear(p, reach = 1e9) {
    let best = -1, bd = reach;
    for (let i = 0; i < this.who.length; i++) { if (this.who[i]) continue; const s = this.seatFrame(i).p, d = Math.hypot(p.x - s[0], p.z - s[2]); if (d < bd) { bd = d; best = i; } }
    return best;
  }
  board(p, i, cam) {
    if (this.who[i] || !getOn(this.g, p, this, { pose: 'sit', cam: cam.slice() })) return false;
    this.who[i] = p; p.fairSeat = i; p.fairT = 0; p.fairFloat = false; this.carry(p, 0, this.g); return true;
  }
  seatOf(p) { return this.who[p.fairSeat] === p ? p.fairSeat : this.who.indexOf(p); }
  carry(p, dt) {
    const i = this.seatOf(p); if (i < 0) return;
    const f = this.seatFrame(i); p.x = f.p[0]; p.y = f.p[1]; p.z = f.p[2]; p.yaw = f.yaw; p.speed = 0; p.fairT += dt;
    if (dt) this.riding(p, dt, i);
  }
  riding() { }
  /** the doll leans, banks and loops with its seat (player.js asks for this) */
  tilt(p, size) {
    const f = this.seatFrame(Math.max(0, this.seatOf(p))), d = this.doll;
    d.x = f.p[0] - f.u[0] * 0.78 * size; d.y = f.p[1] - f.u[1] * 0.78 * size; d.z = f.p[2] - f.u[2] * 0.78 * size;
    d.yaw = Math.atan2(f.t[0], f.t[2]); d.pitch = Math.asin(clamp(-f.t[1], -1, 1)); d.roll = Math.atan2(f.x[1], f.u[1]);
    return d;
  }
  /** where a child is set down. By default: just where they are */
  exit(p, i) { const s = this.seatFrame(i).p; return [s[0], s[1] - 0.5, s[2]]; }
  unride(p) {
    const i = this.seatOf(p); if (i < 0) { getOff(this.g, p); return; }
    const [x, y, z] = this.exit(p, i), W = this.g.world;
    this.who[i] = null;
    getOff(this.g, p, x, Math.max(y, W.height(x, z) + 0.05, W.surface(x, z, y + 0.6) + 0.05, -0.6), z);
    p.fairFloat = true;
    this.g.burst(p.x, p.y + 0.8, p.z, p.brand.color, 10, 1.8);
  }
  /** a camera that leans gently back to where it should look, unless the child is looking round */
  lookTo(p, dt, yaw, rate = 2) {
    if (p.cam.manual > 0 || p.ui) return;
    const d = Math.atan2(Math.sin(yaw - p.cam.yaw), Math.cos(yaw - p.cam.yaw));
    p.cam.yaw += d * (1 - Math.exp(-rate * (p.cam.calm ? 0.4 : 1) * dt));
  }
}

/** a few sparkles */
export function sparkle(g, x, y, z, col, n = 1, spread = 0.6, life = 1) {
  for (let k = 0; k < n; k++) g.gfx.spawn(x + (Math.random() - 0.5) * spread, y + (Math.random() - 0.5) * spread * 0.5, z + (Math.random() - 0.5) * spread,
    (Math.random() - 0.5) * 0.6, 0.4 + Math.random() * 0.6, (Math.random() - 0.5) * 0.6, { size: 0.22 + Math.random() * 0.12, col: mix(col, C.white, 0.35), life: life * (0.7 + Math.random() * 0.6), shape: 4, add: 0.8, spin: 3 });
}
/** a tune note, if sound has started */
export function note(g, f, len, vol, type = 'triangle', delay = 0) {
  const s = g.sound; if (s.ctx && s.ctx.state === 'running' && s.tone) s.tone(f, s.ctx.currentTime + delay, len, vol, { type, to: s.sfx });
}
export const hz = (semi) => 261.63 * Math.pow(2, semi / 12);
