// Things that carry children through the high air: the balloon by the plaza, the sky whale and the Moonboat. Six seats each,
// so a whole family fits. They wait for friends, set everybody down by themselves, and Hop off works anywhere on the way.
import { aff, clamp, damp, dampAngle, smooth, lerp, TAU } from '../core/math.js';
import { C, mix } from '../brand.js';
import { Rig } from '../actors/rig.js';
import { getOn, getOff } from './rides.js';
import { along, at, local, FOOT, DOCK, T, VOYAGE, WHALE_AT, WHALE_YAW, WHALE_TRIP } from '../world/sky-paths.js';
import { BALLOON, WHALE, WHALE_SEATS, BOAT, BOAT_SEATS } from './sky-models.js';

const M = new Float32Array(12), A = [0, 0, 0], B = [0, 0, 0], HIP = 0.62, WAIT = 3, CALL = 13, STAND = 1.1;

/** seats, waiting for friends, and letting go */
class Ferry {
  constructor(sky, seats, { pose = 'sit', cam, icon, text }) { Object.assign(this, { sky, g: sky.g, seats, pose, cam, icon, text, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, speed: 0, wait: 0, moving: false }); }
  get riders() { return this.g.players.filter((p) => p.host === this); }
  board(p) {
    const k = this.seats.findIndex((_, i) => !this.riders.some((q) => q.skySeat === i)); if (k < 0 || !getOn(this.g, p, this, { pose: this.pose, cam: this.cam })) return false;
    p.skySeat = k; this.wait = Math.min(this.wait, 1.4); this.sky.chime([7, 12], 0.08); this.carry(p, 0); return true;
  }
  carry(p) {
    const s = this.seats[p.skySeat] || this.seats[0]; aff(M, 0, this.x, this.y, this.z, this.pitch, this.yaw, this.roll);
    p.x = M[0] * s[0] + M[1] * s[1] + M[2] * s[2] + M[3]; p.y = M[4] * s[0] + M[5] * s[1] + M[6] * s[2] + M[7]; p.z = M[8] * s[0] + M[9] * s[1] + M[10] * s[2] + M[11];
    p.yaw = this.yaw + (s[3] || 0); p.speed = this.moving ? this.speed : 0;
  }
  unride(p) { p.skyOff = this; getOff(this.g, p, p.x, p.y - HIP + 0.2, p.z); }
  /** everybody off, side by side, at a spot and facing a way */
  land(x, y, z, a) { this.riders.forEach((p, k) => { const q = (k - 1) * 1.25; p.skyOff = this; getOff(this.g, p, x + Math.cos(a) * q, y + 0.3, z - Math.sin(a) * q); p.yaw = p.moveYaw = a; p.skyRest = 1; this.g.hearts(p); }); }
  /** still long enough beside it: hop in without a button. spot: where children stand to get on */
  invite(dt, x, y, z, r) {
    for (const p of this.g.players) {
      const d = Math.hypot(p.x - x, p.z - z); if (p.skyOff === this && d > r + 3) p.skyOff = null;
      if (p.mode !== 'foot' || p.ui || p.comet || !p.grounded || p.skyOff === this || d > r || Math.abs(p.y - y) > 2 || p.speed > 0.6 || p.dance >= 0) { if (p.skyWait?.f === this) p.skyWait = null; continue; }
      if (p.skyWait?.f !== this) p.skyWait = { f: this, t: 0 }; if ((p.skyWait.t += dt) > STAND) { p.skyWait = null; this.board(p); }
    }
  }
  /** true when it is time to go: a moment for friends to climb in, or everybody is here */
  ready(dt) { const n = this.riders.length; if (!n) { this.wait = 0; return false; } this.wait += dt; return this.wait > (n >= this.g.players.length ? 1.2 : WAIT); }
  waiting(x, y, z, r = CALL) { return this.g.players.some((p) => p.mode === 'foot' && p.grounded && p.skyOff !== this && Math.abs(p.y - y) < 6 && Math.hypot(p.x - x, p.z - z) < r); }
  offerAt(p, put, x, y, z, r) { if (!this.moving && this.riders.length < this.seats.length) put(x, y, z, r, { icon: this.icon, text: this.text, go: () => this.board(p) }); }
}

