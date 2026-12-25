// What the dinosaurs do. The long-neck bows its head, takes everybody up and walks them round the isle; the
// three-horn is ridden and fed; the chime-back rings; hatchlings follow; the glider takes two on a loop in the sky.
// Every ride lets go on Hop off or a jump. Nobody is ever hurried, lost or dropped anywhere bad.
import { clamp, damp, dampAngle, wrapPi, lerp, TAU } from '../../core/math.js';
import { C, mix } from '../../brand.js';
import { getOn, getOff } from '../rides.js';
import { makeLoop } from '../farm.js';
import { DinoRig } from '../../actors/fern-rig.js';
import { BIG_BONES, BIG_SEATS, BIG_CLIMB, BIG_HEAD_AT, TRIKE_BONES, TRIKE_SEATS, TRIKE_MOUTH, STEGO_BONES, PLATES } from '../../actors/dinos.js';
import { FLY_BONES, FLY_SEATS, CHICK_BONES, CHICK_N, CHICKS, CHICK_COATS } from '../../actors/fern-little.js';
import { LOOP, PERCH, HILL, POOL, DRUMS } from '../../world/isles/fern-land.js';

const ease = (k) => k * k * (3 - 2 * k);
/** eyes shut for a moment now and then */
export function blinkStep(o, dt) { o.blinkT = (o.blinkT ?? 1 + Math.random() * 3) - dt; if (o.blinkT < -0.14) o.blinkT = Math.random() < 0.2 ? 0.14 : 2 + Math.random() * 3.5; return o.blinkT < 0 ? 1 : 0; }
/** how far a head turns to look at somebody, from a body facing `yaw` */
const turnTo = (o, p, yaw, most = 0.9) => (p ? clamp(wrapPi(Math.atan2(p.x - o.x, p.z - o.z) - yaw), -most, most) : 0);
const nearestTo = (players, x, z, r, skip) => { let best = null, bd = r; for (const p of players) { if (skip?.(p)) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } } return best; };

// ================================================================ the long-neck
export const BIG_PACE = 3.1;
const NECK_DOWN = [1.29, 0.54, 0.09, -0.24, -1.55]; // neck1..neck4 and the head, bowed to the ground
const STEP = TAU / 4.6;                             // walk cycle per metre
const LEGS = [0.25, 0.75, 0, 0.5];                  // the order four feet lift: a calm walk
const BOARD = 2.3, ALL_ABOARD = 3, GIVE_WAY = 2;    // seconds

export class LongNeck {
  constructor(F) {
    this.F = F; this.g = F.g; this.rig = new DinoRig(BIG_BONES, F.rows[0]);
    this.loop = makeLoop(LOOP.map(([x, z]) => [F.x + x, F.z + z]), 14);
    this.s = 0; this.v = 0; this.phase = 0; this.down = 0; this.wait = 0; this.state = 'rest'; this.riders = []; this.held = 0; this.look = 0; this.lift = 0; this.foot = 0; this.dance = 0;
    const o = this.loop.at(0, {}); this.x = o.x; this.z = o.z; this.yaw = o.yaw; this.y = this.g.world.height(o.x, o.z); this.pitch = 0;
  }
  free() { const taken = this.riders.map((p) => p.fern.seat); return BIG_SEATS.findIndex((_, k) => !taken.includes(k)); }
  /** where a place on her is now */
  at(bone, pt, out) { return this.rig.point(bone, pt, out); }
  head(out = [0, 0, 0]) { return this.at(5, BIG_HEAD_AT, out); }

