// Coral Crown Lagoon: what happens on it. Nothing here keeps score, can be lost or can be spoiled.
//  * The Great Turtle carries everybody round the lagoon from the jetty, five on her back.
//  * Four water slides: walk into the mouth and off you go, side by side if you like.
//  * Five great clams open as a child comes near, each with its own note. Open all five: a pearl party.
//  * Jumping fountains: every starfish pad stood on raises the water. Three awake, or everyone at once: a rainbow.
//  * The sandcastle: every press adds a tower; after twelve comes the great keep.
//  * Five thrones to sit on in the palace, and five hammocks to swing in.
import { aff, clamp, damp, dampAngle, wrapPi, TAU } from '../../core/math.js';
import { C, mix } from '../../brand.js';
import { BONE0, ROW_W } from '../../gfx/layout.js';
import { getOn, getOff } from '../rides.js';
import land from '../../world/isles/coral-land.js';
import { curve } from '../../world/isles/coral-kit.js';
import * as P from '../../world/isles/coral-plan.js';
import { buildTurtle, buildClams, buildCastle, buildBow, buildSwings, TURTLE_SEATS, TURTLE_JOINTS, LID_AT, PEARL_AT, CLAM_COLS, ROPE_Y, SAG } from './coral-meshes.js';

export const ROWS = [114, 115, 116, 117]; // bone rows of this isle
const [TURTLE_ROW, CLAM_ROW, CASTLE_ROW, EXTRA_ROW] = ROWS;
const OX = land.x, OZ = land.z;
const WET = [0.85, 0.97, 1];
const hz = (semi) => 261.63 * Math.pow(2, semi / 12);
const CLAM_NOTES = [0, 4, 7, 9, 12];
const CASTLE_NOTES = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];

export const CLAM_REACH = 3.8, PAD_REACH = 1.4, PIT_REACH = 9.5;
const PAD_STAYS = 8;          // seconds a starfish stays awake after a child hops off, so one child can light three
const TURTLE_WAIT = 4;        // seconds after the first child is aboard, for the others to hop on
const TURTLE_STOP = -8;       // a longer rest at the jetty after a trip

/** write one bone of a row: any position, any turn, any size */
const bone = (out, row, b, x, y, z, yaw = 0, pitch = 0, roll = 0, s = 1) => aff(out, row * ROW_W * 4 + (BONE0 + b * 3) * 4, x, y, z, pitch, yaw, roll, s);
const tint = (out, row, glow) => { const o = row * ROW_W * 4; out[o] = out[o + 1] = out[o + 2] = 1; out[o + 3] = glow; out[o + 4] = 0; };
const pushing = (p) => Math.hypot(p.pad.x, p.pad.y) > 0.5;

/** climb on a ride of this isle. (A child on a ride must still have a `ride` with a height: the ball game reads it.) */
function board(g, p, host, opts) {
  if (!getOn(g, p, host, opts)) return false;
  p.coralFeet = { y: p.y - 0.78 }; p.ride = p.coralFeet; p.coralT = 0; return true;
}
const sit = (p, x, y, z, yaw, speed) => { p.x = x; p.y = y; p.z = z; p.yaw = yaw; p.speed = speed; if (p.coralFeet) p.coralFeet.y = y - 0.78; };
function alight(g, p, x, y, z) { getOff(g, p, x, y, z); p.ride = null; p.coralFeet = null; }

export class Coral {
  constructor(game) {
    this.g = game; this.t = 0; this.away = 0;
    this.turtle = new Turtle(this); this.slides = P.SLIDES.map((s) => new Slide(this, s)); this.throne = new Thrones(this); this.hammocks = new Hammocks(this);
    this.clams = new Clams(this); this.fountain = new Fountains(this); this.castle = new Sandcastle(this);
  }
  /** make rigged meshes: G.setMesh(name, packRigged()) */
  build(G) {
    for (const [name, f] of [['coralturtle', buildTurtle], ['coralclams', buildClams], ['coralcastle', buildCastle], ['coralbow', buildBow], ['coralswings', buildSwings]]) {
      G.setMesh(name, f(1)); G.setMesh(name + 'L', f(0.5));
    }
  }
  /** busy: a child is within 130 m. Do nothing dear when nobody is */
  update(dt, busy) {
    if (!busy) { if ((this.away += dt) > 45) this.castle.reset(); this.turtle.home(); return; }
    this.away = 0; this.t += dt;
    for (const p of this.g.players) if (p.coralCool > 0) p.coralCool -= dt;
    this.turtle.update(dt); for (const s of this.slides) s.update(dt); this.clams.update(dt); this.fountain.update(dt); this.castle.update(dt); this.hammocks.update(dt);
  }
  /** put(x, y, z, reach, { icon, text, go }) in world coordinates */
  offer(p, put) { this.turtle.offer(p, put); this.throne.offer(p, put); this.hammocks.offer(p, put); this.castle.offer(p, put); }
  draw(D, blob) {
    this.turtle.draw(D); this.clams.draw(D); this.castle.draw(D, blob); this.fountain.draw(D); this.hammocks.draw(D);
  }
  note(f, len, vol, type = 'sine', delay = 0) { this.g.acts.note(f, len, vol, type, delay); }
  drop(x, y, z, vx, vy, vz, size = 0.22, life = 0.9, col = WET, shape = 7) { this.g.gfx.spawn(x, y, z, vx, vy, vz, { size, col, life, shape, g: 9, add: 0.35 }); }
}

