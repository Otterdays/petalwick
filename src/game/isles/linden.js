// What happens on Lindenlight. Nothing here can be lost or broken, and nothing is timed against a child.
//
//  * Five chiming bells: ring them, together if you like. Three different ones bring the clock's little figures out.
//  * Gondolas: hop in at a landing and go round the miller's island, under both bridges. Five can ride in one.
//  * The bakery: knead dough, bake it in the big oven, take a pretzel and share it with a friend.
//  * Lantern Hill: light a paper lantern in your colour and watch it float away.
//  * Small joys: the maypole, the market stalls and the mill.
import { aff, clamp, damp, TAU } from '../../core/math.js';
import { C, mix, hex } from '../../brand.js';
import { BONE0, ROW_W } from '../../gfx/layout.js';
import { getOn, getOff } from '../rides.js';
import ISLE, { loopPoint, canalAt, LOOP } from '../../world/isles/linden-land.js';
import { AT, DOCKS } from '../../world/isles/linden.js';
import { TOWER } from '../../world/isles/linden-town.js';
import { BAKERY, WHEEL_AT } from '../../world/isles/linden-shops.js';
import { JETTY } from '../../world/isles/linden-street.js';
import { buildClock, buildBoats, buildLanterns, buildOdds, CLOCK_BONE, ODD_BONE, CARRY, OVEN, LANTERNS, FIGURES, SEATS_IN_BOAT } from './linden-rigs.js';

export const ROWS = [106, 107, 108, 109]; // bone rows of this isle
const [CLOCK, BOATS, SKYL, ODDS] = ROWS;

const PENTA = [0, 2, 4, 7, 9], hz = (semi) => 261.63 * Math.pow(2, semi / 12);
const TUNE = [12, 16, 19, 16, 21, 19, 16, 12, 14, 17, 21, 17, 23, 21, 19, null, 19, 24, 23, 19, 21, 17, 14, 17, 16, 19, 16, 14, 12, null, 12, 24]; // the clock's own waltz
const SHOW_LEN = 13, SPEED = 3.0, PAUSE = 4.5, FIRST_WAIT = 3.5, BAKE = 4, KEEP = 45, FLOAT = 34;
const CHIME_TOGETHER = 1.2, CHIME_ROUND = 7;

const bone = (out, row, b, x, y, z, yaw = 0, roll = 0, s = 1, pitch = 0) => aff(out, row * ROW_W * 4 + (BONE0 + b * 3) * 4, x, y, z, pitch, yaw, roll, s);
const rowTint = (out, row, glow) => { const o = row * ROW_W * 4; out[o] = out[o + 1] = out[o + 2] = 1; out[o + 3] = glow; out[o + 4] = 0; };
const GONE = 0.001;

export class Linden {
  constructor(game) {
    this.g = game; const W = game.world, at = ([x, z]) => [ISLE.x + x, ISLE.z + z];
    const spot = (p) => { const [x, z] = at(p); return [x, W.height(x, z), z]; };
    this.t = 0;
    this.clock = spot(AT.clock); this.mill = spot(AT.mill); this.may = spot(AT.maypole); this.stand = spot(AT.lanterns); this.bakery = spot(AT.bakery);
    this.bells = AT.bells.map((p, k) => ({ at: spot(p), k, swing: 0, rang: -99, by: -1 }));
    this.show = -1; this.shows = 0; this.note_ = 0; this.great = 0;
    // boats: [local loop distance, moored at which landing]
    this.boats = DOCKS.map((d, k) => ({ host: this, k, s: d.s, dock: k, to: k, moored: true, wait: 0, v: 0, off: 1.5, seats: SEATS_IN_BOAT.map(() => null), x: 0, y: 0, z: 0, yaw: 0, trips: 0 }));
    for (const b of this.boats) { b.carry = (p) => this.seat(b, p); b.unride = (p) => this.hopOff(b, p); this.place(b); }
    this.call = 0;
    this.hands = new Map(); this.oven = []; this.baked = 0;
    this.lanterns = Array.from({ length: LANTERNS }, () => ({ on: false, t: 0, x: 0, y: 0, z: 0, seed: 0, by: -1 }));
    this.lit = new Map(); this.litAll = 0; this.released = 0;
    this.mayA = 0; this.mayV = 0.2; this.mayBoost = 0; this.wheelA = 0; this.wheelBoost = 0; this.topA = 0; this.topV = 0; this.mayParty = 0;
    this.busy = false;
  }
  build(G) { for (const [name, f] of [['lindenclockwork', buildClock], ['lindenboats', buildBoats], ['lindenfloat', buildLanterns], ['lindenodds', buildOdds]]) { G.setMesh(name, f(1)); G.setMesh(name + 'L', f(0.5)); } }

