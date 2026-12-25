// Sweetwhirl Isle: what happens on it. Nothing here keeps score, can be lost or can be spoiled.
//  * Teacups: five cups spin round a great teapot. Dancing (or cheering aboard) spins them faster.
//  * Wafer boats: a whole loop of the chocolate river. There is always one waiting at the jetty.
//  * Wafer slide: from the top of Soft-Serve Peak, as many children as like.
//  * The giant cupcake: four presses, shared or alone, in the colours of whoever pressed.
//  * Make a wish: blow out the candles on top of the Celebration Cake.
//  * Jellies that bounce and wobble, and sprinkles that rain on anyone who dances.
import { TAU, aff, clamp, damp } from '../../core/math.js';
import { C, mix, PLAYERS } from '../../brand.js';
import { BONE0, ROW_W } from '../../gfx/layout.js';
import { getOn, getOff } from '../rides.js';
import LAND, { CHOC, POOLS, riverDist, JETTY, TEACUPS, BAKERY, JELLIES } from '../../world/isles/sweet-land.js';
import { CAKE, TOP_Y, BIG_CANDLE, CANDLES, candleAt, slidePoint, SLIDE } from '../../world/isles/sweet-cake.js';
import { riverLine, CUPCAKE, CUP_R, CUP_DECK, JELLY_H } from '../../world/isles/sweet-props.js';
import { buildCups, buildBoats, buildCupcake, buildToppers, buildJellies, buildFlames, PART, CUPS, BOATS, JELLY_TONES } from './sweet-meshes.js';

export const ROWS = [102, 103, 104, 105]; // bone rows of this isle
const [CUP_ROW, BOAT_ROW, BAKE_ROW, BITS_ROW] = ROWS; // the last is shared: jellies, then candle flames, then the cupcake's toppers
const RAINBOW = [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac];
const CHOC_DROP = [0.66, 0.42, 0.3];
const SAIL = 3.6, BOAT_GAP = 3.3, SEAT_CUP = 0.62, SEAT_BOAT = 0.55, SERVE_FOR = 11;
const STEPS = [{ icon: '🧁', text: 'Add sponge' }, { icon: '🍦', text: 'Add icing' }, { icon: '⭐', text: 'Add a topping' }, { icon: '✨', text: 'Sprinkles!' }];

const put3 = (B, row, b, x, y, z, yaw = 0, roll = 0, s = 1) => aff(B, row * ROW_W * 4 + (BONE0 + b * 3) * 4, x, y, z, 0, yaw, roll, s);
const rowTint = (B, row, glow, col = C.white) => { const o = row * ROW_W * 4; B[o] = col[0]; B[o + 1] = col[1]; B[o + 2] = col[2]; B[o + 3] = glow; B[o + 4] = 0; };
const wx = (x) => LAND.x + x, wz = (z) => LAND.z + z;