// ---------------------------------------------------------------- the Great Turtle
export class Turtle {
  constructor(isle) { this.i = isle; this.seats = TURTLE_SEATS.map(() => null); this.x = this.z = 0; this.y = 0.05; this.yaw = 0; this.flap = 0; this.home(); }
  home() {
    if (this.seats.some(Boolean)) return;
    this.swimming = false; this.th = P.TURTLE.dock; this.gone = 0; this.speed = 0; this.wait = 0; this.place(0);
  }
  place(bob) { this.x = OX + Math.sin(this.th) * P.TURTLE.r; this.z = OZ + Math.cos(this.th) * P.TURTLE.r; this.yaw = this.th + Math.PI / 2; this.y = 0.08 + bob; }
  seatAt(k, out = [0, 0, 0]) {
    const [x, y, z] = TURTLE_SEATS[k], c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    out[0] = this.x + x * c + z * s; out[1] = this.y + y + 0.1; out[2] = this.z - x * s + z * c; return out;
  }
  get riders() { return this.seats.filter(Boolean).length; }
  offer(p, put) {
    if (p.mode !== 'foot' || !this.seats.includes(null) || p.y - this.y > 3) return;
    put(this.x, p.y, this.z, 6, { icon: '🐢', text: 'Ride the turtle', go: () => this.board(p) });
  }
  board(p) {
    let k = -1, bd = 1e9;
    for (let i = 0; i < this.seats.length; i++) { if (this.seats[i]) continue; const [x, , z] = this.seatAt(i), d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; k = i; } }
    const g = this.i.g; if (k < 0 || !board(g, p, this, { pose: 'sit', cam: [10, 1.3, -0.3] })) return false;
    this.seats[k] = p; p.coralSeat = k; p.cam.yaw = this.yaw; this.i.note(hz(7 + k * 2), 0.5, 0.09, 'triangle'); this.i.note(hz(12 + k * 2), 0.6, 0.07, 'sine', 0.1); this.seat(p); return true;
  }
  seat(p) { const [x, y, z] = this.seatAt(p.coralSeat); sit(p, x, y, z, this.yaw, this.speed); }
  carry(p, dt) {
    p.coralT += dt;
    // hop off with jump at any time, or by walking off while she waits at the jetty
    if (!p.ui && p.coralT > 0.5 && (p.pad.hit.jump || (!this.swimming && p.coralT > 5 && pushing(p)))) { this.unride(p); return; }
    this.seat(p);
  }
  unride(p) {
    const g = this.i.g, k = p.coralSeat;
    if (this.seats[k] === p) this.seats[k] = null;
    const docked = !this.swimming && Math.abs(wrapPi(this.th - P.TURTLE.dock)) < 0.05;
    if (docked) { // step onto the jetty
      const [x, z] = P.at(P.JETTY.bearing, P.JETTY.to + 0.9 + k * 0.45);
      alight(g, p, OX + x, P.JETTY.y + 0.1, OZ + z + (k % 2 ? 0.7 : -0.7));
    } else { // into the warm water, just outside her
      const r = P.TURTLE.r + 3.4;
      alight(g, p, OX + Math.sin(this.th) * r, 0.5, OZ + Math.cos(this.th) * r);
    }
  }
  update(dt) {
    const g = this.i.g, n = this.riders, R = P.TURTLE.r;
    if (!this.swimming) {
      this.wait = n ? this.wait + dt : Math.max(0, this.wait);
      if (!n) this.wait = Math.min(this.wait, 0);
      if (n && (this.wait > TURTLE_WAIT || (n === g.players.length && this.wait > 1.6))) { this.swimming = true; this.gone = 0; this.i.note(hz(-5), 0.9, 0.12, 'triangle'); this.i.note(hz(2), 0.9, 0.1, 'triangle', 0.25); }
      this.speed = damp(this.speed, 0, 3, dt);
    } else {
      const left = (TAU - this.gone) * R;
      this.speed = damp(this.speed, Math.min(P.TURTLE.speed, 0.7 + left * 0.45), 1.4, dt);
      const turn = Math.min(TAU - this.gone, (this.speed / R) * dt); this.th = (this.th + turn) % TAU; this.gone += turn;
      if (TAU - this.gone < 0.004) { this.swimming = false; this.th = P.TURTLE.dock; this.speed = 0; this.wait = n ? TURTLE_STOP : 0; for (const p of this.seats) if (p) g.hearts(p); }
    }
    this.flap += dt * (1.4 + this.speed * 0.75);
    this.place(Math.sin(this.i.t * 1.7) * 0.07);
    if (this.swimming && Math.random() < dt * 14) { // her wake
      const s = Math.sin(this.yaw), c = Math.cos(this.yaw), side = Math.random() < 0.5 ? -1 : 1;
      this.i.drop(this.x - s * 2.6 + c * side * 1.9, 0.15, this.z - c * 2.6 - s * side * 1.9, c * side * 0.6, 1.2 + Math.random(), -s * side * 0.6, 0.3, 0.9, WET, 15);
    }
    if (n && Math.random() < dt * 3) g.gfx.spawn(this.x + (Math.random() - 0.5) * 4, this.y + 2.6, this.z + (Math.random() - 0.5) * 4, 0, 0.6, 0, { size: 0.3, col: mix(C.butter, C.white, Math.random()), life: 1.2, shape: 4, add: 0.8 });
    this.write();
  }
  write() {
    const B = this.i.g.gfx.bones, c = Math.cos(this.yaw), s = Math.sin(this.yaw), f = Math.sin(this.flap), go = clamp(this.speed / 4, 0.25, 1);
    tint(B, TURTLE_ROW, 0.15 + (this.i.g.env?.night || 0) * 0.5);
    for (const [k, [x, y, z]] of TURTLE_JOINTS.entries()) {
      let yaw = 0, pitch = 0, roll = 0;
      if (k === 1) { yaw = Math.sin(this.i.t * 0.8) * 0.18; pitch = Math.sin(this.i.t * 1.3) * 0.05; }
      else if (k === 2 || k === 3) { const side = k === 2 ? 1 : -1; roll = side * f * 0.34 * go; yaw = side * Math.cos(this.flap) * 0.3 * go; }
      else if (k >= 4 && k <= 5) { const side = k === 4 ? 1 : -1; roll = -side * f * 0.2 * go; yaw = side * Math.sin(this.flap + 1.6) * 0.2 * go; }
      else if (k === 6) yaw = Math.sin(this.flap * 1.3) * 0.25;
      bone(B, TURTLE_ROW, k, this.x + x * c + z * s, this.y + y, this.z - x * s + z * c, this.yaw + yaw, pitch, roll);
    }
  }
  draw(D) { D.push({ mesh: 'coralturtle', low: 'coralturtleL', rows: [TURTLE_ROW], spots: [[this.x, this.y + 1, this.z]], r: 4.5, near: 45, far: 260 }); }
}

