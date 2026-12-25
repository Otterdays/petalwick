// The rules of the island. Nothing here ever punishes: no timers, no losing, no score between friends.
import { clamp, damp, dampAngle, wrapPi, rng, TAU } from '../core/math.js';
import { GIFTS, WINGS, PLAYERS, C, mix, hex } from '../brand.js'; import { playerRow } from '../gfx/layout.js';
import { REGIONS, CORE, EDGE, TOP } from '../world/terrain.js'; import { Rig } from '../actors/rig.js';
import { DOLL, B, buildDoll, buildWings, paintFace, randomLook, stride } from '../actors/doll.js';
import { PONY, CAR, PUFF, LANTERN, WHEEL, CABINS, SEATS, buildPony, buildCar, buildPuffkin, buildLantern, buildWheel } from '../actors/friends.js';
import { POSES, PONY_POSES } from '../actors/poses.js'; import { Player } from './player.js'; import { Views, Cam } from './camera.js'; import { getOff } from './rides.js'; import { Together } from './together.js'; import { Fountain } from './fountain.js'; import { environment } from '../gfx/renderer.js'; import { SUN } from '../world/terrain.js';
import { Activities } from './activities.js';
import { Flight } from './flight.js'; import { Companions } from './companions.js';
import { Farm } from './farm.js';
import { Homes } from './homes.js';
import { Isles } from './isles/index.js'; import { Sky } from './sky.js'; import { Castle } from './castle.js'; import { Wardrobe } from './wardrobe.js'; import { Ambience } from './ambience.js'; import { Small } from './small.js'; import { Rail } from './rail/index.js'; import { Airship } from './airship.js'; import { Gameroom } from './gameroom.js';
import { GAMEROOM } from '../world/airship.js';
import { badge } from '../gfx/layout.js'; import { Guard } from '../core/guard.js'; import { Folk } from './folk.js'; import { Wild } from './wild.js';

const lanternRow = (k) => (k < CORE ? 22 + k : 96 + k - CORE); // the first seven kept their places
const ROW = { pony: 4, car: 10, npc: 14, lantern: 22, wheel: 29, puff: 30 }, MAX_PUFF = 24;
export const WAKE = 0.28;          // share of a region that must bloom before its Heart Lantern is ready
export const STARS_PER_GIFT = 10, DAY = 720, NOON = 0.25; // NOON: the light when "Always sunny" is on; the day itself carries on
const TIP_SHOW = 9, TIP_EVERY = 45; // a teaching hint says its piece, steps aside, and tries again later
const TINTS = [C.rose, C.lilac, C.sky, C.mint, C.butter, C.peach];

// Systems that run by themselves, in this order. Each may have update(dt), offer(p, put) and draw(D, blob); the guard keeps one that breaks from stopping the rest.
const EARLY = ['acts', 'flight', 'together', 'fountain', 'homes', 'farm', 'castle', 'wardrobe', 'isles', 'sky', 'small', 'rail', 'airship', 'gameroom', 'ambience'], LATE = ['folk', 'wild'];

export class Game {
  constructor({ world, paint, gfx, sound, input }) {
    Object.assign(this, { world, paint, gfx, sound, input }); this.time = 0; this.day = 0.06; this.players = []; this.views = new Views(); this.events = []; this.stars = 0; this.starTotal = 0; this.gifts = 0;
    this.awake = REGIONS.map(() => false); this.wave = null; this.festival = 0; this.rows = []; this.starState = world.stars.map(() => 0); this.starsDirty = true; this.dirtySave = false; this.savedLooks = []; this.photo = null; this.fireworks = []; this.flash = 0; this.r = rng(77); this.party = 0; this.guard = new Guard(); this.guard.onNap = (name) => this.calm(name);
    this.together = new Together(this); this.acts = new Activities(this); this.fountain = new Fountain(this, world.fountain); this.homes = new Homes(this); this.farm = new Farm(this); this.castle = new Castle(this); this.wardrobe = new Wardrobe(this); this.ambience = new Ambience(this); this.isles = new Isles(this); this.sky = new Sky(this); this.small = new Small(this); this.rail = new Rail(this); this.airship = new Airship(this); this.gameroom = new Gameroom(this, GAMEROOM); this.folk = new Folk(this); this.wild = new Wild(this);
    this.ponies = world.ponySpots.map(([x, z], k) => ({ x, z, y: world.height(x, z), vy: 0, yaw: k * 1.7, speed: 0, phase: 0, rider: null, grounded: true, rig: new Rig(PONY, ROW.pony + k), tint: TINTS[k % 6], seed: k * 3.1 }));
    this.cars = world.carSpots.map(([x, z, yaw], k) => ({ x, z, y: world.height(x, z), yaw, speed: 0, steer: 0, pitch: 0, roll: 0, spin: 0, seats: [null, null, null, null], driver: -1, rig: new Rig(CAR, ROW.car + k), tint: [C.rose, C.sky, C.mint, C.lilac][k], turn: 0 }));
    this.npcs = world.npcSpots.map(([x, z], k) => ({ x, z, hx: x, hz: z, lead: null, y: world.surface(x, z, 99), yaw: Math.atan2(-x, 10 - z), rig: new Rig(DOLL, ROW.npc + k), look: randomLook(rng(k * 91 + 5)), seed: k * 2.3 }));
    this.lanterns = REGIONS.map((g, k) => ({ x: g.lantern[0], z: g.lantern[1], y: world.height(...g.lantern), glow: 0, rig: new Rig(LANTERN, lanternRow(k)), col: g.color }));
    this.flight = new Flight(this); this.buddies = new Companions(this); this.wheelRig = new Rig(WHEEL, ROW.wheel); this.wheelA = 0; this.puffs = [];
    for (const l of this.lanterns) world.addSolid({ x: l.x, z: l.z, r: 1.55, hx: 0, hz: 0, ry: 0, y0: l.y, y1: l.y + 0.34 }), world.addSolid({ x: l.x, z: l.z, r: 0.5, hx: 0, hz: 0, ry: 0, y0: l.y, y1: l.y + 3.6 });
    this.spotAt = [0, 0]; this.addPuff(-3, 13, C.butter); this.addPuff(5, 14, C.blush);
  }
  *build() { // meshes, a few per frame so the loading picture keeps moving
    const G = this.gfx; for (const [n, f] of [['pony', buildPony], ['car', buildCar], ['puff', buildPuffkin], ['lantern', buildLantern], ['wheel', buildWheel]]) { G.setMesh(n, f(1)); G.setMesh(n + 'L', f(0.5)); yield; }
    for (const n of ['acts', 'farm', 'castle', 'isles', 'sky', 'rail', 'airship', 'gameroom']) { this.guard.run(n, () => this[n].build(G)); yield; } for (const { id } of WINGS) G.setMesh('wing' + id, buildWings(id)); for (const [k, n] of this.npcs.entries()) { this.dress('npc' + k, n); yield; } for (const n of LATE) yield* this.steps(n, this[n].build(G));
  }
  dress(name, who) { try { this.wear(name, who); } catch (e) { if (this.guard.strict) throw e; console.error('this look cannot be worn:', e); who.look = { buddy: 'none', ...randomLook(rng(7 + name.length)) }; this.wear(name, who); } } // a look from a damaged or a newer save
  wear(name, who) { this.gfx.setMesh(name, buildDoll(who.look, 1)); this.gfx.setMesh(name + 'L', buildDoll(who.look, 0.45)); who.faceTex = this.gfx.faceTexture(paintFace(who.look), who.faceTex); }