  // ------------------------------------------------------------ shared
  note(f, len, vol, type = 'sine', delay = 0) { const s = this.g.sound; if (s.ctx && s.ctx.state === 'running') s.tone(f, s.ctx.currentTime + delay, len, vol, { type, to: s.sfx }); }
  sparks(x, y, z, col, n = 10, v = 2, shape = 4) {
    for (let k = 0; k < n; k++) { const a = (k / n) * TAU; this.g.gfx.spawn(x, y, z, Math.cos(a) * v, 0.8 + Math.random() * v * 0.6, Math.sin(a) * v, { size: 0.24, col: mix(col, C.white, Math.random() * 0.4), life: 1.1, shape, g: 2.5, spin: 3, add: 0.35 }); }
  }
  cheer(p, t = 1.2) { if (p.mode === 'foot' && p.grounded && p.speed < 1 && !p.ui) { p.emote = 'cheer'; p.emoteT = t; p.dance = -1; } }

  // ------------------------------------------------------------ what a child can do
  offer(p, put) {
    const g = this.g;
    for (const b of this.bells) put(b.at[0], b.at[1] + 0.15, b.at[2], 1.5, { icon: '🔔', text: 'Ring the bell', go: () => this.ring(b.k, p) });
    if (this.show < 0) put(this.clock[0], this.clock[1] + 0.45, this.clock[2] + 4.5, 2.6, { icon: '🕰️', text: 'Call the figures', go: () => this.startShow(p) });
    for (const b of this.boats) {
      if (!b.moored || b.seats.every(Boolean)) continue;
      const d = DOCKS[b.dock];
      put(ISLE.x + d.deck[0], JETTY.deck, ISLE.z + d.deck[1], 3.4, { icon: '🛶', text: 'Hop in', go: () => this.board(b, p) });
    }
    this.offerBakery(p, put);
    const stalls = [
      { icon: '🌸', text: 'Smell the flowers', go: () => this.smell(p) }, { icon: '🥨', text: 'Try a pretzel', go: () => this.give(p, 'pretzel') },
      { icon: '🪀', text: 'Spin the top', go: () => { this.topV = 22; g.fx('flutter', p); g.hearts(p); } }, { icon: '🏮', text: 'Float a lantern', go: () => this.light(p, p.x, p.footY + 1.4, p.z) },
    ];
    AT.stalls.forEach(([x, z, ry], k) => {
      if (k === 1 && this.hands.has(p)) return;
      const wx = ISLE.x + x + Math.sin(ry) * 1.3, wz = ISLE.z + z + Math.cos(ry) * 1.3;
      put(wx, g.world.height(wx, wz), wz, 1.6, stalls[k]);
    });
    put(this.stand[0], this.stand[1] + 0.3, this.stand[2], 2.8, { icon: '🏮', text: 'Light a lantern', go: () => this.light(p, p.x, p.footY + 1.4, p.z) });
    put(this.may[0], this.may[1] + 0.3, this.may[2], 2.3, { icon: '🎀', text: 'Spin the ribbons', go: () => { this.mayBoost = 6; g.fx('flutter', p); this.sparks(this.may[0], this.may[1] + 8, this.may[2], p.brand.color, 14, 3); } });
    put(this.mill[0], this.mill[1], this.mill[2] + 3.9, 2.0, { icon: '🌾', text: 'Turn the mill', go: () => this.grind(p) });
  }
  smell(p) { const g = this.g; g.hearts(p); g.fx('pop', p); for (let k = 0; k < 18; k++) g.petal(p.x + (Math.random() - 0.5) * 1.6, p.footY + 1 + Math.random(), p.z + (Math.random() - 0.5) * 1.6, [C.rose, C.butter, C.lilac, C.peach][k % 4]); this.note(hz(19), 0.5, 0.08); this.note(hz(24), 0.6, 0.07, 'sine', 0.12); }
  grind(p) {
    const g = this.g; this.wheelBoost = 7; g.fx('whoosh', p); g.rumble(p, 0.2, 0.3, 200);
    for (let k = 0; k < 24; k++) g.gfx.spawn(this.mill[0] + (Math.random() - 0.5) * 3, this.mill[1] + 2 + Math.random(), this.mill[2] + 3.2, (Math.random() - 0.5) * 2, 0.6 + Math.random(), 0.5 + Math.random(), { size: 0.5, col: hex('#FFF3DD'), life: 1.6, shape: 0, g: 0.4, add: 0.1 });
    [0, 4, 7, 4, 7, 12].forEach((n, k) => this.note(hz(n), 0.3, 0.07, 'triangle', k * 0.14));
  }

