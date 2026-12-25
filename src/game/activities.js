// Five things to do a few steps from spawn. None keeps score, none can be lost, and none can be
// spoiled: balls float home, rides let go the moment a child pushes the stick, friends always
// come back. Nothing here is saved.
//
//  * Blossom Carousel: stand still on it (or press Use) to ride a swan. Dancing spins it faster.
//  * Heart Goal: run into a ball. Any goal is a party for everybody.
//  * Rainbow Slide: walk up the steps, whee down the other side.
//  * Petal Piano: every key sings when you step, jump or dance on it.
//  * Peekaboo Pots: go close and somebody pops up. Find all five for a party.
//
// Each is a small class with update(dt); add a sixth to the list in Activities.
import { aff, clamp, damp, dampAngle, TAU } from '../core/math.js';
import { C, mix } from '../brand.js';
import { BONE0, ROW_W } from '../gfx/layout.js';
import { buildCarousel, buildBalls, buildFriends, FRIENDS } from '../actors/playthings.js';
import { CAROUSEL, PITCH, SLIDE, PIANO, POTS, RAINBOW, keyX, potAt, chuteHeight } from '../world/playground.js';

export const ACT_ROW = { carousel: 54, balls: 55, friends: 56 }; // bone rows (54..63 were free)

const SPIN_IDLE = 0.12, SPIN_RIDE = 0.5, SPIN_DANCE = 0.8;   // carousel, radians per second
const SEAT_AFTER = 0.7, SEAT_REACH = 1.9;                    // stand still this long, this close, to hop on
const SWAN_SIZE = 0.68;                                      // walkers are nudged this far off a swan

const BALL_G = 15, BOUNCE = 0.62, KICK_MIN = 3.6, ROAM = 14; // ball feel, and how far it may stray
const LAZY = 6;                                              // a ball left away from home this long floats back
const GOAL_REST = 1.8, FLOAT_HOME = 1.2;

const SLIDE_TOP_SPEED = 11, SLIDE_MAX = 4;                   // m/s, and never longer than this many seconds

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];                   // pentatonic: every mash sounds nice
const WHOLE_RAINBOW = 25;                                    // all eight keys within this many seconds: a party

const PEEK_REACH = 2.3, PEEK_STAY = 1.6, PEEK_PARTY = 6;
const HIDE_DEPTH = 0.52;                                     // how far down in the pot a hiding friend sits
const NOTICE = 40;                                           // only twinkle when somebody could see it

const HUB = [CAROUSEL.x, CAROUSEL.z];                        // what a rider's camera looks at
const hz = (semi) => 261.63 * Math.pow(2, semi / 12);
const VOICE = ['triangle', 'sine', 'sine', 'triangle', 'sine'];      // a slightly different piano for each player

/** write one bone of an act row: any position, any turn, any size */
const bone = (out, row, b, x, y, z, yaw = 0, roll = 0, s = 1) =>
  aff(out, row * ROW_W * 4 + (BONE0 + b * 3) * 4, x, y, z, 0, yaw, roll, s);
const rowTint = (out, row, glow) => {
  const o = row * ROW_W * 4;
  out[o] = out[o + 1] = out[o + 2] = 1; out[o + 3] = glow; out[o + 4] = 0;
};

export class Activities {
  constructor(game) {
    this.g = game; this.t = 0;
    this.carousel = new Carousel(this); this.ball = new BallGame(this); this.slide = new Slide(this);
    this.piano = new Piano(this); this.peekaboo = new Peekaboo(this);
    this.all = [this.carousel, this.ball, this.slide, this.piano, this.peekaboo];
  }
  build(G) {
    for (const [name, f] of [['merry', buildCarousel], ['balls', buildBalls], ['peeps', buildFriends]]) {
      G.setMesh(name, f(1)); G.setMesh(name + 'L', f(0.5));
    }
  }
  update(dt) { this.t += dt; for (const a of this.all) a.update(dt); }
  draw(D, blob) { for (const a of this.all) a.draw?.(D, blob); }
  offer(p, put) { this.carousel.offer(p, put); }
  unride(p) { this.carousel.hopOff(p); }

