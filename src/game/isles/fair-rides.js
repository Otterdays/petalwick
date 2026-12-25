// The sky swings, the teacups, the swan boat and the bumper clouds.
import { clamp, damp, dampAngle, ease, TAU } from '../../core/math.js';
import { C, mix } from '../../brand.js';
import { ISLE, G, SWINGS, SWAN, CUPS, BUMPER } from '../../world/isles/fair-plan.js';
import { Seats, frameAt, level, point, bone, rowTint, sparkle, note, hz, norm, cross } from './fair-ride.js';
import { BOAT_SEATS, BOAT_SEAT_Y, CUP_SEAT, CLOUD_SEAT } from './fair-models.js';

// ---------------------------------------------------------------- the sky swings
const SPIN_TOP = 1.1, FLY = 22, LAND = 7;      // rad/s, seconds aloft, seconds to come down
export class Swings extends Seats {
  constructor(fair, row) {
    super(fair, SWINGS.seats); this.row = row; this.a = 0; this.w = 0; this.lift = 0; this.state = 'rest'; this.t = 0;
    this.x = ISLE.x + SWINGS.x; this.z = ISLE.z + SWINGS.z; this.gy = fair.g.world.height(this.x, this.z);
    this.chairs = Array.from({ length: SWINGS.seats }, () => frameAt()); this.hub = [this.x, 0, this.z]; this.place();
  }
  place() {
    const h = this.gy + SWINGS.low + (SWINGS.high - SWINGS.low) * ease(this.lift); this.hub[1] = h;
    let th = 0; for (let k = 0; k < 4; k++) th = Math.atan((this.w * this.w * (SWINGS.arm + SWINGS.chain * Math.sin(th))) / 9.8);
    for (let k = 0; k < SWINGS.seats; k++) {
      const c = this.chairs[k], phi = this.a + (k / SWINGS.seats) * TAU, ox = Math.sin(phi), oz = Math.cos(phi), swing = th + Math.sin(this.fair.t * 1.3 + k * 2) * 0.025;
      c.t[0] = oz; c.t[1] = 0; c.t[2] = -ox;                                                   // the child faces the way they fly
      c.u[0] = -ox * Math.sin(swing); c.u[1] = Math.cos(swing); c.u[2] = -oz * Math.sin(swing); // the chair swings outward
      cross(c.u, c.t, c.x);
      c.p[0] = this.x + ox * SWINGS.arm; c.p[1] = h; c.p[2] = this.z + oz * SWINGS.arm; c.yaw = Math.atan2(c.t[0], c.t[2]);
    }
  }
  seatFrame(i) {
    const c = this.chairs[i], f = this.f;
    point(c, 0, -SWINGS.chain + 0.03, 0, f.p);
    for (let j = 0; j < 3; j++) { f.x[j] = c.x[j]; f.u[j] = c.u[j]; f.t[j] = c.t[j]; }
    f.yaw = c.yaw; return f;
  }
  board(p, i) { const ok = super.board(p, i, [9.5, 1.5, -0.2]); if (ok) { this.t = Math.min(this.t, 0); note(this.g, hz(19), 0.4, 0.08); } return ok; }
  riding(p, dt) {
    if (this.state === 'rest' && !p.ui) { if (p.fairT > 1.6) p.prompt = { btn: 'jump', icon: '🚀', text: 'Fly!' }; if (p.pad.hit.jump && p.fairT > 0.5) this.go(); }
  }
  go() { if (this.state !== 'rest') return; this.state = 'fly'; this.t = 0; this.g.fx('whoosh'); [0, 7, 12].forEach((n, k) => note(this.g, hz(n + 12), 0.6, 0.08, 'triangle', k * 0.12)); }
  update(dt, busy) {
    this.sweep();
    const g = this.g, n = this.riders();
    if (this.state === 'rest') {
      if (n) { this.t += dt; if (this.t > (n === g.players.length ? 2 : 4.5)) this.go(); } else this.t = 0;
    } else {
      this.t += dt;
      if (this.state === 'fly' && (this.t > FLY || (!n && this.t > 2))) { this.state = 'land'; this.t = 0; }
      const up = this.state === 'fly';
      this.lift = clamp(this.lift + (up ? dt / 5 : -dt / LAND), 0, 1);
      this.w = damp(this.w, up ? SPIN_TOP : 0.12, up ? 0.45 : 0.55, dt);
      if (!up && this.lift <= 0 && this.w < 0.2) { this.state = 'rest'; this.t = 0; this.w = 0.14; }
    }
    if (this.state === 'rest') { this.w = damp(this.w, 0, 3, dt); if (!n) this.w = 0; }
    this.a = (this.a + this.w * dt) % TAU;
    this.place();
    if (this.state === 'fly' && n && (this.tune = (this.tune || 0) - dt) <= 0) { this.tune = 0.3; const q = [0, 4, 7, 12, 11, 7, 9, 5, 4, 7, 2, -1][(this.step = (this.step || 0) + 1) % 12]; note(g, hz(q + 12), 0.5, 0.05); }
    const B = g.gfx.bones, y = [0, 1, 0], sx = [Math.cos(this.a), 0, -Math.sin(this.a)], fz = [Math.sin(this.a), 0, Math.cos(this.a)];
    rowTint(B, this.row, 0.35 + (n ? 0.3 : 0) + (g.env?.night || 0) * 0.5);
    bone(B, this.row, 0, this.hub, sx, y, fz);
    for (let k = 0; k < SWINGS.seats; k++) { const c = this.chairs[k]; bone(B, this.row, k + 1, c.p, c.x, c.u, c.t); }
    if (busy && this.state === 'fly' && n) for (const p of this.who) if (p && Math.random() < dt * 6) sparkle(g, p.x, p.y + 0.2, p.z, p.brand.color, 1, 0.5);
  }
  offer(p, put) {
    if (this.state !== 'rest' && this.lift > 0.03) return;
    const i = this.freeNear(p, 8); if (i < 0) return;
    for (let k = 0; k < SWINGS.seats; k++) {
      if (this.who[k]) continue; const s = this.seatFrame(k).p;
      put(s[0], this.gy + 0.3, s[2], 2.6, { icon: '🎠', text: 'Ride the swings', go: () => this.board(p, k) });
    }
  }
  spot() { return this.hub; }
}