  board(p) {
    const seat = this.free(); if (seat < 0) return;
    const from = [p.x, p.y, p.z];
    if (!getOn(this.g, p, this, { pose: 'sit', cam: [17, 2.6, -0.27] })) return;
    p.hopFrom = null; // she carries them up: no hop
    p.fern = { seat, t: 0, from };
    this.riders.push(p); this.wait = 0;
    if (this.state === 'walk') this.state = 'stop';
    this.hoot(); this.g.hearts(p);
  }
  hoot() { if (this.F.anyNear(this.x, this.z, 45)) { this.F.tone(174.6, 0.5, 0.09, 'triangle', 0, 1.12); this.F.tone(220, 0.8, 0.1, 'triangle', 0.3, 0.9); } }
  unride(p) {
    const f = p.fern; this.riders = this.riders.filter((q) => q !== p); p.fern = null;
    const side = f && BIG_SEATS[f.seat][0] < 0 ? -1 : 1, rx = Math.cos(this.yaw) * side, rz = -Math.sin(this.yaw) * side;
    let x = p.x, z = p.z, y = p.y;
    if (f && f.t > 0.35) { x += rx * 2.6; z += rz * 2.6; y -= 0.4; } else if (f) { [x, y, z] = f.from; }
    getOff(this.g, p, x, Math.max(y, this.g.world.height(x, z)), z);
  }
  carry(p, dt) {
    const f = p.fern; if (!f) return;
    if (p.pad.hit.jump && !p.ui) { this.unride(p); return; }
    const seat = this.at(0, BIG_SEATS[f.seat], this.tmp ||= [0, 0, 0]);
    if (f.t < 1) { // up her nose, over her head and down her neck
      if (this.down > 0.85 || f.t > 0.05) f.t = Math.min(1, f.t + dt / BOARD);
      const pts = [f.from, ...BIG_CLIMB.map(([b, q]) => this.at(b, q)), seat], k = ease(f.t) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(k)), u = k - i, a = pts[i], b = pts[i + 1];
      p.x = lerp(a[0], b[0], u); p.y = lerp(a[1], b[1], u) + (i === 0 ? Math.sin(u * Math.PI) * 0.7 : 0); p.z = lerp(a[2], b[2], u); p.yaw = this.yaw + Math.PI * (f.t < 0.8 ? 1 : 0);
      if (f.t >= 1) { this.F.tone(523.25 + f.seat * 70, 0.3, 0.09, 'triangle'); this.g.rumble(p, 0.1, 0.4, 90); this.g.fx('pop', p); }
    } else { p.x = seat[0]; p.y = seat[1]; p.z = seat[2]; p.yaw = this.yaw; }
    p.speed = 0;
  }

  update(dt) {
    const g = this.g, W = g.world, F = this.F, t = F.t;
    this.riders = this.riders.filter((p) => p.host === this && g.players.includes(p));
    const seated = this.riders.every((p) => p.fern.t >= 1), child = nearestTo(g.players, this.x, this.z, 26, (p) => p.host === this);
    let goal = 0, bow = 0;
    if (this.state === 'rest') { // bowed when somebody is near, tall and proud when not
      bow = this.riders.length && !seated ? 1 : child && !this.riders.length ? 1 : 0;
      if (this.riders.length && seated) { this.wait += dt; if (this.wait > ALL_ABOARD) { this.state = 'walk'; this.hoot(); } }
    } else if (this.state === 'stop') { // somebody else would like to come
      bow = 1; if (seated) { this.wait += dt; if (this.wait > 1) this.state = 'walk'; }
    } else {
      goal = this.down > 0.25 ? 0 : BIG_PACE;
      if (!this.riders.length) { // politely: never walk through a child who is standing in front
        const ahead = nearestTo(g.players, this.x + Math.sin(this.yaw) * 6, this.z + Math.cos(this.yaw) * 6, 3.4);
        if (ahead) { this.held += dt; if (this.held < GIVE_WAY) goal = 0; } else this.held = 0;
      }
    }
    this.down = clamp(this.down + clamp(bow - this.down, -dt * 0.65, dt * 0.65), 0, 1);
    this.v = damp(this.v, goal, 2, dt); if (this.v < 0.02) this.v = 0;
    let s = this.s + this.v * dt;
    if (this.state === 'walk' && s >= this.loop.length) { s = 0; this.state = 'rest'; this.wait = -5; this.v = 0; this.hoot(); }
    this.s = s;
    const o = this.loop.at(s, this.o ||= {}); this.x = o.x; this.z = o.z; this.yaw = dampAngle(this.yaw, o.yaw, 3, dt);
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), h0 = W.height(this.x + fx * 1.6, this.z + fz * 1.6), h1 = W.height(this.x - fx * 1.6, this.z - fz * 1.6);
    this.y = damp(this.y, (h0 + h1) / 2, 6, dt); this.pitch = damp(this.pitch, clamp(-Math.atan2(h0 - h1, 3.2), -0.2, 0.2), 5, dt);

    // ---- the pose
    const r = this.rig.reset(), move = clamp(this.v / BIG_PACE, 0, 1), k = ease(this.down), before = this.phase;
    this.phase += this.v * dt * STEP;
    const to = this.dance > 0.3 ? null : child, want = turnTo(this, to, this.yaw, 1.1);
    this.look = damp(this.look, want * (move > 0.5 ? 0.4 : 1), 2.5, dt);
    for (let n = 0; n < 5; n++) {
      const b = 1 + n, sway = Math.sin(t * 0.7 - n * 0.55) * 0.05 * (1 - k) + Math.sin(this.phase - n * 0.6) * 0.035 * move;
      r.rx[b] = lerp(Math.sin(t * 0.9 - n * 0.4) * 0.018 + Math.cos(this.phase * 2 - n) * 0.025 * move, NECK_DOWN[n], k);
      r.ry[b] = sway * (n < 4 ? 1 : 0.4) + this.look * [0.1, 0.12, 0.16, 0.26, 0.36][n];
    }
    if (this.dance > 0) { const beat = g.sound.beat(); for (let n = 1; n <= 5; n++) r.rz[n] += Math.sin(beat * Math.PI - n * 0.35) * 0.09 * this.dance; r.rx[5] += Math.max(0, Math.cos(beat * TAU)) * 0.14 * this.dance; }
    r.rx[5] += Math.sin(t * 1.3) * 0.02;
    for (let n = 0; n < 3; n++) { r.ry[7 + n] = Math.sin(t * 1.05 - n * 0.8) * (0.1 + n * 0.05) - Math.sin(this.phase - n) * 0.06 * move; r.rx[7 + n] = Math.sin(t * 0.8 - n) * 0.03; }
    for (let n = 0; n < 4; n++) {
      const a = this.phase + LEGS[n] * TAU;
      r.rx[10 + n * 2] = Math.sin(a) * 0.3 * move - this.pitch;
      r.rx[11 + n * 2] = Math.max(0, -Math.cos(a)) * 0.6 * move;
      r.oy[10 + n * 2] = Math.max(0, -Math.cos(a)) * 0.16 * move;
    }
    r.oy[0] = Math.abs(Math.sin(this.phase * 2)) * 0.07 * move; r.rz[0] = Math.sin(this.phase) * 0.018 * move;
    const breath = Math.sin(t * 1.6) * 0.012; r.sx[0] = 1 + breath; r.sy[0] = 1 + breath * 0.7;
    r.blink(6, blinkStep(this, dt));
    r.write(g.gfx.bones, this.x, this.y, this.z, this.yaw, this.pitch);
    // a soft thud as each foot comes down
    if (move > 0.5 && Math.floor(before / (TAU / 4)) !== Math.floor(this.phase / (TAU / 4))) {
      if (F.anyNear(this.x, this.z, 30)) F.tone(70, 0.14, 0.09, 'sine', 0, 0.6);
      for (const p of this.riders) g.rumble(p, 0.1, 0.05, 70);
      const n = this.foot++ & 3, q = this.at(11 + n * 2, [n < 2 ? (n ? -1.2 : 1.2) : (n === 2 ? 1.2 : -1.2), 0.1, n < 2 ? 1.6 : -1.4], this.tmp ||= [0, 0, 0]);
      F.puffs(q[0], this.y + 0.15, q[2], C.cream, 4, 1.2, 0.3);
    }
  }

  offer(p, put) {
    if (this.free() < 0) return;
    const go = () => this.board(p), o = { icon: '🦕', text: 'Ride up', go };
    const h = this.head(); if (this.down > 0.8 && Math.hypot(p.x - h[0], p.z - h[2]) < 3.4) put(h[0], p.y, h[2], 3.4, o);
    if (Math.hypot(p.x - this.x, p.z - this.z) < 5.6 && Math.abs(p.y - this.y) < 3) put(p.x + (this.x - p.x) * 0.55, p.y, p.z + (this.z - p.z) * 0.55, 3.2, o);
  }
  draw(D, blob) {
    D.push({ mesh: 'fernBig', low: 'fernBigL', rows: [this.rig.row], spots: [[this.x, this.y + 5, this.z]], r: 11, near: 42, far: 340 });
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    blob(this.x + fx * 1.4, this.y + 0.2, this.z + fz * 1.4, 2.0, 0.45); blob(this.x - fx * 1.4, this.y + 0.2, this.z - fz * 1.4, 2.0, 0.45);
    const h = this.head(); if (this.down > 0.6) blob(h[0], this.y + 0.2, h[2], 1.1, 0.35 * this.down);
  }
}