  // ------------------------------------------------------------ shared
  note(f, len, vol, type = 'sine', delay = 0) {
    const s = this.g.sound;
    if (s.ctx && s.ctx.state === 'running') s.tone(f, s.ctx.currentTime + delay, len, vol, { type, to: s.sfx });
  }
  jingle(semis, gap = 0.09, vol = 0.1) { semis.forEach((n, k) => this.note(hz(n), 0.6, vol, 'triangle', k * gap)); }
  anyNear(x, z, r) { for (const p of this.g.players) if (Math.hypot(p.x - x, p.z - z) < r) return p; return null; }
  /** an occasional twinkle that says "something here" */
  twinkle(dt, x, y, z, col, shape = 4, rate = 0.8) {
    if (Math.random() > dt * rate || !this.anyNear(x, z, NOTICE)) return;
    this.g.gfx.spawn(x + Math.random() - 0.5, y, z + Math.random() - 0.5, 0, 0.6, 0,
      { size: 0.3, col, life: 1.4, shape, add: 0.5, spin: 2 });
  }
  /** something good happened, to everybody */
  party(x, y, z) {
    const g = this.g, P = g.players;
    this.jingle([0, 4, 7, 12, 16, 19]); g.flash = 0.06;
    for (let k = 0; k < 3; k++) {
      const col = P.length ? P[k % P.length].brand.color : C.rose;
      g.firework(x + (k - 1) * 3.5, y + 6 + (k & 1) * 2, z, col, k * 0.35, k === 1 ? 0 : undefined);
    }
    for (const p of P) {
      g.burst(p.x, p.y + 1.6, p.z, p.brand.color, 12, 2.4); g.rumble(p, 0.3, 0.6, 250);
      if (p.mode === 'foot' && p.grounded && p.speed < 0.5 && p.dance < 0 && !p.ui && Math.hypot(p.x - x, p.z - z) < 16) {
        p.emote = 'cheer'; p.emoteT = 1.8;
      }
    }
    if (P.length) for (let k = 0; k < 10; k++) { // a ring of blossom in everyone's colours
      const a = (k / 10) * TAU, p = P[k % P.length];
      if (g.paint.stamp(x + Math.cos(a) * 3.5, z + Math.sin(a) * 3.5, 2.4, p.brand.color, p.slot)) g.dirtySave = true;
    }
    for (const c of g.puffs) if (c.pal === null && !c.lead && Math.hypot(c.x - x, c.z - z) < 28) { // Puffkins come to see
      c.gx = x + (Math.random() - 0.5) * 6; c.gz = z + (Math.random() - 0.5) * 6; c.t = 5;
    }
  }
}