  // ------------------------------------------------------------ the bells and the clock
  ring(k, p) {
    const g = this.g, b = this.bells[k], now = this.t;
    b.swing = 1; b.rang = now; b.by = p.slot;
    const f = hz(PENTA[k] + 12); this.note(f, 2.2, 0.16); this.note(f * 2.76, 0.6, 0.035); this.note(f * 0.5, 1.6, 0.05, 'triangle');
    g.rumble(p, 0.1, 0.35, 90); this.sparks(b.at[0], b.at[1] + 2.1, b.at[2], p.brand.color, 8, 1.6, 6);
    const friends = this.bells.filter((o) => o !== b && now - o.rang < CHIME_TOGETHER && o.by !== p.slot);
    if (friends.length) { // two children at once: a chord and hearts
      for (const o of friends) { this.note(hz(PENTA[o.k] + 24), 1.4, 0.06, 'triangle', 0.05); this.sparks(o.at[0], o.at[1] + 2.4, o.at[2], p.brand.color, 8, 2, 2); }
      this.sparks(b.at[0], b.at[1] + 2.4, b.at[2], g.players.find((q) => q.slot === friends[0].by)?.brand.color || C.rose, 8, 2, 2);
    }
    if (this.show < 0 && this.bells.filter((o) => now - o.rang < CHIME_ROUND).length >= 3) this.startShow(p);
  }
  startShow(p) {
    if (this.show >= 0) return;
    this.show = 0; this.shows++; this.note_ = 0; this.great = 1; for (const b of this.bells) b.rang = -99;
    const [x, y, z] = this.clock; this.note(hz(-5), 3, 0.16); this.note(hz(7), 2.4, 0.08);
    this.g.burst(x, y + TOWER.bellY, z + 3.2, C.gold, 24, 4); this.g.rumble(p, 0.3, 0.5, 250);
  }
  clockwork(dt, B) {
    const g = this.g, [x, y, z] = this.clock, fy = y + TOWER.faceY, t = this.show;
    rowTint(B, CLOCK, 0.15 + (g.env?.night || 0) * 0.5);
    const d = (((g.day - 0.25) % 1) + 1) % 1;
    bone(B, CLOCK, CLOCK_BONE.hour, x, fy, z + TOWER.faceZ + 0.1, 0, -((d * 2) % 1) * TAU);
    bone(B, CLOCK, CLOCK_BONE.minute, x, fy, z + TOWER.faceZ + 0.1, 0, -((d * 24) % 1) * TAU);
    if (t >= 0) {
      this.show += dt;
      if (this.show > 1 && this.show < SHOW_LEN - 2) { // the music box
        const n = Math.floor((this.show - 1) / 0.31);
        if (n !== this.note_) { this.note_ = n; const s = TUNE[n % TUNE.length]; if (s !== null) { this.note(hz(s), 0.8, 0.09, 'sine'); this.note(hz(s + 12), 0.35, 0.03, 'triangle'); } if (n % 4 === 0) { g.gfx.spawn(x + (Math.random() - 0.5) * 6, y + TOWER.balconyY + 2.5, z + 4.4, 0, 1, 0.3, { size: 0.45, col: [C.rose, C.butter, C.sky, C.lilac][(n >> 2) % 4], life: 2.2, shape: 6, add: 0.4 }); } }
      }
      if (this.show >= SHOW_LEN) { this.show = -1; this.g.acts.party(x, y, z + 9); }
    }
    const open = t < 0 ? 0 : clamp(Math.min(t, SHOW_LEN - t) / 0.9, 0, 1), dz = TOWER.trackZ, dx = TOWER.doorX;
    bone(B, CLOCK, CLOCK_BONE.doorL, x - dx - 0.48, y + TOWER.balconyY, z + 3.06, -open * 1.9);
    bone(B, CLOCK, CLOCK_BONE.doorR, x + dx + 0.48, y + TOWER.balconyY, z + 3.06, open * 1.9);
    const step = dz - 2.75, len = step * 2 + dx * 2, walk = t < 0 ? -1 : (t - 0.9) * (len + (FIGURES - 1) * 1.15) / (SHOW_LEN - 2.2);
    for (let i = 0; i < FIGURES; i++) {
      const u = walk - i * 1.15;
      let fx = 0, fz = 0, yaw = 0, s = 1;
      if (t < 0 || u <= 0 || u >= len) s = GONE;
      else if (u < step) { fx = -dx; fz = 2.75 + u; }
      else if (u < step + dx * 2) {
        fx = -dx + (u - step); fz = dz;
        const mid = clamp(1 - Math.abs(fx) / 0.9, 0, 1); // each stops to twirl in the middle of the balcony
        yaw = mid > 0 ? mid * TAU : Math.sin(t * 6 + i) * 0.35;
      } else { fx = dx; fz = dz - (u - step - dx * 2); yaw = Math.PI; }
      bone(B, CLOCK, CLOCK_BONE.figures + i, x + fx, y + TOWER.balconyY + 0.02 + (s === 1 ? Math.abs(Math.sin(u * 7)) * 0.07 : 0), z + fz, yaw, 0, s);
    }
    this.great = damp(this.great, 0, 0.3, dt);
    bone(B, CLOCK, CLOCK_BONE.bell, x, y + TOWER.bellY + 1.45, z + 2.95, 0, Math.sin(this.t * 3.6) * (0.03 + this.great * 0.55));
    for (const b of this.bells) {
      b.swing = damp(b.swing, 0, 0.9, dt);
      bone(B, CLOCK, CLOCK_BONE.pads + b.k, b.at[0], b.at[1] + 2.34, b.at[2] + 0.14, 0, Math.sin(this.t * 7 + b.k) * (0.04 + b.swing * 0.7));
    }
  }

