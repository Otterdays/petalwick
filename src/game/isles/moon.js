// Moonpetal Isle: what happens on it. Nothing here can be failed or broken, and nothing is saved.
//  * The orrery: push the planets round; two children together call a comet.
//  * The telescope: from the balcony it turns where you look and finds something in the sky.
//  * Giant moonflowers open when a child comes near. Climb their leaves to the middle.
//  * Seven singing crystals: play them together and they answer each other.
//  * The moon pool is light and floaty: hop from moon to moon.
//  * Hang a star lantern on the willow; a constellation grows in everybody's colours.
//  * The moon boat (moon-boat.js) carries five children round the isle.
import { damp, dampAngle, wrapPi, TAU } from '../../core/math.js';
import { C, mix } from '../../brand.js';
import { Rig } from '../../actors/rig.js';
import isle from '../../world/isles/moon-land.js';
import { OBS, POOL, MOONS, MOON_R, CHOIR, choirAt, FLOWERS, WILLOW, hookAt, CAVE } from '../../world/isles/moon-sites.js';
import { CHOIR_COL, PETALS } from '../../world/isles/moon-kit.js';
import { MoonBoat } from './moon-boat.js';
import { PLANETS, DROP, buildSky, skySkeleton, petalSites, petalSkeleton, buildPetals, singerSkeleton, buildSingers, buildLanterns, buildBoat } from './moon-meshes.js';

export const ROWS = [110, 111, 112, 113]; // bone rows of this isle

const GRAV = 22;                       // the pull of the world (as in player.js)
const FLOATY = 0.6;                    // how much of it the moon pool takes away
const PENTA = [0, 2, 4, 7, 9, 12, 14]; // the choir's notes: any mash sounds sweet
const hz = (semi) => 293.66 * Math.pow(2, semi / 12);
const FAR = 420;                       // the dome is seen from the causeway
/** ten points of a crescent moon, for the constellation: [across, up] */
const CRESCENT = [[1.8, 4.6], [-1.3, 3.8], [-3.3, 1.8], [-3.7, -0.7], [-2.3, -3], [0.2, -4.1], [2.9, -3.3], [0.1, -2.1], [-1.2, -0.1], [-0.6, 2.3]];
const at = (cx, cz, a, r) => [cx + Math.sin(a) * r, cz + Math.cos(a) * r];