// ================================================================ the three-horn
const TRIKE_HOME = [12, 7], TRIKE_PACE = 1.4, TRIKE_RIDE = 5.2, TRIKE_RUN = 7.6, ROAM = 58, EAT = 2.8;
const TRIKE_DANCE = [[DRUMS.x - 5.6, DRUMS.z - 2.6], [DRUMS.x + 1.5, DRUMS.z - 6.2]]; // where the two big ones stand to dance

export class Trike {
  constructor(F) {
    this.F = F; this.g = F.g; this.rig = new DinoRig(TRIKE_BONES, F.rows[1], 0);
    this.hx = F.x + TRIKE_HOME[0]; this.hz = F.z + TRIKE_HOME[1]; this.x = this.hx; this.z = this.hz; this.y = this.g.world.height(this.x, this.z);
    this.yaw = -0.6; this.v = 0; this.tx = this.x; this.tz = this.z; this.t = 0; this.phase = 0; this.eat = 0; this.joy = 0; this.look = 0; this.riders = []; this.pitch = 0; this.rest = 0; this.dance = 0;
  }
  free() { return this.riders.length < TRIKE_SEATS.length; }
  board(p) {
    if (!this.free() || !getOn(this.g, p, this, { pose: 'ride', cam: [8.6, 1.9, -0.27] })) return;
    p.fern = { seat: this.riders.some((q) => q.fern.seat === 0) ? 1 : 0 }; this.riders.push(p); this.joy = 1.2; this.eat = 0; this.g.hearts(p); this.moo();
  }
  moo() { this.F.tone(261.6, 0.18, 0.08, 'triangle', 0, 1.25); this.F.tone(330, 0.32, 0.08, 'triangle', 0.16, 0.86); }
  unride(p) {
    this.riders = this.riders.filter((q) => q !== p); p.fern = null;
    if (this.riders.length === 1) this.riders[0].fern.seat = 0; // whoever stays takes the reins
    const side = this.riders.length ? -1 : 1, x = this.x + Math.cos(this.yaw) * 1.9 * side, z = this.z - Math.sin(this.yaw) * 1.9 * side;
    getOff(this.g, p, x, Math.max(this.g.world.surface(x, z, this.y + 1), this.y - 0.2) + 0.3, z); this.rest = 6;
  }
  carry(p) {
    if (p.pad.hit.jump && !p.ui) { this.unride(p); return; }
    const s = this.rig.point(0, TRIKE_SEATS[p.fern.seat], this.tmp ||= [0, 0, 0]); p.x = s[0]; p.y = s[1]; p.z = s[2]; p.yaw = this.yaw; p.speed = this.v;
  }
  feed(p) {
    const g = this.g; this.eat = EAT; this.joy = 0; this.feeder = p; this.yaw = Math.atan2(p.x - this.x, p.z - this.z); g.hearts(p); g.fx('pop', p); g.rumble(p, 0.1, 0.35, 100);
    if (p.grounded && p.speed < 1) { p.emote = 'cheer'; p.emoteT = 1.2; p.dance = -1; }
  }
  mouth(out) { return this.rig.point(1, TRIKE_MOUTH, out); }

