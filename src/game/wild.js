// The wild animals: a few hundred, each with a small habit of its own. Nobody is hungry, hurt or afraid. They are
// curious about children, wave and dance back, love a pat, follow a new friend, join parades, sit down beside a child
// who sits still, play with each other, and sleep at night until somebody comes to say hello. A child running through
// a flock of birds sends them up in a swirl, for fun, and they settle again near by.
// Homes are in src/world/life.js, shapes in src/actors/critters.js, habits in wild-habits.js. No bone rows (see packCritters).
// Cheap: far from every child an animal thinks only every other or every fourth frame, or not at all.
import { clamp, damp, dampAngle, ease, lerp, wrapPi, TAU } from '../core/math.js';
import { C, CRITTER as K, mix } from '../brand.js';
import { buildCritter, CRITTERS, PARTS } from '../actors/critters.js';
import { layoutLife, DUCK_BAYS } from '../world/life.js';
import * as habits from './wild-habits.js';

const S = 16;                               // floats per animal for the renderer
const FAR = { butterfly: 34, glowbug: 40, fish: 60, frog: 45, crab: 45, hedgehog: 45, bird: 75, duck: 70, deer: 95, dolphin: 190, whale: 900, fox: 75, owl: 95, squirrel: 60, redpanda: 75, swan: 90, seaturtle: 65, seal: 75, unicorn: 85, lamb: 70, peacock: 75, lids: 30, zed: 35, acorn: 35, peafan: 85 };
const NEAR = { deer: 11, whale: 140, dolphin: 40, butterfly: 5, glowbug: 4, unicorn: 10, peacock: 10, owl: 10, swan: 10, peafan: 10, lids: 5 };
const EXTRA = { lids: 128, zed: 64, acorn: 24 }; // how many borrowed things may be out at once
// ground animals: speed, how far they wander, gait, size, prompt picture, elbow room, how far they lean back to sit,
// their habits, how they curl up, and whether night is their waking time
export const WAYS = {
  bunny: { pace: 2.3, roam: 9, gait: 'hop', size: 1.15, icon: '🐰', room: 0.32, sit: 0.3, habit: ['binky'] },
  cat: { pace: 1.3, roam: 7, gait: 'walk', size: 1.1, icon: '🐱', room: 0.4, sit: 0.6, habit: ['nap'], curl: { tail: 1.7, turn: -0.5 } },
  hedgehog: { pace: 0.7, roam: 5, gait: 'walk', size: 1.25, icon: '🦔', room: 0.3, night: true },
  deer: { pace: 1.5, roam: 11, gait: 'walk', size: 1, icon: '🦌', room: 0.65, sit: 0.26 },
  penguin: { pace: 1.1, roam: 8, gait: 'waddle', size: 1.2, icon: '🐧', room: 0.32 },
  crab: { pace: 1.4, roam: 6, gait: 'side', size: 1.25, icon: '🦀', room: 0.36 },
  fox: { pace: 1.8, roam: 9, gait: 'walk', size: 1.1, icon: '🦊', room: 0.42, sit: 0.55, habit: ['pounce', 'pounce', 'nap'], curl: { tail: 2.35, turn: -0.95 }, night: true },
  squirrel: { pace: 2.6, roam: 5, gait: 'hop', size: 1.15, icon: '🐿️', room: 0.3, sit: 0.55, habit: ['climb', 'nut'] },
  redpanda: { pace: 1.1, roam: 6, gait: 'walk', size: 1.15, icon: '🐼', room: 0.42, sit: 0.45, habit: ['roll'], hello: 'roll', curl: { tail: 1.8, turn: -0.6 } },
  seal: { pace: 0.9, roam: 4, gait: 'slide', size: 1.15, icon: '🦭', room: 0.42, habit: ['show'] },
  unicorn: { pace: 2.6, roam: 11, gait: 'gallop', size: 1.1, icon: '🦄', room: 0.5, sit: 0.32, habit: ['prance'], hello: 'prance' },
  lamb: { pace: 1.5, roam: 8, gait: 'boing', size: 1.15, icon: '🐑', room: 0.4, sit: 0.4, habit: ['frisk'] },
  peacock: { pace: 0.9, roam: 6, gait: 'strut', size: 1.2, icon: '🦚', room: 0.45, habit: ['show'] },
  frog: { pace: 1.4, roam: 5, gait: 'hop', size: 1.3, icon: '🐸', room: 0.3, habit: ['binky'] },
};
const COATS = { bunny: K.fur, cat: K.cat, deer: K.deer, crab: K.crab, penguin: [C.rose, C.butter, C.mint, C.sky, C.lilac], hedgehog: [C.white], fox: K.fox, squirrel: K.squirrel, redpanda: K.panda, seal: K.seal, unicorn: K.foal, lamb: K.wool, peacock: K.peacock, frog: K.frog };
const LITTLES = { bunny: (n) => (n >= 4 ? 1 : 0), deer: () => 1, penguin: (n) => (n >= 4 ? 2 : 0), hedgehog: (n) => (n >= 3 ? 1 : 0), fox: (n) => n - 1, lamb: (n) => Math.min(3, n - 2), redpanda: (n) => (n >= 4 ? 2 : 1), seal: (n) => (n >= 3 ? 2 : 0), peacock: (n) => (n >= 3 ? 1 : 0) }; // how many of a herd are children
const LOOK = 6.5, COME = 1.8, FAN = 25, FLUSH = 4.2, PAT = 1.5, WAKE = 3.6; // notices a child, comes this close, follows a friend for this long, birds take off, a hand's reach, wakes up
const PETALS = [C.rose, C.butter, C.sky, C.lilac, C.peach, C.white];
const tmp = [0, 0];
/** one creature. Every field any kind will ever use is here from the start: a dozen differently shaped objects made every read slow */
const creature = (kind, id, x, z) => ({
  kind, id, x, y: 0, z, yaw: id * 1.7, pitch: 0, roll: 0, size: 1, glow: 0, tint: C.white, flap: 9, legs: 0, nod: 0, turn: 0, tail: 0, up: 0, ox: 0, shy: 1, seed: id * 1.37, d: 1e9, near: null, far: FAR[kind] || 60, acc: 0,
  shut: false, zz: false, nut: false, off: false, w: null, hx: 0, hz: 0, hy: 0, gx: 0, gz: 0, gy: 0, t: 0, v: 0, ph: 0, joy: 0, moved: false,
  lead: undefined, pal: undefined, fan: null, fanT: 0, mum: null, k: 0, play: null, guest: null, seat: 0, sitFor: 0, sit: 0, lie: 0, act: null, climb: null, tree: null, fanK: undefined, habit: 0, did: 0, hello: 0, cool: 0, awake: 0, show: 0,
  cx: 0, cy: 0, cz: 0, a: 0, r: 0, i: 0, bay: null, on: null, from: null, hop: 0, wander: 0, sx: 0, sz: 0, pod: null, wet: false, wasWet: false, swim: false, round: null, gull: false,
  perches: null, at: 0, to: 0, fly: -1, len: 0, wait: 0, face: 0, ring: null, young: false, dry: null, sea: null, clock: 0,
});

