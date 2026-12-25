// The Starfall Express runs round the world by itself: it waits at every station, slows for anybody on the line, and takes
// everyone along. Snow follows it wherever it goes, even over a summer meadow.
import { TAU } from '../../core/math.js';
import { C, mix } from '../../brand.js';
import { Rig } from '../../actors/rig.js';
import { ENGINE, CARRIAGE, CAB_SEATS, CAR_SEATS, WHEEL_R, SMALL_R, GAP, buildEngine, buildCarriage } from '../../actors/rail/express.js';
import { BUILT } from '../../world/rail/index.js';
import { TRAINS } from '../../world/rail/routes.js';
import { getOn, getOff } from '../rides.js';

const CRUISE = 11, HURRY = 24, WAIT = 11, BRAKE = 2.6, NEAR = 170; // m/s, m/s when called, seconds, m/s², metres
const HUES = [C.rose, C.lilac, C.mint, C.peach], SEAT_UP = 0.36;

export class Rail {
  constructor(game) {
    this.g = game; const def = TRAINS[0]; this.route = BUILT.find((b) => b.id === def.line || b.def?.id === def.line) || BUILT[0]; this.line = this.route.line; this.stops = this.route.stations.map((q) => ({ id: q.id, name: q.name, s: this.line.wrap(q.s + GAP * 1.8) })).sort((a, b) => a.s - b.s);
    const home = this.stops.find((q) => q.id === def.start) || this.stops[0]; this.s = home.s; this.v = 0; this.wait = WAIT; this.next = this.after(home.s + 1); this.called = null; this.rolled = 0; this.puff = 0; this.horn = 0; this.near = false; this.at = {};
    this.cars = Array.from({ length: 5 }, (_, k) => { const c = { k, x: 0, y: -99, z: 0, yaw: 0, rig: new Rig(k ? CARRIAGE : ENGINE, def.row + k) }; c.seats = (k ? CAR_SEATS : CAB_SEATS).map((at) => { const s = { c, at, who: null, t: 0 }; s.carry = (p, dt) => this.carry(s, p, dt); s.unride = (p) => this.unride(s, p); return s; }); return c; });
    this.pose();
  }
  build(G) { for (const [n, f] of [['express', buildEngine], ...HUES.map((h, k) => ['coach' + k, (q) => buildCarriage(q, h, k === 3)])]) { G.setMesh(n, f(1)); G.setMesh(n + 'L', f(0.5)); } }
  after(s) { let best = this.stops[0], bd = 1e9; for (const q of this.stops) { const d = this.line.ahead(s, q.s); if (d > 0.5 && d < bd) { bd = d; best = q; } } return best; }
  whistle(p) { if (this.horn > 0) return; this.horn = 1.6; const g = this.g; if (p) g.rumble(p, 0.3, 0.5, 220); for (const [f, d] of [[392, 0], [494, 0], [587, 0]]) if (this.near) g.acts?.note(f, 0.9, 0.05, 'triangle', d); this.steam(16); }

  carry(s, p, dt) {
    const o = s.c.rig.point(0, s.at); s.t += dt; p.x = o[0]; p.y = o[1] + SEAT_UP; p.z = o[2]; p.yaw = s.c.yaw; p.speed = this.v;
    if (p.pad.hit.use && s.t > 0.4 && !p.ui) this.whistle(p); // whoever rides may blow the whistle
  }
  unride(s, p) {
    s.who = null; const n = this.line.nearest(p.x, p.z, 8), side = s.at[0] > 0 ? 1 : -1, q = this.line.beside(n ? n.s : this.s, side * 2.9, 1.2); getOff(this.g, p, q[0], Math.max(q[1], this.g.world.surface(q[0], q[2], q[1] + 1)), q[2]);
  }
  offer(p, put) {
    if (this.near && this.v < 6) for (const c of this.cars) { const s = c.seats.find((q) => !q.who); if (s) put(c.x, c.y + 1, c.z, 4.6, { icon: '🚂', text: 'Hop on', go: () => this.board(p, c) }); }
    for (const q of this.route.stations) { const f = this.line.at(q.s, this.at); if (Math.hypot(p.x - f.x, p.z - f.z) > 15 || this.line.gap(this.s, q.s + GAP * 1.8) < 60 && this.line.ahead(this.s, q.s + GAP * 1.8) < 60) continue; if (this.called !== q.id && Math.hypot(this.cars[0].x - f.x, this.cars[0].z - f.z) > 45) put(p.x, p.y, p.z, 1, { icon: '🔔', text: 'Call the train', go: () => { this.called = q.id; this.wait = 0; this.g.fx('star', p); this.g.fx('bell', p); this.g.hearts(p); } }); }
  }
  board(p, c) { const s = c.seats.filter((q) => !q.who).sort((a, b) => Math.hypot(...this.off(a, p)) - Math.hypot(...this.off(b, p)))[0]; if (!s) return; if (getOn(this.g, p, s, { pose: 'sit', cam: [11.5, 2.2, -0.2] })) { s.who = p; s.t = 0; p.cam.yaw = c.yaw + 0.5; } }
  off(s, p) { const o = s.c.rig.point(0, s.at); return [o[0] - p.x, o[2] - p.z]; }