// ---------------------------------------------------------------- the balloon: plaza and Cotton Hollow
export class Lift extends Ferry {
  constructor(sky) {
    super(sky, Array.from({ length: BALLOON.seats }, (_, k) => { const a = k / BALLOON.seats * TAU + 0.5; return [Math.sin(a) * BALLOON.seatR, BALLOON.sit + 0.15, Math.cos(a) * BALLOON.seatR, a]; }), { cam: [11, 2.4, -0.16], icon: '🎈', text: 'Fly to the clouds' });
    this.low = [FOOT.x, this.g.world.height(FOOT.x, FOOT.z) + 0.38, FOOT.z]; this.high = [DOCK[0], T.village.y + 0.04, DOCK[2]]; this.u = 0; this.dir = 1; this.idle = 0; this.place();
  }
  place() {
    const u = this.u, a = this.low, b = this.high, h = smooth(0.3, 0.9, u); // up first, then over: it comes down on the cloud from above
    this.x = lerp(a[0], b[0], h); this.z = lerp(a[2], b[2], h); this.y = lerp(a[1], b[1] + 5, smooth(0, 0.74, u)) - 5 * smooth(0.84, 1, u);
    const t = this.sky.t, sw = this.moving ? 1 : 0.35; this.roll = Math.sin(t * 0.8) * 0.035 * sw; this.pitch = Math.sin(t * 0.63 + 1) * 0.03 * sw; this.yaw = Math.sin(t * 0.13) * 0.4; this.speed = 0;
  }
  update(dt) {
    const g = this.g, end = this.u < 0.5 ? this.low : this.high, away = this.u < 0.5 ? this.high : this.low;
    if (!this.moving) {
      this.idle += dt; this.invite(dt, ...end, 2.3); const empty = !this.riders.length;
      const go = this.ready(dt) || (empty && this.idle > 1.5 && !this.waiting(...end, 5) && (this.waiting(...away) || (this.u > 0.5 && this.idle > 20)));
      if (go) { this.moving = true; this.dir = this.u < 0.5 ? 1 : -1; this.idle = 0; if (this.riders.length) { this.sky.chime([0, 4, 7, 12], 0.12); g.fx('whoosh', this.riders[0]); } }
    } else {
      this.u = clamp(this.u + this.dir * dt / (this.riders.length ? 15 : 6), 0, 1);
      if (Math.random() < dt * 10 && this.sky.near(this.x, this.y, this.z, 90)) g.gfx.spawn(this.x + (Math.random() - 0.5) * 3, this.y - 0.2, this.z + (Math.random() - 0.5) * 3, 0, -0.8, 0, { size: 0.36, col: Math.random() < 0.5 ? C.butter : C.blush, life: 1.8, shape: 4, add: 0.7 });
      if (this.u === 0 || this.u === 1) {
        this.moving = false; this.wait = 0; if (this.u) { const v = T.village, [x, y, z] = at(v, v.prev, v.r - 3.4); const n = this.riders[0]; this.land(x, y, z, v.prev + Math.PI); if (n) this.sky.arrive(n, 0); }
        else { const a = Math.atan2(-this.x, 14 - this.z); this.land(this.x + Math.sin(a) * 2.2, this.y, this.z + Math.cos(a) * 2.2, a); } }
    }
    this.place();
  }
  offer(p, put) { const e = this.u < 0.5 ? this.low : this.high; this.offerAt(p, put, ...e, 4.6); }
}