  // ------------------------------------------------------------ the boats
  place(b) {
    const [lx, lz, yaw, nx, nz] = loopPoint(b.s);
    b.x = ISLE.x + lx + nx * b.off; b.z = ISLE.z + lz + nz * b.off; b.yaw = yaw; b.y = 0.03 + Math.sin(this.t * 1.8 + b.k * 2) * 0.035;
  }
  board(b, p) {
    const k = b.seats.findIndex((q) => !q); if (k < 0 || !getOn(this.g, p, b, { pose: 'sit', cam: [9.5, 1.7, -0.3] })) return;
    b.seats[k] = p; if (b.moored) b.wait = 0; // a moment more for friends to climb in
    this.note(hz(7 + k * 2), 0.4, 0.1, 'triangle'); this.seat(b, p);
  }
  seat(b, p) {
    const k = b.seats.indexOf(p); if (k < 0) { getOff(this.g, p); return; }
    const [sx, sz] = SEATS_IN_BOAT[k], c = Math.cos(b.yaw), s = Math.sin(b.yaw);
    p.x = b.x + sx * c + sz * s; p.z = b.z - sx * s + sz * c; p.y = b.y + 0.55; p.yaw = b.yaw; p.speed = b.v;
  }
  /** set the child on dry ground beside the boat */
  hopOff(b, p) {
    const k = b.seats.indexOf(p); if (k >= 0) b.seats[k] = null;
    const g = this.g, W = g.world;
    if (b.moored) { const d = DOCKS[b.dock]; getOff(g, p, ISLE.x + d.deck[0] + (k - 2) * 0.35 * -d.nz, JETTY.deck + 0.05, ISLE.z + d.deck[1] + (k - 2) * 0.35 * d.nx); return; }
    const [lx, lz, , nx, nz] = loopPoint(b.s);
    let x = lx, z = lz;
    for (const reach of [6.4, -6.4, 7.6, -7.6, 9]) { // the outer bank first, then the miller's island
      x = lx + nx * reach; z = lz + nz * reach;
      if (canalAt(x, z)[0] > 4.6 && W.height(ISLE.x + x, ISLE.z + z) > 1) break;
    }
    x += ISLE.x; z += ISLE.z;
    getOff(g, p, x, W.surface(x, z, W.height(x, z) + 2) + 0.05, z);
  }
  sail(dt) {
    const g = this.g, L = LOOP.len;
    for (const b of this.boats) {
      for (let k = 0; k < b.seats.length; k++) { const p = b.seats[k]; if (p && (p.host !== b || !g.players.includes(p))) b.seats[k] = null; }
      const riders = b.seats.some(Boolean), other = this.boats[1 - b.k];
      let v = 0;
      if (b.moored) {
        if (riders) { b.wait += dt; if (b.wait > (b.trips ? PAUSE : FIRST_WAIT)) this.cast(b, 1 - b.dock); } else b.wait = 0;
      } else {
        const gap = ((other.s - b.s) % L + L) % L;
        const left = ((DOCKS[b.to].s - b.s) % L + L) % L;
        v = SPEED * clamp(left / 4, 0.25, 1) * (!other.moored && gap < 9 ? 0 : 1);
        if (left <= v * dt + 0.02 || left > L - 0.5) {
          b.s = DOCKS[b.to].s; v = 0;
          if (other.moored && other.dock === b.to) this.cast(b, 1 - b.to); // that landing is taken: on to the next
          else { b.moored = true; b.dock = b.to; b.wait = 0; b.trips++; if (riders) { this.note(hz(12), 0.6, 0.08); this.note(hz(19), 0.8, 0.06, 'sine', 0.15); } }
        } else b.s = (b.s + v * dt) % L;
      }
      b.v = damp(b.v, v, 3, dt); b.off = damp(b.off, b.moored ? 1.5 : -0.6, b.moored ? 2 : 1.2, dt);
      this.place(b);
      if (b.v > 0.6 && Math.random() < dt * 9) g.gfx.spawn(b.x - Math.sin(b.yaw) * 3, 0.06, b.z - Math.cos(b.yaw) * 3, (Math.random() - 0.5) * 1.2, 0.3, (Math.random() - 0.5) * 1.2, { size: 0.45, col: C.white, life: 1.1, shape: 15, g: 0.5, add: 0.1 });
      if (riders && !b.moored && Math.random() < dt * 1.3) g.gfx.spawn(b.x, b.y + 2.4, b.z, (Math.random() - 0.5), 0.6, (Math.random() - 0.5), { size: 0.3, col: b.seats.find(Boolean).brand.color, life: 1.8, shape: 6, add: 0.3 });
    }
    // a child waiting at an empty landing: the resting boat comes to fetch them
    let want = -1;
    DOCKS.forEach((d, k) => {
      if (this.boats.some((b) => (b.moored && b.dock === k) || (!b.moored && b.to === k))) return;
      if (g.players.some((p) => p.mode === 'foot' && Math.hypot(p.x - ISLE.x - d.deck[0], p.z - ISLE.z - d.deck[1]) < 3)) want = k;
    });
    this.call = want < 0 ? 0 : this.call + dt;
    if (this.call > 1) { const b = this.boats.find((q) => q.moored && !q.seats.some(Boolean)); if (b) this.cast(b, want); this.call = 0; }
  }
  cast(b, to) {
    b.moored = false; b.to = to; b.wait = 0;
    if (b.seats.some(Boolean)) { this.note(hz(4), 0.5, 0.09, 'triangle'); this.note(hz(11), 0.7, 0.07, 'triangle', 0.18); }
  }