  update(dt) {
    const g = this.g, L = this.line; this.horn -= dt; for (const c of this.cars) for (const s of c.seats) if (s.who && (s.who.host !== s || !g.players.includes(s.who))) s.who = null;
    this.near = g.players.some((p) => this.cars.some((c) => Math.hypot(p.x - c.x, p.z - c.z) < NEAR));
    let goal = 0; if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) this.whistle(); }
    else { const d = L.ahead(this.s, this.next.s); goal = Math.min(this.called ? HURRY : CRUISE, Math.sqrt(2 * BRAKE * 0.6 * d) + 0.3); if (d < 0.5 || d > L.len - 3) { const here = this.next; if (this.called && this.called !== here.id) { this.next = this.after(this.s + 2); } else { this.called = null; this.wait = WAIT; this.next = this.after(this.s + 2); if (this.near) g.fx('chime'); this.v = 0; goal = 0; } } }
    for (const p of g.players) { // somebody on the line: stop softly in front of them, and nudge aside whoever stands against the train
      if (p.mode === 'ride' || p.comet) continue; const n = L.nearest(p.x, p.z, 5); if (!n || Math.abs(p.y - n.y) > 2.4) continue; const d = L.ahead(this.s + 4.4, n.s), room = L.len - d; 
      if (n.d < 2.3 && d < 26) { goal = Math.min(goal, Math.max(0, Math.sqrt(Math.max(0, 2 * BRAKE * (d - 3))))); if (d < 14 && this.v > 1) this.whistle(); if (d < 2.5) this.v = Math.min(this.v, 0.8); }
      else if (n.d < 1.95 && room < GAP * 4.5 + 9 && p.mode === 'foot') { const q = L.beside(n.s, n.lat >= 0 ? 2.15 : -2.15); p.x = q[0]; p.z = q[2]; }
    }
    const was = this.v; this.v = goal > this.v ? Math.min(goal, this.v + dt * (this.called ? 3 : 1.5)) : Math.max(goal, this.v - dt * BRAKE * (was > 14 ? 2 : 1.5)); this.s = L.wrap(this.s + this.v * dt); this.rolled += this.v * dt; this.pose();
    if (!this.near) return; const night = g.env?.night ?? 0; this.glow = 0.35 + night * 0.65;
    if ((this.puff -= dt * (0.6 + this.v * 0.5)) < 0) { this.puff = 1; this.steam(3); }
    if (Math.random() < dt * 26) { const c = this.cars[Math.floor(Math.random() * 5)], a = Math.random() * TAU, r = 2 + Math.random() * 5; g.gfx.spawn(c.x + Math.cos(a) * r, c.y + 3 + Math.random() * 4, c.z + Math.sin(a) * r, 0.5, -0.9, 0.3, { size: 0.16 + Math.random() * 0.12, col: C.white, life: 4, shape: Math.random() < 0.6 ? 12 : 4, spin: 1.4, add: 0.3 }); }
  }
  steam(n) { if (!this.near) return; const o = this.cars[0].rig.point(0, [0, 4.1, 2.7]); for (let k = 0; k < n; k++) this.g.gfx.spawn(o[0], o[1], o[2], (Math.random() - 0.5) * 1.2, 2.4 + Math.random(), (Math.random() - 0.5) * 1.2, { size: 1.1 + Math.random() * 0.8, col: mix(C.white, k % 3 ? C.sky : C.blush, 0.25), life: 2.4, shape: k % 5 === 4 ? 1 : 15, add: 0.15, delay: k * 0.04 }); }
  /** put every vehicle on the rail, turn wheels with the way they have come, swing the rods */
  pose() {
    const L = this.line, out = this.g.gfx.bones; for (const c of this.cars) {
      const f = L.at(this.s - c.k * GAP, this.at), r = c.rig; c.x = f.x; c.y = f.y; c.z = f.z; c.yaw = f.yaw; const big = this.rolled / WHEEL_R, small = this.rolled / SMALL_R;
      for (let b = 1; b < 7; b++) r.rx[b] = !c.k && b < 4 ? big : small; if (!c.k) for (const [b, a] of [[7, 0], [8, Math.PI / 2]]) { const R = WHEEL_R * 0.5; r.sc[b] = 1; r.s.pivot[b][1] = WHEEL_R + Math.sin(big + a) * R; r.s.pivot[b][2] = Math.cos(big + a) * R; }
      if (!c.k) { r.write(out, f.x, f.y, f.z, f.yaw, f.pitch, f.roll); } else { r.off[1] = Math.sin(this.rolled * 1.7 + c.k) * 0.006; r.write(out, f.x, f.y, f.z, f.yaw, f.pitch, f.roll); }
      r.tint[3] = this.glow ?? 0.4;
    }
  }
  draw(D) { if (!this.near) return; this.cars.forEach((c, k) => D.push({ mesh: k ? 'coach' + (k - 1) : 'express', low: (k ? 'coach' + (k - 1) : 'express') + 'L', rows: [c.rig.row], spots: [[c.x, c.y + 1.6, c.z]], r: 5.4, near: 26, far: 320 })); }
}