// ---------------------------------------------------------------- Blossom Carousel
export class Carousel {
  constructor(acts) {
    this.a = acts; this.angle = 0; this.speed = SPIN_IDLE; this.t = 0; this.tune = 0; this.step = 0; this.riders = 0;
    this.gy = acts.g.world.height(CAROUSEL.x, CAROUSEL.z); this.at = [0, 0, 0, 0];
  }
  bob(k) { return 0.14 + 0.11 * Math.sin(this.t * 2.2 + k * 2.1) * clamp(this.speed * 2.5, 0.3, 1); }
  /** where swan k is now: x, height of its feet, z, and the way it faces */
  swan(k, out = this.at) {
    const a = this.angle + (k / CAROUSEL.seats) * TAU;
    out[0] = CAROUSEL.x + Math.sin(a) * CAROUSEL.seatR; out[1] = this.gy + CAROUSEL.deck + this.bob(k);
    out[2] = CAROUSEL.z + Math.cos(a) * CAROUSEL.seatR; out[3] = a + Math.PI / 2;
    return out;
  }
  taken(k) { for (const p of this.a.g.players) if (p.mode === 'merry' && !p.farm && p.swan === k) return true; return false; }
  freeSwan(p, reach) {
    let best = -1, bd = reach;
    for (let k = 0; k < CAROUSEL.seats; k++) {
      if (this.taken(k)) continue;
      const s = this.swan(k), d = Math.hypot(p.x - s[0], p.z - s[2]);
      if (d < bd) { bd = d; best = k; }
    }
    return best;
  }
  onDeck(p) {
    return p.mode === 'foot' && !p.comet && p.grounded && Math.abs(p.y - this.gy - CAROUSEL.deck) < 0.25
      && Math.hypot(p.x - CAROUSEL.x, p.z - CAROUSEL.z) < CAROUSEL.r;
  }
  offer(p, put) {
    if (!this.onDeck(p)) return;
    const k = this.freeSwan(p, SEAT_REACH + 0.4); if (k < 0) return;
    const [x, y, z] = this.swan(k);
    put(x, y, z, SEAT_REACH + 0.6, { icon: '🦢', text: 'Ride the swan', go: () => this.board(p, k) });
  }
  board(p, k) {
    p.board('merry'); p.hopFrom.y -= 0.78; // board() lifts for a saddle; a swan sits low
    p.swan = k; p.swanT = 0; p.emote = null; p.deckWait = 0; p.hub = HUB;
    const g = this.a.g; g.fx('mount', p); g.rumble(p, 0.15, 0.35, 90); this.a.jingle([12, 16, 19], 0.07, 0.07);
    this.seat(p);
  }
  seat(p) {
    const s = this.swan(p.swan);
    p.x = s[0]; p.y = s[1]; p.z = s[2]; p.yaw = p.moveYaw = s[3];
    p.vx = p.vy = p.vz = p.speed = 0; p.grounded = true; p.gliding = false; p.dance = -1;
  }
  hopOff(p) {
    if (p.mode !== 'merry') return;
    const a = this.angle + (p.swan / CAROUSEL.seats) * TAU, W = this.a.g.world;
    p.mode = 'foot'; p.hopFrom = null; p.emote = null; p.swanRest = true; p.deckWait = 0;
    p.x = CAROUSEL.x + Math.sin(a) * (CAROUSEL.r + 0.7); p.z = CAROUSEL.z + Math.cos(a) * (CAROUSEL.r + 0.7);
    p.y = W.surface(p.x, p.z, p.y + 1) + 0.3; p.vx = p.vz = 0; p.vy = 4.5; p.grounded = false; p.coyote = 0; p.flutter = 1;
    W.push(p, 0.35); this.a.g.fx('jump', p);
  }
  update(dt) {
    const g = this.a.g; this.t += dt;
    let riders = 0, dancers = 0;
    for (const p of g.players) {
      if (p.farm) continue; // riding something at the farm instead
      if (p.mode === 'merry') riders++;
      else if (p.dance >= 0 && this.onDeck(p)) dancers++;
    }
    if (riders > this.riders) this.tune = 0;
    this.riders = riders;
    this.speed = damp(this.speed, dancers ? SPIN_DANCE : riders ? SPIN_RIDE : SPIN_IDLE, 1.4, dt);
    const turn = this.speed * dt, c = Math.cos(turn), s = Math.sin(turn); this.angle = (this.angle + turn) % TAU;

    for (const p of g.players) {
      if (p.farm) continue;
      if (p.mode === 'merry') { this.ride(p, dt); continue; }
      if (!this.onDeck(p)) { if (p.mode === 'foot' && p.grounded) p.swanRest = false; p.deckWait = 0; continue; }
      if (p.ui) continue; // choosing clothes: hold still
      // carried round with the floor; walking still works as usual
      const dx = p.x - CAROUSEL.x, dz = p.z - CAROUSEL.z;
      p.x = CAROUSEL.x + dx * c + dz * s; p.z = CAROUSEL.z - dx * s + dz * c; p.yaw += turn;
      for (let k = 0; k < CAROUSEL.seats; k++) {
        const w = this.swan(k), ex = p.x - w[0], ez = p.z - w[2], d = Math.hypot(ex, ez);
        if (d < SWAN_SIZE && d > 1e-3) { p.x = w[0] + (ex / d) * SWAN_SIZE; p.z = w[2] + (ez / d) * SWAN_SIZE; }
      }
      const still = Math.hypot(p.pad.x, p.pad.y) < 0.15 && p.speed < 0.6 && p.dance < 0;
      if (!still) { p.deckWait = 0; if (Math.hypot(p.pad.x, p.pad.y) > 0.4) p.swanRest = false; continue; }
      p.deckWait = (p.deckWait || 0) + dt;
      if (!p.swanRest && p.deckWait > SEAT_AFTER) { const k = this.freeSwan(p, SEAT_REACH); if (k >= 0) this.board(p, k); }
    }

    if (riders && (this.tune -= dt) <= 0) { // a little music box while somebody is aboard
      this.tune = 0.42; const i = this.step++ % 16, n = [0, 2, 4, 7, 4, 2, 4, 9, 7, 4, 2, 0, 2, 4, 2, -3][i];
      this.a.note(hz(n + 12), 0.7, 0.05); if (i % 4 === 0) this.a.note(hz(n), 0.9, 0.035, 'triangle');
    }
    if (riders && Math.random() < dt * 4) {
      const q = Math.random() * TAU;
      g.gfx.spawn(CAROUSEL.x + Math.sin(q) * 3.9, this.gy + CAROUSEL.roof - 0.2, CAROUSEL.z + Math.cos(q) * 3.9,
        0, -0.5, 0, { size: 0.3, col: RAINBOW[Math.floor(Math.random() * 6)], life: 1.6, shape: 4, add: 0.7 });
    }
    const B = g.gfx.bones, row = ACT_ROW.carousel;
    rowTint(B, row, 0.3 + (riders ? 0.5 : 0) + (g.env?.night || 0) * 0.4);
    bone(B, row, 0, CAROUSEL.x, this.gy, CAROUSEL.z, this.angle);
    for (let k = 0; k < CAROUSEL.seats; k++) { const w = this.swan(k); bone(B, row, k + 1, w[0], w[1], w[2], w[3]); }
  }
  draw(D) {
    const spots = [[CAROUSEL.x, this.gy + 3, CAROUSEL.z]];
    D.push({ mesh: 'merry', low: 'merryL', rows: [ACT_ROW.carousel], spots, r: 6, near: 30, far: 300 });
  }
  ride(p, dt) {
    p.swanT += dt;
    if (!p.ui && p.swanT > 0.5 && (Math.hypot(p.pad.x, p.pad.y) > 0.4 || p.pad.hit.jump)) { this.hopOff(p); return; }
    this.seat(p);
  }
}

