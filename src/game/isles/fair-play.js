// The fair's playthings: glowing trails on the skating ring, spotlights in the big top, balloons, treats and the fireworks star.
import { clamp, damp, TAU } from '../../core/math.js';
import { C, mix, PLAYERS } from '../../brand.js';
import { ISLE, G, TENT, RINK, BALLOONS, POPCORN, FLOSS, BUTTON } from '../../world/isles/fair-plan.js';
import { STAGE, SPOTS_AT } from '../../world/isles/fair-props-town.js';
import { bone, sparkle, note, hz, norm, cross } from './fair-ride.js';
import { BITS, BALLOON_UP } from './fair-models.js';

const RAINBOW = [C.rose, C.butter, C.sky, C.mint, C.lilac, C.peach];
const WALTZ = [0, 4, 7, 4, 7, 12, -3, 0, 4, 9, 4, 0, -7, -3, 0, 5, 9, 5, -5, -1, 2, 7, 2, -1];
const at = (p) => [ISLE.x + p.x, ISLE.z + p.z];

export class Play {
  constructor(fair) {
    this.fair = fair; this.g = fair.g; const W = fair.g.world;
    [this.rx, this.rz] = at(RINK); this.ry = W.height(this.rx, this.rz);
    [this.tx, this.tz] = at(TENT); this.ty = W.height(this.tx, this.tz);
    [this.bx, this.bz] = at(BUTTON); this.by = W.height(this.bx, this.bz);
    this.stalls = [[BALLOONS, 'balloon'], [POPCORN, 'corn'], [FLOSS, 'floss']].map(([q, kind]) => { const [x, z] = at(q); return { x, z, y: W.height(x, z), kind }; });
    this.balloons = new Map(); this.treats = new Map(); this.beat = 0; this.again = 0; this.shows = 0;
    this.lamps = SPOTS_AT.map(([a, y, b]) => { const w = this.tent(a, b); return { p: [w[0], this.ty + y, w[1]], aim: [this.tx, this.ty, this.tz] }; });
  }
  /** a point of the big top's own floor plan, in the world */
  tent(a, b) { const c = Math.cos(TENT.ry), s = Math.sin(TENT.ry); return [this.tx + a * c + b * s, this.tz - a * s + b * c]; }

