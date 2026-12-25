// Things to do on Fernwild: warm the great eggs until they hatch, play the mushroom drums until the dinosaurs
// dance, slide down the mud, make Heart Hill puff, and splash. One child can do all of it; friends make it quicker.
import { clamp, damp, dampAngle, lerp, TAU } from '../../core/math.js';
import { C, mix } from '../../brand.js';
import { getOn, getOff } from '../rides.js';
import { DinoRig } from '../../actors/fern-rig.js';
import { EGGS, EGG_BONES, EGG_COATS, BABY_N, BABY_BONES, FLY_BONES } from '../../actors/fern-little.js';
import { HILL, NEST, DRUMS, FALLS, POOL, POND, STREAM, MUD, along, gridHeight } from '../../world/isles/fern-land.js';
import { drumAt } from '../../world/isles/fern.js';
import { DRUM_COLS, SLIDE_PATH, CURTAIN_Z } from '../../world/isles/fern-places.js';
import { blinkStep } from './fern-beasts.js';

// ================================================================ the nest
export const EGG_AT = [[-1.35, 0.45], [1.3, -0.35], [0.05, -1.55]];
const WARM_SIT = 0.3, WARM_STAND = 0.12, WARM_SHARE = 0.05, HATCH = 1.7, ROAM_WITH = 28, REST = 10, AWAY = 34;

export class Nest {
  constructor(F) {
    this.F = F; this.g = F.g; const W = this.g.world;
    this.x = F.x + NEST.x; this.z = F.z + NEST.z; this.y = W.height(this.x, this.z) + 0.1; this.away = 0; this.done = 0;
    this.eggs = EGG_AT.map(([dx, dz], k) => ({ k, x: this.x + dx, z: this.z + dz, y: this.y, state: 'egg', warm: 0, t: 0, who: null, pop: 1, wob: 0,
      rig: new DinoRig(EGG_BONES, F.rows[2], FLY_BONES.length + k * EGG_BONES.length) }));
    this.babies = this.eggs.map((e, k) => ({ k, egg: e, x: e.x, z: e.z, y: e.y, yaw: k * 2, v: 0, t: 0, tx: e.x, tz: e.z, hop: k, out: 0, friend: null, joy: 0,
      rig: new DinoRig(BABY_BONES[k], F.rows[2], FLY_BONES.length + EGGS * EGG_BONES.length + k * BABY_N) }));
    this.spot = [this.x, this.y + 0.8, this.z]; this.bspot = [this.x, this.y + 0.5, this.z]; this.br = 4;
  }
  cuddle(p, e) {
    p.emote = 'sit'; p.emoteT = 9; p.dance = -1; e.who = p; e.wob = 1; this.g.hearts(p); this.g.rumble(p, 0.05, 0.3, 90);
    p.yaw = p.moveYaw = Math.atan2(e.x - p.x, e.z - p.z);
  }
  hatch(e) {
    const F = this.F; e.state = 'hatch'; e.t = 0; const col = EGG_COATS[e.k][1];
    F.jingle([7, 11, 14, 19], 0.1); F.puffs(e.x, e.y + 1, e.z, C.butter, 14, 2.6, 0.26, 3);
    for (const p of this.g.players) if (Math.hypot(p.x - e.x, p.z - e.z) < 6) { this.g.rumble(p, 0.25, 0.6, 220); this.g.hearts(p); }
    F.hearts(e.x, e.y + 1.8, e.z, col, 6);
  }
  peep(b) { if (this.F.anyNear(b.x, b.z, 22)) { const f = [520, 700, 620][b.k]; this.F.tone(f, 0.1, 0.05, 'triangle', 0, 1.35); this.F.tone(f * 1.5, 0.14, 0.04, 'triangle', 0.12, 0.9); } }