// ---------------------------------------------------------------- Heart Goal
export class BallGame {
  constructor(acts) {
    this.a = acts; this.q = { x: 0, y: 0, z: 0 }; this.goals = 0;
    const W = acts.g.world;
    this.balls = PITCH.balls.map((b, k) => {
      const hy = W.height(b.x, b.z) + b.r;
      return {
        k, r: b.r, hx: b.x, hy, hz: b.z, x: b.x, y: hy, z: b.z, vx: 0, vy: 0, vz: 0, pz: b.z, px: b.x,
        state: 'play', t: 0, idle: 0, quiet: 0, who: null, mx: b.x, mz: b.z, from: [0, 0, 0],
        R: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]),
      };
    });
  }
  home(b) { b.state = 'home'; b.t = 0; b.idle = 0; b.from[0] = b.x; b.from[1] = b.y; b.from[2] = b.z; }
  thud(b, vol) { if (b.quiet > 0) return; b.quiet = 0.22; this.a.note(b.r > 0.6 ? 196 : 294, 0.18, vol, 'sine'); }
  kicks(b) {
    const g = this.a.g;
    for (const p of g.players) {
      if (p.ui || p.comet || p.mode === 'wheel' || p.mode === 'merry' || p.mode === 'ride') continue;
      const reach = b.r + (p.mode === 'car' ? 1.5 : p.mode === 'pony' ? 0.9 : 0.42);
      const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz), feet = p.mode === 'foot' ? p.y : p.ride.y;
      if (d >= reach || feet > b.y + b.r + 0.1 || feet + 1.7 < b.y - b.r) continue;
      b.who = p; b.idle = 0;
      if (p.mode === 'foot' && p.vy < -3 && feet > b.y && d < b.r + 0.3) { // land on it: boing!
        p.vy = 10; p.flutter = 1; b.vy = -3; g.fx('boing', p); g.burst(b.x, b.y + b.r, b.z, p.brand.color, 8, 2);
        continue;
      }
      const nx = d > 0.02 ? dx / d : Math.sin(p.yaw), nz = d > 0.02 ? dz / d : Math.cos(p.yaw);
      b.x = p.x + nx * reach; b.z = p.z + nz * reach;
      const push = Math.max(KICK_MIN, (p.speed || 0) * 1.25), along = b.vx * nx + b.vz * nz;
      if (along < push) { b.vx += nx * (push - along); b.vz += nz * (push - along); }
      if (b.quiet <= 0 && b.vy < 1) {
        b.vy = 2.2 + Math.min(p.speed || 0, 12) * 0.3; this.thud(b, 0.16); g.rumble(p, 0.25, 0.3, 80);
        g.burst(p.x + nx * 0.5, b.y - b.r + 0.2, p.z + nz * 0.5, p.brand.color, 5, 1.5);
      }
    }
  }
  roll(b, dt) {
    const W = this.a.g.world, q = this.q, v = Math.hypot(b.vx, b.vy, b.vz);
    const n = clamp(Math.ceil((v * dt) / (b.r * 0.4)), 1, 6), h = dt / n;
    for (let k = 0; k < n; k++) {
      b.vy -= BALL_G * h; b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h;
      q.x = b.x; q.z = b.z; q.y = b.y - b.r;
      if (W.push(q, b.r, b.r * 2, 0.35)) { // bounce off walls, trees and posts
        let nx = q.x - b.x, nz = q.z - b.z; const l = Math.hypot(nx, nz);
        if (l > 1e-5) {
          nx /= l; nz /= l; const into = b.vx * nx + b.vz * nz;
          if (into < 0) { b.vx -= (1 + BOUNCE) * into * nx; b.vz -= (1 + BOUNCE) * into * nz; if (into < -2) this.thud(b, 0.08); }
        }
        b.x = q.x; b.z = q.z;
      }
      const floor = Math.max(W.surface(b.x, b.z, b.y - b.r, 0.5), -0.3) + b.r;
      if (b.y <= floor) {
        b.y = floor;
        if (b.vy < -2.2) { b.vy = -b.vy * BOUNCE; this.thud(b, 0.07); } else b.vy = 0;
        const drag = Math.exp(-0.9 * h); b.vx *= drag; b.vz *= drag;
      }
    }
  }
  /** turn the ball to match the ground it has covered */
  spin(b, dx, dz) {
    const d = Math.hypot(dx, dz); if (d < 1e-5) return;
    const x = dz / d, z = -dx / d, a = d / b.r, c = Math.cos(a), s = Math.sin(a), R = b.R;
    for (let col = 0; col < 3; col++) { // rotate each column about the axis (x, 0, z)
      const u = R[col], v = R[3 + col], w = R[6 + col], dot = (x * u + z * w) * (1 - c);
      R[col] = u * c - z * v * s + x * dot; R[3 + col] = v * c + (z * u - x * w) * s; R[6 + col] = w * c + x * v * s + z * dot;
    }
    // keep it square, or rounding would slowly squash the ball
    const l0 = Math.hypot(R[0], R[1], R[2]); R[0] /= l0; R[1] /= l0; R[2] /= l0;
    const k = R[0] * R[3] + R[1] * R[4] + R[2] * R[5]; R[3] -= k * R[0]; R[4] -= k * R[1]; R[5] -= k * R[2];
    const l1 = Math.hypot(R[3], R[4], R[5]); R[3] /= l1; R[4] /= l1; R[5] /= l1;
    R[6] = R[1] * R[5] - R[2] * R[4]; R[7] = R[2] * R[3] - R[0] * R[5]; R[8] = R[0] * R[4] - R[1] * R[3];
  }
  goal(b) {
    const G = PITCH.goal, g = this.a.g;
    b.state = 'goal'; b.t = 0; b.vx *= 0.2; b.vz *= 0.2; this.goals++; // only used by tests: there is no score
    this.a.party(G.x, g.world.height(G.x, G.z), G.z);
    for (let k = 0; k < 24; k++) {
      g.gfx.spawn(G.x + (Math.random() - 0.5) * G.w, b.y + Math.random() * 2.5, G.z + 0.2,
        (Math.random() - 0.5) * 3, 2 + Math.random() * 3, -1 - Math.random() * 3,
        { size: 0.3, col: RAINBOW[k % 6], life: 1.8, shape: k % 3 ? 3 : 2, g: 4, spin: 5, add: 0.2 });
    }
  }
  update(dt) {
    const g = this.a.g, G = PITCH.goal;
    for (const b of this.balls) {
      b.quiet -= dt;
      const ox = b.x, oz = b.z;
      if (b.state === 'home') { // float back, trailing sparkles
        b.t += dt / FLOAT_HOME; const k = clamp(b.t, 0, 1), e = k * k * (3 - 2 * k);
        b.x = b.from[0] + (b.hx - b.from[0]) * e; b.z = b.from[2] + (b.hz - b.from[2]) * e;
        b.y = b.from[1] + (b.hy - b.from[1]) * e + Math.sin(k * Math.PI) * 4;
        if (Math.random() < dt * 20) {
          g.gfx.spawn(b.x, b.y, b.z, 0, 0, 0, { size: 0.3, col: C.butter, life: 0.7, shape: 4, add: 0.8 });
        }
        if (k >= 1) { b.state = 'play'; b.vx = b.vy = b.vz = 0; this.thud(b, 0.1); }
      } else {
        if (b.state === 'play') this.kicks(b);
        this.roll(b, dt);
        if (b.state === 'goal') {
          if (b.z > G.z + G.depth - b.r) { b.z = G.z + G.depth - b.r; b.vz = 0; } // caught by the net
          if ((b.t += dt) > GOAL_REST) this.home(b);
        } else {
          const floor = g.world.height(b.x, b.z);
          if (b.pz <= G.z && b.z > G.z && Math.abs(b.x - G.x) < G.w / 2 && b.y - floor < G.h) this.goal(b);
          const away = Math.hypot(b.x - b.hx, b.z - b.hz), slow = Math.hypot(b.vx, b.vz) < 0.4;
          b.idle = slow && away > 2.5 ? b.idle + dt : 0;
          // strayed, forgotten or wedged somewhere high: it comes back by itself
          if (away > ROAM || b.idle > LAZY || b.y - floor > 9) this.home(b);
          // dancers make a nearby ball hop along
          else if (slow && b.vy === 0 && Math.random() < dt * 3) {
            for (const p of g.players) if (p.dance >= 0 && Math.hypot(p.x - b.x, p.z - b.z) < 5) { b.vy = 4; break; }
          }
        }
      }
      this.spin(b, b.x - ox, b.z - oz);
      const moved = Math.hypot(b.x - b.mx, b.z - b.mz);
      if (moved > 0.8 && b.state === 'play') { // it leaves flowers in the colour of whoever sent it
        b.mx = b.x; b.mz = b.z;
        const low = b.who && b.y - g.world.height(b.x, b.z) < b.r + 0.5;
        if (low && g.paint.stamp(b.x, b.z, 1.4 + b.r, b.who.brand.color, b.who.slot)) g.dirtySave = true;
      }
      b.pz = b.z;
    }
    // the two balls bump each other
    const [a, b] = this.balls, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz), R = a.r + b.r;
    if (d < R && d > 1e-3 && a.state === 'play' && b.state === 'play') {
      const nx = dx / d, nz = dz / d, o = (R - d) / 2, rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
      a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o;
      if (rel < 0) {
        a.vx += nx * rel * 0.8; a.vz += nz * rel * 0.8; b.vx -= nx * rel * 0.8; b.vz -= nz * rel * 0.8;
        this.thud(a, 0.08);
      }
    }
    const B = g.gfx.bones, row = ACT_ROW.balls;
    rowTint(B, row, 0);
    for (const q of this.balls) {
      const o = row * ROW_W * 4 + (BONE0 + q.k * 3) * 4, M = q.R;
      for (let r = 0; r < 3; r++) { B[o + r * 4] = M[r * 3]; B[o + r * 4 + 1] = M[r * 3 + 1]; B[o + r * 4 + 2] = M[r * 3 + 2]; }
      B[o + 3] = q.x; B[o + 7] = q.y; B[o + 11] = q.z;
      this.a.twinkle(dt, q.x, q.y + q.r + 0.3, q.z, C.butter, 4, 0.5);
    }
  }
  draw(D, blob) {
    const [a, b] = this.balls, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, r = Math.hypot(a.x - b.x, a.z - b.z) / 2 + 4;
    D.push({ mesh: 'balls', low: 'ballsL', rows: [ACT_ROW.balls], spots: [[x, (a.y + b.y) / 2, z]], r, near: 30, far: 200 });
    for (const q of this.balls) blob(q.x, q.y - q.r, q.z, q.r * 1.1, 0.55);
  }
}