  offer(p, put) {
    for (const q of this.stalls) {
      const o = q.kind === 'balloon' ? (this.balloons.get(p)?.fly === 0 ? { icon: '☁️', text: 'Let it fly', go: () => this.release(p) } : { icon: '🎈', text: 'Take a balloon', go: () => this.give(p) })
        : q.kind === 'corn' ? { icon: '🍿', text: 'Popcorn', go: () => this.treat(p, 'corn') } : { icon: '🍭', text: 'Candy floss', go: () => this.treat(p, 'floss') };
      put(q.x, q.y + 0.6, q.z, 3.4, o);
    }
    put(this.bx, this.by + 0.8, this.bz, 3.6, { icon: '🎆', text: 'Fireworks', go: () => this.fireworks(p) });
  }
  give(p) {
    this.balloons.set(p, { x: p.x, y: p.y + 1.2, z: p.z, ax: p.x, ay: p.y + 1, az: p.z, fly: 0 });
    this.g.fx('pop', p); note(this.g, hz(19), 0.3, 0.1); note(this.g, hz(24), 0.4, 0.08, 'triangle', 0.1); this.g.burst(p.x, p.y + 2.4, p.z, p.brand.color, 10, 1.6);
  }
  release(p) { const b = this.balloons.get(p); if (!b) return; b.fly = 0.01; this.g.fx('whoosh', p); p.emote = 'wave'; p.emoteT = 2.4; }
  treat(p, kind) {
    this.treats.set(p, { kind, t: 12, bite: 1.2 }); this.g.fx('pop', p); p.emote = 'cheer'; p.emoteT = 1.2;
    for (let k = 0; k < 12; k++) this.g.gfx.spawn(p.x, p.y + 1.6, p.z, (Math.random() - 0.5) * 2.4, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 2.4,
      { size: 0.2, col: kind === 'corn' ? mix(C.butter, C.white, Math.random()) : mix(p.brand.color, C.white, 0.4), life: 1, shape: kind === 'corn' ? 0 : 2, g: 5, add: 0.2 });
  }
  /** the big star: one child gets a lovely show, and every friend who joins makes it bigger */
  fireworks(p) {
    if (this.again > 0) return; this.again = 2.5; this.shows++;
    const g = this.g, near = g.players.filter((q) => Math.hypot(q.x - this.bx, q.z - this.bz) < 5.5), n = Math.max(1, near.length), cols = (near.length ? near : [p]).map((q) => q.brand.color);
    for (let k = 0; k < 4 + n * 3; k++) {
      const a = k * 2.4, d = 6 + (k % 4) * 4;
      g.firework(this.bx + Math.sin(a) * d, this.by + 17 + (k % 5) * 3, this.bz - 14 + Math.cos(a) * d * 0.6, cols[k % cols.length], 0.1 + k * 0.24, k % 3 === 0 ? 0 : undefined);
    }
    if (n > 1) for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; g.firework(this.bx + Math.sin(a) * 13, this.by + 24, this.bz - 14 + Math.cos(a) * 9, RAINBOW[k % 6], 0.6 + (4 + n * 3) * 0.24, k & 1); }
    [0, 4, 7, 12, 16, 19, 24].forEach((q, k) => note(g, hz(q), 0.7, 0.09, 'triangle', k * 0.08));
    g.fx('gift'); g.burst(this.bx, this.by + 1.4, this.bz, C.gold, 30, 4);
    for (const q of near) { g.rumble(q, 0.4, 0.8, 500); if (q.mode === 'foot') { q.emote = 'cheer'; q.emoteT = 3; } }
  }

  // ------------------------------------------------------------ every frame
  update(dt, busy, row) {
    this.again -= dt;
    if (busy) { this.skate(dt); this.spot(dt); }
    this.carry(dt, row);
    const t = this.fair.t;
    if (busy && this.g.players.some((p) => Math.hypot(p.x - this.bx, p.z - this.bz) < 20) && Math.random() < dt * 2.5) sparkle(this.g, this.bx, this.by + 1.4, this.bz, RAINBOW[Math.floor(t * 2) % 6], 1, 2.4);
  }
  /** skating leaves glowing trails, and the music box plays a waltz while anybody is on the ring */
  skate(dt) {
    const g = this.g; let on = 0;
    for (const p of g.players) {
      const inside = p.mode === 'foot' && Math.hypot(p.x - this.rx, p.z - this.rz) < RINK.r && p.y - this.ry < 2.5;
      if (!inside) { p.fairTrail = null; p.fairRink = 0; continue; }
      on++; p.fairRink = (p.fairRink || 0) + dt;
      if (!p.prompt && p.fairRink < 8 && !p.ui) p.prompt = { btn: 'run', icon: '⛸️', text: 'Hold to glide' };
      const last = p.fairTrail; if (!last || !p.grounded) { p.fairTrail = [p.x, p.z]; continue; }
      const dx = p.x - last[0], dz = p.z - last[1], d = Math.hypot(dx, dz); if (d < 0.32) continue;
      const nx = -dz / d, nz = dx / d, fast = p.skating, col = p.brand.color;
      for (let k = 1; k <= Math.min(3, Math.floor(d / 0.32)); k++) {
        const q = k * 0.32 / d;
        for (const side of fast ? [-0.17, 0.17] : [0]) g.gfx.spawn(last[0] + dx * q + nx * side, this.ry + 0.09, last[1] + dz * q + nz * side, 0, 0, 0,
          { size: fast ? 0.46 : 0.34, col: mix(col, C.white, 0.18), life: fast ? 4.2 : 2.4, shape: 0, add: 0.65 });
      }
      if (Math.random() < 0.18) sparkle(g, p.x, this.ry + 0.3, p.z, col, 1, 0.6);
      p.fairTrail = [p.x, p.z];
    }
    if (!on) return;
    const b = Math.floor(g.sound.beat() * 2); if (b === this.beat) return; this.beat = b;
    const q = WALTZ[((b % WALTZ.length) + WALTZ.length) % WALTZ.length];
    note(g, hz(q + 12), 0.55, 0.055, 'triangle'); if (b % 3 === 0) note(g, hz(q - 12), 0.8, 0.07, 'sine');
    if (on > 1 && b % 3 === 0) note(g, hz(q + 19), 0.5, 0.035, 'sine'); // friends add a harmony
  }
  /** the big top's four lamps find whoever is dancing; with nobody dancing they sweep the stage */
  spot(dt) {
    const g = this.g, near = g.players.some((p) => Math.hypot(p.x - this.tx, p.z - this.tz) < 32); if (!near) return;
    const dancers = g.players.filter((p) => p.dance >= 0 && p.mode === 'foot' && Math.hypot(p.x - this.tx, p.z - this.tz) < TENT.r);
    const stage = this.tent(0, STAGE.z), t = this.fair.t;
    for (const [k, l] of this.lamps.entries()) {
      const p = dancers.length ? dancers[k % dancers.length] : null;
      const want = p ? [p.x, p.y + 0.05, p.z] : [stage[0] + Math.sin(t * 0.7 + k * 1.6) * 2.6, this.ty + STAGE.top + 0.05, stage[1] + Math.cos(t * 0.9 + k * 2.2) * 2.2];
      for (let j = 0; j < 3; j++) l.aim[j] = damp(l.aim[j], want[j], p ? 6 : 2, dt);
      const col = p ? mix(p.brand.color, C.white, 0.35) : RAINBOW[(k * 2) % 6], [x, y, z] = l.p, [a, b, c] = l.aim;
      if (Math.random() < dt * 30) g.gfx.spawn(a, b + 0.06, c, 0, 0, 0, { size: p ? 1.9 : 1.5, col, life: 0.12, shape: 0, add: 0.6 });
      if (Math.random() < dt * 40) { const q = 0.08 + Math.random() * 0.85; g.gfx.spawn(x + (a - x) * q, y + (b - y) * q, z + (c - z) * q, 0, 0, 0, { size: 0.2 + q * 0.7, col, life: 0.16, shape: 0, add: 0.3 }); }
    }
    if (dancers.length && Math.random() < dt * dancers.length * 5) g.gfx.spawn(stage[0] + (Math.random() - 0.5) * 8, this.ty + 6, stage[1] + (Math.random() - 0.5) * 8, 0, -0.6, 0,
      { size: 0.18, col: RAINBOW[Math.floor(Math.random() * 6)], life: 4, shape: 3, g: 0.4, spin: 5, add: 0.1 });
  }
  /** balloons trail on their strings, treats ride in a hand: one bone for each child, whatever they are doing */
  carry(dt, row) {
    const g = this.g, B = g.gfx.bones, t = this.fair.t, hide = [0, 0, 0];
    for (let k = 0; k < PLAYERS.length; k++) for (const base of [BITS.balloon, BITS.corn, BITS.floss]) bone(B, row, base + k, hide, [1, 0, 0], [0, 1, 0], [0, 0, 1], 0);
    for (const [p, b] of this.balloons) {
      if (!g.players.includes(p)) { this.balloons.delete(p); continue; }
      const c = Math.cos(p.yaw), s = Math.sin(p.yaw), size = p.look.height || 1;
      if (b.fly) { b.fly += dt; b.y += dt * (0.8 + b.fly * 0.5); b.x += Math.sin(t + p.slot) * dt * 0.5; b.ay += dt * (0.8 + b.fly * 0.5); b.ax += Math.sin(t + p.slot) * dt * 0.5; if (b.fly > 9) { this.balloons.delete(p); continue; } }
      else {
        b.ax = p.x - c * 0.36; b.az = p.z + s * 0.36; b.ay = p.footY + 0.95 * size;
        const far = Math.hypot(b.x - b.ax, b.z - b.az) > 6; // flew to a friend: the balloon comes too
        b.x = far ? b.ax : damp(b.x, b.ax, 5, dt); b.z = far ? b.az : damp(b.z, b.az, 5, dt); b.y = far ? b.ay + BALLOON_UP : damp(b.y, b.ay + BALLOON_UP + Math.sin(t * 2 + p.slot) * 0.06, 9, dt);
      }
      const u = norm([b.x - b.ax + Math.sin(t * 1.7 + p.slot * 2) * 0.05, Math.max(0.4, b.y - b.ay), b.z - b.az]), x = norm(cross(u, [Math.sin(t * 0.4 + p.slot) * 0.3, 0, 1])), f = cross(x, u);
      bone(B, row, BITS.balloon + p.slot, [b.ax, b.ay, b.az], x, u, f);
    }
    for (const [p, h] of this.treats) {
      if (!g.players.includes(p) || (h.t -= dt) <= 0) { this.treats.delete(p); continue; }
      const c = Math.cos(p.yaw), s = Math.sin(p.yaw), size = p.look.height || 1;
      const pos = [p.x + c * 0.34 + s * 0.2, p.footY + (p.mode === 'foot' ? 0.86 : 1.0) * size, p.z - s * 0.34 + c * 0.2];
      bone(B, row, (h.kind === 'corn' ? BITS.corn : BITS.floss) + p.slot, pos, [c, 0, -s], [0, 1, 0], [s, 0, c], Math.min(1, h.t * 2));
      if ((h.bite -= dt) <= 0) { h.bite = 2.2; g.sound.fx('pop', 0.6); sparkle(g, p.x + s * 0.3, p.headY - 0.55, p.z + c * 0.3, h.kind === 'corn' ? C.butter : p.brand.color, 3, 0.25, 0.6); }
    }
    for (const [k, l] of this.lamps.entries()) {
      const f = norm([l.aim[0] - l.p[0], l.aim[1] - l.p[1], l.aim[2] - l.p[2]]), x = norm(cross([0, 1, 0], f)), u = cross(f, x);
      bone(B, row, BITS.lamp + k, l.p, x, u, f);
    }
  }
}
