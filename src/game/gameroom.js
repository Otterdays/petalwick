// The game room's six games. Nobody wins or loses: there is no score, no clock and nothing to spoil.
// Every child is welcome at any moment, and everything that is thrown, rolled or knocked over comes home
// by itself. What stands still is world/gameroom.js; what moves is actors/gamethings.js.
//
//  * Glow dance floor: tiles light under each child in their colour and shape; dancing makes patterns.
//  * Plush bowling: six giggly friends tumble and hop back up.
//  * Paint wall: throw paint shaped like your own emblem, then show the picture off.
//  * Frog toss: beanbags into a friendly frog, who burps confetti.
//  * Flower song: the flowers sing a tune, everybody steps it back together.
//  * Marble run: drop a marble of your colour and switch the ways.
//
// A frame { x, y, z, ry, w, d } places it all. Nothing happens when nobody is within 40 m.
import { aff, clamp, damp, dampAngle, wrapPi, TAU } from '../core/math.js';
import { C, mix } from '../brand.js';
import { BONE0, ROW_W } from '../gfx/layout.js';
import { FRAME, spots, toWorld, toLocal, RUN, BUDS, FLOWER_COL } from '../world/gameroom.js';
import { MESHES, BONES, ROWS_USED, SEAT_COL, HINGE, LID_AT, MOUTH_AT, CAP_COL, buildGameMesh } from '../actors/gamethings.js';

const NEAR = 40;                                             // further than this from everybody, the room sleeps
const SCALE = [0, 2, 4, 7, 9];                               // pentatonic: every mash sounds nice
const hz = (semi) => 261.63 * Math.pow(2, semi / 12);
const pent = (k) => hz(SCALE[((k % 5) + 5) % 5] + 12 * Math.floor(k / 5));
const VOICE = ['triangle', 'sine', 'sine', 'triangle', 'triangle'];
const RAINBOW = [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac];
const seat = (p) => ((p.slot % 5) + 5) % 5;
/** 0 -> 1 with a small happy overshoot */
const pop = (age, len = 0.25) => { const t = clamp(age / len, 0, 1) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };

export class Gameroom {
  constructor(game, frame = FRAME) {
    this.g = game; this.f = { ...FRAME, ...frame }; this.S = spots(this.f); this.t = 0; this.awake = false;
    this.beat = 0; this.newBeat = false; this.parties = 0; this.wave = null;
    this.press = new Float32Array(5); // how far each button cap is pushed down
    this.dance = new Dance(this); this.bowl = new Bowling(this); this.paint = new PaintWall(this);
    this.frog = new FrogToss(this); this.song = new FlowerSong(this); this.marbles = new MarbleRun(this);
    this.all = [this.dance, this.bowl, this.paint, this.frog, this.song, this.marbles];
  }
  build(G) {
    for (const name of Object.keys(MESHES)) { G.setMesh(name, buildGameMesh(name, 1)); G.setMesh(name + 'L', buildGameMesh(name, 0.5)); }
  }

  // ------------------------------------------------------------ places
  world(a, b) { return toWorld(this.f, a, b); }
  local(p) { return toLocal(this.f, p.x, p.z); }
  /** is this child in the room, on its floor or just above it? */
  here(p) {
    const [a, b] = this.local(p), h = p.y - this.f.y;
    return Math.abs(a) < this.S.hw + 0.6 && Math.abs(b) < this.S.hd + 0.6 && h > -1.2 && h < 4.5;
  }
  /** on their own two feet, in the room, and free to play */
  walker(p) { return p.mode === 'foot' && !p.comet && p.ui !== 'dress' && this.here(p); }

  // ------------------------------------------------------------ bones
  /** write one bone: room-local place, a turn (yaw about up, pitch tips the top toward +z, roll toward -x) and a size per axis */
  bone(row, b, a, y, bz, yaw = 0, pitch = 0, roll = 0, sx = 1, sy = sx, sz = sx) {
    const out = this.g.gfx.bones, o = row * ROW_W * 4 + (BONE0 + b * 3) * 4, f = this.f;
    const c = Math.cos(f.ry), s = Math.sin(f.ry);
    aff(out, o, f.x + a * c + bz * s, f.y + y, f.z - a * s + bz * c, pitch, f.ry + yaw, roll, 1);
    for (let r = 0; r < 3; r++) { out[o + r * 4] *= sx; out[o + r * 4 + 1] *= sy; out[o + r * 4 + 2] *= sz; }
  }
  hide(row, b) { this.bone(row, b, 0, -0.5, 0, 0, 0, 0, 0); }

  // ------------------------------------------------------------ feedback
  note(f, len, vol, type = 'sine', delay = 0, slide = 0) {
    const s = this.g.sound;
    if (s.ctx && s.ctx.state === 'running') s.tone(f, s.ctx.currentTime + delay, len, vol, { type, to: s.sfx, slide });
  }
  jingle(semis, gap = 0.09, vol = 0.09) { semis.forEach((n, k) => this.note(hz(n), 0.55, vol, 'triangle', k * gap)); }
  /** a giggle: two or three little rising chirps */
  giggle(pitch = 0, vol = 0.07) { for (let k = 0; k < 3; k++) this.note(hz(19 + pitch + (k & 1) * 4 + k), 0.09, vol, 'triangle', k * 0.085, 1.18); }
  spawn(a, y, b, vx, vy, vz, o) {
    const [x, z] = this.world(a, b), c = Math.cos(this.f.ry), s = Math.sin(this.f.ry);
    this.g.gfx.spawn(x, this.f.y + y, z, vx * c + vz * s, vy, -vx * s + vz * c, o);
  }
  /** a little fountain of bits */
  burst(a, y, b, col, n = 10, v = 2, shape = null) {
    for (let k = 0; k < n; k++) {
      const q = (k / n) * TAU + Math.random(), r = v * (0.4 + Math.random() * 0.6);
      this.spawn(a, y, b, Math.cos(q) * r, 0.6 + Math.random() * v, Math.sin(q) * r, {
        size: 0.12 + Math.random() * 0.13, col: mix(col, C.white, Math.random() * 0.4), life: 0.7 + Math.random() * 0.6,
        shape: shape ?? [3, 4, 2][k % 3], g: 3.2, spin: (Math.random() - 0.5) * 7, add: 0.2,
      });
    }
  }
  /** something good happened, to everybody in the room. Indoors: confetti and cheers, no fireworks */
  party(a, b, y = 3.2) {
    const g = this.g; this.parties++; this.jingle([0, 4, 7, 12, 16, 19]); g.flash = Math.max(g.flash || 0, 0.05);
    for (let k = 0; k < 90; k++) {
      const q = Math.random() * TAU, d = Math.sqrt(Math.random()) * 2.4;
      this.spawn(a + Math.cos(q) * d, y + Math.random() * 0.8, b + Math.sin(q) * d, (Math.random() - 0.5) * 1.4, Math.random() * 1.2 - 0.2, (Math.random() - 0.5) * 1.4,
        { size: 0.13 + Math.random() * 0.14, col: RAINBOW[k % 6], life: 1.8 + Math.random(), shape: [3, 3, 2, 4, 6][k % 5], g: 1.4, spin: (Math.random() - 0.5) * 8, add: 0.15, delay: Math.random() * 0.4 });
    }
    for (const p of g.players) {
      if (!this.here(p)) continue;
      g.burst(p.x, p.y + 1.7, p.z, p.brand.color, 10, 2); g.rumble(p, 0.25, 0.55, 220);
      if (p.mode === 'foot' && p.grounded && p.speed < 0.5 && p.dance < 0 && !p.ui) { p.emote = 'cheer'; p.emoteT = 1.8; }
    }
  }
  twinkle(dt, a, y, b, col, shape = 4, rate = 0.7) {
    if (Math.random() < dt * rate) this.spawn(a + (Math.random() - 0.5) * 0.6, y, b + (Math.random() - 0.5) * 0.3, 0, 0.45, 0, { size: 0.24, col, life: 1.3, shape, add: 0.5, spin: 2 });
  }

