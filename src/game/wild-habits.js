// What the animals do besides walking: little tricks of their own, playing together, coming to sit with a child,
// sleeping, and the three who keep their own kind of home (owls, swans, sea turtles).
// All of these are methods of Wild (src/game/wild.js), so `this` is the wild life of one game.
import { clamp, damp, dampAngle, ease, lerp, wrapPi, TAU } from '../core/math.js';
import { C, CRITTER as K, mix } from '../brand.js';
import { CRITTERS } from '../actors/critters.js';

const PETALS = [C.rose, C.butter, C.sky, C.lilac, C.peach, C.white];
const LONG = { binky: 0.7, frisk: 1.1, roll: 1.8, prance: 1.4, nap: 8, nut: 4.5, pounce: 2.1, climb: 30 };
const SEATS = [0.75, -0.75, 1.7, -1.7], GUESTS = SEATS.length; // where guests sit round a quiet child, clear of where they look
const LID = { face: K.face, belly: K.belly, disc: mix(K.belly, C.butter, 0.28) };
const ZED = mix(C.lilac, C.white, 0.55), FANBASE = [0, 0.235, -0.135];
const out = [0, 0, 0], seat = [0, 0];

// ---------------------------------------------------------------- sitting and lying, on top of any gait
/** lean back onto the haunches: the body tips nose-up, the front legs stay upright, the head stays level */
export function sitPose(c, k) {
  const a = c.w.sit; if (!a) { c.up -= 0.02 * k; c.nod = lerp(c.nod, -0.15, k); return; }
  const P = CRITTERS[c.kind].pivots[5], lift = (P[1] * (1 - Math.cos(a)) - P[2] * Math.sin(a)) * c.size;
  c.pitch = lerp(c.pitch, -a, k); c.legs = lerp(c.legs, a, k); c.nod = lerp(c.nod, a - 0.1, k); c.up = lerp(c.up, lift, k);
}
/** tuck the legs under and sink down; foxes, cats and red pandas wrap their tails round */
export function liePose(c, k) {
  const h = CRITTERS[c.kind].pivots[5][1], legged = h > 0.11 && c.kind !== 'peacock' && c.kind !== 'crab';
  if (legged) c.legs = lerp(c.legs, 1.4, k); else c.legs = lerp(c.legs, 0, k);
  c.up = lerp(c.up, -(legged ? (h - 0.06) * 0.85 : h * (c.kind === 'peacock' ? 0.7 : 0.45)) * c.size, k); c.pitch = lerp(c.pitch, c.kind === 'seal' ? 0.14 : 0, k); c.roll = lerp(c.roll, 0, k);
  c.nod = lerp(c.nod, 0.3 + 0.03 * Math.sin(this.g.time * 1.6 + c.seed), k); c.turn = lerp(c.turn, c.w.curl?.turn ?? 0.2, k); c.tail = lerp(c.tail, c.w.curl?.tail ?? 0, k); c.flap = lerp(c.flap, 0, k);
}

