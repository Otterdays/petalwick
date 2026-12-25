// What happens on the farm. Every animal is always happy: none can be hurt, lost or hungry.
// One button or none, nothing kept score of, nothing saved, and nothing a child does spoils another's fun.
//
//  * Pet a friend for hearts. Brush a sheep into a silly coat. Share treats and everybody trots over.
//  * Dance near them and they dance too; walk off dancing and they join the parade.
//  * Ride the cow or the hay cart round the yard. Ride the giant hen wherever you steer her.
//  * Splash in the mud. Leap from the barn loft into the hay. Pick up an egg and see who is inside.
//  * Water the garden, or dance in it, and giant vegetables pop up.
import { aff, clamp, damp, dampAngle, wrapPi, TAU } from '../core/math.js';
import { C, mix, FARM } from '../brand.js';
import { BONE0, ROW_W } from '../gfx/layout.js';
import {
  buildYard, buildCoopers, YARD, COOPERS, STYLES, COW_SADDLE, HEN_SADDLE, CART_SEAT, CART_SEATS, WHEEL_R,
} from '../actors/farmfolk.js';
import {
  FARM_MID, POND, MUD, COOP, NESTS, TOWER, TIERS, GARDEN, CAN, VEG, STALL, LOOP, HAY, spotOf,
} from '../world/farm.js';

export const FARM_ROW = { yard: 57, coop: 58 };

const LIVE = 100;              // nobody this close to the farm: the animals simply stay where they are
const NOTICE = 5.5;            // animals come to see a child this close
const DANCE_HEAR = 12;         // and dance with a dancer this close
const SIT = 0.73;              // how far a sitting child's seat is above where they "are"
const COW_PACE = 2.2, CART_BACK = 3.1, ALL_ABOARD = 1.2, GIVE_WAY = 2;  // m/s, m, seconds, seconds
const HEN_PACE = 7.5, HEN_RUN = 10, HEN_LEAP = 10, HEN_GLIDE = -2, HEN_ROAM = 34, GRAV = 22;
const TREAT_TIME = 7, TREAT_REACH = 24;
const HATCH_TIME = 1.6, CHUM_STAY = 20, EGG_BACK = 8;
const GARDEN_REST = 30;        // the giant vegetables tuck themselves back after this long with nobody by
const SEAT_Y = SIT - 0.02;
const MUD_BITS = [FARM.mud, FARM.mud2], POND_BITS = [FARM.water, C.white];
// eggs, the basket and the can, then rides, count as closer than they are: a chick pottering past cannot hide them
const FIXED = 0.15, RIDE = 0.6;

const hz = (semi) => 261.63 * Math.pow(2, semi / 12);
/** [delay, pitch, length, loudness, wave, slide] */
const VOICES = {
  sheep: [[0, 430, 0.16, 0.07, 'triangle', 1.06], [0.11, 405, 0.3, 0.07, 'triangle', 0.9]],
  cow: [[0, 150, 0.35, 0.1, 'triangle', 1.15], [0.28, 172, 0.6, 0.11, 'triangle', 0.82]],
  pig: [[0, 250, 0.09, 0.05, 'square', 1.5], [0.13, 280, 0.1, 0.05, 'square', 1.4]],
  goat: [[0, 560, 0.1, 0.06, 'triangle', 1.1], [0.08, 500, 0.26, 0.06, 'triangle', 0.88]],
  bunny: [[0, 1300, 0.07, 0.04, 'sine', 1.4], [0.09, 1550, 0.07, 0.035, 'sine', 1.3]],
  hen: [[0, 700, 0.05, 0.07, 'triangle', 1.2], [0.09, 640, 0.05, 0.07, 'triangle', 1.2], [0.18, 880, 0.14, 0.08, 'triangle', 0.7]],
  bigHen: [[0, 340, 0.08, 0.1, 'triangle', 1.2], [0.14, 310, 0.08, 0.1, 'triangle', 1.2], [0.28, 440, 0.3, 0.11, 'triangle', 0.68]],
  chick: [[0, 2100, 0.06, 0.035, 'sine', 1.3], [0.1, 2400, 0.06, 0.03, 'sine', 1.2]],
  duck: [[0, 520, 0.1, 0.035, 'sawtooth', 0.75], [0.16, 470, 0.14, 0.035, 'sawtooth', 0.72]],
  frog: [[0, 210, 0.07, 0.08, 'triangle', 1.8], [0.12, 230, 0.1, 0.08, 'triangle', 1.8]],
};

/** write one bone of a farm row: position, turn, pitch, roll, size, and a squash along each of its own axes */
function bone(out, row, b, x, y, z, yaw = 0, pitch = 0, roll = 0, s = 1, sx = 1, sy = 1) {
  const o = row * ROW_W * 4 + (BONE0 + b * 3) * 4;
  aff(out, o, x, y, z, pitch, yaw, roll, s);
  if (sx === 1 && sy === 1) return;
  for (let r = 0; r < 12; r += 4) { out[o + r] *= sx; out[o + r + 1] *= sy; out[o + r + 2] *= sx; }
}
/** a part hung on an animal: (lx, ly, lz) in its own space */
function part(out, row, b, a, lx, ly, lz, pitch = 0, roll = 0, turn = 0, s = 1) {
  const c = Math.cos(a.yaw), n = Math.sin(a.yaw);
  bone(out, row, b, a.x + lx * c + lz * n, a.y + ly, a.z - lx * n + lz * c, a.yaw + turn, pitch, roll, s);
}

/** the cart's way round: a smooth closed curve through LOOP, measured in metres */
export function makeLoop(points = LOOP, cuts = 12) {
  const P = [], n = points.length;
  for (let k = 0; k < n; k++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((j) => points[(k + j + n) % n]);
    for (let i = 0; i < cuts; i++) {
      const t = i / cuts, t2 = t * t, t3 = t2 * t;
      P.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2
        + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)));
    }
  }
  const S = [0];
  for (let k = 0; k < P.length; k++) { const u = P[k], v = P[(k + 1) % P.length]; S.push(S[k] + Math.hypot(v[0] - u[0], v[1] - u[1])); }
  const length = S[P.length];
  /** the point s metres along: writes x, z and yaw into `out` */
  const at = (s, out) => {
    s = ((s % length) + length) % length;
    let lo = 0, hi = P.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (S[m] <= s) lo = m; else hi = m - 1; }
    const u = P[lo], v = P[(lo + 1) % P.length], t = (s - S[lo]) / (S[lo + 1] - S[lo] || 1);
    out.x = u[0] + (v[0] - u[0]) * t; out.z = u[1] + (v[1] - u[1]) * t; out.yaw = Math.atan2(v[0] - u[0], v[1] - u[1]);
    return out;
  };
  return { at, length };
}

