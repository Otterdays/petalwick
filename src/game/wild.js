// The wild animals: about two hundred, each with a small habit of its own. Nobody is hungry, hurt or afraid. They are
// curious about children, dance along, love a pat, follow a new friend and join parades. A child running through a
// flock of birds sends them up in a swirl, for fun, and they settle again near by.
// Homes are in src/world/life.js, shapes in src/actors/critters.js, and they need no bone rows (see packCritters).
import { clamp, damp, dampAngle, ease, lerp, wrapPi, TAU } from '../core/math.js';
import { C, CRITTER as K, mix } from '../brand.js';
import { buildCritter, CRITTERS } from '../actors/critters.js';
import { layoutLife, DUCK_BAYS } from '../world/life.js';

const S = 16;                               // floats per animal for the renderer
const FAR = { butterfly: 34, glowbug: 40, fish: 60, frog: 45, crab: 45, hedgehog: 45, bird: 75, duck: 70, deer: 95, dolphin: 190, whale: 900 }, NEAR = { deer: 11, whale: 140, dolphin: 40, butterfly: 5, glowbug: 4 };
// ground animals: speed, how far they wander, gait, size, prompt picture, how close they come to a calm child
const WAYS = {
  bunny: { pace: 2.3, roam: 9, gait: 'hop', size: 1.15, icon: '🐰' }, cat: { pace: 1.3, roam: 7, gait: 'walk', size: 1.1, icon: '🐱' }, hedgehog: { pace: 0.7, roam: 5, gait: 'walk', size: 1.25, icon: '🦔' },
  deer: { pace: 1.5, roam: 11, gait: 'walk', size: 1, icon: '🦌' }, penguin: { pace: 1.1, roam: 8, gait: 'waddle', size: 1.2, icon: '🐧' }, crab: { pace: 1.4, roam: 6, gait: 'side', size: 1.25, icon: '🦀' },
};
const COATS = { bunny: K.fur, cat: K.cat, deer: K.deer, crab: K.crab, penguin: [C.rose, C.butter, C.mint, C.sky, C.lilac], hedgehog: [C.white] };
const LOOK = 6.5, COME = 1.8, FAN = 25, FLUSH = 4.2, PAT = 1.5; // notices a child, comes this close, follows a friend for this long, birds take off, a hand's reach
const ROOM = { bunny: 0.32, cat: 0.4, hedgehog: 0.3, deer: 0.65, penguin: 0.32, crab: 0.36 };
const PETALS = [C.rose, C.butter, C.sky, C.lilac, C.peach, C.white];
const tmp = [0, 0];