// ---------------------------------------------------------------- tricks
export function begin(c, n) {
  if (c.act || c.climb != null) return;
  if (n === 'show') { c.show = 3.5 + Math.random() * 2; return; } // the peacock's fan and the seal's clap happen inside the gait
  if (n === 'climb' && !c.tree) n = 'nut';
  if (n === 'pounce') {
    const x = c.x + Math.sin(c.yaw) * 1.2, z = c.z + Math.cos(c.yaw) * 1.2, W = this.g.world, q = { x, y: c.y, z };
    if (W.height(x, z) < 0.35 || Math.abs(W.surface(x, z, c.y, 0.8) - c.y) > 0.4 || W.push(q, 0.35, 0.6)) return;
    c.act = { n, t: 0, x0: c.x, z0: c.z, x, z, next: 0 };
  } else if (n === 'climb') { const T = c.tree, d = Math.hypot(c.x - T.x, c.z - T.z) || 1; c.act = { n, t: 0, at: 0, h: 0, dx: (c.x - T.x) / d, dz: (c.z - T.z) / d }; }
  else c.act = { n, t: 0 };
}
/** one step of a trick. It owns the whole body while it lasts */
export function act(c, dt) {
  const g = this.g, a = c.act, t = (a.t += dt), len = LONG[a.n], u = clamp(t / len, 0, 1), beat = g.time + c.seed;
  c.up = c.pitch = c.roll = c.legs = c.ox = c.flap = c.v = 0; c.nod = 0.05 * Math.sin(beat * 1.7); c.tail = 0.35 * Math.sin(beat * 2.3); c.turn = damp(c.turn, 0, 6, dt); c.sit = c.lie = 0; c.shut = c.zz = c.nut = false;
  c.y = damp(c.y, c.gy, 13, dt);
  switch (a.n) {
    case 'binky': { const h = Math.sin(u * Math.PI); c.up = h * 0.42 * c.size; c.yaw += dt * TAU / len; c.legs = h * 0.8; c.nod = -0.3 * h; break; } // a jump with a twirl in it
    case 'frisk': { const h = Math.abs(Math.sin(u * TAU)); c.up = h * 0.34; c.roll = Math.sin(u * TAU) * 0.28; c.legs = h * 0.9; c.tail = Math.sin(t * 18) * 0.6; break; }
    case 'roll': { const q = ease(u) * TAU, h = 0.25 * c.size, k = 1 - Math.cos(q); c.roll = q; c.ox = h * Math.sin(q); c.up = h * k + 0.05 * c.size * k; c.legs = Math.sin(t * 16) * 0.5 * Math.sin(u * Math.PI); c.nod = -0.2; break; } // right over, and up again
    case 'prance': { const h = Math.sin(u * Math.PI), lean = 0.6 * h; c.pitch = -lean; c.up = 0.16 * Math.sin(lean) * c.size + 0.03 * h; c.legs = Math.sin(t * 13) * 0.55 * h; c.tail = Math.sin(t * 7) * 0.5; if (c.d < 34 && Math.random() < dt * 16) this.sparkle(c.x + (Math.random() - 0.5), c.y + 0.6 + Math.random() * 0.8, c.z + (Math.random() - 0.5)); break; }
    case 'nap': { const k = clamp(t * 1.4, 0, 1) * clamp((len - t) * 1.4, 0, 1); this.liePose(c, k); c.shut = c.zz = k > 0.75; if (c.near && c.d < 2.4 && c.near.speed > 1) a.t = Math.max(a.t, len - 0.6); break; }
    case 'nut': { const k = clamp(t * 3.5, 0, 1) * clamp((len - t) * 3.5, 0, 1); c.pitch = -0.55 * k; c.legs = -0.5 * k; c.nod = (0.75 + 0.1 * Math.sin(t * 15) * (Math.sin(t * 2.2) > 0 ? 1 : 0)) * k; c.tail = 0.18 * Math.sin(t * 3); c.nut = k > 0.4; break; }
    case 'pounce': {
      if (t < 0.75) { // crouch, wiggle, watch the petals
        const k = clamp(t * 4, 0, 1); c.up = -0.045 * k; c.pitch = 0.2 * k; c.legs = -0.12 * k; c.tail = Math.sin(t * 15) * 0.7; c.nod = 0.1; c.yaw = dampAngle(c.yaw, Math.atan2(a.x - c.x, a.z - c.z), 10, dt);
        if ((a.next -= dt) < 0 && c.d < 34) { a.next = 0.09; g.gfx.spawn(a.x + (Math.random() - 0.5) * 0.35, c.gy + 0.08 + Math.random() * 0.2, a.z + (Math.random() - 0.5) * 0.35, 0, 0.45, 0, { size: 0.15, col: PETALS[(Math.random() * 6) | 0], life: 0.9, shape: 3, spin: 3, add: 0.1 }); }
      } else if (t < 1.4) { const q = (t - 0.75) / 0.65; c.x = lerp(a.x0, a.x, q); c.z = lerp(a.z0, a.z, q); c.up = 4 * q * (1 - q) * 0.6; c.pitch = lerp(-0.75, 0.8, q); c.legs = lerp(-0.75, 0.4, q); c.tail = 0; c.moved = true; }
      else { if (!a.done) { a.done = true; c.x = a.x; c.z = a.z; c.gx = c.x; c.gz = c.z; c.gy = this.g.world.surface(c.x, c.z, c.y, 0.8); if (c.d < 34) g.burst(c.x, c.gy + 0.15, c.z, PETALS[c.id % 5], 12, 1.8, 3); } c.nod = -0.25; c.tail = Math.sin(t * 12) * 0.7; c.pitch = 0.3 * Math.max(0, 1 - (t - 1.4) * 5); }
      break;
    }
    case 'climb': this.climbing(c, dt); return true;
  }
  if (a.t >= len) { c.act = null; c.nut = c.shut = c.zz = false; c.gx = c.x; c.gz = c.z; c.t = 1.5; }
  return true;
}
/** where a tree's trunk is, h metres above its foot, and how thick it is there. Blossom trees lean: follow the lean */
function trunk(T, h) {
  const p = T.p; if (p.type !== 'blossom') return [T.x, T.z, T.r * 0.85];
  const lean = (p.v * 7 % 1 - 0.5) * 1.1, y = h / p.s, lx = lean * (y < 1.1 ? 0.2 * clamp((y + 0.4) / 1.5, 0, 1) : y < 2.4 ? lerp(0.2, 0.6, (y - 1.1) / 1.3) : lerp(0.6, 1, clamp(y - 2.4, 0, 1)));
  return [T.x + lx * Math.cos(p.ry) * p.s, T.z - lx * Math.sin(p.ry) * p.s, (0.36 - 0.19 * clamp((y + 0.4) / 3.8, 0, 1)) * p.s];
}
/** up the trunk, a look round, and down again head first */
export function climbing(c, dt) {
  const g = this.g, a = c.act, T = c.tree, TOP = 2.3, t = g.time + c.seed, hop = Math.sin(t * 17);
  if (a.at === 0) { // across to the foot of the tree
    const [x, z, r] = trunk(T, 0.2), fx = x + a.dx * (r + 0.04), fz = z + a.dz * (r + 0.04), dx = fx - c.x, dz = fz - c.z, d = Math.hypot(dx, dz), s = Math.min(d, c.w.pace * dt);
    if (d > 0.06 && a.t < 9) { c.x += dx / d * s; c.z += dz / d * s; c.yaw = dampAngle(c.yaw, Math.atan2(dx, dz), 12, dt); const h = Math.abs(Math.sin(a.t * 11)); c.up = h * 0.14; c.legs = h * 0.8; c.gy = g.world.height(c.x, c.z); return; }
    a.at = 1; a.h = 0.12; c.climb = 0;
  }
  if (a.at === 1 && (a.h += dt * 1.5) >= TOP) { a.at = 2; a.wait = 3 + Math.random() * 2; a.h = TOP; }
  else if (a.at === 2 && (a.wait -= dt) < 0) a.at = 3;
  else if (a.at === 3 && (a.h -= dt * 1.7) <= 0.12) { this.down(c); return; }
  const [x, z, r] = trunk(T, a.h), down = a.at === 3, still = a.at === 2;
  c.x = x + a.dx * (r + 0.012); c.z = z + a.dz * (r + 0.012); c.y = T.y + 0.2 + a.h; c.climb = a.h; c.up = 0;
  c.yaw = Math.atan2(down ? a.dx : -a.dx, down ? a.dz : -a.dz); c.pitch = down ? Math.PI / 2 : -Math.PI / 2;
  c.legs = still ? 0 : hop * 0.7; c.turn = still ? Math.sin(t * 1.9) * 1.2 : 0; c.nod = still ? 0.5 : 0; c.tail = still ? Math.sin(t * 11) * 0.45 * Math.max(0, Math.sin(t * 1.4)) : hop * 0.15;
}
export function down(c) {
  const a = c.act; c.climb = null; c.act = null; c.pitch = 0;
  if (a?.dx !== undefined) { const T = c.tree; c.x = T.x + a.dx * (T.r + 0.3); c.z = T.z + a.dz * (T.r + 0.3); }
  c.y = c.gy = this.g.world.surface(c.x, c.z, c.tree.y + 0.3); c.gx = c.x; c.gz = c.z; c.t = 2;
}