  update(dt) {
    const g = this.g, W = g.world, F = this.F;
    this.riders = this.riders.filter((p) => p.host === this && g.players.includes(p));
    const driver = this.riders.find((p) => p.fern.seat === 0);
    this.t -= dt; this.joy -= dt; this.rest -= dt;
    const child = this.riders.length ? null : nearestTo(g.players, this.x, this.z, 8);
    let goal = 0, face = null;
    if (driver) {
      const pad = driver.pad, yawC = g.views.controlYaw(driver), m = driver.ui ? 0 : Math.min(1, Math.hypot(pad.x, pad.y));
      if (m > 0.05) {
        const a = Math.atan2(Math.sin(yawC) * -pad.y - Math.cos(yawC) * pad.x, Math.cos(yawC) * -pad.y + Math.sin(yawC) * pad.x);
        this.yaw = dampAngle(this.yaw, a, 4, dt); goal = m * (pad.on.run ? TRIKE_RUN : TRIKE_RIDE) * clamp(1.2 - Math.abs(wrapPi(a - this.yaw)) * 0.45, 0.25, 1);
      }
    } else if (this.riders.length) goal = 0;
    else if (this.eat > 0) face = this.feeder;
    else if (this.F.party > 0) { const [dx, dz] = TRIKE_DANCE[0], x = F.x + dx, z = F.z + dz; this.tx = x; this.tz = z; goal = Math.hypot(x - this.x, z - this.z) > 0.6 ? 3.4 : 0; if (!goal) face = { x: F.x + DRUMS.x, z: F.z + DRUMS.z }; }
    else if (child && child.speed < 2) face = child;
    else if (this.rest < 0) {
      if (this.t < 0) { const a = Math.random() * TAU, d = Math.random() * 5.5, stay = Math.random() < 0.4; this.t = 3 + Math.random() * 5; this.tx = stay ? this.x : this.hx + Math.cos(a) * d; this.tz = stay ? this.z : this.hz + Math.sin(a) * d; }
      const d = Math.hypot(this.tx - this.x, this.tz - this.z); goal = d > 0.5 ? (Math.hypot(this.x - this.hx, this.z - this.hz) > 12 ? 2.6 : TRIKE_PACE) : 0;
    }
    if (!driver && goal) this.yaw = dampAngle(this.yaw, Math.atan2(this.tx - this.x, this.tz - this.z), 3, dt);
    else if (face) this.yaw = dampAngle(this.yaw, Math.atan2(face.x - this.x, face.z - this.z), 3, dt);
    this.v = damp(this.v, goal, driver ? 3 : 4, dt);
    if (this.v > 0.05) {
      const ox = this.x, oz = this.z; this.x += Math.sin(this.yaw) * this.v * dt; this.z += Math.cos(this.yaw) * this.v * dt;
      if (W.push(this, 1.1, 2)) { if (!driver) this.t = 0; }
      const dx = this.x - F.x, dz = this.z - F.z, d = Math.hypot(dx, dz); if (d > ROAM) { this.x = F.x + dx * ROAM / d; this.z = F.z + dz * ROAM / d; } // the beach is as far as it goes
      if (W.height(this.x, this.z) < 0.6) { this.x = ox; this.z = oz; this.v = 0; }
    }
    this.y = damp(this.y, Math.max(W.surface(this.x, this.z, this.y + 0.3), 0), 12, dt);
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    this.pitch = damp(this.pitch, clamp(-Math.atan2(W.height(this.x + fx, this.z + fz) - W.height(this.x - fx, this.z - fz), 2), -0.45, 0.45), 6, dt);

    // ---- pose
    const r = this.rig.reset(), t = F.t, move = clamp(this.v / 2.5, 0, 1); this.phase += this.v * dt * 3;
    for (let n = 0; n < 4; n++) { const a = this.phase + [0, Math.PI, Math.PI, 0][n]; r.rx[4 + n] = Math.sin(a) * 0.55 * move - this.pitch * 0.5; r.oy[4 + n] = Math.max(0, -Math.cos(a)) * 0.14 * move; }
    r.oy[0] = Math.abs(Math.sin(this.phase)) * 0.09 * move; r.rz[0] = Math.sin(this.phase) * 0.03 * move;
    const look = face || child; this.look = damp(this.look, look && !this.eat ? turnTo(this, look, this.yaw, 0.7) : Math.sin(t * 0.5) * 0.2 * (1 - move), 4, dt);
    r.ry[1] = this.look; r.rx[1] = Math.sin(t * 1.4) * 0.025; r.rz[1] = this.look * 0.15;
    r.ry[3] = Math.sin(t * (this.joy > 0 || this.eat > 0 ? 9 : 2)) * (this.joy > 0 || this.eat > 0 ? 0.5 : 0.14);
    const breath = Math.sin(t * 2.1) * 0.018; r.sx[0] = 1 + breath; r.sy[0] = 1 + breath * 0.8;
    if (this.joy > 0) r.oy[0] += Math.abs(Math.sin(this.joy * 9)) * 0.22;
    let shut = blinkStep(this, dt);
    if (this.eat > 0) { // munch munch
      this.eat -= dt; const m = Math.sin(this.eat * 13); r.rx[1] = 0.2 + m * 0.07; r.rz[1] = m * 0.05; if (this.eat < 1.8) shut = 0.86; // eyes shut: delicious
      const q = this.mouth(this.tmp2 ||= [0, 0, 0]);
      if (this.eat > 0.6 && Math.random() < dt * 14) F.bit(q[0] + (Math.random() - 0.5) * 0.5, q[1] - 0.1, q[2] + (Math.random() - 0.5) * 0.5, Math.random() < 0.6 ? F.LEAFY : C.rose, 3, (Math.random() - 0.5) * 1.6, 1 + Math.random(), (Math.random() - 0.5) * 1.6, 0.2, 0.9, 6);
      if (this.eat <= 0) { this.joy = 1.6; this.moo(); F.hearts(q[0], q[1] + 1.2, q[2], C.rose, 7); }
    }
    if (this.F.party > 0 && !this.riders.length && move < 0.3) this.F.boogie(r, 0, 1, 3, 0.9);
    r.blink(2, shut);
    r.write(g.gfx.bones, this.x, this.y, this.z, this.yaw, this.pitch);
  }
  offer(p, put) {
    const d = Math.hypot(p.x - this.x, p.z - this.z); if (d > 4.5 || Math.abs(p.y - this.y) > 2) return;
    if (this.free() && d < 3) put(this.x, p.y, this.z, 3, { icon: '🦏', text: 'Ride', go: () => this.board(p) });
    if (!this.riders.length && this.eat <= 0) { const q = this.mouth(this.tmp3 ||= [0, 0, 0]); if (Math.hypot(p.x - q[0], p.z - q[2]) < 2) put(q[0], p.y, q[2], 2, { icon: '🥬', text: 'Feed', go: () => this.feed(p) }); }
  }
  draw(D, blob) {
    D.push({ mesh: 'fernTrike', low: 'fernTrikeL', rows: [this.rig.row], spots: [[this.x, this.y + 1.3, this.z]], r: 3, near: 20, far: 220 });
    blob(this.x, this.y + 0.2, this.z, 1.5, 0.5);
  }
}

// ================================================================ the chime-back
const STEGO_HOME = [-19, 33];
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19];
const TUNES = [[0, 1, 2, 3, 4, 5, 6, 7, 8], [8, 6, 4, 2, 0, 2, 4, 6, 8], [0, 2, 4, 5, 4, 2, 5, 7, 8], [4, 4, 6, 4, 8, 7, 6, 5, 4]];
const PLATE_COLS = [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac, C.rose, C.peach, C.butter];