export class Wild {
  constructor(game) {
    this.g = game; const W = game.world, L = this.life = W.life ||= layoutLife(W); this.all = []; this.flock = []; this.close = []; this.quiet = 0; this.tick = 0; this.playT = 1;
    const add = (kind, x, z, o) => { const c = Object.assign(creature(kind, this.all.length, x, z), o); this.all.push(c); return c; };
    for (const h of L.herds) {
      const w = WAYS[h.kind]; if (!w) continue; const n = h.spots.length, young = Math.max(0, LITTLES[h.kind]?.(n) || 0); let mum = null;
      h.spots.forEach(([x, z], k) => {
        const little = k > 0 && k >= n - young, coat = COATS[h.kind], tint = little && h.kind === 'seal' ? K.seal[1] : coat[(k + n) % coat.length];
        const c = add(h.kind, x, z, { w, hx: x, hz: z, gx: x, gz: z, t: k * 0.9, lead: null, pal: null, fan: null, joy: 0, v: 0, ph: k, tint, size: w.size * (little ? 0.6 + (k % 2) * 0.04 : 0.92 + (k % 3) * 0.08), flap: 0, mum: little ? mum : null, k, play: null, guest: null, seat: 0, sitFor: 0, sit: 0, lie: 0, act: null, climb: null, habit: 3 + (this.all.length % 11), did: k, hello: 0, cool: 0, awake: 0, show: 0, moved: false });
        c.y = c.gy = W.surface(x, z, 99); mum ||= c; this.flock.push(c);
        if (h.kind === 'peacock' && !little) c.fanK = 0;
        if (h.kind === 'squirrel') c.tree = L.trees.reduce((best, t) => (Math.hypot(t.x - x, t.z - z) < (best ? Math.hypot(best.x - x, best.z - z) : 8) ? t : best), null);
      });
    }
    this.flocks = L.flocks.map((stops, f) => ({ stops, at: 0, to: 0, t: -1, len: 5, rest: 6 + f * 4, birds: Array.from({ length: 8 }, (_, k) => add('bird', ...stops[0], { tint: K.bird[(f + k) % K.bird.length], a: k * 2.4, r: 0.5 + k * 0.38, i: k, size: 1.4 })) }));
    this.butterflies = L.butterflies.map(([x, z], k) => add('butterfly', x, z, { cx: x, cz: z, cy: W.surface(x, z, 99) + 1, hx: x, hz: z, tint: PETALS[k % 6], size: 1.15 + (k % 3) * 0.25 }));
    this.glowbugs = L.glowbugs.map(([x, z], k) => add('glowbug', x, z, { hx: x, hz: z, hy: W.surface(x, z, 99) + 0.9, tint: k % 3 ? K.glow : C.mint, size: 1.8 }));
    this.ducks = []; DUCK_BAYS.forEach((bay, f) => { for (let k = 0; k < 6; k++) this.ducks.push(add('duck', L.lake.x, L.lake.z, { bay, i: k, tint: k ? K.duck : [C.white, C.blush][f], size: k ? 0.7 : 1.35 })); });
    this.frogs = L.pads.length ? Array.from({ length: 9 }, (_, k) => { const q = L.pads[(k * 5) % L.pads.length]; return add('frog', q.x, q.z, { y: q.y, on: q, from: q, t: 1 + k * 0.7, hop: 1, tint: K.frog[k % 3], size: 1.3 }); }) : [];
    this.fish = L.fish.flatMap((f, k) => [0, 1].map((i) => add('fish', f.x, f.z, { hx: f.x, hz: f.z, wander: f.wander, t: -1 - k - i * 2.5, tint: K.bird[(k + i * 3) % 6], size: 1.5, off: true })));
    this.dolphins = L.pods.flatMap((p, k) => [0, 1, 2].map((i) => add('dolphin', p.x, p.z, { pod: p, i, a: k * 2, size: i === 2 ? 0.72 : 1.05, wet: true })));
    this.gulls = L.gulls.flatMap((q, k) => [0, 1, 2].map((i) => add('bird', q.x, q.z, { round: q, i, a: i * 2.1 + k, size: 2.3, tint: C.white, gull: true })));
    this.whale = add('whale', 0, 0, { size: 1.9, glow: 0.5 });
    // owls on their perches, swans gliding in rings, sea turtles going down to the water and back
    this.owls = L.owls.map((o, k) => { const [x, y, z] = o.perches[0]; return add('owl', x, z, { y, perches: o.perches, at: 0, to: 0, fly: -1, len: 2, wait: 6 + (k % 5) * 3, face: Math.atan2(-x, 10 - z) + (k % 3 - 1) * 0.5, tint: K.owl[k % 3], size: 1.2 - (k % 3) * 0.1, flap: 0, awake: 0, hello: 0, cool: 0 }); });
    this.swans = L.swans.flatMap((q) => [...Array.from({ length: q.grown }, (_, i) => add('swan', q.x, q.z, { ring: q, a: i / q.grown * TAU, size: 1.3 - i * 0.1, tint: C.white, hello: 0, cool: 0 })), ...Array.from({ length: q.young }, (_, i) => add('swan', q.x, q.z, { ring: q, young: true, a: -(0.95 + i * 0.5) / q.r, size: 0.5, tint: K.cygnet, hello: 0, cool: 0 }))]);
    this.turtles = L.turtles.map((q, k) => add('seaturtle', q.dry[0], q.dry[1], { w: { icon: '🐢' }, dry: q.dry, sea: q.wet, wasWet: undefined, clock: k * 11, tint: K.turtle[k % 3], size: 1.3 - (k % 3) * 0.18, flap: 0 }));
    this.pets = [...this.flock, ...this.turtles];
    const set = (kind, list, cap, r) => ({ mesh: kind, low: kind + 'L', near: NEAR[kind] || 8, far: FAR[kind] || 60, r, n: 0, cap, list, data: new Float32Array(cap * S) });
    const fans = this.flock.filter((c) => c.fanK !== undefined).length;
    this.sets = [...Object.keys(CRITTERS).map((kind) => { const list = this.all.filter((c) => c.kind === kind); return set(kind, list, Math.max(1, list.length), CRITTERS[kind].r); }), ...Object.keys(PARTS).map((kind) => set(kind, [], EXTRA[kind] || Math.max(1, fans), PARTS[kind].r))];
    this.part = Object.fromEntries(this.sets.map((s) => [s.mesh, s]));
  }
  *build(G) { for (const [kind, def] of [...Object.entries(CRITTERS), ...Object.entries(PARTS)]) { G.setCritter(kind, buildCritter(kind, 1), def.pivots); G.setCritter(kind + 'L', buildCritter(kind, 0.5), def.pivots); yield; } }

