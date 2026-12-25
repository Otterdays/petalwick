// One child, one doll. Movement is generous: no falling damage, no losing, no getting stuck.
import { aff, clamp, damp, dampAngle, wrapPi, TAU } from '../core/math.js';
import { Rig } from '../actors/rig.js'; import { B, DOLL, stride, defaultLook } from '../actors/doll.js'; import { POSES, FIDGETS, fidget, strideLength } from '../actors/poses.js'; import { SEATS, CABINS, WHEEL_R } from '../actors/friends.js';
import { PLAYERS } from '../brand.js'; import { EDGE, TOP } from '../world/terrain.js'; import { playerRow } from '../gfx/layout.js'; import { Cam } from './camera.js';
const GRAV = 22, JUMP = 8.8;
const RUN = 7, SKATE = 12, CARVE = 4.2;            // m/s, m/s, how fast skates swing toward the stick (1/s)
const COYOTE = 0.17, BUFFER = 0.18;                // seconds of grace after a ledge, and before landing
const GLIDE_FALL = -1.7, GLIDE_CATCH = 9;          // m/s, how softly the wings catch a fall (1/s)
const HOP_ON = 0.24;                               // seconds to hop into a saddle or seat
// how the body moves
const STIFF = { move: 27, idle: 12, dance: 22, land: 30, air: 17, ride: 16 }; // joint springs: higher is snappier
const LAZY = [[B.legL, 1.7], [B.legR, 1.7], [B.shinL, 1.7], [B.shinR, 1.7], [B.foreL, 0.7], [B.foreR, 0.7], [B.head, 0.75], [B.chest, 0.85]]; // these drag behind a little
const LOOK = { friend: 9, neighbour: 6, star: 7, every: 0.3 };                // metres a head turns for
const FIDGET_FIRST = 4, FIDGET_EVERY = 6, FIDGET_LEN = 2.4;                    // seconds
export const TRICK_LEN = 0.8;                                                  // seconds for a twirl in the air
const SOLE = 0.76, THIGH = 0.34, SHIN = 0.42, FLIGHT = 0.07;                  // the leg in metres, the running bounce
const TRICK_HUB = 0.85;                                                        // the doll turns about its middle
const HEIGHT = [0.93, 1.06];                                                   // what look.height may ask for
const smooth = (u) => u * u * (3 - 2 * u);
const M = new Float32Array(12);

export class Player {
  constructor(slot, pad, spawn, y, yaw = Math.PI) {
    Object.assign(this, { slot, pad, brand: PLAYERS[slot], look: defaultLook(slot), x: spawn[0], y, z: spawn[1], vx: 0, vy: 0, vz: 0, yaw, moveYaw: yaw, speed: 0, grounded: true, mode: 'foot', phase: 0, coyote: 0, buffer: 0, flutter: 1, lean: 0, dance: -1, danceT: 0, emote: null, emoteT: 0, ui: null, dressRow: 4, comet: null, air: 0, wing: 0, wingT: 0, blink: 2 + slot, face: 0, stampX: 1e9, stampZ: 0, region: -1, prompt: null, skating: false, idleT: 0, footY: y, headY: y + 1.95, tips: ['jump', 'dance'], rideT: 0 });
    this.rig = new Rig(DOLL, playerRow(slot)); for (const [b, v] of LAZY) this.rig.give[b] = v;
    Object.assign(this, { stiff: STIFF.idle, push: 0, wasSpeed: 0, lookT: 0, lookAt: null, lookY: 0, lookX: 0, fid: null, fidNext: FIDGET_FIRST, spinA: 0, trick: null, flapPh: slot, moveW: 0 }); this.cam = new Cam(this); this.hairV = [0, 0, 0, 0]; this.last = [this.x, this.y, this.z];
  }
  camKind() { return this.ui === 'dress' ? 'dress' : this.mode === 'pony' ? 'pony' : this.mode === 'car' ? 'car' : this.mode === 'wheel' ? 'wheel' : this.mode === 'ride' ? 'ride' : this.mode === 'merry' ? 'merry' : this.gliding ? 'glide' : this.dance >= 0 ? 'dance' : this.skating ? 'skate' : 'foot'; }

