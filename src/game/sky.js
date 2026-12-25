// What happens high above. Ways through the air: sky-roads.js. Balloon, whale and Moonboat: sky-rides.js. This file wires them
// together and holds what each isle does: lambs, chimes, fruit, buds, sails, planets, the moon rabbit and the star swing.
// A child on the ground pays for the balloon and a few numbers, nothing else.
import { aff, clamp, damp, dampAngle, TAU } from '../core/math.js';
import { C, mix } from '../brand.js';
import { BONE0, ROW_W } from '../gfx/layout.js';
import { T, local } from '../world/sky-paths.js';
import { CHIMES, FRUIT_TREES, BUDS, MOONFLOWER, MILL, PINWHEELS, ORRERY, SCOPE, SWING } from '../world/sky-places.js';
import { getOn, getOff } from './rides.js';
import { Roads } from './sky-roads.js';
import { Lift, Whale, Boat } from './sky-rides.js';
import { buildBalloon, buildWhale, buildBoat, buildSails, buildOrrery, buildBuds, buildLambs, buildRabbit, PLANETS, RAIN } from './sky-models.js';

export const SKY_ROWS = [126, 127, 128, 129, 130, 131];
const [AIR, WHALE_ROW, , BOAT_ROW, TURN, BUD_ROW] = SKY_ROWS;   // AIR: balloons 0..5, lambs 6..15. TURN: sails 0..7, planets 10..16, rabbit and swing 20..26
const HIGH = 60, PENTA = [0, 2, 4, 7, 9, 12], hz = (n) => 261.63 * 2 ** (n / 12);
const DRIFT = [[-172, 84, -70], [64, 76, 232], [-80, 104, 232], [222, 96, -86], [-60, 132, -236]]; // balloons that only float by: x, y, z
const BUD_STAY = 240, LAMBS = 5, SEATS = [0, -1, 1, -2, 2];

const bone = (out, row, b, x, y, z, yaw = 0, roll = 0, s = 1, pitch = 0) => aff(out, row * ROW_W * 4 + (BONE0 + b * 3) * 4, x, y, z, pitch, yaw, roll, s);
const tint = (out, row, glow) => { const o = row * ROW_W * 4; out[o] = out[o + 1] = out[o + 2] = 1; out[o + 3] = glow; out[o + 4] = 0; };