  // ------------------------------------------------------------ joining
  join(pad) {
    const slot = PLAYERS.map((q) => q.id).find((k) => !this.players.some((p) => p.slot === k)); if (slot === undefined) return null;
    const f = this.players[0]; let [x, z] = this.world.spawn[slot], yaw = Math.PI; if (f) { const a = f.yaw + 0.9 + slot; x = f.x + Math.sin(a) * 1.8; z = f.z + Math.cos(a) * 1.8; if (this.world.height(x, z) < 0.3) { x = f.x; z = f.z; } }
    const q = { x, y: this.world.surface(x, z, f ? f.y + 1 : 99), z }; this.world.push(q, 0.35); const p = new Player(slot, pad, [q.x, q.z], q.y, f ? f.yaw : yaw); p.look = { buddy: 'none', ...p.look };
    if (this.savedLooks[slot]) p.look = { ...p.look, ...this.savedLooks[slot] }; this.players.push(p); this.players.sort((a, b) => a.slot - b.slot); this.dress('doll' + slot, p); p.ui = 'dress'; p.fresh = true; pad.swallow(); this.fx('join', p); this.rumble(p, 0.3, 0.7, 250);
    this.burst(p.x, p.y + 1, p.z, p.brand.color, 40, 4); this.views.t = 0; this.views.want = false; this.emit('joined', { p }); return p;
  }
  leave(p) { this.together.stop(p); this.unride(p); this.savedLooks[p.slot] = p.look; this.dirtySave = true; this.players.splice(this.players.indexOf(p), 1); this.views.t = 0; this.views.want = false; this.emit('left', { p }); }
  emit(type, d = {}) { this.events.push({ type, ...d }); }

  // ------------------------------------------------------------ feedback
  fx(n, p) { this.sound.fx(n, 1, p ? p.slot : 0); }
  dust(x, y, z, n) { for (let k = 0; k < n; k++) { const a = k / n * TAU; this.gfx.spawn(x + Math.cos(a) * 0.3, y + 0.12, z + Math.sin(a) * 0.3, Math.cos(a) * 1.6, 0.5, Math.sin(a) * 1.6, { size: 0.24, col: C.cream, life: 0.45, shape: 0, add: 0.1 }); } } rumble(p, s, w, ms) { this.input.rumble(p.pad, s, w, ms); }
  burst(x, y, z, col, n = 12, v = 2.5, shape = null) { for (let k = 0; k < n; k++) { const a = Math.random() * TAU, u = Math.random() * 2 - 0.6, s = v * (0.4 + Math.random() * 0.7); this.gfx.spawn(x, y, z, Math.cos(a) * s, u * s * 0.8 + 0.8, Math.sin(a) * s, { size: 0.12 + Math.random() * 0.20, col: mix(col, C.white, Math.random() * 0.5), life: 0.7 + Math.random() * 0.8, shape: shape ?? (k % 3 === 0 ? 4 : k % 3 === 1 ? 3 : 0), g: 2.4, spin: (Math.random() - 0.5) * 6, add: shape === null ? 0.6 : 0.1 }); } }
  splash(x, z) { for (let k = 0; k < 12; k++) { const a = Math.random() * TAU; this.gfx.spawn(x, 0.05, z, Math.cos(a) * 1.6, 2.6 + Math.random() * 1.5, Math.sin(a) * 1.6, { size: 0.16, col: [0.85, 0.97, 1], life: 0.8, shape: 7, g: 8, add: 0.3 }); } }
  trail(p, y = 0.9) { for (let k = 0; k < 2; k++) this.gfx.spawn(p.x + (Math.random() - 0.5) * 0.5, p.y + y + (Math.random() - 0.5) * 0.6, p.z + (Math.random() - 0.5) * 0.5, 0, 0.2, 0, { size: 0.32, col: mix(p.brand.color, C.white, Math.random() * 0.6), life: 0.9, shape: Math.random() < 0.5 ? 4 : 0, add: 0.9, spin: 3 }); }
  firework(x, y, z, col, delay = 0, kind) { this.fireworks.push({ x, y, z, col, t: delay, kind }); }
  boom(f) { const kind = f.kind ?? Math.floor(Math.random() * 3), n = 58; for (let k = 0; k < n; k++) { let dx, dy, dz; if (kind === 0) { const t = k / n * TAU; dx = Math.sin(t) ** 3 * 1.0; dy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16; dz = (Math.random() - 0.5) * 0.2; } else { const u = Math.random() * 2 - 1, a = Math.random() * TAU, s = Math.sqrt(1 - u * u); dx = Math.cos(a) * s; dy = u; dz = Math.sin(a) * s; if (kind === 2) dy *= 0.35; } const v = 9; this.gfx.spawn(f.x, f.y, f.z, dx * v, dy * v, dz * v, { size: 0.9, col: k & 1 ? f.col : mix(f.col, C.white, 0.6), life: 1.6 + Math.random() * 0.5, shape: k % 4 === 0 ? 4 : 0, g: 1.6, add: 1 }); } this.sound.fx('firework', 0.8); }

  // ------------------------------------------------------------ main update
  update(dt) {
    this.time += dt; this.day += dt / DAY; const g = this, t = this.time; this.env = environment(this.festival > 0.5 ? 0.84 : this.sunny ? NOON : this.day, SUN); this.sound.night = this.env.night;
    this.guard.tick(dt); const own = (n) => this.guard.keep(n, () => this[n](dt)), sys = (n) => this.guard.run(n, () => this[n].update(dt)); for (const p of this.players) this.guard.keep('buttons', () => this.act(p, dt));
    own('updatePonies'); own('updateCars'); own('updateWheel');
    EARLY.forEach(sys); this.views.update(this.players, this.world, dt); for (const p of [...this.players]) this.move(p, dt);
    for (const [k, p] of this.players.entries()) p.cam.update(p, this.world, dt, this.aspects ? this.aspects[k] : 1.7);
    sys('buddies'); own('updateNPCs'); LATE.forEach(sys); for (const n of ['updatePuffs', 'updateStars', 'updateLanterns']) own(n); this.paint.step(dt); own('updateParty'); own('updatePhoto');
    for (let k = this.fireworks.length - 1; k >= 0; k--) { const f = this.fireworks[k]; if ((f.t -= dt) <= 0) { this.boom(f); this.fireworks.splice(k, 1); } }
    own('ambient'); this.flash = damp(this.flash, 0, 5, dt); this.guard.keep('sound', () => this.sound.update());
  }
  /** a loading job done in steps, that may break off without taking the game with it */
  *steps(name, it) { for (;;) { const s = this.guard.run(name, () => it.next()); if (!s || s.done) return; yield; } }
  /** one child's step. If it goes wrong, or ends nowhere, the child stands where it last stood well */
  move(p, dt) {
    const ok = this.guard.keep('player', () => { p.update(this, dt); this.bloom(p, dt); return true; }) && Number.isFinite(p.x + p.y + p.z + p.yaw);
    if (ok) { if (p.mode === 'foot' && p.grounded && !p.comet) { const s = p.safe ??= [0, 0, 0]; s[0] = p.x; s[1] = p.y; s[2] = p.z; } return; }
    const [x, y, z] = p.safe ?? [this.world.spawn[p.slot % this.world.spawn.length][0], 99, 19]; if (p.ride?.rider === p) p.ride.rider = null; if (p.ride?.seats) p.ride.seats = p.ride.seats.map((q) => (q === p ? null : q));
    Object.assign(p, { mode: 'foot', ride: null, host: null, farm: null, comet: null, gliding: false, hopFrom: null, emote: null, x, z, y: this.world.surface(x, z, y + 1), yaw: 0, moveYaw: 0, vx: 0, vy: 0, vz: 0, speed: 0, grounded: true, cam: new Cam({ yaw: 0, x, y, z }) });
  }
  /** a system fell asleep with children on its rides: set them down */
  calm() { for (const p of this.players) if (p.mode === 'ride' && p.host) getOff(this, p); }