export class Wild {
  constructor(game) {
    this.g = game; const W = game.world, L = this.life = W.life ||= layoutLife(W); this.all = []; this.flock = []; this.quiet = 0;
    const add = (kind, x, z, o = {}) => { const c = { kind, x, y: 0, z, yaw: this.all.length * 1.7, pitch: 0, roll: 0, size: 1, glow: 0, tint: C.white, flap: 9, legs: 0, nod: 0, turn: 0, tail: 0, seed: this.all.length * 1.37, d: 1e9, near: null, ...o }; this.all.push(c); return c; };
    for (const h of L.herds) h.spots.forEach(([x, z], k) => { const w = WAYS[h.kind], c = add(h.kind, x, z, { hx: x, hz: z, gx: x, gz: z, t: k * 0.9, lead: null, pal: null, fan: null, joy: 0, v: 0, ph: k, up: 0, tint: COATS[h.kind][(k + h.spots.length) % COATS[h.kind].length], size: w.size * (h.kind === 'deer' && k === h.spots.length - 1 ? 0.62 : 0.92 + (k % 3) * 0.08), flap: 0 }); c.y = W.surface(x, z, 99); this.flock.push(c); });
    this.flocks = L.flocks.map((stops, f) => ({ stops, at: 0, to: 0, t: -1, len: 5, rest: 6 + f * 4, birds: Array.from({ length: 8 }, (_, k) => add('bird', ...stops[0], { tint: K.bird[(f + k) % K.bird.length], a: k * 2.4, r: 0.5 + k * 0.38, i: k, size: 1.4 })) }));
    this.butterflies = L.butterflies.map(([x, z], k) => add('butterfly', x, z, { cx: x, cz: z, cy: W.surface(x, z, 99) + 1, hx: x, hz: z, tint: PETALS[k % 6], size: 1.15 + (k % 3) * 0.25 }));
    this.glowbugs = L.glowbugs.map(([x, z], k) => add('glowbug', x, z, { hx: x, hz: z, hy: W.surface(x, z, 99) + 0.9, tint: k % 3 ? K.glow : C.mint, size: 1.8 }));
    this.ducks = []; DUCK_BAYS.forEach((bay, f) => { for (let k = 0; k < 6; k++) this.ducks.push(add('duck', L.lake.x, L.lake.z, { bay, i: k, tint: k ? K.duck : [C.white, C.blush][f], size: k ? 0.7 : 1.35 })); });
    this.frogs = L.pads.length ? Array.from({ length: 9 }, (_, k) => { const q = L.pads[(k * 5) % L.pads.length]; return add('frog', q.x, q.z, { y: q.y, on: q, from: q, t: 1 + k * 0.7, hop: 1, tint: K.frog[k % 3], size: 1.3 }); }) : [];
    this.fish = L.fish.flatMap((f, k) => [0, 1].map((i) => add('fish', f.x, f.z, { hx: f.x, hz: f.z, wander: f.wander, t: -1 - k - i * 2.5, tint: K.bird[(k + i * 3) % 6], size: 1.5, off: true })));
    this.dolphins = L.pods.flatMap((p, k) => [0, 1, 2].map((i) => add('dolphin', p.x, p.z, { pod: p, i, a: k * 2, size: i === 2 ? 0.72 : 1.05, wet: true })));
    this.gulls = L.gulls.flatMap((q, k) => [0, 1, 2].map((i) => add('bird', q.x, q.z, { round: q, i, a: i * 2.1 + k, size: 2.3, tint: C.white, gull: true })));
    this.whale = add('whale', 0, 0, { size: 1.9, glow: 0.5 });
    this.sets = Object.keys(CRITTERS).map((kind) => { const list = this.all.filter((c) => c.kind === kind); return { mesh: kind, low: kind + 'L', near: NEAR[kind] || 8, far: FAR[kind] || 60, r: CRITTERS[kind].r, n: 0, list, data: new Float32Array(Math.max(1, list.length) * S) }; });
  }
  *build(G) { for (const kind of Object.keys(CRITTERS)) { G.setCritter(kind, buildCritter(kind, 1), CRITTERS[kind].pivots); G.setCritter(kind + 'L', buildCritter(kind, 0.5), CRITTERS[kind].pivots); yield; } }

  // ------------------------------------------------------------ a child's hand
  offer(p, put) {
    for (const c of this.flock) if (c.d < 2.6 && c.joy <= 0 && Math.abs(p.x - c.x) < PAT && Math.abs(p.z - c.z) < PAT) put(p.x + (c.x - p.x) * 1.5, c.y, p.z + (c.z - p.z) * 1.5, PAT * 1.5, { icon: WAYS[c.kind].icon, text: 'Pat', go: () => this.pat(p, c) }); // rides, doors and lanterns come first
  }
  pat(p, c) {
    const g = this.g; c.joy = 1.8; if (!c.lead) { c.fan = p; c.fanT = FAN; } g.hearts(p); g.rumble(p, 0.1, 0.4, 90); g.fx('pop', p); if (p.grounded && p.speed < 1) { p.emote = 'wave'; p.emoteT = 0.9; p.dance = -1; }
    for (let k = 0; k < 5; k++) this.heart(c.x, c.y + 0.6, c.z, mix(p.brand.color, C.white, 0.2), (k - 2) * 0.3);
  }
  heart(x, y, z, col, vx = 0, size = 0.26) { this.g.gfx.spawn(x, y, z, vx, 1.1, 0, { size, col, life: 1.3, shape: 2, add: 0.1 }); }