  update(dt) {
    const g = this.g, F = this.F, W = g.world, t = F.t;
    const warmers = g.players.filter((p) => p.mode === 'foot' && p.speed < 2.2 && Math.hypot(p.x - this.x, p.z - this.z) < NEST.r + 0.6 && Math.abs(p.y - this.y) < 1.6);
    for (const e of this.eggs) {
      e.pop = Math.min(1, e.pop + dt * 1.4); e.wob = Math.max(0, e.wob - dt * 1.2);
      if (e.state === 'egg') {
        let rate = warmers.length > 1 ? WARM_SHARE * warmers.length : 0, near = false;
        for (const p of warmers) {
          if (Math.hypot(p.x - e.x, p.z - e.z) > 1.75) continue;
          near = true; rate += p.emote === 'sit' ? WARM_SIT : WARM_STAND; e.who = p;
        }
        const was = e.warm; e.warm = Math.min(1, e.warm + rate * dt); // warmth is never lost
        if (rate > 0 && Math.random() < dt * (1.5 + rate * 8)) { const p = warmers[Math.floor(Math.random() * warmers.length)]; if (p) F.bit(lerp(p.x, e.x, 0.6), e.y + 1 + Math.random() * 0.4, lerp(p.z, e.z, 0.6), mix(p.brand.color, C.white, 0.25), 2, (e.x - p.x) * 0.3, 0.9, (e.z - p.z) * 0.3, 0.26, 1.1, -0.2); }
        if (Math.floor(e.warm * 4) > Math.floor(was * 4) && e.warm < 1) { e.wob = 1; F.tone(330 + e.warm * 330, 0.12, 0.07, 'sine'); F.tone(392 + e.warm * 392, 0.14, 0.05, 'sine', 0.1); }
        if (e.warm >= 1) this.hatch(e);
        e.near = near;
      } else if (e.state === 'hatch') { e.t += dt; if (e.t >= HATCH) { e.state = 'out'; const b = this.babies[e.k]; b.friend = e.who; b.t = 0; this.peep(b); this.done = this.eggs.filter((q) => q.state !== 'egg').length; if (this.eggs.every((q) => q.state === 'out')) g.acts.party(this.x, this.y, this.z); } }
      else e.t += dt;
    }
    // everybody gone home: new eggs next time, and the babies are asleep inside them
    this.away = F.anyNear(this.x, this.z, AWAY) ? 0 : this.away + dt;
    if (this.away > REST && this.eggs.some((e) => e.state === 'out')) for (const e of this.eggs) { e.state = 'egg'; e.warm = 0; e.t = 0; e.pop = 0.2; e.who = null; const b = this.babies[e.k]; b.friend = null; b.x = e.x; b.z = e.z; b.y = e.y; }

    // ---- the eggs
    for (const e of this.eggs) {
      const r = e.rig.reset(), open = e.state === 'egg' ? 0 : e.state === 'hatch' ? clamp(e.t / HATCH, 0, 1) : 1, warm = e.state === 'egg' ? e.warm : 0;
      const stir = e.state === 'hatch' ? 1 - open * 0.7 : Math.max(e.wob, e.near ? 0.25 + warm * 0.6 : warm * 0.3);
      const rock = Math.sin(t * (9 + warm * 8) + e.k * 2) * stir * 0.09 * (e.state === 'out' ? 0 : 1);
      // the lid peeps open as she warms, then flies off and lands beside the shell
      const up = e.state === 'egg' ? warm * warm * 0.09 * (0.6 + 0.4 * Math.abs(Math.sin(t * 7 + e.k))) : Math.sin(Math.min(1, open * 1.5) * Math.PI * 0.5) * 1.5, away = clamp((open - 0.4) / 0.6, 0, 1);
      const a = [-2.4, 0.9, 3.14][e.k]; r.oy[1] = up * (1 - away) - 0.68 * away; r.ox[1] = Math.sin(a) * away * 1.15; r.oz[1] = Math.cos(a) * away * 1.15; r.rz[1] = -Math.sin(a) * away * 2.5; r.rx[1] = Math.cos(a) * away * 2.5;
      const s = e.pop < 1 ? e.pop * (1 + Math.sin(e.pop * Math.PI) * 0.15) : 1;
      r.write(g.gfx.bones, e.x, e.y, e.z, e.k * 1.3 + 0.2, 0, rock, s);
    }
    // ---- and who was inside
    let n = 0, sx = 0, sz = 0;
    for (const b of this.babies) {
      const e = b.egg; let hidden = e.state === 'egg', x, y, z, scale = 1;
      if (e.state === 'hatch') { const u = clamp((e.t - 0.25) / (HATCH - 0.25), 0, 1); hidden = u <= 0; b.x = e.x; b.z = e.z; b.y = e.y; x = e.x; z = e.z; y = e.y + 0.45 + Math.sin(u * Math.PI * 0.5) * 0.28; scale = 0.4 + u * 0.75; b.yaw = dampAngle(b.yaw, e.who ? Math.atan2(e.who.x - e.x, e.who.z - e.z) : 0, 6, dt); }
      else if (e.state === 'out') this.toddle(b, dt);
      const r = b.rig.reset();
      if (!hidden) {
        if (e.state === 'out') { x = b.x; y = b.y; z = b.z; scale = 1.15; }
        const move = clamp(b.v / 2, 0, 1), dance = F.party > 0 && b.v < 0.5, beat = g.sound.beat(); b.hop += dt * (4 + b.v * 3.4);
        r.oy[0] = Math.abs(Math.sin(b.hop)) * 0.14 * move; r.rz[0] = Math.sin(b.hop) * 0.16 * move;
        if (dance) { r.oy[0] = Math.abs(Math.sin(beat * Math.PI + b.k)) * 0.24; r.rz[0] = Math.sin(beat * Math.PI + b.k) * 0.2; }
        if (b.joy > 0) { b.joy -= dt; r.oy[0] += Math.abs(Math.sin(b.joy * 9)) * 0.3; }
        const p = b.friend; r.ry[1] = p ? clamp(dampAngle(0, Math.atan2(p.x - x, p.z - z) - b.yaw, 99, 1), -0.8, 0.8) : Math.sin(t * 0.8 + b.k) * 0.4; r.rx[1] = -0.12 + Math.sin(t * 2 + b.k) * 0.05;
        r.ry[3] = Math.sin(t * (b.joy > 0 ? 14 : 4) + b.k) * 0.35;
        r.blink(2, blinkStep(b, dt));
        sx += x; sz += z; n++;
      } else { x = e.x; z = e.z; y = e.y + 0.3; scale = 0.001; }
      r.write(g.gfx.bones, x, y, z, b.yaw, 0, 0, scale);
    }
    this.out = n; if (n) { this.bspot[0] = sx / n; this.bspot[2] = sz / n; this.br = 2 + Math.max(...this.babies.filter((b) => b.egg.state !== 'egg').map((b) => Math.hypot(b.x - sx / n, b.z - sz / n))); this.bspot[1] = W.height(sx / n, sz / n) + 0.6; }
  }
  toddle(b, dt) {
    const g = this.g, W = g.world, F = this.F; let p = b.friend;
    if (p && (!g.players.includes(p) || Math.hypot(p.x - this.x, p.z - this.z) > ROAM_WITH)) p = b.friend = null;
    let speed = 0; b.t -= dt;
    if (F.party > 0) { const a = b.k / EGGS * TAU + 1.9; b.tx = F.x + DRUMS.x + Math.cos(a) * 2.5; b.tz = F.z + DRUMS.z + Math.sin(a) * 2.5; speed = 5; }
    else if (p) { const a = p.yaw + Math.PI + (b.k - 1) * 1.1; b.tx = p.x + Math.sin(a) * 1.6; b.tz = p.z + Math.cos(a) * 1.6; speed = clamp(Math.hypot(b.tx - b.x, b.tz - b.z) * 2.2, 0, 9); }
    else { if (b.t < 0) { b.t = 2 + Math.random() * 3; const a = Math.random() * TAU, d = 1 + Math.random() * 3.5; b.tx = this.x + Math.cos(a) * d; b.tz = this.z + Math.sin(a) * d; } speed = 1.3; }
    const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz); if (d < 0.25) speed = 0;
    b.v = damp(b.v, speed, 8, dt);
    if (d > 0.25 && b.v > 0.05) { const s = Math.min(d, b.v * dt); b.x += dx / d * s; b.z += dz / d * s; W.push(b, 0.3, 0.6); b.yaw = dampAngle(b.yaw, Math.atan2(dx, dz), 8, dt); }
    else if (p) b.yaw = dampAngle(b.yaw, Math.atan2(p.x - b.x, p.z - b.z), 4, dt);
    b.y = damp(b.y, W.surface(b.x, b.z, b.y + 0.3, 0.9), 12, dt);
  }
  offer(p, put) {
    if (Math.hypot(p.x - this.x, p.z - this.z) > ROAM_WITH) return;
    for (const e of this.eggs) {
      if (e.state !== 'egg' || e.pop < 0.9 || p.emote === 'sit') continue;
      if (Math.hypot(p.x - e.x, p.z - e.z) < 1.75) put(e.x, p.y, e.z, 1.75, { icon: '🥚', text: 'Cuddle egg', go: () => this.cuddle(p, e) });
    }
    for (const b of this.babies) if (b.egg.state === 'out' && b.joy <= 0 && Math.hypot(p.x - b.x, p.z - b.z) < 1.5) put(b.x, p.y, b.z, 1.5, { icon: '💕', text: 'Hug', go: () => { b.friend = p; b.joy = 1.4; this.g.hearts(p); this.peep(b); } });
  }
  draw(D, blob) {
    D.push({ mesh: 'fernEggs', low: 'fernEggsL', rows: [this.eggs[0].rig.row], spots: [this.spot], r: 4, near: 24, far: 150 });
    for (const e of this.eggs) blob(e.x, e.y + 0.1, e.z, 0.7, 0.4);
    if (this.out || this.eggs.some((e) => e.state === 'hatch')) {
      D.push({ mesh: 'fernBabies', low: 'fernBabiesL', rows: [this.babies[0].rig.row], spots: [this.bspot], r: this.br, near: 16 + this.br, far: 110 + this.br });
      for (const b of this.babies) if (b.egg.state === 'out') blob(b.x, b.y + 0.1, b.z, 0.36, 0.45);
    }
  }
}