  // ------------------------------------------------------------ the bakery
  /** a point in the bakery's own space (it faces the square) */
  inBakery(a, b, up = 0) { return [this.bakery[0] - b, this.bakery[1] + up, this.bakery[2] + a]; }
  offerBakery(p, put) {
    const has = this.hands.get(p), T = this.inBakery(BAKERY.table[0] + 0.25, BAKERY.table[1], BAKERY.floor), O = this.inBakery(BAKERY.oven[0], BAKERY.oven[1] + 0.3, BAKERY.floor);
    if (!has) put(T[0], T[1], T[2], 1.9, { icon: '🥖', text: 'Knead dough', go: () => this.knead(p) });
    if (has?.kind === 'dough' && this.oven.length < OVEN) put(O[0], O[1], O[2], 2.1, { icon: '🔥', text: 'Bake it', go: () => this.bake(p) });
    else if (!has && this.oven.some((q) => q.t >= BAKE)) put(O[0], O[1], O[2], 2.1, { icon: '🥨', text: 'Take a pretzel', go: () => this.take(p) });
    if (has?.kind === 'pretzel') for (const q of this.g.players) if (q !== p && !this.hands.has(q) && q.mode === 'foot') {
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d < 2.6 && Math.abs(q.y - p.y) < 1.5) put((p.x + q.x) / 2, p.y, (p.z + q.z) / 2, 1.5, { icon: '🤝', text: 'Share pretzel', go: () => this.share(p, q) });
    }
  }
  give(p, kind) {
    const g = this.g; this.hands.set(p, { kind, t: 0 }); g.fx('pop', p); g.rumble(p, 0.1, 0.4, 90);
    this.sparks(p.x, p.footY + 1.2, p.z, kind === 'dough' ? C.cream : C.butter, 7, 1.2, 0);
  }
  knead(p) { this.give(p, 'dough'); p.squash = 0.5; this.note(hz(-5), 0.15, 0.12); this.note(hz(-1), 0.15, 0.12, 'sine', 0.18); this.cheer(p, 0.8); }
  bake(p) {
    if (this.hands.get(p)?.kind !== 'dough') return;
    this.hands.delete(p); this.oven.push({ t: 0, by: p }); this.g.fx('whoosh', p); this.g.rumble(p, 0.15, 0.4, 120);
    const [x, y, z] = this.inBakery(0, -1.9, 1.2); this.sparks(x, y, z, C.peach, 12, 1.8);
    if (this.oven.filter((q) => q.t < BAKE).length >= 2 && new Set(this.oven.map((q) => q.by)).size >= 2) { this.g.acts.party(this.bakery[0] - 7, this.bakery[1], this.bakery[2]); } // baking together
  }
  take(p) {
    const k = this.oven.findIndex((q) => q.t >= BAKE); if (k < 0 || this.hands.has(p)) return;
    this.oven.splice(k, 1); this.baked++; this.give(p, 'pretzel'); this.cheer(p);
  }
  share(p, q) {
    if (this.hands.get(p)?.kind !== 'pretzel' || this.hands.has(q)) return;
    this.hands.get(p).t = 0; this.give(q, 'pretzel'); this.g.hearts(p); this.g.hearts(q); this.cheer(p); this.cheer(q);
    this.note(hz(12), 0.4, 0.1, 'triangle'); this.note(hz(16), 0.4, 0.1, 'triangle', 0.1); this.note(hz(19), 0.6, 0.1, 'triangle', 0.2);
  }
  baking(dt, B) {
    const g = this.g;
    for (const [p, h] of this.hands) {
      if (!g.players.includes(p)) { this.hands.delete(p); continue; }
      if (h.kind === 'pretzel' && (h.t += dt) > KEEP) { this.hands.delete(p); g.hearts(p); this.note(hz(2), 0.1, 0.1); this.note(hz(6), 0.1, 0.1, 'sine', 0.14); } // nom
    }
    for (let k = 0; k < CARRY; k++) { bone(B, ODDS, ODD_BONE.pretzel + k, 0, -50, 0, 0, 0, GONE); bone(B, ODDS, ODD_BONE.dough + k, 0, -50, 0, 0, 0, GONE); }
    for (const [p, h] of this.hands) {
      if (p.slot >= CARRY) continue;
      const x = p.x + Math.sin(p.yaw) * 0.45, z = p.z + Math.cos(p.yaw) * 0.45, y = p.footY + 1.02 + Math.sin(this.t * 4 + p.slot) * 0.025;
      bone(B, ODDS, (h.kind === 'dough' ? ODD_BONE.dough : ODD_BONE.pretzel) + p.slot, x, y, z, p.yaw);
    }
    for (let k = 0; k < OVEN; k++) {
      const q = this.oven[k], a = -1.2 + k * 0.6, [x, y, z] = this.inBakery(a, -2.18, BAKERY.floor + 0.98);
      let s = GONE;
      if (q) {
        const was = q.t; q.t += dt; s = q.t < BAKE ? 0.35 + 0.45 * (q.t / BAKE) : 1;
        if (was < BAKE && q.t >= BAKE) { this.note(hz(24), 1.2, 0.13); this.note(hz(31), 1.4, 0.08, 'sine', 0.08); this.sparks(x, y + 0.3, z, C.butter, 10, 1.2); }
        if (q.t < BAKE && Math.random() < dt * 8) g.gfx.spawn(x, y + 0.2, z, -0.2, 0.9, (Math.random() - 0.5) * 0.4, { size: 0.3, col: C.peach, life: 0.8, shape: 0, add: 0.6 });
      }
      bone(B, ODDS, ODD_BONE.oven + k, x, y, z, -Math.PI / 2, 0, s);
    }
  }

  // ------------------------------------------------------------ the floating lanterns
  light(p, x, y, z) {
    const g = this.g, own = p.slot % 5;
    let q = this.lanterns.find((o, k) => !o.on && k % 5 === own) || this.lanterns.find((o) => !o.on);
    if (!q) q = this.lanterns.reduce((a, b) => (b.t > a.t ? b : a));
    Object.assign(q, { on: true, t: 0, x: x + Math.sin(p.yaw) * 0.6, y, z: z + Math.cos(p.yaw) * 0.6, seed: (this.released++ * 2.39996) % TAU, by: p.slot });
    this.note(hz(PENTA[p.slot % 5] + 12), 1.6, 0.1); this.note(hz(PENTA[p.slot % 5] + 19), 1.8, 0.06, 'sine', 0.2);
    g.rumble(p, 0.05, 0.3, 120); this.sparks(q.x, q.y, q.z, p.brand.color, 8, 1); this.cheer(p, 1);
    this.lit.set(p.slot, this.t);
    const together = g.players.length > 1 && g.players.every((o) => this.t - (this.lit.get(o.slot) ?? -99) < 9);
    const many = this.lanterns.filter((o) => o.on && o.t < 14).length;
    if ((together || many >= 8) && this.t > this.litAll) { this.litAll = this.t + 25; g.acts.party(this.stand[0], this.stand[1] + 6, this.stand[2]); }
  }
  float(dt, B) {
    let any = false;
    rowTint(B, SKYL, 0.55 + (this.g.env?.night || 0) * 0.45);
    for (let k = 0; k < LANTERNS; k++) {
      const q = this.lanterns[k];
      if (q.on) {
        q.t += dt; const rise = 1 + Math.min(q.t, 6) * 0.22;
        q.y += rise * dt; q.x += (Math.sin(q.seed) * 0.35 + Math.sin(this.t * 0.7 + q.seed * 3) * 0.3) * dt; q.z += (Math.cos(q.seed) * 0.35 + Math.cos(this.t * 0.6 + q.seed * 2) * 0.3) * dt;
        if (q.t > FLOAT) q.on = false;
        else {
          any = true;
          if (Math.random() < dt * 2.5) this.g.gfx.spawn(q.x, q.y - 0.1, q.z, 0, 0.3, 0, { size: 1.5, col: hex('#FFC46A'), life: 0.6, shape: 0, add: 1 });
        }
      }
      const s = q.on ? clamp(Math.min(q.t * 3, (FLOAT - q.t) / 4), GONE, 1) * 0.92 : GONE;
      bone(B, SKYL, k, q.on ? q.x : 0, q.on ? q.y : -50, q.on ? q.z : 0, q.seed, Math.sin(this.t * 1.3 + q.seed) * 0.12, s);
    }
    this.floating = any;
  }

  // ------------------------------------------------------------ every frame
  update(dt, busy) {
    this.busy = busy;
    const g = this.g;
    if (!busy) { // the isle sleeps; a boat left mid-canal finds its landing by itself
      for (const b of this.boats) if (!b.moored && !b.seats.some(Boolean)) for (const o of this.boats) { o.dock = o.to = o.k; o.s = DOCKS[o.k].s; o.moored = true; o.off = 1.5; this.place(o); }
      if (this.hands.size) this.hands.clear();
      return;
    }
    this.t += dt;
    const B = g.gfx.bones, night = g.env?.night || 0;
    this.clockwork(dt, B); this.sail(dt); this.float(dt, B); this.baking(dt, B);
    rowTint(B, BOATS, 0.3 + night * 0.7);
    for (const b of this.boats) bone(B, BOATS, b.k, b.x, b.y, b.z, b.yaw, Math.sin(this.t * 1.5 + b.k) * 0.025);

    // the mill wheel, the maypole and the top
    this.wheelBoost = Math.max(0, this.wheelBoost - dt); this.wheelA += dt * (0.35 + Math.min(1, this.wheelBoost / 3) * 1.4);
    const wx = this.mill[0] + WHEEL_AT.x, wy = this.mill[1] + WHEEL_AT.y;
    rowTint(B, ODDS, 0.2 + night * 0.6);
    bone(B, ODDS, ODD_BONE.wheel, wx, wy, this.mill[2], 0, 0, 1, this.wheelA);
    if (Math.random() < dt * (7 + this.wheelBoost * 4)) g.gfx.spawn(wx + (Math.random() - 0.5) * 1.3, 0.15, this.mill[2] - 1.6, (Math.random() - 0.5), 1.4 + Math.random(), -0.8, { size: 0.18, col: [0.85, 0.97, 1], life: 0.7, shape: 7, g: 7, add: 0.3 });
    let dancers = 0;
    for (const p of g.players) if (p.dance >= 0 && Math.hypot(p.x - this.may[0], p.z - this.may[2]) < 8) dancers++;
    this.mayBoost = Math.max(0, this.mayBoost - dt);
    this.mayV = damp(this.mayV, 0.12 + dancers * 0.55 + Math.min(1, this.mayBoost / 2) * 1.3, 1.5, dt); this.mayA += this.mayV * dt;
    bone(B, ODDS, ODD_BONE.ribbons, this.may[0], this.may[1], this.may[2], this.mayA);
    if (dancers && Math.random() < dt * dancers * 3) { const a = Math.random() * TAU; g.gfx.spawn(this.may[0] + Math.cos(a) * 3, this.may[1] + 1 + Math.random() * 3, this.may[2] + Math.sin(a) * 3, 0, 1.2, 0, { size: 0.4, col: [C.rose, C.butter, C.sky, C.lilac][Math.floor(Math.random() * 4)], life: 1.6, shape: 6, add: 0.4 }); }
    if (dancers > 1 && dancers === g.players.length && this.t > this.mayParty) { this.mayParty = this.t + 30; g.acts.party(this.may[0], this.may[1], this.may[2]); }
    this.topV = damp(this.topV, 0, 0.35, dt); this.topA += this.topV * dt;
    const [sx, sz, sr] = AT.stalls[2], c = Math.cos(sr), s = Math.sin(sr), tx = ISLE.x + sx + 0.35 * c + 0.45 * s, tz = ISLE.z + sz - 0.35 * s + 0.45 * c;
    bone(B, ODDS, ODD_BONE.top, tx, g.world.height(ISLE.x + sx, ISLE.z + sz) + 1.05, tz, this.topA, this.topV > 1 ? Math.sin(this.t * 9) * 0.12 : 0.38, 0.9);

    // chimney puffs: the baker is always at work
    if (Math.random() < dt * 1.6) { const [x, y, z] = this.inBakery(0, -2.4, 10.3); g.gfx.spawn(x, y, z, 0.35, 0.9, 0.15, { size: 0.7, col: hex('#FFF1F6'), life: 3.5, shape: 0, g: -0.05, add: 0.15 }); }
  }

  draw(D) {
    const [cx, cy, cz] = this.clock, [a, b] = this.boats;
    D.push({ mesh: 'lindenclockwork', low: 'lindenclockworkL', rows: [CLOCK], spots: [[cx, cy + 12, cz + 6]], r: 17, near: 55, far: 300 });
    D.push({ mesh: 'lindenboats', low: 'lindenboatsL', rows: [BOATS], spots: [[(a.x + b.x) / 2, 1, (a.z + b.z) / 2]], r: Math.hypot(a.x - b.x, a.z - b.z) / 2 + 5, near: 34, far: 260 });
    D.push({ mesh: 'lindenodds', low: 'lindenoddsL', rows: [ODDS], spots: [[ISLE.x, 5, ISLE.z]], r: 55, near: 75, far: 300 });
    if (this.floating) {
      let x = 0, y = 0, z = 0, n = 0, r = 0;
      for (const q of this.lanterns) if (q.on) { x += q.x; y += q.y; z += q.z; n++; }
      x /= n; y /= n; z /= n; for (const q of this.lanterns) if (q.on) r = Math.max(r, Math.hypot(q.x - x, q.y - y, q.z - z));
      D.push({ mesh: 'lindenfloat', low: 'lindenfloatL', rows: [SKYL], spots: [[x, y, z]], r: r + 1.5, near: 45, far: 500 });
    }
  }
}
