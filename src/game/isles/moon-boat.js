// The moon boat: a crescent that carries five children slowly round Moonpetal Isle. It waits over its
// landing for friends, floats a latecomer up on a moonbeam, and lets anybody off whenever they like.
import { clamp, damp, dampAngle, TAU } from '../../core/math.js';
import { C, mix } from '../../brand.js';
import { Rig } from '../../actors/rig.js';
import isle from '../../world/isles/moon-land.js';
import { DOCK, VOYAGE } from '../../world/isles/moon-sites.js';
import { getOn, getOff } from '../rides.js';
import { SEATS, boatSkeleton } from './moon-meshes.js';

const REST = 4.1;              // how high over the deck the boat waits: nobody walking bumps their head
const PACE = 6.2, HURRY = 13;  // m/s with children aboard, and coming home empty
const WAIT = 7;                // seconds it waits for more friends before it sets off
const BEAM = 1.5;              // seconds to float up a moonbeam
const CAM = [12.5, 1.7, -0.3];

/** a closed Catmull-Rom through the points, sampled finely with its length so far */
export function voyage(points, per = 30) {
  const n = points.length, out = [], P = (k) => points[((k % n) + n) % n];
  for (let k = 0; k < n; k++) {
    const [a, b, c, d] = [P(k - 1), P(k), P(k + 1), P(k + 2)];
    for (let s = 0; s < per; s++) {
      const t = s / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (-a[q] + 3 * b[q] - 3 * c[q] + d[q]) * t3)));
    }
  }
  out.push(out[0]);
  let len = 0; const at = out.map((p, k) => { if (k) len += Math.hypot(p[0] - out[k - 1][0], p[1] - out[k - 1][1], p[2] - out[k - 1][2]); return len; });
  return { pts: out, at, len };
}