// ---------------------------------------------------------------- the slides
export class Slide {
  constructor(isle, def) {
    this.i = isle; this.def = def; this.riders = new Map();
    this.line = curve(def.path.map(([x, y, z]) => [OX + x, y, OZ + z]), 0.5);
    this.len = [0];
    for (let k = 1; k < this.line.length; k++) this.len.push(this.len[k - 1] + Math.hypot(...this.line[k].map((q, a) => q - this.line[k - 1][a])));
    this.L = this.len[this.len.length - 1];
  }
  /** the point s metres down, and the level direction there */
  at(s, out = {}) {
    const n = this.line.length; let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (this.len[mid] <= s) lo = mid; else hi = mid; }
    const a = this.line[lo], b = this.line[hi], t = clamp((s - this.len[lo]) / Math.max(1e-6, this.len[hi] - this.len[lo]), 0, 1);
    const c = this.line[Math.max(0, lo - 2)], e = this.line[Math.min(n - 1, hi + 2)];
    out.x = a[0] + (b[0] - a[0]) * t; out.y = a[1] + (b[1] - a[1]) * t; out.z = a[2] + (b[2] - a[2]) * t;
    const tx = e[0] - c[0], tz = e[2] - c[2], l = Math.hypot(tx, tz) || 1; out.tx = tx / l; out.tz = tz / l; return out;
  }
  update(dt) {
    const g = this.i.g, [sx, sy, sz] = this.line[0];
    for (const [p] of this.riders) if (p.host !== this || !g.players.includes(p)) this.riders.delete(p);
    for (const p of g.players) {
      if (p.mode !== 'foot' || p.comet || p.ui || !p.grounded || p.coralCool > 0) continue;
      const reach = this.def.id === 'porthole' ? 1.1 : 1.45;
      if (Math.abs(p.y - sy) > 0.5 || Math.hypot(p.x - sx, p.z - sz) > reach) continue;
      const d = this.at(1.5);
      if (p.speed > 1 && p.vx * d.tx + p.vz * d.tz < -0.5 * p.speed) continue; // walking away from it
      this.enter(p);
    }
    const some = this.riders.size;
    if (some && Math.random() < dt * 24 * some) { // spray round whoever is coming down
      const list = [...this.riders.keys()], p = list[Math.floor(Math.random() * list.length)];
      this.i.drop(p.x + (Math.random() - 0.5) * 1.2, p.y - 0.1, p.z + (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 2, 1.4 + Math.random() * 1.6, (Math.random() - 0.5) * 2, 0.2, 0.7);
    } else if (Math.random() < dt * 5) { // a trickle of water at the mouth says "here"
      this.i.drop(sx + (Math.random() - 0.5), sy + 0.3, sz + (Math.random() - 0.5), 0, 1 + Math.random(), 0, 0.16, 0.7);
    }
  }
  /** the lane with the most room behind the mouth */
  lane() {
    let best = 0, room = -1;
    for (const [k] of this.def.lanes.entries()) {
      let free = 1e9; for (const r of this.riders.values()) if (r.lane === k) free = Math.min(free, r.s);
      if (free > room) { room = free; best = k; }
    }
    return best;
  }
  enter(p) {
    const g = this.i.g;
    if (!board(g, p, this, { pose: 'sit', cam: [8.5, 1.5, -0.38] })) return;
    const d = this.at(0.1);
    this.riders.set(p, { s: 0, v: 3.5, lane: this.lane(), pt: {} }); p.cam.yaw = Math.atan2(d.tx, d.tz);
    g.fx('whoosh', p); g.rumble(p, 0.15, 0.5, 350); this.seat(p);
  }
  seat(p) {
    const r = this.riders.get(p), q = this.at(r.s, r.pt), lat = this.def.lanes[r.lane] * clamp(r.s / 2.5, 0.25, 1) * (1 - 0.3 * clamp((r.s - this.L + 4) / 4, 0, 1));
    sit(p, q.x - q.tz * lat, q.y + 0.2, q.z + q.tx * lat, Math.atan2(q.tx, q.tz), r.v);
  }
  carry(p, dt) {
    const r = this.riders.get(p);
    if (!r) { this.unride(p); return; }
    const a = this.at(r.s, r.pt).y, b = this.at(r.s + 1.2, r.pt).y, slope = (a - b) / 1.2;
    r.v = damp(r.v, clamp(5.5 + slope * 17, 4.5, 13), 1.7, dt); r.s += r.v * dt;
    if (r.s >= this.L) { this.finish(p, r); return; }
    this.seat(p);
    p.cam.yaw = dampAngle(p.cam.yaw, p.yaw, p.cam.manual > 0 ? 0 : 2.2, dt);
  }
  finish(p, r) {
    const g = this.i.g, q = this.at(this.L, r.pt), lat = this.def.lanes[r.lane] * 0.7, v = r.v;
    this.riders.delete(p);
    alight(g, p, q.x - q.tz * lat + q.tx * 0.6, q.y + 0.25, q.z + q.tx * lat + q.tz * 0.6);
    p.vx = q.tx * v * 0.6; p.vz = q.tz * v * 0.6; p.vy = 5; p.coralCool = 1.2;
    g.hearts(p); this.i.g.acts.jingle([12, 19, 24], 0.07, 0.08);
    if (this.def.splash) { g.fx('splash', p); for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU, s = 1.5 + (k % 3); this.i.drop(q.x + q.tx, 0.15, q.z + q.tz, Math.cos(a) * s, 3 + (k % 4), Math.sin(a) * s, 0.32, 1.1, k % 4 ? WET : mix(p.brand.color, C.white, 0.4)); } }
    else g.dust(p.x, q.y - 0.2, p.z, 8);
  }
  /** "Hop off" half way down */
  unride(p) { this.riders.delete(p); p.coralCool = 2; alight(this.i.g, p, p.x, p.y, p.z); }
}

