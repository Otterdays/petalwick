// Life aboard the Petal Cloud. Nothing has a score and nothing can be spoiled; every toy works for one child
// or five, and most are nicer together.
//
//  * Ways up and down: five petal lifts, a launch flower, and a rainbow helter-skelter down to the meadow.
//  * Bridge: the ship's wheel, three bells, a lantern lever, a bubble lever, a heart horn and fireworks.
//  * Galley: stir the batter together, watch it bake, share the cake at the round table.
//  * Grand Hall: a map on the floor that lights up, a twirling chandelier, sofas.
//  * Bunk room: a pillow bounce pit and beds to nap in.   * Prow: wave to the whole island.
import { TAU, aff, clamp, damp, lerp, ease } from '../core/math.js';
import { C, mix } from '../brand.js';
import { BONE0, ROW_W } from '../gfx/layout.js';
import { getOn, getOff } from './rides.js';
import { SHIP, shipPoint, toShip, ROOMS, LIFT, LAUNCH, SLIDE, slidePath, slideEnd, deckHalf, STERN, PROW } from '../world/airship-plan.js';
import { GROUND } from '../world/airship.js';
import { TILES, PIT, BUNK, SOFAS, TABLE, STOOLS, OVEN, BOWL, HELM, BELLS, LEVERS, BUTTON, HORN, MOSAIC } from '../world/airship-rooms.js';
import { PART_ROW, PROPS_AT, TAIL_PROP, FLAGS, BONE, buildOuter, buildLamps, buildInner, buildLift } from './airship-parts.js';

const F = SHIP.y, RY = SHIP.ry;
const LIFT_UP = 4.6, LIFT_OVER = 1.3, LIFT_BACK = 2.6, LAUNCH_TIME = 2.9, STILL = 0.55;
const LANTERN_COLS = [mix(C.butter, C.peach, 0.3), C.rose, C.mint, C.sky, C.lilac, C.peach, null]; // null = rainbow
const RAINBOW = [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac];
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];
const hz = (n) => 261.63 * 2 ** (n / 12);

/** write one bone of a part row */
const bone = (out, row, b, p, rx = 0, ry = RY, rz = 0, s = 1) => aff(out, row * ROW_W * 4 + (BONE0 + b * 3) * 4, p[0], p[1], p[2], rx, ry, rz, s);
const rowTint = (out, row, col, glow) => { const o = row * ROW_W * 4; out[o] = col[0]; out[o + 1] = col[1]; out[o + 2] = col[2]; out[o + 3] = glow; out[o + 4] = 0; };
const at = (a, h, b) => shipPoint(a, h, b);

/** is (x, y, z) on board: on the deck or in a cabin */
export function aboard(x, y, z) {
  const [a, h, b] = toShip(x, y, z);
  return h > -1.2 && h < 12 && b > STERN - 0.5 && b < PROW + 0.5 && Math.abs(a) < deckHalf(clamp(b, STERN + 0.6, PROW - 0.6)) + 0.6;
}
/** the cabin at ship-space (a, b), or null */
export const roomAt = (a, b) => Object.entries(ROOMS).find(([, r]) => Math.abs(a) <= r.x + 0.3 && b >= r.z0 - 0.3 && b <= r.z1 + 0.3) || null;

/** somewhere to sit or lie for as long as you like */
class Seat {
  /** seat at (a, h, b) facing yaw (ship space); `ask` is where the prompt shows, `stand` where you get up */
  constructor(a, h, b, yaw, ask, stand, cam, kind) { this.p = at(a, h, b); this.yaw = RY + yaw; this.ask = at(...ask); this.stand = at(...stand); this.cam = cam; this.kind = kind; this.rider = null; }
  carry(p) { p.x = this.p[0]; p.y = this.p[1]; p.z = this.p[2]; p.yaw = this.yaw; p.speed = 0; }
  unride(p) { this.rider = null; getOff(this.g, p, this.stand[0], this.stand[1] + 0.05, this.stand[2]); }
}