// ---------------------------------------------------------------- the teacups
export class Cups extends Seats {
  constructor(fair, row) {
    super(fair, CUPS.seats); this.row = row; this.a = 0; this.w = 0.1; this.e = 0; this.lastPress = -9; this.lastWho = null;
    this.x = ISLE.x + CUPS.x; this.z = ISLE.z + CUPS.z; this.y = fair.g.world.height(this.x, this.z);
    this.turn = Array.from({ length: CUPS.n }, (_, k) => k * 2.1); this.cup = Array.from({ length: CUPS.n }, () => frameAt()); this.place();
  }
  place() {
    for (let k = 0; k < CUPS.n; k++) { const a = this.a + (k / CUPS.n) * TAU; level(this.cup[k], this.x + Math.sin(a) * CUPS.cup, this.y + CUPS.deck, this.z + Math.cos(a) * CUPS.cup, this.turn[k]); }
  }
  seatFrame(i) {
    const c = this.cup[i >> 1], s = i & 1 ? -1 : 1, f = this.f;                      // two to a cup, face to face
    level(f, 0, 0, 0, c.yaw + (s > 0 ? Math.PI : 0)); point(c, 0, CUP_SEAT[1], s * CUP_SEAT[0], f.p); return f;
  }
  board(p, i) { const ok = super.board(p, i, [7.4, 1.5, -0.46]); if (ok) { note(this.g, hz(14 + i), 0.4, 0.08); this.g.fx('boing', p); } return ok; }
  /** a press spins the cups faster; two children pressing together, much faster */
  press(p) {
    const t = this.fair.t, together = this.lastWho && this.lastWho !== p && t - this.lastPress < 0.8;
    this.e = Math.min(4, this.e + (together ? 1.3 : 0.6)); this.lastPress = t; this.lastWho = p;
    note(this.g, hz(12 + this.e * 3), 0.25, 0.08); this.g.rumble(p, 0, 0.35, 80);
    if (together) { this.g.fx('heart', p); for (const q of this.who) if (q) { sparkle(this.g, q.x, q.y + 1, q.z, q.brand.color, 8, 1.6); q.emote = 'cheer'; q.emoteT = 1; } }
  }
  riding(p) {
    if (p.ui) return;
    if (p.fairT > 3) p.prompt = { btn: 'jump', icon: '🌀', text: 'Spin faster' };
    if (p.pad.hit.jump && p.fairT > 0.3 || p.pad.hit.dance) this.press(p);
  }
  exit(p) { const a = Math.atan2(p.x - this.x, p.z - this.z), r = CUPS.r + 1.1; return [this.x + Math.sin(a) * r, this.y + 0.4, this.z + Math.cos(a) * r]; }
  update(dt, busy) {
    this.sweep();
    const g = this.g, n = this.riders();
    this.e = Math.max(0, this.e - dt * (n ? 0.3 : 2));
    this.w = damp(this.w, n ? 0.42 + this.e * 0.12 : 0.1, 1.5, dt);
    const turn = this.w * dt; this.a = (this.a + turn) % TAU;
    for (let k = 0; k < CUPS.n; k++) this.turn[k] = (this.turn[k] + (k & 1 ? -1 : 1) * (n ? 0.55 + this.e * 0.75 : 0.12) * dt) % TAU;
    this.place();
    if (busy) this.walkers(turn);
    if (n && (this.tune = (this.tune || 0) - dt) <= 0) { this.tune = 0.36 - this.e * 0.04; const q = [0, 2, 4, 5, 7, 5, 4, 2][(this.step = (this.step || 0) + 1) % 8]; note(g, hz(q + 12), 0.45, 0.04, 'sine'); }
    const B = g.gfx.bones, deck = level(this.deckF ||= frameAt(), this.x, this.y, this.z, this.a);
    rowTint(B, this.row, 0.3 + (n ? 0.3 : 0) + (g.env?.night || 0) * 0.5);
    bone(B, this.row, 0, deck.p, deck.x, deck.u, deck.t);
    for (let k = 0; k < CUPS.n; k++) { const c = this.cup[k]; bone(B, this.row, k + 1, c.p, c.x, c.u, c.t); if (busy && this.e > 1.5 && Math.random() < dt * this.e * 3) sparkle(g, c.p[0], c.p[1] + 0.5, c.p[2], [C.rose, C.sky, C.butter][k], 1, 2.6, 0.8); }
  }
  /** children standing on the turning floor go round with it, and are nudged off the cups */
  walkers(turn) {
    const co = Math.cos(turn), sn = Math.sin(turn);
    for (const p of this.g.players) {
      if (p.mode !== 'foot' || p.ui || p.comet || !p.grounded) continue;
      const dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz); if (d > CUPS.r || Math.abs(p.y - this.y - CUPS.deck) > 0.3) continue;
      p.x = this.x + dx * co + dz * sn; p.z = this.z - dx * sn + dz * co; p.yaw += turn;
      for (const c of this.cup) { const ex = p.x - c.p[0], ez = p.z - c.p[2], q = Math.hypot(ex, ez); if (q < 1.6 && q > 1e-3) { p.x = c.p[0] + (ex / q) * 1.6; p.z = c.p[2] + (ez / q) * 1.6; } }
    }
  }
  offer(p, put) {
    const i = this.freeNear(p, CUPS.r + 1.5); if (i < 0) return;
    for (let k = 0; k < CUPS.n; k++) {
      if (this.who[k * 2] && this.who[k * 2 + 1]) continue; const c = this.cup[k];
      put(c.p[0], c.p[1] + 0.2, c.p[2], 3, { icon: '🫖', text: 'Ride the teacup', go: () => this.board(p, this.who[k * 2] ? k * 2 + 1 : k * 2) });
    }
  }
  spot() { return [this.x, this.y + 1, this.z]; }
}