  // ------------------------------------------------------------ the frame
  nearby() {
    const f = this.f;
    for (const p of this.g.players) if (Math.hypot(p.x - f.x, p.y - f.y, p.z - f.z) < NEAR) return true;
    return false;
  }
  update(dt) {
    if (!this.nearby()) {
      if (this.awake) for (const a of this.all) a.rest?.();
      this.awake = false; return;
    }
    this.awake = true; this.t += dt;
    this.wake(dt);
    const b = Math.floor(this.g.sound.beat()); this.newBeat = b !== this.beat; this.beat = b;
    const night = this.g.env?.night || 0, B = this.g.gfx.bones;
    for (const [row, glow] of [[ROWS_USED.dance, 1], [ROWS_USED.bowl, 0.35 + night * 0.4], [ROWS_USED.paint, 0.5 + night * 0.3], [ROWS_USED.garden, 1]]) {
      const o = row * ROW_W * 4; B[o] = B[o + 1] = B[o + 2] = 1; B[o + 3] = glow; B[o + 4] = 0;
    }
    for (const a of this.all) a.update(dt);
    for (let k = 0; k < 5; k++) { // the button caps
      this.press[k] = Math.max(0, this.press[k] - dt * 3.5);
      const { a, b: bz } = this.S.buttons[k], invite = this.invites(k) ? 0.06 * Math.max(0, Math.sin(this.t * 5 + k)) : 0;
      this.bone(ROWS_USED.garden, BONES.cap + k, a, 0.84 - this.press[k] * 0.055 + invite * 0.5, bz, 0, 0, 0, 1 + invite);
    }
  }
  /** porcelain wakes into colour: the first child through the door sends a ring of it across the room */
  wake(dt) {
    const g = this.g, paint = g.paint, S = this.S; if (!paint?.goal) return;
    if (!this.wave) {
      const [x, z] = this.world(0, 0); if (paint.goal[paint.at(x, z)] >= 100) return;
      const p = g.players.find((q) => this.here(q)); if (!p) return;
      this.wave = { at: this.local(p), r: 0, col: p.brand.color, slot: p.slot }; this.jingle([0, 7, 12, 16, 19, 24], 0.11, 0.07);
    }
    const w = this.wave, r0 = w.r, hw = S.hw + 4, hd = S.hd + 4; w.r += dt * 11;
    for (let a = -hw; a <= hw; a += 2) for (let b = -hd; b <= hd; b += 2) {
      const d = Math.hypot(a - w.at[0], b - w.at[1]); if (d > w.r || d <= r0 - 1.5) continue;
      const [x, z] = this.world(a, b); paint.stamp(x, z, 3.4, w.col, w.slot); g.dirtySave = true;
    }
    for (let k = 0; k < 5; k++) { // petals ride the front of the ring
      const q = Math.random() * TAU, a = w.at[0] + Math.cos(q) * w.r, b = w.at[1] + Math.sin(q) * w.r;
      if (Math.abs(a) < S.hw && Math.abs(b) < S.hd) this.spawn(a, 0.2, b, 0, 1.2, 0, { size: 0.22, col: mix(w.col, C.white, Math.random() * 0.5), life: 1, shape: 3, g: 2, spin: 5, add: 0.3 });
    }
    if (w.r > Math.hypot(hw * 2, hd * 2)) this.wave = null;
  }
  invites(k) { return k === 0 ? this.paint.count >= 6 && this.paint.state === 'paint' : k === 4 ? this.song.state === 'idle' : k === 1; }
  offer(p, put) {
    if (p.mode !== 'foot' || !this.here(p)) return;
    for (const a of this.all) a.offer?.(p, put);
  }
  /** an offer that stands for a whole area: `far` says how strongly it gives way to nearer things */
  area(put, p, far, o) { put(p.x + far, p.y, p.z, far + 0.01, o); }
  button(put, p, k, o) {
    const s = this.S.buttons[k], [x, z] = this.world(s.a, s.b);
    put(x, this.f.y, z, 1.05, { ...o, go: () => { this.press[k] = 1; this.g.fx('click', p); o.go(); } });
  }
  draw(D, blob) {
    if (!this.awake) return;
    const S = this.S, at = (a, y, b) => { const [x, z] = this.world(a, b); return [x, this.f.y + y, z]; };
    const push = (mesh, row, spot, r) => D.push({ mesh, low: mesh + 'L', rows: [row], spots: [spot], r, near: 14, far: 90 });
    push('gtiles', ROWS_USED.dance, at(S.floor.a, 0.1, S.floor.b), 3.4);
    push('gpins', ROWS_USED.bowl, at(S.lane.a, 0.4, 0), S.hd + 1);
    push('gmarble', ROWS_USED.bowl, at(S.marble.a, 2, S.marble.b), 2.6);
    push('gpaint', ROWS_USED.paint, at(S.wall.a, 1.8, S.wall.b + 1.5), 4.4);
    push('gfrog', ROWS_USED.garden, at(S.frog.a, 1, S.frog.b), 1.7);
    push('gbags', ROWS_USED.garden, at(S.frog.a + 1.8, 1, S.frog.b), 3.6);
    push('gflower', ROWS_USED.garden, at(S.song.a - 1.3, 1.1, S.song.b + 1.2), 3.2);
    push('gcaps', ROWS_USED.garden, at(0, 0.9, 0), S.hw + 1);
    if (blob) for (const a of this.all) a.blobs?.((x, y, z, r, k) => { const q = at(x, y, z); blob(q[0], q[1], q[2], r, k); });
  }
}