  // ------------------------------------------------------------ a child's hand
  offer(p, put) {
    for (const c of this.pets) if (c.d < 2.6 && c.joy <= 0 && c.climb == null && !c.swim && Math.abs(p.x - c.x) < PAT && Math.abs(p.z - c.z) < PAT) put(p.x + (c.x - p.x) * 1.5, c.y, p.z + (c.z - p.z) * 1.5, PAT * 1.5, { icon: c.w.icon, text: 'Pat', go: () => this.pat(p, c) }); // rides, doors and lanterns come first
  }
  pat(p, c) {
    const g = this.g; c.joy = 1.8; c.awake = 12; if (c.act?.n !== 'climb') c.act = null; c.play = null; if (c.lead === null) { c.fan = p; c.fanT = FAN; } g.hearts(p); g.rumble(p, 0.1, 0.4, 90); g.fx('pop', p); if (p.grounded && p.speed < 1) { p.emote = 'wave'; p.emoteT = 0.9; p.dance = -1; }
    for (let k = 0; k < 5; k++) this.heart(c.x, c.y + 0.6, c.z, mix(p.brand.color, C.white, 0.2), (k - 2) * 0.3);
  }
  heart(x, y, z, col, vx = 0, size = 0.26) { this.g.gfx.spawn(x, y, z, vx, 1.1, 0, { size, col, life: 1.3, shape: 2, add: 0.1 }); }