// ---------------------------------------------------------------- together
const idle = (c) => c.d < 40 && !c.lead && !c.fan && !c.guest && !c.act && !c.play && c.climb == null && c.sit < 0.1 && c.lie < 0.1 && c.joy <= 0 && c.hello <= 0;
/** a child who is sitting, or has been standing still for a good while */
export const quiet = (p) => p.mode === 'foot' && !p.ui && !p.comet && p.dance < 0 && (p.emote === 'sit' || p.idleT > 8);
/** now and then: two friends start a game of chase or rub noses, and animals drift over to a child who sits quietly */
export function social(dt) {
  if ((this.playT -= dt) > 0) return; this.playT = 0.5; const g = this.g;
  for (const c of this.flock) if (c.guest && (!g.players.includes(c.guest) || !quiet(c.guest) || Math.hypot(c.guest.x - c.x, c.guest.z - c.z) > 16)) { c.guest = null; c.sitFor = 0; c.t = 1.5; }
  for (const p of g.players) {
    if (!quiet(p)) continue; let n = 0, taken = 0, best = null, bd = 11;
    for (const c of this.close) { if (c.guest === p) { n++; taken |= 1 << c.seat; continue; } const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < bd && !c.lead && !c.fan && !c.guest && !c.mum && c.climb == null && c.lie < 0.5 && c.kind !== 'crab' && Math.abs(c.y - p.y) < 2) { bd = d; best = c; } }
    if (best && n < GUESTS) { let k = 0; while (taken & (1 << k)) k++; Object.assign(best, { guest: p, seat: k, sitFor: 0, act: null, play: null }); } // one at a time, so they arrive like friends and not like a crowd
  }
  const free = this.close.filter(idle); if (free.length < 2 || Math.random() < 0.4) return;
  const a = free[(Math.random() * free.length) | 0], b = free.find((o) => o !== a && o.kind === a.kind && !a.mum && !o.mum && Math.hypot(o.x - a.x, o.z - a.z) < 7);
  if (!b) return;
  if (Math.random() < 0.5) { a.play = { n: 'chase', o: b, t: 4.5 }; b.play = { n: 'flee', o: a, t: 4.5, again: 0 }; }
  else { const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2; a.play = { n: 'nuzzle', o: b, t: 4, x, z }; b.play = { n: 'nuzzle', o: a, t: 4, x, z, quiet: true }; }
}
/** one step of a game. Sets where to go and returns how fast */
export function playing(c, dt) {
  const q = c.play, o = q.o; q.close = false;
  if ((q.t -= dt) < 0 || o.play?.o !== c) { c.play = null; c.t = 1; return 0; }
  const d = Math.hypot(o.x - c.x, o.z - c.z), room = c.w.room + o.w.room;
  if (q.n === 'chase') { c.gx = o.x; c.gz = o.z; return d > room + 0.15 ? c.w.pace * 1.7 : 0; }
  if (q.n === 'flee') { if ((q.again -= dt) < 0 || Math.hypot(c.gx - c.x, c.gz - c.z) < 0.4) { q.again = 1.3; const a = Math.atan2(c.z - o.z, c.x - o.x) + (Math.random() - 0.5) * 2.4; c.gx = clamp(c.x + Math.cos(a) * 3, c.hx - c.w.roam, c.hx + c.w.roam); c.gz = clamp(c.z + Math.sin(a) * 3, c.hz - c.w.roam, c.hz + c.w.roam); } return c.w.pace * 1.5; }
  if (d > room + 0.12) { c.gx = o.x; c.gz = o.z; return c.w.pace; }
  c.gx = c.x; c.gz = c.z; c.yaw = dampAngle(c.yaw, Math.atan2(o.x - c.x, o.z - c.z), 7, dt); q.close = true;
  if (!q.quiet && q.t < 1.5 && !q.loved) { q.loved = true; this.heart((c.x + o.x) / 2, c.y + 0.6 * c.size, (c.z + o.z) / 2, C.blush, 0, 0.2); }
  return 0;
}
/** little ones trot along behind their mother */
export function follow(c) {
  const m = c.mum, side = c.k & 1 ? 0.3 : -0.3, back = (0.4 + (c.k % 3) * 0.16) * m.w.size, s = Math.sin(m.yaw), k = Math.cos(m.yaw);
  c.gx = m.x - s * back + k * side; c.gz = m.z - k * back - s * side; const d = Math.hypot(c.gx - c.x, c.gz - c.z);
  if (d < (c.v > 0.2 ? 0.3 : 0.75)) { c.gx = c.x; c.gz = c.z; return 0; }
  return clamp(d * 1.8, 0.4, c.w.pace * 1.8);
}
/** where a guest sits: beside and before the child, a little way off */
export function seatOf(c, o = seat) { const p = c.guest, a = p.yaw + SEATS[c.seat], R = 1.15 + c.w.room; o[0] = p.x + Math.sin(a) * R; o[1] = p.z + Math.cos(a) * R; return o; }