  update(g, dt) {
    const p = this, pad = p.pad, W = g.world, free = !p.ui && !p.comet && !p.slide, // (on the slide, gravity steers)
      yawC = g.views.controlYaw(p);
    const ix = free ? pad.x : 0, iy = free ? pad.y : 0, m = Math.min(1, Math.hypot(ix, iy)), dirX = Math.sin(yawC) * -iy - Math.cos(yawC) * ix, dirZ = Math.cos(yawC) * -iy + Math.sin(yawC) * ix;
    if (m > 0.05 && p.dance >= 0 && p.danceT > 0.4) p.dance = -1; if (m > 0.05) p.emote = null; if (p.dance >= 0) p.danceT += dt; if (p.emote && (p.emoteT -= dt) < 0) p.emote = null;
    p.idleT = m > 0.05 || !p.grounded ? 0 : p.idleT + dt;
    if (p.mode === 'foot') p.hopFrom = null;
    if (p.comet) this.fly(g, dt);
    else if (p.mode === 'foot') this.foot(g, dt, dirX, dirZ, m, free);
    else if (p.mode === 'pony') { const o = p.ride; p.x = o.x; p.y = o.y + 1.06 + o.rig.off[1]; p.z = o.z; p.yaw = o.yaw; p.speed = o.speed; p.moveYaw = o.yaw; p.grounded = o.grounded; }
    else if (p.mode === 'car') { const o = p.ride, s = o.rig.point(0, [SEATS[p.seat][0], SEATS[p.seat][1] + 0.48, SEATS[p.seat][2]]); p.x = s[0]; p.y = s[1]; p.z = s[2]; p.yaw = o.yaw; p.speed = o.speed; p.moveYaw = o.yaw; p.grounded = true; }
    else if (p.mode === 'wheel') { const s = g.wheelRig.point(p.cabin + 1, cabinSeat(p.cabin, p.cabinSide)); p.x = s[0]; p.y = s[1]; p.z = s[2]; p.yaw = g.world.wheel.ry; p.speed = 0; p.grounded = true; }
    else if (p.mode === 'ride') { if (p.host) { p.host.carry(p, dt, g); p.moveYaw = p.yaw; p.grounded = true; } else { p.mode = 'foot'; p.grounded = false; } }
    if (p.hopFrom) this.hopOn(dt);
    const R = Math.hypot(p.x, p.z); if (R > EDGE) { p.x *= EDGE / R; p.z *= EDGE / R; }
    if (p.y > TOP) { p.y = TOP; if (p.vy > 0) p.vy = 0; } // the sky has a ceiling: flying up stops at TOP
    this.animate(g, dt); p.last[0] = p.x; p.last[1] = p.y; p.last[2] = p.z;
  }

