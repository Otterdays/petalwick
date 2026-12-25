// The Star Comet: three star cars, six seats. It waits at the station, sets off a moment after somebody climbs in
// (or at once on the jump button), goes round once and comes to rest where it started. Nobody can miss out for long,
// and anybody may hop off anywhere and float down.
import { clamp, damp } from '../../core/math.js';
import { C } from '../../brand.js';
import { track, frame } from '../../world/isles/fair-track.js';
import { ISLE, G, STATION } from '../../world/isles/fair-plan.js';
import { Seats, frameAt, point, bone, rowTint, sparkle, note, hz } from './fair-ride.js';
import { CARS, CAR_GAP, CAR_SEAT } from './fair-models.js';

const WAIT = 5, REST = 7, ALL_IN = 2;          // seconds: after the last child, after a lap, when everybody is aboard
const CAM = [8.6, 2.1, -0.24];

export class Coaster extends Seats {
  constructor(fair, row) {
    super(fair, CARS * 2); this.row = row; this.s = 0; this.state = 'wait'; this.t = 0; this.laps = 0; this.v = 0; this.clack = 0;
    this.K = track(); this.cars = Array.from({ length: CARS }, () => frameAt()); this.place();
  }
  /** move the car frames to where the train is now (world coordinates) */
  place() {
    for (let k = 0; k < CARS; k++) {
      const c = this.cars[k], f = frame(this.s - k * CAR_GAP, c);
      f.p[0] += ISLE.x; f.p[2] += ISLE.z;
    }
  }
  seatFrame(i) {
    const c = this.cars[i >> 1], f = this.f;
    point(c, (i & 1 ? -1 : 1) * CAR_SEAT[0], CAR_SEAT[1], CAR_SEAT[2], f.p);
    for (let j = 0; j < 3; j++) { f.x[j] = c.x[j]; f.u[j] = c.u[j]; f.t[j] = c.t[j]; }
    f.yaw = c.yaw; return f;
  }
  board(p, i) {
    const ok = super.board(p, i, CAM);
    if (ok) { this.t = Math.min(this.t, 0); p.cam.yaw = this.cars[i >> 1].yaw; note(this.g, hz(16 + i), 0.4, 0.08); }
    return ok;
  }
  riding(p, dt, i) {
    const c = this.cars[i >> 1];
    p.speed = this.state === 'run' ? this.v : 0;
    this.lookTo(p, dt, c.yaw, 2.4);
    if (p.rideCam) p.rideCam[2] = damp(p.rideCam[2], CAM[2] + clamp(c.t[1], -0.7, 0.4) * 0.32, 2, dt); // look down into the drops, a little
    if (this.state === 'wait' && !p.ui) {
      if (p.fairT > 1.6) p.prompt = { btn: 'jump', icon: '🚀', text: 'Go!' };   // before that, the hop-off hint has its say
      if (p.pad.hit.jump && p.fairT > 0.5) this.go();
    }
  }
  /** hop off: at the station onto the platform, anywhere else just where the car is */
  exit(p, i) {
    const s = this.seatFrame(i).p;
    if (this.state === 'wait') return [s[0], this.g.world.height(s[0], s[2]) + STATION.top + 0.05, ISLE.z + STATION.z + 2.2 + (i & 1) * 0.6];
    return [s[0], s[1] - 0.45, s[2]];
  }
  go() {
    if (this.state !== 'wait') return;
    this.state = 'run'; this.s = 0; this.v = 0.5; this.t = 0;
    this.g.fx('whoosh'); [0, 4, 7, 12].forEach((n, k) => note(this.g, hz(n + 12), 0.5, 0.09, 'triangle', k * 0.11));
    for (const p of this.who) if (p) this.g.rumble(p, 0.2, 0.4, 200);
  }
  update(dt, busy) {
    this.sweep();
    const g = this.g, n = this.riders();
    if (this.state === 'wait') {
      if (n) {
        this.t += dt;
        const all = n === g.players.length;
        if (this.t >= (all ? ALL_IN : this.laps && this.rode ? REST : WAIT)) this.go();
      } else { this.t = 0; this.rode = false; }
    } else {
      const K = this.K, was = frame(this.s, this.probe ||= frameAt()).kind, left = K.len - this.s;
      const limit = Math.min(frame(this.s, this.probe).v, Math.sqrt(1.2 + 5 * this.s), Math.sqrt(0.6 + 4 * left)); // pull away and draw up gently
      this.v = limit; this.s += limit * dt;
      if (this.s >= K.len) { this.s = 0; this.state = 'wait'; this.t = 0; this.v = 0; this.laps++; this.rode = n > 0; if (n) { g.fx('heart'); for (const p of this.who) if (p) { p.emote = 'cheer'; p.emoteT = 1.6; g.hearts(p); } } }
      else {
        const f = frame(this.s, this.probe);
        if (was === 'u' && f.kind !== 'u') this.cheer('whoosh');
        if (was !== 'l' && f.kind === 'l') { this.cheer('whoosh'); [12, 16, 19, 24].forEach((q, k) => note(g, hz(q), 0.5, 0.07, 'triangle', k * 0.09)); }
        if (f.kind === 'u' && (this.clack -= dt) <= 0) { this.clack = 0.22; note(g, 180 + Math.random() * 30, 0.06, 0.07, 'square'); }
      }
    }
    this.place();
    const B = g.gfx.bones;
    rowTint(B, this.row, 0.35 + (n ? 0.35 : 0) + (g.env?.night || 0) * 0.5);
    for (let k = 0; k < CARS; k++) { const c = this.cars[k]; bone(B, this.row, k, c.p, c.x, c.u, c.t); }
    if (busy && this.state === 'run' && n) { // a comet's tail in the riders' colours
      const c = this.cars[CARS - 1], at = point(c, 0, 0.7, -1.4, this.tail ||= [0, 0, 0]);
      if (Math.random() < dt * 30) { const who = this.who.filter(Boolean), col = who[Math.floor(Math.random() * who.length)].brand.color; sparkle(g, at[0], at[1], at[2], Math.random() < 0.4 ? C.butter : col, 1, 0.7, 1.4); }
    }
  }
  cheer(sound) { this.g.fx(sound); for (const p of this.who) if (p) { p.emote = 'cheer'; p.emoteT = 1.3; this.g.rumble(p, 0.15, 0.45, 220); } }
  offer(p, put) {
    if (this.state !== 'wait') return;
    const i = this.freeNear(p, 6); if (i < 0) return;
    for (let k = 0; k < CARS; k++) { const c = this.cars[k]; put(c.p[0], c.p[1] + 0.3, c.p[2], 4.2, { icon: '🎢', text: 'Ride the comet', go: () => { const s = this.freeNear(p); if (s >= 0) this.board(p, s); } }); }
  }
  /** where to cull and how far it may stray */
  spot() { const c = this.cars[1].p; return [c[0], c[1], c[2]]; }
}
