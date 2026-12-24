// Animation is a set of functions that aim joints; Rig.ease() blends whatever they ask for.
// Signs: legs/arms swing FORWARD with negative x. Left arm lifts sideways with +z, right arm with -z.
import { B } from './doll.js';
import { P } from './friends.js';
const { sin, cos, max, abs, PI } = Math;
export const LEG = 0.70;                                  // hip to sole, metres
const KNEE = 0.4;                                           // the knee leads, so a swinging foot clears the ground
const swing = (k, stride) => (0.35 + 0.62 * k) * stride;   // how far a leg swings, radians
/** metres covered by one step at this speed, so the phase can follow the ground and feet do not slide */
export const strideLength = (k, stride) => Math.max(0.3, 2 * LEG * sin(swing(k, stride)) * (1 + 0.6 * k * k));
/** little things a child does while standing about. u runs 0..1; added on top of idle */
export const FIDGETS = 4;
export function fidget(r, n, u) {
  const e = sin(Math.min(1, u * 3, (1 - u) * 3) * PI / 2);
  if (n === 0) { r.ty[B.head] += sin(u * PI * 2) * 0.75 * e; r.ty[B.chest] += sin(u * PI * 2) * 0.18 * e; }                  // a good look around
  else if (n === 1) { const h = abs(sin(u * PI * 4)) * e; r.toff[1] += h * 0.07; r.tz[B.armL] += 0.35 * e; r.tz[B.armR] -= 0.35 * e; r.tx[B.head] -= 0.1 * e; } // tiptoe bounce
  else if (n === 2) { r.tz[B.armR] -= 2.15 * e; r.tz[B.foreR] += (-1.5 + 0.2 * sin(u * PI * 8)) * e; r.tz[B.head] += 0.16 * e; r.tz[B.hips] += 0.05 * e; }          // tidy the hair
  else { const s = sin(u * PI * 3) * e; r.tx[B.armL] += 0.55 * s; r.tx[B.armR] += 0.55 * s; r.tx[B.chest] += 0.07 * s; r.toff[1] -= abs(s) * 0.015; }             // swing the arms
}
const min0 = (v) => Math.min(0, v);
const mirror = (r, up, z, x = 0, fx = 0, fz = 0) => { r.set(B.armL, x, 0, z); r.set(B.armR, x, 0, -z); r.set(B.foreL, fx, 0, fz); r.set(B.foreR, fx, 0, -fz); };