export class Stego {
  constructor(F) {
    this.F = F; this.g = F.g; this.rig = new DinoRig(STEGO_BONES, F.rows[1], TRIKE_BONES.length);
    this.hx = F.x + STEGO_HOME[0]; this.hz = F.z + STEGO_HOME[1]; this.x = this.hx; this.z = this.hz; this.y = this.g.world.height(this.x, this.z);
    this.yaw = 1.9; this.v = 0; this.tx = this.x; this.tz = this.z; this.t = 4; this.phase = 0; this.look = 0; this.tune = -1; this.chimeT = 9; this.hit = new Float32Array(PLATES.length); this.note = PLATES.length; this.beat = 0;
  }
  chime(p) {
    this.tune = (this.tune + 1) % TUNES.length; this.chimeT = 0; this.note = 0; this.g.hearts(p); this.g.rumble(p, 0.05, 0.4, 120); this.t = 6; this.v = 0;
    if (p.grounded && p.speed < 1) { p.emote = 'wave'; p.emoteT = 1; p.dance = -1; }
  }
  ring(k, semi, vol = 0.1) {
    this.hit[k] = 1; const f = 523.25 * Math.pow(2, semi / 12); this.F.tone(f, 0.9, vol, 'sine'); this.F.tone(f * 3.01, 0.3, vol * 0.22, 'sine');
    const [z, h, y, x] = PLATES[k], q = this.rig.point(STEGO_BONES.findIndex((b) => b[0] === 'plate' + k), [x, y + h, z], this.tmp ||= [0, 0, 0]);
    this.F.bit(q[0], q[1] + 0.15, q[2], PLATE_COLS[k], 6, (Math.random() - 0.5) * 0.6, 1.3, (Math.random() - 0.5) * 0.6, 0.5, 1.3, -0.2);
    this.F.puffs(q[0], q[1], q[2], PLATE_COLS[k], 4, 1.4, 0.18, 4);
  }
  update(dt) {
    const g = this.g, W = g.world, F = this.F; this.t -= dt;
    const child = nearestTo(g.players, this.x, this.z, 8);
    let goal = 0, face = null;
    if (F.party > 0) { const [dx, dz] = TRIKE_DANCE[1], x = F.x + dx, z = F.z + dz; this.tx = x; this.tz = z; goal = Math.hypot(x - this.x, z - this.z) > 0.6 ? 3.6 : 0; if (!goal) face = { x: F.x + DRUMS.x, z: F.z + DRUMS.z }; }
    else if (child && child.speed < 3) face = child;
    else {
      if (this.t < 0) { const a = Math.random() * TAU, d = Math.random() * 3.5, stay = Math.random() < 0.5; this.t = 3 + Math.random() * 5; this.tx = stay ? this.x : this.hx + Math.cos(a) * d; this.tz = stay ? this.z : this.hz + Math.sin(a) * d; }
      goal = Math.hypot(this.tx - this.x, this.tz - this.z) > 0.4 ? (Math.hypot(this.x - this.hx, this.z - this.hz) > 8 ? 3.2 : 0.9) : 0;
    }
    if (goal) this.yaw = dampAngle(this.yaw, Math.atan2(this.tx - this.x, this.tz - this.z), 3, dt);
    else if (face) this.yaw = dampAngle(this.yaw, Math.atan2(face.x - this.x, face.z - this.z) + 0.8, 2, dt); // side on, to show the plates
    this.v = damp(this.v, goal, 4, dt);
    if (this.v > 0.05) { this.x += Math.sin(this.yaw) * this.v * dt; this.z += Math.cos(this.yaw) * this.v * dt; W.push(this, 0.9, 2); }
    this.y = damp(this.y, Math.max(W.surface(this.x, this.z, this.y + 0.3), 0), 12, dt);

    if (this.note < PLATES.length) { this.chimeT += dt; while (this.note < PLATES.length && this.chimeT > this.note * 0.14) { this.ring(this.note, SCALE[TUNES[this.tune][this.note]]); this.note++; } }
    const b = Math.floor(g.sound.beat()); if (b !== this.beat) { this.beat = b; if (F.party > 0 && this.v < 0.3) this.ring(((b * 2) % PLATES.length + PLATES.length) % PLATES.length, SCALE[((b % 9) + 9) % 9], 0.05); }

    const r = this.rig.reset(), t = F.t, move = clamp(this.v / 1.5, 0, 1); this.phase += this.v * dt * 3.4;
    for (let n = 0; n < 4; n++) { const a = this.phase + [0, Math.PI, Math.PI, 0][n]; r.rx[4 + n] = Math.sin(a) * 0.5 * move; r.oy[4 + n] = Math.max(0, -Math.cos(a)) * 0.1 * move; }
    r.oy[0] = Math.abs(Math.sin(this.phase)) * 0.05 * move;
    this.look = damp(this.look, face ? clamp(wrapPi(Math.atan2(face.x - this.x, face.z - this.z) - this.yaw), -1, 1) : Math.sin(t * 0.43) * 0.25, 3, dt);
    r.ry[1] = this.look; r.rx[1] = Math.sin(t * 1.2) * 0.04 + (move < 0.2 && !face ? 0.25 * Math.max(0, Math.sin(t * 0.35)) : 0);
    r.ry[3] = Math.sin(t * 1.8) * 0.28;
    const breath = Math.sin(t * 1.9) * 0.018; r.sx[0] = 1 + breath; r.sy[0] = 1 + breath * 0.8;
    for (let k = 0; k < PLATES.length; k++) { const h = this.hit[k] = Math.max(0, this.hit[k] - dt * 1.3); r.rz[8 + k] = Math.sin(t * 24 + k) * h * h * 0.3 + Math.sin(t * 1.3 - k * 0.6) * 0.03; r.sy[8 + k] = 1 + h * h * 0.28; r.sz[8 + k] = 1 + h * h * 0.18; }
    if (F.party > 0 && move < 0.3) F.boogie(r, 0, 1, 3, 0.8);
    r.blink(2, blinkStep(this, dt));
    r.write(g.gfx.bones, this.x, this.y, this.z, this.yaw);
  }
  offer(p, put) {
    if (this.note >= PLATES.length && Math.hypot(p.x - this.x, p.z - this.z) < 2.9 && Math.abs(p.y - this.y) < 2) put(this.x, p.y, this.z, 2.9, { icon: '🔔', text: 'Chime', go: () => this.chime(p) });
  }
  draw(D, blob) {
    D.push({ mesh: 'fernStego', low: 'fernStegoL', rows: [this.rig.row], spots: [[this.x, this.y + 1.3, this.z]], r: 3.2, near: 20, far: 220 });
    blob(this.x, this.y + 0.2, this.z, 1.3, 0.5);
  }
}