export class Sky {
  constructor(game) {
    this.g = game; this.t = 0; this.high = false; this.been = {}; this.shower = 0;
    this.roads = new Roads(this); this.lift = new Lift(this); this.whale = new Whale(this); this.boat = new Boat(this); this.swing = new Swing(this);
    this.buds = BUDS.map(([x, z, y]) => { const [X, Z] = local(T.garden, x, z); return { x: X, y: T.garden.y + y, z: Z, open: false, s: 0, v: 0 }; }); this.moonflower = { s: 0, v: 0, open: false, t: 0 };
    this.chimes = CHIMES.map(([x, z]) => { const [X, Z] = local(T.falls, x, z); return { x: X, z: Z, lit: -1e9, by: null }; });
    this.lambs = Array.from({ length: LAMBS }, (_, k) => { const [x, z] = local(T.village, -41 + Math.sin(k * 1.3) * 4, Math.cos(k * 1.3) * 4); return { x, z, hx: x, hz: z, gx: x, gz: z, yaw: k, hop: 0, t: k, nod: 0 }; });
    { const [x, z] = local(T.moon, -4.6, 3.4); this.rabbit = { x, z, y: T.moon.y, yaw: T.moon.ry, hop: 0 }; }
    this.mill = 0; this.spin = 0.6; this.pin = PINWHEELS.map(() => 0);
  }
  build(G) {
    const two = (name, f) => { G.setMesh(name, f(1)); G.setMesh(name + 'L', f(0.5)); }, W = C.white;
    for (const [k, cols] of [[C.rose, W, C.butter, C.sky], [C.lilac, W, C.blush], [C.mint, C.cream, C.sky], [C.peach, C.butter, W], [C.rose, C.blush, W], [C.sky, W, C.lilac, C.mint]].entries()) two('skyballoon' + k, buildBalloon(cols, k, k === 0));
    two('skywhale', buildWhale); two('skyboat', buildBoat); two('skysails', buildSails); two('skyorrery', buildOrrery); two('skybuds', buildBuds); two('skylambs', buildLambs); two('skyrabbit', buildRabbit);
  }
  // ------------------------------------------------------------ shared
  near(x, y, z, r) { return this.g.players.some((p) => Math.abs(p.x - x) < r && Math.abs(p.z - z) < r && Math.abs(p.y - y) < r); }
  on(id) { const t = T[id]; return this.near(t.x, t.y, t.z, 75); }
  note(f, len, vol, type = 'sine', delay = 0) { this.g.acts?.note(f, len, vol, type, delay); }
  chime(semis, gap = 0.08, vol = 0.09) { semis.forEach((n, k) => this.note(hz(n), 0.6, vol, 'triangle', k * gap)); }
  party(x, y, z, big = false) { const g = this.g, P = g.players; this.chime([0, 4, 7, 12, 16, 19, 24], 0.09, 0.1); for (let k = 0; k < (big ? 9 : 4); k++) { const a = k / (big ? 9 : 4) * TAU; g.firework(x + Math.sin(a) * 11, y + 9 + (k % 3) * 4, z + Math.cos(a) * 11, P.length ? P[k % P.length].brand.color : C.rose, k * 0.28); } for (const p of P) if (p.mode === 'foot' && Math.hypot(p.x - x, p.z - z) < 30 && Math.abs(p.y - y) < 20) { if (p.grounded && p.dance < 0) { p.emote = 'cheer'; p.emoteT = 2; } g.hearts(p); g.rumble(p, 0.4, 0.7, 350); } }
  /** somebody has come to a tier. The moon is the grand prize: it always throws a party */
  arrive(p, k) { p.skyDoor = [...this.roads.doors].find((d) => d.tier === k && Math.hypot(d.x - p.x, d.z - p.z) < 4) || null; const now = this.t; if (k === 7 && !(now - (this.been.moon ?? -1e9) < 60)) { this.been.moon = now; const t = T.moon; this.party(t.x, t.y, t.z, true); } }

  // ------------------------------------------------------------ every frame
  update(dt) {
    this.t += dt; const g = this.g, B = g.gfx.bones, night = g.env?.night || 0; this.high = g.players.some((p) => p.y > HIGH);
    this.roads.update(dt); this.lift.update(dt); this.whale.update(dt); this.boat.update(dt);
    tint(B, AIR, 0.5 + night * 0.5); bone(B, AIR, 0, this.lift.x, this.lift.y, this.lift.z, this.lift.yaw, this.lift.roll, 1, this.lift.pitch);
    for (const [k, [x, y, z]] of DRIFT.entries()) { const a = this.t * 0.02 + k * 2; bone(B, AIR, k + 1, x + Math.sin(a) * 14, y + Math.sin(this.t * 0.21 + k) * 3, z + Math.cos(a) * 14, k + this.t * 0.05, Math.sin(this.t * 0.6 + k) * 0.03); }
    if (!this.high) return;
    this.roads.sparkle(dt); if (this.on('village')) this.flock(dt); if (this.on('falls')) this.sing(dt); if (this.on('garden')) this.garden(dt); if (this.on('pinwheel')) this.wind(dt); if (this.on('stars')) this.planets(dt); if (this.on('moon')) this.moon(dt);
    tint(B, TURN, 0.55 + night * 0.45); tint(B, BUD_ROW, 0.6 + night * 0.4); this.spray(dt); if (this.shower > 0) this.shoot(dt);
  }
  offer(p, put) {
    this.lift.offer(p, put); if (p.y < HIGH) return; this.whale.offer(p, put); this.boat.offer(p, put); this.roads.offer(p, put);
    if (Math.abs(p.y - T.orchard.y) < 6) for (const [x, z, s] of FRUIT_TREES) { const [X, Z] = local(T.orchard, x, z); put(X, T.orchard.y, Z, 3.4, { icon: '🍐', text: 'Shake the tree', go: () => this.shake(p, X, Z, s) }); }
    if (Math.abs(p.y - T.stars.y) < 6) { const [X, Z] = local(T.stars, SCOPE.x, SCOPE.z); put(X, T.stars.y + 0.4, Z, 4.6, { icon: '🔭', text: 'Wish on the stars', go: () => { this.shower = 7; this.chime([0, 7, 12, 19, 24], 0.12); g_cheer(p); } }); }
    if (Math.abs(p.y - T.moon.y) < 6) { const r = this.rabbit; put(r.x, r.y, r.z, 2.8, { icon: '🐰', text: 'High five', go: () => { r.hop = 1; this.g.hearts(p); g_cheer(p); this.chime([12, 16, 19], 0.07); } }); this.swing.offer(p, put); }
    if (Math.abs(p.y - T.village.y) < 4) for (const l of this.lambs) put(l.x, T.village.y, l.z, 2, { icon: '🐑', text: 'Cuddle', go: () => { l.hop = 1; l.nod = 2; this.g.hearts(p); this.note(620, 0.25, 0.06, 'triangle'); this.note(560, 0.3, 0.06, 'triangle', 0.22); } });
  }