export const POSES = {
  // w: which leg carries the weight
  idle(r, t) { const b = sin(t * 1.9), w = max(-1, Math.min(1, sin(t * 0.45) * 2.2)); r.set(B.spine, 0.01 * b); r.set(B.chest, 0.015 * b, 0, 0.02 * sin(t * 0.9));
    r.set(B.head, 0.03 * sin(t * 0.7), 0.16 * sin(t * 0.43), 0.05 * sin(t * 0.8)); mirror(r, 0, 0.17 + 0.02 * b, 0.04, -0.22, 0.05); r.set(B.hips, 0, w * 0.04, -w * 0.055); r.set(B.spine, 0.01 * b, 0, w * 0.045); r.set(B.legL, min0(w) * 0.12, 0.08, 0.035 + w * 0.055); r.set(B.legR, -max(0, w) * 0.12, -0.08, -0.035 + w * 0.055); r.set(B.shinL, -min0(w) * 0.26); r.set(B.shinR, max(0, w) * 0.26); r.toff[0] = w * 0.022; r.toff[1] = -0.004 * b - abs(w) * 0.006; },
  // the feet are planted: the hips drop by as much as the slanted stance leg is short (see strideLength)
  run(r, t, o) { // o.k 0..1 speed, o.phase, o.stride
    const k = o.k, A = swing(k, o.stride), f = o.phase, s = sin(f), c = cos(f), lag = sin(f - 0.9);
    const g = 0.2 * s + 0.8 * Math.asin(s) * 2 / PI; // nearly a triangle wave: the standing leg sweeps back at a steady pace
    r.set(B.legL, -g * A, 0, 0.02); r.set(B.legR, g * A, 0, -0.02); r.set(B.shinL, 0.12 + max(0, cos(f + KNEE)) * 1.35 * (0.3 + 0.7 * k) * o.stride); r.set(B.shinR, 0.12 + max(0, -cos(f + KNEE)) * 1.35 * (0.3 + 0.7 * k) * o.stride);
    r.set(B.armL, s * 0.75 * (0.35 + 0.65 * k), 0, 0.24); r.set(B.armR, -s * 0.75 * (0.35 + 0.65 * k), 0, -0.24); r.set(B.foreL, -0.35 - 0.75 * k + lag * 0.30 * k); r.set(B.foreR, -0.35 - 0.75 * k - lag * 0.30 * k);
    r.set(B.hips, 0.04 + 0.12 * k, s * 0.11, s * 0.04); r.set(B.spine, 0, 0, -s * 0.025); r.set(B.chest, 0.02, -s * 0.2, -s * 0.015); r.set(B.head, -0.10 * k + abs(c) * 0.03 * k, s * 0.07, -s * 0.02);
    r.toff[0] = -c * 0.028 * (1 - k * 0.6); r.toff[1] = -LEG * (1 - cos(s * A)) * (1 - 0.75 * k) + abs(c) * 0.035 * k;
  },
  skate(r, t, o) { const s = sin(o.phase * 0.42), a = o.lean || 0; r.set(B.hips, 0.24, s * 0.18, -a * 0.35 + s * 0.05); r.set(B.legL, -0.38 + max(0, s) * 0.75, 0, 0.10 + max(0, s) * 0.32); r.set(B.legR, -0.38 + max(0, -s) * 0.75, 0, -0.10 - max(0, -s) * 0.32); r.set(B.shinL, 0.62 - max(0, s) * 0.35); r.set(B.shinR, 0.62 - max(0, -s) * 0.35); r.set(B.armL, s * 0.7, 0, 0.75); r.set(B.armR, -s * 0.7, 0, -0.75); r.set(B.foreL, -0.35); r.set(B.foreR, -0.35); r.set(B.head, -0.16); r.toff[1] = -0.075; },
  // rising blends into falling by speed, so the top of a jump has no pop
  air(r, t, o) { const q = Math.min(1, max(0, ((o.vy || 0) + 3) / 7)); POSES.fall(r, t); r.keep(); POSES.jump(r); r.mix(q * q * (3 - 2 * q)); },
  // twirl in the air: everything tucks in
  tuck(r) { r.set(B.legL, -1.0, 0, 0.04); r.set(B.legR, -0.7, 0, -0.04); r.set(B.shinL, 1.5); r.set(B.shinR, 1.3); r.set(B.armL, -0.5, 0, 1.1); r.set(B.armR, -0.5, 0, -1.1); r.set(B.foreL, -1.1); r.set(B.foreR, -1.1); r.set(B.head, 0.12); },
  jump(r) { r.set(B.legL, -0.95); r.set(B.shinL, 1.25); r.set(B.legR, 0.25); r.set(B.shinR, 0.45); r.set(B.armL, -0.3, 0, 2.35); r.set(B.armR, -0.3, 0, -2.35); r.set(B.chest, -0.10); r.set(B.head, -0.15); },
  fall(r, t) { const w = sin(t * 9) * 0.12; r.set(B.legL, -0.35); r.set(B.shinL, 0.6); r.set(B.legR, 0.15); r.set(B.shinR, 0.5); r.set(B.armL, 0, 0, 1.85 + w); r.set(B.armR, 0, 0, -1.85 - w); r.set(B.head, 0.12); },
  glide(r, t, o) { const f = sin(t * 5.2), a = o.lean || 0; r.set(B.hips, 0.72, 0, -a * 0.5); r.set(B.chest, -0.22); r.set(B.head, -0.42); r.set(B.legL, 0.30 + 0.06 * f, 0, 0.05); r.set(B.legR, 0.18 - 0.06 * f, 0, -0.05); r.set(B.shinL, 0.35); r.set(B.shinR, 0.62); r.set(B.armL, -0.35, 0, 1.45 + 0.08 * f); r.set(B.armR, -0.35, 0, -1.45 - 0.08 * f); r.set(B.foreL, -0.15); r.set(B.foreR, -0.15); },
  swim(r, t, o) { const f = t * (2.5 + 3 * o.k), s = sin(f); r.set(B.hips, 0.3 + 0.7 * o.k); r.set(B.head, -0.3 - 0.45 * o.k); r.set(B.armL, -1.3 + s * 0.6, 0, 0.9 + 0.4 * cos(f)); r.set(B.armR, -1.3 + s * 0.6, 0, -0.9 - 0.4 * cos(f)); r.set(B.legL, sin(f * 2) * 0.35); r.set(B.legR, -sin(f * 2) * 0.35); r.set(B.shinL, 0.3); r.set(B.shinR, 0.3); r.toff[1] = -0.36 + 0.03 * s; },
  sit(r, t, o) { const h = o && o.hold; r.set(B.hips, -0.08); r.set(B.chest, 0.06, 0, 0.05 * sin(t * 2.2)); r.set(B.head, 0.02, 0.22 * sin(t * 0.6 + (o ? o.seed : 0)), 0.06 * sin(t * 2.2)); r.set(B.legL, -1.50, 0, 0.06); r.set(B.legR, -1.50, 0, -0.06); r.set(B.shinL, 1.15); r.set(B.shinR, 1.15); if (h) { const s = o.steer || 0; r.set(B.armL, -1.05 - s * 0.2, 0, 0.12); r.set(B.armR, -1.05 + s * 0.2, 0, -0.12); r.set(B.foreL, -0.5); r.set(B.foreR, -0.5); } else mirror(r, 0, 0.16, -0.45, -0.5); },
  ride(r, t, o) { r.set(B.hips, 0.10 + 0.05 * sin(o.phase * 2)); r.set(B.chest, -0.04); r.set(B.head, -0.05, 0.1 * sin(t * 0.8)); r.set(B.legL, -0.95, 0.2, 0.62); r.set(B.legR, -0.95, -0.2, -0.62); r.set(B.shinL, 1.15); r.set(B.shinR, 1.15); mirror(r, 0, 0.10, -0.85, -0.55); },
  wave(r, t) { POSES.idle(r, t); r.set(B.armR, 0, 0, -2.55); r.set(B.foreR, 0, 0, -0.35 + 0.45 * sin(t * 9)); r.set(B.head, 0, 0, -0.12); },
  cheer(r, t) { const h = abs(sin(t * 6)); mirror(r, 0, 2.65 + 0.15 * h, -0.1, -0.2); r.set(B.legL, -0.2 * h, 0, 0.08); r.set(B.legR, -0.2 * h, 0, -0.08); r.set(B.shinL, 0.4 * h); r.set(B.shinR, 0.4 * h); r.set(B.head, -0.18); r.toff[1] = h * 0.12; },
  pose(r, t, o) { const n = (o && o.seed || 0) % 4; POSES.idle(r, t * 0.3); if (n === 0) { r.set(B.armL, -0.2, 0, 0.62); r.set(B.foreL, -0.3, 0, -1.7); r.set(B.armR, 0, 0, -2.5); r.set(B.hips, 0, 0, 0.09); r.set(B.head, 0, 0, -0.14); } else if (n === 1) { mirror(r, 0, 0.85, -1.15, -1.75, -0.3); r.set(B.head, 0, 0, 0.18); r.set(B.legR, 0.35); r.set(B.shinR, 1.1); } else if (n === 2) { mirror(r, 0, 2.55, -0.1, -0.1); r.set(B.legL, -0.5); r.set(B.shinL, 1.1); } else { mirror(r, 0, 0.72, 0, -0.2, -1.65); r.set(B.hips, 0, 0.25, -0.08); r.set(B.head, 0, -0.2, 0.1); } },
  // added on top of whatever the body is doing, right after touching down
  crouch(r, k) { r.tx[B.legL] -= 0.65 * k; r.tx[B.legR] -= 0.65 * k; r.tx[B.shinL] += 1.3 * k; r.tx[B.shinR] += 1.3 * k; r.tx[B.chest] += 0.18 * k; r.tz[B.armL] += 0.55 * k; r.tz[B.armR] -= 0.55 * k; r.toff[1] -= 0.17 * k; },
  // parade walk: a run with one arm waving high in time with the song
  march(r, t, o) { POSES.run(r, t, o); const s = sin(o.beat * PI); r.set(B.armR, -0.2, 0, -2.45 - 0.35 * s); r.set(B.foreR, -0.25, 0, 0.3 * s); r.set(B.head, -0.14, 0, 0.1 * s); r.toff[1] += abs(s) * 0.05; },
  // dances run on the song's beat (b = beats since the song began), so everyone everywhere is in time
  dance(r, t, o) {
    const b = o.beat, p = b * PI, s = sin(p), c = cos(p), h = abs(s), n = o.move % 4;
    if (n === 0) { r.set(B.hips, 0, 0.18 * s, 0.13 * s); r.set(B.chest, 0, -0.14 * s, -0.16 * s); r.set(B.head, 0, 0, 0.14 * s); r.set(B.armL, -0.9, 0, 0.55 + 0.6 * max(0, s)); r.set(B.armR, -0.9, 0, -0.55 - 0.6 * max(0, -s)); r.set(B.foreL, -1.2); r.set(B.foreR, -1.2); r.set(B.legL, -0.25 * h, 0, 0.07); r.set(B.legR, -0.25 * h, 0, -0.07); r.set(B.shinL, 0.5 * h); r.set(B.shinR, 0.5 * h); r.toff[1] = -0.045 * h; r.toff[0] = 0.06 * s; }
    else if (n === 1) { const u = s > 0; r.set(B.hips, 0, 0, 0.15 * s); r.set(B.armR, -0.25, 0, u ? -2.65 : -0.45); r.set(B.foreR, u ? 0 : -1.1, 0, 0); r.set(B.armL, 0, 0, 0.75); r.set(B.foreL, -0.4, 0, -1.6); r.set(B.head, u ? -0.25 : 0.05, u ? -0.3 : 0.1, 0); r.set(B.legL, -0.12, 0, 0.16); r.set(B.legR, -0.12, 0, -0.16); r.set(B.shinL, 0.25 * h); r.set(B.shinR, 0.25 * h); r.toff[1] = -0.035 * h; }
    else if (n === 2) { mirror(r, 0, 1.50 + 0.2 * s, -0.1, -0.15, 0.2); r.set(B.legR, -0.35, 0, -0.55); r.set(B.shinR, 1.5); r.set(B.head, -0.12, 0, 0.1 * c); r.toff[1] = 0.03 * h; }
    else { mirror(r, 0, 0.55, -1.0, -1.9 + 0.25 * s, 0); r.set(B.legL, -0.55 * h); r.set(B.legR, -0.55 * h); r.set(B.shinL, 1.1 * h); r.set(B.shinR, 1.1 * h); r.set(B.head, 0.12 * s, 0, 0.1 * c); r.toff[1] = 0.19 * h - 0.05; }
  },
};