export class Airship {
  constructor(game) {
    this.g = game; this.t = 0;
    const H = (a, b) => game.world.height(...[at(a, 0, b)[0], at(a, 0, b)[2]]);
    this.centre = at(0, 8, 0);
    this.spin = 0; this.angle = 0; this.wheelV = 0; this.wheel = 0; this.chandV = 0.1; this.chand = 0; this.swing = [0, 0, 0]; this.rang = [-99, -99, -99];
    this.lever = [0, 0]; this.leverOn = [0, 0]; this.lamp = 0; this.bubbles = 0; this.horn = 0;
    this.stirs = 0; this.stirT = 0; this.baking = 0; this.slices = [false, false, false, false, false];
    this.lit = TILES.map(() => -99); this.mapParty = -99; this.waved = new Map(); this.waveParty = -99; this.lull = 0;
    this.kid = Array.from({ length: 8 }, () => ({ fall: 0, still: 0, tile: -1, seen: 0, sx: 1e9, sz: 1e9, rest: 0 }));
    // the petal lifts
    this.petals = Array.from({ length: LIFT.seats }, (_, k) => {
      const a = LIFT.x + Math.sin((k * TAU) / LIFT.seats) * LIFT.ring, b = LIFT.z + Math.cos((k * TAU) / LIFT.seats) * LIFT.ring;
      const low = [at(a, 0, b)[0], 0, at(a, 0, b)[2]]; low[1] = H(a, b) + 0.45;
      const petal = { k, rider: null, t: 0, mode: 'rest', low, p: [...low], land: at(LIFT.land(k)[0], 0, LIFT.land(k)[1]), high: [low[0], F + 2.1, low[2]] };
      petal.carry = (p) => { p.x = petal.p[0]; p.y = petal.p[1] + 0.2; p.z = petal.p[2]; p.yaw = Math.atan2(SHIP.x - p.x, SHIP.z - p.z); p.speed = 0; };
      petal.unride = (p) => { petal.rider = null; petal.mode = 'back'; petal.t = 0; petal.from = [...petal.p]; getOff(game, p, p.x, p.y - 0.4, p.z); };
      return petal;
    });
    // the launch flower: a flight for each child
    this.padY = H(LAUNCH.x, LAUNCH.z); this.pad = [at(LAUNCH.x, 0, LAUNCH.z)[0], this.padY, at(LAUNCH.x, 0, LAUNCH.z)[2]]; this.sprung = 0;
    this.flights = [0, 1, 2, 3, 4].map((k) => {
      const f = { rider: null, t: 0, k };
      f.carry = (p, dt) => this.fly(f, p, dt);
      f.unride = (p) => { f.rider = null; getOff(game, p); };
      return f;
    });
    // the slide, measured out once
    this.path = slidePath(H(...slideEnd()) - F, 140).map(([a, y, b]) => at(a, y, b));
    this.len = [0]; for (let k = 1; k < this.path.length; k++) this.len.push(this.len[k - 1] + Math.hypot(...[0, 1, 2].map((i) => this.path[k][i] - this.path[k - 1][i])));
    this.slides = [0, 1, 2, 3, 4].map(() => {
      const s = { rider: null, d: 0, v: 0 };
      s.carry = (p, dt) => this.glide(s, p, dt);
      s.unride = (p) => { s.rider = null; getOff(game, p); };
      return s;
    });
    this.entry = at(SLIDE.entry[0], 0, SLIDE.entry[1] + 0.6);
    this.seats = this.makeSeats(); for (const s of this.seats) s.g = game;
  }

  makeSeats() {
    const out = [];
    for (const q of SOFAS) for (const off of [-0.6, 0.6]) {
      const up = [q.x + off, 0, q.z + q.face * 1.05];
      out.push(new Seat(q.x + off, 0.66, q.z + q.face * 0.1, q.face > 0 ? 0 : Math.PI, up, up, [5, 1.3, -0.26], 'sofa'));
    }
    for (const s of [-1, 1]) {
      const z = BUNK.z - 0.3, yaw = s > 0 ? -Math.PI / 2 : Math.PI / 2, floor = [s * 5.4, 0, z];
      out.push(new Seat(s * BUNK.x, BUNK.low + 0.1, z, yaw, floor, floor, [4.6, 1.2, -0.22], 'bunk'));
      out.push(new Seat(s * BUNK.x, BUNK.high + 0.1, z, yaw, [s * BUNK.x, BUNK.high, z], floor, [4.6, 1.3, -0.3], 'bunk'));
    }
    out.push(new Seat(0, 0.45, PIT.z, 0, [0, 0, PIT.z], [0, 0, PIT.z + 3.3], [5.5, 1.4, -0.4], 'bunk'));
    for (const [x, z] of STOOLS) out.push(new Seat(x, 0.5, z, Math.atan2(-x, TABLE.z - z), [x * 1.3, 0, TABLE.z + (z - TABLE.z) * 1.3], [x * 1.45, 0, TABLE.z + (z - TABLE.z) * 1.45], [5, 1.5, -0.4], 'stool'));
    return out;
  }

  build(G) {
    G.setMesh('airOuter', buildOuter()); G.setMesh('airLamps', buildLamps()); G.setMesh('airInner', buildInner()); G.setMesh('airLift', buildLift());
  }