// ---------------------------------------------------------------- the five thrones
export class Thrones {
  constructor(isle) {
    this.i = isle; this.seats = P.THRONES.map(() => null); this.parties = 0; this.rest = 0;
    this.at = P.THRONES.map(([x, y, z]) => { const [X, Z] = P.palaceAt(x, z); return [OX + X, y + 0.12, OZ + Z]; });
  }
  offer(p, put) {
    if (p.mode !== 'foot' || Math.abs(p.y - P.DAIS.y) > 1.2) return;
    let k = -1, bd = 1e9;
    for (let i = 0; i < this.seats.length; i++) { if (this.seats[i] && this.seats[i].host === this) continue; const d = Math.hypot(p.x - this.at[i][0], p.z - this.at[i][2]); if (d < bd) { bd = d; k = i; } }
    if (k >= 0) put(this.at[k][0], p.y, this.at[k][2], 2.3, { icon: '👑', text: 'Sit on the throne', go: () => this.board(p, k) });
  }
  board(p, k) {
    const g = this.i.g; if (!board(g, p, this, { pose: 'sit', cam: [6.8, 1.3, -0.2] })) return false;
    this.seats[k] = p; p.coralSeat = k; this.seat(p); g.hearts(p); g.acts.jingle([7, 12, 16, 19], 0.1, 0.09);
    const all = g.players.length > 1 && g.players.every((q) => q.host === this);
    if (all && this.i.t > this.rest) { this.rest = this.i.t + 40; this.parties++; g.acts.party(this.at[0][0], P.DAIS.y, this.at[0][2]); }
    return true;
  }
  seat(p) { const [x, y, z] = this.at[p.coralSeat]; sit(p, x, y, z, P.PALACE_RY, 0); }
  carry(p, dt) {
    const g = this.i.g; p.coralT += dt;
    if (!p.ui && p.coralT > 0.6 && (pushing(p) || p.pad.hit.jump)) { this.unride(p); return; }
    this.seat(p);
    if (!(p.cam.manual > 0) && p.coralT < 2.5) p.cam.yaw = dampAngle(p.cam.yaw, P.PALACE_RY + Math.PI, 2.2, dt); // look back at the queen or king
    if (Math.random() < dt * 4) g.gfx.spawn(p.x + (Math.random() - 0.5) * 1.1, p.y + 1.2 + Math.random() * 0.6, p.z + (Math.random() - 0.5) * 1.1, 0, 0.4, 0, { size: 0.24, col: mix(C.gold, p.brand.color, Math.random() * 0.5), life: 1.1, shape: 4, add: 0.8, spin: 2 });
  }
  unride(p) {
    const k = p.coralSeat; if (this.seats[k] === p) this.seats[k] = null;
    const [x, z] = P.palaceAt(P.THRONES[k][0], 2.6); alight(this.i.g, p, OX + x, P.DAIS.y + 0.1, OZ + z);
  }
}