export class Farm {
  constructor(game) {
    this.g = game; const W = game.world;
    this.t = 0; this.beat = 0; this.voiceT = 0; this.first = true; this.awake = false;
    this.coop = W.props.find((p) => p.type === 'hencoop'); this.barn = W.props.find((p) => p.type === 'barn');
    const [hx, hz] = spotOf(this.barn, HAY.x, HAY.z); this.hay = { x: hx, z: hz, y: this.barn.y + HAY.y };
    this.animals = []; this.flock = [];
    const add = (kind, row, b, x, z, o = {}) => {
      const a = {
        kind, row, b, x, z, y: W.surface(x, z, W.height(x, z) + 0.6), hx: x, hz: z, tx: x, tz: z, yaw: Math.random() * TAU,
        t: Math.random() * 3, seed: this.animals.length * 2.3, lead: null, pal: null, away: 0, phase: 0, happy: 0, eat: 0, ex: x, ez: z,
        quiet: 0, roam: 3, pace: 1.2, keep: 1.4, reach: 1.5, rad: 0.3, hop: 0, nod: 0, moving: false, ...o,
      };
      this.animals.push(a); return a;
    };
    const Y = FARM_ROW.yard, K = FARM_ROW.coop, pet = (name) => ({ icon: name, text: 'Pet' });
    this.sheep = [[72, 143], [70.5, 154], [58.5, 156.5]].map(([x, z], k) => add('sheep', Y, YARD.sheep + k * 4, x, z, {
      ...{ icon: '🐑', text: 'Brush' }, keep: 1.3, reach: 1.7, rad: 0.42, style: 0, puff: 0, puffV: 0, pace: 1.1,
    }));
    this.pigs = [[63.5, 148], [66.5, 150], [64.5, 151.5]].map(([x, z], k) => add('pig', Y, YARD.pig + k * 2, x, z, { ...pet('🐷'), pace: 1.5 }));
    this.goat = add('goat', Y, YARD.goat, TOWER.x - 3.6, TOWER.z + 0.5, { ...pet('🐐'), pace: 1.4, roam: 2, climb: 0, at: 0, leg: 0, rest: 5 });
    this.bunny = add('bunny', Y, YARD.bunny, 49, 163.5, { ...pet('🐰'), pace: 2.6, keep: 1, roam: 4, reach: 1.4, rad: 0.22 });
    this.hen = add('bigHen', K, COOPERS.big, 71, 147.5, {
      keep: 2.4, reach: 2.4, rad: 0.7, roam: 3, rider: null, vy: 0, speed: 0, grounded: true,
    });
    this.hens = [[73, 146], [72.5, 152]].map(([x, z], k) => add('hen', K, COOPERS.hen + k * 2, x, z, { ...pet('🐔'), pace: 1.1, roam: 2.5, rad: 0.25 }));
    this.chicks = Array.from({ length: COOPERS.chickN }, (_, k) => add('chick', K, COOPERS.chick + k, 73 + k * 0.3, 147 + (k & 1) * 4, {
      ...pet('🐤'), pace: 2, keep: 1, reach: 1.1, rad: 0.12,
    }));
    this.ducks = Array.from({ length: 1 + COOPERS.ducklingN }, (_, k) => add(k ? 'duckling' : 'duck', K, k ? COOPERS.duckling + k - 1 : COOPERS.duck,
      POND.x + 2 - k * 0.3, POND.z + k * 0.7, { ...pet('🦆'), y: POND.deep, pace: 1.1, reach: k ? 1.3 : 1.9, rad: 0.2, swimming: true }));
    this.flock.push(...this.sheep, ...this.pigs, this.goat, this.bunny, ...this.ducks, this.hen, ...this.hens, ...this.chicks);

    this.loop = makeLoop(); this.s = 0; this.v = 0; this.going = false; this.wait = 0; this.blocked = 0; this.rolled = 0; this.riders = 0;
    this.cow = { x: 0, y: 0, z: 0, yaw: 0, happy: 0, quiet: 0, phase: 0, head: 0 }; this.cart = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
    this.along();
    this.hubs = Array.from({ length: 8 }, () => [0, 0]); this.fall = new Float32Array(8); this.wade = new Float32Array(8);
    this.treat = 0;
    this.nests = NESTS.map((n, k) => {
      const [x, z] = spotOf(this.coop, n.x, n.z);
      return { k, x, z, y: W.height(x, z) + 0.06, state: 'egg', t: 0, who: null, pop: 1 };
    });
    this.chums = [0, 1, 2].map((k) => ({ k, x: 0, y: 0, z: 0, yaw: 0, nest: null }));
    this.veg = VEG.map((v) => ({ x: GARDEN.x + v.x, z: GARDEN.z + v.z, y: W.height(GARDEN.x + v.x, GARDEN.z + v.z), want: false, s: 0, v: 0 }));
    this.can = { x: GARDEN.x + CAN.x, z: GARDEN.z + CAN.z, y: W.height(GARDEN.x + CAN.x, GARDEN.z + CAN.z) };
    this.lonely = 0; this.danced = 0; this.grown = false;
    this.spots = { yard: [[FARM_MID.x, 6, FARM_MID.z]], coop: [[FARM_MID.x, 6, FARM_MID.z]] };
    this.spread = { yard: 20, coop: 20 };
    this.who = {
      yard: [this.cow, this.cart, this.bunny, this.goat, ...this.sheep, ...this.pigs],
      coop: [this.hen, ...this.hens, ...this.chicks, ...this.ducks, this.veg[0]],
    };
    this.entries = [['farmyard', 'yard'], ['coopers', 'coop']].map(([mesh, name]) => ({
      name, d: { mesh, low: mesh + 'L', rows: [FARM_ROW[name]], spots: this.spots[name], r: 20, near: 42, far: 220 },
    }));
  }
  build(G) {
    for (const [name, f] of [['farmyard', buildYard], ['coopers', buildCoopers]]) { G.setMesh(name, f(1)); G.setMesh(name + 'L', f(0.5)); }
  }