  // ------------------------------------------------------------ sounds and sparkles
  note(f, len, vol, type = 'sine', delay = 0) { const s = this.g.sound; if (s.ctx && s.ctx.state === 'running') s.tone(f, s.ctx.currentTime + delay, len, vol, { type, to: s.sfx }); }
  jingle(semis, gap = 0.09, vol = 0.1) { semis.forEach((n, k) => this.note(hz(n), 0.7, vol, 'triangle', k * gap)); }
  puff(p, col, n = 12, v = 2.4, shape = null) { this.g.burst(p[0], p[1], p[2], col, n, v, shape); }
  hearts(p, n = 8, up = 1.6) {
    for (let k = 0; k < n; k++) this.g.gfx.spawn(p[0] + (Math.random() - 0.5), p[1] + Math.random() * 0.4, p[2] + (Math.random() - 0.5), (Math.random() - 0.5) * 1.4, up + Math.random(), (Math.random() - 0.5) * 1.4,
      { size: 0.3 + Math.random() * 0.2, col: mix(RAINBOW[k % 2], C.white, 0.2), life: 2, shape: 2, add: 0.1, delay: k * 0.08 });
  }
  cheer(p) { p.emote = 'cheer'; p.emoteT = 1.3; p.dance = -1; this.g.rumble(p, 0.15, 0.4, 90); }

  // ------------------------------------------------------------ things to do
  offer(p, put) {
    if (Math.abs(p.x - SHIP.x) > 60 || Math.abs(p.z - SHIP.z) > 60) return;
    const low = p.y < F - 3;
    const spot = (a, h, b, r, icon, text, go) => { const q = at(a, h, b); put(q[0], q[1], q[2], r, { icon, text, go }); };
    if (low) {
      for (const q of this.petals) if (q.mode === 'rest' && !q.rider) put(q.low[0], q.low[1] - 0.45, q.low[2], 1.3, { icon: '🌸', text: 'Float up', go: () => this.ride(p, q) });
      put(this.pad[0], this.padY, this.pad[2], 3, { icon: '🌺', text: 'Whoosh up', go: () => this.launch(p) });
      return;
    }
    spot(SLIDE.entry[0], 0, SLIDE.entry[1] + 0.4, 1.7, '🛝', 'Slide down', () => this.slide(p));
    // the bridge
    spot(HELM.x, 0, HELM.z - 0.9, 1.6, '🧭', 'Steer', () => this.steer(p));
    BELLS.forEach((b, k) => spot(b.x, 0, b.z - 1.0, 1.1, '🔔', 'Ring', () => this.ring(p, k)));
    spot(LEVERS[0].x, 0, LEVERS[0].z - 1.0, 1.0, '🏮', 'Change colours', () => this.pull(p, 0));
    spot(LEVERS[1].x, 0, LEVERS[1].z - 1.0, 1.0, '🫧', 'Blow bubbles', () => this.pull(p, 1));
    spot(BUTTON.x + 0.2, 0, BUTTON.z - 1.0, 1.1, '🎆', 'Fireworks', () => this.fireworks(p));
    spot(HORN.x - 0.9, 0, HORN.z, 1.5, '📯', 'Blow horn', () => this.blow(p));
    // the galley
    spot(BOWL.x - 1.3, 0, BOWL.z, 1.4, '🥣', 'Stir', () => this.stir(p));
    if (this.slices.some(Boolean)) spot(TABLE.x, 0, TABLE.z, 3.3, '🍰', 'Share cake', () => this.eat(p));
    // the hall and the prow
    spot(MOSAIC.x, 0, MOSAIC.z, 1.1, '✨', 'Twirl lights', () => this.twirl(p));
    spot(0, 0, 32.4, 2.4, '👋', 'Wave', () => this.wave(p));
    // somewhere to sit
    for (const s of this.seats) {
      if (s.rider || (s.kind === 'stool' && this.slices.some(Boolean))) continue; // with cake on the table, Use shares it
      put(...s.ask, s.kind === 'bunk' ? 1.25 : 1, { icon: s.kind === 'bunk' ? '😴' : '🛋️', text: s.kind === 'bunk' ? 'Nap' : 'Sit', go: () => this.sit(p, s) });
    }
  }