export const PONY_POSES = {
  stand(r, t) { r.set(P.neck, 0.05 + 0.05 * sin(t * 0.8)); r.set(P.head, 0.04 * sin(t * 1.1), 0.25 * sin(t * 0.37)); r.set(P.tailA, 0.1, 0.3 * sin(t * 1.7)); r.set(P.tailB, 0, 0.3 * sin(t * 1.7 - 0.7)); r.set(P.wingL, 0, 0.5, 1.15); r.set(P.wingR, 0, -0.5, -1.15); },
  graze(r, t) { PONY_POSES.stand(r, t); r.set(P.neck, 1.15 + 0.06 * sin(t * 3)); r.set(P.head, 0.35); },
  gallop(r, t, o) { const f = o.phase, k = o.k, A = 0.35 + 0.5 * k; const leg = (U, K, q) => { r.set(U, -sin(f + q) * A); r.set(K, 0.15 + max(0, cos(f + q)) * 1.1 * k); }; leg(P.FL, P.fl, 0); leg(P.FR, P.fr, 0.6); leg(P.BL, P.bl, PI); leg(P.BR, P.br, PI + 0.6); r.set(P.body, 0.07 * k * sin(f + 0.5)); r.set(P.neck, 0.12 * k + 0.10 * sin(f)); r.set(P.head, -0.06 * sin(f)); r.set(P.tailA, -0.55 * k, 0.12 * sin(f)); r.set(P.tailB, -0.25 * k, 0.2 * sin(f - 0.8)); r.toff[1] = abs(sin(f)) * 0.09 * k; r.set(P.wingL, 0, 0.35, 1.0); r.set(P.wingR, 0, -0.35, -1.0); },
  fly(r, t, o) { const f = t * (o.up ? 13 : 6), w = sin(f); r.set(P.wingL, 0, 0, 0.15 + w * 0.75); r.set(P.wingR, 0, 0, -0.15 - w * 0.75); r.set(P.FL, -0.9 + 0.1 * w); r.set(P.fl, 1.3); r.set(P.FR, -0.55 - 0.1 * w); r.set(P.fr, 1.1); r.set(P.BL, 0.55); r.set(P.bl, 0.4); r.set(P.BR, 0.75); r.set(P.br, 0.3); r.set(P.body, o.up ? -0.22 : 0.04); r.set(P.neck, 0.12); r.set(P.tailA, -0.5, 0.2 * sin(t * 2)); r.set(P.tailB, -0.2, 0.3 * sin(t * 2 - 0.8)); r.toff[1] = 0.05 * w; },
  dance(r, t, o) { const s = sin(o.beat * PI), h = abs(s); PONY_POSES.stand(r, t); r.set(P.head, 0.2 * s, 0, 0.25 * s); r.set(P.neck, 0.12 * h); r.set(P.FL, -0.8 * max(0, s)); r.set(P.fl, 1.2 * max(0, s)); r.set(P.FR, -0.8 * max(0, -s)); r.set(P.fr, 1.2 * max(0, -s)); r.set(P.tailA, 0, 0.6 * s); r.toff[1] = 0.05 * h; },
};