// ---------------------------------------------------------------- the hammocks
export class Hammocks {
  constructor(isle) {
    this.i = isle;
    this.beds = P.HAMMOCKS.map((h) => ({ x: OX + h.x, z: OZ + h.z, y: h.y, ry: h.ry, who: null, a: 0, amp: 0.05, ph: h.x }));
  }
  offer(p, put) {
    if (p.mode !== 'foot') return;
    for (const b of this.beds) if (!b.who && Math.abs(p.y - b.y) < 1) put(b.x, p.y, b.z, 2.1, { icon: '🌴', text: 'Swing', go: () => this.board(p, b) });
  }
  board(p, b) {
    const g = this.i.g; if (b.who || !board(g, p, this, { pose: 'sit', cam: [6.2, 1.1, -0.3] })) return false;
    b.who = p; p.coralBed = b; b.amp = 0.5; p.cam.yaw = b.ry + Math.PI * 0.75; this.seat(p); g.acts.jingle([4, 7, 4, 0], 0.22, 0.06); return true;
  }
  seat(p) {
    const b = p.coralBed, down = SAG - 0.12, c = Math.cos(b.a), s = Math.sin(b.a), fwd = -down * s;
    sit(p, b.x + Math.sin(b.ry) * fwd, b.y + ROPE_Y - down * c + 0.12, b.z + Math.cos(b.ry) * fwd, b.ry, 0);
  }
  carry(p, dt) {
    p.coralT += dt;
    if (!p.ui && p.coralT > 0.6 && (pushing(p) || p.pad.hit.jump)) { this.unride(p); return; }
    this.seat(p);
  }
  unride(p) {
    const b = p.coralBed; if (b.who === p) b.who = null;
    alight(this.i.g, p, b.x + Math.sin(b.ry) * 1.1, b.y + 0.2, b.z + Math.cos(b.ry) * 1.1);
  }
  update(dt) {
    const B = this.i.g.gfx.bones; tint(B, EXTRA_ROW, (this.i.g.env?.night || 0) * 0.5 + 0.1);
    for (const [k, b] of this.beds.entries()) {
      if (b.who && b.who.host !== this) b.who = null;
      b.amp = damp(b.amp, b.who ? 0.34 : 0.045, 0.5, dt); b.ph += dt * 2.3; b.a = Math.sin(b.ph) * b.amp;
      bone(B, EXTRA_ROW, k, b.x, b.y + ROPE_Y, b.z, b.ry, b.a);
      bone(B, EXTRA_ROW, 5 + k, b.x, b.y + ROPE_Y, b.z, b.ry);
    }
  }
  draw(D) {
    const m = this.beds[1]; // all five are one mesh, spread along the beach
    D.push({ mesh: 'coralswings', low: 'coralswingsL', rows: [EXTRA_ROW], spots: [[m.x, m.y + 1, m.z]], r: 34, near: 60, far: 240 });
  }
}