  ride(p, q) {
    if (q.mode !== 'rest' || q.rider) return;
    if (!getOn(this.g, p, q, { cam: [8.5, 1.4, -0.18] })) return;
    q.rider = p; q.mode = 'up'; q.t = 0; this.jingle([0, 4, 7, 11], 0.12, 0.08); this.hearts([q.p[0], q.p[1] + 1, q.p[2]], 3);
  }
  launch(p) {
    const f = this.flights.find((q) => !q.rider); if (!f) return;
    if (!getOn(this.g, p, f, { pose: 'glide', cam: [8, 1.4, -0.12] })) return;
    f.rider = p; f.t = 0; f.from = [this.pad[0], this.padY + 0.9, this.pad[2]]; this.sprung = 1;
    this.g.fx('boing', p); this.g.rumble(p, 0.5, 0.8, 200); this.puff([this.pad[0], this.padY + 0.8, this.pad[2]], C.butter, 26, 5);
  }
  fly(f, p, dt) {
    f.t += dt; const u = clamp(f.t / LAUNCH_TIME, 0, 1), k = p.slot % 5, [ea, eb] = LAUNCH.land(k), over = ease(clamp((u - 0.55) / 0.45, 0, 1));
    const [x, , z] = at(lerp(LAUNCH.x, ea, over), 0, lerp(LAUNCH.z, eb, clamp(u * 1.2, 0, 1)));
    p.x = x; p.z = z; p.y = lerp(f.from[1], F + 0.9, 1 - (1 - u) * (1 - u)) + Math.sin(u * Math.PI) * 6.5; p.yaw = RY - Math.PI / 2; p.speed = 3;
    if (Math.random() < dt * 30) this.g.trail(p, 0);
    if (u >= 1) { f.rider = null; const to = at(ea, 0, eb); getOff(this.g, p, to[0], F + 0.6, to[2]); this.hearts([to[0], F + 1.6, to[2]], 4); }
  }
  slide(p) {
    const s = this.slides.find((q) => !q.rider); if (!s) return;
    if (!getOn(this.g, p, s, { cam: [7.2, 1.6, -0.34] })) return;
    s.rider = p; s.d = 0; s.v = 4; this.g.fx('whoosh', p);
  }
  glide(s, p, dt) {
    s.v = Math.min(15, s.v + 5 * dt); s.d += s.v * dt;
    const L = this.len, P = this.path; let k = 1; while (k < L.length - 1 && L[k] < s.d) k++;
    const u = clamp((s.d - L[k - 1]) / (L[k] - L[k - 1] || 1), 0, 1), a = P[k - 1], b = P[k];
    p.x = lerp(a[0], b[0], u); p.y = lerp(a[1], b[1], u) + 0.22; p.z = lerp(a[2], b[2], u); p.yaw = Math.atan2(b[0] - a[0], b[2] - a[2]); p.speed = s.v;
    if (Math.random() < dt * 24) this.g.gfx.spawn(p.x, p.y + 0.3, p.z, (Math.random() - 0.5) * 2, 1, (Math.random() - 0.5) * 2, { size: 0.3, col: RAINBOW[Math.floor(Math.random() * 6)], life: 1.1, shape: 4, add: 0.7 });
    if (s.d >= L[L.length - 1]) { s.rider = null; getOff(this.g, p, b[0], b[1], b[2]); this.cheer(p); this.puff([b[0], b[1] + 0.8, b[2]], C.butter, 18, 3); }
  }
  sit(p, s) {
    if (s.rider || !getOn(this.g, p, s, { cam: s.cam })) return;
    s.rider = p;
    if (s.kind === 'bunk') this.jingle([12, 9, 7, 4], 0.35, 0.06); else this.g.sound.fx('pop', 0.6, p.slot);
  }