// ================================================================ the hatchlings
const CHICK_HOME = [[-3, 22], [1, 25], [-4, 28], [3, 19]];
export class Chicks {
  constructor(F) {
    this.F = F; this.g = F.g;
    this.list = Array.from({ length: CHICKS }, (_, k) => {
      const [hx, hz] = CHICK_HOME[k], x = F.x + hx, z = F.z + hz;
      return { k, hx: x, hz: z, x, z, y: this.g.world.height(x, z), yaw: k * 2, v: 0, tx: x, tz: z, t: k, friend: null, hop: k, joy: 0, air: 0, rig: new DinoRig(CHICK_BONES, F.rows[3], k * CHICK_N) };
    });
    this.spot = [0, 0, 0]; this.r = 4;
  }
  chirp(c) { if (this.F.anyNear(c.x, c.z, 20)) { const f = 1500 + c.k * 130; this.F.tone(f, 0.07, 0.035, 'sine', 0, 1.3); this.F.tone(f * 1.2, 0.08, 0.03, 'sine', 0.09, 1.2); } }
  befriend(p, c) {
    const g = this.g; c.friend = p; c.joy = 1.6; g.hearts(p); g.fx('pop', p); g.rumble(p, 0.1, 0.35, 90); this.chirp(c);
    this.F.hearts(c.x, c.y + 0.9, c.z, mix(p.brand.color, C.white, 0.2), 4);
    if (p.grounded && p.speed < 1) { p.emote = 'wave'; p.emoteT = 0.9; p.dance = -1; }
  }
  update(dt) {
    const g = this.g, W = g.world, F = this.F, t = F.t;
    let sx = 0, sy = 0, sz = 0;
    for (const c of this.list) {
      let p = c.friend; if (p && (!g.players.includes(p) || Math.hypot(p.x - F.x, p.z - F.z) > F.isle.r + 14)) p = c.friend = null;
      c.t -= dt; c.joy -= dt; let speed = 0, face = null;
      const near = p || nearestTo(g.players, c.x, c.z, 6);
      if (F.party > 0) { const a = c.k / CHICKS * TAU + 0.4; c.tx = F.x + DRUMS.x + Math.cos(a) * 1.3; c.tz = F.z + DRUMS.z + Math.sin(a) * 1.3; speed = 6; }
      else if (p) {
        const a = p.yaw + Math.PI + (c.k - 1.5) * 0.75, r = 1.4 + (c.k & 1) * 0.55; c.tx = p.x + Math.sin(a) * r; c.tz = p.z + Math.cos(a) * r;
        const d = Math.hypot(c.tx - c.x, c.tz - c.z); speed = clamp(d * 2.4, 0, 13); face = p;
        if (d > 24 && (p.grounded || p.mode !== 'foot')) { F.puffs(c.x, c.y + 0.4, c.z, CHICK_COATS[c.k][0], 8, 1.4, 0.24); c.x = c.tx; c.z = c.tz; c.y = W.surface(c.x, c.z, p.y + 0.5); F.puffs(c.x, c.y + 0.4, c.z, CHICK_COATS[c.k][0], 8, 1.4, 0.24); }
      } else {
        if (c.t < 0) { c.t = 1.5 + Math.random() * 3.5; const a = Math.random() * TAU, d = Math.random() * 4, stay = Math.random() < 0.4; c.tx = stay ? c.x : c.hx + Math.cos(a) * d; c.tz = stay ? c.z : c.hz + Math.sin(a) * d; if (near && Math.random() < 0.5) { c.tx = lerp(c.x, near.x, 0.6); c.tz = lerp(c.z, near.z, 0.6); this.chirp(c); } }
        speed = Math.hypot(c.x - c.hx, c.z - c.hz) > 14 ? 5 : 1.5; face = near;
      }
      const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz), go = d > 0.25; if (!go) speed = 0;
      c.v = damp(c.v, speed, 8, dt);
      if (go && c.v > 0.05) { const s = Math.min(d, c.v * dt); c.x += dx / d * s; c.z += dz / d * s; W.push(c, 0.22, 0.5); c.yaw = dampAngle(c.yaw, Math.atan2(dx, dz), 10, dt); }
      else if (face) c.yaw = dampAngle(c.yaw, Math.atan2(face.x - c.x, face.z - c.z), 5, dt);
      const floor = Math.max(-0.1, W.surface(c.x, c.z, p ? Math.max(c.y, Math.min(p.y, c.y + 1.2)) : c.y, 0.9));
      c.y = damp(c.y, floor, 13, dt);
      const dancing = F.party > 0 && d < 0.6 || p && p.dance >= 0 && d < 4, flying = p && !p.grounded && p.mode === 'foot', move = clamp(c.v / 2, 0, 1);
      c.hop += dt * (5 + c.v * 3.2);
      const r = c.rig.reset(), s = Math.sin(c.hop), beat = g.sound.beat();
      r.oy[0] = Math.abs(s) * 0.11 * move; r.rz[0] = s * 0.14 * move; r.rx[0] = move * 0.18;
      r.rx[5] = s * 0.8 * move; r.rx[6] = -s * 0.8 * move; r.oy[5] = r.oy[6] = -r.oy[0] * 0.4;
      let flap = flying || c.joy > 0 || c.v > 5 ? Math.sin(t * 26 + c.k) * 0.6 + 0.8 : 0.08 + 0.06 * Math.sin(t * 3 + c.k);
      if (dancing) { const b = Math.abs(Math.sin(beat * Math.PI + c.k)); r.oy[0] = b * 0.25; r.rz[0] = Math.sin(beat * Math.PI) * 0.22; flap = b * 1.3; r.ry[0] = Math.floor(beat / 4 + c.k) % 3 === 0 ? beat * Math.PI : 0; }
      r.rz[3] = flap; r.rz[4] = -flap;
      r.ry[1] = face ? turnTo(c, face, c.yaw, 1) : Math.sin(t * 0.9 + c.k * 2) * 0.5;
      r.rx[1] = face ? clamp(-Math.atan2((face.headY ?? face.y + 1.8) - c.y - 0.6, Math.hypot(face.x - c.x, face.z - c.z) + 0.2) * 0.6, -0.5, 0.2) : (!go && c.k % 2 === Math.floor(t / 3) % 2 ? Math.max(0, Math.sin(t * 7)) * 0.6 : 0);
      r.rz[1] = Math.sin(t * 0.7 + c.k) * 0.12;
      const br = Math.sin(t * 3.4 + c.k) * 0.025; r.sx[0] = 1 + br; r.sy[0] = 1 + br;
      r.blink(2, c.joy > 0.3 ? 0.85 : blinkStep(c, dt));
      r.write(g.gfx.bones, c.x, c.y + (c.joy > 0 ? Math.abs(Math.sin(c.joy * 8)) * 0.3 : 0), c.z, c.yaw, 0, 0, 1.08);
      sx += c.x; sy += c.y; sz += c.z;
    }
    this.spot[0] = sx / CHICKS; this.spot[1] = sy / CHICKS + 0.4; this.spot[2] = sz / CHICKS;
    this.r = Math.max(...this.list.map((c) => Math.hypot(c.x - this.spot[0], c.z - this.spot[2]))) + 1;
  }
  offer(p, put) {
    for (const c of this.list) {
      if (Math.abs(p.x - c.x) > 1.6 || Math.abs(p.z - c.z) > 1.6 || c.joy > 0) continue;
      const mine = c.friend === p;
      if (mine && !(p.idleT > 0.6)) continue; // their own friend only asks for a cuddle when they stop
      put(c.x, c.y, c.z, 1.6, { icon: '🐣', text: mine ? 'Cuddle' : 'Make friends', go: () => this.befriend(p, c) });
    }
  }
  draw(D, blob) {
    D.push({ mesh: 'fernChicks', low: 'fernChicksL', rows: [this.list[0].rig.row], spots: [this.spot], r: this.r, near: 16 + this.r, far: 120 + this.r });
    for (const c of this.list) blob(c.x, c.y + 0.1, c.z, 0.34, 0.45);
  }
}