// ---------------------------------------------------------------- the great clams
export class Clams {
  constructor(isle) {
    this.i = isle; this.parties = 0; this.rest = 0;
    this.list = P.CLAMS.map((c, k) => ({ k, x: OX + c.p[0], z: OZ + c.p[1], y: isle.g.world.height(OX + c.p[0], OZ + c.p[1]), ry: c.ry, open: 0, v: 0, near: false, woke: -1e9 }));
  }
  update(dt) {
    const g = this.i.g, B = g.gfx.bones; tint(B, CLAM_ROW, 0.25 + (g.env?.night || 0) * 0.6);
    for (const c of this.list) {
      let who = null;
      for (const p of g.players) if (!p.comet && Math.hypot(p.x - c.x, p.z - c.z) < CLAM_REACH && Math.abs(p.y - c.y) < 4) { who = p; break; }
      if (who && !c.near) this.wake(c, who);
      c.near = !!who;
      const step = Math.min(dt, 0.033); c.v += (((who ? 1 : 0) - c.open) * 55 - c.v * 8) * step; c.open = clamp(c.open + c.v * step, 0, 1.2);
      const cos = Math.cos(c.ry), sin = Math.sin(c.ry), world = ([x, y, z]) => [c.x + x * cos + z * sin, c.y + y, c.z - x * sin + z * cos];
      bone(B, CLAM_ROW, c.k, ...world(LID_AT), c.ry, -c.open * 1.15);
      const [px, py, pz] = world(PEARL_AT), lift = Math.max(0, c.open);
      bone(B, CLAM_ROW, 5 + c.k, px, py - 0.12 + lift * (0.22 + 0.06 * Math.sin(this.i.t * 2 + c.k)), pz, c.ry, 0, 0, 0.72 + 0.34 * lift);
      if (c.open > 0.6 && Math.random() < dt * 3) g.gfx.spawn(px + (Math.random() - 0.5), py + 0.5, pz + (Math.random() - 0.5), 0, 0.7, 0, { size: 0.26, col: CLAM_COLS[c.k], life: 1.3, shape: Math.random() < 0.3 ? 6 : 4, add: 0.6, spin: 2 });
    }
  }
  wake(c, p) {
    const g = this.i.g, f = hz(CLAM_NOTES[c.k] + 12);
    this.i.note(f, 1.4, 0.13, 'triangle'); this.i.note(f * 2, 0.7, 0.05, 'sine', 0.06); this.i.note(f * 1.5, 1, 0.04, 'sine', 0.14);
    g.rumble(p, 0.1, 0.3, 80);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; g.gfx.spawn(c.x + Math.cos(a) * 1.4, c.y + 0.6, c.z + Math.sin(a) * 1.4, Math.cos(a) * 0.8, 1.6, Math.sin(a) * 0.8, { size: 0.28, col: k & 1 ? CLAM_COLS[c.k] : C.white, life: 1.2, shape: k % 4 === 0 ? 6 : 4, add: 0.6, g: 1 }); }
    c.woke = this.i.t;
    if (this.i.t > this.rest && this.list.every((q) => this.i.t - q.woke < 30)) {
      this.rest = this.i.t + 45; this.parties++; const m = this.list[2]; g.acts.party(m.x, m.y, m.z);
      for (const q of this.list) q.woke = -1e9;
    }
  }
  draw(D) { const m = this.list[2]; D.push({ mesh: 'coralclams', low: 'coralclamsL', rows: [CLAM_ROW], spots: [[m.x, m.y + 1, m.z]], r: 20, near: 40, far: 220 }); }
}