/** the boats' loop: down one side of the river, round the pond, back up the other side, and about below the macarons */
function makeRoute() {
  const full = riverLine(10), line = full.slice(23).filter(([x, z]) => POOLS.every((p) => Math.hypot(x - p.x, z - p.z) > p.r - 2.6));
  const along = (k) => { const a = line[Math.max(0, k - 1)], b = line[Math.min(line.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const lane = (side) => line.map(([x, z], k) => { const [dx, dz] = along(k); return [x - dz * side, z + dx * side]; });
  const down = lane(-1.45), back = lane(1.45).reverse(); // the jetty is on the right going down
  const round = (pool, r, from, to) => { // the long way round the pond
    const a = Math.atan2(from[0] - pool.x, from[1] - pool.z); let turn = Math.atan2(to[0] - pool.x, to[1] - pool.z) - a;
    turn = ((turn % TAU) + TAU) % TAU; if (turn < Math.PI) turn -= TAU;
    const r0 = Math.hypot(from[0] - pool.x, from[1] - pool.z), r1 = Math.hypot(to[0] - pool.x, to[1] - pool.z);
    return Array.from({ length: 23 }, (_, k) => { const t = (k + 1) / 24, q = a + turn * t, grow = Math.min(1, Math.sin(t * Math.PI) * 2.2), rr = (r0 + (r1 - r0) * t) * (1 - grow) + r * grow; return [pool.x + Math.sin(q) * rr, pool.z + Math.cos(q) * rr]; });
  };
  const [dx, dz] = along(0), [sx, sz] = line[0];
  const about = Array.from({ length: 9 }, (_, k) => { const t = ((k + 1) / 10) * Math.PI, c = 1.45 * Math.cos(t), u = 1.45 * Math.sin(t); return [sx - dz * c - dx * u, sz + dx * c - dz * u]; });
  const pts = [...down, ...round(POOLS[1], 5.1, down[down.length - 1], back[0]), ...back, ...about].map(([x, z]) => [wx(x), wz(z)]);
  pts.push(pts[0]);
  const len = [0]; for (let k = 1; k < pts.length; k++) len.push(len[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  const total = len[len.length - 1];
  const at = (s, out = [0, 0]) => {
    s = ((s % total) + total) % total; let lo = 0, hi = len.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (len[mid] > s) hi = mid; else lo = mid; }
    const q = (s - len[lo]) / (len[hi] - len[lo] || 1);
    out[0] = pts[lo][0] + (pts[hi][0] - pts[lo][0]) * q; out[1] = pts[lo][1] + (pts[hi][1] - pts[lo][1]) * q; return out;
  };
  let dock = 0, best = 1e9; // the berth: where the lane passes closest to the jetty
  for (let s = 0; s < total; s += 0.25) { const p = at(s), d = Math.hypot(p[0] - wx(JETTY.x), p[1] - wz(JETTY.z)); if (d < best) { best = d; dock = s; } }
  return { at, total, dock: dock + 3.5, pts };
}

export class Sweet {
  constructor(game) {
    this.g = game; this.t = 0;
    const W = game.world, h = (x, z) => W.height(wx(x), wz(z));
    // teacups
    this.cupAt = { x: wx(TEACUPS.x), z: wz(TEACUPS.z), y: h(TEACUPS.x, TEACUPS.z) + CUP_DECK };
    this.turn = 0; this.turnV = 0.14; this.tune = 0; this.note = 0;
    this.cups = Array.from({ length: CUPS }, (_, k) => {
      const c = { k, spin: k * 1.3, x: 0, z: 0, carry: (p) => this.sitCup(p, c), unride: (p) => this.leaveCup(p, c) };
      return c;
    });
    // boats
    this.route = makeRoute();
    this.boats = Array.from({ length: BOATS }, (_, k) => {
      const b = { k, s: this.route.dock - k * BOAT_GAP, trip: false, left: 0, berth: k, x: 0, z: 0, yaw: 0, carry: (p) => this.sitBoat(p, b), unride: (p) => this.leaveBoat(p, b) };
      this.floatBoat(b);
      return b;
    });
    this.jettyAt = { x: wx(JETTY.x), z: wz(JETTY.z) };
    // the slide
    const top = slidePoint(0), end = slidePoint(1);
    this.slideTop = [wx(top[0]), top[1], wz(top[2])]; this.slideEnd = [wx(end[0]), end[1], wz(end[2])];
    // the cupcake
    const c = Math.cos(BAKERY.ry), s = Math.sin(BAKERY.ry), bx = wx(BAKERY.x) + s * CUPCAKE.z, bz = wz(BAKERY.z) + c * CUPCAKE.z;
    this.bakeAt = { x: bx, z: bz, y: h(BAKERY.x, BAKERY.z) + CUPCAKE.y, yaw: BAKERY.ry };
    this.stage = 0; this.wait = 0; this.serve = 0; this.cakes = 0; this.icing = 0; this.topping = 0;
    this.pop = new Float32Array(PART.count + PLAYERS.length); this.popV = new Float32Array(PART.count + PLAYERS.length);
    // the candles
    this.crown = { x: wx(CAKE.x), z: wz(CAKE.z), y: h(CAKE.x, CAKE.z) + TOP_Y };
    this.lit = new Array(CANDLES + 1).fill(true); this.wish = 0; this.wishes = 0;
    // jellies
    this.jellies = JELLIES.map(([x, z, size], k) => ({ x: wx(x), z: wz(z), y: h(x, z) + 0.3 * size, size, k, w: 0, v: 0, lean: 0, was: false }));
    this.rain = 0;
  }

  /** make rigged meshes: G.setMesh(name, packRigged()) */
  build(G) {
    const flames = CANDLES + 1, n = this.jellies.length;
    for (const [name, f] of [['sweetcups', buildCups], ['sweetboats', buildBoats], ['sweetbake', buildCupcake], ['sweettops', (q) => buildToppers(n + flames, q)], ['sweetjellies', (q) => buildJellies(n, q)], ['sweetflames', (q) => buildFlames(n, flames, q)]]) {
      G.setMesh(name, f(1)); G.setMesh(name + 'L', f(0.5));
    }
  }

  // ------------------------------------------------------------ teacups
  cupPos(c) { const a = this.turn + (c.k / CUPS) * TAU + 0.63; c.x = this.cupAt.x + Math.sin(a) * CUP_R; c.z = this.cupAt.z + Math.cos(a) * CUP_R; return c; }
  riderOf(host) { for (const p of this.g.players) if (p.host === host && p.mode === 'ride') return p; return null; }
  freeCup(p) {
    let best = null, bd = 1e9;
    for (const c of this.cups) { if (this.riderOf(c)) continue; this.cupPos(c); const d = Math.hypot(p.x - c.x, p.z - c.z); if (d < bd) { bd = d; best = c; } }
    return best;
  }
  boardCup(p, c) {
    if (this.riderOf(c)) c = this.freeCup(p); // two children pressed for the same cup: the next one, at once
    if (!c || !getOn(this.g, p, c, { cam: [8.2, 1.0, -0.42] })) return;
    this.g.acts.jingle([12, 16, 19], 0.07, 0.07); this.sitCup(p, c);
  }
  sitCup(p, c) {
    this.cupPos(c); p.x = c.x; p.z = c.z; p.y = this.cupAt.y + SEAT_CUP; p.yaw = c.spin; p.vx = p.vy = p.vz = 0; p.speed = 0;
    if (p.pad.hit.jump && p.rideT > 0.4) this.leaveCup(p, c);
  }
  leaveCup(p, c) {
    this.cupPos(c); const a = Math.atan2(c.x - this.cupAt.x, c.z - this.cupAt.z), x = this.cupAt.x + Math.sin(a) * 8.3, z = this.cupAt.z + Math.cos(a) * 8.3;
    getOff(this.g, p, x, this.g.world.surface(x, z, this.cupAt.y + 1.5) + 0.2, z);
  }
  updateCups(dt) {
    const g = this.g, at = this.cupAt;
    let riders = 0, happy = 0;
    for (const p of g.players) {
      if (p.host && this.cups.includes(p.host)) { riders++; if (p.emote === 'cheer') happy++; } else if (p.dance >= 0 && Math.hypot(p.x - at.x, p.z - at.z) < 9.5) happy++;
    }
    this.turnV = damp(this.turnV, happy ? 0.85 : riders ? 0.42 : 0.12, 1.3, dt); this.turn = (this.turn + this.turnV * dt) % TAU;
    const B = g.gfx.bones; rowTint(B, CUP_ROW, 0.3 + (g.env?.night || 0) * 0.5);
    for (const c of this.cups) {
      const used = this.riderOf(c);
      c.spin = (c.spin + dt * (used ? this.turnV * (c.k & 1 ? -2.6 : 2.6) : this.turnV * 0.7)) % TAU;
      this.cupPos(c); put3(B, CUP_ROW, c.k, c.x, at.y, c.z, c.spin);
    }
    if (riders && (this.tune -= dt) <= 0) {
      this.tune = happy ? 0.24 : 0.36; const i = this.note++ % 16, n = [0, 4, 7, 4, 9, 7, 4, 2, 0, 4, 7, 12, 9, 7, 4, -1][i];
      g.acts.note(523.25 * 2 ** (n / 12), 0.6, 0.05); if (i % 4 === 0) g.acts.note(261.63 * 2 ** (n / 12), 0.8, 0.035, 'triangle');
    }
  }

  // ------------------------------------------------------------ wafer boats
  floatBoat(b) {
    const a = this.route.at(b.s), n = this.route.at(b.s + 1.2); b.x = a[0]; b.z = a[1];
    b.yaw = Math.atan2(n[0] - a[0], n[1] - a[1]);
  }
  /** the boats tied up, the one at the jetty first */
  moored() { return this.boats.filter((b) => !b.trip).sort((a, b) => a.berth - b.berth); }
  berthAt(k) { return this.route.dock - k * BOAT_GAP; }
  moor(b) { const used = new Set(this.boats.filter((q) => q !== b && !q.trip).map((q) => q.berth)); b.trip = false; b.berth = 0; while (used.has(b.berth)) b.berth++; }
  /** a boat that is waiting, or call an empty one home so nobody ever queues */
  readyBoat() {
    const free = this.moored().find((b) => !this.riderOf(b)); if (free) return free;
    const spare = this.boats.filter((b) => !this.riderOf(b)).sort((a, b) => a.left - b.left)[0];
    if (spare) { this.moor(spare); spare.s = this.berthAt(spare.berth); this.floatBoat(spare); }
    return spare || null;
  }
  boardBoat(p, b) {
    if (!b || this.riderOf(b)) b = this.readyBoat();
    if (!b || !getOn(this.g, p, b, { cam: [8, 1.3, -0.34] })) return;
    const T = this.route.total; b.left = ((this.route.dock - b.s) % T + T) % T; if (b.left < T * 0.5) b.left += T; // all the way round
    b.trip = true; this.g.acts.jingle([7, 12, 16], 0.09, 0.08); this.sitBoat(p, b);
  }
  sitBoat(p, b) {
    p.x = b.x; p.z = b.z; p.y = CHOC + SEAT_BOAT + Math.sin(this.t * 2.2 + b.k) * 0.04; p.yaw = b.yaw; p.vx = p.vy = p.vz = 0; p.speed = SAIL;
    if (p.pad.hit.jump && p.rideT > 0.4) this.leaveBoat(p, b);
  }
  /** the nearest dry spot on the bank: the jetty if we are close to it */
  ashore(b) {
    const W = this.g.world;
    if (Math.hypot(b.x - this.jettyAt.x, b.z - this.jettyAt.z) < 7.5) return [this.jettyAt.x, this.jettyAt.z];
    let best = null;
    for (let r = 3; r < 12 && !best; r += 0.6) for (let k = 0; k < 16; k++) {
      const a = (k / 16) * TAU, x = b.x + Math.sin(a) * r, z = b.z + Math.cos(a) * r;
      if (riverDist(x - LAND.x, z - LAND.z) < 5.2 || W.height(x, z) < CHOC + 0.2) continue;
      const q = { x, z, y: W.height(x, z) }; if (W.push(q, 0.5)) continue;
      best = [x, z]; break;
    }
    return best || [this.jettyAt.x, this.jettyAt.z];
  }
  leaveBoat(p, b) { const [x, z] = this.ashore(b); getOff(this.g, p, x, this.g.world.surface(x, z, CHOC + 2) + 0.2, z); }
  updateBoats(dt) {
    const g = this.g, T = this.route.total, B = g.gfx.bones;
    rowTint(B, BOAT_ROW, 0.2);
    for (const b of this.boats) {
      const rider = this.riderOf(b);
      if (b.trip) {
        const step = Math.min(b.left, (rider ? SAIL : SAIL * 1.6) * dt); b.s += step; b.left -= step;
        if (rider && Math.random() < dt * 8) g.gfx.spawn(b.x - Math.sin(b.yaw) * 1.6, CHOC + 0.1, b.z - Math.cos(b.yaw) * 1.6, (Math.random() - 0.5), 0.9, (Math.random() - 0.5), { size: 0.22, col: CHOC_DROP, life: 0.7, shape: 7, g: 4, add: 0.05 });
        if (b.left <= 1e-3) { // home again
          this.floatBoat(b);
          if (rider) { g.hearts(rider); g.acts.jingle([19, 16, 12, 24], 0.09, 0.08); this.leaveBoat(rider, b); }
          this.moor(b);
        }
      } else { // drift to the berth, forwards or back, whichever is nearer
        const gap = (((this.berthAt(b.berth) - b.s) % T) + T * 1.5) % T - T / 2;
        b.s += clamp(gap, -3 * dt, 5 * dt);
      }
      this.floatBoat(b);
      put3(B, BOAT_ROW, b.k, b.x, CHOC + 0.06 + Math.sin(this.t * 2.2 + b.k) * 0.04, b.z, b.yaw, Math.sin(this.t * 1.7 + b.k * 2) * 0.04);
    }
  }

  // ------------------------------------------------------------ the wafer slide
  boardSlide(p) {
    const ride = {
      t: 0, v: 2.5,
      carry: (q, dt) => {
        ride.v = Math.min(12, ride.v + dt * 6); ride.t += (ride.v * dt) / SLIDE.len;
        const a = slidePoint(ride.t), b = slidePoint(Math.min(1, ride.t + 0.03));
        q.x = wx(a[0]); q.z = wz(a[2]); q.y = a[1] + 0.3; q.vx = q.vy = q.vz = 0; q.speed = ride.v;
        if (ride.t < 0.97) q.yaw = Math.atan2(b[0] - a[0], b[2] - a[2]);
        if (Math.random() < dt * 22) this.g.gfx.spawn(q.x + (Math.random() - 0.5), q.y - 0.4, q.z + (Math.random() - 0.5), 0, 1.2, 0, { size: 0.3, col: RAINBOW[Math.floor(Math.random() * 6)], life: 0.8, shape: 4, add: 0.8 });
        if (ride.t >= 1) this.landSlide(q);
      },
      unride: (q) => getOff(this.g, q, q.x, q.y + 0.2, q.z),
    };
    if (!getOn(this.g, p, ride, { cam: [7.4, 1.3, -0.4] })) return;
    this.g.fx('whoosh', p); ride.carry(p, 0);
  }
  landSlide(p) {
    const g = this.g, a = slidePoint(0.95), b = slidePoint(1), dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1;
    const x = wx(b[0]) + dx / l * 1.4, z = wz(b[2]) + dz / l * 1.4;
    getOff(g, p, x, g.world.surface(x, z, b[1] + 1.5) + 0.25, z);
    p.vx = dx / l * 3; p.vz = dz / l * 3; p.vy = 6.5;
    g.hearts(p); g.acts.jingle([12, 19, 24], 0.07, 0.08); g.burst(x, p.y + 0.5, z, C.blush, 18, 3);
  }

  // ------------------------------------------------------------ the giant cupcake
  bake(p) {
    const g = this.g, at = this.bakeAt, who = Math.max(0, PLAYERS.indexOf(p.brand));
    if (this.stage >= 4 || this.wait > 0) return;
    this.stage++; this.wait = 0.8;
    if (this.stage === 2) this.icing = who;
    if (this.stage === 3) this.topping = who;
    g.acts.jingle([[0, 4], [4, 7, 11], [7, 12, 16], [12, 16, 19, 24]][this.stage - 1], 0.08, 0.1);
    g.fx('pop', p); g.rumble(p, 0.2, 0.4, 100);
    g.burst(at.x, at.y + 0.8 + this.stage * 0.7, at.z, this.stage === 1 ? C.butter : p.brand.color, 20, 3);
    if (this.stage === 4) {
      this.serve = SERVE_FOR; this.cakes++; g.acts.party(at.x, at.y, at.z);
      for (let k = 0; k < 60; k++) this.sprinkleAt(at.x, at.y + 4 + Math.random() * 2, at.z, 2.2);
    }
  }
  updateBake(dt) {
    const g = this.g, at = this.bakeAt, B = g.gfx.bones;
    this.wait -= dt;
    if (this.stage === 4 && (this.serve -= dt) <= 0) { // yum: off it floats in a puff, and an empty stand is ready
      this.stage = 0; this.wait = 1; g.burst(at.x, at.y + 2, at.z, C.butter, 30, 3.5); g.acts.jingle([24, 19, 16], 0.07, 0.07);
    }
    const n = PLAYERS.length, first = this.jellies.length + CANDLES + 1;
    rowTint(B, BAKE_ROW, 0.3, mix(PLAYERS[this.icing].color, C.white, 0.34)); // the icing takes its piper's colour
    rowTint(B, BITS_ROW, 1, PLAYERS[this.topping].color);                     // the topper too; w = 1 lights the flames
    const h = Math.min(dt, 0.033), bounce = this.stage === 4 ? Math.abs(Math.sin(g.sound.beat() * Math.PI)) * 0.1 : 0;
    for (let b = 0; b < PART.count + n; b++) {
      const top = b - PART.count;
      const w = top >= 0 ? (this.stage >= 3 && top === this.topping ? 1 : 0) : this.stage >= (b === PART.frost ? 2 : b === PART.sprinkles ? 4 : 1) ? 1 : 0;
      this.popV[b] += ((w - this.pop[b]) * 170 - this.popV[b] * 13) * h; this.pop[b] = clamp(this.pop[b] + this.popV[b] * h, 0, 1.4);
      if (!w && this.pop[b] < 0.03) this.pop[b] = this.popV[b] = 0;
      const k = this.pop[b], y = at.y + bounce + (1 - Math.min(1, k)) * 1.6;
      if (top >= 0) put3(B, BITS_ROW, first + top, at.x, y, at.z, at.yaw + Math.sin(this.t * 1.5) * 0.5, 0, k);
      else put3(B, BAKE_ROW, b, at.x, y, at.z, at.yaw, 0, k);
    }
  }

  // ------------------------------------------------------------ make a wish
  blow(p) {
    const g = this.g, c = this.crown;
    if (this.wish > 0) return;
    this.wish = 3.6; this.wishes++; this.lit.fill(false); g.fx('flutter', p); g.acts.jingle([19, 17, 16, 12], 0.12, 0.07);
    for (let k = 0; k <= CANDLES; k++) {
      const [x, y, z] = this.flameAt(k);
      for (let i = 0; i < 5; i++) g.gfx.spawn(x + (Math.random() - 0.5) * 0.3, y, z + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.6, 0.9 + Math.random(), (Math.random() - 0.5) * 0.6, { size: 0.3, col: [0.92, 0.88, 1], life: 1.6, shape: 0, add: 0.25 });
    }
    for (const q of g.players) if (q.mode === 'foot' && Math.hypot(q.x - c.x, q.z - c.z) < 7) g.hearts(q);
  }
  flameAt(k) {
    const c = this.crown;
    if (k === CANDLES) return [c.x, c.y + BIG_CANDLE + 0.2, c.z];
    const [x, z] = candleAt(k); return [c.x + x, c.y + 1.8, c.z + z];
  }
  updateCandles(dt) {
    const g = this.g, B = g.gfx.bones, c = this.crown;
    if (this.wish > 0) {
      const was = this.wish; this.wish -= dt;
      for (let k = 0; k <= CANDLES; k++) { // one by one, the little flames come back
        const when = 2.0 - (k + 1) * 0.2;
        if (was > when && this.wish <= when && !this.lit[k]) { this.lit[k] = true; g.acts.note(523.25 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19][k] / 12), 0.5, 0.09, 'triangle'); g.burst(...this.flameAt(k), C.butter, 6, 1.2); }
      }
      if (this.wish <= 0) { this.wish = 0; this.lit.fill(true); g.acts.party(c.x, c.y + 2, c.z); }
    }
    const first = this.jellies.length;
    for (let k = 0; k <= CANDLES; k++) {
      const [x, y, z] = this.flameAt(k), f = this.lit[k] ? 1 + 0.14 * Math.sin(this.t * 13 + k * 3) + 0.08 * Math.sin(this.t * 29 + k) : 0;
      put3(B, BITS_ROW, first + k, x, y, z, this.t * 0.7 + k, Math.sin(this.t * 5 + k) * 0.09, f);
    }
  }

  // ------------------------------------------------------------ jellies
  updateJellies(dt) {
    const g = this.g, B = g.gfx.bones, h = Math.min(dt, 0.033);
    for (const j of this.jellies) {
      const top = j.y + JELLY_H * j.size;
      for (const p of g.players) {
        const d = Math.hypot(p.x - j.x, p.z - j.z);
        if (p.mode !== 'foot' || d > 2.1 * j.size) continue;
        if (p.vy > 16 && d < 1.7 * j.size && p.y < top + 1.2 && Math.abs(j.v) < 1) { // boing!
          j.v = 4.6; j.lean = clamp((p.x - j.x) / j.size, -1, 1); g.acts.note(196 + j.k * 22, 0.3, 0.11, 'sine');
          g.burst(j.x, top, j.z, JELLY_TONES[j.k % JELLY_TONES.length], 10, 2.6);
        } else if (p.speed > 3 && p.y < top - 0.4 && d < 1.8 * j.size && Math.abs(j.v) < 0.4) { j.v = 1.4; j.lean = clamp((p.x - j.x), -1, 1); }
      }
      j.v += (-j.w * 150 - j.v * 3.4) * h; j.w = clamp(j.w + j.v * h, -0.4, 0.4);
      const idle = Math.sin(this.t * 2.1 + j.k * 1.7) * 0.018, w = j.w + idle, sy = (1 - w) * j.size, sx = (1 + w * 0.55) * j.size, o = BITS_ROW * ROW_W * 4 + (BONE0 + j.k * 3) * 4;
      B[o] = sx; B[o + 1] = j.w * j.lean * 0.6 * j.size; B[o + 2] = 0; B[o + 3] = j.x;
      B[o + 4] = 0; B[o + 5] = sy; B[o + 6] = 0; B[o + 7] = j.y;
      B[o + 8] = 0; B[o + 9] = 0; B[o + 10] = sx; B[o + 11] = j.z;
    }
  }

  // ------------------------------------------------------------ sprinkles
  sprinkleAt(x, y, z, spread) {
    this.g.gfx.spawn(x + (Math.random() - 0.5) * spread * 2, y, z + (Math.random() - 0.5) * spread * 2, (Math.random() - 0.5) * 0.6, -0.4, (Math.random() - 0.5) * 0.6,
      { size: 0.17 + Math.random() * 0.08, col: RAINBOW[Math.floor(Math.random() * 6)], life: 2.2, shape: 3, g: 1.5, spin: (Math.random() - 0.5) * 9, add: 0.15 });
  }
  updateTreats(dt) {
    const g = this.g;
    for (const p of g.players) {
      const lx = p.x - LAND.x, lz = p.z - LAND.z;
      if (Math.hypot(lx, lz) > 90) continue;
      if (p.dance >= 0 || (p.emote === 'cheer' && p.host)) { // dance and it rains sprinkles
        for (let k = 0, n = dt * 30 + Math.random(); k < n - 0.5; k++) this.sprinkleAt(p.x, p.footY + 4.2 + Math.random() * 1.2, p.z, 2.4);
        this.rain += dt;
      }
      if (p.mode === 'foot' && p.speed > 1.5 && p.y < CHOC - 0.1 && riverDist(lx, lz) < 4.4 && Math.random() < dt * 14) // splashing in chocolate
        g.gfx.spawn(p.x, CHOC + 0.05, p.z, (Math.random() - 0.5) * 2.4, 1.6 + Math.random() * 1.4, (Math.random() - 0.5) * 2.4, { size: 0.2, col: CHOC_DROP, life: 0.8, shape: 7, g: 7, add: 0.02 });
    }
    // twinkles that say "something here"
    for (const [x, y, z] of [[this.bakeAt.x, this.bakeAt.y + 2, this.bakeAt.z], [this.slideTop[0], this.slideTop[1] + 3.2, this.slideTop[2]], [this.jettyAt.x, CHOC + 3, this.jettyAt.z], [this.cupAt.x, this.cupAt.y + 7.4, this.cupAt.z]]) g.acts.twinkle(dt, x, y, z, C.butter, 4, 0.7);
  }

  /** busy: a child is within 130 m. Do nothing dear when nobody is */
  update(dt, busy) {
    if (!busy) return;
    this.t += dt;
    this.updateCups(dt); this.updateBoats(dt); this.updateBake(dt); this.updateJellies(dt); this.updateCandles(dt); this.updateTreats(dt);
  }

  /** put(x, y, z, reach, { icon, text, go }) in world coordinates */
  offer(p, put) {
    const g = this.g;
    if (Math.hypot(p.x - this.cupAt.x, p.z - this.cupAt.z) < 9.5 && Math.abs(p.y - this.cupAt.y) < 1.5) {
      const c = this.freeCup(p); if (c) put(p.x, p.y, p.z, 3, { icon: '🫖', text: 'Ride a teacup', go: () => this.boardCup(p, c) });
    }
    {
      const near = Math.hypot(p.x - this.jettyAt.x, p.z - this.jettyAt.z), berth = this.moored().find((b) => !this.riderOf(b));
      if (near < 6.5 && Math.abs(p.y - 3.5) < 2) put(p.x, p.y, p.z, 3, { icon: '⛵', text: 'Sail the river', go: () => this.boardBoat(p, berth) });
      else for (const b of this.boats) if (!this.riderOf(b) && Math.hypot(p.x - b.x, p.z - b.z) < 2.6) put(b.x, p.y, b.z, 2.8, { icon: '⛵', text: 'Climb aboard', go: () => this.boardBoat(p, b) });
    }
    put(this.slideTop[0], this.slideTop[1] - 0.3, this.slideTop[2], 3.2, { icon: '🛝', text: 'Whee!', go: () => this.boardSlide(p) });
    if (this.stage < 4 && this.wait <= 0) {
      const at = this.bakeAt, s = STEPS[this.stage];
      if (Math.hypot(p.x - at.x, p.z - at.z) < 3.8) put(p.x, p.y, p.z, 2, { icon: s.icon, text: s.text, go: () => this.bake(p) });
    }
    const c = this.crown;
    if (!this.wish && p.y > c.y - 0.6 && p.y < c.y + 3 && Math.hypot(p.x - c.x, p.z - c.z) < 3.4) put(p.x, p.y, p.z, 2, { icon: '🎂', text: 'Make a wish', go: () => this.blow(p) });
  }

  draw(D, blob) {
    const at = this.cupAt, b = this.bakeAt, c = this.crown;
    D.push({ mesh: 'sweetcups', low: 'sweetcupsL', rows: [CUP_ROW], spots: [[at.x, at.y + 0.5, at.z]], r: CUP_R + 2, near: 30, far: 220 });
    let x = 0, z = 0; for (const q of this.boats) { x += q.x / BOATS; z += q.z / BOATS; }
    let r = 0; for (const q of this.boats) r = Math.max(r, Math.hypot(q.x - x, q.z - z));
    D.push({ mesh: 'sweetboats', low: 'sweetboatsL', rows: [BOAT_ROW], spots: [[x, CHOC + 0.6, z]], r: r + 3, near: 28 + r, far: 180 + r });
    D.push({ mesh: 'sweetbake', low: 'sweetbakeL', rows: [BAKE_ROW], spots: [[b.x, b.y + 2, b.z]], r: 3.4, near: 26, far: 200 });
    D.push({ mesh: 'sweettops', low: 'sweettopsL', rows: [BITS_ROW], spots: [[b.x, b.y + 3.5, b.z]], r: 2, near: 26, far: 200 });
    const j = this.jellies, mid = j[1];
    D.push({ mesh: 'sweetjellies', low: 'sweetjelliesL', rows: [BITS_ROW], spots: [[mid.x, mid.y + 1, mid.z]], r: 16, near: 40, far: 200 });
    D.push({ mesh: 'sweetflames', low: 'sweetflamesL', rows: [BITS_ROW], spots: [[c.x, c.y + 2.5, c.z]], r: 6, near: 45, far: 260 });
  }
}