// ================================================================ the glider
const SKY_R = 34, SKY_Y = 27, SKY_PACE = 8.5, TOUR_PACE = 10.5;
/** the loop: up from the perch, once round the crater, over the falls, along the treetops and home */
const TOUR = [[PERCH.x, PERCH.z], [-10, 26], [-24, 6], [-22, -16], [-20, -36], [-6, -55], [16, -55], [30, -38], [24, -22], [6, -18], [20, -4], [40, -12], [52, 4], [46, 24], [30, 37], [16, 34]];
const PERCH_UP = 0.72;

export class Flyer {
  constructor(F) {
    this.F = F; this.g = F.g; this.rig = new DinoRig(FLY_BONES, F.rows[2], 0);
    this.loop = makeLoop(TOUR.map(([x, z]) => [F.x + x, F.z + z]), 10);
    this.px = F.x + PERCH.x; this.pz = F.z + PERCH.z; this.py = this.g.world.height(this.px, this.pz) + PERCH.top + PERCH_UP;
    this.a = 0; this.state = 'glide'; this.T = 0; this.riders = []; this.flap = 0; this.fold = 0; this.yaw = 0; this.pitch = 0; this.roll = 0; this.wait = 0; this.s = 0;
    this.circle(this.a, this);
  }
  circle(a, out) { out.x = this.F.x + Math.cos(a) * SKY_R; out.z = this.F.z - 8 + Math.sin(a) * SKY_R; out.y = SKY_Y + Math.sin(a * 3) * 2.2; return out; }
  call(p) {
    if (this.state !== 'glide') return;
    this.begin('come', this.px, this.py, this.pz, 3.4); this.g.hearts(p); this.g.fx('pop', p); this.cry();
  }
  cry() { this.F.tone(587, 0.2, 0.07, 'sine', 0, 1.3); this.F.tone(784, 0.35, 0.07, 'sine', 0.2, 0.92); }
  /** swoop from here to there on a high soft curve */
  begin(state, x, y, z, len) {
    this.state = state; this.T = 0; this.len = len; const d = Math.hypot(x - this.x, z - this.z) || 1;
    this.path = [[this.x, this.y, this.z], [this.x + Math.sin(this.yaw) * d * 0.45, this.y + 4, this.z + Math.cos(this.yaw) * d * 0.45], [x - (x - this.x) / d * 6, y + 7, z - (z - this.z) / d * 6], [x, y, z]];
  }
  board(p) {
    if (this.state !== 'wait' && this.state !== 'ready' || this.riders.length >= FLY_SEATS.length) return;
    if (!getOn(this.g, p, this, { pose: 'ride', cam: [11.5, 2.2, -0.3] })) return;
    p.fern = { seat: this.riders.some((q) => q.fern.seat === 0) ? 1 : 0 }; this.riders.push(p); this.state = 'ready'; this.wait = 0; this.g.hearts(p); this.cry();
  }
  unride(p) {
    this.riders = this.riders.filter((q) => q !== p); p.fern = null;
    const side = this.state === 'tour' ? 1 : -1, x = p.x + Math.cos(this.yaw) * 2 * side, z = p.z - Math.sin(this.yaw) * 2 * side;
    getOff(this.g, p, x, Math.max(p.y - 0.6, this.g.world.surface(x, z, p.y + 0.6)), z); p.gliding = !p.grounded && p.y - this.g.world.height(x, z) > 3; // wings out if it is a long way down
  }
  carry(p) {
    if (p.pad.hit.jump && !p.ui) { this.unride(p); return; }
    const s = this.rig.point(0, FLY_SEATS[p.fern.seat], this.tmp ||= [0, 0, 0]); p.x = s[0]; p.y = s[1]; p.z = s[2]; p.yaw = this.yaw; p.speed = this.state === 'tour' ? TOUR_PACE : 0;
  }
  update(dt) {
    const g = this.g, F = this.F, t = F.t;
    this.riders = this.riders.filter((p) => p.host === this && g.players.includes(p));
    const ox = this.x, oy = this.y, oz = this.z; let flap = 0.35, fold = 0, still = false;
    if (this.state === 'glide') { this.a += dt * SKY_PACE / SKY_R; this.circle(this.a, this); flap = Math.max(0, Math.sin(t * 0.55)) * 0.9 + 0.15; }
    else if (this.state === 'come' || this.state === 'leave') {
      this.T = Math.min(1, this.T + dt / this.len); const u = ease(this.T), v = 1 - u, [a, b, c, d] = this.path;
      this.x = v * v * v * a[0] + 3 * v * v * u * b[0] + 3 * v * u * u * c[0] + u * u * u * d[0];
      this.y = v * v * v * a[1] + 3 * v * v * u * b[1] + 3 * v * u * u * c[1] + u * u * u * d[1];
      this.z = v * v * v * a[2] + 3 * v * v * u * b[2] + 3 * v * u * u * c[2] + u * u * u * d[2];
      flap = 0.8;
      if (this.T >= 1) { if (this.state === 'come') { this.state = 'wait'; this.wait = 0; F.puffs(this.x, this.y - 0.5, this.z, C.cream, 10, 2.4, 0.3); } else this.state = 'glide'; }
    } else if (this.state === 'wait' || this.state === 'ready') {
      this.x = this.px; this.y = this.py + Math.sin(t * 2) * 0.03; this.z = this.pz; still = true; fold = 1; flap = 0; this.wait += dt;
      if (this.state === 'ready' && !this.riders.length) this.state = 'wait';
      if (this.state === 'ready' && this.wait > 3) { this.state = 'tour'; this.s = 0; this.cry(); }
      else if (this.state === 'wait' && this.wait > (F.anyNear(this.px, this.pz, 7) ? 25 : 6)) this.takeOff();
    } else { // the tour
      const len = this.loop.length, left = len - this.s, speed = TOUR_PACE * clamp(Math.min(this.s / 14 + 0.25, left / 14 + 0.2), 0.2, 1);
      this.s = Math.min(len, this.s + speed * dt); const o = this.loop.at(this.s % len, this.o ||= {}), u = this.s / len;
      const rise = ease(clamp(u * 4.5, 0, 1)) * ease(clamp((1 - u) * 4.5, 0, 1));
      this.x = o.x; this.z = o.z; const floor = g.world.height(o.x, o.z), high = Math.max(floor + 11, 21 + 7 * Math.sin(u * Math.PI));
      this.y = damp(this.y, lerp(this.py, high, rise), 5, dt); flap = 0.55;
      if (this.riders.length && Math.random() < dt * 9) { const p = this.riders[0]; F.bit(this.x - Math.sin(this.yaw) * 2.4, this.y, this.z - Math.cos(this.yaw) * 2.4, mix(p.brand.color, C.white, 0.35), 4, 0, -0.3, 0, 0.45, 1.4, 0.2); }
      if (this.s >= len - 0.05) { this.x = this.px; this.y = this.py; this.z = this.pz; for (const p of this.riders.slice()) { this.unride(p); this.g.hearts(p); } this.state = 'wait'; this.wait = 0; }
    }
    const dx = this.x - ox, dz = this.z - oz, dy = this.y - oy, sp = Math.hypot(dx, dz) / Math.max(dt, 1e-3), old = this.yaw;
    if (still) { const child = nearestTo(g.players, this.x, this.z, 9, (p) => p.host === this); this.yaw = dampAngle(this.yaw, child ? Math.atan2(child.x - this.x, child.z - this.z) : -2.4, 3, dt); }
    else if (sp > 0.4) this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), 8, dt);
    this.pitch = damp(this.pitch, still ? -0.05 : clamp(-Math.atan2(dy / Math.max(dt, 1e-3), Math.max(3, sp)), -0.4, 0.4), 4, dt);
    this.roll = damp(this.roll, still ? 0 : clamp(-wrapPi(this.yaw - old) / Math.max(dt, 1e-3) * 0.55, -0.5, 0.5), 3, dt);
    this.fold = damp(this.fold, fold, 4, dt); this.flap = damp(this.flap, flap, 3, dt);
    const r = this.rig.reset(), beat = Math.sin(t * 4.6), lag = Math.sin(t * 4.6 - 0.9), f = this.fold, a = this.flap * (1 - f);
    r.rz[3] = beat * 0.42 * a + 0.08 * (1 - f) - 0.22 * f; r.rz[5] = -r.rz[3];
    r.rz[4] = lag * 0.34 * a - 0.35 * f; r.rz[6] = -r.rz[4];
    r.ry[3] = 0.95 * f; r.ry[5] = -0.95 * f; r.ry[4] = 1.25 * f; r.ry[6] = -1.25 * f; r.sx[4] = r.sx[6] = 1 - 0.2 * f;
    r.oy[0] = -beat * 0.14 * a;
    const child = still ? nearestTo(g.players, this.x, this.z, 9) : null;
    r.ry[1] = child ? turnTo(this, child, this.yaw, 0.8) : Math.sin(t * 0.6) * 0.18; r.rx[1] = Math.sin(t * 1.1) * 0.05 - this.pitch * 0.6 + (child ? 0.18 : 0);
    r.ry[7] = Math.sin(t * 1.7) * 0.2; r.rx[7] = -beat * 0.1 * a + 0.15 * f;
    const br = Math.sin(t * 2.2) * 0.015; r.sx[0] = 1 + br; r.sy[0] = 1 + br;
    r.blink(2, blinkStep(this, dt));
    r.write(g.gfx.bones, this.x, this.y, this.z, this.yaw, this.pitch, this.roll);
  }
  takeOff() { const p = {}; this.a = Math.atan2(this.pz - (this.F.z - 8), this.px - this.F.x) + 1.1; this.circle(this.a, p); this.begin('leave', p.x, p.y, p.z, 4); }
  offer(p, put) {
    if (Math.hypot(p.x - this.px, p.z - this.pz) > 3.8 || Math.abs(p.y - this.py) > 3) return;
    if (this.state === 'glide') put(this.px, p.y, this.pz, 3.8, { icon: '🪽', text: 'Call flyer', go: () => this.call(p) });
    else if ((this.state === 'wait' || this.state === 'ready') && this.riders.length < FLY_SEATS.length) put(this.px, p.y, this.pz, 3.8, { icon: '🪽', text: 'Fly ride', go: () => this.board(p) });
  }
  draw(D, blob) {
    D.push({ mesh: 'fernFlyer', low: 'fernFlyerL', rows: [this.rig.row], spots: [[this.x, this.y, this.z]], r: 6, near: 30, far: 340 });
    blob(this.x, this.y - 0.7, this.z, 1.8, 0.4);
  }
}