// ================================================================ the drum ring
const NOTES = [0, 2, 4, 7, 9, 12], HEAT = 7, DANCE = 14;
export class Drums {
  constructor(F) {
    this.F = F; this.g = F.g; const W = this.g.world;
    this.x = F.x + DRUMS.x; this.z = F.z + DRUMS.z; this.y = W.height(this.x, this.z); this.heat = 0; this.beat = 0;
    this.list = Array.from({ length: DRUMS.n }, (_, k) => { const [lx, lz] = drumAt(k), x = F.x + lx, z = F.z + lz; return { k, x, z, y: W.height(x, z) + DRUMS.top }; });
  }
  hit(d, p, loud = 1) {
    const g = this.g, F = this.F, f = 196 * Math.pow(2, NOTES[d.k] / 12);
    F.tone(f, 0.45, 0.16 * loud, 'sine', 0, 0.62); F.tone(f * 2, 0.22, 0.05 * loud, 'triangle'); F.tone(f * 4, 0.09, 0.02 * loud, 'sine');
    const col = DRUM_COLS[d.k];
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; F.bit(d.x + Math.cos(a) * 0.5, d.y + 0.1, d.z + Math.sin(a) * 0.5, mix(col, C.white, 0.2), i % 3 ? 4 : 6, Math.cos(a) * 2, 1.6, Math.sin(a) * 2, i % 3 ? 0.2 : 0.42, 0.8, 1.5); }
    if (p) g.rumble(p, 0.35 * loud, 0.1, 90);
    this.heat = Math.min(HEAT + 2, this.heat + 0.8 * loud);
  }
  update(dt) {
    const g = this.g, F = this.F; let dancers = 0;
    const b = Math.floor(g.sound.beat()), beat = b !== this.beat; this.beat = b;
    for (const p of g.players) {
      let under = -1;
      if (p.mode === 'foot' && p.grounded) for (const d of this.list) if (Math.abs(p.y - d.y) < 0.2 && Math.hypot(p.x - d.x, p.z - d.z) < 0.9) under = d.k;
      if (under >= 0 && under !== p.fernDrum) this.hit(this.list[under], p);
      p.fernDrum = under;
      if (p.dance >= 0 && Math.hypot(p.x - this.x, p.z - this.z) < DRUMS.r + 2.6) {
        dancers++;
        if (beat) { this.heat += 0.55; const d = this.list[((b + p.slot * 2) % DRUMS.n + DRUMS.n) % DRUMS.n]; this.hit(d, p, 0.45); }
      }
    }
    if (F.party > 0) { F.party -= dt; if (dancers) F.party = Math.max(F.party, 4); this.heat = 0; }
    else if (this.heat >= HEAT) {
      F.party = DANCE; this.heat = 0; F.jingle([0, 4, 7, 12, 7, 12, 16], 0.11);
      for (let k = 0; k < 3; k++) g.firework(this.x + (k - 1) * 4, this.y + 9 + (k & 1) * 2, this.z, [C.rose, C.butter, C.sky][k], k * 0.4, k === 1 ? 0 : undefined);
      for (const p of g.players) if (Math.hypot(p.x - this.x, p.z - this.z) < 20) { g.hearts(p); g.rumble(p, 0.3, 0.6, 250); }
    } else this.heat = Math.max(0, this.heat - dt * 0.12);
    if (F.party > 0 && Math.random() < dt * 8) F.bit(this.x + (Math.random() - 0.5) * 9, this.y + 1 + Math.random(), this.z + (Math.random() - 0.5) * 9, DRUM_COLS[Math.floor(Math.random() * 6)], Math.random() < 0.5 ? 6 : 2, 0, 1.6, 0, 0.55, 1.8, -0.1);
  }
  offer(p, put) {
    if (Math.hypot(p.x - this.x, p.z - this.z) > DRUMS.r + 2) return;
    for (const d of this.list) if (p.fernDrum !== d.k && Math.hypot(p.x - d.x, p.z - d.z) < 1.5) put(d.x, p.y, d.z, 1.5, { icon: '🥁', text: 'Drum', go: () => { this.hit(d, p); p.emote = 'cheer'; p.emoteT = 0.5; } });
  }
}