// ---------------------------------------------------------------- the glow dance floor
const PLUS = [[1, 0], [-1, 0], [0, 1], [0, -1]], CROSS = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
const TILE_LIFE = 2.6;
export class Dance {
  constructor(room) {
    this.r = room; const F = room.S.floor; this.F = F;
    this.lights = Array.from({ length: BONES.tileColours * BONES.tilesPerColour }, (_, b) => ({ b, colour: Math.floor(b / BONES.tilesPerColour), cell: -1, life: 0, born: -9 }));
    this.at = new Int16Array(F.cells.length).fill(-1); this.seen = new Set(); this.chase = 0; this.dancers = 0;
    this.border = [0, 1, 2, 3, 4, 9, 14, 19, 18, 17, 16, 15, 10, 5]; // the outside ring, in order
  }
  cellUnder(p) {
    const F = this.F;
    if (!this.r.walker(p) || !p.grounded || Math.abs(p.y - this.r.f.y - F.top) > 0.3) return -1;
    const [a, b] = this.r.local(p), i = Math.round((a - F.a) / F.size + (F.cols - 1) / 2), j = Math.round((b - F.b) / F.size + (F.rows - 1) / 2);
    return i >= 0 && i < F.cols && j >= 0 && j < F.rows ? j * F.cols + i : -1;
  }
  release(L) { if (L.cell >= 0 && this.at[L.cell] === L.b) this.at[L.cell] = -1; L.cell = -1; L.life = 0; }
  /** light a tile in a colour (0..4 a child, 5 white-gold) for a while; the latest child wins it */
  light(cell, colour, life, keep = -1) {
    let L = this.at[cell] >= 0 ? this.lights[this.at[cell]] : null;
    if (L && L.colour !== colour) { this.release(L); L = null; }
    if (!L) {
      for (let i = 0; i < BONES.tilesPerColour; i++) {
        const q = this.lights[colour * BONES.tilesPerColour + i];
        if (q.cell < 0) { L = q; break; }
        if (q.cell !== keep && (!L || q.life < L.life)) L = q; // all busy: the one nearest to going out moves
      }
      this.release(L); L.cell = cell; L.born = this.r.t; this.at[cell] = L.b;
    }
    L.life = Math.max(L.life, life); return L;
  }
  step(cell, p) {
    const r = this.r, [a, b] = this.F.cells[cell], k = seat(p);
    this.light(cell, k, TILE_LIFE);
    r.note(pent(5 + cell % 10), 0.55, 0.075, VOICE[k]);
    for (let i = 0; i < 5; i++) {
      const q = (i / 5) * TAU;
      r.spawn(a + Math.cos(q) * 0.33, 0.15, b + Math.sin(q) * 0.33, Math.cos(q) * 0.4, 1.1 + Math.random() * 0.6, Math.sin(q) * 0.4,
        { size: 0.2, col: mix(SEAT_COL[k], C.white, 0.25), life: 0.8, shape: i & 1 ? 4 : 6, add: 0.5, spin: 3, g: 1.4 });
    }
    r.spawn(a, 0.2, b, 0, 0.1, 0, { size: 1.5, col: SEAT_COL[k], life: 0.4, shape: 0, add: 0.8 });
    r.g.rumble(p, 0, 0.18, 35);
    this.seen.add(cell);
    if (this.seen.size === this.F.cells.length) this.rainbow();
  }
  /** every tile has been lit: the whole floor shines at once */
  rainbow() {
    this.seen.clear();
    for (const L of this.lights) this.release(L);
    for (let cell = 0; cell < this.F.cells.length; cell++) this.light(cell, (cell % 5 + Math.floor(cell / 5)) % 5, 3.2);
    this.r.party(this.F.a, this.F.b);
  }
  update(dt) {
    const r = this.r, g = r.g, F = this.F;
    let on = 0; const dancing = [];
    for (const p of g.players) {
      const cell = this.cellUnder(p);
      if (cell >= 0) {
        on++;
        if (cell !== p.dcell) this.step(cell, p);
        else if (this.at[cell] < 0) this.light(cell, seat(p), 1);
        else { const L = this.lights[this.at[cell]]; if (L.colour === seat(p)) L.life = Math.max(L.life, 1); }
        if (p.dance >= 0) dancing.push([p, cell]);
      }
      p.dcell = cell;
    }
    this.dancers = dancing.length;
    if (r.newBeat) {
      for (const [p, cell] of dancing) { // each dancer's own flower of light, plus then cross
        const i = cell % F.cols, j = Math.floor(cell / F.cols), k = seat(p);
        this.light(cell, k, 0.9);
        for (const [x, y] of r.beat & 1 ? PLUS : CROSS) {
          if (i + x < 0 || i + x >= F.cols || j + y < 0 || j + y >= F.rows) continue;
          const c = (j + y) * F.cols + i + x, held = this.at[c] >= 0 && this.lights[this.at[c]].colour !== k && this.lights[this.at[c]].colour < 5;
          if (!held) { this.light(c, k, 0.55, cell); this.seen.add(c); }
        }
      }
      if (dancing.length >= 2) { // dancing together: comets run round the edge and the floor sings in chords
        this.chase++;
        const n = this.border.length;
        for (const off of [0, n >> 1]) { const c = this.border[(this.chase + off) % n]; if (this.at[c] < 0 || this.lights[this.at[c]].colour === 5) this.light(c, 5, 1.0); }
        r.note(hz([0, 9, 5, 7][(r.beat >> 2) & 3] - 12), 0.5, 0.11);
        dancing.forEach(([, cell], k) => r.note(pent(5 + ((r.beat + k * 2 + cell) % 7)), 0.4, 0.035, 'triangle', k * 0.07));
        for (let k = 0; k < dancing.length; k++) r.spawn(F.a + (Math.random() - 0.5) * 4, 2.6 + Math.random(), F.b + (Math.random() - 0.5) * 3, 0, -0.5, 0,
          { size: 0.3, col: SEAT_COL[seat(dancing[k][0])], life: 1.4, shape: 6, add: 0.5, spin: 2 });
        if (dancing.length >= 3 && r.beat % 16 === 0) r.party(F.a, F.b);
      } else if (!on && r.beat % 2 === 0) { // nobody yet: a few lights wander about to say "come and dance"
        this.chase++;
        this.light(this.border[this.chase % this.border.length], 5, 1.5);
        if (this.chase % 3 === 0) this.light(6 + ((this.chase / 3) % 3), 5, 1.2);
      }
    }
    for (const L of this.lights) {
      if (L.cell >= 0 && (L.life -= dt) <= 0) this.release(L);
      if (L.cell < 0) { r.hide(ROWS_USED.dance, BONES.tile + L.b); continue; }
      const [a, b] = F.cells[L.cell];
      const s = Math.max(0, pop(r.t - L.born + 0.04)) * clamp(L.life / 0.4, 0, 1);
      // a hair's difference in height per light, so two can never fight over one depth
      r.bone(ROWS_USED.dance, BONES.tile + L.b, a, F.top + 0.014 + (L.b % 7) * 0.0006, b, 0, 0, 0, 0.3 + 0.7 * s, 1, 0.3 + 0.7 * s);
    }
    // the mirror ball throws little flecks of light over the floor
    const busy = on > 0 ? 9 : 2;
    if (Math.random() < dt * busy) r.spawn(F.a + (Math.random() - 0.5) * 4.4, 0.2 + Math.random() * 2.4, F.b + (Math.random() - 0.5) * 3.6, 0, 0, 0,
      { size: 0.16 + Math.random() * 0.14, col: mix(RAINBOW[Math.floor(Math.random() * 6)], C.white, 0.5), life: 0.6, shape: 4, add: 0.9, spin: 3 });
  }
  offer(p, put) {
    if (p.dance >= 0 || this.cellUnder(p) < 0) return;
    this.r.area(put, p, 1.6, { icon: '💃', text: 'Dance', go: () => { p.dance = p.nextDance || 0; p.nextDance = (p.dance + 1) % 4; p.danceT = 0; p.emote = null; } });
  }
  rest() { for (const L of this.lights) this.release(L); }
}