  // ------------------------------------------------------------ every frame
  /** how much time this one should think about now: all of it near a child, in bigger and rarer bites further off */
  due(c, dt) {
    const every = c.d < 32 ? 1 : c.d < 60 ? 2 : c.d < c.far + 14 ? 4 : 0; if (!every) return (c.acc = 0);
    c.acc += dt; if ((this.tick + c.id) % every) return 0; const a = c.acc; c.acc = 0; return a;
  }
  update(dt) {
    const P = this.g.players; this.quiet -= dt; this.tick++;
    for (const c of this.all) { let best = 1e12, near = null; for (const p of P) { const dx = p.x - c.x, dz = p.z - c.z, q = dx * dx + dz * dz; if (q < best) { best = q; near = p; } } c.near = near; c.d = near ? Math.sqrt(best) : Math.max(0, Math.hypot(c.x, c.z - 10) - 60); }
    const close = this.close; close.length = 0; let h;
    for (const c of this.flock) { if ((h = c.lead || c.fan || c.guest || c.climb != null ? dt : this.due(c, dt))) this.roam(c, h); if (c.d < 40 && c.climb == null) close.push(c); }
    this.apart(dt); this.social(dt); for (const f of this.flocks) if (f.t >= 0 || f.birds[0].d < 110) this.fly(f, dt);
    const day = 1 - this.g.env.night;
    for (const c of this.butterflies) if ((h = this.due(c, dt))) this.flutter(c, h, day); for (const c of this.glowbugs) if ((h = this.due(c, dt))) this.drift(c, h, 1 - day);
    for (const c of this.ducks) if (this.due(c, dt)) this.paddle(c); for (const c of this.frogs) if ((h = this.due(c, dt))) this.leap(c, h); for (const c of this.fish) if ((h = this.due(c, dt))) this.jump(c, h); for (const c of this.dolphins) if (this.due(c, dt)) this.arc(c); for (const c of this.gulls) if (c.d < 120 && this.due(c, dt)) this.soar(c);
    for (const c of this.owls) if ((h = this.due(c, dt))) this.owl(c, h); for (const c of this.swans) if (this.due(c, dt)) this.glide(c); for (const c of this.turtles) if ((h = this.due(c, dt))) this.turtle(c, h);
    this.sail(dt);
  }