// ================================================================ the mud slide
const SLIDE_TOP = 11.5;
const PATH = (() => { const P = SLIDE_PATH.pts, S = [0]; for (let k = 1; k < P.length; k++) S.push(S[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); return { P, S, length: S[S.length - 1] }; })();
/** the point s metres down the slide, local */
export function slideAt(s, out) {
  const { P, S } = PATH; let k = 1; while (k < P.length - 1 && S[k] < s) k++;
  const a = P[k - 1], b = P[k], t = clamp((s - S[k - 1]) / (S[k] - S[k - 1] || 1), 0, 1);
  out.x = lerp(a[0], b[0], t); out.z = lerp(a[1], b[1], t); out.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); return out;
}
export class MudSlide {
  constructor(F) {
    this.F = F; this.g = F.g; const [x, z] = MUD[0], [ex, ez] = MUD[MUD.length - 1];
    this.x = F.x + x; this.z = F.z + z; this.y = gridHeight(x, z); this.ex = F.x + ex; this.ez = F.z + ez; this.length = PATH.length;
  }
  start(p) {
    const g = this.g; if (!getOn(g, p, this, { pose: 'sit', cam: [7.8, 1.5, -0.42] })) return;
    p.fern = { s: 0.2, v: 3.5 }; g.fx('whoosh', p); g.rumble(p, 0.15, 0.5, 350);
  }
  unride(p) { p.fern = null; p.fernSlid = 2.5; getOff(this.g, p); }
  carry(p, dt) {
    const f = p.fern; if (!f) return;
    if (p.pad.hit.jump && !p.ui) { this.unride(p); return; }
    const F = this.F, W = this.g.world; f.v = Math.min(SLIDE_TOP, f.v + 7.5 * dt); f.s += f.v * dt;
    const o = slideAt(f.s, this.o ||= {}); p.x = F.x + o.x; p.z = F.z + o.z; p.y = gridHeight(o.x, o.z) + 0.3; p.yaw = o.yaw; p.speed = f.v;
    if (Math.random() < dt * 34) F.bit(p.x + (Math.random() - 0.5) * 0.9, p.y - 0.1, p.z + (Math.random() - 0.5) * 0.9, Math.random() < 0.55 ? F.MUDDY : C.blush, 7, (Math.random() - 0.5) * 2, 1.5 + Math.random() * 1.5, (Math.random() - 0.5) * 2, 0.22, 0.7, 7);
    if (f.s >= this.length) this.land(p);
  }
  land(p) {
    const g = this.g, F = this.F; p.fern = null; p.fernSlid = 2.5;
    const x = this.ex + 0.6, z = this.ez + 0.3, y = g.world.height(x, z) + 0.3;
    getOff(g, p, x, y, z); p.vy = 6; p.vx = Math.sin(p.yaw) * 2; p.vz = Math.cos(p.yaw) * 2;
    for (let k = 0; k < 18; k++) { const a = k / 18 * TAU; F.bit(x + Math.cos(a) * 0.8, y, z + Math.sin(a) * 0.8, k % 3 ? F.MUDDY : C.blush, 7, Math.cos(a) * 2.6, 3 + Math.random() * 2.5, Math.sin(a) * 2.6, 0.32, 0.9, 9); }
    g.fx('splash', p); g.hearts(p); g.rumble(p, 0.4, 0.5, 200); F.jingle([12, 19, 24], 0.07);
    if (this.last && this.last !== p && F.t - this.lastAt < 2.5) g.firework(x, y + 8, z, p.brand.color, 0, 0); // two friends arriving together
    this.last = p; this.lastAt = F.t;
  }
  update(dt) {
    for (const p of this.g.players) {
      p.fernSlid = Math.max(0, (p.fernSlid || 0) - dt);
      // walking onto the leaf mat is enough
      if (p.mode === 'foot' && !p.ui && !p.comet && p.grounded && !p.fernSlid && Math.abs(p.x - this.x) < 0.9 && Math.abs(p.z - this.z) < 0.9 && Math.abs(p.y - this.y) < 0.8) this.start(p);
    }
  }
  offer(p, put) {
    if (p.fernSlid || Math.hypot(p.x - this.x, p.z - this.z) > 2.6 || Math.abs(p.y - this.y) > 2) return;
    put(this.x, p.y, this.z, 2.6, { icon: '🛝', text: 'Slide!', go: () => this.start(p) });
  }
}
// ================================================================ Heart Hill, and the water
export class Hill {
  constructor(F) {
    this.F = F; this.g = F.g; this.x = F.x + HILL.x; this.z = F.z + HILL.z; this.y = this.g.world.height(this.x, this.z) + 0.6; this.t = 0; this.rest = 0;
  }
  /** one heart or bubble, floating up and away */
  breathe(big = 1) {
    const heart = Math.random() < 0.62, a = Math.random() * TAU, d = Math.random() * 2.2;
    this.g.gfx.spawn(this.x + Math.cos(a) * d, this.y + 0.5, this.z + Math.sin(a) * d, (Math.random() - 0.5) * 1.4 + 0.5, 2.6 + Math.random() * 1.6, (Math.random() - 0.5) * 1.4,
      { size: (heart ? 1.3 : 1.0) * (0.7 + Math.random() * 0.8) * big, col: heart ? (Math.random() < 0.5 ? C.rose : C.blush) : (Math.random() < 0.5 ? C.sky : C.lilac), life: 5.5 + Math.random() * 2, shape: heart ? 2 : 7, g: -0.12, add: heart ? 0.15 : 0.45 });
  }
  burst(p) {
    const g = this.g, F = this.F; this.rest = 1.6;
    for (let k = 0; k < 34; k++) { const a = k / 34 * TAU * 3, v = 1.5 + Math.random() * 3; g.gfx.spawn(this.x, this.y + 0.8, this.z, Math.cos(a) * v, 6 + Math.random() * 6, Math.sin(a) * v, { size: 0.7 + Math.random() * 0.9, col: [C.rose, C.blush, C.butter, C.lilac, C.sky, mix(p.brand.color, C.white, 0.2)][k % 6], life: 2.6 + Math.random() * 1.5, shape: k % 3 ? 2 : 7, g: 3, add: 0.2, delay: k * 0.015 }); }
    F.tone(98, 0.6, 0.14, 'sine', 0, 2.2); F.jingle([0, 4, 7, 11, 14, 19, 24], 0.07);
    for (const q of g.players) if (Math.hypot(q.x - this.x, q.z - this.z) < 14) g.rumble(q, 0.45, 0.6, 320);
    g.hearts(p);
    if (g.players.filter((q) => Math.hypot(q.x - this.x, q.z - this.z) < HILL.rim + 1).length > 1) for (let k = 0; k < 4; k++) g.firework(this.x + Math.cos(k * 1.6) * 7, this.y + 12 + (k & 1) * 3, this.z + Math.sin(k * 1.6) * 7, [C.rose, C.butter, C.mint, C.lilac][k], 0.3 + k * 0.3, k & 1 ? 0 : undefined);
  }
  update(dt) {
    this.rest -= dt; this.t -= dt;
    if (this.t <= 0) { this.t = 0.42; this.breathe(); if (Math.sin(this.F.t * 0.7) > 0.75) this.breathe(1.25); }
    const F = this.F, g = this.g, c = Math.cos(FALLS.ry), s = Math.sin(FALLS.ry), fx = F.x + FALLS.x, fz = F.z + FALLS.z;
    // the waterfall: a splash when you walk through, and a mist about its feet
    for (const p of g.players) {
      const dx = p.x - fx, dz = p.z - fz, a = dx * c - dz * s, b = dx * s + dz * c, under = Math.abs(a) < 2 && Math.abs(b - CURTAIN_Z - 0.3) < 0.55 && p.y - g.world.height(p.x, p.z) < 2;
      if (under && !p.fernWet) { g.fx('splash', p); g.rumble(p, 0.1, 0.45, 160); F.puffs(p.x, p.y + 1.4, p.z, C.white, 14, 2.4, 0.2, 7); }
      p.fernWet = under;
      // wading in the pool, the stream or the pond
      const lx = p.x - F.x, lz = p.z - F.z;
      if (p.mode === 'foot' && p.grounded && p.speed > 1.5 && (Math.hypot(lx - POOL.x, lz - POOL.z) < POOL.r || Math.hypot(lx - POND.x, lz - POND.z) < POND.r || along(STREAM, lx, lz) < 1) && Math.random() < dt * 14) {
        g.gfx.spawn(p.x + (Math.random() - 0.5) * 0.6, p.y + 0.15, p.z + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 2, 2 + Math.random() * 1.5, (Math.random() - 0.5) * 2, { size: 0.17, col: F.WATER, life: 0.6, shape: 7, g: 9, add: 0.3 });
        if ((p.fernStep = (p.fernStep || 0) + 1) % 4 === 0) g.fx('splash', p);
      }
    }
    if (F.anyNear(fx, fz, 45) && Math.random() < dt * 9) { const a = (Math.random() - 0.5) * 3.6, x = fx + a * c + (CURTAIN_Z + 0.6) * s, z = fz - a * s + (CURTAIN_Z + 0.6) * c; g.gfx.spawn(x, g.world.height(x, z) + 0.3, z, (Math.random() - 0.5), 0.8 + Math.random(), (Math.random() - 0.5), { size: 0.55, col: C.white, life: 1.3, shape: 15, g: -0.1, add: 0.15 }); }
  }
  offer(p, put) {
    if (this.rest <= 0 && Math.hypot(p.x - this.x, p.z - this.z) < 3.6 && p.y > this.y - 2) put(this.x, p.y, this.z, 3.6, { icon: '💗', text: 'Puff!', go: () => this.burst(p) });
  }
}