  steer(p) {
    this.wheelV = Math.min(14, this.wheelV + 6); this.spin = Math.min(16, this.spin + 8); this.cheer(p);
    this.note(hz(-12), 1.1, 0.12, 'triangle'); this.note(hz(-5), 1.1, 0.08, 'triangle', 0.15);
    for (const c of [...PROPS_AT, TAIL_PROP]) this.puff(at(c[0], c[1], c[2] + 1), C.white, 8, 2);
    for (const q of this.g.players) if (q !== p && aboard(q.x, q.y, q.z)) this.g.rumble(q, 0.1, 0.25, 200);
  }
  ring(p, k) {
    this.swing[k] = 1; this.rang[k] = this.t; this.cheer(p);
    const f = hz([7, 11, 14][k] + 12); this.note(f, 1.8, 0.14); this.note(f * 2.76, 0.6, 0.035); this.note(f * 0.5, 1.4, 0.05);
    this.puff(at(BELLS[k].x, BELLS[k].y - 0.5, BELLS[k].z - 0.2), C.gold, 8, 1.6);
    if (this.rang.every((t) => this.t - t < 3.5)) { this.rang.fill(-99); this.party(at(0, 1, 24)); }
  }
  pull(p, k) {
    this.leverOn[k] ^= 1; this.cheer(p); this.g.sound.fx('click');
    if (k === 0) {
      this.lamp = (this.lamp + 1) % LANTERN_COLS.length; const col = LANTERN_COLS[this.lamp] || C.rose;
      this.jingle([12, 16, 19, 24], 0.08, 0.07);
      for (const z of [-19, -8, 9, 17]) for (const s of [-1, 1]) this.puff(at(s * 10.9, 2.9, z), col, 5, 1.2);
    } else { this.bubbles = 4; this.jingle([0, 7, 12, 19], 0.07, 0.06); }
  }
  blow(p) {
    this.horn = 1.4; this.cheer(p);
    for (const [n, d] of [[-5, 0], [-1, 0], [2, 0.02], [-5, 0.5], [2, 0.5], [7, 0.52]]) this.note(hz(n), d ? 0.9 : 0.35, 0.09, 'triangle', d);
    this.hearts(at(HORN.x - 0.9, 1.8, HORN.z), 10); this.hearts(at(0, 2, 35), 14, 2.6);
    for (const q of this.g.players) if (aboard(q.x, q.y, q.z)) this.g.rumble(q, 0.2, 0.3, 300);
  }
  fireworks(p) {
    this.cheer(p);
    for (let k = 0; k < 6; k++) {
      const s = k & 1 ? 1 : -1, q = at(s * (22 + Math.random() * 10), 8 + Math.random() * 16, -18 + Math.random() * 46);
      this.g.firework(q[0], q[1], q[2], RAINBOW[(k + p.slot) % 6], 0.15 + k * 0.28);
    }
  }
  /** something good happened: a tune, confetti on everyone aboard, and fireworks out over the rails */
  party(q) {
    const g = this.g; this.jingle([0, 4, 7, 12, 16, 19], 0.09, 0.1); g.flash = 0.05;
    this.hearts([q[0], q[1] + 1.2, q[2]], 14, 2.2);
    for (const p of g.players) {
      if (!aboard(p.x, p.y, p.z)) continue;
      g.burst(p.x, p.y + 1.8, p.z, p.brand.color, 16, 2.4); g.rumble(p, 0.3, 0.6, 250);
      if (p.mode === 'foot' && p.grounded && p.speed < 0.5 && p.dance < 0 && !p.ui) { p.emote = 'cheer'; p.emoteT = 1.8; }
    }
    for (let k = 0; k < 5; k++) {
      const f = at((k & 1 ? 1 : -1) * (21 + k * 2), 7 + k * 3, -16 + k * 9);
      g.firework(f[0], f[1], f[2], RAINBOW[k % 6], 0.2 + k * 0.3, k === 2 ? 0 : undefined);
    }
  }
  stir(p) {
    this.stirT = 1.4; this.cheer(p); this.g.sound.fx('pop', 0.8, p.slot);
    for (let k = 0; k < 5; k++) this.note(hz(PENTA[(k + this.stirs) % 8]), 0.2, 0.05, 'sine', k * 0.1);
    this.puff(at(BOWL.x, BOWL.y + 0.5, BOWL.z), mix(C.butter, C.white, 0.4), 9, 1.4);
    if (!this.baking && !this.slices.some(Boolean) && ++this.stirs >= 3) { this.stirs = 0; this.baking = 4.5; this.note(hz(12), 0.3, 0.1, 'triangle'); }
  }
  eat(p) {
    const k = this.slices.indexOf(true); if (k < 0) return;
    this.slices[k] = false; this.cheer(p); this.hearts([p.x, p.y + 1.6, p.z], 6); this.jingle([4, 7, 12], 0.08, 0.08);
    this.puff(at(TABLE.x, TABLE.y + 0.6, TABLE.z), C.blush, 10, 1.4);
  }
  twirl(p) {
    this.chandV = Math.min(5, this.chandV + 2.6); this.cheer(p);
    this.jingle([19, 16, 23, 28, 24], 0.1, 0.055);
    for (let k = 0; k < 36; k++) {
      const a = Math.random() * TAU, r = Math.random() * 2.4, q = at(MOSAIC.x + Math.sin(a) * r, 5.8 + Math.random() * 1.2, MOSAIC.z + Math.cos(a) * r);
      this.g.gfx.spawn(q[0], q[1], q[2], 0, -0.9 - Math.random(), 0, { size: 0.22 + Math.random() * 0.2, col: mix(RAINBOW[k % 6], C.white, 0.3), life: 3 + Math.random(), shape: k & 1 ? 4 : 3, add: 0.6, spin: 3, delay: k * 0.04 });
    }
  }
  wave(p) {
    p.emote = 'wave'; p.emoteT = 2.6; p.dance = -1; this.waved.set(p.slot, this.t); this.g.rumble(p, 0.1, 0.3, 120); this.jingle([7, 12, 16], 0.12, 0.08);
    for (let k = 0; k < 30; k++) {
      const q = at((Math.random() - 0.5) * 6, 1 + Math.random() * 2.5, 36 + Math.random() * 2), f = at((Math.random() - 0.5) * 6, 0, 46), v = [(f[0] - q[0]) * 0.35, 0.6, (f[2] - q[2]) * 0.35];
      this.g.gfx.spawn(q[0], q[1], q[2], v[0], v[1], v[2], { size: 0.3 + Math.random() * 0.3, col: k % 3 ? mix(p.brand.color, C.white, 0.3) : C.white, life: 2.6, shape: k % 3 === 0 ? 2 : 3, add: 0.2, spin: 3, delay: k * 0.04 });
    }
    const here = this.g.players.filter((q) => this.t - (this.waved.get(q.slot) ?? -99) < 5).length;
    if (here >= 2 && this.t - this.waveParty > 12) { this.waveParty = this.t; this.party(at(0, 1, 33)); }
  }