// ---------------------------------------------------------------- Rainbow Slide
export class Slide {
  constructor(acts) { this.a = acts; this.gy = acts.g.world.height(SLIDE.x, SLIDE.z); this.last = null; this.lastAt = -9; }
  update(dt) {
    const g = this.a.g;
    for (const p of g.players) {
      if (p.mode !== 'foot' || p.comet || p.ui) { p.slide = 0; continue; }
      const lx = p.x - SLIDE.x, t = (SLIDE.z - p.z - SLIDE.deck) / SLIDE.chute;
      const near = Math.abs(lx) < SLIDE.width + 0.25 && t > 0 && t < 1.05;
      if (!p.slide) {
        if (!near || t > 0.75 || !p.grounded || Math.abs(p.y - this.gy - chuteHeight(t)) > 0.4) continue;
        p.slide = 1e-3; g.fx('whoosh', p); g.rumble(p, 0.15, 0.5, 350);
      }
      p.slide += dt;
      if (t > 0.95) { this.land(p); continue; }
      if (!near || p.slide > SLIDE_MAX) { p.slide = 0; continue; } // whatever happened, control comes back
      p.vz = -Math.min(SLIDE_TOP_SPEED, 3.5 + p.slide * 10); p.vx = -lx * 4; p.yaw = p.moveYaw = Math.PI;
      p.emote = 'sit'; p.emoteT = 0.15; p.dance = -1;
      if (Math.random() < dt * 25) g.gfx.spawn(p.x + (Math.random() - 0.5), p.y + 0.2, p.z + 0.4, 0, 1, 1,
        { size: 0.3, col: RAINBOW[Math.floor(Math.random() * 6)], life: 0.8, shape: 4, add: 0.8 });
    }
    this.a.twinkle(dt, SLIDE.x, this.gy + SLIDE.top + 3.6, SLIDE.z, C.butter);
  }
  land(p) {
    const g = this.a.g;
    p.slide = 0; p.emote = null; p.vy = 5.5; p.vz = -4; p.grounded = false; p.coyote = 0;
    g.hearts(p); this.a.jingle([12, 19, 24], 0.07, 0.08);
    // two friends arriving together get a firework
    if (this.last !== p && this.last && this.a.t - this.lastAt < 2) g.firework(p.x, p.y + 7, p.z, p.brand.color, 0, 0);
    this.last = p; this.lastAt = this.a.t;
  }
}