  apart(dt) { // elbow room, so nobody stands inside anybody
    const F = this.close, W = this.g.world, shove = (c, x, z) => { if (W.height(c.x + x, c.z + z) > 0.25) { c.x += x; c.z += z; c.moved = true; } }; for (let i = 0; i < F.length; i++) { const a = F[i]; for (let j = i + 1; j < F.length; j++) { const b = F[j], dx = b.x - a.x, dz = b.z - a.z, R = a.w.room + b.w.room; if (dx > R || dx < -R || dz > R || dz < -R) continue; const d = Math.sqrt(dx * dx + dz * dz) || 0.01; if (d >= R) continue; const s = Math.min(R - d, dt * 1.5) / d / 2; shove(a, -dx * s, -dz * s); shove(b, dx * s, dz * s); } }
  }
  /** everybody with feet */
  roam(c, dt) {
    const g = this.g, W = g.world, w = c.w, p = c.near, side = w.gait === 'side'; let v = 0, face = null, sit = 0;
    c.t -= dt; c.joy -= dt; c.hello -= dt; c.cool -= dt; c.awake -= dt; c.habit -= dt; c.show -= dt;
    if (c.fan && (c.lead || (c.fanT -= dt) < 0 || !g.players.includes(c.fan) || Math.hypot(c.fan.x - c.x, c.fan.z - c.z) > 22)) c.fan = null;
    if (c.lead) { c.play = c.guest = null; if (c.climb != null) this.down(c); c.act = null; }
    const dance = !c.lead && c.d < 11 && g.nearDance(c, 11), child = p && c.d < LOOK && !p.comet && Math.abs(p.y - c.y) < 3 ? p : null, hx = c.x - c.hx, hz = c.z - c.hz, home = Math.sqrt(hx * hx + hz * hz);
    if (p && p.emote === 'wave' && c.d < 9 && c.cool <= 0 && !c.lead && c.climb == null) { c.hello = 1.8; c.cool = 7; c.awake = 8; this.heart(c.x, c.y + 0.7 * c.size, c.z, mix(p.brand.color, C.white, 0.2), 0, 0.2); if (w.hello) this.begin(c, w.hello); }
    if (c.d < WAKE && !c.guest) c.awake = 8;
    const asleep = g.env.night > 0.6 && !w.night && !c.lead && !c.fan && !dance && c.joy <= 0 && c.hello <= 0 && (c.guest ? c.sitFor > 6 : c.awake <= 0);
    if (asleep) { if (c.climb != null) this.down(c); c.act = c.play = null; }
    if (c.habit <= 0) { c.habit = 6 + Math.random() * 9; if (w.habit && !c.act && !c.lead && !c.fan && !c.guest && !c.play && !c.mum && !asleep && !dance && c.d < 32 && home < w.roam + 2) this.begin(c, w.habit[c.did++ % w.habit.length]); }
    if (c.act && this.act(c, dt)) return;
    if (c.lead) { const q = g.together.spot(c, tmp); c.gx = q ? q[0] : c.x; c.gz = q ? q[1] : c.z; v = clamp(Math.hypot(c.gx - c.x, c.gz - c.z) * 3, 0, 11); }
    else if (asleep && !c.guest) { c.gx = c.x; c.gz = c.z; }
    else if (dance || c.joy > 0 || c.hello > 0) { c.gx = c.x; c.gz = c.z; face = child || (c.hello > 0 ? p : null); }
    else if (c.fan) { const d = Math.hypot(c.fan.x - c.x, c.fan.z - c.z); c.gx = c.fan.x; c.gz = c.fan.z; v = d < COME ? 0 : clamp((d - COME) * 2.2, 0.6, 9.5); face = c.fan; }
    else if (c.guest) { const s = this.seatOf(c, tmp), d = Math.hypot(s[0] - c.x, s[1] - c.z); c.gx = s[0]; c.gz = s[1]; if (d > (c.sitFor > 0 ? 0.8 : 0.35)) { v = clamp(d * 1.5, 0.4, Math.max(1.6, w.pace * 1.2)); c.sitFor = 0; } else { c.gx = c.x; c.gz = c.z; face = c.guest; sit = 1; if (c.sitFor === 0) this.heart(c.x, c.y + 0.7 * c.size, c.z, mix(c.guest.brand.color, C.white, 0.3), 0, 0.18); c.sitFor += dt; } }
    else if (c.play) v = this.playing(c, dt);
    else if (c.mum && Math.abs(c.mum.x - c.x) + Math.abs(c.mum.z - c.z) < 30) v = this.follow(c);
    else if (home > 45) { g.burst(c.x, c.y + 0.4, c.z, c.tint, 8, 1.4); c.x = c.gx = c.hx; c.z = c.gz = c.hz; c.y = c.gy = W.surface(c.x, c.z, 99); } // a long way home: a puff of petals, like everyone
    else if (child && child.speed < 1.5 && home < w.roam + 6 && c.d < LOOK) { face = child; c.gx = child.x; c.gz = child.z; v = c.d > COME + 0.5 ? w.pace * 0.55 : 0; c.t = 1; } // hello, who are you?
    else { if (c.t < 0) { const a = Math.random() * TAU, d = Math.random() * w.roam, rest = Math.random() < 0.35; c.t = 2 + Math.random() * 4; c.gx = rest ? c.x : c.hx + Math.cos(a) * d; c.gz = rest ? c.z : c.hz + Math.sin(a) * d; } v = home > w.roam + 3 ? w.pace * 1.6 : w.pace; }
    const dx = c.gx - c.x, dz = c.gz - c.z, d = Math.sqrt(dx * dx + dz * dz); if (d < 0.3 && !c.lead) v = 0;
    if (v > 0 && d > 1e-3) {
      const s = Math.min(d, v * dt), x = c.x, z = c.z; c.x += dx / d * s; c.z += dz / d * s; W.push(c, 0.24, 0.5); if (W.height(c.x, c.z) < 0.25) { c.x = x; c.z = z; c.gx = x; c.gz = z; v = 0; } // paws stay dry
      c.yaw = dampAngle(c.yaw, Math.atan2(dx, dz) + (side && !c.lead ? TAU / 4 : 0), 8, dt); c.moved = true;
    } else { v = 0; if (face) c.yaw = dampAngle(c.yaw, Math.atan2(face.x - c.x, face.z - c.z), 5, dt); }
    if (c.moved) { c.moved = false; c.gy = Math.max(-0.4, W.surface(c.x, c.z, c.y, 0.8)); } c.y = damp(c.y, c.gy, 13, dt);
    c.v = damp(c.v, v, 9, dt); c.ph += dt * (w.gait === 'hop' || w.gait === 'boing' ? 6 + c.v * 1.6 : w.gait === 'gallop' ? 6 + c.v * 2 : 5 + c.v * 5.5);
    this.gait(c, dt, dance);
    // --- where the head looks, then sitting down and lying down on top of whatever the body was doing
    const t = g.time + c.seed, look = face || (p && c.d < 10 && !p.comet ? p : null), want = look && !side && c.climb == null ? clamp(wrapPi(Math.atan2(look.x - c.x, look.z - c.z) - c.yaw), -0.9, 0.9) : 0.35 * Math.sin(t * 0.6); c.turn = damp(c.turn, want, 6, dt);
    c.sit = damp(c.sit, asleep ? 0 : sit, 5, dt); c.lie = damp(c.lie, asleep ? 1 : 0, 3, dt);
    if (c.sit > 0.01) this.sitPose(c, c.sit); if (c.lie > 0.01) this.liePose(c, c.lie);
    c.shut = c.lie > 0.7; c.zz = asleep && c.lie > 0.7;
  }
  /** how each kind of animal moves */
  gait(c, dt, dance) {
    const g = this.g, w = c.w, go = clamp(c.v, 0, 1), s = Math.sin(c.ph), t = g.time + c.seed, happy = dance || c.joy > 0, beat = Math.abs(Math.sin(g.sound.beat() * Math.PI + (c.joy > 0 ? c.seed : 0)));
    c.up = c.pitch = c.roll = c.ox = 0; c.legs = s * 0.55 * go; c.nod = 0.06 * Math.sin(t * 1.7); c.tail = 0.35 * Math.sin(t * 2.3); c.flap = 0.12 * Math.sin(t * 2);
    switch (w.gait) {
      case 'hop': { const h = Math.abs(s) * go; c.up = h * 0.2; c.pitch = -0.28 * Math.cos(c.ph) * Math.sign(s) * go; c.legs = h * 0.9; break; }
      case 'boing': { const h = Math.abs(s) * go; c.up = h * 0.3; c.pitch = -0.14 * Math.cos(c.ph) * Math.sign(s) * go; c.legs = h * 0.75; c.tail = Math.sin(t * 9) * 0.3; break; } // all four off the ground at once
      case 'gallop': c.legs = s * 0.8 * go; c.pitch = Math.cos(c.ph) * 0.13 * go; c.up = Math.max(0, s) * 0.14 * go; c.tail = 0.3 * Math.sin(t * 2.3) + s * 0.25 * go; if (go > 0.5 && c.d < 34 && Math.random() < dt * 9) this.sparkle(c.x - Math.sin(c.yaw) * 0.5, c.y + 0.3 + Math.random() * 0.4, c.z - Math.cos(c.yaw) * 0.5); break;
      case 'waddle': c.roll = s * 0.17 * go; c.flap = 0.25 + 0.2 * go + 0.1 * Math.sin(t * 3); break;
      case 'side': c.legs = s * 0.5 * go; c.flap = Math.max(0, Math.sin(t * 1.3)) * 0.5 * (0.5 + 0.5 * Math.sin(t * 9)); break;
      case 'slide': c.pitch = (0.1 + 0.05 * s) * go; c.up = Math.abs(s) * 0.035 * go; c.flap = 0.05 * Math.sin(t * 2) + (0.3 + 0.35 * s) * go; c.tail = s * 0.3 * go + 0.15 * Math.sin(t * 1.6); break;
      case 'strut': c.legs = s * 0.6 * go; c.nod += Math.sin(c.ph * 2) * 0.14 * go; c.flap = 0; break;
      default: if (c.kind === 'redpanda') c.roll = s * 0.08 * go; if (c.kind === 'fox') c.tail += s * 0.15 * go;
    }
    if (c.fanK !== undefined) { const want = dance || c.lead?.dance >= 0 || c.hello > 0 || c.show > 0 || c.joy > 0; c.fanK = damp(c.fanK, want ? 1 : 0, 3.5, dt); if (want && c.near && c.d < 11) c.yaw = dampAngle(c.yaw, Math.atan2(c.near.x - c.x, c.near.z - c.z), 3, dt); }
    if (c.kind === 'seal') { if (happy || c.hello > 0 || c.show > 0) { c.pitch = -0.32; c.up = 0.04; c.flap = -0.5 - 0.45 * Math.sin(t * 12); c.tail = 0.25 * Math.sin(t * 6); } } // clap, clap
    else if (happy) { c.up = beat * (c.kind === 'deer' ? 0.22 : 0.26); c.roll = 0.14 * Math.sin(g.sound.beat() * Math.PI); c.flap = beat * 0.9; c.legs = beat * 0.4; }
    else if (c.hello > 0) { const h = Math.abs(Math.sin(t * 7)); c.up = h * 0.14; c.flap = h * 0.9; c.legs = h * 0.25; c.tail = Math.sin(t * 12) * 0.6; }
    else if (c.kind === 'penguin' && !c.lead && !c.fan && c.v > 0.6 && Math.sin(c.seed * 9 + Math.floor(t / 7)) > 0.45) { c.pitch = 1.35; c.up = 0.17 * c.size; c.legs = 0; c.flap = 0.5; } // belly slide!
    else if (!go && c.kind === 'deer' && (!c.near || c.d > 7)) c.nod = 0.95 * clamp(Math.sin(t * 0.5) * 3, 0, 1); // a nibble of petals
    if (c.play?.close) { c.nod = 0.22 + Math.sin(t * 7) * 0.16; c.roll = Math.sin(t * 3.5) * 0.08; c.tail = Math.sin(t * 8) * 0.5; } // nose to nose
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
  /** a duck and her five, up and down their bay. At night they drift with their eyes shut */
  paddle(c) { const L = this.life.lake, t = this.g.time, q = (t - c.i * 1.15 - (c.i ? 0.3 : 0)) * 0.05, a = c.bay[0] + c.bay[1] * Math.sin(q), r = L.r + (c.i ? Math.sin(t * 0.9 + c.i * 1.4) * 0.18 : 0) - (1 - Math.abs(Math.cos(q))) * (c.i % 3) * 0.6, turn = clamp(Math.cos(q) * 9, -1, 1); c.x = L.x + Math.cos(a) * r; c.z = L.z + Math.sin(a) * r; c.y = -0.06 * c.size + Math.sin(t * 2 + c.i) * 0.02; c.yaw = -a + (1 - turn) * TAU / 4; c.roll = 0.05 * Math.sin(t * 5 + c.i); c.nod = 0.08 * Math.sin(t * 3 + c.i); c.turn = 0.4 * Math.sin(t * 0.7 + c.seed); c.tail = 0.4 * Math.sin(t * 6 + c.i); c.flap = c.i === 0 && Math.sin(t * 0.4 + c.seed) > 0.97 ? Math.abs(Math.sin(t * 14)) : 0;
    c.shut = this.g.env.night > 0.6 && c.d > 6; c.zz = c.shut && !c.i; if (c.shut) { c.nod = 0.3; c.turn = 0; } }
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
  arc(c) {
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
    for (const s of this.sets) s.n = 0;
    for (const s of this.sets) for (const c of s.list) {
      const size = c.size * c.shy; if (c.off || size < 0.05 || c.d > (c.gull ? 110 : s.far + 12)) continue;
      const x = c.ox ? c.x + Math.cos(c.yaw) * c.ox : c.x, z = c.ox ? c.z - Math.sin(c.yaw) * c.ox : c.z;
      this.write(s, x, c.y + c.up, z, c.yaw, c.pitch, c.roll, size, c.glow, c.tint, c.flap, c.legs, c.nod, c.turn, c.tail);
      if (c.d < 24 && (c.lead !== undefined || (c.dry && !c.swim)) && c.climb == null) blob(c.x, c.y + 0.02, c.z, s.r * size * 0.6, 0.5);
      if (c.d < 30) { if (c.shut) this.lids(c); if (c.zz) this.zeds(c); }
      if (c.nut && c.d < 40) this.hold(this.part.acorn, c, 0, 0.175, 0.14, C.white);
      if (c.fanK !== undefined) this.peafan(c);
    }
    return this.sets;
  }
  write(s, x, y, z, yaw, pitch, roll, size, glow, t, flap, legs, nod, turn, tail) {
    if (s.n >= s.cap) return; const D = s.data, o = s.n++ * S;
    D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = yaw; D[o + 4] = pitch; D[o + 5] = roll; D[o + 6] = size; D[o + 7] = glow; D[o + 8] = t[0]; D[o + 9] = t[1]; D[o + 10] = t[2]; D[o + 11] = flap; D[o + 12] = legs; D[o + 13] = nod; D[o + 14] = turn; D[o + 15] = tail;
  }
}
Object.assign(Wild.prototype, habits);