  // ------------------------------------------------------------ every frame
  update(dt) {
    const g = this.g, P = g.players; this.t += dt;
    const near = P.some((p) => Math.abs(p.x - SHIP.x) < 150 && Math.abs(p.z - SHIP.z) < 150);
    this.spin = damp(this.spin, 0, 0.3, dt); this.angle = (this.angle + dt * (2.4 + this.spin)) % TAU;
    this.wheelV = damp(this.wheelV, 0, 0.9, dt); this.wheel = (this.wheel + this.wheelV * dt) % TAU;
    this.chandV = damp(this.chandV, 0.1, 0.5, dt); this.chand = (this.chand + this.chandV * dt) % TAU;
    for (let k = 0; k < 3; k++) this.swing[k] = damp(this.swing[k], 0, 0.9, dt);
    for (let k = 0; k < 2; k++) this.lever[k] = damp(this.lever[k], this.leverOn[k] ? 0.6 : -0.6, 10, dt);
    this.horn = Math.max(0, this.horn - dt); this.stirT = Math.max(0, this.stirT - dt); this.sprung = damp(this.sprung, 0, 5, dt);
    if (this.baking && (this.baking -= dt) <= 0) {
      this.baking = 0; this.slices.fill(true); this.jingle([12, 19, 24, 28], 0.14, 0.11);
      this.puff(at(TABLE.x, TABLE.y + 0.8, TABLE.z), C.rose, 24, 2.6); this.puff(at(OVEN.x + 0.8, 0.8, OVEN.z), C.white, 14, 1.6);
    }
    if (near) { this.children(dt); this.air(dt); }
    for (const q of this.petals) this.petal(q, dt);
    for (const s of this.seats) if (s.rider && (s.rider.host !== s || !P.includes(s.rider))) s.rider = null;
    for (const s of [...this.flights, ...this.slides]) if (s.rider && (s.rider.host !== s || !P.includes(s.rider))) s.rider = null;
    this.bones();
  }

  petal(q, dt) {
    if (q.rider && (q.rider.host !== q || !this.g.players.includes(q.rider))) { q.rider = null; q.mode = 'back'; q.t = 0; q.from = [...q.p]; }
    q.t += dt;
    if (q.mode === 'up') {
      const u = clamp(q.t / LIFT_UP, 0, 1); q.p[1] = lerp(q.low[1], q.high[1], ease(u));
      q.p[0] = q.low[0]; q.p[2] = q.low[2];
      if (u >= 1) { q.mode = 'over'; q.t = 0; }
    } else if (q.mode === 'over') {
      const u = ease(clamp(q.t / LIFT_OVER, 0, 1)); q.p[0] = lerp(q.high[0], q.land[0], u); q.p[2] = lerp(q.high[2], q.land[2], u); q.p[1] = lerp(q.high[1], F + 0.55, u) + Math.sin(u * Math.PI) * 0.7;
      if (q.t >= LIFT_OVER) {
        const p = q.rider; q.rider = null; q.mode = 'back'; q.t = 0; q.from = [...q.p];
        if (p) { getOff(this.g, p, q.land[0], F + 0.6, q.land[2]); this.kid[p.slot].rest = 2; this.puff([q.land[0], F + 1.2, q.land[2]], C.blush, 14, 2.4); }
      }
    } else if (q.mode === 'back') {
      const u = clamp(q.t / LIFT_BACK, 0, 1), e = ease(u);
      // out over the rail first, then straight down
      const out = ease(clamp(u * 2.5, 0, 1)); q.p[0] = lerp(q.from[0], q.low[0], out); q.p[2] = lerp(q.from[2], q.low[2], out); q.p[1] = lerp(q.from[1], q.low[1], e) + Math.sin(Math.min(1, u * 2.5) * Math.PI) * 1.6;
      if (u >= 1) { q.mode = 'rest'; q.p = [...q.low]; }
    }
  }