// ---------------------------------------------------------------- the jumping fountains
export class Fountains {
  constructor(isle) {
    this.i = isle; this.gy = isle.g.world.height(OX + P.FOUNT[0], OZ + P.FOUNT[1]);
    this.pads = P.PADS.map(([x, z], k) => ({ k, x: OX + x, z: OZ + z, lit: 0 }));
    this.cx = OX + P.FOUNT[0]; this.cz = OZ + P.FOUNT[1]; this.bow = 0; this.bowV = 0; this.debt = 0; this.rest = 0; this.parties = 0; this.lit = 0; this.standing = 0;
  }
  update(dt) {
    const g = this.i.g; let lit = 0, standing = 0, near = false;
    for (const p of g.players) if (Math.hypot(p.x - this.cx, p.z - this.cz) < 45) near = true;
    for (const q of this.pads) {
      q.lit = Math.max(0, q.lit - dt);
      for (const p of g.players) {
        if (p.mode !== 'foot' || p.comet || !p.grounded || Math.abs(p.y - this.gy) > 0.9 || Math.hypot(p.x - q.x, p.z - q.z) > PAD_REACH) continue;
        if (q.lit < PAD_STAYS - 0.5) this.step(q, p);
        q.lit = PAD_STAYS; standing++;
      }
      if (q.lit > 0) lit++;
    }
    this.lit = lit; this.standing = standing;
    const show = lit >= 3 || (g.players.length > 1 && standing >= g.players.length);
    if (show && this.bow < 0.05 && this.i.t > this.rest) { this.rest = this.i.t + 40; this.parties++; g.acts.party(this.cx, this.gy + 3, this.cz); }
    const step = Math.min(dt, 0.033); this.bowV += (((show ? 1 : 0) - this.bow) * 30 - this.bowV * 7) * step; this.bow = clamp(this.bow + this.bowV * step, 0, 1.15);
    const B = g.gfx.bones; // the rainbow faces the lagoon, behind the fountain
    const back = 5.5, ry = P.inward(P.FOUNT);
    aff(B, EXTRA_ROW * ROW_W * 4 + (BONE0 + 10 * 3) * 4, this.cx - Math.sin(ry) * back, this.gy - 0.3, this.cz - Math.cos(ry) * back, 0, ry, 0, Math.max(0.001, this.bow));
    if (!near) return;
    this.debt = Math.min(8, this.debt + dt * 20);
    while (this.debt >= 1) {
      this.debt--;
      // the middle grows with every starfish awake
      const a = Math.random() * TAU, v = 2.6 + lit * 1.25;
      this.i.drop(this.cx, this.gy + 3.4, this.cz, Math.cos(a) * 1.1, v + Math.random() * 0.8, Math.sin(a) * 1.1, 0.24, 1.1, lit ? mix(WET, C.sky, 0.25) : WET);
      for (const q of this.pads) {
        if (q.lit <= 0 && Math.random() > 0.08) continue;
        const dx = q.x - this.cx, dz = q.z - this.cz, l = Math.hypot(dx, dz), t = (Math.random() - 0.5) * 1.8, h = q.lit > 0 ? 4.4 + lit * 1.1 : 2;
        const x = q.x + (dx / l) * 1.55 - (dz / l) * t, z = q.z + (dz / l) * 1.55 + (dx / l) * t;
        this.i.drop(x, this.gy + 0.25, z, -(dx / l) * 0.9, h * (0.85 + Math.random() * 0.3), -(dz / l) * 0.9, q.lit > 0 ? 0.24 : 0.16, q.lit > 0 ? 1 : 0.5, mix(WET, [C.rose, C.butter, C.lilac, C.mint, C.peach][q.k], q.lit > 0 ? 0.45 : 0));
      }
    }
  }
  step(q, p) {
    const g = this.i.g; g.fx('splash', p); g.rumble(p, 0.1, 0.4, 90);
    this.i.note(hz([0, 4, 7, 9, 12][q.k] + 12), 0.8, 0.11, 'triangle'); this.i.note(hz([0, 4, 7, 9, 12][q.k] + 19), 0.5, 0.05, 'sine', 0.08);
    for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU; this.i.drop(q.x + Math.cos(a) * 1.1, this.gy + 0.2, q.z + Math.sin(a) * 1.1, Math.cos(a) * 0.8, 4 + (k % 3), Math.sin(a) * 0.8, 0.26, 0.9, mix(WET, p.brand.color, k & 1 ? 0.6 : 0)); }
  }
  draw(D) {
    if (this.bow > 0.02) D.push({ mesh: 'coralbow', low: 'coralbowL', rows: [EXTRA_ROW], spots: [[this.cx, this.gy + 4, this.cz]], r: 11, near: 60, far: 260 });
  }
}