// ---------------------------------------------------------------- the swan boat
const SWING_W = 1.25;                             // radians of phase a second: one swing every five seconds
export class Boat extends Seats {
  constructor(fair, row, first) {
    super(fair, BOAT_SEATS.length); this.row = row; this.bone0 = first; this.amp = 0; this.want = 0; this.ph = 0; this.th = 0; this.push = 0;
    this.x = ISLE.x + SWAN.x; this.z = ISLE.z + SWAN.z; this.y = fair.g.world.height(this.x, this.z);
    this.hull = frameAt(); this.place();
  }
  place() {
    const h = this.hull, s = Math.sin(this.th), c = Math.cos(this.th);
    h.p[0] = this.x; h.p[1] = this.y + SWAN.pivot; h.p[2] = this.z;
    h.u[0] = -s; h.u[1] = c; h.u[2] = 0; h.t[0] = c; h.t[1] = s; h.t[2] = 0; cross(h.u, h.t, h.x);
  }
  seatFrame(i) {
    const h = this.hull, [a, along, face] = BOAT_SEATS[i], f = this.f;
    point(h, a, -SWAN.len + BOAT_SEAT_Y, along, f.p);
    for (let j = 0; j < 3; j++) { f.t[j] = h.t[j] * face; f.u[j] = h.u[j]; f.x[j] = h.x[j] * face; }
    f.yaw = face > 0 ? Math.PI / 2 : -Math.PI / 2; return f;
  }
  board(p, i) { const ok = super.board(p, i, [10, 1.1, -0.18]); if (ok) { p.cam.yaw = Math.PI; note(this.g, hz(12 + i), 0.5, 0.08); } return ok; }
  riding(p, dt) {
    this.lookTo(p, dt, Math.PI, 3); // from the side, where a swing looks its best
    if (p.ui) return;
    if (p.fairT > 3) p.prompt = { btn: 'jump', icon: '🦢', text: 'Swing higher' };
    if (p.pad.hit.jump && p.fairT > 0.3 || p.pad.hit.dance) { this.push = Math.min(0.28, this.push + 0.07); note(this.g, hz(9 + this.push * 40), 0.35, 0.08); this.g.rumble(p, 0.2, 0.3, 120); }
  }
  exit(p, i) { const s = this.seatFrame(i).p; return Math.abs(this.th) < 0.12 ? [s[0], this.y + 0.3, this.z + (s[2] > this.z ? 2.2 : -2.2)] : [s[0], s[1] - 0.45, s[2]]; }
  update(dt, busy) {
    this.sweep();
    const g = this.g, n = this.riders();
    this.push = Math.max(0, this.push - dt * 0.02);
    this.want = n ? 0.58 + this.push : 0;
    this.amp += clamp(this.want - this.amp, -dt * (n ? 0.08 : 0.3), dt * 0.09);
    if (this.amp > 0.002) this.ph = (this.ph + SWING_W * dt) % TAU; else { this.ph = 0; this.amp = 0; }
    const was = this.th; this.th = this.amp * Math.sin(this.ph);
    this.place();
    if (n && Math.sign(was) !== Math.sign(this.th) && this.amp > 0.25) g.fx('swish');
    const h = this.hull;
    rowTint(g.gfx.bones, this.row, 0.3 + (n ? 0.3 : 0) + (g.env?.night || 0) * 0.5);
    bone(g.gfx.bones, this.row, this.bone0, h.p, h.x, h.u, h.t);
    if (busy && this.amp > 0.4) for (const p of this.who) if (p && Math.random() < dt * 4) sparkle(g, p.x, p.y, p.z, p.brand.color, 1, 0.8);
  }
  offer(p, put) {
    if (this.freeNear(p, 12) < 0) return;
    put(this.x, this.y + 0.4, this.z, 4.4, { icon: '🦢', text: 'Ride the swan', go: () => { const i = this.freeNear(p); if (i >= 0) this.board(p, i); } });
  }
  spot() { return [this.x, this.y + 2, this.z]; }
}