  // ------------------------------------------------------------ Cotton Hollow: cloud lambs
  flock(dt) {
    const g = this.g, B = g.gfx.bones, y = T.village.y, [cx, cz] = local(T.village, -41, 0), beat = g.sound.beat();
    for (const [k, l] of this.lambs.entries()) {
      let pal = null, d = 6; for (const p of g.players) { const q = Math.hypot(p.x - l.x, p.z - l.z); if (p.mode === 'foot' && q < d && Math.abs(p.y - y) < 2) { d = q; pal = p; } }
      if (pal) { const a = Math.atan2(l.x - pal.x, l.z - pal.z) + 0.3 * Math.sin(k); l.gx = pal.x + Math.sin(a) * 1.7; l.gz = pal.z + Math.cos(a) * 1.7; l.t = 1; } else if ((l.t -= dt) < 0) { l.t = 2 + Math.random() * 5; const a = Math.random() * TAU, q = Math.random() * 6; l.gx = cx + Math.sin(a) * q; l.gz = cz + Math.cos(a) * q; }
      const ex = l.gx - cx, ez = l.gz - cz, e = Math.hypot(ex, ez); if (e > 7.2) { l.gx = cx + ex / e * 7.2; l.gz = cz + ez / e * 7.2; } // they never leave their cloud
      const dx = l.gx - l.x, dz = l.gz - l.z, q = Math.hypot(dx, dz), go = q > 0.25, party = pal && pal.dance >= 0; if (go) { l.yaw = dampAngle(l.yaw, Math.atan2(dx, dz), 5, dt); const s = Math.min(q, 2.1 * dt); l.x += dx / q * s; l.z += dz / q * s; } else if (pal) l.yaw = dampAngle(l.yaw, Math.atan2(pal.x - l.x, pal.z - l.z), 5, dt);
      l.hop = Math.max(0, l.hop - dt * 1.2); l.nod = Math.max(0, l.nod - dt); const h = party ? Math.abs(Math.sin(beat * Math.PI + k)) * 0.4 : go ? Math.abs(Math.sin(this.t * 7 + k * 2)) * 0.16 : Math.sin(l.hop * Math.PI) * 0.8, s = 1.25, graze = !pal && !go ? 0.5 + 0.35 * Math.sin(this.t * 0.6 + k) : 0;
      bone(B, AIR, 6 + k, l.x, y + h, l.z, l.yaw, go ? Math.sin(this.t * 7 + k * 2) * 0.06 : 0, s); bone(B, AIR, 11 + k, l.x + Math.sin(l.yaw) * 0.5 * s, y + h + (0.86 - graze * 0.5) * s, l.z + Math.cos(l.yaw) * 0.5 * s, l.yaw + Math.sin(this.t * 0.8 + k) * 0.25, l.nod ? Math.sin(this.t * 9) * 0.2 : 0, s, graze * 0.8);
    }
  }
  // ------------------------------------------------------------ Neverfall: crystals that sing
  sing() {
    const g = this.g; for (const [k, c] of this.chimes.entries()) {
      const p = g.players.find((q) => q.mode === 'foot' && Math.abs(q.y - T.falls.y) < 3 && Math.hypot(q.x - c.x, q.z - c.z) < 1.5); if (!p) { c.by = null; continue; } if (c.by) continue; c.by = p; c.lit = this.t;
      this.note(hz(PENTA[k] + 12), 1.6, 0.14, 'sine'); this.note(hz(PENTA[k] + 24), 0.9, 0.05, 'triangle'); g.rumble(p, 0.05, 0.35, 90); for (let q = 0; q < 12; q++) { const a = q / 12 * TAU; g.gfx.spawn(c.x, T.falls.y + 1.6, c.z, Math.sin(a) * 1.8, 1.8 + Math.random(), Math.cos(a) * 1.8, { size: 0.34, col: q & 1 ? RAIN[k] : C.white, life: 1.4, shape: q % 3 ? 4 : 6, add: 0.8 }); }
      if (this.chimes.every((q) => this.t - q.lit < 40)) { for (const q of this.chimes) q.lit = -1e9; this.party(T.falls.x, T.falls.y, T.falls.z); }
    }
  }
  /** mist at the lip of the falls, and drops all the way down */
  spray(dt) {
    if (!this.on('falls')) return; const g = this.g, t = T.falls; for (const [x, z, w] of [[25.8, 0, 4], [-25.8, 0, 4], [0, -24.6, 2.6]]) if (Math.random() < dt * 16) { const s = (Math.random() - 0.5) * w, [X, Z] = local(t, x ? x : s, x ? s : z), deep = Math.random() < 0.6; g.gfx.spawn(X, t.y + (deep ? -4 - Math.random() * 40 : 0.3), Z, 0, deep ? -5 : 0.8, 0, { size: deep ? 0.8 : 1.3, col: mix(C.sky, C.white, 0.75), life: 2.2, shape: 15, g: deep ? 3 : 0, add: 0.15 }); }
  }
  // ------------------------------------------------------------ the orchard
  shake(p, x, z, s) { const g = this.g; g.fx('pop', p); this.chime([4, 7, 9, 12, 16], 0.07); g.rumble(p, 0.4, 0.4, 220); p.emote = 'cheer'; p.emoteT = 1; for (let k = 0; k < 26; k++) { const a = Math.random() * TAU, r = (1 + Math.random() * 2) * s; g.gfx.spawn(x + Math.sin(a) * r, T.orchard.y + 4.6 * s, z + Math.cos(a) * r, Math.sin(a) * 0.8, 0.6, Math.cos(a) * 0.8, { size: k % 3 ? 0.55 : 0.3, col: k % 3 ? [C.gold, C.peach, C.butter][k % 3] : C.mint, life: 1.5, shape: k % 3 ? 1 : 3, g: 5.5, spin: 3, add: 0.15, delay: Math.random() * 0.5 }); } }
  // ------------------------------------------------------------ the garden: a touch opens a bud; all twelve open the Moonflower
  garden(dt) {
    const g = this.g, B = g.gfx.bones, y = T.garden.y, big = this.moonflower; let n = 0;
    for (const [k, b] of this.buds.entries()) {
      if (!b.open) for (const p of g.players) if (p.mode === 'foot' && Math.abs(p.y - b.y) < 2 && Math.hypot(p.x - b.x, p.z - b.z) < 1.8) { b.open = true; b.v = 5; this.note(hz(PENTA[k % 6] + 12 * (k > 5 ? 1 : 0) + 7), 0.9, 0.12, 'triangle'); g.fx('pop', p); g.rumble(p, 0.1, 0.5, 110); g.burst(b.x, b.y + 1.2, b.z, p.brand.color, 20, 3); break; }
      const h = Math.min(dt, 0.033); b.v += ((b.open ? 1 : 0) - b.s) * 90 * h - b.v * 9 * h; b.s = clamp(b.s + b.v * h, 0, 1.3); if (b.open) n++; const near = this.near(b.x, b.y, b.z, 5) ? 0.12 : 0.05, w = Math.sin(this.t * 2 + k) * near;
      bone(B, BUD_ROW, k, b.x, b.y, b.z, k, w, Math.max(0.001, (1 - b.s) * 1.5)); bone(B, BUD_ROW, 12 + k, b.x, b.y, b.z, k + this.t * 0.1, w * 0.6, Math.max(0.001, b.s * 1.45));
    }
    if (n === 12 && !big.open) { big.open = true; big.t = 0; const [x, z] = local(T.garden, MOONFLOWER.x, MOONFLOWER.z); this.party(x, y, z, true); }
    if (big.open && ((big.t += dt) > BUD_STAY)) { big.open = false; for (const b of this.buds) b.open = false; } // and to bed again, ready for the next child
    const h = Math.min(dt, 0.033); big.v += ((big.open ? 1 : 0) - big.s) * 30 * h - big.v * 5 * h; big.s = clamp(big.s + big.v * h, 0, 1.2); const [x, z] = local(T.garden, MOONFLOWER.x, MOONFLOWER.z), top = y + MOONFLOWER.y + 6.1;
    bone(B, BUD_ROW, 24, x, top, z, 0, Math.sin(this.t) * 0.03, Math.max(0.001, 1 - big.s)); bone(B, BUD_ROW, 25, x, top, z, this.t * 0.08, Math.sin(this.t) * 0.03, Math.max(0.001, big.s));
    if (Math.random() < dt * (3 + n)) { const a = Math.random() * TAU, q = Math.random() * 18; g.gfx.spawn(T.garden.x + Math.sin(a) * q, y + 1 + Math.random() * 5, T.garden.z + Math.cos(a) * q, Math.random() - 0.5, 0.4, Math.random() - 0.5, { size: 0.3, col: RAIN[Math.floor(Math.random() * 6)], life: 4, shape: big.open ? 4 : 3, spin: 2, add: big.open ? 0.9 : 0.2 }); }
  }
  // ------------------------------------------------------------ Pinwheel Rise: dancing makes the wind blow
  wind(dt) {
    const g = this.g, B = g.gfx.bones, t = T.pinwheel, dancers = g.players.filter((p) => p.dance >= 0 && Math.abs(p.y - t.y) < 8 && Math.hypot(p.x - t.x, p.z - t.z) < 26).length; this.spin = damp(this.spin, dancers ? 1.6 + dancers * 0.6 : 0.5, 1, dt); this.mill += this.spin * dt;
    const [mx, mz] = local(t, MILL.x, MILL.z + 4); bone(B, TURN, 0, mx, t.y + MILL.h, mz, t.ry, this.mill);
    for (const [k, [x, z, h]] of PINWHEELS.entries()) { let near = 1; for (const p of g.players) { const [X, Z] = local(t, x, z); if (Math.abs(p.y - t.y) < 6 && Math.hypot(p.x - X, p.z - Z) < 4) near = 5; } this.pin[k] += (this.spin * (1.6 + k * 0.3) * near) * dt; const [X, Z] = local(t, x, z + 0.3); bone(B, TURN, k + 1, X, t.y + h, Z, t.ry, this.pin[k]); }
    for (let k = 0; k < 3; k++) { const a = this.t * 0.16 + k * 2.1, [X, Z] = local(t, Math.sin(a) * 15, Math.cos(a) * 11 + 2); bone(B, TURN, 5 + k, X, t.y + 17 + k * 2.5 + Math.sin(this.t * 0.9 + k) * 1.5, Z, t.ry + Math.sin(this.t * 0.5 + k) * 0.5, Math.sin(this.t * 1.3 + k * 2) * 0.35, 1.5, -0.35); }
  }
  // ------------------------------------------------------------ Stargazer Dome
  planets() {
    const B = this.g.gfx.bones, t = T.stars, [x, z] = local(t, ORRERY.x, ORRERY.z), y = t.y + 4.6, fast = this.shower > 0 ? 2.6 : 1; this.orb = (this.orb || 0) + fast * 0.016; const o = this.orb;
    bone(B, TURN, 10, x, y, z, t.ry + o * 0.2, o * 0.3, 1.05); bone(B, TURN, 16, x, y, z, 0, 0.12, 1); for (const [k, [r, , v]] of PLANETS.entries()) { const a = o * v + k * 1.9; bone(B, TURN, 11 + k, x + Math.cos(a) * r, y - 0.02 * k + Math.cos(a) * r * Math.sin(0.12), z + Math.sin(a) * r, o + k, 0.3); }
  }
  shoot(dt) {
    this.shower -= dt; const g = this.g, t = T.stars; if (Math.random() > dt * 9) return; const a = Math.random() * TAU, q = 20 + Math.random() * 40, x = t.x + Math.sin(a) * q, z = t.z + Math.cos(a) * q, y = t.y + 22 + Math.random() * 16, vx = -30 - Math.random() * 14, vz = 14, col = RAIN[Math.floor(Math.random() * 6)];
    for (let k = 0; k < 16; k++) g.gfx.spawn(x, y, z, vx, -11, vz, { size: k ? 1.1 * (1 - k / 18) : 2, col: k ? mix(col, C.white, 0.4) : C.white, life: 1.7, shape: k ? 0 : 1, add: 1, delay: k * 0.022, spin: 2 }); this.note(hz(24 + PENTA[Math.floor(Math.random() * 6)]), 0.8, 0.05);
  }
  // ------------------------------------------------------------ the Moon Perch
  moon(dt) {
    const g = this.g, B = g.gfx.bones, r = this.rabbit, t = this.t; let near = null, d = 12; for (const p of g.players) { const q = Math.hypot(p.x - r.x, p.z - r.z); if (q < d && Math.abs(p.y - r.y) < 6) { d = q; near = p; } }
    if (near) r.yaw = dampAngle(r.yaw, Math.atan2(near.x - r.x, near.z - r.z), 4, dt); r.hop = Math.max(0, r.hop - dt * 1.4); const party = near && near.dance >= 0, h = party ? Math.abs(Math.sin(g.sound.beat() * Math.PI)) * 0.5 : Math.sin(r.hop * Math.PI) * 1.2, s = 1.35, c = Math.cos(r.yaw), n = Math.sin(r.yaw), y = r.y + h, wave = near ? Math.sin(t * 8) * 0.35 : 0;
    const put = (b, x, up, z, roll = 0, pitch = 0) => bone(B, TURN, 20 + b, r.x + (x * c + z * n) * s, y + up * s, r.z + (-x * n + z * c) * s, r.yaw, roll, s, pitch); const nod = Math.sin(t * 1.4) * 0.06, flop = Math.sin(t * 2.1) * 0.07;
    put(0, 0, 0, 0); put(1, 0, 1.08, 0.02, nod); put(2, 0.17, 1.66, 0, -0.16 + flop - nod, -0.1); put(3, -0.17, 1.66, 0, 0.16 + flop + nod, -0.1); put(4, 0.36, 0.92, 0.12, near ? 2.5 + wave : 0.15); put(5, -0.36, 0.92, 0.12, party ? -2.5 - wave : -0.15); this.swing.update(dt);
    if (Math.random() < dt * 5) { const a = Math.random() * TAU, q = Math.random() * 22; g.gfx.spawn(T.moon.x + Math.sin(a) * q, T.moon.y + Math.random() * 14, T.moon.z + Math.cos(a) * q, 0, 0.3, 0, { size: 0.4, col: Math.random() < 0.5 ? C.butter : C.white, life: 3, shape: 4, add: 1 }); }
  }