// ---------------------------------------------------------------- the sky whale
export class Whale extends Ferry {
  constructor(sky) {
    super(sky, WHALE_SEATS.map(([x, y, z]) => [x, y + 0.35, z]), { pose: 'ride', cam: [19, 3.4, -0.2], icon: '🐋', text: 'Ride the whale' });
    this.rig = new Rig(WHALE, 127); this.baby = new Rig(WHALE, 128); this.s = 0; this.v = 0; this.spout = 4; this.home = [WHALE_AT[0], T.whale.y - 2.6, WHALE_AT[1]]; this.calf = { x: this.home[0] + 9, y: this.home[1] + 5, z: this.home[2] + 6, yaw: WHALE_YAW };
    this.pier = local(T.whale, 0, -T.whale.r - 3.6); this.at();
  }
  at() { if (!this.moving) { [this.x, this.y, this.z] = this.home; this.yaw = WHALE_YAW; } }
  update(dt) {
    const g = this.g, t = this.sky.t, [px, pz] = this.pier, py = T.whale.y + 0.3; if (!this.moving && !this.sky.high && !this.s) return;
    if (!this.moving) {
      [this.x, this.y, this.z] = this.home; this.y += Math.sin(t * 0.7) * 0.28; this.yaw = dampAngle(this.yaw, WHALE_YAW, 2, dt); this.pitch = damp(this.pitch, Math.sin(t * 0.5) * 0.015, 2, dt); this.roll = Math.sin(t * 0.43) * 0.02; this.v = 0;
      this.invite(dt, px, py, pz, 1.9); if (this.ready(dt)) { this.moving = true; this.s = 0; this.call(); }
    } else {
      const left = WHALE_TRIP.len - this.s; this.v = damp(this.v, Math.min(17, 1.6 + left * 0.45), 0.8, dt); this.s += this.v * dt; along(WHALE_TRIP, this.s, A); along(WHALE_TRIP, this.s + 5, B); if (left < 7) { along(WHALE_TRIP, this.s - 5, B); for (let i = 0; i < 3; i++) B[i] = 2 * A[i] - B[i]; }
      const yaw = Math.atan2(B[0] - A[0], B[2] - A[2]), turn = Math.sin(yaw - this.yaw), k = damp(0, 1, 2.2, dt); [this.x, this.y, this.z] = A; this.yaw = dampAngle(this.yaw, yaw, 3, dt); this.pitch += (clamp(-Math.atan2(B[1] - A[1], 5) * 0.8, -0.5, 0.5) - this.pitch) * k; this.roll += (clamp(-turn * 1.4, -0.22, 0.22) - this.roll) * k; this.speed = this.v;
      if (Math.random() < dt * 26) { const a = (Math.random() - 0.5) * 9; g.gfx.spawn(this.x + Math.cos(this.yaw) * a, this.y - 1 + Math.random() * 3, this.z - Math.sin(this.yaw) * a, 0, 0.2, 0, { size: 0.6, col: mix(C.sky, C.white, Math.random()), life: 2.4, shape: 4, add: 0.7 }); }
      if (left < 1) { this.moving = false; this.s = 0; const a = T.whale.ry; this.land(px + Math.sin(a) * 8, T.whale.y, pz + Math.cos(a) * 8, a); this.call(); }
    }
    if ((this.spout -= dt) < 0) { this.spout = this.moving ? 7 : 9; this.blow(); }
    // her calf plays about her: loops while they travel, naps close by when she rests
    const c = this.calf, w = t * (this.moving ? 0.9 : 0.35), R = this.moving ? 10 : 11, gx = this.x + Math.cos(this.yaw) * R * Math.sin(w) - Math.sin(this.yaw) * 5, gy = this.y + 3 + 3.5 * Math.cos(w * 1.3), gz = this.z - Math.sin(this.yaw) * R * Math.sin(w) - Math.cos(this.yaw) * 5, ox = c.x, oy = c.y, oz = c.z;
    c.x = damp(c.x, gx, 1.6, dt); c.y = damp(c.y, gy, 1.6, dt); c.z = damp(c.z, gz, 1.6, dt); const mx = c.x - ox, mz = c.z - oz, my = c.y - oy; if (Math.hypot(mx, mz) > dt * 0.4) c.yaw = dampAngle(c.yaw, Math.atan2(mx, mz), 2.5, dt);
    const swim = (r, f, amp) => { r.rx.fill(0); r.ry.fill(0); r.rz.fill(0); r.rx[1] = Math.sin(f) * 0.14 * amp; r.rx[2] = Math.sin(f - 0.9) * 0.34 * amp; r.rz[3] = Math.sin(f * 0.7) * 0.24 * amp; r.rz[4] = -r.rz[3]; }, glow = 0.35 + (g.env?.night || 0) * 0.65;
    swim(this.rig, t * (this.moving ? 2.2 : 0.9), this.moving ? 1.3 : 0.6); swim(this.baby, t * 3.4, 1.4); this.rig.tint = [1, 1, 1, glow]; this.baby.tint = [1, 0.94, 1, glow]; this.rig.write(g.gfx.bones, this.x, this.y, this.z, this.yaw, this.pitch, this.roll); this.baby.write(g.gfx.bones, c.x, c.y, c.z, c.yaw, clamp(-my / Math.max(dt, 1e-3) * 0.08, -0.5, 0.5), 0, 0.3);
  }
  call() { const n = this.sky; if (!n.near(this.x, this.y, this.z, 90)) return; for (const [f, d] of [[196, 0], [247, 0.5], [330, 1.0]]) n.note(f, 1.5, 0.09, 'sine', d); }
  blow() { if (!this.sky.near(this.x, this.y, this.z, 90)) return; const s = Math.sin(this.yaw), c = Math.cos(this.yaw), x = this.x - s * 6.2, z = this.z - c * 6.2; for (let k = 0; k < 22; k++) { const a = k / 22 * TAU; this.g.gfx.spawn(x, this.y + 3.2, z, Math.cos(a) * 1.7 + s * this.v * 0.6, 7 + Math.random() * 3, Math.sin(a) * 1.7 + c * this.v * 0.6, { size: 0.6, col: k % 3 ? mix(C.sky, C.white, 0.6) : C.blush, life: 2.2, shape: k % 3 ? 7 : 2, g: 5, add: 0.3, delay: Math.random() * 0.25 }); } }
  offer(p, put) { this.offerAt(p, put, this.pier[0], T.whale.y + 0.3, this.pier[1], 5); if (this.riders.length && !this.moving) return; }
}