// ---------------------------------------------------------------- owls: up on lamps and treetops, awake at night
export function owl(c, dt) {
  const g = this.g, t = g.time + c.seed, p = c.near, night = g.env.night > 0.5; c.hello -= dt; c.cool -= dt; c.awake -= dt;
  if (c.fly >= 0) { // a soft flight to the next perch
    const A = c.perches[c.at], B = c.perches[c.to]; c.fly = Math.min(1, c.fly + dt / c.len); const u = c.fly, e = ease(u), h = Math.sin(u * Math.PI);
    c.x = lerp(A[0], B[0], e); c.z = lerp(A[2], B[2], e); c.y = lerp(A[1], B[1], e) + h * 2; c.yaw = dampAngle(c.yaw, Math.atan2(B[0] - A[0], B[2] - A[2]), 8, dt);
    c.pitch = 0.4 * h; c.flap = 1.15 + Math.sin(t * 13) * 0.75; c.turn = c.nod = c.up = c.roll = 0; c.shut = c.zz = false; c.tail = 0;
    if (u >= 1) { c.at = c.to; c.fly = -1; c.wait = 9 + Math.random() * 14; } return;
  }
  const P = c.perches[c.at]; c.x = P[0]; c.y = P[1]; c.z = P[2];
  const child = p && c.d < 11 ? p : null, dance = c.d < 14 && g.nearDance(c, 14);
  if (p && p.emote === 'wave' && c.d < 12 && c.cool <= 0) { c.hello = 2.2; c.cool = 7; c.awake = 8; this.heart(c.x, c.y + 0.6, c.z, mix(p.brand.color, C.white, 0.2), 0, 0.22); }
  if (dance || (child && c.d < 5)) c.awake = Math.max(c.awake, 4);
  const up = night || c.awake > 0, at = child ? wrapPi(Math.atan2(child.x - c.x, child.z - c.z) - c.yaw) : 0;
  const turn = !up ? 0.25 * Math.sin(t * 0.4) : child ? clamp(at, -2.6, 2.6) : Math.sin(Math.floor(t / 3.2) * 7.3) * 2.3; // an owl can look almost right round
  c.turn = damp(c.turn, turn, 5, dt); c.yaw = dampAngle(c.yaw, child && Math.abs(at) > 2.4 ? c.yaw + at : c.face, 1.2, dt);
  c.nod = damp(c.nod, !up ? 0.28 : child ? clamp((c.y - child.headY) / Math.max(1.5, c.d) * 0.5, -0.2, 0.4) : 0.05 * Math.sin(t), 4, dt);
  c.pitch = 0; c.roll = dance ? 0.16 * Math.sin(g.sound.beat() * Math.PI) : up ? 0.05 * Math.sin(t * 0.8) : 0; c.up = dance ? Math.abs(Math.sin(g.sound.beat() * Math.PI)) * 0.12 : 0;
  c.flap = c.hello > 0 ? 1.0 + 0.45 * Math.sin(t * 11) : dance ? 0.35 + 0.35 * Math.sin(g.sound.beat() * Math.PI * 2) : 0; c.tail = 0.15 * Math.sin(t * 1.3); c.legs = 0;
  c.shut = !up || t % 4.3 < 0.13; c.zz = !up && c.d < 28;
  if (night && (c.wait -= dt) < 0 && c.d > 4 && c.perches.length > 1) { const to = (c.at + 1) % c.perches.length, B = c.perches[to], d = Math.hypot(B[0] - P[0], B[2] - P[2]); if (d > 1) { c.to = to; c.fly = 0; c.len = clamp(d / 7, 1.4, 5); } else c.wait = 20; }
}