  // ------------------------------------------------------------ hand it to the renderer
  draw(D, blob) {
    const L = this.lift, far = 420, one = (mesh, row, x, y, z, r, near = 40, f = far) => D.push({ mesh, low: mesh + 'L', rows: [row], spots: [[x, y, z]], r, near, far: f });
    one('skyballoon0', AIR, L.x, L.y + 7, L.z, 9.5, 46); const B = this.g.gfx.bones; for (let k = 1; k <= DRIFT.length; k++) { const o = AIR * ROW_W * 4 + (BONE0 + k * 3) * 4; one('skyballoon' + k, AIR, B[o + 3], B[o + 7] + 7, B[o + 11], 9.5, 40, 520); }
    blob(L.x, L.y + 0.05, L.z, 1.7, 0.5); if (!this.high) return; const tier = (id, a, b, up) => { const t = T[id], [x, z] = local(t, a, b); return [x, t.y + up, z]; };
    const w = this.whale, c = w.calf; one('skywhale', WHALE_ROW, w.x, w.y, w.z, 16, 60); one('skywhale', WHALE_ROW + 1, c.x, c.y, c.z, 5, 24, 260); one('skyboat', BOAT_ROW, this.boat.x, this.boat.y + 3, this.boat.z, 10, 48);
    if (this.on('village')) { one('skylambs', AIR, ...tier('village', -41, 0, 0.8), 9, 26, 160); for (const l of this.lambs) blob(l.x, T.village.y + 0.1, l.z, 0.55, 0.45); }
    if (this.on('garden')) one('skybuds', BUD_ROW, ...tier('garden', 0, 0, 4), 17, 44, 260); if (this.on('pinwheel')) one('skysails', TURN, ...tier('pinwheel', 0, -2, 12), 26, 60, 360); if (this.on('stars')) one('skyorrery', TURN, ...tier('stars', ORRERY.x, ORRERY.z, 4.6), 6.5, 34, 260);
    if (this.on('moon')) { one('skyrabbit', TURN, ...tier('moon', 2, -5, 14), 22, 46, 300); blob(this.rabbit.x, T.moon.y + 0.1, this.rabbit.z, 0.75, 0.5); }
  }
}
const g_cheer = (p) => { p.emote = 'cheer'; p.emoteT = 1.6; p.dance = -1; };