// ---------------------------------------------------------------- plush bowling
const PIN_R = 0.19, ROLL = 5.6, GET_UP = 2.3, HOP = 0.75;
export class Bowling {
  constructor(room) {
    this.r = room; const S = room.S; this.L = S.lane; this.strikes = 0; this.quiet = 0; this.full = false; this.rolled = 0;
    this.pins = S.pins.map(([a, b], k) => ({ k, ha: a, hb: b, a, b, y: 0, va: 0, vb: 0, vy: 0, tip: 0, dir: Math.PI, state: 'up', t: 0, wob: 0, laugh: 0, spin: 0, from: [0, 0, 0] }));
    this.balls = S.rack.slots.map(([a, b, y], k) => ({ k, slot: [a, b, y], a, b, y, va: 0, vb: 0, state: 'rack', t: 0, turn: 0, yaw: 0, path: null, s: 0, hit: 0 }));
  }
  ready() { return this.balls.find((q) => q.state === 'rack'); }
  standing() { return this.pins.filter((q) => q.state === 'up').length; }
  inBowlArea(p) {
    const [a, b] = this.r.local(p);
    return Math.abs(a - this.L.a) < 1.35 && b > this.L.bowl - 2;
  }
  offer(p, put) {
    if (!this.ready() || !this.r.walker(p) || !this.inBowlArea(p)) return;
    this.r.area(put, p, 0.85, { icon: '🎳', text: 'Roll a ball', go: () => this.roll(p) });
  }
  roll(p) {
    const q = this.ready(); if (!q) return false;
    const r = this.r, L = this.L, [pa, pb] = r.local(p), lim = L.half - L.ball;
    q.a = clamp(pa, L.a - lim, L.a + lim); q.b = clamp(pb - 0.5, L.back + 3.2, L.bowl); q.y = L.ball + 0.05;
    // aim at somebody who is still standing, with a little wobble: it nearly always finds a friend
    const up = this.pins.filter((o) => o.state === 'up'), at = up.length ? up[Math.floor(Math.random() * up.length)] : { a: L.a, b: L.back + 1.5 };
    const da = at.a + (Math.random() - 0.5) * 0.25 - q.a, db = at.b - q.b, l = Math.hypot(da, db) || 1;
    q.va = (da / l) * ROLL; q.vb = (db / l) * ROLL; q.state = 'roll'; q.t = 0; q.hit = 0; this.rolled++;
    r.g.fx('whoosh', p); r.g.rumble(p, 0.2, 0.3, 120); r.note(110, 0.9, 0.08, 'sine', 0, 1.5);
    r.burst(q.a, 0.2, q.b, p.brand.color, 7, 1.2);
    return true;
  }
  knock(o, va, vb) {
    if (o.state !== 'up') return;
    const r = this.r;
    o.state = 'fly'; o.va = va; o.vb = vb; o.vy = 2.2 + Math.random(); o.dir = Math.atan2(va, vb); o.spin = (Math.random() - 0.5) * 3; o.t = 0; this.quiet = 0;
    r.giggle(o.k - 2); r.note(150 + o.k * 14, 0.16, 0.12, 'sine', 0, 0.6);
    r.burst(o.a, 0.6, o.b, [C.rose, C.sky, C.mint, C.butter, C.lilac, C.peach][o.k], 6, 1.4);
    if (!this.full && this.pins.every((q) => q.state !== 'up')) { this.full = true; this.strikes++; r.party(this.L.a, this.L.back + 2.2, 2.6); }
  }
  giveBack(q) {
    const [ra, rb, ry] = q.slot, a = this.r.S.rack.a, h = this.L.ball;
    q.path = [[q.a, q.b, h + 0.05], [a, clamp(q.b, this.L.back + 1, this.L.bowl), h + 0.04], [a, rb, h + 0.04], [ra, rb, ry]];
    // the gutter runs outside the bumper: hop over it on the way
    if (Math.abs(q.path[0][0] - a) > 0.3) q.path.splice(1, 0, [(q.a + a) / 2, q.b, 0.62]);
    q.state = 'home'; q.s = 0;
  }
  updateBall(q, dt) {
    const r = this.r, L = this.L, R = L.ball;
    if (q.state === 'rack') { q.a = q.slot[0]; q.b = q.slot[1]; q.y = q.slot[2]; return; }
    if (q.state === 'home') {
      const from = q.path[0], to = q.path[1], l = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) || 0.001;
      q.s += dt * 3.8; const k = clamp(q.s / l, 0, 1), a = from[0] + (to[0] - from[0]) * k, b = from[1] + (to[1] - from[1]) * k;
      q.yaw = Math.atan2(a - q.a, b - q.b) || q.yaw; q.turn += Math.hypot(a - q.a, b - q.b) / R;
      q.a = a; q.b = b; q.y = from[2] + (to[2] - from[2]) * k;
      if (k >= 1) { q.path.shift(); q.s = 0; if (q.path.length < 2) { q.state = 'rack'; q.turn = 0; q.yaw = 0; r.note(330, 0.12, 0.08); } }
      return;
    }
    q.t += dt;
    const n = Math.max(1, Math.ceil((Math.hypot(q.va, q.vb) * dt) / (R * 0.5))), h = dt / n;
    for (let i = 0; i < n; i++) {
      // a gentle helping hand toward whoever is still standing
      let near = null, nd = 3.2;
      for (const o of this.pins) if (o.state === 'up' && o.b < q.b - 0.15) { const d = Math.hypot(o.a - q.a, o.b - q.b); if (d < nd) { nd = d; near = o; } }
      if (near && q.vb < -0.5) q.va = damp(q.va, ((near.a - q.a) * -q.vb) / Math.max(0.2, q.b - near.b), 2.2, h);
      const drag = Math.exp(-0.12 * h); q.va *= drag; q.vb *= drag;
      q.a += q.va * h; q.b += q.vb * h;
      const lim = L.half - R;
      if (Math.abs(q.a - L.a) > lim) { q.a = L.a + Math.sign(q.a - L.a) * lim; if (q.va * (q.a - L.a) > 0) { q.va *= -0.6; r.note(220, 0.12, 0.05); } }
      if (q.b < L.back + R + 0.05) { q.b = L.back + R + 0.05; if (q.vb < 0) { q.vb *= -0.25; r.note(130, 0.2, 0.08); } }
      if (q.b > L.bowl) { q.b = L.bowl; q.vb = -Math.abs(q.vb) * 0.5; }
      for (const o of this.pins) {
        if (o.state !== 'up') continue;
        const da = o.a - q.a, db = o.b - q.b, d = Math.hypot(da, db);
        if (d >= R + PIN_R || d < 1e-4) continue;
        const nx = da / d, nz = db / d;
        this.knock(o, q.va * 0.45 + nx * 2, q.vb * 0.45 + nz * 2);
        q.va = q.va * 0.82 - nx * 0.5; q.vb = q.vb * 0.82 - nz * 0.3; q.hit++;
      }
    }
    const v = Math.hypot(q.va, q.vb);
    q.yaw = Math.atan2(q.va, q.vb); q.turn += (v * dt) / R; q.y = R + 0.05;
    for (const p of r.g.players) { // a ball that has nearly stopped can be nudged along with a foot
      if (v > 1.2 || !r.walker(p)) continue;
      const [pa, pb] = r.local(p), da = q.a - pa, db = q.b - pb, d = Math.hypot(da, db);
      if (d < R + 0.4 && d > 1e-3) { q.va = (da / d) * 1.4; q.vb = Math.min((db / d) * 1.4, -2.5); q.t = 0; r.note(294, 0.15, 0.1); }
    }
    if ((q.b < L.back + 0.55 && q.t > 0.4) || v < 0.35 || q.t > 4.5) this.giveBack(q);
  }
  updatePin(o, dt) {
    const L = this.L;
    o.wob = Math.max(0, o.wob - dt * 1.4); o.laugh = Math.max(0, o.laugh - dt);
    if (o.state === 'fly') {
      o.t += dt; o.vy -= 11 * dt; o.y += o.vy * dt; o.a += o.va * dt; o.b += o.vb * dt;
      o.tip = Math.min(Math.PI / 2, o.tip + dt * 6);
      if (o.y <= 0) { o.y = 0; if (o.vy < -1.6) { o.vy = -o.vy * 0.35; this.r.note(160, 0.1, 0.06); } else o.vy = 0; const drag = Math.exp(-4.5 * dt); o.va *= drag; o.vb *= drag; }
      const lim = L.half - 0.15;
      if (Math.abs(o.a - L.a) > lim) { o.a = L.a + Math.sign(o.a - L.a) * lim; o.va *= -0.5; }
      if (o.b < L.back + 0.4) { o.b = L.back + 0.4; o.vb *= -0.4; }
      if (o.b > L.back + 4) { o.b = L.back + 4; o.vb *= -0.4; }
      for (const q of this.pins) { // friends knock friends over
        if (q === o || q.state !== 'up') continue;
        const da = q.a - o.a, db = q.b - o.b, d = Math.hypot(da, db);
        if (d < PIN_R * 2 && d > 1e-4 && Math.hypot(o.va, o.vb) > 0.6) this.knock(q, o.va * 0.55 + (da / d) * 0.9, o.vb * 0.55 + (db / d) * 0.9);
      }
      if ((o.y === 0 && o.vy === 0 && Math.hypot(o.va, o.vb) < 0.25 && o.tip > 1.5) || o.t > 2) { o.state = 'down'; o.y = 0; }
    } else if (o.state === 'hop') {
      o.t += dt; const k = clamp(o.t / HOP, 0, 1), e = k * k * (3 - 2 * k);
      if (o.t < 0) return; // waiting their turn
      o.a = o.from[0] + (o.ha - o.from[0]) * e; o.b = o.from[1] + (o.hb - o.from[1]) * e;
      o.y = Math.sin(k * Math.PI) * 0.75; o.tip = o.from[2] * (1 - clamp(k * 1.5, 0, 1));
      if (k >= 1) { o.state = 'up'; o.a = o.ha; o.b = o.hb; o.y = o.tip = 0; o.wob = 0.8; o.laugh = 0.9; this.r.note(pent(8 + o.k), 0.22, 0.08, 'triangle'); this.r.burst(o.a, 0.1, o.b, C.cream, 5, 0.9, 4); }
    }
  }
  update(dt) {
    const r = this.r;
    for (const q of this.balls) this.updateBall(q, dt);
    for (const o of this.pins) this.updatePin(o, dt);
    for (const p of r.g.players) { // tickle a standing friend by walking into them
      if (!r.walker(p)) continue;
      const [a, b] = r.local(p);
      for (const o of this.pins) if (o.state === 'up' && o.wob < 0.05 && Math.hypot(o.a - a, o.b - b) < 0.48) { o.wob = 1; o.laugh = 1.1; r.giggle(o.k); r.g.rumble(p, 0.1, 0.3, 80); }
    }
    const down = this.pins.filter((o) => o.state === 'down' || o.state === 'fly');
    if (down.length) {
      const rolling = this.balls.some((q) => q.state === 'roll' && q.b < this.L.back + 3.5);
      this.quiet = rolling || down.some((o) => o.state === 'fly') ? 0 : this.quiet + dt;
      if (this.quiet > GET_UP + (this.full ? 0.8 : 0)) {
        down.forEach((o, k) => { o.state = 'hop'; o.t = -k * 0.12; o.from = [o.a, o.b, o.tip]; });
        this.quiet = 0; this.full = false;
      }
    } else this.full = false;
    for (const o of this.pins) {
      const wob = Math.sin(r.t * 17 + o.k) * o.wob * 0.22, breathe = o.state === 'up' ? Math.sin(r.t * 2.2 + o.k * 1.9) * 0.018 : 0;
      const pitch = o.tip * Math.cos(o.dir), roll = -o.tip * Math.sin(o.dir) + wob, lift = Math.sin(o.tip) * 0.19;
      const yaw = o.state === 'up' ? Math.sin(r.t * 0.7 + o.k * 2.4) * 0.14 : o.spin * Math.min(o.tip, 1) * 0.3;
      r.bone(ROWS_USED.bowl, BONES.pin + o.k, o.a, o.y + lift + 0.04, o.b, yaw, pitch, roll, 1, 1 + breathe, 1);
      if (o.laugh > 0 || o.state === 'down' || o.state === 'fly') r.bone(ROWS_USED.bowl, BONES.laugh + o.k, o.a, o.y + lift + 0.04, o.b, yaw, pitch, roll, 1, 1 + breathe, 1);
      else r.hide(ROWS_USED.bowl, BONES.laugh + o.k);
    }
    for (const q of this.balls) r.bone(ROWS_USED.bowl, BONES.ball + q.k, q.a, q.y, q.b, q.yaw, q.turn % TAU, 0);
    r.twinkle(dt, this.L.a, 2.3, this.L.back + 0.4, C.butter);
  }
  blobs(blob) {
    for (const o of this.pins) blob(o.a, o.y + 0.06, o.b, 0.27, 0.45);
    for (const q of this.balls) blob(q.a, q.y - this.L.ball + 0.02, q.b, 0.23, 0.45);
  }
  rest() {
    for (const q of this.balls) { q.state = 'rack'; [q.a, q.b, q.y] = q.slot; q.turn = q.yaw = 0; }
    for (const o of this.pins) { o.state = 'up'; o.a = o.ha; o.b = o.hb; o.y = o.tip = o.wob = o.laugh = 0; }
    this.quiet = 0; this.full = false;
  }
}