// ---------------------------------------------------------------- swans: round and round their water, the cygnets behind
export function glide(c) {
  const g = this.g, R = c.ring, t = g.time + c.seed, p = c.near, a = c.a + g.time * 0.36 / R.r, r = R.r + (c.young ? 0.12 * Math.sin(t * 1.3) : 0.08 * Math.sin(t * 0.5));
  c.x = R.x + Math.cos(a) * r; c.z = R.z + Math.sin(a) * r; c.yaw = -a; c.y = -0.042 * c.size + 0.012 * Math.sin(t * 1.8); c.roll = 0.03 * Math.sin(t * 2.1); c.pitch = c.legs = c.up = 0;
  if (p && p.emote === 'wave' && c.d < 14 && g.time > c.cool) { c.hello = g.time + 2.4; c.cool = g.time + 8; this.heart(c.x, c.y + 0.9 * c.size, c.z, mix(p.brand.color, C.white, 0.2), 0, 0.22); }
  const hi = g.time < c.hello, child = p && c.d < 11 ? p : null, dance = c.d < 14 && g.nearDance(c, 14), sleepy = g.env.night > 0.6 && c.d > 7;
  c.shut = sleepy; c.zz = sleepy && !c.young && c.d < 30;
  c.turn = child ? clamp(wrapPi(Math.atan2(child.x - c.x, child.z - c.z) - c.yaw), -1.3, 1.3) : sleepy ? 0 : 0.3 * Math.sin(t * 0.5);
  c.nod = sleepy ? 0.45 : dance ? 0.5 * Math.abs(Math.sin(g.sound.beat() * Math.PI / 2)) : c.young ? 0.1 * Math.sin(t * 3) : 0.95 * clamp(Math.sin(t * 0.31) * 7 - 6, 0, 1) + 0.04 * Math.sin(t * 1.4); // now and then a dip of the head
  c.flap = hi || dance ? -0.6 + 0.25 * Math.sin(t * 7) : child && c.d < 7 ? -0.3 : -0.025 * (1 + Math.sin(t * 1.1)); // wings lift like a heart
  c.tail = 0.3 * Math.sin(t * (c.young ? 6 : 2));
  if (c.d < 26 && !sleepy && Math.sin(t * 2.6) > 0.996) this.ripple(c.x - Math.sin(c.yaw) * 0.4 * c.size, 0.02, c.z - Math.cos(c.yaw) * 0.4 * c.size);
}