export class MoonBoat {
  constructor(game, rowNumber) {
    this.g = game;
    this.deck = game.world.height(isle.x + DOCK.x, isle.z + DOCK.z) + DOCK.deck;
    this.home = [isle.x + DOCK.x, this.deck + REST, isle.z + DOCK.z];
    // the loop is [x, height, z] here, in world metres
    this.path = voyage([this.home, ...VOYAGE.map(([x, z, y]) => [isle.x + x, y, isle.z + z])]);
    this.rig = new Rig(boatSkeleton(), rowNumber);
    this.row = rowNumber;
    this.s = 0; this.v = 0; this.sailing = false; this.wait = 0; this.t = 0;
    this.pos = [...this.home]; this.yaw = this.heading(0.1); this.seats = SEATS.map(() => null);
    this.rounds = 0;
  }
  where(s, out = [0, 0, 0]) {
    const { pts, at, len } = this.path; s = ((s % len) + len) % len;
    let lo = 0, hi = at.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (at[mid] > s) hi = mid; else lo = mid; }
    const k = (s - at[lo]) / ((at[hi] - at[lo]) || 1);
    for (let q = 0; q < 3; q++) out[q] = pts[lo][q] + (pts[hi][q] - pts[lo][q]) * k;
    return out;
  }
  heading(s) { const a = this.where(s - 2), b = this.where(s + 2); return Math.atan2(b[0] - a[0], b[2] - a[2]); }
  get riders() { return this.seats.filter(Boolean).length; }
  freeSeat() { return this.seats.findIndex((q) => !q); }
  /** world position of seat k */
  seat(k, out = [0, 0, 0]) {
    const [sx, sy, sz] = SEATS[k], c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    out[0] = this.pos[0] + sx * c + sz * s; out[1] = this.pos[1] + sy; out[2] = this.pos[2] - sx * s + sz * c;
    return out;
  }
  offer(p, put) {
    if (this.freeSeat() < 0) return;
    const [x, , z] = this.home;
    if (Math.hypot(p.x - x, p.z - z) > DOCK.r + 1.2 || Math.abs(p.y - this.deck) > 2) return;
    put(x, this.deck, z, DOCK.r + 2, { icon: '🌙', text: this.sailing ? 'Float up aboard' : 'Ride the moon', go: () => this.board(p) });
  }
  board(p) {
    const k = this.freeSeat(), from = [p.x, p.y, p.z];
    if (k < 0 || !getOn(this.g, p, this, { pose: 'sit', cam: CAM })) return false;
    this.seats[k] = p; p.boatSeat = k; p.hopFrom = null; p.moonFloat = false; p.beam = { t: 0, from };
    this.g.acts.jingle([7, 12, 16, 19, 24], 0.08, 0.07);
    if (!this.sailing && this.wait < 0) this.wait = 0;
    return true;
  }
  unride(p) {
    const k = p.boatSeat;
    if (this.seats[k] === p) this.seats[k] = null;
    p.beam = null;
    if (!this.sailing) { // step down onto the landing, side by side
      const a = (k / SEATS.length) * TAU + 0.6;
      getOff(this.g, p, this.home[0] + Math.sin(a) * 2.2, this.deck + 0.05, this.home[2] + Math.cos(a) * 2.2);
    } else { getOff(this.g, p); p.moonFloat = true; } // drift down like a petal
  }
  carry(p, dt) {
    const k = p.boatSeat, w = this.seat(k);
    if (p.beam) {
      p.beam.t += dt / BEAM;
      const t = clamp(p.beam.t, 0, 1), e = t * t * (3 - 2 * t), f = p.beam.from;
      p.x = f[0] + (w[0] - f[0]) * e; p.z = f[2] + (w[2] - f[2]) * e; p.y = f[1] + (w[1] - f[1]) * e + Math.sin(t * Math.PI) * 1.4;
      if (Math.random() < dt * 30) this.g.gfx.spawn(p.x + Math.random() - 0.5, p.y - 0.4, p.z + Math.random() - 0.5, 0, 1.2, 0, { size: 0.3, col: mix(p.brand.color, C.white, 0.45), life: 0.9, shape: 4, add: 0.9 });
      if (t >= 1) { p.beam = null; this.g.rumble(p, 0.15, 0.35, 90); }
    } else { p.x = w[0]; p.y = w[1]; p.z = w[2]; }
    p.yaw = this.yaw; p.speed = this.v; p.vx = p.vy = p.vz = 0;
  }
  update(dt, near) {
    this.t += dt;
    const g = this.g;
    for (let k = 0; k < this.seats.length; k++) { const p = this.seats[k]; if (p && (p.host !== this || !g.players.includes(p))) this.seats[k] = null; }
    const riders = this.riders;
    if (!this.sailing) {
      this.v = 0;
      if (riders) {
        this.wait += dt;
        const all = g.players.every((p) => p.host === this), settled = this.seats.every((p) => !p || !p.beam);
        if (settled && (this.wait > WAIT || (all && this.wait > 1.2))) { this.sailing = true; this.s = 0; g.acts.jingle([0, 4, 7, 12, 7, 12, 16], 0.16, 0.08); }
      } else this.wait = 0;
    } else {
      const left = this.path.len - this.s;
      const goal = Math.min(riders ? PACE : HURRY, 1.1 + left * 0.32, 1.2 + this.s * 0.45);
      this.v = damp(this.v, goal, 1.8, dt); this.s += this.v * dt;
      if (this.s >= this.path.len - 0.05) { this.s = 0; this.sailing = false; this.v = 0; this.wait = -5; this.rounds++; g.acts.jingle([16, 12, 7, 12], 0.14, 0.07); }
    }
    this.where(this.s, this.pos);
    this.pos[1] += Math.sin(this.t * 0.9) * 0.14;
    this.yaw = dampAngle(this.yaw, this.heading(this.s + 0.1), 3, dt);
    // a wake of stars behind, and the moonbeam that reaches down to the landing while it waits
    if (near && this.sailing && Math.random() < dt * 16) {
      const c = Math.cos(this.yaw), s = Math.sin(this.yaw), side = Math.random() * 2 - 1;
      g.gfx.spawn(this.pos[0] - s * 5.2 + c * side, this.pos[1] + Math.random() - 0.4, this.pos[2] - c * 5.2 - s * side, -s * 0.8, -0.2, -c * 0.8,
        { size: 0.34, col: [C.butter, C.white, C.lilac, C.sky][Math.floor(Math.random() * 4)], life: 1.8, shape: 4, add: 0.9, spin: 2 });
    }
    if (near && Math.random() < dt * 9) {
      const a = Math.random() * TAU, r = Math.random() * 1.6;
      g.gfx.spawn(this.home[0] + Math.cos(a) * r, this.deck + 0.2, this.home[2] + Math.sin(a) * r, 0, 1.3 + Math.random(), 0,
        { size: 0.24, col: mix(C.butter, C.white, Math.random()), life: 2.2, shape: Math.random() < 0.3 ? 4 : 0, add: 0.8 });
    }
    const R = this.rig, t = this.t;
    R.rz[0] = Math.sin(t * 0.7) * 0.025; R.rx[0] = Math.sin(t * 0.55) * 0.015;
    R.sc[1] = 1 + Math.sin(t * 1.3) * 0.04; R.ry[1] = Math.sin(t * 0.35) * 0.08;
    for (let k = 2; k < 6; k++) { R.rz[k] = Math.sin(t * 1.7 + k) * 0.16; R.rx[k] = Math.sin(t * 1.4 + k * 2) * 0.12 + (this.v / PACE) * 0.2; }
    R.ry[6] = t * 1.4; R.sc[6] = 1 + Math.sin(t * 3) * 0.06;
    R.tint[0] = R.tint[1] = R.tint[2] = 1; R.tint[3] = 0.45 + (g.env?.night || 0) * 0.55;
    R.write(g.gfx.bones, this.pos[0], this.pos[1], this.pos[2], this.yaw);
  }
  draw(D, blob) {
    D.push({ mesh: 'moonboat', low: 'moonboatL', rows: [this.row], spots: [[this.pos[0], this.pos[1], this.pos[2]]], r: 8, near: 34, far: 480 });
    if (this.pos[1] - this.g.world.height(this.pos[0], this.pos[2]) < 20) blob(this.pos[0], this.pos[1] - 1, this.pos[2], 2.6, 0.3);
  }
}