// ---------------------------------------------------------------- the paint wall
const FLY = 0.55, SHOW = 4.2, WASH = 1.5, ENOUGH = 6;
export class PaintWall {
  constructor(room) {
    this.r = room; this.W = room.S.wall; this.state = 'paint'; this.t = 0; this.order = 0; this.count = 0; this.shows = 0; this.thrown = 0;
    this.splats = Array.from({ length: 25 }, (_, k) => ({ k, c: Math.floor(k / 5), on: false, u: 0, v: 2, s: 1, roll: 0, born: 0, order: 0 }));
    this.blobs_ = Array.from({ length: 5 }, (_, c) => ({ c, on: false, t: 0, from: [0, 0, 0], u: 0, v: 0, splat: null }));
  }
  zone(p) {
    const [a, b] = this.r.local(p), W = this.W;
    return Math.abs(a - W.a) < W.hw + 0.25 && b > W.b && b < W.b + 2.65;
  }
  offer(p, put) {
    const r = this.r;
    if (this.state === 'paint' && this.count >= ENOUGH) r.button(put, p, 0, { icon: '🖼️', text: 'Show it off', go: () => this.show() });
    if (this.state !== 'wash' && r.walker(p) && this.zone(p) && !this.blobs_[seat(p)].on) r.area(put, p, 1.15, { icon: '🎨', text: 'Throw paint', go: () => this.throw(p) });
  }
  /** pick a splat to paint with and a bare bit of canvas, then let fly */
  throw(p) {
    const r = this.r, W = this.W, c = seat(p), q = this.blobs_[c];
    if (q.on || this.state === 'wash') return false;
    const mine = this.splats.slice(c * 5, c * 5 + 5), splat = mine.find((o) => !o.on) || mine.reduce((x, y) => (x.order < y.order ? x : y));
    const [pa, pb] = r.local(p);
    let bu = 0, bv = 2, best = -1;
    for (let i = 0; i < 14; i++) {
      // somewhere near where you stand, and as far from the other splats as can be
      const u = clamp((i < 8 ? pa - W.a + (Math.random() - 0.5) * 2 : (Math.random() - 0.5) * 2 * W.hw), -W.hw + 0.46, W.hw - 0.46), v = W.y0 + 0.42 + Math.random() * (W.y1 - W.y0 - 0.84);
      let d = 3; for (const o of this.splats) if (o.on && o !== splat) d = Math.min(d, Math.hypot(o.u - u, (o.v - v) * 1.2));
      const score = d - Math.abs(u - (pa - W.a)) * 0.04;
      if (score > best) { best = score; bu = u; bv = v; }
    }
    q.on = true; q.t = 0; q.from = [pa, p.y - r.f.y + 1.15, pb]; q.u = bu; q.v = bv; q.splat = splat; this.thrown++;
    r.note(hz(c * 2 + 7), 0.16, 0.08, 'sine', 0, 1.8); r.g.rumble(p, 0.05, 0.3, 60);
    return true;
  }
  land(q) {
    const r = this.r, o = q.splat, W = this.W;
    q.on = false; o.on = true; o.u = q.u; o.v = q.v; o.s = 0.92 + Math.random() * 0.3; o.roll = (Math.random() - 0.5) * 0.6; o.born = r.t; o.order = ++this.order;
    this.count = this.splats.filter((s) => s.on).length;
    r.note(120 + q.c * 12, 0.18, 0.13, 'sine', 0, 0.45); r.note(pent(9 + q.c), 0.35, 0.06, 'triangle', 0.06);
    r.burst(W.a + o.u, o.v, W.face + 0.15, SEAT_COL[q.c], 9, 1.3, 7);
    if (this.count === this.splats.length && this.state === 'paint' && !this.cheered) { this.cheered = true; r.party(W.a, W.b + 1.2, 2.8); }
  }
  show() {
    if (this.state !== 'paint') return;
    this.state = 'show'; this.t = 0; this.shows++; this.snapped = false;
    this.r.party(this.W.a, this.W.b + 1.3, 2.9);
  }
  update(dt) {
    const r = this.r, g = r.g, W = this.W; this.t += dt;
    for (const p of g.players) { // dancing in front of the wall flings paint along with the song
      if (p.dance >= 0 && r.newBeat && r.beat % 2 === 0 && this.state === 'paint' && r.walker(p) && this.zone(p)) this.throw(p);
    }
    for (const q of this.blobs_) {
      if (!q.on) { r.hide(ROWS_USED.paint, BONES.blob + q.c); continue; }
      q.t += dt / FLY; const k = clamp(q.t, 0, 1);
      const a = q.from[0] + (W.a + q.u - q.from[0]) * k, b = q.from[2] + (W.face - q.from[2]) * k, y = q.from[1] + (q.v - q.from[1]) * k + Math.sin(k * Math.PI) * 0.55;
      r.bone(ROWS_USED.paint, BONES.blob + q.c, a, y, b, r.t * 9 % TAU, r.t * 7 % TAU, 0, 1 - 0.15 * k);
      if (Math.random() < dt * 30) r.spawn(a, y, b, 0, -0.3, 0, { size: 0.12, col: SEAT_COL[q.c], life: 0.45, shape: 7, add: 0.2, g: 3 });
      if (k >= 1) this.land(q);
    }
    let fall = 0, shrink = 1;
    if (this.state === 'show') {
      if (this.t > 1.3 && !this.snapped) { this.snapped = true; g.flash = 0.22; g.sound.fx('shutter'); }
      if (Math.random() < dt * 30) { // sparkles run round the frame
        const u = (Math.random() * 2 - 1) * 2.3, top = Math.random() < 0.5;
        r.spawn(W.a + (top ? u : Math.sign(u) * 2.28), top ? (Math.random() < 0.5 ? 0.68 : 3.2) : 0.7 + Math.random() * 2.5, W.b + 0.35, 0, 0.25, 0.2,
          { size: 0.3, col: RAINBOW[Math.floor(Math.random() * 6)], life: 0.8, shape: 4, add: 0.9, spin: 3 });
      }
      if (this.t > SHOW) { this.state = 'wash'; this.t = 0; g.sound.fx('splash'); }
    } else if (this.state === 'wash') {
      const k = clamp(this.t / WASH, 0, 1); fall = k * k * 1.1; shrink = 1 - k;
      if (Math.random() < dt * 40) r.spawn(W.a + (Math.random() - 0.5) * 4.2, W.y0 + Math.random() * 2, W.face + 0.1, 0, 0.5, 0.2,
        { size: 0.2 + Math.random() * 0.2, col: mix(C.sky, C.white, 0.6), life: 1, shape: 0, add: 0.35 });
      if (k >= 1) { for (const o of this.splats) o.on = false; this.count = 0; this.cheered = false; this.state = 'paint'; fall = 0; shrink = 1; r.note(hz(19), 0.4, 0.08, 'triangle'); }
    }
    // newest on top: every splat has its own thin layer of air above the canvas
    const layers = this.splats.filter((o) => o.on).sort((x, y) => x.order - y.order);
    for (const o of this.splats) if (!o.on) r.hide(ROWS_USED.paint, BONES.splat + o.k);
    layers.forEach((o, i) => {
      const s = Math.max(0, pop(r.t - o.born + 0.05)) * o.s * shrink, bounce = this.state === 'show' ? 1 + 0.07 * Math.max(0, Math.sin(this.t * 9 - o.u * 2)) : 1;
      r.bone(ROWS_USED.paint, BONES.splat + o.k, W.a + o.u, o.v - fall, W.face + 0.004 + i * 0.0042, 0, 0, o.roll, s * bounce, s * bounce, 0.22);
    });
    r.twinkle(dt, W.a, 3.5, W.b + 0.2, C.blush);
  }
  rest() { for (const q of this.blobs_) q.on = false; if (this.state !== 'paint') { for (const o of this.splats) o.on = false; this.count = 0; this.state = 'paint'; this.cheered = false; } }
}