/** a golden bench on two strings of stars, hung from the horn of the moon. Room for five */
class Swing {
  constructor(sky) { this.sky = sky; this.g = sky.g; const [x, z] = local(T.moon, SWING.x, SWING.z); Object.assign(this, { x, z, y: T.moon.y + SWING.top, l: SWING.top - SWING.seat, a: 0, amp: 0.02, ph: 0 }); }
  get riders() { return this.g.players.filter((p) => p.host === this); }
  offer(p, put) { if (this.riders.length < SEATS.length) put(this.x, T.moon.y, this.z, 4.2, { icon: '🌟', text: 'Swing on the moon', go: () => { const k = SEATS.findIndex((_, i) => !this.riders.some((q) => q.skySeat === i)); if (k >= 0 && getOn(this.g, p, this, { cam: [10, 2.2, -0.12] })) { p.skySeat = k; this.sky.chime([7, 11, 14], 0.09); this.carry(p); } } }); }
  update(dt) { const n = this.riders.length; this.amp = damp(this.amp, n ? 0.17 : 0.025, 0.5, dt); this.ph += dt * 0.95; this.a = Math.sin(this.ph) * this.amp; bone(this.g.gfx.bones, TURN, 26, this.x, this.y, this.z, T.moon.ry, 0, 1, this.a); }
  carry(p) { const o = SEATS[p.skySeat] * 0.92, ry = T.moon.ry, y = -this.l + 0.92, f = y * Math.sin(this.a) * 1, u = y * Math.cos(this.a); p.x = this.x + o * Math.cos(ry) + f * Math.sin(ry); p.z = this.z - o * Math.sin(ry) + f * Math.cos(ry); p.y = this.y + u; p.yaw = ry; p.speed = 0; }
  unride(p) { const ry = T.moon.ry; getOff(this.g, p, p.x + Math.sin(ry) * 1.2, Math.max(T.moon.y + 0.3, p.y - 0.6), p.z + Math.cos(ry) * 1.2); }
}