// ---------------------------------------------------------------- the sandcastle everybody builds
export class Sandcastle {
  constructor(isle) {
    this.i = isle; this.x = OX + P.PIT[0]; this.z = OZ + P.PIT[1]; this.y = isle.g.world.height(this.x, this.z);
    this.pop = Array.from({ length: 15 }, () => ({ s: 0, v: 0 })); this.n = 0; this.done = false; this.builders = new Set(); this.rest = 0; this.wave = 0;
  }
  reset() { if (!this.n) return; this.n = 0; this.done = false; this.builders.clear(); for (const q of this.pop) q.s = q.v = 0; }
  offer(p, put) {
    if (p.mode !== 'foot' || !p.grounded || this.i.t < this.rest) return;
    const text = this.done ? 'Wave the flags' : this.n < 12 ? 'Build a tower' : 'Finish the castle';
    put(this.x, this.y, this.z, PIT_REACH, { icon: this.done ? '🚩' : '🏰', text, go: () => this.build(p) });
  }
  build(p) {
    const g = this.i.g; this.rest = this.i.t + 0.45; this.builders.add(p.slot); p.emote = 'cheer'; p.emoteT = 0.7; p.dance = -1;
    if (this.n < 12) {
      const [tx, tz] = P.TOWERS[this.n], x = OX + tx, z = OZ + tz;
      this.i.note(hz(CASTLE_NOTES[this.n] + 7), 0.6, 0.12, 'triangle'); this.n++;
      g.dust(x, this.y + 0.2, z, 12); g.burst(x, this.y + 1.4, z, p.brand.color, 10, 2); g.rumble(p, 0.2, 0.4, 100); g.fx('pop', p);
      return;
    }
    if (!this.done) {
      this.done = true; this.rest = this.i.t + 2; g.acts.party(this.x, this.y + 2, this.z);
      for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; g.dust(this.x + Math.cos(a) * 2.4, this.y + 0.3, this.z + Math.sin(a) * 2.4, 6); }
      return;
    }
    this.wave = 2.5; this.rest = this.i.t + 1; g.hearts(p); g.acts.jingle([12, 16, 19, 24], 0.08, 0.08); g.firework(this.x, this.y + 12, this.z, p.brand.color, 0, 0);
  }
  update(dt) {
    const g = this.i.g, B = g.gfx.bones, step = Math.min(dt, 0.033); this.wave = Math.max(0, this.wave - dt);
    tint(B, CASTLE_ROW, (g.env?.night || 0) * 0.6 + 0.05);
    for (let k = 0; k < 15; k++) {
      const q = this.pop[k], on = k < 12 ? k < this.n : this.done, target = on ? 1 : 0;
      q.v += ((target - q.s) * 120 - q.v * 10) * step; q.s = clamp(q.s + q.v * step, 0, 1.4);
      const s = on || q.s > 0.01 ? Math.max(0.001, q.s) : 0.001, [x, z] = k < 12 ? [OX + P.TOWERS[k][0], OZ + P.TOWERS[k][1]] : [this.x, this.z];
      const flags = k === 14, roll = flags && this.wave > 0 ? Math.sin(this.i.t * 12) * 0.02 : 0;
      bone(B, CASTLE_ROW, k, x, on || q.s > 0.01 ? this.y : this.y - 3, z, 0, 0, roll, s);
    }
    if (this.done && Math.random() < dt * 5) g.gfx.spawn(this.x + (Math.random() - 0.5) * 12, this.y + 2 + Math.random() * 5, this.z + (Math.random() - 0.5) * 12, 0, 0.5, 0, { size: 0.3, col: mix(C.butter, C.white, Math.random()), life: 1.4, shape: 4, add: 0.8 });
    else if (!this.done && Math.random() < dt * 1.5) g.gfx.spawn(this.x + (Math.random() - 0.5) * 3, this.y + 0.6, this.z + (Math.random() - 0.5) * 3, 0, 0.8, 0, { size: 0.3, col: C.butter, life: 1.3, shape: 4, add: 0.6 });
  }
  draw(D) {
    if (!this.n) return;
    D.push({ mesh: 'coralcastle', low: 'coralcastleL', rows: [CASTLE_ROW], spots: [[this.x, this.y + 2, this.z]], r: 9, near: 40, far: 240 });
  }
}