  /** what happens to children by being somewhere */
  children(dt) {
    const g = this.g, onTiles = new Set(); let inHall = 0, napping = 0;
    for (const p of g.players) {
      const s = this.kid[p.slot]; s.rest = Math.max(0, s.rest - dt);
      if (p.mode === 'ride' && p.host && p.host.kind === 'bunk') { napping++; if (Math.random() < dt * 1.2) g.gfx.spawn(p.x, p.headY, p.z, 0.2, 0.55, 0, { size: 0.3, col: mix(C.lilac, C.white, 0.4), life: 2.4, shape: 4, add: 0.5 }); }
      if (p.mode !== 'foot' || p.comet || p.ui) { s.fall = 0; s.still = 0; continue; }
      const [a, h, b] = toShip(p.x, p.y, p.z), still = p.grounded && p.speed < 0.4 && Math.hypot(p.pad.x, p.pad.y) < 0.15 && p.dance < 0 && !p.emote;
      // standing quietly on a petal, the flower or the slide's start is enough
      let want = null;
      if (still && !s.rest) {
        if (p.y < F - 20) {
          const petal = this.petals.find((q) => q.mode === 'rest' && !q.rider && Math.hypot(p.x - q.low[0], p.z - q.low[2]) < 0.8);
          if (petal) want = () => this.ride(p, petal);
          else if (Math.hypot(p.x - this.pad[0], p.z - this.pad[2]) < 1.2) want = () => this.launch(p);
        } else if (Math.abs(a - SLIDE.entry[0]) < 1.1 && b < SLIDE.entry[1] + 0.3 && Math.abs(h) < 0.4) want = () => this.slide(p);
      }
      s.still = want ? s.still + dt : 0;
      if (want && s.still > STILL) { s.still = 0; s.rest = 1; want(); continue; }
      // the pillow pit: land in it and it throws you up again, a little less each time
      const inPit = Math.hypot(a - PIT.x, b - PIT.z) < PIT.r - 0.2 && h > -0.3 && h < 0.5;
      if (p.grounded && s.fall < -3.5 && inPit) {
        const up = Math.min(10, -s.fall * 0.92 + (s.fall < -7.5 ? 2 : 0)); p.vy = up; p.grounded = false; p.coyote = 0; p.flutter = 1; p.air = 0;
        g.fx('boing', p); g.rumble(p, 0.3, 0.5, 120);
        for (let k = 0; k < 10; k++) g.petal(p.x + (Math.random() - 0.5) * 2, p.y + 0.4, p.z + (Math.random() - 0.5) * 2, k & 1 ? C.white : p.brand.color, 1.5);
      }
      s.fall = p.grounded ? 0 : p.vy;
      // the map in the hall
      const floor = p.grounded && Math.abs(h) < 0.4;
      if (Math.abs(a) < ROOMS.hall.x && b > ROOMS.hall.z0 && b < ROOMS.hall.z1) inHall++;
      const tile = floor ? TILES.findIndex((t) => Math.hypot(a - t.x, b - t.z) < t.r) : -1;
      if (tile >= 0) {
        this.lit[tile] = this.t; onTiles.add(tile);
        if (tile !== s.tile) { this.note(hz(PENTA[tile] + 12), 0.8, 0.09, 'triangle'); const q = TILES[tile]; this.puff(at(q.x, 0.4, q.z), mix(p.brand.color, C.white, 0.2), 10, 1.8); s.seen |= 1 << tile; }
      }
      s.tile = tile;
      // walking about wakes the ship: paint the island underneath
      if (Math.hypot(p.x - s.sx, p.z - s.sz) > 0.9 && aboard(p.x, p.y, p.z)) { s.sx = p.x; s.sz = p.z; if (g.paint.stamp(p.x, p.z, 5, p.brand.color, p.slot)) g.dirtySave = true; }
    }
    const n = g.players.length;
    if (this.t - this.mapParty > 20) {
      const together = n > 1 && inHall === n && onTiles.size === n, explorer = g.players.find((p) => this.kid[p.slot].seen === (1 << TILES.length) - 1);
      if (together || explorer) { this.mapParty = this.t; if (explorer) this.kid[explorer.slot].seen = 0; this.party(at(MOSAIC.x, 1, MOSAIC.z)); }
    }
    if (napping > 1 && (this.lull -= dt) <= 0) { this.lull = 0.55; const tune = [12, 16, 19, 16, 14, 17, 21, 17]; this.step = ((this.step || 0) + 1) % 8; this.note(hz(tune[this.step]), 1.4, 0.04); }
    // ponies may trot through the cabins, but never up into the ceiling
    for (const o of g.ponies) {
      const [a, h, b] = toShip(o.x, o.y, o.z), room = roomAt(a, b);
      if (room && h > 1.9 && h < room[1].h) { o.y = F + 1.9; o.vy = Math.min(0, o.vy); }
    }
  }

  /** bubbles, batter and oven sparkles */
  air(dt) {
    const g = this.g;
    if (this.bubbles > 0) {
      this.bubbles -= dt;
      for (let k = 0; k < 2; k++) if (Math.random() < dt * 16) {
        const z = -26 + Math.random() * 56, s = Math.random() < 0.5 ? -1 : 1, q = at(s * (deckHalf(z) - 0.6), 0.6, z);
        g.gfx.spawn(q[0], q[1], q[2], -s * 0.3 * Math.random(), 1 + Math.random() * 1.2, (Math.random() - 0.5) * 0.6, { size: 0.35 + Math.random() * 0.5, col: mix([C.sky, C.lilac, C.blush, C.mint][Math.floor(Math.random() * 4)], C.white, 0.35), life: 4 + Math.random() * 2, shape: 0, add: 0.25, g: -0.1 });
      }
    }
    if (this.baking && Math.random() < dt * 9) { const q = at(OVEN.x + 0.75, 0.8, OVEN.z + (Math.random() - 0.5)); g.gfx.spawn(q[0], q[1], q[2], 0, 0.7, 0, { size: 0.24, col: C.butter, life: 1.2, shape: 4, add: 0.8 }); }
    if (this.slices.some(Boolean) && Math.random() < dt * 2) { const q = at(TABLE.x + (Math.random() - 0.5), TABLE.y + 1.1, TABLE.z + (Math.random() - 0.5)); g.gfx.spawn(q[0], q[1], q[2], 0, 0.4, 0, { size: 0.2, col: C.butter, life: 1.4, shape: 4, add: 0.8 }); }
  }

