// What happens at the castle: thrones to sit on, a court that waltzes, bells to ring, and a star that carries you to the top.
import { TAU, damp } from '../core/math.js';
import { C, mix } from '../brand.js';
import { Rig } from '../actors/rig.js';
import { DOLL, B, defaultLook } from '../actors/doll.js';
import { POSES } from '../actors/poses.js';
import { CASTLE, HALL, THRONES, THRONE_Z, DAIS, BELVEDERE, TOWER } from '../world/castle.js';
import { getOn, getOff } from './rides.js';

export const CASTLE_ROWS = [132, 133, 134, 135]; // two waltzing couples
const NEAR = 75, FLOOR_Z = -10.6, RING = 3.1;     // metres; the star on the hall floor; how wide the couples turn
const COURT = [ // who dances with whom: 0 with 1, 2 with 3
  { skin: 1, hair: 'crownbraid', hairCol: 5, eye: 2, outfit: 'gown', fabric: 1, extra: 'tiara', wings: 'fairy' },
  { skin: 7, hair: 'crop', hairCol: 0, eye: 0, outfit: 'knight', fabric: 4, extra: 'crown', wings: 'fairy' },
  { skin: 5, hair: 'curls', hairCol: 1, eye: 1, outfit: 'gown', fabric: 5, extra: 'flower', wings: 'fairy' },
  { skin: 3, hair: 'straight', hairCol: 2, eye: 3, outfit: 'gown', fabric: 3, extra: 'bow', wings: 'fairy' },
];
const PEAL = [523, 659, 784, 1047, 784, 1175, 1047]; // Hz

export class Castle {
  constructor(game) {
    this.g = game; const y = game.world.castleY; this.near = false; this.turn = 0; this.glee = 0; this.bells = 0; this.next = 0;
    this.at = (x, z) => [CASTLE.x + x, CASTLE.z + z]; this.floor = y + HALL.floor; this.top = y + BELVEDERE; this.dais = y + DAIS;
    this.seats = THRONES.map((x, k) => { const [wx, wz] = this.at(x, THRONE_Z + 0.1); return { k, x: wx, y: this.dais, z: wz, who: null, t: 0, carry: (p, dt) => this.carry(this.seats[k], p, dt), unride: (p) => this.unride(this.seats[k], p) }; });
    this.court = COURT.map((look, k) => ({ look: { ...defaultLook(k), ...look }, rig: new Rig(DOLL, CASTLE_ROWS[k]), x: 0, y: this.floor, z: 0, yaw: 0 }));
  }
  build() { this.court.forEach((n, k) => this.g.dress('court' + k, n)); }

  offer(p, put) {
    if (!this.near) return; const [sx, sz] = this.at(0, FLOOR_Z), [bx, bz] = this.at(TOWER.x, TOWER.z);
    for (const s of this.seats) if (!s.who) put(s.x, s.y, s.z + 0.8, 1.15, { icon: '👑', text: 'Sit on the throne', go: () => this.sit(s, p) });
    put(sx, this.floor, sz, 1.5, { icon: '🏰', text: 'Fly to the top', go: () => this.lift(p) });
    if (Math.abs(p.y - this.top) < 2 && Math.hypot(p.x - bx, p.z - bz) < 9) put(p.x, p.y, p.z, 1, { icon: '🔔', text: 'Ring the bells', go: () => this.ring(p) });
  }
  sit(s, p) {
    s.who = p; s.t = 0; getOn(this.g, p, s, { pose: 'sit', cam: [6.4, 1.3, -0.16] }); p.cam.yaw = Math.PI; // look at the child, not at the back of the throne
    this.g.hearts(p); this.g.fx('gift', p);
    if (this.seats.every((q) => q.who || this.g.players.length < 5 && !this.g.players.some((r) => r !== p && r.mode === 'foot'))) for (let k = 0; k < 3; k++) this.g.firework(...this.over(k), k * 0.4);
  }
  over(k) { const [x, z] = this.at((k - 1) * 9, -30); return [x, this.top + 10 + k * 2, z, [C.rose, C.gold, C.sky][k]]; }
  carry(s, p, dt) {
    s.t += dt; p.x = s.x; p.y = s.y + 0.8; p.z = s.z + 0.12; p.yaw = 0; p.speed = 0;
    if (s.t > 0.6 && Math.hypot(p.pad.x, p.pad.y) > 0.6 && !p.ui) this.unride(s, p); // walking off is as good as the button
  }
  unride(s, p) { s.who = null; getOff(this.g, p, s.x, s.y + 0.3, s.z + 1.3); }