  // ------------------------------------------------------------ small helpers
  anyNear(x, z, r) {
    for (const p of this.g.players) if (Math.abs(p.x - x) < r && Math.abs(p.z - z) < r && Math.hypot(p.x - x, p.z - z) < r) return p;
    return null;
  }
  tone(f, len, vol, type = 'sine', delay = 0, slide = 0) {
    const s = this.g.sound;
    if (s.ctx && s.ctx.state === 'running') s.tone(f, s.ctx.currentTime + delay, len, vol, { type, to: s.sfx, slide });
  }
  jingle(semis, gap = 0.08) { semis.forEach((n, k) => this.tone(hz(n), 0.5, 0.09, 'triangle', k * gap)); }
  /** somebody says hello. `now` for a pet: otherwise the farm takes turns */
  voice(a, now = false, high = 1) {
    if (a.quiet > 0 || (!now && this.voiceT > 0) || !this.anyNear(a.x, a.z, 30)) return false;
    a.quiet = 0.7; this.voiceT = 1.6;
    for (const [d, f, len, vol, type, slide] of VOICES[a.kind] || VOICES.cow) this.tone(f * high, len, vol, type, d, slide);
    return true;
  }
  bit(x, y, z, col, shape, vx = 0, vy = 1, vz = 0, size = 0.24, life = 1, g = 0) {
    this.g.gfx.spawn(x, y, z, vx, vy, vz, { size, col, life, shape, g, add: 0.15, spin: 3 });
  }
  burst(x, y, z, cols, n, speed, up, shape, size = 0.2, g = 8) {
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU + Math.random(), v = speed * (0.5 + Math.random() * 0.7);
      this.bit(x, y, z, cols[k % cols.length], shape, Math.cos(a) * v, up * (0.6 + Math.random() * 0.7), Math.sin(a) * v, size, 0.9, g);
    }
  }
  floor(x, z, y) { return Math.max(-0.6, this.g.world.surface(x, z, y)); }
  inPond(x, z, more = 0) { return Math.hypot(x - POND.x, z - POND.z) < POND.r + more; }

  // ------------------------------------------------------------ what a child can do
  offer(p, put) {
    const g = this.g;
    if (Math.hypot(p.x - FARM_MID.x, p.z - FARM_MID.z) > 60 && !p.march) return;
    const near = (x, z, r) => Math.abs(p.x - x) < r && Math.abs(p.z - z) < r;
    for (const a of this.animals) {
      if (a === this.hen || !near(a.x, a.z, a.reach)) continue; // the giant hen is for riding: see below
      put(a.x, a.y, a.z, a.reach, { icon: a.icon, text: a.text, go: () => this.pet(p, a) });
    }
    const h = this.hen; // one offer only: she turns to face a child, so a "pet" at her head would hide the ride
    if (!h.rider && near(h.x, h.z, 2.6)) {
      this.favour(p, put, RIDE, h.x, h.y, h.z, 2.6, { icon: '🐔', text: 'Ride the hen', go: () => this.board(p, { kind: 'hen' }) });
    }
    const c = this.cow, k = this.cart, hx = c.x + Math.sin(c.yaw) * 1.3, hz2 = c.z + Math.cos(c.yaw) * 1.3;
    if (near(hx, hz2, 1.4)) put(hx, c.y, hz2, 1.4, { icon: '🐮', text: 'Pet', go: () => this.petCow(p) });
    if (near(c.x, c.z, 2.1) && !g.players.some((q) => q.farm?.kind === 'cow')) {
      this.favour(p, put, RIDE, c.x, c.y, c.z, 2.1, { icon: '🐮', text: 'Ride the cow', go: () => this.board(p, { kind: 'cow' }) });
    }
    if (near(k.x, k.z, 2.6)) {
      const seat = this.freeSeat(p);
      if (seat >= 0) this.favour(p, put, RIDE, k.x, k.y, k.z, 2.6, { icon: '🌾', text: 'Hay ride', go: () => this.board(p, { kind: 'cart', seat }) });
    }
    if (near(STALL.x, STALL.z, 2)) this.favour(p, put, FIXED, STALL.x, p.y, STALL.z, 2, { icon: '🥕', text: 'Share treats', go: () => this.treats(p) });
    for (const n of this.nests) {
      if (n.state !== 'egg' || n.pop < 0.9 || !near(n.x, n.z, 1.3)) continue;
      this.favour(p, put, FIXED, n.x, n.y, n.z, 1.3, { icon: '🥚', text: 'Pick up egg', go: () => this.pickUp(p, n) });
    }
    const w = this.can;
    if (near(w.x, w.z, 1.8)) this.favour(p, put, FIXED, w.x, w.y, w.z, 1.8, { icon: '💧', text: 'Water', go: () => this.water(p) });
  }
  /** offer something as though it were nearer: w < 1 lets it win over whatever else is close */
  favour(p, put, w, x, y, z, r, o) { put(p.x + (x - p.x) * w, p.y + (y - p.y) * w, p.z + (z - p.z) * w, r * w, o); }
  freeSeat(p) { // the nearest empty one
    let best = -1, bd = 1e9;
    CART_SEATS.forEach(([x, z], k) => {
      if (this.g.players.some((q) => q.farm?.kind === 'cart' && q.farm.seat === k)) return;
      const c = Math.cos(this.cart.yaw), s = Math.sin(this.cart.yaw), d = Math.hypot(p.x - this.cart.x - x * c - z * s, p.z - this.cart.z + x * s - z * c);
      if (d < bd) { bd = d; best = k; }
    });
    return best;
  }
  pet(p, a) {
    const g = this.g;
    if (a.kind === 'sheep') { // brushed into something silly, then something sillier, then clean again
      a.style = (a.style + 1) % (STYLES[0].length + 1); a.puff = 0.3; a.puffV = 5;
      this.burst(a.x, a.y + 0.8, a.z, [FARM.wool, C.blush, C.butter, C.lilac], 14, 2.2, 2.4, 0, 0.26, 3);
      this.jingle(a.style ? [7, 11, 14, 19] : [14, 7]);
    }
    a.happy = 1.8; a.quiet = 0; this.voice(a, true); g.hearts(p); g.rumble(p, 0.1, 0.35, 90);
    if (p.grounded && p.speed < 1) { p.emote = 'wave'; p.emoteT = 0.9; p.dance = -1; }
    for (let k = 0; k < 4; k++) this.bit(a.x, a.y + 0.9, a.z, mix(p.brand.color, C.white, 0.2), 2, (k - 1.5) * 0.4, 1.2, 0, 0.3, 1.3);
  }
  petCow(p) {
    const c = this.cow; c.happy = 1.8; this.voice({ kind: 'cow', x: c.x, z: c.z, quiet: 0 }, true); this.g.hearts(p); this.g.rumble(p, 0.1, 0.4, 120);
    const x = c.x + Math.sin(c.yaw), z = c.z + Math.cos(c.yaw), col = mix(p.brand.color, C.white, 0.2);
    for (let k = 0; k < 5; k++) this.bit(x, c.y + 1.8, z, col, 2, (k - 2) * 0.35, 1.1, 0, 0.32, 1.4);
  }
  treats(p) {
    const x = p.x + Math.sin(p.yaw) * 1.6, z = p.z + Math.cos(p.yaw) * 1.6; let n = 0;
    for (const a of this.flock) {
      if (a.rider || a.lead || Math.hypot(a.x - x, a.z - z) > TREAT_REACH) continue;
      const q = n++ * 2.4, r = 0.8 + (n % 4) * 0.45;
      a.eat = TREAT_TIME; a.ex = x + Math.sin(q) * r; a.ez = z + Math.cos(q) * r; a.climb = 0;
    }
    this.treat = 1; this.burst(x, p.y + 1.3, z, [FARM.orange, C.rose, FARM.leaf, C.butter], 22, 2.6, 3, 0, 0.18, 9);
    this.g.hearts(p); this.g.fx('pop', p); this.jingle([0, 4, 7, 12]);
    for (const a of [this.sheep[0], this.pigs[0], this.hens[0]]) { a.quiet = 0; this.voiceT = 0; this.voice(a, true); }
  }
  pickUp(p, n) {
    n.state = 'hatch'; n.t = 0; n.who = p; this.g.fx('pop', p); this.g.rumble(p, 0.1, 0.3, 90);
  }
  water(p) {
    const next = this.veg.find((v) => !v.want), g = this.g, w = this.can; this.lonely = 0;
    const v = next || this.veg[Math.floor(Math.random() * this.veg.length)];
    for (let k = 0; k < 14; k++) { // an arc of drops from the can to the bed
      const t = 0.7 + Math.random() * 0.2;
      g.gfx.spawn(w.x, w.y + 1, w.z, (v.x - w.x) / t + Math.random() - 0.5, 4.5 * t + Math.random(), (v.z - w.z) / t + Math.random() - 0.5,
        { size: 0.17, col: FARM.water, life: t + 0.1, shape: 7, g: 11, add: 0.35, delay: k * 0.03 });
    }
    g.fx('splash', p); g.hearts(p);
    if (next) this.grow(next); else v.v += 3; // already all up: they wriggle
  }
  grow(v) {
    v.want = true; v.v += 2; this.burst(v.x, v.y + 0.3, v.z, [FARM.leaf, C.butter, C.rose], 16, 2.2, 4, 3, 0.24, 7);
    const k = this.veg.filter((q) => q.want).length; this.jingle([0, 4, 7].map((n) => n + k * 2), 0.07);
    if (k === this.veg.length && !this.grown) { this.grown = true; this.g.acts.party(GARDEN.x, v.y, GARDEN.z); }
  }

  // ------------------------------------------------------------ riding
  board(p, ride) {
    const g = this.g;
    p.board('merry'); p.hopFrom.y -= 0.78; p.farm = ride; p.emote = null; p.hub = this.hubs[p.slot];
    if (ride.kind === 'hen') {
      const h = this.hen; h.rider = p; h.pal = -1; if (h.lead) this.unfollow(h); h.vy = 4; h.grounded = false; h.speed = 0; h.eat = 0;
      h.quiet = 0; this.voice(h, true); g.hearts(p); // a cuddle on the way up
    } else { this.voice({ kind: 'cow', x: this.cow.x, z: this.cow.z, quiet: 0 }, true); this.cow.happy = 1; }
    g.fx('mount', p); g.rumble(p, 0.15, 0.4, 110); this.jingle([12, 16, 19], 0.07);
    this.seat(p);
  }
  unfollow(a) { const m = a.lead.march; if (m) { const k = m.list.indexOf(a); if (k >= 0) m.list.splice(k, 1); } a.lead = null; }
  unride(p) {
    const f = p.farm; if (!f) return; const g = this.g, W = g.world; let yaw = p.yaw, x = p.x, z = p.z, out = 1.5;
    if (f.kind === 'hen') { const h = this.hen; h.rider = null; h.pal = null; yaw = h.yaw; out = 1.3; }
    if (f.kind === 'cart') { yaw = this.cart.yaw; out = CART_SEATS[f.seat][0] > 0 ? 1.4 : -1.4; }
    if (f.kind === 'cow') yaw = this.cow.yaw;
    p.farm = null; p.mode = 'foot'; p.hopFrom = null; p.emote = null;
    p.x = x + Math.cos(yaw) * out; p.z = z - Math.sin(yaw) * out;
    p.y = Math.max(W.surface(p.x, p.z, p.y + 1.2), p.y - 0.2) + 0.3; p.vx = p.vz = 0; p.vy = 4.5; p.grounded = false; p.coyote = 0; p.flutter = 1;
    W.push(p, 0.35); g.fx('jump', p);
  }
  seat(p) {
    const f = p.farm; let x, y, z, yaw;
    if (f.kind === 'hen') {
      const h = this.hen; x = h.x; z = h.z; yaw = h.yaw; y = h.y + h.hop + HEN_SADDLE - SEAT_Y;
      p.speed = h.speed; p.hub[0] = h.x; p.hub[1] = h.z;
    } else {
      const o = f.kind === 'cow' ? this.cow : this.cart, c = Math.cos(o.yaw), s = Math.sin(o.yaw);
      const [lx, lz] = f.kind === 'cow' ? [0, -0.08] : CART_SEATS[f.seat];
      x = o.x + lx * c + lz * s; z = o.z - lx * s + lz * c; yaw = o.yaw;
      y = o.y + (f.kind === 'cow' ? COW_SADDLE - SEAT_Y + Math.abs(Math.sin(this.cow.phase)) * 0.05 : CART_SEAT - SEAT_Y);
      p.speed = 0; p.hub[0] = (this.cart.x + this.cow.x) / 2; p.hub[1] = (this.cart.z + this.cow.z) / 2;
    }
    p.x = x; p.y = y; p.z = z; p.yaw = p.moveYaw = yaw;
    p.vx = p.vy = p.vz = 0; p.grounded = true; p.gliding = false; p.dance = -1;
  }

  // ------------------------------------------------------------ every frame
  update(dt) {
    const g = this.g, players = g.players;
    for (const p of players) if (p.farm && p.mode !== 'merry') p.farm = null; // whoever moved them, they are off
    if (this.hen.rider && (this.hen.rider.farm?.kind !== 'hen' || !players.includes(this.hen.rider))) { this.hen.rider = null; this.hen.pal = null; }
    let busy = this.first || this.going;
    for (const p of players) if (p.farm || Math.abs(p.x - FARM_MID.x) < LIVE && Math.abs(p.z - FARM_MID.z) < LIVE) busy = true;
    for (const a of this.animals) if (a.lead) busy = true;
    for (const n of this.nests) if (n.state !== 'egg') busy = true;
    this.awake = busy; if (!busy) return;
    this.first = false; this.t += dt; this.voiceT -= dt;
    const b = Math.floor(g.sound.beat()), beat = b !== this.beat; this.beat = b;

    this.cartRide(dt);
    this.rideHen(dt);
    for (const a of this.animals) if (a !== this.hen || !a.rider) this.live(a, dt);
    this.apart();
    for (const p of players) {
      const f = p.farm;
      if (!f) { this.underfoot(p, dt); continue; }
      if (!p.ui && p.hopFrom === null) { // rides let go the moment a child asks: a jump, or (not on the hen) the stick
        if (f.kind !== 'hen' && (p.pad.hit.jump || Math.hypot(p.pad.x, p.pad.y) > 0.5)) { this.unride(p); continue; }
        if (f.kind === 'hen' && p.rideT < 6 && p.rideT > 0.2) p.prompt = { btn: 'jump', icon: '🐔', text: 'Big flap!' };
      }
      this.seat(p);
    }
    this.eggs(dt);
    this.garden(dt, beat);
    this.drawYard(dt);
    this.drawCoop();
  }

  /** the cow and her cart: she sets off when somebody climbs aboard, and ambles home when all are off */
  cartRide(dt) {
    const g = this.g, c = this.cow; let riders = 0;
    for (const p of g.players) if (p.farm && p.farm.kind !== 'hen') riders++;
    if (riders > this.riders && this.going) this.jingle([7, 12], 0.1);
    this.riders = riders;
    if (!riders) this.wait = 0;
    else if (!this.going && (this.wait += dt) > ALL_ABOARD) { // all aboard: moo, and away
      this.going = true; this.voiceT = 0; this.voice({ kind: 'cow', x: c.x, z: c.z, quiet: 0 }, true);
    }
    let goal = this.going ? COW_PACE : 0;
    if (goal) { // she waits politely for somebody in the way, but not for ever
      const x = c.x + Math.sin(c.yaw) * 1.7, z = c.z + Math.cos(c.yaw) * 1.7;
      let way = false;
      for (const p of g.players) if (!p.farm && Math.hypot(p.x - x, p.z - z) < 1 && Math.abs(p.y - c.y) < 1.5) way = true;
      if (!way) this.blocked = 0; else if ((this.blocked += dt) < GIVE_WAY) goal = 0;
    }
    this.v = damp(this.v, goal, 2.5, dt);
    this.s += this.v * dt; this.rolled += this.v * dt; c.phase += this.v * dt * 3.2;
    if (this.s >= this.loop.length) { this.s -= this.loop.length; if (!riders) { this.s = 0; this.v = 0; this.going = false; } }
    if (this.going && !riders && this.s < 0.05) this.going = false;
    this.along();
  }
  along() {
    const W = this.g.world, c = this.cow, k = this.cart;
    this.loop.at(this.s, c); c.y = W.height(c.x, c.z);
    this.loop.at(this.s - CART_BACK, k); k.y = W.height(k.x, k.z);
    const s = Math.sin(k.yaw), co = Math.cos(k.yaw);
    k.pitch = -Math.atan2(W.height(k.x + s, k.z + co) - W.height(k.x - s, k.z - co), 2);
  }

  /** the giant hen goes where she is steered, in big bouncy hops */
  rideHen(dt) {
    const h = this.hen, p = h.rider, g = this.g, W = g.world;
    if (!p) return;
    const pad = p.pad, free = !p.ui, yawC = g.views.controlYaw(p), ix = free ? pad.x : 0, iy = free ? pad.y : 0, m = Math.min(1, Math.hypot(ix, iy));
    if (m > 0.05) {
      const a = Math.atan2(Math.sin(yawC) * -iy - Math.cos(yawC) * ix, Math.cos(yawC) * -iy + Math.sin(yawC) * ix);
      h.yaw = dampAngle(h.yaw, a, 5, dt);
    }
    h.speed = damp(h.speed, m * (pad.on.run ? HEN_RUN : HEN_PACE), m > 0.05 ? 3 : 5, dt);
    if (free && pad.hit.jump && h.grounded) {
      h.vy = HEN_LEAP; h.grounded = false; this.voice(h, true); g.fx('flutter', p); g.rumble(p, 0.2, 0.5, 130);
      this.burst(h.x, h.y + 0.8, h.z, [FARM.hen, C.blush, C.white], 14, 2.4, 2, 3, 0.26, 4);
    }
    if (!h.grounded) {
      h.vy -= GRAV * dt;
      if (free && pad.on.jump && h.vy < HEN_GLIDE) h.vy = HEN_GLIDE; // flap, flap: a soft landing
      if (h.vy < -14) h.vy = -14;
    }
    const x = h.x + Math.sin(h.yaw) * h.speed * dt, z = h.z + Math.cos(h.yaw) * h.speed * dt;
    if (W.height(x, z) > 0.5) { h.x = x; h.z = z; } else h.speed = 0; // she will not get her feet wet
    const dx = h.x - FARM_MID.x, dz = h.z - FARM_MID.z, R = Math.hypot(dx, dz);
    if (R > HEN_ROAM) { h.x = FARM_MID.x + dx / R * HEN_ROAM; h.z = FARM_MID.z + dz / R * HEN_ROAM; }
    W.push(h, h.rad, 1.8);
    h.y += h.vy * dt;
    const s = this.floor(h.x, h.z, h.y + 0.1);
    if (h.y <= s || (h.grounded && h.vy <= 0 && h.y - s < 0.6)) {
      if (!h.grounded && h.vy < -4) { g.fx('land', p); g.rumble(p, 0.3, 0.3, 90); g.dust(h.x, s, h.z, 8); }
      h.y = s; h.vy = 0; h.grounded = true;
    } else h.grounded = false;
    const was = Math.sin(h.phase);
    h.phase += h.speed * dt * 1.4; h.hop = h.grounded ? Math.abs(Math.sin(h.phase)) * Math.min(1, h.speed / 4) * 0.28 : 0;
    if (h.grounded && h.speed > 2 && was * Math.sin(h.phase) < 0) g.fx('step', p);
  }

  /** one animal's little mind: follow, munch, come and look, or potter about near home */
  live(a, dt) {
    const g = this.g, W = g.world; a.happy -= dt; a.quiet -= dt; a.moving = false; a.kid = null;
    a.dancing = !!this.anyNear(a.x, a.z, DANCE_HEAR) && g.nearDance(a, DANCE_HEAR);
    if (a.lead) { a.eat = 0; a.climb = 0; a.moving = g.together.walk(a, dt); this.swimOrStand(a, dt); return; }
    if (a.eat > 0) {
      a.eat -= dt; a.moving = this.go(a, a.ex, a.ez, a.pace * 2, dt);
      if (!a.moving && Math.random() < dt * 0.7) this.bit(a.x, a.y + 0.6, a.z, C.rose, 2, 0, 0.8, 0, 0.22, 1.1);
      this.swimOrStand(a, dt); return;
    }
    if (a.kind === 'goat' && this.climbing(a, dt)) return;
    if (a.kind === 'duck' || a.kind === 'duckling') { this.paddle(a, dt); return; }
    if (Math.hypot(a.x - a.hx, a.z - a.hz) > a.roam + 8) { a.moving = g.together.walk(a, dt); return; } // strolling home
    let kid = null, d = NOTICE;
    for (const p of g.players) {
      const q = Math.hypot(p.x - a.x, p.z - a.z); if (q < d && !p.farm && p.mode === 'foot' && Math.abs(p.y - a.y) < 2) { d = q; kid = p; }
    }
    a.kid = kid;
    if (kid) {
      if (d > a.keep + 0.3 && kid.speed < 4) a.moving = this.go(a, kid.x, kid.z, a.pace, dt, d - a.keep);
      else a.yaw = dampAngle(a.yaw, Math.atan2(kid.x - a.x, kid.z - a.z), 4, dt);
      if (Math.random() < dt * 0.12) this.voice(a);
    } else if (a.kind === 'chick') { // chicks trot after a hen
      const k = a.b - COOPERS.chick, m = this.hens[k % this.hens.length], back = 0.6 + (k >> 1) * 0.45;
      const x = m.x - Math.sin(m.yaw) * back + (k & 1 ? 0.2 : -0.2), z = m.z - Math.cos(m.yaw) * back;
      a.moving = this.go(a, x, z, a.pace, dt);
    } else {
      if ((a.t -= dt) < 0) {
        a.t = 3 + Math.random() * 5; a.tx = a.hx + (Math.random() - 0.5) * a.roam * 2; a.tz = a.hz + (Math.random() - 0.5) * a.roam * 2;
        if (Math.random() < 0.18) this.voice(a);
      }
      a.moving = this.go(a, a.tx, a.tz, a.pace * 0.6, dt);
    }
    a.y = damp(a.y, this.floor(a.x, a.z, a.y + 0.1), 14, dt);
  }
  go(a, x, z, pace, dt, most = 1e9) {
    const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz); if (d < 0.12) return false;
    const s = Math.min(d, most, pace * dt), nx = a.x + dx / d * s, nz = a.z + dz / d * s;
    a.yaw = dampAngle(a.yaw, Math.atan2(dx, dz), 8, dt);
    // only ducks go in the pond of their own accord
    if (a.kind !== 'duck' && a.kind !== 'duckling' && this.inPond(nx, nz, 0.4) && !this.inPond(a.x, a.z, 0.4)) return false;
    a.x = nx; a.z = nz; this.g.world.push(a, a.rad); a.phase += s * 3;
    return true;
  }
  swimOrStand(a, dt) {
    const wet = (a.kind === 'duck' || a.kind === 'duckling') && this.inPond(a.x, a.z, -0.3);
    a.swimming = wet; a.y = damp(a.y, wet ? POND.deep : this.floor(a.x, a.z, a.y + 0.2), 14, dt);
  }
  /** round and round in a line, and over to whoever is at the water's edge */
  paddle(a, dt) {
    const k = this.ducks.indexOf(a), turn = this.t * 0.32 - k * 0.45;
    let x = POND.x + Math.sin(turn) * 2.4, z = POND.z + Math.cos(turn) * 2.4;
    const kid = this.anyNear(POND.x, POND.z, POND.r + 2.5);
    if (kid && !kid.farm) { // come and say quack
      const dx = POND.x - kid.x, dz = POND.z - kid.z, d = Math.hypot(dx, dz) || 1, side = (k - 1.5) * 0.55, r = 1.1 + (k & 1) * 0.35;
      x = kid.x + dx / d * r - dz / d * side; z = kid.z + dz / d * r + dx / d * side;
      const q = Math.hypot(x - POND.x, z - POND.z), most = POND.r - 0.6;
      if (q > most) { x = POND.x + (x - POND.x) * most / q; z = POND.z + (z - POND.z) * most / q; }
      a.kid = kid; if (Math.random() < dt * 0.12) this.voice(a);
    } else if (Math.random() < dt * 0.04) this.voice(a);
    a.moving = this.go(a, x, z, a.swimming ? 1.3 : 2.2, dt);
    this.swimOrStand(a, dt);
  }
  /** the goat goes up her cake a tier at a time, admires the view and comes down again */
  climbing(a, dt) {
    if (!a.climb) {
      if ((a.rest -= dt) > 0) return false;
      if (Math.hypot(a.x - a.hx, a.z - a.hz) > 6) { a.rest = 2; return false; }
      a.climb = 1; a.at = 0; a.leg = 0; a.perch = 0; a.from = [a.x, a.y, a.z];
    }
    const base = this.g.world.height(TOWER.x, TOWER.z), top = TIERS.length;
    const where = (k) => { // 0 is the ground, then round the tiers to the top
      if (!k) return [a.hx, base, a.hz];
      const t = TIERS[k - 1], r = k === top ? 0 : t.r - 0.28, q = -1.9 + k * 1.25;
      return [TOWER.x + Math.sin(q) * r, base + t.y, TOWER.z + Math.cos(q) * r];
    };
    if (a.perch > 0) { // at the top, looking about
      a.perch -= dt; a.yaw = dampAngle(a.yaw, Math.sin(this.t * 0.7) * 2.5, 3, dt); a.y = base + TIERS[top - 1].y;
      if (Math.random() < dt * 0.25) this.voice(a);
      if (a.perch <= 0) { a.climb = -1; a.leg = 0; a.from = [a.x, a.y, a.z]; }
      return true;
    }
    const next = a.at + a.climb, to = where(next);
    a.leg = Math.min(1, a.leg + dt / (a.at || next ? 0.55 : 0.9));
    const e = a.leg, d = Math.hypot(to[0] - a.from[0], to[2] - a.from[2]);
    a.x = a.from[0] + (to[0] - a.from[0]) * e; a.z = a.from[2] + (to[2] - a.from[2]) * e;
    a.y = a.from[1] + (to[1] - a.from[1]) * e + Math.sin(e * Math.PI) * 0.5;
    if (d > 0.05) a.yaw = dampAngle(a.yaw, Math.atan2(to[0] - a.from[0], to[2] - a.from[2]), 12, dt);
    a.moving = true;
    if (a.leg >= 1) {
      a.at = next; a.leg = 0; a.from = [a.x, a.y = to[1], a.z];
      if (a.at === top && a.climb > 0) { a.perch = 4; a.climb = 1; this.voice(a); }
      if (a.at === 0 && a.climb < 0) { a.climb = 0; a.rest = 6 + Math.random() * 6; }
    }
    return true;
  }
  /** nobody stands inside anybody */
  apart() {
    const L = this.animals;
    for (let i = 0; i < L.length; i++) {
      const a = L[i]; if (a.climb || a.rider) continue;
      for (let j = i + 1; j < L.length; j++) {
        const b = L[j], dx = b.x - a.x, dz = b.z - a.z, min = a.rad + b.rad;
        if (b.climb || b.rider || Math.abs(dx) >= min || Math.abs(dz) >= min) continue;
        const d = Math.hypot(dx, dz) || 0.01; if (d >= min) continue;
        const push = (min - d) / d * 0.25; a.x -= dx * push; a.z -= dz * push; b.x += dx * push; b.z += dz * push;
      }
    }
  }

  /** mud, water and hay: no button, just jump in */
  underfoot(p, dt) {
    const g = this.g; if (p.mode !== 'foot' || p.ui || p.comet) { this.fall[p.slot] = 0; return; }
    if (!p.grounded) { this.fall[p.slot] = Math.min(this.fall[p.slot], p.vy); return; }
    const fell = this.fall[p.slot]; this.fall[p.slot] = 0;
    const h = this.hay;
    if (fell < -7 && Math.hypot(p.x - h.x, p.z - h.z) < HAY.r + 0.2 && Math.abs(p.y - h.y) < 0.6) { // poof!
      this.burst(p.x, p.y + 0.3, p.z, [FARM.straw, FARM.straw2, C.butter], 34, 3.4, 5, 3, 0.34, 7);
      p.vy = 6.5; p.grounded = false; p.flutter = 1; // one soft bounce back out of the heap
      g.fx('boing', p); g.hearts(p); g.rumble(p, 0.5, 0.7, 200); this.jingle([12, 16, 19, 24], 0.06);
      return;
    }
    const mud = Math.hypot(p.x - MUD.x, p.z - MUD.z) < MUD.r && Math.abs(p.y - g.world.height(p.x, p.z)) < 0.4;
    const wet = !mud && this.inPond(p.x, p.z) && p.y < POND.deep + 0.1;
    if (!mud && !wet) return;
    const y = mud ? p.y + 0.1 : POND.deep + 0.05, cols = mud ? MUD_BITS : POND_BITS;
    if (fell < -4) { // a great big splat
      this.burst(p.x, y, p.z, cols, 26, 3.2, 4.5, mud ? 0 : 7, 0.3, 10); g.fx('splash', p); g.rumble(p, 0.4, 0.3, 140);
      this.tone(mud ? 120 : 260, 0.25, 0.14, 'sine', 0, 0.55);
      if (mud) for (const a of this.pigs) if (Math.hypot(a.x - p.x, a.z - p.z) < 7) { a.happy = 1.5; this.voice(a, true); }
    } else if (p.speed > 1 && (this.wade[p.slot] -= dt * p.speed) <= 0) {
      this.wade[p.slot] = 0.9; this.burst(p.x, y, p.z, cols, 7, 1.6, 2.4, mud ? 0 : 7, 0.18, 9);
      if (mud) this.tone(150 + Math.random() * 60, 0.12, 0.08, 'sine', 0, 0.6); else g.fx('splash', p);
    }
  }

  eggs(dt) {
    const g = this.g;
    for (const n of this.nests) {
      if (n.state === 'egg') { n.pop = Math.min(1, n.pop + dt * 2.5); continue; }
      n.t += dt; const p = n.who;
      if (p && !g.players.includes(p)) n.who = null;
      if (n.state === 'hatch') {
        if (!n.who) { n.state = 'egg'; n.pop = 0; continue; }
        if (n.t < HATCH_TIME) continue;
        const free = this.chums.filter((c) => !c.nest), c = free[Math.floor(Math.random() * free.length)];
        const x = p.x + Math.sin(p.yaw) * 0.9, z = p.z + Math.cos(p.yaw) * 0.9;
        Object.assign(c, { nest: n, x, z, y: p.y + 1.3, yaw: p.yaw + Math.PI });
        n.state = 'out'; n.t = 0; n.chum = c;
        this.burst(x, p.y + 1.4, z, [C.white, C.butter, p.brand.color], 24, 2.6, 2.8, 4, 0.3, 4);
        this.jingle([7, 12, 16, 19, 24], 0.07); g.hearts(p); g.rumble(p, 0.3, 0.7, 220);
        this.voiceT = 0; this.voice({ kind: c.k === 2 ? 'frog' : 'chick', x, z, quiet: 0 }, true);
      } else if (n.state === 'out') {
        const c = n.chum;
        if (n.who) { // trots, flutters or hops along beside its new friend
          const q = p.yaw + 2.2, fly = c.k === 1, tx = fly ? p.x + Math.sin(this.t * 1.7) * 0.9 : p.x + Math.sin(q) * 0.9;
          const tz = fly ? p.z + Math.cos(this.t * 1.7) * 0.9 : p.z + Math.cos(q) * 0.9, d = Math.hypot(tx - c.x, tz - c.z);
          if (d > 0.1) c.yaw = dampAngle(c.yaw, Math.atan2(tx - c.x, tz - c.z), 8, dt);
          c.x = damp(c.x, tx, 3.5, dt); c.z = damp(c.z, tz, 3.5, dt);
          const hop = d > 0.3 ? Math.abs(Math.sin(this.t * (c.k === 2 ? 6 : 11))) * (c.k === 2 ? 0.55 : 0.18) : 0;
          c.y = damp(c.y, fly ? p.y + 2 + Math.sin(this.t * 4) * 0.2 : this.floor(c.x, c.z, p.y + 0.6) + hop, 10, dt);
        }
        if (n.t > CHUM_STAY || !n.who) { // off home, happily
          this.burst(c.x, c.y + 0.2, c.z, [C.white, C.butter, C.blush], 12, 1.6, 2, 4, 0.24, 3);
          c.nest = null; n.chum = null; n.state = 'rest'; n.t = 0; n.who = null;
        }
      } else if (n.t > EGG_BACK) { n.state = 'egg'; n.pop = 0; this.bit(n.x, n.y + 0.4, n.z, C.butter, 4, 0, 0.6, 0, 0.35, 1); }
    }
  }

  garden(dt, beat) {
    const g = this.g;
    for (const p of g.players) {
      if (p.dance < 0 || Math.hypot(p.x - GARDEN.x, p.z - GARDEN.z) > GARDEN.r + 1) continue;
      this.lonely = 0;
      if (!beat) continue;
      const next = this.veg.find((v) => !v.want);
      if (next && ++this.danced % 4 === 0) this.grow(next);
      else this.bit(p.x + (Math.random() - 0.5) * 3, p.y + 0.3, p.z + (Math.random() - 0.5) * 3, C.butter, 6, 0, 1.2, 0, 0.3, 1);
    }
    if (this.anyNear(GARDEN.x, GARDEN.z, 11)) this.lonely = 0; else this.lonely += dt;
    if (this.lonely > GARDEN_REST) { for (const v of this.veg) v.want = false; this.grown = false; }
    for (const v of this.veg) { // a springy pop: a little too big, then settles
      const h = Math.min(dt, 0.033);
      v.v += ((v.want ? 1 : 0) - v.s) * 90 * h; v.v *= Math.exp(-7 * h); v.s = Math.max(0, v.s + v.v * h);
    }
  }

  // ------------------------------------------------------------ posing
  header(row, glow) {
    const B = this.g.gfx.bones, o = row * ROW_W * 4;
    B[o] = B[o + 1] = B[o + 2] = 1; B[o + 3] = glow; B[o + 4] = 0;
  }
  /** how high an animal is bouncing right now */
  bounce(a, walk, joy = 0.35, party = 0.24) {
    if (a.moving) return Math.abs(Math.sin(a.phase)) * walk;
    if (a.happy > 0) return Math.abs(Math.sin(a.happy * 9)) * joy * Math.min(1, a.happy);
    if (a.dancing) return Math.abs(Math.sin(this.g.sound.beat() * Math.PI + a.seed)) * party;
    return 0;
  }
  drawYard(dt) {
    const soft = 1 - Math.exp(-7 * dt), step = Math.min(0.033, dt), B = this.g.gfx.bones, row = FARM_ROW.yard, t = this.t, night = this.g.env?.night || 0;
    this.header(row, 0.2 + night * 0.4);
    const c = this.cow, walk = Math.min(1, this.v / COW_PACE), lift = Math.abs(Math.sin(c.phase)) * 0.05 * walk;
    c.happy -= dt;
    let look = 0, low = 0;
    const kid = this.anyNear(c.x, c.z, NOTICE);
    if (kid && !kid.farm && !walk) look = clamp(wrapPi(Math.atan2(kid.x - c.x, kid.z - c.z) - c.yaw), -0.8, 0.8);
    else if (!walk && Math.sin(t * 0.3) > 0.3) low = 0.8; // grazing
    c.head += (low - c.head) * soft * 0.5;
    const roll = c.happy > 0 ? Math.sin(t * 9) * 0.1 : 0, sw = Math.sin(c.phase) * 0.45 * walk;
    bone(B, row, YARD.cow, c.x, c.y + lift, c.z, c.yaw);
    part(B, row, YARD.cowHead, c, 0, 1.12 + lift - c.head * 0.25, 0.64, c.head, roll, look);
    part(B, row, YARD.cowFore, c, 0, 0.67 + lift, 0.44, sw);
    part(B, row, YARD.cowHind, c, 0, 0.67 + lift, -0.5, -sw);
    part(B, row, YARD.cowTail, c, 0, 1.14 + lift, -0.82, 0.1, Math.sin(t * 2.2) * (c.happy > 0 ? 0.9 : 0.35));
    const k = this.cart;
    bone(B, row, YARD.cart, k.x, k.y, k.z, k.yaw, k.pitch);
    part(B, row, YARD.wheelF, k, 0, WHEEL_R, 0.62, this.rolled / WHEEL_R);
    part(B, row, YARD.wheelB, k, 0, WHEEL_R, -0.62, this.rolled / WHEEL_R);

    for (const a of this.sheep) {
      const h = this.bounce(a, 0.2), sy = 1 + Math.min(0.2, h * 0.7) - (h < 0.03 && a.moving ? 0.08 : 0) + 0.015 * Math.sin(t * 2 + a.seed);
      a.puffV += (1 - a.puff) * 90 * step; a.puffV *= Math.exp(-7 * step); a.puff += a.puffV * step;
      bone(B, row, a.b, a.x, a.y + h, a.z, a.yaw, 0, 0, 1, 1 / Math.sqrt(sy), sy);
      const graze = !a.moving && !a.kid && !a.dancing && a.happy <= 0 && (a.eat > 0 || Math.sin(t * 0.45 + a.seed) > 0.3);
      a.nod += ((graze ? 0.75 + (a.eat > 0 ? Math.sin(t * 14) * 0.15 : 0) : a.kid ? -0.15 : 0) - a.nod) * soft;
      part(B, row, a.b + 1, a, 0, 0.66 * sy + h - a.nod * 0.2, 0.42 + a.nod * 0.06, a.nod, a.happy > 0 ? Math.sin(t * 8) * 0.18 : 0);
      for (let s = 0; s < 2; s++) bone(B, row, a.b + 2 + s, a.x, a.y + h, a.z, a.yaw, 0, 0, a.style === s + 1 ? Math.max(0.01, a.puff) : 0);
    }
    for (const a of this.pigs) {
      const h = this.bounce(a, 0.1, 0.28, 0.2), muddy = !a.moving && Math.hypot(a.x - MUD.x, a.z - MUD.z) < MUD.r;
      const wig = muddy ? Math.sin(t * 5 + a.seed) * 0.28 : a.happy > 0 ? Math.sin(t * 14) * 0.15 : 0;
      bone(B, row, a.b, a.x, a.y + h - (muddy ? 0.06 : 0), a.z, a.yaw, 0, wig);
      part(B, row, a.b + 1, a, 0, 0.36 + h, 0.27, a.eat > 0 && !a.moving ? 0.4 + Math.sin(t * 15) * 0.2 : a.kid ? -0.2 : 0.05, -wig * 0.5);
    }
    const g = this.goat, gh = g.climb ? 0 : this.bounce(g, 0.12, 0.45, 0.3);
    bone(B, row, YARD.goat, g.x, g.y + gh, g.z, g.yaw);
    const munch = g.eat > 0 && !g.moving, nod = munch ? 0.6 + Math.sin(t * 13) * 0.2 : g.happy > 0 ? Math.sin(t * 8) * 0.35 : -0.05;
    part(B, row, YARD.goatHead, g, 0, 0.76 + gh, 0.34, nod, Math.sin(t * 1.3) * 0.08);
    const u = this.bunny, uh = this.bounce(u, 0.35, 0.5, 0.3);
    bone(B, row, YARD.bunny, u.x, u.y + uh, u.z, u.yaw, u.moving ? -0.2 : 0);
    part(B, row, YARD.bunnyEars, u, 0, 0.46 + uh, 0.11, -0.15 - uh * 1.4 + Math.sin(t * 3) * 0.06, Math.sin(t * 2.3 + 1) * 0.08);
    this.centre('yard');
  }
  drawCoop() {
    const B = this.g.gfx.bones, row = FARM_ROW.coop, t = this.t, night = this.g.env?.night || 0;
    this.header(row, 0.3 + night * 0.4);
    const h = this.hen, ridden = !!h.rider, hop = ridden ? h.hop : (h.hop = this.bounce(h, 0.18, 0.35, 0.22)), air = ridden && !h.grounded;
    const flap = air ? 0.9 + Math.sin(t * 17) * 0.7 : h.happy > 0 || h.dancing ? 0.3 + Math.sin(t * 14) * 0.3 : hop * 1.2;
    const sway = ridden && h.speed > 1 ? Math.sin(h.phase) * 0.07 : 0;
    bone(B, row, COOPERS.big, h.x, h.y + hop, h.z, h.yaw, air ? -0.1 : 0, sway);
    const peck = !ridden && !h.moving && !h.kid && Math.sin(t * 0.5) > 0.6 ? 0.45 + Math.sin(t * 9) * 0.25 : 0;
    part(B, row, COOPERS.bigHead, h, 0, 1.48 + hop - peck * 0.25, 0.56 + peck * 0.1, peck, -sway);
    part(B, row, COOPERS.bigWingL, h, 0.62, 1.2 + hop, 0, 0, flap);
    part(B, row, COOPERS.bigWingR, h, -0.62, 1.2 + hop, 0, 0, -flap);
    for (const a of this.hens) {
      const y = this.bounce(a, 0.08, 0.3, 0.2), eat = !a.moving && !a.kid && (a.eat > 0 || Math.sin(t * 0.8 + a.seed) > 0);
      const dip = eat ? Math.max(0, Math.sin(t * 9 + a.seed)) : 0;
      bone(B, row, a.b, a.x, a.y + y, a.z, a.yaw, dip * 0.25);
      part(B, row, a.b + 1, a, 0, 0.47 + y - dip * 0.28, 0.2 + dip * 0.1, dip * 1.1);
    }
    for (const a of this.chicks) bone(B, row, a.b, a.x, a.y + this.bounce(a, 0.1, 0.3, 0.2), a.z, a.yaw, 0, a.moving ? Math.sin(a.phase * 2) * 0.15 : 0);
    for (const a of this.ducks) {
      const splashy = a.happy > 0 || a.dancing ? Math.abs(Math.sin(t * 8)) * 0.14 : 0;
      const bob = a.swimming ? Math.sin(t * 2.6 + a.seed) * 0.025 + splashy : this.bounce(a, 0.07, 0.3, 0.2);
      const lift = a.swimming ? -0.03 : 0.05, roll = a.moving && !a.swimming ? Math.sin(a.phase * 2) * 0.18 : 0;
      bone(B, row, a.b, a.x, a.y + bob + lift, a.z, a.yaw, 0, roll);
      if (a.kind === 'duck') part(B, row, COOPERS.duckHead, a, 0, 0.3 + bob + lift, 0.22, a.eat > 0 ? Math.max(0, Math.sin(t * 9)) * 0.8 : 0, -roll);
      if (a.swimming && a.moving && Math.random() < 0.025) this.bit(a.x, POND.deep + 0.04, a.z, C.white, 0, 0, 0.15, 0, 0.2, 0.7);
    }
    for (const n of this.nests) {
      const b = COOPERS.egg + n.k, p = n.who;
      const rock = Math.sin(t * 7) * 0.6 * Math.max(0, Math.sin(t * 0.9 + n.k * 2) - 0.8); // now and then, a wobble
      if (n.state === 'egg') bone(B, row, b, n.x, n.y, n.z, n.k * 2, 0, rock, n.pop * 1.15);
      else if (n.state === 'hatch' && p) { // held up high, wobbling more and more
        const e = Math.min(1, n.t * 3), x = p.x + Math.sin(p.yaw) * 0.75, z = p.z + Math.cos(p.yaw) * 0.75, k = n.t / HATCH_TIME;
        bone(B, row, b, n.x + (x - n.x) * e, n.y + (p.y + 1.35 - n.y) * e, n.z + (z - n.z) * e, p.yaw, 0, Math.sin(n.t * 24) * 0.5 * k * k, 1.15 + k * 0.5);
      } else bone(B, row, b, n.x, n.y, n.z, 0, 0, 0, 0);
    }
    for (const c of this.chums) {
      const fly = c.k === 1;
      bone(B, row, COOPERS.chum + c.k, c.x, c.y, c.z, c.yaw, 0, fly ? Math.sin(t * 6) * 0.3 : 0, c.nest ? (c.k ? 1.25 : 1.35) : 0,
        fly ? 0.55 + 0.45 * Math.abs(Math.sin(t * 11)) : 1);
      if (c.nest && Math.random() < 0.06) this.bit(c.x, c.y + 0.4, c.z, C.butter, 4, 0, 0.3, 0, 0.18, 0.8);
    }
    this.veg.forEach((v, k) => {
      const beat = this.g.sound.beat() * Math.PI, sway = v.s > 0.3 ? Math.sin(beat + k) * 0.05 : 0;
      bone(B, row, COOPERS.veg + k, v.x, v.y, v.z, Math.PI + Math.sin(t * 0.4 + k) * 0.25 + (k & 1 ? 0.4 : -0.4), 0, sway, v.s);
    });
    this.centre('coop');
  }
  /** where to say a row is, for culling: the middle of everyone on it, and how far they have spread */
  centre(name) {
    const list = this.who[name]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y = 0;
    for (const a of list) { x0 = Math.min(x0, a.x); x1 = Math.max(x1, a.x); z0 = Math.min(z0, a.z); z1 = Math.max(z1, a.z); y += a.y / list.length; }
    const s = this.spots[name][0]; s[0] = (x0 + x1) / 2; s[1] = y; s[2] = (z0 + z1) / 2;
    this.spread[name] = Math.hypot(x1 - x0, z1 - z0) / 2 + 3;
  }
  draw(D, blob) {
    for (const e of this.entries) {
      const r = this.spread[e.name]; e.d.r = r; e.d.near = 22 + r; e.d.far = 200 + r; D.push(e.d);
    }
    if (!this.awake) return;
    for (const a of this.animals) {
      if (a.swimming || !this.anyNear(a.x, a.z, 28)) continue;
      blob(a.x, a.y, a.z, a.rad * 1.25, 0.45);
    }
    const c = this.cow, k = this.cart;
    if (this.anyNear(c.x, c.z, 40)) { blob(c.x, c.y, c.z, 0.8, 0.5); blob(k.x, k.y, k.z, 1.1, 0.5); }
  }
}