  foot(g, dt, dx, dz, m, free) {
    const p = this, W = g.world, pad = p.pad, n = Math.max(1, Math.ceil(dt / 0.012));
    const rush = free && pad.on.run && m > 0.2; p.skating = p.grounded && !p.swim && rush;
    const flying = !p.grounded && rush && p.speed > RUN + 0.5; // a jump from skates keeps its speed
    const top = p.swim ? 4.4 : p.gliding ? 10.5 : p.skating || flying ? SKATE : RUN, acc = p.grounded ? (p.skating ? 3.2 : 9) : 3.4;
    if (p.skating && p.speed > 3) { // carve: swing round in a curve instead of stopping to turn
      const a = dampAngle(Math.atan2(p.vx, p.vz), Math.atan2(dx, dz), CARVE, dt), s = damp(p.speed, top * m, 2.6, dt); p.vx = Math.sin(a) * s; p.vz = Math.cos(a) * s;
    } else { p.vx = damp(p.vx, dx * top, acc, dt); p.vz = damp(p.vz, dz * top, acc, dt); }
    p.speed = Math.hypot(p.vx, p.vz); const old = p.yaw;
    if (p.speed > 0.5 && m > 0.05) { p.moveYaw = Math.atan2(p.vx, p.vz); p.yaw = dampAngle(p.yaw, p.moveYaw, 12, dt); } p.lean = damp(p.lean, clamp(wrapPi(p.yaw - old) / Math.max(dt, 1e-3) * 0.16, -0.5, 0.5), 7, dt);
    p.coyote = p.grounded ? COYOTE : p.coyote - dt; p.buffer = free && pad.hit.jump ? BUFFER : p.buffer - dt;
    if (p.buffer > 0 && p.coyote > 0) { p.vy = JUMP * (p.swim ? 0.8 : 1); p.grounded = false; p.coyote = 0; p.buffer = 0; p.air = 0; p.flutter = 1; p.dance = -1; p.emote = null; g.fx('jump', p); }
    else if (free && pad.hit.jump && !p.grounded && p.flutter > 0 && !(p.vy < -2 && p.y - W.surface(p.x, p.z, p.y) < 0.45)) { // (a press just above the ground means "jump again")
      p.flutter = 0; p.vy = Math.max(p.vy, 8.2); p.gliding = true; p.buffer = 0; g.fx('flutter', p); g.burst(p.x, p.y + 0.6, p.z, p.brand.color, 8, 1.8); }
    const was = p.gliding; p.gliding = !p.grounded && !p.swim && free && pad.on.jump && (p.vy < 0.6 || was); if (!p.grounded) p.air += dt;
    const h = dt / n; for (let k = 0; k < n; k++) {
      if (p.gliding && p.vy < GLIDE_FALL) p.vy = damp(p.vy, GLIDE_FALL, GLIDE_CATCH, h); else p.vy -= GRAV * (p.gliding && p.vy < 0 ? 0.34 : 1) * h; if (p.vy < -26) p.vy = -26;
      p.x += p.vx * h; p.z += p.vz * h; const py = p.y; p.y += p.vy * h; if (W.push(p, 0.32)) { /* slide */ }
      let s = W.surface(p.x, p.z, Math.max(p.y, py)); const solid = W.hit; const wet = s < -0.62; if (wet) s = -0.62;
      if (p.y <= s || (p.grounded && p.vy <= 0 && p.y - s < 0.55)) {
        if (solid && solid.bounce && p.vy < -1) { p.y = s; p.vy = 23.5; p.grounded = false; p.flutter = 1; p.air = 0; g.fx('boing', p); g.rumble(p, 0.6, 0.8, 160); g.burst(p.x, p.y, p.z, p.brand.color, 14, 3.2); continue; }
        if (!p.grounded && p.vy < -4) { g.fx(wet ? 'splash' : 'land', p); if (wet) g.splash(p.x, p.z); else { p.squash = clamp((-p.vy - 3) / 11, 0.25, 1); g.dust(p.x, s, p.z, 3 + Math.round(p.squash * 5)); } if (p.vy < -9) g.rumble(p, 0.2, 0.4, 80); }
        p.y = s; p.vy = 0; p.grounded = true; p.gliding = false; p.swim = wet; p.flutter = 1;
      } else { p.grounded = false; if (p.y > -0.3) p.swim = false; }
    }
  }
  /** the little hop from where you stood into the saddle, seat or cabin */
  hopOn(dt) {
    const h = this.hopFrom; h.t += dt / h.len; if (h.t >= 1) { this.hopFrom = null; return; }
    const e = h.t * h.t * (3 - 2 * h.t); this.x = h.x + (this.x - h.x) * e; this.z = h.z + (this.z - h.z) * e; this.y = h.y + (this.y - h.y) * e + Math.sin(h.t * Math.PI) * 0.7;
  }
  board(mode) { this.hopFrom = { x: this.x, y: this.y + 0.78, z: this.z, t: 0, len: mode === 'wheel' ? HOP_ON * 2 : HOP_ON }; this.mode = mode; this.dance = -1; this.gliding = false; this.squash = 0; this.trick = null; }
  /** become a comet and land beside a friend */
  fly(g, dt) { const c = this.comet; c.t += dt / c.len; const k = clamp(c.t, 0, 1), e = k * k * (3 - 2 * k), [tx, ty, tz] = c.to(); this.x = c.from[0] + (tx - c.from[0]) * e; this.z = c.from[2] + (tz - c.from[2]) * e; this.y = c.from[1] + (ty - c.from[1]) * e + Math.sin(k * Math.PI) * c.up; this.yaw += dt * 9; g.trail(this); if (k >= 1) { this.comet = null; this.vx = this.vy = this.vz = 0; this.y = Math.max(-0.62, g.world.surface(this.x, this.z, this.y + 1)); this.grounded = true; g.world.push(this, 0.32); g.burst(this.x, this.y + 0.8, this.z, this.brand.color, 26, 4); g.fx('heart', this); } }