// ---------------------------------------------------------------- the frog
const TOSS = 0.85, GULP = 0.55;
export class FrogToss {
  constructor(room) {
    this.r = room; this.P = room.S.frog; this.open = 0; this.gulp = 0; this.burp = 0; this.fed = 0; this.blink = 2; this.lid = 0; this.turn = 0; this.lit = [];
    this.pending = [];
    this.bags = Array.from({ length: 10 }, (_, k) => ({ k, c: Math.floor(k / 2), state: 'home', t: 0, from: [0, 0, 0], spin: 0 }));
  }
  /** frog space -> room space */
  at(x, y, z) { const c = Math.cos(this.P.yaw), s = Math.sin(this.P.yaw); return [this.P.a + x * c + z * s, y, this.P.b - x * s + z * c]; }
  zone(p) { const [a, b] = this.r.local(p); return this.zoneNear([a - this.P.a, b - this.P.b]); }
  free(c) { return this.bags.find((q) => q.c === c && q.state === 'home'); }
  offer(p, put) {
    if (this.r.walker(p) && this.zone(p) && this.free(seat(p))) this.r.area(put, p, 0.9, { icon: '🐸', text: 'Toss a beanbag', go: () => this.toss(p) });
  }
  toss(p) {
    const r = this.r, q = this.free(seat(p)); if (!q) return false;
    const [a, b] = r.local(p);
    q.state = 'fly'; q.t = 0; q.from = [a, p.y - r.f.y + 1.1, b]; q.spin = Math.random() * 6;
    r.note(hz(9 + q.c * 2), 0.3, 0.09, 'triangle', 0, 2); r.g.rumble(p, 0.05, 0.35, 70);
    return true;
  }
  swallow(q) {
    const r = this.r; q.state = 'gulp'; q.t = 0; this.gulp = GULP; this.fed++;
    r.note(190, 0.22, 0.16, 'sine', 0, 0.35); r.note(140, 0.25, 0.12, 'sine', 0.12, 2);
    this.lit.push(q.c); if (this.lit.length > 5) this.lit = [q.c];
    this.pending.push(q);
  }
  doBurp() {
    const r = this.r, q = this.pending.shift(), m = this.at(MOUTH_AT[0], MOUTH_AT[1] + 0.1, MOUTH_AT[2] + 0.1);
    this.burp = 0.7;
    r.note(98, 0.45, 0.16, 'sawtooth', 0, 0.7); r.giggle(-5, 0.06);
    const c = Math.cos(this.P.yaw), s = Math.sin(this.P.yaw);
    for (let i = 0; i < 34; i++) {
      const side = (Math.random() - 0.5) * 2.4, out = 1 + Math.random() * 2.2;
      r.spawn(m[0], m[1], m[2], side * c + out * s, 1 + Math.random() * 2.6, -side * s + out * c,
        { size: 0.12 + Math.random() * 0.12, col: i & 1 ? SEAT_COL[q ? q.c : 0] : RAINBOW[i % 6], life: 1.3 + Math.random() * 0.6, shape: [3, 2, 4][i % 3], g: 3.6, spin: (Math.random() - 0.5) * 9, add: 0.15 });
    }
    if (q) { q.state = 'home'; const h = r.S.bagSlots[q.k]; r.burst(h[0], h[2] + 0.1, h[1], SEAT_COL[q.c], 6, 0.8, 4); }
    if (this.lit.length === 5) r.party(this.P.a + 2, this.P.b, 2.8);
  }
  update(dt) {
    const r = this.r, B = BONES, row = ROWS_USED.garden, P = this.P;
    let incoming = false;
    for (const q of this.bags) {
      if (q.state === 'home') { const h = r.S.bagSlots[q.k]; r.bone(row, B.bag + q.k, h[0], h[2], h[1], (q.k % 3 - 1) * 0.3, 0, 0, 1); continue; }
      if (q.state === 'gulp') { r.hide(row, B.bag + q.k); continue; }
      q.t += dt / TOSS; const k = clamp(q.t, 0, 1), m = this.at(MOUTH_AT[0], MOUTH_AT[1] + 0.02, MOUTH_AT[2] - 0.15);
      const a = q.from[0] + (m[0] - q.from[0]) * k, y = q.from[1] + (m[1] - q.from[1]) * k + Math.sin(k * Math.PI) * 1.05, b = q.from[2] + (m[2] - q.from[2]) * k;
      r.bone(row, B.bag + q.k, a, y, b, q.spin + k * 5, k * 7 % TAU, 0, 1);
      if (Math.random() < dt * 24) r.spawn(a, y, b, 0, 0, 0, { size: 0.17, col: mix(SEAT_COL[q.c], C.white, 0.3), life: 0.4, shape: 4, add: 0.7 });
      incoming = true;
      if (k >= 1) this.swallow(q);
    }
    if (this.gulp > 0 && (this.gulp -= dt) <= 0) { this.gulp = 0; while (this.pending.length > 1) { const q = this.pending.shift(); q.state = 'home'; } this.doBurp(); }
    this.burp = Math.max(0, this.burp - dt);
    // the face: watch whoever is near, open wide for a beanbag, blink now and then
    let who = null, wd = 5.5;
    for (const p of r.g.players) { if (!r.here(p)) continue; const [a, b] = r.local(p), d = Math.hypot(a - P.a, b - P.b); if (d < wd) { wd = d; who = [a - P.a, b - P.b]; } }
    const look = who ? clamp(wrapPi(Math.atan2(who[0], who[1]) - P.yaw), -0.28, 0.28) : Math.sin(r.t * 0.4) * 0.1;
    this.turn = dampAngle(this.turn, look, 3, dt);
    const smile = who && this.zoneNear(who) ? 0.16 : 0.03;
    const goal = incoming ? 1 : this.burp > 0.3 ? 0.75 : this.gulp > 0 ? 0 : smile;
    this.open = damp(this.open, goal, this.gulp > 0 ? 22 : 9, dt);
    if ((this.blink -= dt) < -0.14) this.blink = 2 + Math.random() * 3.5;
    this.lid = damp(this.lid, this.blink < 0 || this.gulp > 0 || this.burp > 0.35 ? 1 : 0, 28, dt);
    const squash = this.gulp > 0 ? Math.sin((this.gulp / GULP) * Math.PI) * 0.09 : 0, breathe = Math.sin(r.t * 2) * 0.012;
    const sy = 1 - squash + breathe, sx = 1 + squash * 0.7;
    r.bone(row, B.frog, P.a, 0.05, P.b, P.yaw, 0, 0, sx, sy, sx);
    const pitch = -this.open * 0.72, yaw = P.yaw + this.turn * 0.6, hinge = this.at(HINGE[0], 0, HINGE[2]), hy = 0.05 + HINGE[1] * sy;
    r.bone(row, B.frogHead, hinge[0], hy, hinge[2], yaw, pitch, 0, 1);
    const out = clamp(this.open - 0.45, 0, 0.55), tongue = this.at(0, 0, 0.02 + out * 0.25);
    r.bone(row, B.tongue, tongue[0], 0.05 + 1.03 * sy, tongue[2], P.yaw, out * 0.45 + Math.sin(r.t * 9) * out * 0.08, 0, 1);
    const cp = Math.cos(pitch), sp = Math.sin(pitch), c = Math.cos(yaw), s = Math.sin(yaw);
    for (const side of [-1, 1]) {
      const ex = side * LID_AT[0], ey = LID_AT[1] * cp - LID_AT[2] * sp, ez = LID_AT[1] * sp + LID_AT[2] * cp;
      r.bone(row, B.lid + (side + 1) / 2, hinge[0] + ex * c + ez * s, hy + ey, hinge[2] - ex * s + ez * c, yaw, pitch + (-0.85 + this.lid * 2.2), 0, 1);
    }
    // a bud lights for every beanbag, in the colour of whoever sent it
    for (let k = 0; k < this.lit.length; k++) if (Math.random() < dt * 9) {
      const m = this.at(BUDS[k][0], BUDS[k][1], BUDS[k][2]);
      r.spawn(m[0], m[1], m[2], 0, 0.06, 0, { size: 0.55, col: SEAT_COL[this.lit[k]], life: 0.5, shape: 0, add: 0.75 });
      if (Math.random() < 0.12) r.spawn(m[0], m[1] + 0.1, m[2], 0, 0.5, 0, { size: 0.22, col: mix(SEAT_COL[this.lit[k]], C.white, 0.4), life: 0.9, shape: 4, add: 0.8, spin: 2 });
    }
    r.twinkle(dt, P.a + 0.3, 2.2, P.b, C.mint, 2, 0.4);
  }
  zoneNear(who) { return who[0] > 0.9 && who[0] < 3.6 && Math.abs(who[1]) < 0.9; }
  blobs(blob) {
    blob(this.P.a, 0.08, this.P.b, 0.95, 0.4);
    for (const q of this.bags) if (q.state === 'home') { const h = this.r.S.bagSlots[q.k]; blob(h[0], h[2] - 0.05, h[1], 0.11, 0.3); }
  }
  rest() { for (const q of this.bags) q.state = 'home'; this.pending.length = 0; this.gulp = this.burp = this.open = 0; }
}