  // ------------------------------------------------------------ every frame
  update(dt) {
    const P = this.g.players; this.quiet -= dt;
    for (const c of this.all) { c.d = 1e9; c.near = null; for (const p of P) { const d = Math.hypot(p.x - c.x, p.z - c.z); if (d < c.d) { c.d = d; c.near = p; } } if (!P.length) c.d = Math.max(0, Math.hypot(c.x, c.z - 10) - 60); }
    const on = (c) => c.d < (FAR[c.kind] || 60) + 14;
    for (const c of this.flock) if (on(c) || c.lead || c.fan) this.roam(c, dt); this.apart(dt); for (const f of this.flocks) this.fly(f, dt);
    const day = 1 - this.g.env.night; for (const c of this.butterflies) if (on(c)) this.flutter(c, dt, day); for (const c of this.glowbugs) if (on(c)) this.drift(c, dt, 1 - day);
    for (const c of this.ducks) if (on(c)) this.paddle(c); for (const c of this.frogs) if (on(c)) this.leap(c, dt); for (const c of this.fish) if (on(c)) this.jump(c, dt); for (const c of this.dolphins) if (on(c)) this.arc(c, dt); for (const c of this.gulls) if (c.d < 120) this.soar(c);
    this.sail(dt);
  }

  apart(dt) { // elbow room, so nobody stands inside anybody
    const F = this.flock; for (let i = 0; i < F.length; i++) { const a = F[i]; if (a.d > 50) continue; for (let j = i + 1; j < F.length; j++) { const b = F[j], dx = b.x - a.x, dz = b.z - a.z, R = ROOM[a.kind] + ROOM[b.kind]; if (Math.abs(dx) > R || Math.abs(dz) > R) continue; const d = Math.hypot(dx, dz) || 0.01; if (d >= R) continue; const s = Math.min(R - d, dt * 1.5) / d / 2; a.x -= dx * s; a.z -= dz * s; b.x += dx * s; b.z += dz * s; } }
  }
  /** everybody with feet */
  roam(c, dt) {
    const g = this.g, W = g.world, w = WAYS[c.kind], p = c.near, side = w.gait === 'side'; let v = 0, face = null; c.t -= dt; c.joy -= dt;
    if (c.fan && (c.lead || (c.fanT -= dt) < 0 || !g.players.includes(c.fan) || Math.hypot(c.fan.x - c.x, c.fan.z - c.z) > 22)) c.fan = null;
    const dance = !c.lead && g.nearDance(c, 11), child = p && c.d < LOOK && !p.comet && Math.abs(p.y - c.y) < 3 ? p : null, home = Math.hypot(c.x - c.hx, c.z - c.hz);
    if (c.lead) { const q = g.together.spot(c, tmp); c.gx = q ? q[0] : c.x; c.gz = q ? q[1] : c.z; v = clamp(Math.hypot(c.gx - c.x, c.gz - c.z) * 3, 0, 11); }
    else if (dance || c.joy > 0) { c.gx = c.x; c.gz = c.z; if (child) face = child; }
    else if (c.fan) { const d = Math.hypot(c.fan.x - c.x, c.fan.z - c.z); c.gx = c.fan.x; c.gz = c.fan.z; v = d < COME ? 0 : clamp((d - COME) * 2.2, 0.6, 9.5); face = c.fan; }
    else if (home > 45) { g.burst(c.x, c.y + 0.4, c.z, c.tint, 8, 1.4); c.x = c.gx = c.hx; c.z = c.gz = c.hz; c.y = W.surface(c.x, c.z, 99); } // a long way home: a puff of petals, like everyone
    else if (child && child.speed < 1.5 && home < w.roam + 6) { face = child; c.gx = child.x; c.gz = child.z; v = c.d > COME + 0.5 ? w.pace * 0.55 : 0; c.t = 1; } // hello, who are you?
    else { if (c.t < 0) { const a = Math.random() * TAU, d = Math.random() * w.roam, rest = Math.random() < 0.35; c.t = 2 + Math.random() * 4; c.gx = rest ? c.x : c.hx + Math.cos(a) * d; c.gz = rest ? c.z : c.hz + Math.sin(a) * d; } v = home > w.roam + 3 ? w.pace * 1.6 : w.pace; }
    const dx = c.gx - c.x, dz = c.gz - c.z, d = Math.hypot(dx, dz); if (d < 0.3) v = 0;
    if (v > 0) {
      const s = Math.min(d, v * dt), x = c.x, z = c.z; c.x += dx / d * s; c.z += dz / d * s; W.push(c, 0.24, 0.5); if (W.height(c.x, c.z) < 0.25) { c.x = x; c.z = z; c.gx = x; c.gz = z; v = 0; } // paws stay dry
      c.yaw = dampAngle(c.yaw, Math.atan2(dx, dz) + (side && !c.lead ? TAU / 4 : 0), 8, dt);
    } else if (face) c.yaw = dampAngle(c.yaw, Math.atan2(face.x - c.x, face.z - c.z), 5, dt);
    c.v = damp(c.v, v, 9, dt); c.ph += dt * (w.gait === 'hop' ? 6 + c.v * 1.6 : 5 + c.v * 5.5); c.y = damp(c.y, Math.max(-0.4, W.surface(c.x, c.z, c.y, 0.8)), 13, dt);
    // --- how it moves
    const go = clamp(c.v, 0, 1), s = Math.sin(c.ph), t = g.time + c.seed, beat = Math.abs(Math.sin(g.sound.beat() * Math.PI + (c.joy > 0 ? c.seed : 0)));
    c.up = c.pitch = c.roll = 0; c.legs = s * 0.55 * go; c.nod = 0.06 * Math.sin(t * 1.7); c.tail = 0.35 * Math.sin(t * 2.3); c.flap = 0.12 * Math.sin(t * 2);
    if (w.gait === 'hop') { const h = Math.abs(s) * go; c.up = h * 0.2; c.pitch = -0.28 * Math.cos(c.ph) * Math.sign(s) * go; c.legs = h * 0.9; } else if (w.gait === 'waddle') { c.roll = s * 0.17 * go; c.flap = 0.25 + 0.2 * go + 0.1 * Math.sin(t * 3); }
    else if (side) { c.legs = s * 0.5 * go; c.flap = Math.max(0, Math.sin(t * 1.3)) * 0.5 * (0.5 + 0.5 * Math.sin(t * 9)); }
    if (dance || c.joy > 0) { c.up = beat * (c.kind === 'deer' ? 0.22 : 0.3); c.roll = 0.14 * Math.sin(g.sound.beat() * Math.PI); c.flap = beat * 0.9; c.legs = beat * 0.4; }
    else if (c.kind === 'penguin' && !c.lead && !c.fan && c.v > 0.6 && Math.sin(c.seed * 9 + Math.floor(t / 7)) > 0.45) { c.pitch = 1.35; c.up = 0.17 * c.size; c.legs = 0; c.flap = 0.5; } // belly slide!
    else if (!go && !face && c.kind === 'deer') c.nod = 0.95 * clamp(Math.sin(t * 0.5) * 3, 0, 1); // a nibble of petals
    const look = face || child, want = look && !side ? clamp(wrapPi(Math.atan2(look.x - c.x, look.z - c.z) - c.yaw), -0.9, 0.9) : 0.35 * Math.sin(t * 0.6); c.turn = damp(c.turn, want, 6, dt);
  }