// ---------------------------------------------------------------- Petal Piano
export class Piano {
  constructor(acts) {
    this.a = acts; this.gy = acts.g.world.height(PIANO.x, PIANO.z); this.beat = 0; this.played = 0;
    this.lit = new Float64Array(PIANO.keys).fill(-1e9);
  }
  /** which key is under this child, or -1 */
  keyUnder(p) {
    if (p.comet || p.mode === 'wheel' || p.mode === 'merry' || p.mode === 'ride' || p.ui === 'dress') return -1; // a rider has no p.ride to ask
    const feet = p.mode === 'foot' ? p.y : p.ride.y;
    if (Math.abs(p.z - PIANO.z) > PIANO.len / 2 || feet - this.gy > 0.6 || (p.mode === 'foot' && !p.grounded)) return -1;
    const k = Math.round((p.x - keyX(0)) / PIANO.gap);
    return k >= 0 && k < PIANO.keys && Math.abs(p.x - keyX(k)) <= PIANO.w / 2 + 0.05 ? k : -1;
  }
  press(k, p, soft = false) {
    const g = this.a.g, f = hz(SCALE[k]), x = keyX(k), z = PIANO.z - PIANO.len / 2 + 0.55, col = RAINBOW[k % 6];
    this.a.note(f, 1.1, soft ? 0.09 : 0.17, VOICE[p.slot]); this.a.note(f * 2, 0.4, soft ? 0.02 : 0.04);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      g.gfx.spawn(x + Math.cos(a) * 0.4, this.gy + 0.3, z + Math.sin(a) * 0.4, Math.cos(a) * 0.7, 2 + Math.random(), Math.sin(a) * 0.7,
        { size: 0.3, col: i & 1 ? col : mix(p.brand.color, C.white, 0.2), life: 1.2, shape: i % 3 === 0 ? 6 : 4,
          add: 0.45, spin: 2, g: 1 });
    }
    g.gfx.spawn(x, this.gy + 0.25, PIANO.z, 0, 0.1, 0, { size: 2.2, col, life: 0.45, shape: 0, add: 1 }); // the key lights up
    g.rumble(p, 0, 0.2, 40);
    this.lit[k] = this.a.t; this.played++;
    for (let i = 0; i < PIANO.keys; i++) if (this.a.t - this.lit[i] > WHOLE_RAINBOW) return;
    this.lit.fill(-1e9); this.a.party(PIANO.x, this.gy, PIANO.z);
  }
  update(dt) {
    const g = this.a.g, b = Math.floor(g.sound.beat()), fresh = b !== this.beat; this.beat = b;
    for (const p of g.players) {
      const k = this.keyUnder(p);
      if (k >= 0 && k !== p.pkey) this.press(k, p);
      else if (k >= 0 && fresh && p.dance >= 0) this.press(k, p, true); // dancing plays along to the song
      p.pkey = k;
    }
    this.a.twinkle(dt, keyX(Math.floor(Math.random() * PIANO.keys)), this.gy + 0.4, PIANO.z - 1, C.white, 6, 0.7);
  }
}

