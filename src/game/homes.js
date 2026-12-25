// Visiting the homes: knock on a door and somebody waves hello; stand at the boutique mirror to dress up.
// The shapes and what you can climb are in src/world/homes.js.
import { TAU } from '../core/math.js';
import { C, mix, PLAYERS } from '../brand.js';
import { Rig } from '../actors/rig.js';
import { PUFF } from '../actors/friends.js';
import { house, MIRROR, FLOOR } from '../world/homes.js';

export const GREET_ROW = 60;   // bone rows 60..63: one greeter per child, so nobody's knock takes another's
const STAY = 5;                // seconds the Puffkin stays on the doorstep
const KERB_X = 6, KERB_Z = 4.9; // cars stop this far out from the boutique: it is for feet and hooves
const TINTS = [C.butter, C.blush, C.mint, C.lilac, C.sky, C.peach];

export class Homes {
  constructor(game) {
    this.g = game; this.doors = []; this.shop = null; this.inside = PLAYERS.map(() => false);
    this.greet = PLAYERS.map((_, k) => ({ t: 0, x: 0, y: 0, z: 0, yaw: 0, tint: C.butter, rig: new Rig(PUFF, k < 4 ? GREET_ROW + k : 141 + k) }));
    for (const h of game.world.props) {
      if (h.type === 'house') {
        const front = house.frontFor(h.v);
        this.doors.push({ home: h, ...this.at(h, 0, front + 0.7), mat: this.at(h, 1.15, front + 0.9), top: this.at(h, 0, front + 0.3) });
      } else if (h.type === 'boutique') this.shop = { home: h, mirror: this.at(h, MIRROR.x, MIRROR.z) };
    }
  }
  /** a point in a home's own space, in the world */
  at(h, x, z) {
    const c = Math.cos(h.ry), s = Math.sin(h.ry), wx = h.x + x * c + z * s, wz = h.z - x * s + z * c;
    return { x: wx, z: wz, y: Math.max(h.y, this.g.world.height(wx, wz)) };
  }
  /** add this place's one thing to do to a child's prompt choices */
  offer(p, put) {
    for (const [k, d] of this.doors.entries()) {
      put(d.x, d.y, d.z, 1.6, { icon: '🔔', text: 'Knock knock', go: () => this.knock(p, d, k) });
    }
    const S = this.shop;
    if (S) put(S.mirror.x, S.home.y + FLOOR, S.mirror.z, 1.5, { icon: '👗', text: 'Dress up', go: () => this.dressUp(p) });
  }
  knock(p, door, k) {
    const g = this.g, w = this.greet[p.slot]; if (w.t > STAY - 1.5) return; // let the hello finish
    Object.assign(w, { t: STAY, x: door.mat.x, y: door.mat.y, z: door.mat.z, tint: TINTS[k % TINTS.length] });
    w.yaw = Math.atan2(p.x - w.x, p.z - w.z);
    g.sound.fx('close', 1, p.slot); // two falling notes: ding, dong
    g.rumble(p, 0.1, 0.4, 90);
    for (let i = 0; i < 22; i++) {
      g.petal(door.top.x + (Math.random() - 0.5) * 2.4, door.home.y + 2.4 + Math.random(), door.top.z + (Math.random() - 0.5) * 2.4,
        i & 1 ? p.brand.color : TINTS[i % TINTS.length], 0.9);
    }
    g.hearts(p);
  }
  dressUp(p) { // the same wardrobe as the menu's, and the child faces out of the open front
    p.ui = 'dress'; p.dressRow = 4; p.dance = -1; p.emote = null; p.vx = p.vz = 0; p.yaw = p.moveYaw = this.shop.home.ry;
    this.g.fx('open', p); p.pad.swallow();
  }
  update(dt) {
    const g = this.g, S = this.shop;
    if (S) for (const p of g.players) { // a shop bell as each child steps in
      const h = S.home, dx = p.x - h.x, dz = p.z - h.z, c = Math.cos(h.ry), s = Math.sin(h.ry);
      const lx = dx * c - dz * s, lz = dx * s + dz * c, y = p.y - h.y;
      const here = Math.abs(lx) < 4.4 && lz > -3.4 && lz < (this.inside[p.slot] ? 4.4 : 2.8) && y < 3.5;
      if (here && !this.inside[p.slot]) { g.sound.fx('heart', 0.6, p.slot); g.petal(p.x, p.y + 2.2, p.z, p.brand.color, 0.8); }
      this.inside[p.slot] = here;
    }
    if (S) for (const o of g.cars) this.kerb(o, S.home);
    for (const w of this.greet) {
      if (w.t <= 0) continue; w.t -= dt;
      const r = w.rig, t = g.time, up = Math.max(0, Math.min(1, (STAY - w.t) * 4, w.t * 3)), hop = Math.abs(Math.sin(t * 5)) * up;
      r.off[1] = hop * 0.28; r.rx[0] = -0.1; r.rz[0] = 0.12 * Math.sin(t * 5);
      r.rz[1] = 0.2 * up + Math.sin(t * 11) * 0.55; r.rz[2] = -0.15; r.ry[3] = Math.sin(t * 9) * 0.5; // one ear waves
      r.rx[4] = r.rx[5] = hop * 0.5; r.sc[0] = 0.001 + up; r.tint = [...w.tint, 0];
      r.write(g.gfx.bones, w.x, w.y, w.z, w.yaw, 0, 0, 1.3 * Math.max(0.001, up));
    }
  }
  /** a car's bumper meets the shop's kerb. (Posts alone let a fast one squeeze between them.) */
  kerb(o, h) {
    const dx = o.x - h.x, dz = o.z - h.z, c = Math.cos(h.ry), s = Math.sin(h.ry);
    let x = dx * c - dz * s, z = dx * s + dz * c;
    if (Math.abs(x) >= KERB_X || Math.abs(z) >= KERB_Z || o.y > h.y + 3) return;
    if (KERB_X - Math.abs(x) < KERB_Z - Math.abs(z)) x = Math.sign(x || 1) * KERB_X; else z = Math.sign(z || 1) * KERB_Z;
    o.x = h.x + x * c + z * s; o.z = h.z - x * s + z * c; o.speed *= 0.8;
  }
  draws(D, blob) {
    const on = this.greet.filter((w) => w.t > 0); if (!on.length) return;
    D.push({ mesh: 'puff', low: 'puffL', rows: on.map((w) => w.rig.row), spots: on.map((w) => [w.x, w.y + 0.4, w.z]), r: 0.9, near: 9, far: 90 });
    for (const w of on) blob(w.x, w.y + 0.1, w.z, 0.42, 0.45);
  }
}