// ---------------------------------------------------------------- sea turtles: a doze on the sand, down to the sea, a swim, and back
export function turtle(c, dt) {
  const g = this.g, W = g.world, t = g.time + c.seed, p = c.near, night = g.env.night > 0.6; c.joy -= dt; c.hello -= dt; c.cool -= dt; c.awake -= dt;
  if (c.d < 3.5) c.awake = 8;
  const [ax, az] = c.dry, [bx, bz] = c.sea, len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, BASK = 16, WALK = len / 0.36, SWIM = 18, all = BASK + WALK * 2 + SWIM;
  let u = c.clock % all; if (!(night && u < BASK)) c.clock += dt; u = c.clock % all;
  if (p && p.emote === 'wave' && c.d < 9 && c.cool <= 0) { c.hello = 2; c.cool = 7; c.awake = 8; this.heart(c.x, c.y + 0.5, c.z, mix(p.brand.color, C.white, 0.2), 0, 0.2); }
  let x = ax, z = az, yaw = Math.atan2(dx, dz), moving = 0, swim = false;
  if (u < BASK) { yaw += Math.sin(c.seed * 3) * 0.5; }
  else if (u < BASK + WALK) { const s = (u - BASK) / WALK; x = ax + (bx - ax) * s; z = az + (bz - az) * s; moving = 1; }
  else if (u < BASK + WALK + SWIM) { const s = (u - BASK - WALK) / SWIM, q = Math.atan2(-dz, -dx) + s * TAU, cx = bx + dx * 1.7, cz = bz + dz * 1.7; x = cx + Math.cos(q) * 1.7; z = cz + Math.sin(q) * 1.7; yaw = -q; moving = 1; swim = true; }
  else { const s = (u - BASK - WALK - SWIM) / WALK; x = bx + (ax - bx) * s; z = bz + (az - bz) * s; yaw += Math.PI; moving = 1; }
  c.x = x; c.z = z; c.yaw = dampAngle(c.yaw, yaw, 4, dt); const h = W.height(x, z), wet = h < -0.06; c.swim = wet;
  if (wet !== c.wasWet) { if (c.wasWet !== undefined && c.d < 40) g.splash(x, z); c.wasWet = wet; }
  c.y = damp(c.y, wet ? -0.09 + 0.025 * Math.sin(t * 2.2) : h, 8, dt);
  const ph = c.clock * 3.4, step = Math.sin(ph), s = Math.sin(c.yaw), k = Math.cos(c.yaw);
  c.pitch = wet ? 0.04 * Math.sin(t * 2) : clamp((W.height(x - s * 0.3, z - k * 0.3) - W.height(x + s * 0.3, z + k * 0.3)) / 0.6, -0.4, 0.4);
  const asleep = night && u < BASK && c.awake <= 0 && c.joy <= 0;
  if (swim && wet) { c.flap = 0.12 + 0.55 * Math.sin(t * 3); c.legs = 0.45 * Math.sin(t * 3 + 2); c.roll = 0.08 * Math.sin(t * 1.5); c.up = 0; c.nod = -0.12; }
  else if (moving) { c.flap = 0.04 + 0.34 * Math.max(0, step); c.legs = 0.55 * step; c.roll = 0.07 * step; c.up = Math.abs(step) * 0.015; c.nod = 0.06 * step; }
  else { c.flap = 0.03 + 0.03 * Math.sin(t * 1.4); c.legs = 0.05 * Math.sin(t); c.roll = c.up = 0; c.nod = asleep ? 0.42 : -0.06 + 0.06 * Math.sin(t * 0.9); }
  if (c.hello > 0 || c.joy > 0) { c.flap = 0.35 + 0.35 * Math.sin(t * 9); c.nod = -0.3; }
  c.turn = damp(c.turn, asleep ? 0 : p && c.d < 9 ? clamp(wrapPi(Math.atan2(p.x - c.x, p.z - c.z) - c.yaw), -1, 1) : 0.35 * Math.sin(t * 0.5), 4, dt); c.tail = 0.2 * Math.sin(t * 3);
  c.shut = asleep; c.zz = asleep && c.d < 30;
}