  /** a flock: pecking about, until somebody runs through it or the mood takes them */
  fly(f, dt) {
    const g = this.g, A = f.stops[f.at], B = f.stops[f.to], W = g.world;
    if (f.t < 0) {
      f.rest -= dt; const p = g.players.find((q) => Math.hypot(q.x - A[0], q.z - A[1]) < FLUSH && (q.speed > 2 || q.mode !== 'foot'));
      if (p || f.rest < 0) { f.to = (f.at + 1 + Math.floor(Math.random() * (f.stops.length - 1))) % f.stops.length; f.t = 0; const T = f.stops[f.to]; f.len = clamp(Math.hypot(T[0] - A[0], T[1] - A[1]) / 9, 4.5, 9); if (p && this.quiet < 0) { this.quiet = 1.5; g.fx('flutter', p); g.burst(A[0], p.y + 0.8, A[1], C.butter, 10, 2, 3); } }
    } else if ((f.t += dt / f.len) > 1.12) { f.t = -1; f.at = f.to; f.rest = 14 + Math.random() * 22; }
    for (const c of f.birds) {
      if (c.d > 95) { if (f.t < 0) { c.x = A[0] + Math.cos(c.a) * c.r; c.z = A[1] + Math.sin(c.a) * c.r; c.y = W.surface(c.x, c.z, 99); } else { c.x = lerp(A[0], B[0], Math.min(1, f.t)); c.z = lerp(A[1], B[1], Math.min(1, f.t)); } continue; }
      const u = f.t < 0 ? 0 : clamp(f.t - c.i * 0.02, 0, 1), t = g.time + c.seed;
      if (u <= 0 || u >= 1) { // feet on the ground: hop, peck, look about
        const q = u >= 1 ? B : A, hop = Math.floor(t * 0.7), a = c.a + hop * 0.5; c.x = damp(c.x, q[0] + Math.cos(a) * c.r, 7, dt); c.z = damp(c.z, q[1] + Math.sin(a) * c.r, 7, dt); const k = t * 0.7 - hop;
        c.y = damp(c.y, W.surface(c.x, c.z, 99), 16, dt) + (k < 0.3 ? 0.05 * Math.sin(k / 0.3 * Math.PI) : 0); c.yaw = dampAngle(c.yaw, a + 1 + Math.sin(hop * 7) * 2, 9, dt); c.size = damp(c.size, 1.4, 4, dt); c.flap = 9; c.pitch = k > 0.45 ? 0.75 * Math.abs(Math.sin(t * 7)) * (hop & 1) : 0; c.roll = 0;
      } else {
        const e = ease(u), h = Math.sin(u * Math.PI), a = c.a + u * TAU * 1.5, R = c.r * (1 + h * 1.6) + h * 4.5, x = lerp(A[0], B[0], e) + Math.cos(a) * R, z = lerp(A[1], B[1], e) + Math.sin(a) * R;
        const y = lerp(W.surface(A[0], A[1], 99), W.surface(B[0], B[1], 99), e) + h * 9 + Math.sin(t * 2) * 0.3 * h, mx = x - c.x, mz = z - c.z; if (Math.hypot(mx, mz) > 0.01) c.yaw = dampAngle(c.yaw, Math.atan2(mx, mz), 9, dt);
        c.pitch = damp(c.pitch, clamp((c.y - y) / Math.max(dt, 0.001) * 0.06, -0.6, 0.5), 8, dt); c.x = damp(c.x, x, 9, dt); c.z = damp(c.z, z, 9, dt); c.y = Math.max(damp(c.y, y, 9, dt), W.height(c.x, c.z) + 0.05); c.flap = Math.sin(t * 24) * 0.95; c.roll = -0.25 * h; c.size = 1.4 + h * 0.9; // a little larger on the wing, so they read from the sofa
      }
    }
  }
  /** butterflies by day: round their flowers, or round a child who dances or stands still */
  flutter(c, dt, day) {
    const t = this.g.time * 0.8 + c.seed, p = c.near, friend = p && c.d < 7 && (p.dance >= 0 || p.idleT > 3); c.cx = damp(c.cx, friend ? p.x : c.hx, friend ? 1.6 : 0.6, dt); c.cz = damp(c.cz, friend ? p.z : c.hz, friend ? 1.6 : 0.6, dt); c.cy = damp(c.cy, friend ? p.headY + 0.15 : this.g.world.surface(c.cx, c.cz, 99) + 1, 1.6, dt);
    const R = friend ? 1 : 1.9, x = c.cx + Math.sin(t * 1.1) * R + Math.sin(t * 2.7) * 0.4, z = c.cz + Math.cos(t * 0.9 + c.seed) * R + Math.cos(t * 2.3) * 0.4; c.yaw = dampAngle(c.yaw, Math.atan2(x - c.x, z - c.z), 5, dt);
    c.x = x; c.z = z; c.y = c.cy + Math.sin(t * 2.1) * 0.35 + Math.sin(t * 7) * 0.05; c.flap = 0.25 + Math.sin(t * 17) * 0.95; c.pitch = -0.25; c.shy = clamp(day * 1.6 - 0.3, 0, 1);
  }
  drift(c, dt, night) { const t = this.g.time * 0.45 + c.seed; c.x = c.hx + Math.sin(t) * 2.2 + Math.sin(t * 2.3) * 0.7; c.z = c.hz + Math.cos(t * 0.8) * 2.2; c.y = c.hy + Math.sin(t * 1.7) * 0.7; c.yaw = t; c.flap = Math.sin(t * 60) * 0.7; c.glow = 0.55 + 0.45 * Math.sin(t * 5); c.shy = clamp(night * 1.5 - 0.3, 0, 1);
    if (c.shy > 0.5 && c.d < 28 && Math.random() < dt * 1.7) this.g.gfx.spawn(c.x, c.y, c.z, 0, 0.05, 0, { size: 0.6, col: c.tint, life: 1.3, shape: 0, add: 1 }); }
  /** a duck and her five, up and down their bay */
  paddle(c) { const L = this.life.lake, t = this.g.time, q = (t - c.i * 1.15 - (c.i ? 0.3 : 0)) * 0.05, a = c.bay[0] + c.bay[1] * Math.sin(q), r = L.r + (c.i ? Math.sin(t * 0.9 + c.i * 1.4) * 0.18 : 0) - (1 - Math.abs(Math.cos(q))) * (c.i % 3) * 0.6, turn = clamp(Math.cos(q) * 9, -1, 1); c.x = L.x + Math.cos(a) * r; c.z = L.z + Math.sin(a) * r; c.y = -0.06 * c.size + Math.sin(t * 2 + c.i) * 0.02; c.yaw = -a + (1 - turn) * TAU / 4; c.roll = 0.05 * Math.sin(t * 5 + c.i); c.nod = 0.08 * Math.sin(t * 3 + c.i); c.turn = 0.4 * Math.sin(t * 0.7 + c.seed); c.tail = 0.4 * Math.sin(t * 6 + c.i); c.flap = c.i === 0 && Math.sin(t * 0.4 + c.seed) > 0.97 ? Math.abs(Math.sin(t * 14)) : 0; }
  /** frogs: pad to pad, sooner when somebody lands beside them */
  leap(c, dt) {
    c.t -= dt; const t = this.g.time + c.seed;
    if (c.hop >= 1) {
      c.legs = 0; c.nod = 0.1 * Math.max(0, Math.sin(t * 5)); c.pitch = 0; if (c.t > 0 && !(c.d < 1.7 && c.t < 3)) return;
      const free = this.life.pads.filter((q) => q !== c.on && Math.hypot(q.x - c.on.x, q.z - c.on.z) < 7 && !this.frogs.some((o) => o.on === q)); if (!free.length) { c.t = 2; return; }
      c.from = c.on; c.on = free[Math.floor(Math.random() * free.length)]; c.hop = 0; c.t = 4 + Math.random() * 6; c.yaw = Math.atan2(c.on.x - c.from.x, c.on.z - c.from.z);
    }
    c.hop = Math.min(1, c.hop + dt * 1.5); const u = c.hop, h = 4 * u * (1 - u); c.x = lerp(c.from.x, c.on.x, u); c.z = lerp(c.from.z, c.on.z, u); c.y = lerp(c.from.y, c.on.y, u) + h * 1.3; c.pitch = (u - 0.5) * 1.1; c.legs = -0.9 * h; if (u >= 1 && c.d < 30) this.ripple(c.x, c.y, c.z);
  }
  ripple(x, y, z) { for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; this.g.gfx.spawn(x, Math.max(0.05, y), z, Math.cos(a) * 0.9, 1.1, Math.sin(a) * 0.9, { size: 0.12, col: [0.85, 0.97, 1], life: 0.5, shape: 7, g: 6, add: 0.3 }); } }
  /** a fish leaps now and then, just because */
  jump(c, dt) {
    if ((c.t += dt) < 0) { c.off = true; return; } const u = c.t / 1.05;
    if (c.off) { c.off = false; const a = Math.random() * TAU, d = Math.random() * c.wander; c.yaw = Math.random() * TAU; c.sx = c.hx + Math.cos(a) * d; c.sz = c.hz + Math.sin(a) * d; if (c.d < 45) this.g.splash(c.sx, c.sz); }
    if (u >= 1) { if (c.d < 45) this.g.splash(c.x, c.z); c.off = true; c.t = -2.5 - Math.random() * 6; return; }
    c.x = c.sx + Math.sin(c.yaw) * (u - 0.5) * 2.2; c.z = c.sz + Math.cos(c.yaw) * (u - 0.5) * 2.2; c.y = 5.6 * u * (1 - u) - 0.15; c.pitch = (u - 0.5) * 2.2; c.tail = Math.sin(c.t * 30) * 0.6;
  }
  /** dolphins circle and arch, one after another */
  arc(c, dt) {
    const t = this.g.time, a = c.a + t * 0.34 - c.i * 0.24, q = t * 1.75 - c.i * 0.75, s = Math.sin(q), y = -1.5 + 3.5 * Math.max(-0.2, s), wet = y < 0; c.x = c.pod.x + Math.cos(a) * (c.pod.r - c.i); c.z = c.pod.z + Math.sin(a) * (c.pod.r - c.i); c.yaw = -a;
    c.pitch = s > -0.2 ? -Math.cos(q) * 0.85 : 0; c.y = y; c.tail = 0.25 * Math.sin(t * 7 + c.i); c.legs = 0; if (wet !== c.wet) { c.wet = wet; if (c.d < 110) { this.g.splash(c.x, c.z); this.g.splash(c.x, c.z); } }
  }
  soar(c) { const q = c.round, t = this.g.time, a = c.a + t * 0.32, r = q.r * (1 - c.i * 0.17); c.x = q.x + Math.cos(a) * r; c.z = q.z + Math.sin(a) * r; c.y = q.y + c.i * 1.8 + Math.sin(t * 0.6 + c.seed) * 1.6; c.yaw = -a; c.roll = 0.32; const beat = Math.max(0, Math.sin(t * 0.5 + c.seed)); c.flap = 0.12 + Math.sin(t * 9 + c.seed) * 0.6 * beat; }
  /** the cloud whale, once round the island every seven minutes */
  sail(dt) {
    const c = this.whale, t = this.g.time, a = t * 0.015 + 0.6; c.x = Math.cos(a) * 105; c.z = Math.sin(a) * 105; c.y = 70 + Math.sin(t * 0.22) * 4; c.yaw = -a; c.pitch = -0.08 * Math.cos(t * 0.22); c.roll = 0.05 * Math.sin(t * 0.3); c.tail = 0.16 * Math.sin(t * 0.8); c.flap = 0.22 * Math.sin(t * 0.7); c.d = 0;
    if (Math.random() < dt * 0.7) this.g.gfx.spawn(c.x, c.y + 8, c.z, 0, 2.4, 0, { size: 2.2, col: C.blush, life: 3.5, shape: 2, add: 0.2 });
  }

  /** pack everyone a child could see. The renderer picks per view from here. */
  frame(blob) {
    for (const s of this.sets) {
      s.n = 0; const D = s.data;
      for (const c of s.list) {
        const size = c.size * (c.shy ?? 1); if (c.off || size < 0.05 || c.d > (c.gull ? 110 : s.far + 12)) continue; const t = c.tint;
        D.set([c.x, c.y + (c.up || 0), c.z, c.yaw, c.pitch, c.roll, size, c.glow, t[0], t[1], t[2], c.flap, c.legs, c.nod, c.turn, c.tail], s.n++ * S); if (c.lead !== undefined && c.d < 24) blob(c.x, c.y + 0.02, c.z, s.r * size * 0.6, 0.5);
      }
    }
    return this.sets;
  }
}