// ---------------------------------------------------------------- the Moonboat: Cotton Hollow, past every isle, to the moon
export class Boat extends Ferry {
  constructor(sky) {
    super(sky, BOAT_SEATS.map(([x, y, z]) => [x, y - 0.05, z]), { cam: [15, 2.6, -0.2], icon: '⛵', text: 'Sail to the moon' });
    this.rig = new Rig(BOAT, 129); this.s = 0; this.v = 0; this.dir = 1; this.idle = 0; this.flap = 0; this.ends = [T.village, T.moon].map((t, k) => { const q = t.port, a = Math.atan2(t.x - q[0], t.z - q[2]); return k ? at(t, a + Math.PI, t.r - 2.2) : [...local(t, 45.2, 8.2)].flatMap((v, i) => (i ? [t.y, v] : [v])); });
    this.aim(0.01); this.yaw = this.goal;
  }
  aim(dt) { along(VOYAGE, this.s, A); const f = this.s < VOYAGE.len - 8 ? 6 : -6; along(VOYAGE, this.s + f, B); const q = f * this.dir > 0 ? 1 : -1; this.goal = Math.atan2((B[0] - A[0]) * q, (B[2] - A[2]) * q); this.climb = Math.atan2((B[1] - A[1]) * q, Math.hypot(B[0] - A[0], B[2] - A[2])); [this.x, this.y, this.z] = A; }
  update(dt) {
    const g = this.g, t = this.sky.t, end = this.s < VOYAGE.len / 2 ? 0 : 1; if (!this.moving && !this.sky.high) { this.rest(dt); return; }
    if (!this.moving) {
      this.idle += dt; const e = this.ends[end], o = this.ends[1 - end]; this.text = end ? 'Sail home' : 'Sail to the moon'; this.invite(dt, ...e, 2.2);
      if (this.ready(dt)) { this.moving = true; this.dir = end ? -1 : 1; this.idle = 0; this.sky.chime([0, 7, 12, 16, 19], 0.14); }
      else if (!this.riders.length && this.idle > 2 && this.waiting(...o, 12) && !this.waiting(...e, 12)) { this.s = end ? 110 : VOYAGE.len - 110; this.dir = end ? -1 : 1; this.v = 16; this.moving = true; this.idle = 0; this.aim(dt); this.yaw = this.goal; g.burst(this.x, this.y + 2, this.z, C.gold, 30, 5); } // called: out of a puff of stars, the last bit of the way
    } else {
      const left = this.dir > 0 ? VOYAGE.len - this.s : this.s; this.v = damp(this.v, Math.min(27, 1.5 + left * 0.42), 0.9, dt); this.s = clamp(this.s + this.v * this.dir * dt, 0, VOYAGE.len); this.speed = this.v;
      if (Math.random() < dt * 30) g.gfx.spawn(this.x - Math.sin(this.yaw) * 6 + (Math.random() - 0.5) * 2, this.y, this.z - Math.cos(this.yaw) * 6 + (Math.random() - 0.5) * 2, 0, -0.4, 0, { size: 0.55, col: mix(C.butter, C.lilac, Math.random()), life: 2.6, shape: Math.random() < 0.7 ? 4 : 1, add: 0.8 });
      if (left < 0.6) { const k = this.dir > 0 ? 1 : 0, e = this.ends[k], c = k ? T.moon : T.village, a = k ? Math.atan2(c.x - e[0], c.z - e[2]) : T.village.ry + Math.PI, n = this.riders[0]; this.moving = false; this.s = k ? VOYAGE.len : 0; this.wait = this.idle = 0; this.land(...e, a); if (n && k) this.sky.arrive(n, 7); }
    }
    this.aim(dt); const turn = Math.sin(this.goal - this.yaw); if (this.moving) this.yaw = dampAngle(this.yaw, this.goal, 1.8, dt); this.roll = damp(this.roll, this.moving ? clamp(-turn * 1.6, -0.25, 0.25) : 0, 1.6, dt); this.pitch = damp(this.pitch, this.moving ? clamp(-this.climb * 0.55, -0.4, 0.4) : 0, 1.4, dt); this.y += Math.sin(t * 1.1) * 0.12; this.rest(dt);
  }
  rest(dt) { const r = this.rig, t = this.sky.t; this.flap = damp(this.flap, this.moving ? 1 : 0, 1.5, dt); r.ry[1] = Math.sin(t * 0.7) * 0.09; r.ry[2] = Math.sin(t * 0.7 + 0.8) * 0.11; const f = lerp(1.15, 0.1 + Math.sin(t * 2.6) * 0.42, this.flap); r.rz[3] = f; r.rz[4] = -f; r.rz[5] = Math.sin(t * 1.9) * 0.2; r.tint = [1, 1, 1, 0.5 + (this.g.env?.night || 0) * 0.5]; r.write(this.g.gfx.bones, this.x, this.y, this.z, this.yaw, this.pitch, this.roll); }
  offer(p, put) { this.offerAt(p, put, ...this.ends[this.s < VOYAGE.len / 2 ? 0 : 1], 5); }
}