// ---------------------------------------------------------------- borrowed things: closed eyes, Z, acorn, the fan
/** where a point of an animal's head is in the world, after its nod, turn and the body's own tilt */
export function headPoint(c, px, py, pz, o = out) {
  const v = CRITTERS[c.kind].pivots[3]; let x = px - v[0], y = py - v[1], z = pz - v[2], q;
  const cn = Math.cos(c.nod), sn = Math.sin(c.nod); q = y * cn - z * sn; z = y * sn + z * cn; y = q;
  const ct = Math.cos(c.turn), st = Math.sin(c.turn); q = x * ct + z * st; z = z * ct - x * st; x = q;
  return this.bodyPoint(c, x + v[0], y + v[1], z + v[2], o);
}
export function bodyPoint(c, x, y, z, o = out) {
  const cr = Math.cos(c.roll), sr = Math.sin(c.roll), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), cy = Math.cos(c.yaw), sy = Math.sin(c.yaw); let q;
  q = x * cr - y * sr; y = x * sr + y * cr; x = q; q = y * cp - z * sp; z = y * sp + z * cp; y = q; q = x * cy + z * sy; z = z * cy - x * sy; x = q;
  o[0] = c.x + x * c.size + (c.ox ? cy * c.ox : 0); o[1] = c.y + c.up + y * c.size; o[2] = c.z + z * c.size - (c.ox ? sy * c.ox : 0); return o;
}
export function lids(c) {
  const e = CRITTERS[c.kind].eyes; if (!e) return; const s = this.part.lids, col = LID[e[4]] || c.tint;
  for (const side of [1, -1]) { const p = this.headPoint(c, side * e[0], e[1], e[2]); this.write(s, p[0], p[1], p[2], c.yaw + c.turn, c.pitch + c.nod, c.roll, e[3] * c.size, 0, col, 0, 0, 0, 0, 0); }
}
/** three little Zs drifting up from a sleeper, turned to face whoever is nearest */
export function zeds(c) {
  const e = CRITTERS[c.kind].eyes; if (!e) return; const t = this.g.time * 0.42 + c.seed, p = this.headPoint(c, 0, e[1] + 0.1, e[2] * 0.5), x = p[0], y = p[1], z = p[2], yaw = c.near ? Math.atan2(c.near.x - c.x, c.near.z - c.z) : 0, big = 0.5 + 0.5 * c.size;
  for (let k = 0; k < 3; k++) { const u = (t + k / 3) % 1, size = (0.5 + u * 0.7) * clamp(u * 6, 0, 1) * clamp((1 - u) * 4, 0, 1) * big, side = 0.08 + u * 0.22 + Math.sin(u * 7) * 0.04; if (size > 0.05) this.write(this.part.zed, x + Math.cos(yaw) * side, y + u * 0.5, z - Math.sin(yaw) * side, yaw, 0, -0.25, size, 0.8, ZED, 0, 0, 0, 0, 0); }
}
export function hold(set, c, x, y, z, tint) { const p = this.bodyPoint(c, x, y, z); this.write(set, p[0], p[1], p[2], c.yaw, c.pitch, c.roll, c.size, 0, tint, 0, 0, 0, 0, 0); }
/** the peacock's fan: a train along the ground that lifts and spreads */
export function peafan(c) {
  if (c.d > 97) return; const k = c.fanK, p = this.bodyPoint(c, FANBASE[0], FANBASE[1], FANBASE[2]), t = this.g.time + c.seed;
  this.write(this.part.peafan, p[0], p[1], p[2], c.yaw, lerp(-1.72, -0.16, k) + c.pitch * 0.5, c.roll + 0.03 * Math.sin(t * 17) * k, c.size * lerp(0.72, 1.06, k), 0.25 * k, c.tint, lerp(0.78, 0, k), 0, 0, 0, 0);
}
export function sparkle(x, y, z) { this.g.gfx.spawn(x, y, z, (Math.random() - 0.5) * 0.3, 0.3 + Math.random() * 0.3, (Math.random() - 0.5) * 0.3, { size: 0.13 + Math.random() * 0.1, col: PETALS[(Math.random() * 5) | 0], life: 0.9, shape: 4, spin: 3, add: 0.6 }); }