  animate(g, dt) {
    const p = this, r = p.rig, t = g.time + p.slot * 1.7, beat = g.sound.beat(), foot = p.mode === 'foot', size = clamp(p.look.height || 1, ...HEIGHT); r.reset();
    const k = clamp(p.speed / RUN, 0, 1), legs = stride(p.look);
    // the stride follows the ground covered, so feet do not slide
    p.phase += p.skating || !foot ? p.speed * dt * (p.skating ? 0.9 : 1.55) : p.grounded ? Math.PI * p.speed * dt / (strideLength(k, legs) * size) : p.speed * dt * 0.6;
    const o = { k, phase: p.phase, stride: legs, lean: p.lean, beat, move: p.dance, seed: p.slot, vy: p.vy };
    let stiff = STIFF.ride, spin = false, running = false, calm = false;
    if (p.comet) POSES.glide(r, t, o); else if (p.mode === 'pony') { if (p.emoteT > 0 && p.emote === 'cheer') POSES.cheer(r, t); POSES.ride(r, t, { ...o, phase: p.ride.phase }); calm = true; } else if (p.mode === 'ride') { if (p.pose === 'ride') POSES.ride(r, t, o); else if (p.pose === 'glide') POSES.glide(r, t, o); else POSES.sit(r, t, o); calm = true; if (p.emote) { r.set(B.armL, -0.1, 0, 2.5); r.set(B.armR, -0.1, 0, -2.5); } } else if (p.mode === 'merry') { POSES.ride(r, t, o); if (p.emote) { r.set(B.armL, -0.1, 0, 2.5); r.set(B.armR, -0.1, 0, -2.5); } } else if (p.mode === 'car') { POSES.sit(r, t, { hold: p.seat === p.ride.driver, steer: p.ride.steer, seed: p.slot }); if (p.emote) { r.set(B.armL, -0.1, 0, 2.5); r.set(B.armR, -0.1, 0, -2.5); } } else if (p.mode === 'wheel') { POSES.sit(r, t, o); calm = true; if (p.emote) { r.set(B.armR, 0, 0, -2.4); r.set(B.foreR, 0, 0, 0.4 * Math.sin(t * 9)); } }
    else if (p.swim) POSES.swim(r, t, o); else if (p.gliding) { POSES.glide(r, t, o); stiff = STIFF.air; calm = true; } else if (!p.grounded) { POSES.air(r, t, o); stiff = STIFF.air; }
    else if (p.posing > 0) { POSES.pose(r, t, o); stiff = STIFF.idle; } else if (p.dance >= 0) { POSES.dance(r, t, o); stiff = STIFF.dance; spin = p.dance % 4 === 2; } else if (p.emote === 'wave') { POSES.wave(r, t); stiff = STIFF.dance; calm = true; } else if (p.emote === 'cheer') { POSES.cheer(r, t); stiff = STIFF.dance; } else if (p.emote === 'sit') { POSES.sit(r, t, o); r.toff[1] = -0.66; stiff = STIFF.idle; calm = true; }
    else { // standing blends into walking and running by speed, so starts and stops are soft
      calm = true; const w = smooth(clamp((p.speed - 0.1) / 1.5, 0, 1)); p.moveW = damp(p.moveW, w, 14, dt); stiff = STIFF.idle + (STIFF.move - STIFF.idle) * w;
      if (p.moveW < 0.99) { POSES.idle(r, t); this.doFidget(dt, r); }
      if (p.moveW > 0.01) { running = true; if (p.moveW < 0.99) r.keep(); (p.skating ? POSES.skate : p.march ? POSES.march : POSES.run)(r, t, o); if (p.moveW < 0.99) r.mix(p.moveW); }
    }
    if (p.speed > 0.35 || !calm) { p.fid = null; p.fidNext = FIDGET_FIRST; }
    if (foot && p.grounded && !p.swim && p.dance < 0 && !p.comet) this.leanBody(dt, r); else p.push = damp(p.push, 0, 6, dt);
    p.wasSpeed = p.speed;
    if (calm && !(p.posing > 0) && !p.ui) this.lookAbout(g, dt, r); else { p.lookY = damp(p.lookY, 0, 8, dt); p.lookAt = null; }
    if (p.squash > 0.02) { if (foot && !p.swim) { POSES.crouch(r, p.squash); stiff = STIFF.land; } p.squash = damp(p.squash, 0, 9, dt); }
    let turn = 0, loop = 0; const q = p.trick;
    if (q) { q.t += dt * (p.grounded || !foot ? 3 : 1); const u = Math.min(1, q.t / TRICK_LEN), a = smooth(u) * Math.PI * 2; if (q.kind) loop = a; else turn = a; r.keep(); POSES.tuck(r); r.mix(Math.sin(u * Math.PI)); stiff = STIFF.land; if (u >= 1) p.trick = null; }
    if (foot && p.grounded && !p.swim && p.speed > 2) { const n = Math.floor(p.phase * (p.skating ? 0.42 : 1) / Math.PI); if (n !== p.foot_) { p.foot_ = n; g.fx(p.skating ? 'swish' : 'step', p); } }
    if (p.posing > 0) p.posing -= dt;
    p.stiff = damp(p.stiff, stiff, 12, dt); r.spring(p.stiff, dt);
    if (running && !p.skating) this.plant(r, k);
    p.spinA = spin ? beat * Math.PI : dampAngle(p.spinA, 0, 9, dt);
    this.springs(dt, spin);
    p.wingT = p.gliding || p.comet || (p.ui === 'dress' && p.dressRow === 7) ? 1 : 0; p.wing = damp(p.wing, p.wingT, p.wingT ? 13 : 7, dt); p.flapPh += dt * (p.gliding ? 9 : 5); const w = Math.max(0.001, p.wing), flap = Math.sin(p.flapPh) * 0.38; r.sc[B.wingL] = r.sc[B.wingR] = w * 1.25; r.ry[B.wingL] = 0.30 + flap; r.ry[B.wingR] = -0.30 - flap; r.rz[B.wingL] = flap * 0.25; r.rz[B.wingR] = -flap * 0.25;
    // faces: blink often (sometimes twice), laugh when it is fun
    p.blink -= dt; if (p.blink < -0.12) p.blink = Math.random() < 0.18 ? 0.12 : 1.6 + Math.random() * 3.4; const joy = p.dance >= 0 || p.emote || p.posing > 0 || q || (!foot && p.speed > 7), wow = p.comet || (!p.grounded && foot && Math.abs(p.vy) > 7); r.par[0] = wow && !q ? 3 : joy ? 2 : p.blink < 0 ? 1 : 0;
    r.tint[0] = p.brand.color[0] * 0.55 + 0.45; r.tint[1] = p.brand.color[1] * 0.55 + 0.45; r.tint[2] = p.brand.color[2] * 0.55 + 0.45; r.tint[3] = 1;
    p.bank = damp(p.bank || 0, foot && !p.comet ? -p.lean * (p.gliding ? 0.95 : p.skating ? 0.55 : 0) : 0, 8, dt);
    let pitch = 0, roll = p.bank, x = p.x, y = p.y, z = p.z, yaw = p.yaw + p.spinA;
    if (p.mode === 'car') { pitch = p.ride.pitch; roll = p.ride.roll; y -= 0.78 * size; } else if (p.mode === 'pony' || p.mode === 'wheel' || p.mode === 'ride') y -= 0.78 * size;
    if (p.mode === 'ride' && p.host?.tilt) ({ x, y, z, yaw, pitch, roll } = p.host.tilt(p, size)); // a seat that leans or loops: the doll goes with it
    if (turn || loop) { pitch += loop; roll += turn; const hub = TRICK_HUB * size; aff(M, 0, 0, 0, 0, pitch, yaw, roll, size); x -= M[1] * TRICK_HUB; y += hub - M[5] * TRICK_HUB; z -= M[9] * TRICK_HUB; }
    r.write(g.gfx.bones, x, y, z, yaw, pitch, roll, size);
    p.headY = p.y + (p.mode === 'car' || p.mode === 'pony' || p.mode === 'wheel' || p.mode === 'ride' ? -0.78 * size : 0) + 1.95 * size; p.footY = p.headY - 1.95 * size;
  }
  /** set the hips at the height where the lower foot just touches the ground; running adds a little flight */
  plant(r, k) {
    const h = r.rx[B.hips], L = h + r.rx[B.legL], R = h + r.rx[B.legR], low = Math.min(SOLE - THIGH * Math.cos(L) - SHIN * Math.cos(L + r.rx[B.shinL]), SOLE - THIGH * Math.cos(R) - SHIN * Math.cos(R + r.rx[B.shinR]));
    r.off[1] += (-low + FLIGHT * k * k * Math.abs(Math.cos(this.phase)) - r.off[1]) * this.moveW;
  }
  /** lean into starts, stops and turns; the legs take the lean back so the feet stay put */
  leanBody(dt, r) {
    const p = this; p.push = damp(p.push, clamp((p.speed - p.wasSpeed) / Math.max(dt, 1e-3) * 0.018, -0.18, 0.22), 7, dt);
    r.tx[B.hips] += p.push; r.tx[B.legL] -= p.push; r.tx[B.legR] -= p.push; r.tx[B.head] -= p.push * 0.6;
    const l = p.lean * p.moveW; r.tz[B.hips] -= l * 0.22; r.tz[B.chest] -= l * 0.2; r.tz[B.head] += l * 0.2; r.tz[B.legL] += l * 0.12; r.tz[B.legR] += l * 0.12;
    r.ty[B.head] += clamp(wrapPi(p.moveYaw - p.yaw), -0.7, 0.7) * p.moveW + l * 0.35;
  }
  /** turn the head to a friend, a neighbour or a wish star nearby */
  lookAbout(g, dt, r) {
    const p = this; if ((p.lookT -= dt) <= 0) { p.lookT = LOOK.every; p.lookAt = this.spot(g); }
    const at = p.lookAt; let ay = 0, ax = 0;
    if (at) { const dx = at.x - p.x, dz = at.z - p.z, a = wrapPi(Math.atan2(dx, dz) - p.yaw); if (Math.abs(a) < 2.0) { ay = clamp(a, -1.1, 1.1); ax = clamp(-Math.atan2((at.headY ?? at.y + at.up) - p.headY, Math.hypot(dx, dz) + 0.3), -0.4, 0.35); } }
    p.lookY = damp(p.lookY, ay, 6, dt); p.lookX = damp(p.lookX, ax, 6, dt); const w = at ? 1 - 0.35 * p.moveW : 0.6;
    r.ty[B.head] = r.ty[B.head] * (1 - 0.6 * Math.min(1, Math.abs(p.lookY))) + p.lookY * 0.72 * w; r.ty[B.chest] += p.lookY * 0.16 * w; r.tx[B.head] += p.lookX * w;
  }
  spot(g) {
    const p = this; let best = null, bd = LOOK.friend;
    for (const q of g.players || []) { if (q === p) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd && d > 0.4) { bd = d; best = q; } }
    if (best) return best;
    bd = LOOK.neighbour; for (const n of g.npcs || []) { const d = Math.hypot(n.x - p.x, n.z - p.z); if (d < bd) { bd = d; best = n; } }
    if (best) return { x: best.x, y: best.y, z: best.z, up: 1.6 };
    const b = p.idleT > 3 && g.buddies?.at(p); if (b) return { x: b.x, y: b.y, z: b.z, up: 0 };
    const S = g.world?.stars || []; bd = LOOK.star; let k = -1; for (let i = 0; i < S.length; i++) { const s = S[i]; if (Math.abs(s[0] - p.x) > bd || Math.abs(s[2] - p.z) > bd || g.starState?.[i]) continue; const d = Math.hypot(s[0] - p.x, s[2] - p.z, s[1] - p.y - 1); if (d < bd) { bd = d; k = i; } }
    return k < 0 ? null : { x: S[k][0], y: S[k][1], z: S[k][2], up: 0 };
  }
  doFidget(dt, r) {
    const p = this; if (p.ui || p.speed > 0.35 || p.emote) return;
    if (!p.fid && p.idleT > p.fidNext) { p.fid = { n: Math.floor(Math.random() * FIDGETS), t: 0 }; p.fidNext = p.idleT + FIDGET_LEN + FIDGET_EVERY * (0.7 + Math.random() * 0.6); }
    const f = p.fid; if (!f) return; if (p.idleT < 0.1) { p.fid = null; p.fidNext = FIDGET_FIRST; return; }
    f.t += dt / FIDGET_LEN; if (f.t >= 1) p.fid = null; else fidget(r, f.n, f.t);
  }
  /** hair and skirt lag behind movement: two damped springs in the doll's own space, in small fixed steps */
  springs(dt, spin) {
    const p = this, r = p.rig, vx = (p.x - p.last[0]) / Math.max(dt, 1e-3), vy = (p.y - p.last[1]) / Math.max(dt, 1e-3), vz = (p.z - p.last[2]) / Math.max(dt, 1e-3), c = Math.cos(p.yaw), s = Math.sin(p.yaw), f = clamp(vx * s + vz * c, -14, 14), l = clamp(vx * c - vz * s, -14, 14), H = p.hairV;
    const step = p.mode === 'foot' && p.grounded ? p.moveW || 0 : 0; // each footfall gives hair and hem a little flick
    const goalF = clamp(f * 0.055 - Math.min(0, vy) * -0.03, -0.5, 0.85) + (spin ? 0.45 : 0) + Math.sin(p.phase * 2) * 0.09 * step, goalL = clamp(-l * 0.05 - p.lean * 0.6, -0.6, 0.6) + Math.sin(p.phase) * 0.16 * step, up = clamp(-vy * 0.05, -0.3, 0.9);
    const n = Math.max(1, Math.ceil(Math.min(dt, 0.1) * 60 - 0.01)), h = Math.min(dt, 0.1) / n;
    for (let i = 0; i < n; i++) { H[2] += ((goalF - H[0]) * 95 - H[2] * 8) * h; H[0] += H[2] * h; H[3] += ((goalL - H[1]) * 95 - H[3] * 8) * h; H[1] += H[3] * h; }
    const lean = r.rx[B.hips] + r.rx[B.spine] + r.rx[B.chest] + r.rx[B.head]; r.rx[B.hairA] = H[0] * 0.55 + up * 0.7 - lean * 0.45; r.rz[B.hairA] = H[1] * 0.6; r.rx[B.hairB] = H[0] * 0.75 + up * 0.6 - lean * 0.25 + H[2] * 0.02; r.rz[B.hairB] = H[1] * 0.8 + H[3] * 0.02;
    r.rx[B.skirt] = clamp(H[0] * 0.40 - r.rx[B.hips] * 0.55, -0.6, 0.6); r.rz[B.skirt] = H[1] * 0.35; r.sc[B.skirt] = 1 + clamp(up * 0.22, 0, 0.2) + (spin ? 0.12 : 0) + (p.mode !== 'foot' ? 0.06 : 0);
    if (p.mode !== 'foot' || p.emote === 'sit') r.rx[B.skirt] = -0.62;
  }
}
export const cabinSeat = (k, side) => { const a = k / CABINS * TAU; return [Math.cos(a) * WHEEL_R + side * 0.33, Math.sin(a) * WHEEL_R - 1.33, 0.05]; };