// ---------------------------------------------------------------- Peekaboo Pots
export class Peekaboo {
  constructor(acts) {
    this.a = acts; this.party = 0; this.parties = 0;
    const W = acts.g.world;
    this.friends = Array.from({ length: FRIENDS }, (_, i) =>
      ({ pot: i, s: 0, v: 0, hold: 0, peek: 2 + i * 1.3, found: false, yaw: 0 }));
    this.pots = Array.from({ length: POTS.n }, (_, k) => {
      const [x, z] = potAt(k); return [x, W.height(x, z) + POTS.rim * POTS.scale, z];
    });
    this.spot = [POTS.x, this.pots[0][1] - POTS.rim * POTS.scale + 1, POTS.z];
  }
  pop(f, x, y, z, p) {
    const g = this.a.g;
    f.found = true; g.fx('pop', p);
    this.a.note(hz(16 + f.pot), 0.2, 0.1, 'triangle', 0.08); this.a.note(hz(19 + f.pot), 0.3, 0.1, 'triangle', 0.18);
    g.rumble(p, 0.1, 0.45, 80);
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * TAU;
      g.gfx.spawn(x + Math.cos(a) * 0.5, y + 0.3, z + Math.sin(a) * 0.5, Math.cos(a) * 1.6, 2 + Math.random(), Math.sin(a) * 1.6,
        { size: 0.25, col: k & 1 ? RAINBOW[f.pot % 6] : mix(p.brand.color, C.white, 0.2), life: 1.1,
          shape: k % 3 ? 3 : 2, g: 3, spin: 4, add: 0.2 });
    }
  }
  /** a fresh game: everyone swaps pots */
  shuffle() {
    const n = this.friends.length, step = 1 + Math.floor(Math.random() * (n - 1));
    for (const f of this.friends) { f.pot = (f.pot + step) % n; f.found = false; f.hold = 0; }
  }
  update(dt) {
    const g = this.a.g, B = g.gfx.bones, row = ACT_ROW.friends, t = this.a.t, beat = g.sound.beat();
    if (this.party > 0 && (this.party -= dt) <= 0) { this.party = 0; this.shuffle(); }
    rowTint(B, row, 0);
    let found = 0;
    for (let i = 0; i < this.friends.length; i++) {
      const f = this.friends[i], [x, y, z] = this.pots[f.pot];
      let near = null, nd = PEEK_REACH;
      for (const p of g.players) {
        const d = Math.hypot(p.x - x, p.z - z);
        if (d < nd && !p.comet && !p.ui && p.footY - y < 2) { near = p; nd = d; }
      }
      if (near) { if (f.hold <= 0 && !this.party) this.pop(f, x, y, z, near); f.hold = PEEK_STAY; } else f.hold -= dt;
      if (f.found) found++;
      f.peek -= dt; if (f.peek < -0.8) f.peek = 3 + Math.random() * 5;
      // s: 0 = hiding with just ears and eyes over the rim, 1 = right out
      const up = this.party > 0 || f.hold > 0, goal = up ? 1 : f.peek < 0 ? 0.3 : 0;
      const step = Math.min(dt, 0.033);
      f.v += ((goal - f.s) * 130 - f.v * 11) * step; f.s = clamp(f.s + f.v * step, -0.1, 1.35);
      const who = near || this.a.anyNear(x, z, 8);
      f.yaw = dampAngle(f.yaw, who ? Math.atan2(who.x - x, who.z - z) : Math.atan2(POTS.x - x, POTS.z - z), 6, dt);
      const hop = this.party > 0 ? Math.abs(Math.sin(beat * Math.PI + i * 0.3)) * 0.45 : 0;
      const roll = up ? Math.sin(t * 7 + i) * 0.13 : 0;
      bone(B, row, i, x, y - (1 - f.s) * HIDE_DEPTH * POTS.scale + hop, z, f.yaw, roll, POTS.scale);
      if (f.found && !this.party && Math.random() < dt * 0.9) // a heart marks who has been found
        g.gfx.spawn(x, y + 0.9, z, 0, 0.7, 0, { size: 0.3, col: C.rose, life: 1.2, shape: 2, add: 0.2 });
    }
    if (!this.party && found === this.friends.length) {
      this.party = PEEK_PARTY; this.parties++; this.a.party(POTS.x, this.spot[1] - 1, POTS.z);
    }
    this.a.twinkle(dt, POTS.x, this.spot[1] + 1, POTS.z, C.mint, 2, 0.5);
  }
  draw(D) {
    D.push({ mesh: 'peeps', low: 'peepsL', rows: [ACT_ROW.friends], spots: [this.spot], r: POTS.ring + 2.5, near: 24, far: 110 });
  }
}