export class Moon {
  constructor(game) {
    this.g = game; this.t = 0;
    const W = game.world, h = (x, z) => W.height(isle.x + x, isle.z + z);
    // --- the observatory
    this.hill = h(OBS.x, OBS.z); this.floor = this.hill + OBS.floor; this.balcony = this.hill + OBS.balcony;
    this.ox = isle.x + OBS.x; this.oz = isle.z + OBS.z;
    this.sky = new Rig(skySkeleton(), ROWS[0]);
    this.angle = PLANETS.map((_, k) => k * 1.9); this.spin = 0; this.spinners = new Map(); this.spinTint = C.butter; this.danced = -99;
    this.domeYaw = 0; this.domeGoal = 0; this.pitch = 0.55; this.pitchGoal = 0.55; this.watch = 0; this.found = null; this.finds = 0;
    // --- moonflowers
    this.ground = FLOWERS.map(([x, z]) => h(x, z));
    this.petals = petalSites(this.ground);
    this.flower = new Rig(petalSkeleton(this.petals), ROWS[1]);
    this.open = FLOWERS.map(() => 0); this.wasOpen = FLOWERS.map(() => false);
    // --- the choir, and the willow's lanterns, which share its row
    this.willowY = h(WILLOW.x, WILLOW.z);
    this.hooks = Array.from({ length: WILLOW.hooks }, (_, k) => { const [x, z] = hookAt(k); return [x, this.willowY + WILLOW.hy, z]; });
    this.choirY = h(CHOIR.x, CHOIR.z) + 0.34;
    this.crystals = Array.from({ length: CHOIR.n }, (_, k) => { const [x, z] = choirAt(k); return [x, this.choirY, z]; });
    this.singers = new Rig(singerSkeleton(this.crystals, this.hooks), ROWS[2]);
    this.ring = this.crystals.map(() => 0); this.heard = new Map(); this.queue = []; this.last = null; this.choruses = 0;
    this.hung = Array(WILLOW.hooks).fill(null); this.count = 0; this.lit = 0; this.dirtyLanterns = false; this.hasLanterns = false;
    // --- the boat
    this.boat = new MoonBoat(game, ROWS[3]);
    // --- the pool
    this.moons = MOONS.map(([dx, dz, top]) => [isle.x + POOL.x + dx, top, isle.z + POOL.z + dz]);
    this.busy = false; this.near = false; this.G = null; this.sparkle = 0;
  }
  build(G) {
    this.G = G;
    for (const [name, f] of [['moonsky', buildSky], ['moonpetals', (d) => buildPetals(this.petals, d)], ['moonsing', (d) => buildSingers(this.crystals, d)], ['moonboat', buildBoat]]) { G.setMesh(name, f(0)); G.setMesh(name + 'L', f(1)); }
    this.mesh();
  }
  /** the lanterns' mesh is remade whenever one is hung: whose colour it is lives in the vertices */
  mesh() {
    this.dirtyLanterns = false; this.hasLanterns = this.hung.some(Boolean);
    if (!this.G || !this.hasLanterns) return;
    this.G.setMesh('moonlant', buildLanterns(this.hooks, this.hung, CHOIR.n * 2, 0)); this.G.setMesh('moonlantL', buildLanterns(this.hooks, this.hung, CHOIR.n * 2, 1));
  }
  anyNear(x, z, r) { return this.g.players.some((p) => Math.hypot(p.x - x, p.z - z) < r); }
  note(f, len, vol, type = 'sine', delay = 0) { this.g.acts.note(f, len, vol, type, delay); }
  sparks(x, y, z, col, n, v = 1.5, shape = 4) {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + Math.random();
      this.g.gfx.spawn(x, y, z, Math.cos(a) * v * (0.4 + Math.random()), 0.5 + Math.random() * v, Math.sin(a) * v * (0.4 + Math.random()),
        { size: 0.18 + Math.random() * 0.16, col: mix(col, C.white, Math.random() * 0.5), life: 0.9 + Math.random() * 0.7, shape: k % 3 ? shape : 0, g: 1.2, spin: 3, add: 0.7 });
    }
  }

  update(dt, near) {
    this.t += dt; this.near = near;
    const g = this.g, players = g.players;
    // the dome and the boat are seen from far away, so the isle counts as busy from further off than it works
    this.busy = !players.length || players.some((p) => Math.hypot(p.x - isle.x, p.z - isle.z) < FAR);
    this.boat.update(dt, near);
    this.float(dt);
    this.orrery(dt); this.telescope(dt);
    this.sky.tint[3] = 0.3 + (g.env?.night || 0) * 0.7;
    this.sky.write(g.gfx.bones, this.ox, this.hill, this.oz, OBS.ry);
    this.flowers(dt); this.willow(dt); this.choir(dt);
    if (near) this.ambient(dt);
  }

  // ------------------------------------------------------------ orrery
  /** where planet k is now, in the world */
  planet(k, out = [0, 0, 0]) {
    const P = PLANETS[k], a = this.angle[k] + OBS.ry;
    out[0] = this.ox + Math.sin(a) * P.R; out[1] = this.floor + P.h - DROP; out[2] = this.oz + Math.cos(a) * P.R;
    return out;
  }
  spinPlanets(p) {
    this.spin = Math.min(1, this.spin + 0.5); this.spinTint = p.brand.color; this.spinners.set(p.slot, this.t);
    [0, 4, 7, 12, 16].forEach((n, k) => this.note(hz(n + PENTA[p.slot % 7]), 0.8, 0.08, 'triangle', k * 0.09));
    this.g.rumble(p, 0.15, 0.4, 120); this.g.fx('whoosh', p);
    p.emote = 'cheer'; p.emoteT = 1.2;
    this.sparks(this.ox, this.floor + 6.1, this.oz, p.brand.color, 18, 3);
    const together = [...this.spinners.values()].filter((t) => this.t - t < 6).length;
    if (together >= 2 && this.t - this.danced > 14) { this.danced = this.t; this.g.acts.party(this.ox, this.balcony + 9, this.oz); }
  }
  orrery(dt) {
    const R = this.sky;
    this.spin = damp(this.spin, 0, 0.3, dt);
    PLANETS.forEach((P, k) => {
      this.angle[k] = (this.angle[k] + (P.w * 0.55 + this.spin * (1.1 + P.w * 5)) * dt) % TAU;
      R.ry[4 + k] = this.angle[k]; R.ry[9 + k] = this.t * (0.7 + k * 0.2) + this.spin * this.t * 0.1;
      if (this.near && this.spin > 0.12 && Math.random() < dt * 22 * this.spin) {
        const [x, y, z] = this.planet(k);
        this.g.gfx.spawn(x, y, z, 0, 0.1, 0, { size: 0.34, col: mix(this.spinTint, PLANETS[k].col, 0.45), life: 1.3, shape: k & 1 ? 4 : 0, add: 0.85 });
      }
    });
    R.ry[14] = this.t * 1.6; R.ry[3] = this.t * 0.3; R.sc[3] = 1 + Math.sin(this.t * 1.5) * 0.03 + this.spin * 0.14;
    // the comet that two children call, twice round the orrery
    const c = this.t - this.danced;
    if (this.near && c < 5) {
      const a = c * 3.4, r = 6.6;
      this.g.gfx.spawn(this.ox + Math.sin(a) * r, this.floor + 4.4 + Math.sin(c * 2) * 1.6, this.oz + Math.cos(a) * r, 0, -0.1, 0, { size: 0.8, col: mix(C.butter, C.white, 0.5), life: 1.1, shape: 4, add: 1 });
    }
  }

  // ------------------------------------------------------------ the telescope
  look(p) {
    const a = Math.atan2(p.x - this.ox, p.z - this.oz), rel = wrapPi(a - OBS.ry);
    this.domeGoal = rel; this.pitchGoal = 0.35 + Math.random() * 0.4; this.watch = 14;
    const kind = this.finds++ % 4;
    this.found = { kind, x: this.ox + Math.sin(a) * 40, y: this.balcony + 12, z: this.oz + Math.cos(a) * 40, a, t: 0, next: 0, col: p.brand.color };
    p.yaw = p.moveYaw = a; p.telescopeRest = 4;
    p.cam.yaw = a; p.cam.manual = 3.6; p.cam.lift = 0.45;
    [0, 7, 12, 19, 24].forEach((n, k) => this.note(hz(n), 1.2, 0.07, 'sine', 0.3 + k * 0.14));
    this.g.fx('open', p); this.g.rumble(p, 0.1, 0.3, 90);
  }
  telescope(dt) {
    const R = this.sky;
    if (this.watch > 0) this.watch -= dt; else { this.domeGoal = Math.sin(this.t * 0.055) * 1.1; this.pitchGoal = 0.55 + Math.sin(this.t * 0.11) * 0.2; }
    this.domeYaw = dampAngle(this.domeYaw, this.domeGoal, 1.1, dt); this.pitch = damp(this.pitch, this.pitchGoal, 1.4, dt);
    R.ry[1] = this.domeYaw; R.rx[2] = -this.pitch;
    for (const p of this.g.players) if (p.telescopeRest > 0) p.telescopeRest -= dt;
    const f = this.found; if (!f) return;
    f.t += dt; f.next -= dt;
    if (f.t > 4.5) { this.found = null; return; }
    if (f.next > 0) return;
    f.next = 0.42;
    const rx = Math.cos(f.a), rz = -Math.sin(f.a); // across the view
    const put = (u, v, size, col, shape = 4, vx = 0, vy = 0, life = 0.9) => this.g.gfx.spawn(f.x + rx * u, f.y + v, f.z + rz * u, rx * vx, vy, rz * vx, { size, col, life, shape, add: 0.8 });
    const soft = mix(f.col, C.white, 0.45);
    if (f.kind === 0) { // a ringed planet
      put(0, 0, 8, f.col, 0); put(-0.6, 0.6, 4.5, soft, 0);
      for (let k = 0; k < 22; k++) { const t = (k / 22) * TAU + f.t * 0.6; put(Math.cos(t) * 6.4, Math.sin(t) * 1.7 + Math.cos(t) * 1.3, 0.9, k & 1 ? C.butter : soft, 0); }
    } else if (f.kind === 1) { // a comet sailing by
      const u = -9 + f.t * 4;
      put(u, Math.sin(u * 0.2) * 1.5, 3.4, C.white, 4, 4);
      for (let k = 1; k < 10; k++) put(u - k * 0.9, Math.sin((u - k * 0.9) * 0.2) * 1.5, 2.6 - k * 0.2, k & 1 ? f.col : C.sky, 0, 2);
    } else if (f.kind === 2) { // a heart of stars
      for (let k = 0; k < 20; k++) { const t = (k / 20) * TAU, hx = Math.sin(t) ** 3 * 5.5, hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.34; put(hx, hy, k % 4 ? 1.1 : 1.9, k & 1 ? f.col : soft); }
    } else { // a whole nursery of little stars
      for (let k = 0; k < 16; k++) { const a = k * 2.4, r = Math.sqrt(k) * 1.6; put(Math.cos(a) * r, Math.sin(a) * r * 0.7, 0.8 + Math.random() * 1.5, [f.col, C.butter, C.white, C.lilac, C.sky][k % 5], k % 3 ? 4 : 1); }
    }
  }

  // ------------------------------------------------------------ moonflowers
  flowers(dt) {
    const g = this.g, R = this.flower;
    FLOWERS.forEach(([x, z], n) => {
      const wx = isle.x + x, wz = isle.z + z, want = this.anyNear(wx, wz, 13);
      if (want && !this.wasOpen[n]) {
        [0, 4, 9, 12].forEach((s, k) => this.note(hz(s + n * 2), 1.4, 0.05, 'triangle', k * 0.16));
        this.sparks(wx, this.ground[n] + FLOWERS[n][2] + 0.6, wz, PETALS[n], 14, 2);
      }
      this.wasOpen[n] = want;
      this.open[n] = damp(this.open[n], want ? 1 : 0, want ? 1.6 : 0.8, dt);
    });
    this.petals.forEach((s, b) => {
      const o = this.open[s.flower], e = o * o * (3 - 2 * o), door = s.k === 0;
      const shut = -1.85, wide = door ? 0.2 : -0.42;
      R.ry[b] = s.a; R.rx[b] = shut + (wide - shut) * e + Math.sin(this.t * 1.1 + b * 1.3) * 0.025 * e; R.sc[b] = 0.72 + 0.28 * e;
    });
    R.tint[0] = R.tint[1] = R.tint[2] = 1; R.tint[3] = (g.env?.night || 0) * 0.55;
    R.write(g.gfx.bones, isle.x, 0, isle.z, 0);
  }

  // ------------------------------------------------------------ the singing crystals
  crystalAt(k) { const [x, y, z] = this.crystals[k]; return [isle.x + x, y, isle.z + z]; }
  sing(k, p, soft = false) {
    const [x, y, z] = this.crystalAt(k), col = CHOIR_COL[k], f = hz(PENTA[k]);
    this.note(f, soft ? 1.1 : 1.7, soft ? 0.06 : 0.15, 'sine'); this.note(f * 2, 0.7, soft ? 0.012 : 0.035, 'triangle'); this.note(f * 3, 0.3, soft ? 0 : 0.012);
    this.ring[k] = soft ? Math.max(this.ring[k], 0.7) : 1;
    for (let i = 0; i < (soft ? 3 : 8); i++) this.g.gfx.spawn(x + (Math.random() - 0.5) * 0.9, y + 2.4 + Math.random(), z + (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.5, 0.9 + Math.random(), (Math.random() - 0.5) * 0.5,
      { size: 0.32, col: mix(col, C.white, 0.2), life: 1.5, shape: i % 3 === 0 ? 6 : 4, add: 0.7, spin: 1 });
    this.g.gfx.spawn(x, y + 1.6, z, 0, 0.2, 0, { size: soft ? 2.4 : 3.6, col, life: 0.6, shape: 0, add: 0.8 });
    if (!p) return;
    this.g.rumble(p, 0, 0.25, 60);
    this.heard.set(k, this.t);
    const prev = this.last; this.last = { k, slot: p.slot, t: this.t };
    if (prev && prev.slot !== p.slot && prev.k !== k && this.t - prev.t < 2.2) this.duet(prev.k, k);
    this.queue.push({ t: this.t + 1.15, k: (k + 3) % CHOIR.n }); // the one across the ring answers, softly
    let all = 0; for (const t of this.heard.values()) if (this.t - t < 30) all++;
    if (all >= CHOIR.n) { this.heard.clear(); this.choruses++; this.g.acts.party(isle.x + CHOIR.x, this.choirY - 0.3, isle.z + CHOIR.z); this.queue.push(...Array.from({ length: CHOIR.n }, (_, i) => ({ t: this.t + 0.3 + i * 0.16, k: i }))); }
  }
  /** two children together: the crystals between them ripple, and a ribbon of light joins the two */
  duet(a, b) {
    const n = CHOIR.n, fwd = (b - a + n) % n, step = fwd <= n / 2 ? 1 : -1, len = Math.min(fwd, n - fwd);
    for (let i = 1; i < len; i++) this.queue.push({ t: this.t + i * 0.13, k: (a + step * i + n) % n });
    const p = this.crystalAt(a), q = this.crystalAt(b);
    for (let i = 0; i <= 18; i++) {
      const u = i / 18;
      this.g.gfx.spawn(p[0] + (q[0] - p[0]) * u, p[1] + 2.6 + Math.sin(u * Math.PI) * 2, p[2] + (q[2] - p[2]) * u, 0, 0.15, 0,
        { size: 0.45, col: mix(CHOIR_COL[a], CHOIR_COL[b], u), life: 1.4, shape: i & 1 ? 4 : 0, add: 0.9, delay: i * 0.02 });
    }
  }
  choir(dt) {
    const g = this.g, R = this.singers;
    if (this.near) for (const p of g.players) {
      let on = -1;
      if (p.mode === 'foot' && !p.comet && !p.ui && Math.abs(p.y - this.choirY) < 1.6) {
        for (let k = 0; k < CHOIR.n; k++) { const [x, , z] = this.crystalAt(k); if (Math.hypot(p.x - x, p.z - z) < 1.35) on = k; }
      }
      if (on >= 0 && on !== p.moonKey) this.sing(on, p);
      p.moonKey = on;
    }
    for (let i = this.queue.length - 1; i >= 0; i--) if (this.queue[i].t <= this.t) { const { k } = this.queue.splice(i, 1)[0]; this.sing(k, null, true); }
    for (let k = 0; k < CHOIR.n; k++) {
      this.ring[k] = Math.max(0, this.ring[k] - dt * 0.7);
      const r = this.ring[k], w = Math.sin(this.t * 14) * r * r;
      R.rz[k] = w * 0.05; R.sc[k] = 1 + r * 0.06 + Math.sin(this.t * 1.3 + k) * 0.008;
      R.sc[CHOIR.n + k] = r > 0.01 ? 0.55 + (1 - r) * 0.9 : 0.001; R.ry[CHOIR.n + k] = this.t * 1.2; R.ry[k] = 0;
    }
    R.tint[0] = R.tint[1] = R.tint[2] = 1; R.tint[3] = 0.55 + (g.env?.night || 0) * 0.45;
    R.write(g.gfx.bones, isle.x, 0, isle.z, 0);
  }

  // ------------------------------------------------------------ the lantern willow and its constellation
  starAt(k) {
    const [u, v] = CRESCENT[k], a = Math.atan2(-WILLOW.x, -WILLOW.z); // facing the middle of the isle
    return [isle.x + WILLOW.x + Math.cos(a) * u * 1.15, this.willowY + 13.5 + v * 0.95, isle.z + WILLOW.z - Math.sin(a) * u * 1.15];
  }
  hang(p) {
    const k = this.count % WILLOW.hooks, [hx, hy, hz2] = this.hooks[k], x = isle.x + hx, z = isle.z + hz2, col = p.brand.color;
    this.hung[k] = col; this.count++; this.dirtyLanterns = true; p.lanternRest = 1.2;
    const star = this.starAt(k);
    for (let i = 0; i < 16; i++) { // a spark from your hand to the hook, and on up to the sky
      const u = i / 15, from = u < 0.35 ? [p.x, p.y + 1.4, p.z] : [x, hy, z], to = u < 0.35 ? [x, hy - 0.7, z] : star, t = u < 0.35 ? u / 0.35 : (u - 0.35) / 0.65;
      this.g.gfx.spawn(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t, 0, 0.1, 0,
        { size: 0.4, col: mix(col, C.white, 0.25), life: 1.6, shape: i & 1 ? 4 : 0, add: 0.95, delay: i * 0.07 });
    }
    [0, 4, 7, 11, 16].forEach((n, i) => this.note(hz(n + (k % 5) * 2), 1.3, 0.07, 'triangle', i * 0.12));
    this.g.rumble(p, 0.1, 0.35, 90); this.g.hearts(p);
    p.emote = 'cheer'; p.emoteT = 1.4;
    p.cam.yaw = Math.atan2(star[0] - p.x, star[2] - p.z); p.cam.manual = 3.2; p.cam.lift = 0.45;
    if (this.count % WILLOW.hooks === 0) this.g.acts.party(isle.x + WILLOW.x, this.willowY + 8, isle.z + WILLOW.z);
  }
  willow(dt) {
    const g = this.g, R = this.singers;
    if (this.dirtyLanterns) this.mesh();
    for (const p of g.players) if (p.lanternRest > 0) p.lanternRest -= dt;
    for (let k = 0; k < WILLOW.hooks; k++) { const b = CHOIR.n * 2 + k; R.rz[b] = Math.sin(this.t * 1.2 + k * 1.9) * 0.1; R.rx[b] = Math.sin(this.t * 0.9 + k) * 0.08; R.ry[b] = Math.sin(this.t * 0.5 + k) * 0.6; }
    // the constellation: one star for every lantern, joined up as it grows
    this.lit -= dt;
    const lit = Math.min(this.count, WILLOW.hooks);
    if (!lit || !this.busy || this.lit > 0) return;
    this.lit = 0.45;
    const night = g.env?.night || 0, done = lit >= WILLOW.hooks;
    for (let k = 0; k < lit; k++) {
      const s = this.starAt(k), col = this.hung[k];
      g.gfx.spawn(...s, 0, 0, 0, { size: 1.7 + night * 0.8 + (done ? Math.sin(this.t * 3 + k) * 0.3 : 0), col: mix(col, C.white, 0.15), life: 0.8, shape: 4, add: 0.95 });
      g.gfx.spawn(...s, 0, 0, 0, { size: 2.6 + night, col, life: 0.8, shape: 0, add: 0.6 });
      const next = (k + 1) % WILLOW.hooks; if (next >= lit) continue;
      const q = this.starAt(next);
      for (let i = 1; i < 6; i++) { const u = i / 6; g.gfx.spawn(s[0] + (q[0] - s[0]) * u, s[1] + (q[1] - s[1]) * u, s[2] + (q[2] - s[2]) * u, 0, 0, 0, { size: 0.3 + night * 0.15, col: mix(col, this.hung[next], u), life: 0.8, shape: 0, add: 0.9 }); }
    }
  }
  // ------------------------------------------------------------ the floaty pool, and drifting down from the boat
  onMoon(p) { return this.moons.some(([x, y, z]) => Math.hypot(p.x - x, p.z - z) < MOON_R + 0.15 && Math.abs(p.y - y) < 0.12); }
  float(dt) {
    const px = isle.x + POOL.x, pz = isle.z + POOL.z;
    for (const p of this.g.players) {
      if (p.moonFloat) {
        if (p.mode !== 'foot' || p.comet || p.grounded) p.moonFloat = false;
        else {
          if (p.vy < -3) p.vy = -3;
          if (Math.random() < dt * 14) this.g.gfx.spawn(p.x + Math.random() - 0.5, p.y + 1.8, p.z + Math.random() - 0.5, 0, -0.3, 0, { size: 0.26, col: mix(p.brand.color, C.white, 0.5), life: 1.3, shape: 3, spin: 4, add: 0.3 });
        }
      }
      if (p.mode !== 'foot' || p.comet || p.ui || p.y > 12 || Math.hypot(p.x - px, p.z - pz) > POOL.rim + 1) { p.moonFall = 0; continue; }
      if (!p.grounded) {
        if (!p.gliding) p.vy += GRAV * FLOATY * dt;
        p.moonFall = p.vy;
        if (Math.random() < dt * 8) this.g.gfx.spawn(p.x + (Math.random() - 0.5) * 0.7, p.y + 0.2, p.z + (Math.random() - 0.5) * 0.7, 0, -0.2, 0, { size: 0.24, col: mix(p.brand.color, C.white, 0.5), life: 1, shape: 4, add: 0.9 });
      } else {
        if (p.moonFall < -3.2 && this.onMoon(p)) { // land on a moon: a slow soft hop
          p.vy = Math.min(7.4, -p.moonFall * 0.84); p.grounded = false; p.coyote = 0; p.flutter = 1;
          this.note(hz(PENTA[Math.floor(Math.random() * 7)] + 12), 0.8, 0.08, 'sine');
          this.sparks(p.x, p.y + 0.1, p.z, C.butter, 8, 1.6); this.g.rumble(p, 0.1, 0.3, 80);
        }
        p.moonFall = 0;
      }
    }
  }

  // ------------------------------------------------------------ little lights in the air
  ambient(dt) {
    const g = this.g, night = g.env?.night || 0;
    if ((this.sparkle -= dt) > 0) return;
    this.sparkle = 0.1;
    for (const p of g.players) {
      const lx = p.x - isle.x, lz = p.z - isle.z;
      if (Math.hypot(lx, lz) > 90) continue;
      // moon motes drifting round each child: a few by day, more by night
      if (Math.random() < 0.25 + night * 0.5) {
        const a = Math.random() * TAU, d = 3 + Math.random() * 11, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
        g.gfx.spawn(x, Math.max(0.3, g.world.height(x, z)) + 0.4 + Math.random() * 3, z, (Math.random() - 0.5) * 0.4, 0.25, (Math.random() - 0.5) * 0.4,
          { size: 0.2 + night * 0.18, col: [C.lilac, C.sky, C.mint, C.butter, C.white][Math.floor(Math.random() * 5)], life: 3.6, shape: Math.random() < 0.5 ? 0 : 4, add: 0.9 });
      }
      // inside the cave the air itself glitters
      if (Math.hypot(lx - CAVE.x, lz - CAVE.z) < CAVE.r + 4) for (let k = 0; k < 2; k++) {
        const a = Math.random() * TAU, d = Math.random() * 5.6;
        g.gfx.spawn(isle.x + CAVE.x + Math.cos(a) * d, 3.6 + Math.random() * 4, isle.z + CAVE.z + Math.sin(a) * d, 0, 0.12, 0, { size: 0.3, col: [C.sky, C.lilac, C.blush, C.white][Math.floor(Math.random() * 4)], life: 1.8, shape: 4, add: 1 });
      }
      // ripples of light on the moon pool
      if (Math.hypot(lx - POOL.x, lz - POOL.z) < 30) {
        const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * POOL.r;
        g.gfx.spawn(isle.x + POOL.x + Math.cos(a) * d, 0.12, isle.z + POOL.z + Math.sin(a) * d, 0, 0.05 + night * 0.3, 0, { size: 0.3, col: night > 0.3 ? C.butter : C.white, life: 1.6, shape: 4, add: 0.9 });
      }
    }
  }

  /** put(x, y, z, reach, { icon, text, go }) in world coordinates */
  offer(p, put) {
    const off = Math.hypot(p.x - this.ox, p.z - this.oz);
    if (off < 7.6 && Math.abs(p.y - this.floor) < 1.6) put(this.ox, this.floor, this.oz, 8, { icon: '🪐', text: 'Spin the planets', go: () => this.spinPlanets(p) });
    if (off > OBS.drumR && off < 11.6 && Math.abs(p.y - this.balcony) < 0.6 && !(p.telescopeRest > 0)) put(p.x, p.y, p.z, 1, { icon: '🔭', text: 'Look far', go: () => this.look(p) });
    for (let k = 0; k < CHOIR.n; k++) {
      const [x, , z] = this.crystalAt(k);
      if (Math.abs(p.x - x) < 2.4 && Math.abs(p.z - z) < 2.4) put(x, this.choirY, z, 2.4, { icon: '🎵', text: 'Sing', go: () => this.sing(k, p) });
    }
    const wx = isle.x + WILLOW.x, wz = isle.z + WILLOW.z;
    if (!(p.lanternRest > 0) && Math.hypot(p.x - wx, p.z - wz) < 5.2 && Math.abs(p.y - this.willowY) < 2) put(wx, this.willowY, wz, 5.4, { icon: '🏮', text: 'Hang a star', go: () => this.hang(p) });
    this.boat.offer(p, put);
  }
  draw(D, blob) {
    const lod = { near: 30, far: 480 };
    D.push({ mesh: 'moonsky', low: 'moonskyL', rows: [ROWS[0]], spots: [[this.ox, this.hill + 12, this.oz]], r: 16, near: 45, far: 480 });
    D.push({ mesh: 'moonpetals', low: 'moonpetalsL', rows: [ROWS[1]], spots: [[isle.x + 10, 8, isle.z + 43]], r: 22, near: 42, far: 200 });
    D.push({ mesh: 'moonsing', low: 'moonsingL', rows: [ROWS[2]], spots: [[isle.x + CHOIR.x, this.choirY + 2, isle.z + CHOIR.z]], r: 9, ...lod, far: 240 });
    if (this.hasLanterns) D.push({ mesh: 'moonlant', low: 'moonlantL', rows: [ROWS[2]], spots: [[isle.x + WILLOW.x, this.willowY + 3, isle.z + WILLOW.z]], r: 6, ...lod, far: 240 });
    this.boat.draw(D, blob);
  }
}