// ---------------------------------------------------------------- bumper clouds: soft little cars that only ever bounce
const PUFF = 1.0, TOP_SPEED = 5.6, HOME_AFTER = 6;
export class Clouds extends Seats {
  constructor(fair, row) {
    super(fair, BUMPER.n); this.row = row; this.x = ISLE.x + BUMPER.x; this.z = ISLE.z + BUMPER.z; this.y = fair.g.world.height(this.x, this.z); this.quiet = 0;
    this.all = Array.from({ length: BUMPER.n }, (_, k) => { const a = (k / BUMPER.n) * TAU + 0.5, x = this.x + Math.sin(a) * 4.6, z = this.z + Math.cos(a) * 4.6; return { x, z, hx: x, hz: z, vx: 0, vz: 0, yaw: a + Math.PI, idle: 0, squash: 0, f: frameAt() }; });
    this.place();
  }
  place() { for (const [k, c] of this.all.entries()) level(c.f, c.x, this.y + 0.04 + Math.sin(this.fair.t * 2.2 + k * 1.7) * 0.035 + (this.who[k] ? 0.03 : 0), c.z, c.yaw); }
  seatFrame(i) { const c = this.all[i].f, f = this.f; level(f, 0, 0, 0, c.yaw); point(c, 0, CLOUD_SEAT[0], CLOUD_SEAT[1], f.p); return f; }
  board(p, i) { const ok = super.board(p, i, [7.6, 1.3, -0.4]); if (ok) { this.g.fx('boing', p); this.all[i].squash = 1; } return ok; }
  riding(p) { p.speed = Math.hypot(this.all[this.seatOf(p)].vx, this.all[this.seatOf(p)].vz); }
  exit(p, i) { const c = this.all[i], a = c.yaw + Math.PI / 2; return [c.x + Math.sin(a) * 1.45, this.y + 0.25, c.z + Math.cos(a) * 1.45]; }
  boing(c, speed, a, b) {
    c.squash = Math.min(1, speed / 3);
    if (this.quiet > 0 || speed < 0.8) return; this.quiet = 0.18;
    note(this.g, 170 + Math.random() * 60, 0.22, 0.1, 'sine'); note(this.g, hz(19 + Math.floor(Math.random() * 3) * 2), 0.2, 0.05, 'sine', 0.05);
    for (const p of [a, b]) if (p) { this.g.rumble(p, 0.25, 0.4, 100); sparkle(this.g, p.x, p.y + 0.8, p.z, p.brand.color, 5, 1); }
  }
  update(dt, busy) {
    this.sweep();
    const g = this.g, R = BUMPER.r - PUFF - 0.15, players = g.players; this.quiet -= dt;
    let moving = this.riders() > 0;
    for (const c of this.all) if (Math.hypot(c.vx, c.vz) > 0.05 || Math.hypot(c.x - c.hx, c.z - c.hz) > 0.3) moving = true;
    if (moving || busy) {
      const steps = Math.max(1, Math.ceil(dt / 0.02)), h = dt / steps;
      for (let s = 0; s < steps; s++) {
        for (const [k, c] of this.all.entries()) {
          const p = this.who[k];
          if (p) {
            const pad = p.pad, free = !p.ui, yaw = g.views.controlYaw(p), m = free ? Math.min(1, Math.hypot(pad.x, pad.y)) : 0;
            let tx = 0, tz = 0;
            if (m > 0.05) { const a = Math.atan2(Math.sin(yaw) * -pad.y - Math.cos(yaw) * pad.x, Math.cos(yaw) * -pad.y + Math.sin(yaw) * pad.x); tx = Math.sin(a) * TOP_SPEED * m; tz = Math.cos(a) * TOP_SPEED * m; c.yaw = dampAngle(c.yaw, a, 6, h); }
            c.vx = damp(c.vx, tx, m > 0.05 ? 2.2 : 1.2, h); c.vz = damp(c.vz, tz, m > 0.05 ? 2.2 : 1.2, h); c.idle = 0;
          } else {
            c.idle += h; c.vx = damp(c.vx, 0, 1.6, h); c.vz = damp(c.vz, 0, 1.6, h);
            if (c.idle > HOME_AFTER) { c.vx += (c.hx - c.x) * h * 0.9; c.vz += (c.hz - c.z) * h * 0.9; }
          }
          c.x += c.vx * h; c.z += c.vz * h;
          const dx = c.x - this.x, dz = c.z - this.z, d = Math.hypot(dx, dz);
          if (d > R) { // the padded ring: bounce softly back in
            const nx = dx / d, nz = dz / d, into = c.vx * nx + c.vz * nz; c.x = this.x + nx * R; c.z = this.z + nz * R;
            if (into > 0) { const kick = into * 1.7 + (into > 1 ? 0.8 : 0); c.vx -= nx * kick; c.vz -= nz * kick; this.boing(c, into, p); }
          }
        }
        for (let i = 0; i < this.all.length; i++) for (let j = i + 1; j < this.all.length; j++) {
          const a = this.all[i], b = this.all[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
          if (d >= PUFF * 2 || d < 1e-4) continue;
          const nx = dx / d, nz = dz / d, o = (PUFF * 2 - d) / 2, rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
          a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o;
          if (rel > 0) { const kick = rel * 0.95 + (rel > 0.8 ? 0.9 : 0); a.vx -= nx * kick; a.vz -= nz * kick; b.vx += nx * kick; b.vz += nz * kick; this.boing(a, rel, this.who[i], this.who[j]); b.squash = a.squash; }
        }
      }
    }
    // a walker bumps a cloud along, never the other way about
    if (busy) for (const p of players) {
      if (p.mode !== 'foot' || p.comet || Math.abs(p.y - this.y) > 1.2) continue;
      for (const [k, c] of this.all.entries()) { const dx = c.x - p.x, dz = c.z - p.z, d = Math.hypot(dx, dz); if (d < PUFF + 0.3 && d > 1e-3) { const push = PUFF + 0.3 - d; if (this.who[k]) { p.x -= (dx / d) * push; p.z -= (dz / d) * push; } else { c.x += (dx / d) * push; c.z += (dz / d) * push; c.vx += (dx / d) * push * 4; c.vz += (dz / d) * push * 4; } } }
    }
    this.place();
    rowTint(g.gfx.bones, this.row, 0.3 + (g.env?.night || 0) * 0.6);
    for (const [k, c] of this.all.entries()) {
      c.squash = damp(c.squash, 0, 7, dt);
      const q = c.squash * Math.sin(this.fair.t * 24) * 0.12, f = c.f, o = this.o ||= { x: [0, 0, 0], u: [0, 0, 0], t: [0, 0, 0] };
      for (let j = 0; j < 3; j++) { o.x[j] = f.x[j] * (1 + q); o.u[j] = f.u[j] * (1 - q); o.t[j] = f.t[j] * (1 + q); }
      bone(g.gfx.bones, this.row, k, f.p, o.x, o.u, o.t);
    }
  }
  offer(p, put) {
    for (const [k, c] of this.all.entries()) if (!this.who[k]) put(c.x, this.y + 0.3, c.z, 2.3, { icon: '☁️', text: 'Ride a cloud', go: () => this.board(p, k) });
  }
  spot() { return [this.x, this.y + 0.8, this.z]; }
}