// ---------------------------------------------------------------- the singing flowers
const BEAT_LEN = 0.62, PAD = 0.38;
export class FlowerSong {
  constructor(room) {
    this.r = room; this.state = 'idle'; this.tune = []; this.at = 0; this.n = 0; this.t = 0; this.level = 2; this.songs = 0; this.misses = 0; this.quiet = 0; this.away = 0;
    this.flowers = Array.from({ length: 5 }, (_, k) => ({ k, sing: 0, glow: 0, wob: 0 }));
  }
  padUnder(p) {
    const r = this.r;
    if (!r.walker(p) || !p.grounded) return -1;
    const [a, b] = r.local(p);
    let best = -1, bd = PAD;
    r.S.petals.forEach(([x, z], k) => { const d = Math.hypot(a - x, b - z); if (d < bd) { bd = d; best = k; } });
    return best;
  }
  sing(k, soft = false) {
    const r = this.r, f = this.flowers[k], [a, b] = r.S.flowers[k], [pa, pb] = r.S.petals[k];
    f.sing = 1; f.glow = 1;
    r.note(hz([0, 4, 7, 9, 12][k]), 0.75, soft ? 0.11 : 0.15, 'triangle'); r.note(hz([0, 4, 7, 9, 12][k] + 12), 0.3, 0.03);
    for (let i = 0; i < 4; i++) r.spawn(a + (Math.random() - 0.5) * 0.5, 1.4, b + (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.6, 0.8 + Math.random() * 0.5, (Math.random() - 0.5) * 0.6,
      { size: 0.3, col: mix(FLOWER_COL[k], C.white, i * 0.15), life: 1.1, shape: i & 1 ? 6 : 4, add: 0.4, spin: 1.5 });
    r.spawn(pa, 0.15, pb, 0, 0.05, 0, { size: 1.1, col: FLOWER_COL[k], life: 0.45, shape: 0, add: 0.8 });
  }
  /** a new tune: never the same flower twice running */
  start() {
    if (this.state === 'sing' || this.state === 'yay') return;
    if (this.state === 'idle') {
      this.tune = [];
      for (let k = 0; k < this.level; k++) { let q; do q = Math.floor(Math.random() * 5); while (q === this.tune[k - 1]); this.tune.push(q); }
      this.at = 0; this.misses = 0;
    }
    this.state = 'sing'; this.n = 0; this.t = -0.3; this.quiet = 0; this.away = 0;
  }
  wrong(k) {
    const r = this.r; this.flowers[k].wob = 1; this.misses++; r.giggle(k * 2 - 4, 0.09);
    this.state = 'wait'; this.t = 0;
  }
  right() {
    const r = this.r; this.at++; this.misses = 0; this.quiet = 0;
    if (this.at < this.tune.length) return;
    this.state = 'yay'; this.t = 0; this.songs++; this.level = this.level >= 5 ? 3 : this.level + 1;
    r.party(r.S.petals[2][0] + 0.8, r.S.petals[2][1] - 0.4, 2.8);
    [0, 4, 7, 9, 12, 16].forEach((s, i) => r.note(hz(s + 12), 0.5, 0.07, 'triangle', 0.5 + i * 0.12));
  }
  offer(p, put) {
    if (this.state === 'sing' || this.state === 'yay') return;
    this.r.button(put, p, 4, { icon: '🎵', text: this.state === 'idle' ? 'Sing me a song' : 'Hear it again', go: () => this.start() });
  }
  update(dt) {
    const r = this.r, g = r.g, S = r.S; this.t += dt; this.quiet += dt;
    for (const p of g.players) {
      const k = this.padUnder(p);
      if (k >= 0 && k !== p.fpad) {
        this.sing(k, this.state !== 'listen'); g.rumble(p, 0, 0.3, 50);
        if (this.state === 'listen') { if (k === this.tune[this.at]) this.right(); else this.wrong(k); }
      }
      p.fpad = k;
    }
    if (this.state === 'sing') {
      if (this.t > BEAT_LEN) { this.t = 0; if (this.n < this.tune.length) this.sing(this.tune[this.n++]); else { this.state = 'listen'; this.quiet = 0; } }
    } else if (this.state === 'wait') { // they giggled: now they sing it again, and you keep what you had
      if (this.t > 1.2) { this.state = 'sing'; this.n = 0; this.t = 0; }
    } else if (this.state === 'listen') {
      if (this.quiet > 9) { this.state = 'sing'; this.n = 0; this.t = 0; this.quiet = 0; }
      this.away = g.players.some((p) => { const [a, b] = r.local(p); return r.here(p) && Math.hypot(a - S.song.a, b - S.song.b) < 4.5; }) ? 0 : this.away + dt;
      if (this.away > 8) this.state = 'idle';
    } else if (this.state === 'yay') {
      if (r.newBeat) this.flowers[r.beat % 5].sing = 1;
      if (this.t > 3) this.state = 'idle';
    }
    // a little help: after a giggle, the right flower glows softly
    const hint = this.state === 'listen' && this.misses > 0 ? this.tune[this.at] : -1;
    this.flowers.forEach((f, k) => {
      const [a, b, yaw] = S.flowers[k];
      f.sing = Math.max(0, f.sing - dt * 2.2); f.wob = Math.max(0, f.wob - dt * 1.3);
      f.glow = damp(f.glow, f.sing > 0.1 ? 1 : k === hint ? 0.65 + 0.3 * Math.sin(r.t * 6) : this.state === 'yay' ? 0.8 : 0, f.sing > 0.1 ? 20 : 6, dt);
      const bounce = Math.sin((1 - f.sing) * Math.PI) * (f.sing > 0 ? 1 : 0);
      const roll = Math.sin(r.t * 1.3 + k * 1.7) * 0.05 + Math.sin(r.t * 24) * f.wob * 0.28;
      const y = 1.14 + bounce * 0.12, pitch = -0.1 + Math.sin(r.t * 1.1 + k) * 0.03 - bounce * 0.22;
      r.bone(ROWS_USED.garden, BONES.flower + k, a, y, b, yaw, pitch, roll, 1 + bounce * 0.16, 1 + bounce * 0.2, 1);
      if (f.glow > 0.12) { const s = 0.7 + 0.3 * f.glow; r.bone(ROWS_USED.garden, BONES.halo + k, a, y, b, yaw, pitch, roll, s * (1 + bounce * 0.16), s * (1 + bounce * 0.2), 1); }
      else r.hide(ROWS_USED.garden, BONES.halo + k);
      if (this.state === 'listen' && Math.random() < dt * 0.5) r.twinkle(1, S.petals[k][0], 0.15, S.petals[k][1], FLOWER_COL[k], 6, 9);
    });
    if (this.state === 'idle') r.twinkle(dt, S.song.a, 1.3, S.song.b, C.butter, 6, 1);
  }
  rest() { this.state = 'idle'; for (const f of this.flowers) f.sing = f.glow = f.wob = 0; }
}

// ---------------------------------------------------------------- the marble run
const lengths = (pts) => pts.slice(1).map((p, k) => Math.hypot(p[0] - pts[k][0], p[1] - pts[k][1]));
export class MarbleRun {
  constructor(room) {
    this.r = room; this.M = room.S.marble; this.gates = [0, 1]; this.lean = [0, 0]; this.spinA = 0; this.spinV = 0; this.swing = 0; this.swingT = 9; this.landed = 0; this.dropped = 0; this.wait = 0;
    this.marbles = Array.from({ length: 10 }, (_, k) => ({ k, c: Math.floor(k / 2), state: 'wait', path: null, name: '', i: 0, s: 0, v: 1, u: 0, y: 0, roll: 0, t: 0, from: [0, 0] }));
  }
  free(c) { return this.marbles.find((q) => q.c === c && q.state === 'wait'); }
  offer(p, put) {
    const r = this.r;
    if (this.free(seat(p))) r.button(put, p, 1, { icon: '🔮', text: 'Drop a marble', go: () => this.drop(p) });
    r.button(put, p, 2, { icon: '🔀', text: 'Switch the top', go: () => this.flip(0) });
    r.button(put, p, 3, { icon: '🔀', text: 'Switch the bottom', go: () => this.flip(1) });
  }
  flip(k) { this.gates[k] ^= 1; this.r.note(this.gates[k] ? 520 : 390, 0.12, 0.1, 'triangle', 0, 1.3); const [u, y] = RUN.switches[k]; this.r.burst(this.M.a + u, y - 0.25, this.M.b + 0.3, C.butter, 6, 0.8, 4); }
  drop(p) {
    const q = this.free(seat(p)); if (!q) return false;
    q.state = 'roll'; q.name = 'in'; q.path = RUN.in; q.len = lengths(RUN.in); q.i = 0; q.s = 0; q.v = 1; [q.u, q.y] = RUN.in[0]; this.dropped++;
    this.r.note(pent(14 + q.c), 0.2, 0.1, 'sine'); this.r.g.rumble(p, 0, 0.35, 60);
    this.r.burst(this.M.a, RUN.in[0][1] + 0.3, this.M.b + 0.2, SEAT_COL[q.c], 8, 0.9, 4);
    return true;
  }
  /** the next stretch of the way, decided by the gates as they are when the marble gets there */
  next(q) {
    const to = q.name === 'in' ? (this.gates[0] ? 'upR' : 'upL') : q.name.startsWith('up') ? (this.gates[1] ? 'lowR' : 'lowL') : null;
    if (!to) { q.state = 'tray'; q.t = 0; this.arrive(q); return; }
    q.name = to; q.path = RUN[to]; q.len = lengths(q.path); q.i = 0; q.s = 0;
  }
  arrive(q) {
    const r = this.r; this.landed++;
    r.jingle([12, 16, 19, 24], 0.07, 0.07); r.burst(this.M.a, 0.75, this.M.b + 0.3, SEAT_COL[q.c], 14, 1.6);
    if (this.landed % 6 === 0) r.party(this.M.a, this.M.b + 1.4, 3);
  }
  update(dt) {
    const r = this.r, g = r.g, M = this.M, row = ROWS_USED.bowl;
    this.wait -= dt;
    for (const p of g.players) { // dance beside the board and marbles rain down
      if (p.dance < 0 || !r.newBeat || r.beat % 2 || this.wait > 0 || !r.walker(p)) continue;
      const [a, b] = r.local(p);
      if (Math.abs(a - M.a) < 1.6 && b < M.b + 2.4) { this.drop(p); this.wait = 0.4; }
    }
    for (const q of this.marbles) {
      if (q.state === 'wait') { r.hide(row, BONES.marble + q.k); continue; }
      let z = RUN.z, s = 1;
      if (q.state === 'roll') {
        const A = q.path[q.i], B = q.path[q.i + 1], l = q.len[q.i];
        q.v = clamp(q.v + ((A[1] - B[1]) / l * 5.5 - 0.7 * q.v + 0.4) * dt, 0.75, 2.4);
        q.s += q.v * dt;
        const k = clamp(q.s / l, 0, 1), u = A[0] + (B[0] - A[0]) * k;
        q.roll -= (u - q.u) / RUN.r; q.u = u; q.y = A[1] + (B[1] - A[1]) * k;
        if (q.name === 'upL' && A[0] >= RUN.bell[0] && B[0] < RUN.bell[0] && k > 0.5 && !q.rang) { q.rang = true; this.swingT = 0; r.note(1318, 0.9, 0.09); r.note(1976, 0.5, 0.03); }
        if (q.name === 'upR' && u > RUN.wheel[0] - 0.15 && u < RUN.wheel[0] + 0.15 && this.spinV < 8) { this.spinV = 14; r.note(784, 0.3, 0.07, 'triangle', 0, 1.4); }
        if (k >= 1) {
          q.i++; q.s = 0;
          r.note(pent(12 - q.i - (q.name.startsWith('low') ? 5 : 0)), 0.3, 0.06, 'triangle'); // every corner plays the next note down
          if (Math.random() < 0.7) r.spawn(M.a + q.u, q.y - 0.1, M.b + 0.28, 0, 0.4, 0.2, { size: 0.2, col: mix(SEAT_COL[q.c], C.white, 0.4), life: 0.6, shape: 4, add: 0.8 });
          if (q.i >= q.path.length - 1) { q.rang = false; this.next(q); }
        }
      } else if (q.state === 'tray') { // a happy little bounce in the tray
        q.t += dt; q.u = q.u * Math.exp(-3 * dt) + Math.sin(q.t * 7 + q.k) * dt * 0.8; q.y = 0.56 + Math.abs(Math.sin(q.t * 9)) * 0.16 * Math.max(0, 1 - q.t);
        z = 0.2;
        if (q.t > 1.4) { q.state = 'float'; q.t = 0; q.from = [q.u, q.y]; }
      } else { // and floats back up into the top
        q.t += dt / 1.3; const k = clamp(q.t, 0, 1), e = k * k * (3 - 2 * k);
        q.u = q.from[0] * (1 - e) + Math.sin(k * Math.PI) * (q.c % 2 ? 1.4 : -1.4); q.y = q.from[1] + (3.62 - q.from[1]) * e; z = 0.2 + Math.sin(k * Math.PI) * 0.2;
        s = 1 - 0.5 * Math.sin(k * Math.PI);
        if (Math.random() < dt * 20) r.spawn(M.a + q.u, q.y, M.b + z, 0, 0, 0, { size: 0.16, col: mix(SEAT_COL[q.c], C.white, 0.5), life: 0.45, shape: 4, add: 0.8 });
        if (k >= 1) q.state = 'wait';
      }
      r.bone(row, BONES.marble + q.k, M.a + q.u, q.y, M.b + z, 0, 0, q.roll % TAU, s);
    }
    for (let k = 0; k < 2; k++) { // the gates lean the way they will send the next marble
      this.lean[k] = damp(this.lean[k], this.gates[k] ? -0.8 : 0.8, 14, dt);
      const [u, y] = RUN.switches[k];
      r.bone(row, BONES.flap + k, M.a + u, y - 0.42, M.b + 0.1, 0, 0, this.lean[k]);
    }
    this.spinV = damp(this.spinV, 0.4, 1.1, dt); this.spinA = (this.spinA + this.spinV * dt) % TAU;
    r.bone(row, BONES.wheel, M.a + RUN.wheel[0], RUN.wheel[1], M.b + 0.11, 0, 0, this.spinA);
    this.swingT += dt; this.swing = Math.sin(this.swingT * 14) * 0.5 * Math.exp(-this.swingT * 2.2);
    r.bone(row, BONES.bell, M.a + RUN.bell[0], RUN.bell[1] + 0.19, M.b + 0.14, 0, 0, this.swing);
  }
  rest() { for (const q of this.marbles) { q.state = 'wait'; q.rang = false; } }
}