  /** where everything that moves is this frame */
  bones() {
    const g = this.g, B = g.gfx.bones, t = this.t, night = g.env?.night || 0;
    const R = PART_ROW.outer; rowTint(B, R, C.white, 0.12 + night * 0.35);
    PROPS_AT.forEach((c, k) => bone(B, R, k, at(...c), 0, RY, this.angle * (k & 1 ? -1 : 1) + k));
    bone(B, R, 4, at(...TAIL_PROP), 0, RY, this.angle * 0.7);
    FLAGS.forEach((c, k) => bone(B, R, 5 + k, at(...c), 0, RY + Math.PI * 0.75 + Math.sin(t * 2.1 + k * 1.7) * 0.22 + Math.sin(t * 5 + k) * 0.06, Math.sin(t * 3 + k) * 0.05));
    const col = LANTERN_COLS[this.lamp], L = PART_ROW.lamps;
    let c = col; if (!c) { const u = (t * 0.7) % 6, i = Math.floor(u); c = mix(RAINBOW[i], RAINBOW[(i + 1) % 6], u - i); }
    rowTint(B, L, c, 0.55 + night * 0.4 + this.horn * 0.2);
    bone(B, L, 0, at(0, 0, 0));

    const I = PART_ROW.inner; rowTint(B, I, C.white, 0.6 + night * 0.35);
    bone(B, I, BONE.wheel, at(HELM.x, HELM.y, HELM.z), 0, RY, this.wheel);
    BELLS.forEach((b, k) => bone(B, I, BONE.bell + k, at(b.x, b.y + 0.62, b.z), 0, RY, Math.sin(t * 9 + k) * 0.55 * this.swing[k], b.s));
    LEVERS.forEach((l, k) => bone(B, I, BONE.lever + k, at(l.x, 1.07, l.z), this.lever[k], RY, 0));
    bone(B, I, BONE.chandelier, at(MOSAIC.x, ROOMS.hall.h - 1.5, MOSAIC.z), 0, RY + this.chand, 0);
    const s = this.stirT > 0 ? t * 9 : 0.6;
    bone(B, I, BONE.spoon, at(BOWL.x + Math.sin(s) * 0.16, BOWL.y + 0.24, BOWL.z + Math.cos(s) * 0.16), 0, RY + s - Math.PI / 2, 0);
    const cake = this.slices.some(Boolean);
    bone(B, I, BONE.plate, at(TABLE.x, TABLE.y, TABLE.z), 0, RY, 0, cake ? 1 : 0.001);
    this.slices.forEach((on, k) => bone(B, I, BONE.slice + k, at(TABLE.x, TABLE.y, TABLE.z), 0, RY, 0, on ? 1 : 0.001));
    bone(B, I, BONE.oven, at(OVEN.x + 0.635, 0.5, OVEN.z), 0, RY, 0, this.baking ? 0.9 + Math.sin(t * 8) * 0.08 : 0.001);
    TILES.forEach((q, k) => {
      const glow = clamp(1.6 - (t - this.lit[k]), 0, 1);
      bone(B, I, BONE.tile + k, at(q.x, 0.075 + 0.004 * k, q.z), 0, RY + t * 1.2, 0, glow > 0 ? 0.6 + 0.4 * glow : 0.001);
    });
    const V = PART_ROW.lift; rowTint(B, V, C.white, 0.35 + night * 0.4);
    this.petals.forEach((q) => bone(B, V, q.k, [q.p[0], q.p[1] + (q.mode === 'rest' ? Math.sin(t * 1.8 + q.k) * 0.05 : 0), q.p[2]], 0, q.k + (q.mode === 'rest' ? Math.sin(t * 0.5 + q.k) * 0.15 : t * 1.3), 0));
    bone(B, V, 5, [this.pad[0], this.padY + 0.62 + this.sprung * 1.6, this.pad[2]], 0, t * 0.6, 0, 1 + Math.sin(t * 2.4) * 0.03);
  }

  draw(D, blob) {
    D.push(
      { mesh: 'airOuter', rows: [PART_ROW.outer], spots: [this.centre], r: 48, far: 900 },
      { mesh: 'airLamps', rows: [PART_ROW.lamps], spots: [this.centre], r: 48, far: 420 },
      { mesh: 'airInner', rows: [PART_ROW.inner], spots: [at(0, 3, 6)], r: 30, far: 75 },
      { mesh: 'airLift', rows: [PART_ROW.lift], spots: [at(1, -12, 6)], r: 46, far: 320 },
    );
    for (const q of this.petals) if (q.mode !== 'rest') blob(q.p[0], q.p[1], q.p[2], 0.9, 0.35);
  }
}