  /** buttons -> verbs, and the one hint shown to each child */
  act(p, dt) {
    const pad = p.pad, h = pad.hit; p.prompt = null; if (!p.ui) p.tipT = (p.tipT ?? 0) + dt; if (p.ui || p.comet) return; const near = this.nearest(p); if (near) p.prompt = { btn: 'use', ...near };
    if (h.use && near) { near.go(); return; }
    const march = !near && p.march && p.march.age < 6;
    if (p.mode !== 'foot') { p.rideT += dt; if (!near && p.rideT < 9) p.prompt = p.mode === 'pony' && p.rideT < 5 ? { btn: 'jump', icon: '☁️', text: 'Hold to fly' } : { btn: 'back', icon: '👋', text: 'Hop off' }; if (h.back) { this.unride(p); return; } }
    if (p.mode === 'foot') { p.rideT = 0; if (p.gliding) p.tips = p.tips.filter((q) => q !== 'jump'); if (p.dance >= 0) p.tips = p.tips.filter((q) => q !== 'dance'); const far = this.players.length > 1 && this.players.every((q) => q === p || Math.hypot(q.x - p.x, q.z - p.z) > 70); const teach = p.tipT % TIP_EVERY < TIP_SHOW; if (march) p.prompt = { btn: 'dance', icon: '🎵', text: 'Walk: lead the parade' }; else if (p.gliding && !near && (p.tricks || 0) < 2) p.prompt = { btn: 'dance', icon: '🌀', text: 'Twirl' }; else if (!near) p.prompt = teach && p.tips[0] === 'jump' ? { btn: 'jump', icon: '🦋', text: 'Tap twice and hold: glide' } : teach && p.tips[0] === 'dance' ? { btn: 'dance', icon: '💃', text: 'Dance' } : far && p.idleT > 3 ? { btn: 'find', icon: '💫', text: 'Fly to a friend' } : null; }
    if (h.dance && !this.flight.trick(p)) { if (p.mode === 'foot') { if (p.grounded && !p.swim) { p.dance = p.dance < 0 ? (p.nextDance || 0) : (p.dance + 1) % 4; p.nextDance = (p.dance + 1) % 4; p.danceT = 0; p.emote = null; } } else { p.emote = 'cheer'; p.emoteT = 1.6; if (p.mode === 'car' && p.ride.driver === p.seat) this.fx('honk'); if (p.mode === 'pony') this.fx('neigh'); this.hearts(p); } }
    if (h.up) { p.emote = 'wave'; p.emoteT = 2.4; p.dance = -1; } if (h.right) { p.emote = 'cheer'; p.emoteT = 1.8; p.dance = -1; } if (h.left && p.mode === 'foot') { p.emote = 'sit'; p.emoteT = 1e9; p.dance = -1; } if (h.down) { p.emote = 'wave'; p.emoteT = 1.2; this.hearts(p); }
    if (h.find) this.find(p); if (h.photo) this.takePhoto(p);
  }
  hearts(p) { for (let k = 0; k < 7; k++) this.gfx.spawn(p.x + (Math.random() - 0.5) * 0.7, p.headY - 0.3, p.z + (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.8, 1.2 + Math.random(), (Math.random() - 0.5) * 0.8, { size: 0.24 + Math.random() * 0.16, col: mix(p.brand.color, C.white, 0.2), life: 1.6, shape: 2, add: 0.1, delay: k * 0.07 }); this.sound.fx('heart'); }
  nearest(p) {
    if (p.mode !== 'foot') return null; let best = null, bd = 1e9; const put = (x, y, z, r, o) => { const d = Math.hypot(p.x - x, (p.y - y) * 0.7, p.z - z); if (d < r && d < bd) { bd = d; best = o; } };
    this.lanterns.forEach((l, k) => { if (!this.awake[k] && !this.wave && this.ready(k)) put(l.x, l.y, l.z, 5, { icon: '💖', text: 'Wake the lantern', go: () => this.wake(k, p) }); });
    for (const o of this.ponies) if (!o.rider) put(o.x, o.y, o.z, 2.6, { icon: '🐴', text: 'Ride', go: () => { o.rider = p; p.ride = o; p.board('pony'); this.fx('mount', p); this.fx('neigh'); this.rumble(p, 0.2, 0.4, 100); } });
    for (const o of this.cars) { const s = o.seats.findIndex((q) => !q); if (s >= 0) put(o.x, o.y, o.z, 3.2, { icon: '🚗', text: o.seats.some(Boolean) ? 'Hop in' : 'Drive', go: () => { o.seats[s] = p; p.seat = s; p.ride = o; p.board('car'); this.fx('mount', p); if (o.driver < 0) o.driver = s; this.fx('honk'); } }); }
    const w = this.world.wheel; { const base = [w.x + Math.sin(w.ry) * 1.5, w.z + Math.cos(w.ry) * 1.5], low = this.lowCabin(), taken = this.players.filter((q) => q.mode === 'wheel' && q.cabin === low); if (taken.length < 2) put(base[0], this.world.height(w.x, w.z), base[1], 6, { icon: '🎡', text: 'Ride the wheel', go: () => { p.board('wheel'); p.cabin = low; p.cabinSide = taken.length && taken[0].cabinSide < 0 ? 1 : -1; this.fx('open'); } }); }
    for (const c of this.puffs) if (c.pal === null) put(c.x, c.y, c.z, 1.7, { icon: '🐾', text: 'Make friends', go: () => { c.pal = p.slot; c.hop = 1; this.hearts(p); this.burst(c.x, c.y + 0.5, c.z, c.tint, 10, 1.6, 2); p.emote = 'cheer'; p.emoteT = 1; this.dirtySave = true; } });
    for (const n of ['acts', 'homes', 'farm', 'castle', 'wardrobe', 'isles', 'sky', 'rail', 'airship', 'gameroom', ...LATE]) this.guard.run(n, () => this[n].offer(p, put)); return best;
  }
  unride(p) {
    if (p.mode === 'foot') return; if (p.farm) { this.farm.unride(p); return; } if (p.mode === 'merry') { this.acts.unride(p); return; } if (p.host) { if (!this.guard.run('ride', () => (p.host.unride(p), true)) && p.host) getOff(this, p); return; } /* a ride on an isle, in the sky or at the castle */ const o = p.ride, side = p.mode === 'car' ? (SEATS[p.seat][0] > 0 ? 1.6 : -1.6) : 0.95, yaw = p.yaw;
    if (p.mode === 'pony') { o.rider = null; p.x = o.x + Math.cos(yaw) * side; p.z = o.z - Math.sin(yaw) * side; p.y = o.y + 0.3; } else if (p.mode === 'car') { o.seats[p.seat] = null; o.driver = o.seats.findIndex(Boolean); p.x = o.x + Math.cos(yaw) * side; p.z = o.z - Math.sin(yaw) * side; p.y = o.y + 0.5; } else { const w = this.world.wheel; p.x = w.x + Math.sin(w.ry) * 4.2; p.z = w.z + Math.cos(w.ry) * 4.2; p.y = this.world.height(p.x, p.z) + 0.2; }
    // hop off with a little bounce; stepping off a flying pony keeps some of its glide
    const drift = p.mode === 'pony' && !o.grounded ? o.speed * 0.4 : 0; p.mode = 'foot'; p.ride = null; p.hopFrom = null; p.vx = Math.sin(yaw) * drift; p.vz = Math.cos(yaw) * drift; p.vy = 4.5; p.grounded = false; p.coyote = 0; p.flutter = 1; p.emote = null; this.world.push(p, 0.35); this.fx('jump', p);
  }
  find(p) {
    const o = this.players.filter((q) => q !== p).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]; if (o && Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z) < 4) { this.hearts(p); return; }
    this.unride(p); let to; if (o) { const a = p.slot * 1.6; to = () => [o.x + Math.sin(a) * 1.5, o.y, o.z + Math.cos(a) * 1.5]; } else { const k = REGIONS.map((_, q) => q).filter((q) => !this.awake[q]).sort((a, b) => Math.hypot(this.lanterns[a].x - p.x, this.lanterns[a].z - p.z) - Math.hypot(this.lanterns[b].x - p.x, this.lanterns[b].z - p.z))[0] ?? 0, l = this.lanterns[k]; to = () => [l.x, l.y, l.z + 3.2]; }
    const e = to(), d = Math.hypot(e[0] - p.x, e[2] - p.z); p.comet = { t: 0, len: clamp(0.8 + d * 0.008, 0.9, 2.4), from: [p.x, p.y, p.z], to, up: clamp(d * 0.25, 4, 34) }; p.gliding = false; p.dance = -1; this.fx('whoosh');
  }

  // ------------------------------------------------------------ blooming, the heart of it all
  bloom(p, dt) {
    if (p.comet || p.ui === 'dress') { p.stampX = 1e9; return; } const ground = this.world.height(p.x, p.z), alt = p.footY - ground, R = p.mode === 'car' ? 5.4 : p.mode === 'pony' ? 4.8 : p.skating ? 3.9 : p.gliding ? 4.4 : 3.3; let n = 0;
    if (p.mode !== 'wheel' && alt < 14 && Math.hypot(p.x - p.stampX, p.z - p.stampZ) > 0.7) { p.stampX = p.x; p.stampZ = p.z; n = this.paint.stamp(p.x, p.z, R, p.brand.color, p.slot); if (n && alt < 3) for (let k = 0; k < Math.min(3, n); k++) this.petal(p.x + (Math.random() - 0.5) * R, ground + 0.4, p.z + (Math.random() - 0.5) * R, p.brand.color); if (alt > 2) this.petal(p.x, p.footY, p.z, p.brand.color, 2.5); }
    if (p.dance >= 0) { const b = Math.floor(this.sound.beat()); if (b !== p.lastBeat) { p.lastBeat = b; p.ring = Math.min(10, (p.ring || 3) + 0.6); n += this.paint.stamp(p.x, p.z, p.ring, p.brand.color, p.slot); const N = 12; for (let k = 0; k < N; k++) { const a = k / N * TAU; this.gfx.spawn(p.x, p.y + 0.15, p.z, Math.cos(a) * p.ring * 1.1, 0.7, Math.sin(a) * p.ring * 1.1, { size: 0.26, col: mix(p.brand.color, C.white, 0.35), life: 0.9, shape: k % 3 === 0 ? 6 : 3, g: 0.8, spin: 3, add: 0.25 }); } this.rumble(p, 0, 0.25, 50); } } else p.ring = 3;
    if (n) this.dirtySave = true;
    let reg = -1; REGIONS.forEach((g, k) => { if (Math.hypot(p.x - g.x, p.z - g.z) < g.r) reg = k; }); if (reg !== p.region) { p.region = reg; if (reg >= 0) this.emit('region', { p, k: reg }); }
  }
  petal(x, y, z, col, g = 0.6) { this.gfx.spawn(x, y, z, (Math.random() - 0.5) * 1.6, 0.9 + Math.random() * 1.2, (Math.random() - 0.5) * 1.6, { size: 0.15 + Math.random() * 0.12, col: mix(col, C.white, Math.random() * 0.6), life: 1.5 + Math.random(), shape: 3, g, spin: (Math.random() - 0.5) * 7, add: 0.05 }); }
  progress(k) { return this.awake[k] ? 1 : clamp(this.paint.progress(k) / WAKE, 0, 1); } ready(k) { return !this.awake[k] && this.paint.progress(k) >= WAKE; }
  wake(k, p) {
    this.awake[k] = true; const l = this.lanterns[k], g = REGIONS[k], team = this.players.length ? this.players : [p]; this.wave = { k, r: 0, max: g.r + 8 + Math.hypot(l.x - g.x, l.z - g.z) /* a lantern may stand to one side */, x: l.x, z: l.z, cols: team.map((q) => q.brand.color), done: new Set() }; this.fx('awake'); this.dirtySave = true; this.flash = 0.12;
    for (const q of this.players) { this.rumble(q, 0.7, 1, 700); if (Math.hypot(q.x - l.x, q.z - l.z) < 14 && q.mode === 'foot') { q.emote = 'cheer'; q.emoteT = 4; } q.cam.shake = 0.5; }
    for (let q = 0; q < 12; q++) { const a = this.r() * TAU, d = 8 + this.r() * 16; this.firework(l.x + Math.cos(a) * d, l.y + 17 + this.r() * 12, l.z + Math.sin(a) * d, [g.color, ...this.wave.cols][q % (this.wave.cols.length + 1)], 0.7 + q * 0.36); }
    for (let q = 0; q < 3; q++) { const a = q * 2.1 + 0.6; this.addPuff(l.x + Math.cos(a) * 3.4, l.z + Math.sin(a) * 3.4, TINTS[(k + q * 2) % 6]); } const all = k < CORE && this.allAwake(); this.emit('awake', { k, all }); if (all) this.festivalT = 90;
  }
  /** the festival and the next dream ask for the first island only; the far isles are extra */
  allAwake() { return this.awake.slice(0, CORE).every(Boolean); }
  updateLanterns(dt) {
    const w = this.wave; if (w) { // a ring of colour rolls out from the heart, every player's colour swirled together
      const r0 = w.r; w.r += dt * 13; const P = this.paint, n = w.cols.length, step = 2; for (let x = w.x - w.r; x <= w.x + w.r; x += step) for (let z = w.z - w.r; z <= w.z + w.r; z += step) { const d = Math.hypot(x - w.x, z - w.z); if (d > w.r || d <= r0 - 1.5 || this.world.height(x, z) < 0) continue; const a = (Math.atan2(z - w.z, x - w.x) / TAU + 0.5) * n * 2 + d * 0.09, i = Math.floor(a), col = mix(w.cols[i % n], w.cols[(i + 1) % n], a - i); P.stamp(x, z, 2.4, col, i % 4, 255); }
      for (let k = 0; k < 6; k++) { const a = Math.random() * TAU, x = w.x + Math.cos(a) * w.r, z = w.z + Math.sin(a) * w.r; this.petal(x, this.world.height(x, z) + 0.5, z, w.cols[k % n]); } if (w.r > w.max) this.wave = null; }
    this.lanterns.forEach((l, k) => { const on = this.awake[k], rd = this.ready(k), t = this.time; l.glow = damp(l.glow, on ? 1 : rd ? 0.6 + 0.3 * Math.sin(t * 4) : 0.12 * this.progress(k), 4, dt); const R = l.rig; R.rx[1] = 0; R.ry[1] = t * (on ? 0.8 : 0.25); R.sc[1] = 1 + (on ? 0.06 * Math.max(0, Math.cos(this.sound.beat() * TAU)) : rd ? 0.08 * Math.sin(t * 6) : 0); R.off[1] = 0; const c = mix(hex('#D9CFE8'), l.col, clamp(l.glow * 1.4, 0.15, 1)); R.tint[0] = c[0]; R.tint[1] = c[1]; R.tint[2] = c[2]; R.tint[3] = clamp(l.glow, 0, 1); R.write(this.gfx.bones, l.x, l.y, l.z, 0); });
    this.festival = damp(this.festival, this.festivalT > 0 ? 1 : 0, 0.8, dt); if (this.festivalT > 0) { this.festivalT -= dt; if (Math.random() < dt * 1.6) { const a = Math.random() * TAU, q = this.players[0]; if (q) this.firework(q.x + Math.cos(a) * 34, q.y + 24 + Math.random() * 12, q.z + Math.sin(a) * 34, TINTS[Math.floor(Math.random() * 6)]); } }
  }
  newDream() { this.together.clear(); this.paint.px.forEach((_, k, a) => { if (k % 4 === 3) a[k] = 0; }); this.paint.goal.fill(0); this.paint.who.fill(0); this.paint.recount(); this.paint.touch(0, 0); this.paint.touch(511, 511); this.awake.fill(false); this.festivalT = 0; this.festival = 0; this.dirtySave = true; this.puffs = this.puffs.filter((c) => c.pal !== null).slice(0, 8); this.fx('gift'); }

  // ------------------------------------------------------------ ponies
  updatePonies(dt) {
    for (const o of this.ponies) {
      const p = o.rider, W = this.world, t = this.time + o.seed; o.rig.reset(); let up = false;
      if (p) {
        const pad = p.pad, free = !p.ui, yawC = this.views.controlYaw(p), ix = free ? pad.x : 0, iy = free ? pad.y : 0, m = Math.min(1, Math.hypot(ix, iy)); if (m > 0.05) { const a = Math.atan2(Math.sin(yawC) * -iy - Math.cos(yawC) * ix, Math.cos(yawC) * -iy + Math.sin(yawC) * ix); o.yaw = dampAngle(o.yaw, a, 4.5, dt); o.aim = a; }
        const facing = m > 0.05 ? clamp(1.25 - Math.abs(wrapPi(o.aim - o.yaw)) * 0.4, 0.3, 1) : 1; // turn first, then gallop
        up = free && pad.on.jump; o.speed = damp(o.speed, m * facing * (pad.on.run ? 18 : 14.5), m > 0.05 ? 2.2 : 3.4, dt); if (up) { if (o.grounded) { o.vy = 5; this.fx('flutter', p); this.rumble(p, 0.1, 0.5, 120); this.burst(o.x, o.y + 0.4, o.z, o.tint, 12, 2.4); } o.vy = damp(o.vy, 6.5, 4, dt); o.grounded = false; } else o.vy = damp(o.vy, o.grounded ? 0 : -3.4, 2.4, dt);
        if (!o.grounded && Math.random() < dt * 14) this.gfx.spawn(o.x, o.y + 0.5, o.z, 0, -0.4, 0, { size: 0.3, col: mix(o.tint, C.white, 0.4), life: 1.2, shape: 4, add: 0.9 });
      } else { o.speed = damp(o.speed, 0, 4, dt); o.vy = o.grounded ? 0 : Math.max(-5, o.vy - 8 * dt); }
      o.x += Math.sin(o.yaw) * o.speed * dt; o.z += Math.cos(o.yaw) * o.speed * dt; const R = Math.hypot(o.x, o.z); if (R > EDGE - 2) { o.x *= (EDGE - 2) / R; o.z *= (EDGE - 2) / R; } W.push(o, 0.65, 2); o.y = Math.min(o.y + o.vy * dt, TOP);
      const s = Math.max(W.surface(o.x, o.z, o.y), -0.35); if (o.y <= s || (o.grounded && !up && o.y - s < 0.7)) { o.y = o.grounded ? Math.max(s, damp(o.y, s, 22, dt)) : s; o.vy = 0; if (!o.grounded && p) { this.fx('land', p); this.rumble(p, 0.35, 0.3, 110); this.dust(o.x, s, o.z, 8); o.dip = 1; } o.grounded = true; } else o.grounded = false;
      o.phase += o.speed * dt * 0.95; const P = PONY_POSES, party = this.party > 0.3 && !p && this.nearDance(o, 16); if (!o.grounded) P.fly(o.rig, t, { up }); else if (o.speed > 0.6) P.gallop(o.rig, t, { phase: o.phase, k: clamp(o.speed / 12, 0.2, 1) }); else if (party) P.dance(o.rig, t, { beat: this.sound.beat() }); else if (!p && Math.sin(t * 0.23) > 0.1) P.graze(o.rig, t); else P.stand(o.rig, t);
      if (o.dip > 0.02) { o.rig.toff[1] -= 0.2 * o.dip; o.rig.tx[0] += 0.12 * o.dip; o.dip = damp(o.dip, 0, 8, dt); }
      o.rig.ease(o.grounded ? 16 : 22, dt); o.rig.tint = [...o.tint, 0.7]; o.rig.write(this.gfx.bones, o.x, o.y, o.z, o.yaw);
    }
  }
  // ------------------------------------------------------------ cars (which are also boats)
  updateCars(dt) {
    const N = [0, 1, 0]; for (const o of this.cars) {
      const W = this.world, p = o.driver >= 0 ? o.seats[o.driver] : null; let goal = 0, turn = 0;
      if (p && !p.ui) { const pad = p.pad, yawC = this.views.controlYaw(p), m = Math.min(1, Math.hypot(pad.x, pad.y)); if (m > 0.05) { const a = Math.atan2(Math.sin(yawC) * -pad.y - Math.cos(yawC) * pad.x, Math.cos(yawC) * -pad.y + Math.sin(yawC) * pad.x), d = wrapPi(a - o.yaw); goal = m * (pad.on.run ? 25 : 19) * clamp(1.25 - Math.abs(d) * 0.42, 0.28, 1); turn = clamp(d * 2.4, -1, 1) * 2.3; } }
      if (o.back > 0) { o.back -= dt; goal = -6; } // nosed into a wall: back out by itself, still swinging the nose toward the stick
      const h = W.height(o.x, o.z), boat = h < -0.35; if (boat) { goal *= 0.55; if (o.speed > 2 && Math.random() < dt * 20) this.gfx.spawn(o.x - Math.sin(o.yaw) * 1.8, 0.05, o.z - Math.cos(o.yaw) * 1.8, (Math.random() - 0.5) * 2, 1.2, (Math.random() - 0.5) * 2, { size: 0.5, col: C.white, life: 0.9, shape: 15, g: 3, add: 0.1 }); }
      o.speed = damp(o.speed, goal, goal > o.speed ? 1.1 : goal ? 2.0 : 2.8, dt); o.turn = damp(o.turn, turn, 6, dt); o.yaw = wrapPi(o.yaw + o.turn * dt * clamp(Math.abs(o.speed) / 5, 0.25, 1) * (Math.abs(o.speed) > 0.3 ? 1 : 0)); o.steer = o.turn / 2.3;
      const q = { x: o.x + Math.sin(o.yaw) * o.speed * dt, y: o.y, z: o.z + Math.cos(o.yaw) * o.speed * dt }; if (W.push(q, 1.45, 1.4)) { if (o.speed > 7) { for (const r of o.seats) if (r) this.rumble(r, 0.4, 0.3, 120); this.burst(q.x, q.y + 0.8, q.z, C.white, 8, 2); } o.speed *= Math.exp(-3.5 * dt); } o.x = q.x; o.z = q.z; const R = Math.hypot(o.x, o.z); if (R > EDGE - 4) { o.x *= (EDGE - 4) / R; o.z *= (EDGE - 4) / R; }
      const moved = Math.hypot(o.x - (o.px ?? o.x), o.z - (o.pz ?? o.z)); o.px = o.x; o.pz = o.z; o.stuck = goal > 4 && moved < dt * 1.5 ? (o.stuck || 0) + dt : 0; if (o.stuck > 0.7) { o.back = 0.9; o.stuck = 0; }
      const s = Math.max(W.surface(o.x, o.z, o.y), -0.42); o.y = damp(o.y, s + (boat ? Math.sin(this.time * 2) * 0.05 : 0), 16, dt); if (o.y < s - 0.25) o.y = s - 0.25; if (boat) { N[0] = N[2] = 0; N[1] = 1; } else W.T.normal(o.x, o.z, N); const f = N[0] * Math.sin(o.yaw) + N[2] * Math.cos(o.yaw), l = N[0] * Math.cos(o.yaw) - N[2] * Math.sin(o.yaw);
      o.pitch = damp(o.pitch, Math.atan2(f, N[1]) - (goal - o.speed) * 0.004, 8, dt); o.roll = damp(o.roll, -Math.atan2(l, N[1]) + o.steer * 0.05 * clamp(o.speed / 10, 0, 1), 8, dt); o.spin += o.speed * dt / 0.37;
      const r = o.rig; r.off[1] = Math.sin(this.time * 17) * 0.004 * (p ? 1 : 0); for (let b = 1; b < 5; b++) { r.rx[b] = o.spin; r.ry[b] = 0; } r.tint = [...(p ? mix(p.brand.color, C.white, 0.12) : o.tint), this.env.night * 0.9 + 0.1]; r.write(this.gfx.bones, o.x, o.y, o.z, o.yaw, o.pitch, o.roll);
    }
  }
  updateWheel(dt) { const w = this.world.wheel, r = this.wheelRig; this.wheelA += dt * 0.15; r.rz[0] = this.wheelA; for (let k = 1; k <= CABINS; k++) r.rz[k] = -this.wheelA + Math.sin(this.time * 1.3 + k) * 0.03; r.tint = [1, 1, 1, 0.25 + this.env.night * 0.75]; r.write(this.gfx.bones, w.x, w.y, w.z, w.ry); }
  lowCabin() { let b = 0, v = 2; for (let k = 0; k < CABINS; k++) { const s = Math.sin(this.wheelA + k / CABINS * TAU); if (s < v) { v = s; b = k; } } return b; }

  // ------------------------------------------------------------ townsfolk, Puffkins, stars
  nearDance(o, r) { return this.players.some((p) => p.dance >= 0 && Math.hypot(p.x - o.x, p.z - o.z) < r); }
  updateNPCs(dt) { for (const [k, n] of this.npcs.entries()) { const r = n.rig, t = this.time + n.seed, walking = this.together.walk(n, dt); let near = null, d = 7; for (const p of this.players) { const q = Math.hypot(p.x - n.x, p.z - n.z); if (q < d) { d = q; near = p; } } if (near && !walking) n.yaw = dampAngle(n.yaw, Math.atan2(near.x - n.x, near.z - n.z), 4, dt); r.reset(); const party = this.nearDance(n, 15); if (walking) POSES.march(r, t, { k: 0.4, phase: n.phase, stride: stride(n.look), beat: this.sound.beat() + k }); else if (party) POSES.dance(r, t, { beat: this.sound.beat(), move: Math.floor(this.sound.beat() / 8 + k) % 4 }); else if (near && d < 6) POSES.wave(r, t); else POSES.idle(r, t); r.ease(party ? 20 : 10, dt); r.sc[B.wingL] = r.sc[B.wingR] = 0.001; r.rx[B.hairA] = 0.05 * Math.sin(t * 1.5); r.rx[B.hairB] = 0.08 * Math.sin(t * 1.5 - 0.6); r.par[0] = walking || party || near ? 2 : (t % 4) < 0.12 ? 1 : 0; r.write(this.gfx.bones, n.x, n.y, n.z, n.yaw); } }
  addPuff(x, z, tint, pal = null) { if (this.puffs.length >= MAX_PUFF) return; this.puffs.push({ x, z, y: this.world.surface(x, z, 99), hx: x, hz: z, yaw: Math.random() * TAU, tint, pal, hop: Math.random(), t: Math.random() * 5, gx: x, gz: z, rig: new Rig(PUFF, ROW.puff + this.puffs.length) }); }
  updatePuffs(dt) {
    this.puffs.forEach((c, k) => {
      c.rig.row = ROW.puff + k; const p = c.pal !== null ? this.players.find((q) => q.slot === c.pal) : null; let sp = 1.4; c.t -= dt;
      if (c.lead) { const q = this.together.spot(c, this.spotAt); c.gx = q ? q[0] : c.x; c.gz = q ? q[1] : c.z; sp = clamp(Math.hypot(c.x - c.gx, c.z - c.gz) * 3, 0, 12); }
      else if (p) { const a = k * 2.4, rad = 1.6 + (k % 3) * 0.5; c.gx = p.x + Math.cos(a) * rad; c.gz = p.z + Math.sin(a) * rad; const d = Math.hypot(c.x - c.gx, c.z - c.gz); sp = clamp(d * 1.8, 0, 13); if (d > 26 && p.grounded && p.mode !== 'wheel') { c.x = c.gx; c.z = c.gz; c.y = this.world.surface(c.x, c.z, p.y + 0.5); this.burst(c.x, c.y + 0.4, c.z, c.tint, 8, 1.4); } } else if (Math.hypot(c.x - c.hx, c.z - c.hz) > 30) { this.burst(c.x, c.y + 0.4, c.z, c.tint, 8, 1.4); c.x = c.gx = c.hx; c.z = c.gz = c.hz; c.y = this.world.surface(c.x, c.z, 99); } else if (c.t < 0) { c.t = 2 + Math.random() * 4; c.gx = c.hx + (Math.random() - 0.5) * 9; c.gz = c.hz + (Math.random() - 0.5) * 9; }
      const dx = c.gx - c.x, dz = c.gz - c.z, d = Math.hypot(dx, dz), go = d > 0.4, r = c.rig, dance = this.party > 0.2 && this.nearDance(c, 14); if (go) { c.yaw = dampAngle(c.yaw, Math.atan2(dx, dz), 9, dt); const s = Math.min(d, sp * dt); c.x += dx / d * s; c.z += dz / d * s; this.world.push(c, 0.22, 0.4); }
      const s = Math.max(-0.12, this.world.surface(c.x, c.z, c.y, 1.2)); c.y = damp(c.y, s, 14, dt); c.hop += dt * (dance ? 0 : go ? 2.6 : 0); const h = dance ? Math.abs(Math.sin(this.sound.beat() * Math.PI)) : go ? Math.abs(Math.sin(c.hop * Math.PI)) : 0, t = this.time + k; r.off[1] = h * (0.24 + sp * 0.02); r.rx[0] = go ? -0.15 + h * 0.2 : 0; r.rz[0] = dance ? 0.2 * Math.sin(this.sound.beat() * Math.PI) : 0; r.rz[1] = h * 0.7 + 0.05 * Math.sin(t * 2); r.rz[2] = -h * 0.7 - 0.05 * Math.sin(t * 2); r.ry[3] = Math.sin(t * 9) * (p ? 0.5 : 0.15); r.rx[4] = r.rx[5] = h * 0.6; r.sc[0] = 1 + 0.02 * Math.sin(t * 3); r.tint = [...c.tint, 0]; r.write(this.gfx.bones, c.x, c.y, c.z, c.yaw, 0, 0, 1.15);
    });
  }
  updateStars() {
    const S = this.world.stars; for (const p of this.players) if (!p.ui) for (let k = 0; k < S.length; k++) { if (this.starState[k] > this.time) continue; const s = S[k], r = p.mode === 'foot' ? 1.7 : 2.6; if (Math.abs(p.x - s[0]) > r || Math.abs(p.z - s[2]) > r || Math.abs(p.footY + 1.1 - s[1]) > r + 0.4) continue; this.starState[k] = this.time + 240; this.starsDirty = true; this.stars++; this.starTotal++; this.burst(...s, C.gold, 16, 3.2); this.fx('star', p); this.buddies.star(p); this.rumble(p, 0.1, 0.5, 70); this.dirtySave = true; if (this.stars >= STARS_PER_GIFT) { this.stars = 0; this.gift(); } }
    for (let k = 0; k < S.length; k++) if (this.starState[k] && this.starState[k] <= this.time) { this.starState[k] = 0; this.starsDirty = true; }
    if (this.starsDirty) { this.starsDirty = false; const list = this.world.lamps.map(([x, y, z]) => ({ x, y, z, size: 4.2, col: [1, 0.80, 0.52], life: 0, shape: 0 })); S.forEach((s, k) => { if (!this.starState[k]) list.push({ x: s[0], y: s[1], z: s[2], size: 1.05, col: [1, 1, 1], life: -1, shape: 1, add: 0.25 }); }); this.gfx.setFixed(list); }
  }
  gift() { const g = GIFTS[this.gifts]; this.gifts++; this.fx('gift'); this.emit('gift', { g: g || null }); for (const p of this.players) this.burst(p.x, p.y + 1.5, p.z, C.gold, 26, 4); }
  unlocked(kind, id) { const k = GIFTS.findIndex((g) => g[0] === kind && g[1] === id); return k < 0 || k < this.gifts; }

  updateParty(dt) {
    const n = this.players.filter((p) => p.dance >= 0).length; this.party = damp(this.party, n >= 2 ? 1 : n ? 0.55 : this.festivalT > 0 ? 0.5 : 0, 2.5, dt); this.sound.party = this.party; const L = PLAYERS.map(() => 0);
    for (const p of this.players) { let near = 0; for (const q of this.players) if (q !== p) near = Math.max(near, 1 - clamp(Math.hypot(p.x - q.x, p.z - q.z) / 40, 0, 1)); L[p.slot] = 0.55 + 0.45 * near; } if (!this.players.length) { L[0] = 0.8; L[1] = 0.5; } for (let k = 0; k < L.length; k++) this.sound.level[k] = damp(this.sound.level[k] || 0, L[k], 1.5, dt);
    const st = this.world.stage; if (this.party > 0.4 && this.players.some((p) => p.dance >= 0 && Math.hypot(p.x - st.x, p.z - st.z) < 7) && Math.random() < dt * 9) { const a = Math.random() * TAU; this.gfx.spawn(st.x + Math.cos(a) * 5, 2.4, st.z + Math.sin(a) * 5, 0, 3 + Math.random() * 3, 0, { size: 0.5, col: TINTS[Math.floor(Math.random() * 6)], life: 1.8, shape: Math.random() < 0.5 ? 6 : 1, add: 0.4 }); }
  }
  ambient(dt) { // fireflies at night, drifting petals by day, only around awake land and only a handful
    for (const p of this.players) { if (Math.random() > dt * 5) continue; const a = Math.random() * TAU, d = 3 + Math.random() * 12, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, y = Math.max(0, this.world.height(x, z)), pk = p.region === 2 && p.y > 14; if (pk) this.gfx.spawn(x, p.y + 5, z, 0.4, -0.6, 0.2, { size: 0.16, col: C.white, life: 5, shape: 12, add: 0.2, spin: 1 }); else if (this.paint.amount(x, z) < 90) continue; else if (this.env.night > 0.4) this.gfx.spawn(x, y + 0.6 + Math.random() * 1.6, z, 0.2, 0.25, 0.2, { size: 0.42, col: [1, 0.93, 0.55], life: 4, shape: 0, add: 1 }); else this.gfx.spawn(x, y + 3.5 + Math.random() * 2, z, 0.8, -0.2, 0.4, { size: 0.17, col: mix(C.blush, C.white, Math.random() * 0.6), life: 5, shape: 3, g: 0.12, spin: 2, add: 0.05 }); }
  }

  // ------------------------------------------------------------ photos
  takePhoto(p) { if (this.photo) return; const all = this.views.merged; this.photo = { t: 3, last: 4, p, all }; for (const q of all ? this.players : [p]) { q.posing = 3.6; q.dance = -1; q.emote = null; } }
  updatePhoto(dt) { const f = this.photo; if (!f) return; f.t -= dt; const n = Math.ceil(f.t); if (n !== f.last && n > 0) { f.last = n; this.fx('count'); this.emit('count', { n, p: f.p, all: f.all && this.views.merged }); } if (f.t <= 0 && !f.shot) { f.shot = true; this.wantShot = { p: f.p, all: f.all && this.views.merged }; } if (f.t < -0.6) this.photo = null; }

  // ------------------------------------------------------------ hand everything to the renderer
  frame(aspect) {
    const views = this.players.length ? this.views.build(this.players, aspect) : [this.titleView(aspect)], D = [], G = this.gfx, up = [0, 1, 0], spot = (o, r = 0) => [o.x, o.y + r, o.z];
    this.aspects = views.map((v) => v.w / v.h * aspect); const nrm = (x, z) => this.world.T.normal(x, z, [0, 1, 0]);
    const blob = (x, y, z, r, a) => { const s = this.world.surface(x, z, y + 0.2), h = y - s; if (s < -0.1 || h > 22) return; const flat = this.world.hit; G.addBlob(x, s, z, flat ? up : nrm(x, z), r * (1 + h * 0.03), a * Math.max(0.25, 1 - h * 0.05)); };
    for (const p of this.players) { D.push({ mesh: 'doll' + p.slot, low: 'doll' + p.slot + 'L', rows: [playerRow(p.slot)], slot: p.slot, spots: [[p.x, p.footY + 0.8, p.z]], r: 1.4, face: p.faceTex, near: 11 }); if (p.mode === 'foot') blob(p.x, p.footY + 0.1, p.z, 0.52, 0.55); if (p.wing > 0.03) D.push({ mesh: 'wing' + p.look.wings, rows: [playerRow(p.slot)], slot: p.slot, spots: [[p.x, p.footY + 1, p.z]], r: 1.8, wing: true }); }
    this.npcs.forEach((n, k) => { D.push({ mesh: 'npc' + k, low: 'npc' + k + 'L', rows: [ROW.npc + k], spots: [[n.x, n.y + 0.8, n.z]], r: 1.4, face: n.faceTex, near: 8, far: 110 }); blob(n.x, n.y, n.z, 0.5, 0.5); });
    D.push({ mesh: 'pony', low: 'ponyL', rows: this.ponies.map((_, k) => ROW.pony + k), spots: this.ponies.map((o) => spot(o, 1)), r: 1.8, face: null, near: 10, far: 200 }, { mesh: 'car', low: 'carL', rows: this.cars.map((_, k) => ROW.car + k), spots: this.cars.map((o) => spot(o, 0.6)), r: 2.6, near: 16, far: 220 }, { mesh: 'puff', low: 'puffL', rows: this.puffs.map((_, k) => ROW.puff + k), spots: this.puffs.map((o) => spot(o, 0.3)), r: 0.7, near: 5, far: 90 }, { mesh: 'lantern', low: 'lanternL', rows: this.lanterns.map((_, k) => lanternRow(k)), spots: this.lanterns.map((o) => spot(o, 1.8)), r: 2.6, near: 18, far: 320 }, { mesh: 'wheel', low: 'wheelL', rows: [ROW.wheel], spots: [[this.world.wheel.x, this.world.wheel.y, this.world.wheel.z]], r: 11, near: 40, far: 420 });
    this.guard.run('homes', () => this.homes.draws(D, blob)); for (const n of ['acts', 'buddies', 'farm', 'castle', 'isles', 'sky', 'rail', 'airship', 'gameroom', 'folk']) this.guard.run(n, () => this[n].draw(D, blob)); const critters = this.guard.run('wild', () => this.wild.frame(blob)) || [];
    for (const o of this.ponies) blob(o.x, o.y, o.z, 1.0, 0.5); for (const o of this.cars) { blob(o.x + Math.sin(o.yaw) * 0.8, o.y, o.z + Math.cos(o.yaw) * 0.8, 1.6, 0.6); blob(o.x - Math.sin(o.yaw) * 0.8, o.y, o.z - Math.cos(o.yaw) * 0.8, 1.6, 0.6); } for (const c of this.puffs) blob(c.x, c.y, c.z, 0.34, 0.5);
    const beams = []; this.lanterns.forEach((l, k) => { if (this.ready(k)) beams.push({ x: l.x, y: l.y + 2.4, z: l.z, r: 0.9, col: mix(l.col, C.white, 0.25), a: 0.62 + 0.2 * Math.sin(this.time * 4) }); });
    for (const v of views) { const q = this.players[v.who]; v.solo = q && q.ui === 'dress' ? q.slot : -1; v.clear = v.solo >= 0 ? q.cam.dist + 0.8 : 0; } // the mirror shows only you
    for (const v of views) v.ui = v.solo >= 0 ? [] : this.players.length > 1 || v.who < 0 ? this.markers(v) : []; const lit = this.awake.slice(0, CORE).filter(Boolean).length;
    return { time: this.time, env: this.env, beat: Math.pow(Math.max(0, Math.cos(this.sound.beat() * TAU)), 3) * (0.3 + this.party * 0.7), festival: this.festival, views, draws: D, critters, beams, bow: this.players.length ? (0.12 + lit / CORE * 0.75) * (1 - this.env.night * 0.6) : 0.8, who: this.players.map((p) => [p.x, p.footY, p.z, p.mode === 'car' ? 2.4 : p.mode === 'pony' ? 1.5 : p.mode === 'foot' ? 0.9 : 0]), flash: this.softFlash ? 0 : this.flash };
  }
  /** a badge over every friend; when they are off screen it slides to the edge and points the way */
  markers(v) {
    const out = [], S = this.gfx.scale, w = this.gfx.W * v.w * S, h = this.gfx.H * v.h * S, cy = Math.cos(v.yaw), sy = Math.sin(v.yaw), cp = Math.cos(v.pitch), sp = Math.sin(v.pitch), f = [sy * cp, sp, cy * cp], r = [-cy, 0, sy], u = [-sy * sp, cp, -cy * sp], k = h / 540;
    for (const p of this.players) { if (p.slot === (this.players[v.who] || {}).slot && !v.shared) continue; const d = [p.x - v.eye[0], p.headY + 0.25 - v.eye[1], p.z - v.eye[2]], z = d[0] * f[0] + d[1] * f[1] + d[2] * f[2]; let X = d[0] * r[0] + d[2] * r[2], Y = d[0] * u[0] + d[1] * u[1] + d[2] * u[2]; let sx = (X / Math.abs(z) - v.fr[0]) / (v.fr[1] - v.fr[0]) * w, sY = (Y / Math.abs(z) - v.fr[2]) / (v.fr[3] - v.fr[2]) * h; const m = 30 * k, size = (v.shared ? 30 : 36) * k, off = z < 0.2 || sx < m || sx > w - m || sY < m || sY > h - m;
      if (off) { let ax = z > 0.2 ? sx - w / 2 : X, ay = z > 0.2 ? sY - h / 2 : -Math.abs(X) * 0.2; const l = Math.hypot(ax, ay) || 1; ax /= l; ay /= l; const q = Math.min((w / 2 - m * 1.35) / Math.max(1e-3, Math.abs(ax)), (h / 2 - m * 1.35) / Math.max(1e-3, Math.abs(ay))); sx = w / 2 + ax * q; sY = h / 2 + ay * q; const c = p.brand.color; out.push([sx + ax * size * 0.78, sY + ay * size * 0.78, size * 0.62, size * 0.62, ...c, 1, 13, Math.atan2(ay, ax)]); }
      out.push([sx, sY, size, size, 1, 1, 1, 0.96, badge(p.slot), 0]); } return out;
  }
  titleView(a) { const t = this.time * 0.045 + 0.9, T = 0.42, R = 74 + 8 * Math.sin(t * 1.7), eye = [Math.sin(t) * R, 27 + 7 * Math.sin(t * 1.3), 10 + Math.cos(t) * R], yaw = Math.atan2(-eye[0], 10 - eye[2]) + 0.12; return { x: 0, y: 0, w: 1, h: 1, eye, yaw, pitch: -0.18, fr: [-T * a, T * a, -T, T], focus: [eye[0] + Math.sin(yaw) * 34, eye[2] + Math.cos(yaw) * 34], meadow: 70, reach: 38, who: -1 }; }

  // ------------------------------------------------------------ keepsakes
  save() { const L = [...this.savedLooks]; for (const p of this.players) L[p.slot] = p.look; return { v: 2, paint: this.paint.save(), awake: this.awake, stars: this.stars, starTotal: this.starTotal, gifts: this.gifts, looks: L, day: this.day % 1, puffs: this.puffs.map((c) => ({ x: c.hx, z: c.hz, tint: c.tint, pal: c.pal })) }; }
  load(s) { if (!s || (s.v !== 1 && s.v !== 2)) return false; /* 1: the first, smaller world; the Bloom Map can still read it */ if (!this.paint.load(s.paint)) return false; this.awake = REGIONS.map((_, k) => !!(s.awake && s.awake[k])); this.stars = s.stars | 0; this.starTotal = s.starTotal | 0; this.gifts = s.gifts | 0; this.savedLooks = s.looks || []; this.day = Number(s.day) || 0.06; if (Array.isArray(s.puffs) && s.puffs.length) { this.puffs = []; for (const c of s.puffs) if (c && Number.isFinite(c.x) && Number.isFinite(c.z)) this.addPuff(c.x, c.z, c.tint, c.pal ?? null); /* junk entries are skipped, never a throw */ } return true; }
}