  /** become a comet, up through the vault, and land at the leaping place with the whole island below */
  lift(p) {
    const [x, z] = this.at(TOWER.x + (p.slot - 2) * 0.9, TOWER.z + 6.6), y = this.top; p.comet = { t: 0, len: 2.4, from: [p.x, p.y, p.z], to: () => [x, y, z], up: 9 };
    p.gliding = false; p.dance = -1; this.g.fx('whoosh', p); this.g.burst(p.x, p.y + 0.5, p.z, C.gold, 30, 4);
  }
  ring(p) { if (this.bells <= 0) { this.next = 0; this.step = 0; } this.bells = 2.6; this.g.rumble(p, 0.3, 0.5, 200); p.emote = 'cheer'; p.emoteT = 1.6; }

  update(dt) {
    const g = this.g, [cx, cz] = this.at(0, FLOOR_Z), beat = g.sound.beat(); this.near = g.players.some((p) => Math.hypot(p.x - cx, p.z - cz) < NEAR);
    for (const s of this.seats) if (s.who && (s.who.host !== s || !g.players.includes(s.who))) s.who = null; // whoever moved them, the throne is free again
    if (this.bells > 0) {
      this.bells -= dt; const [x, z] = this.at(TOWER.x, TOWER.z);
      if ((this.next -= dt) <= 0) { const f = PEAL[this.step++ % PEAL.length]; this.next = 0.36; g.acts?.note(f, 1.8, 0.14, 'sine'); g.acts?.note(f * 2.4, 1.1, 0.045, 'sine'); g.acts?.note(f / 2, 2.2, 0.08, 'triangle');
        for (let k = 0; k < 14; k++) { const a = Math.random() * TAU; g.gfx.spawn(x + Math.cos(a) * 4, this.top + 3 + Math.random() * 4, z + Math.sin(a) * 4, Math.cos(a) * 5, 1.5 + Math.random() * 2, Math.sin(a) * 5, { size: 0.34, col: mix([C.rose, C.gold, C.sky, C.mint][k % 4], C.white, 0.3), life: 3.6, shape: k & 1 ? 6 : 3, g: 0.7, spin: 3, add: 0.2 }); }
        if (g.env?.night > 0.4 && this.step % 2 === 0) g.firework(x + (Math.random() - 0.5) * 30, this.top + 22, z + 12, [C.rose, C.gold, C.lilac][this.step % 3]); }
    }
    if (!this.near) return;
    const dancing = g.players.some((p) => p.dance >= 0 && Math.hypot(p.x - cx, p.z - cz) < 9 && Math.abs(p.y - this.floor) < 3); this.glee = damp(this.glee, dancing ? 1 : 0, 2, dt); this.turn += dt * (0.32 + this.glee * 0.25);
    for (const [k, n] of this.court.entries()) {
      const pair = k >> 1, side = k & 1 ? 1 : -1, a = this.turn + pair * Math.PI, spin = this.turn * 4.5 + pair, px = cx + Math.cos(a) * RING, pz = cz + Math.sin(a) * RING, r = n.rig;
      n.x = px + Math.sin(spin) * 0.34 * side; n.z = pz + Math.cos(spin) * 0.34 * side; n.yaw = spin + (side > 0 ? Math.PI : 0); n.y = this.floor + 0.03 + Math.abs(Math.sin(beat * Math.PI)) * 0.05;
      r.reset(); POSES.idle(r, g.time + k); const sway = Math.sin(beat * Math.PI), step = Math.sin(beat * Math.PI + (side > 0 ? Math.PI : 0));
      r.set(B.armL, -1.25, 0, 0.55); r.set(B.armR, -1.25, 0, -0.55); r.set(B.foreL, -0.35); r.set(B.foreR, -0.35); r.set(B.legL, step * 0.35); r.set(B.legR, -step * 0.35); r.set(B.chest, 0, 0, sway * 0.07); r.set(B.head, -0.08, 0, sway * 0.12);
      r.ease(12, dt); r.sc[B.wingL] = r.sc[B.wingR] = 0.001; r.rx[B.skirt] = 0.05; r.sc[B.skirt] = 1.06; r.rz[B.hairA] = -sway * 0.12; r.rz[B.hairB] = -sway * 0.16; r.par[0] = 2; r.write(g.gfx.bones, n.x, n.y, n.z, n.yaw);
    }
    if (Math.random() < dt * (3 + this.glee * 22)) { const a = Math.random() * TAU, d = Math.random() * 5; g.gfx.spawn(cx + Math.cos(a) * d * 1.8, this.floor + 6.4 - Math.random(), cz + Math.sin(a) * d, 0, -0.5, 0, { size: 0.16 + Math.random() * 0.14, col: mix(C.gold, C.white, Math.random()), life: 3, shape: 4, add: 0.9, g: 0.1 }); }
  }
  draw(D, blob) {
    if (!this.near) return; this.court.forEach((n, k) => { D.push({ mesh: 'court' + k, low: 'court' + k + 'L', rows: [CASTLE_ROWS[k]], spots: [[n.x, n.y + 0.8, n.z]], r: 1.4, face: n.faceTex, near: 7, far: 60 }); blob(n.x, n.y, n.z, 0.55, 0.45); });
  }
}
