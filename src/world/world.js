// Lays out the island: what stands where, what is solid, where stars float.
// Then cuts it all into chunks with three levels of detail for the renderer.
import { rng, noise, clamp, TAU } from '../core/math.js';
import { MeshBuilder } from '../gfx/meshbuilder.js';
import { buildTerrain, onIslet, REGIONS, CORE, N, CELL, HALF, SIZE, ROAD_HALF } from './terrain.js';
import { bakeGround, survey } from './ground.js';
import { PROPS } from './props.js';
import { CLEARINGS, cleared, layoutPlaces } from './places.js';
import { layoutPlayground } from './playground.js';
import { layoutFlight } from './flight.js';
import { homeStars } from './homes.js';
import { layoutFarm, farmClear } from './farm.js';

import { layoutCastle } from './castle.js';
import { layoutWardrobe } from './wardrobe.js';
import { layoutIsles } from './isles/index.js';
import { layoutSky } from './sky.js';
import { layoutSmall } from './small.js';
import { layoutAirship, GAMEROOM } from './airship.js';
import { layoutGameroom } from './gameroom.js';
import { layoutRail } from './rail/index.js';

export const CHUNK = 32, CN = SIZE / CHUNK;
const HC = 8, HN = SIZE / HC;
const SKY0 = 40, BAND = 48; // things that float higher than SKY0 are cut into layers of their own, so what is seen from the ground stays cheap
const TALL = 7;             // from another isle only the land, and things taller than this, are drawn

const NONE = [];
export class World {
  /** T: land that is already worked out (terrain.js: revive), for the workers */
  constructor(T = buildTerrain()) {
    this.T = T;
    this.props = []; this.lamps = []; this.stars = []; this.solids = [];
    this.hash = Array.from({ length: HN * HN }, () => []);
    this.layout();
  }
  height(x, z) { return this.T.height(x, z); }

  // ---------------------------------------------------------------- layout
  put(type, x, z, { ry = 0, s = 1, v = 0.5, y = null } = {}) {
    const def = PROPS[type], Y = y ?? this.height(x, z), c = Math.cos(ry), sn = Math.sin(ry);
    const p = { type, x, y: Y, z, ry, s, v };
    this.props.push(p);
    const tf = (a, b) => [x + (a * c + b * sn) * s, z + (-a * sn + b * c) * s];
    for (const q of def.solidsFor?.(v) ?? def.solids) {
      const [wx, wz] = tf(q.x, q.z);
      this.addSolid({ x: wx, z: wz, r: q.r ? q.r * s : 0, hx: (q.hx || 0) * s, hz: (q.hz || 0) * s, ry: ry + (q.ry || 0), y0: Y + q.y0 * s, y1: Y + q.y1 * s, soft: q.soft || 0, bounce: q.bounce || 0, platform: q.platform || 0 });
    }
    p.shadows = def.shadows.map((q) => { const [wx, wz] = tf(q.x, q.z); return { x: wx, z: wz, r: q.r * s, h: q.h * s, k: q.k, solid: q.solid }; });
    if (def.lamp) this.lamps.push([x, Y + def.lamp * s, z]);
    return p;
  }
  addSolid(s) {
    s.r ||= 0; s.hx ||= 0; s.hz ||= 0; s.ry ||= 0; s.c = Math.cos(s.ry); s.sn = Math.sin(s.ry);
    const R = s.r || Math.hypot(s.hx, s.hz); s.R = R; if (!Number.isFinite(s.x + s.z + s.y0 + s.y1 + R)) { console.warn('a solid that is nowhere was left out', s); return; } this.solids.push(s);
    const X = (s.r || Math.abs(s.c) * s.hx + Math.abs(s.sn) * s.hz) + 1.6, Z = (s.r || Math.abs(s.sn) * s.hx + Math.abs(s.c) * s.hz) + 1.6; // only the squares it really reaches: a long wall is not a big circle. 1.6 m of room for the widest thing that bumps into it, a car
    const a0 = clamp(Math.floor((s.x - X + HALF) / HC), 0, HN - 1), a1 = clamp(Math.floor((s.x + X + HALF) / HC), 0, HN - 1);
    const b0 = clamp(Math.floor((s.z - Z + HALF) / HC), 0, HN - 1), b1 = clamp(Math.floor((s.z + Z + HALF) / HC), 0, HN - 1);
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) this.hash[b * HN + a].push(s);
  }
  near(x, z) { return this.hash[clamp(Math.floor((z + HALF) / HC), 0, HN - 1) * HN + clamp(Math.floor((x + HALF) / HC), 0, HN - 1)]; }

  layout() {
    const r = rng(20261221), T = this.T, taken = [];
    const free = (x, z, rad) => { for (const t of taken) if ((t[0] - x) ** 2 + (t[1] - z) ** 2 < (t[2] + rad) ** 2) return false; return true; };
    const reserve = (x, z, rad) => taken.push([x, z, rad]);
    const place = (type, x, z, rad, o) => { reserve(x, z, rad); return this.put(type, x, z, o); };
    const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
    // keep every place where somebody starts, parks or poses free of trees
    this.spawn = [[-4, 19], [4, 19], [-7, 21], [7, 21], [0, 21]];
    this.ponySpots = [[18, 140], [30, 146], [24, 150], [-14, 24], [-96, -58], [14, -114]];
    this.carSpots = [[12, 25, 2.2], [130, 32, 0], [-118, 44, 1.2], [6, -106, 1.5]];
    this.npcSpots = [[-10, 2], [14, 4], [-15, 22], [30, 122], [146, 46], [-6, -118], [-126, 52], [-84, -72]];
    const later = () => { for (const [x, z] of [...this.ponySpots, ...this.npcSpots]) reserve(x, z, 2); for (const [x, z] of this.carSpots) reserve(x, z, 5); };
    for (const g of REGIONS.slice(0, CORE)) reserve(g.lantern[0], g.lantern[1], 5);

    // --- Ribbon Plaza
    this.fountain = place('wishfountain', 0, 10, 6);
    place('boutique', -24, 30, 8, { ry: face(-24, 30, 0, 10) });
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * TAU + 0.22, x = Math.cos(a) * 36, z = 10 + Math.sin(a) * 36;
      if (T.roadDist(x, z) < 8.2 || !free(x, z, 4.5)) continue;
      place('house', x, z, 5.5, { ry: face(x, z, 0, 10), v: (k * 0.29) % 1 });
    }
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU + 0.39, x = Math.cos(a) * 17.5, z = 10 + Math.sin(a) * 17.5;
      if (free(x, z, 1)) place(k & 1 ? 'planter' : 'topiary', x, z, 1.6, { v: k / 8 });
      const bx = Math.cos(a) * 9.5, bz = 10 + Math.sin(a) * 9.5; if (k & 1) place('bench', bx, bz, 1.4, { ry: face(bx, bz, 0, 10), v: k / 8 });
    }
    for (const [x, z, ry] of [[0, -22, 0], [28, 14, 1.4], [6, 42, 0.2], [-28, 16, 1.7]]) place('arch', x, z, 1, { ry, v: r() });

    // --- Starlace Palace
    place('palace', 0, -140, 28);
    for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) place('topiary', s * (7 + k * 5.5), -127, 1.4, { v: k / 3, s: 1.2 }); place('fountain', s * 24, -120, 4, { s: 0.6 }); }
    place('arch', 0, -112, 1, { v: 0.2 });

    // --- Pearly Cove
    const px = 170, pz = 58, out = Math.atan2(0.945, 0.327);
    place('pier', px, pz, 4, { ry: out, y: 0 }); reserve(px + 12, pz + 4, 6);
    place('wheelbase', 150, 80, 10, { ry: -0.5 }); this.wheel = { x: 150, z: 80, y: this.height(150, 80) + 11, ry: -0.5 };
    place('stage', 162, 28, 8, { ry: face(162, 28, 140, 45) }); this.stage = { x: 162, z: 28 };
    place('lighthouse', 176, -8, 5, { ry: face(176, -8, 150, 50) });
    place('sandcastle', 158, 60, 3); place('sandcastle', 171, 40, 3, { s: 0.7 });
    for (let k = 0; k < 9; k++) { const a = r() * TAU, d = 14 + r() * 26, x = 154 + Math.cos(a) * d, z = 52 + Math.sin(a) * d; if (this.height(x, z) > 0.5 && T.roadDist(x, z) > 6 && free(x, z, 2.4)) place('parasol', x, z, 2.6, { v: r(), ry: r() * TAU }); }

    // --- Pony Meadow
    place('barn', 52, 146, 9, { ry: face(52, 146, 25, 128) });
    for (let k = 0; k < 40; k++) { const a = (k / 40) * TAU, x = 25 + Math.cos(a) * 21, z = 140 + Math.sin(a) * 19; if (T.roadDist(x, z) > 6 && free(x, z, 1.2) && k % 10 !== 3) this.put('fence', x, z, { ry: -a + Math.PI / 2, s: 1.02 }); }
    for (let k = 0; k < 8; k++) { const x = 40 + r() * 22, z = 128 + r() * 8; if (free(x, z, 1.2)) place('bale', x, z, 1.2); }
    for (let k = 0; k < 90; k++) { const a = r() * TAU, d = Math.sqrt(r()) * 14, x = -14 + Math.cos(a) * d, z = 146 + Math.sin(a) * d; if (T.roadDist(x, z) > 5) this.put('sunflower', x, z, { v: r(), ry: 2.2 + r() * 0.5 }); }
    reserve(-14, 146, 13);

    // --- Mirror Lake: lily pads you can hop across to the island
    {
      const cx = -112, cz = -82;
      for (const [a, n] of [[0.44, 7], [2.4, 7], [-1.7, 7]]) for (let k = 0; k < n; k++) { const d = 8.4 + k * 2.75, w = Math.sin(k * 1.3) * 0.7; this.put('lily', cx + Math.cos(a) * d - Math.sin(a) * w, cz + Math.sin(a) * d + Math.cos(a) * w, { y: 0, v: r() }); }
      for (let k = 0; k < 16; k++) { const a = r() * TAU, d = 11 + r() * 11; this.put('lily', cx + Math.cos(a) * d, cz + Math.sin(a) * d, { y: 0, v: r(), s: 0.7 + r() * 0.5 }); }
      reserve(cx, cz, 30);
    }

    // --- stairway of clouds: bounce, glide, bounce, glide
    this.clouds = [[-32, 17, -40], [-14, 27, -60], [12, 37, -74], [40, 46, -84], [66, 54, -92], [-36, 17, 62], [-60, 27, 74], [-90, 36, 72]];
    for (const [k, [x, y, z]] of this.clouds.entries()) {
      this.put('cloud', x, z, { y, v: (k * 0.31) % 1 });
      this.put('bouncer', x - 1.4, z + 2.0, { y, s: 0.62, v: (k * 0.27) % 1 });
    }
    for (const [x, z] of [[-27, -30], [-28, 56]]) place('bouncer', x, z, 3, { v: r() });

    // --- road lamps
    for (const road of T.roads) for (let k = 8, side = 1; k < road.length - 6; k += 13, side = -side) {
      const a = road[k], b = road[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      const x = a[0] - dz / l * side * (ROAD_HALF + 1.2), z = a[1] + dx / l * side * (ROAD_HALF + 1.2);
      if (T.roadDist(x, z) > ROAD_HALF + 0.6 && free(x, z, 1.6)) place('lamp', x, z, 1.5);
    }

    // --- everything that simply grows
    later(); let made = 0;
    for (let k = 0; k < 9000 && made < 760; k++) {
      const a = r() * TAU, d = Math.sqrt(r()) * 212, x = Math.cos(a) * d, z = Math.sin(a) * d, h = T.old.height(x, z);
      if (h < 1.1 || onIslet(x, z) || T.roadDist(x, z) < 6.2 || Math.hypot(x, z - 10) < 28 || Math.hypot(x, z + 140) < 29) continue;
      const q = (g) => Math.hypot(x - g.x, z - g.z), R = REGIONS, v = r(), t = r();
      const slope = 1 - T.old.normal(x, z)[1];
      let type, rad = 2.4, s = 0.85 + r() * 0.4;
      if (q(R[2]) < 62) { if (q(R[2]) < 9 || slope > 0.42) continue; type = t < 0.62 ? 'pine' : t < 0.84 ? 'crystal' : 'rock'; rad = 2; }
      else if (q(R[5]) < 50) { type = t < 0.42 ? 'bigshroom' : t < 0.52 ? 'bouncer' : t < 0.9 ? 'glowshroom' : 'bush'; rad = type === 'bigshroom' ? 3.6 : type === 'bouncer' ? 3 : 1.3; if (type === 'bigshroom') s = 0.7 + r() * 0.6; }
      else if (h < 2.3) { type = t < 0.5 ? 'palm' : t < 0.86 ? 'shell' : 'rock'; rad = type === 'palm' ? 3 : 1.2; if (type === 'shell') s *= 0.5; }
      else if (q(R[4]) < 38) { if (t > 0.35) continue; type = t < 0.2 ? 'bush' : 'blossom'; }
      else if (q(R[0]) < 52 && t < 0.4) { type = 'bush'; rad = 1.4; }
      else {
        if (slope > 0.2 || noise(x * 0.05 + 3, z * 0.05) < 0.3) continue;
        type = t < 0.56 ? 'blossom' : t < 0.78 ? 'swirl' : t < 0.92 ? 'bush' : t < 0.98 ? 'rock' : 'bouncer';
      }
      if (!free(x, z, rad * 0.75)) continue;
      // the newer places clear their own ground. Dice and space are used up as before,
      // so every tree elsewhere stays exactly where children know it.
      const ry = r() * TAU; made++; reserve(x, z, rad * 0.75);
      if (!cleared(x, z) && !farmClear(x, z) && T.pathDist(x, z) > 5.4 && Math.hypot(x, z + 170) > 15) this.put(type, x, z, { v, s, ry });
    }

    // --- wish stars
    const star = (x, z, up = 1.3, y = null) => this.stars.push([x, (y ?? Math.max(0, this.surface(x, z, 99))) + up, z]);
    for (const [x, y, z] of this.clouds) { star(x, z, 1.5, y); star(x + 2.4, z + 1.5, 1.5, y); }
    for (const road of T.roads) for (let k = 16; k < road.length; k += 30) star(road[k][0], road[k][1]);
    for (const g of REGIONS.slice(0, CORE)) for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + g.x, d = 13 + (k % 3) * 7; star(g.x + Math.cos(a) * d, g.z + Math.sin(a) * d); }
    for (let k = 0; k < 5; k++) star(px + Math.sin(out) * (6 + k * 6), pz + Math.cos(out) * (6 + k * 6));
    homeStars(this, star); // one over every roof

    layoutPlaces(this, star); // after the old stars, with its own dice
    layoutPlayground(this, star); // the playthings by spawn: placed last, with no dice, so nothing else moves
    layoutFlight(this); // sky rings and updraft flowers: nothing solid, no dice
    layoutFarm(this, star); // the farm by the barn: after that, also with no dice
    layoutCastle(this, star); // the rest of the castle round the palace
    layoutWardrobe(this);     // the dressing place beside the spawn
    layoutIsles(this, star); // the far isles, each from its own file
    layoutSky(this, star);   // everything high above
    layoutSmall(this, star); // the little islands, floating gardens and greenery: last, with their own dice
    layoutAirship(this, star); // the great airship by the first island
    layoutGameroom(this, GAMEROOM, star); // and the games in it
    const first = this.props[this.smallFrom];
    layoutRail(this, star);  // the Starfall Express, last: it makes room among the trees and moves nothing else
    if (first) this.smallFrom = this.props.indexOf(first); // some trees before it made room
  }

  // ---------------------------------------------------------------- physics queries
  inside(s, x, z, r = 0) {
    const dx = x - s.x, dz = z - s.z;
    if (s.r) return dx * dx + dz * dz < (s.r + r) ** 2;
    const lx = dx * s.c - dz * s.sn, lz = dx * s.sn + dz * s.c;
    return Math.abs(lx) < s.hx + r && Math.abs(lz) < s.hz + r;
  }
  /** highest walkable surface at or below y+step */
  surface(x, z, y, step = 0.6) {
    let h = this.height(x, z); this.hit = null;
    for (const s of this.near(x, z)) if (s.y1 > h && s.y1 <= y + step && this.inside(s, x, z)) { h = s.y1; this.hit = s; }
    return h;
  }
  /** slide a circle out of walls. p = {x,y,z} mutated */
  push(p, r, tall = 1.3, step = 0.6) {
    let hit = false;
    for (const s of this.near(p.x, p.z)) {
      if (s.y1 <= p.y + step || s.y0 >= p.y + tall || (s.soft && r > 1.2)) continue; // soft: a mound of earth. Cars drive up it
      const dx = p.x - s.x, dz = p.z - s.z;
      if (s.r) {
        const R = s.r + r, d2 = dx * dx + dz * dz; if (d2 >= R * R) continue;
        const d = Math.sqrt(d2) || 1e-3; p.x = s.x + dx / d * R; p.z = s.z + dz / d * R; hit = true;
      } else {
        let lx = dx * s.c - dz * s.sn, lz = dx * s.sn + dz * s.c; const X = s.hx + r, Z = s.hz + r;
        if (Math.abs(lx) >= X || Math.abs(lz) >= Z) continue;
        if (X - Math.abs(lx) < Z - Math.abs(lz)) lx = Math.sign(lx || 1) * X; else lz = Math.sign(lz || 1) * Z;
        p.x = s.x + lx * s.c + lz * s.sn; p.z = s.z - lx * s.sn + lz * s.c; hit = true;
      }
    }
    return hit;
  }
  blocked(x, y, z) {
    if (y < this.height(x, z) + 0.25) return true;
    for (const s of this.near(x, z)) if (y > s.y0 && y < s.y1 && (s.R > 1.4) && this.inside(s, x, z, 0.25)) return true;
    return false;
  }

  // ---------------------------------------------------------------- baking
  /** the ground picture and the meadow mask: all of it, or only rows v0..v1 */
  bake(v0, v1) { return bakeGround(this.T, this.props, PROPS, this.solids, v0, v1); }
  glowAt(x, z, y = null) { let g = 0; for (const l of this.lampsNear(x, z)) { if (y !== null && Math.abs(l[1] - y) > 24) continue; const dx = l[0] - x, dz = l[2] - z, d = dx * dx + dz * dz; if (d < 121) g = Math.max(g, (1 - Math.sqrt(d) / 11) ** 1.6); } return g; }
  lampsNear(x, z) { // lamps sorted into 16 m squares once: asking every lamp for every vertex took seconds on the larger map
    const C = 16, n = SIZE / C; if (this.lampN !== this.lamps.length) { this.lampN = this.lamps.length; this.lampBy = new Map(); for (const l of this.lamps) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = (Math.floor((l[2] + HALF) / C) + a) * n + Math.floor((l[0] + HALF) / C) + b; if (!this.lampBy.has(k)) this.lampBy.set(k, []); this.lampBy.get(k).push(l); } }
    return this.lampBy.get(Math.floor((z + HALF) / C) * n + Math.floor((x + HALF) / C)) || NONE;
  }

  /** the whole island as {data, index, chunks, verts}, or only the rows of chunks c0..c1 (joinMeshes puts such strips together). Yields progress 0..1 */
  * mesh(c0 = 0, c1 = CN) {
    const cell = (v) => clamp(Math.floor((v + HALF) / CHUNK), 0, CN - 1);
    const by = Array.from({ length: CN * CN }, () => []), high = new Map();
    for (const p of this.props) {
      const cx = cell(p.x), cz = cell(p.z); if (cz < c0 || cz >= c1) continue;
      if (p.y > SKY0 && p.y - this.height(p.x, p.z) > 20) { const key = [cx, cz, Math.floor(p.y / BAND)].join(); if (!high.has(key)) high.set(key, { cx, cz, list: [] }); high.get(key).list.push(p); }
      else by[cz * CN + cx].push(p);
    }
    const parts = [], chunks = []; let vtx = 0, idx = 0;
    const cut = (list, cx, cz, lo, hi, land) => { // one chunk: three levels of detail, and a fourth that is the start of the third
      const x0 = cx * CHUNK - HALF + 16, z0 = cz * CHUNK - HALF + 16, lods = []; let top = hi, low = lo, rad = land ? CHUNK * 0.72 : 1, far = 0;
      for (let d = 0; d < 3; d++) {
        const m = new MeshBuilder();
        if (land) this.meshTerrain(m, cx, cz, d === 1 && this.paved(cx, cz) ? 1 : 1 << d, d < 2);
        const ground = m.i.length; // ground first, then props: the keyhole only ever cuts props
        m.set({ ground: 0 }); far = ground;
        const build = (p) => {
          const v0 = m.count; m.set({ glow: this.glowAt(p.x, p.z, p.y) * 0.8, sway: 0, gloss: 0, sparkle: 0, emissive: 0 });
          m.ao = [p.y, p.y + 1.4 * p.s, 0.8];
          m.push(p.x, p.y, p.z, p.ry, p.s); PROPS[p.type].build(m, d, p.v); m.pop();
          if (d === 1) { let t = -1e9; for (let k = v0 * 3; k < m.count * 3; k += 3) { const X = m.p[k] - x0, Y = m.p[k + 1], Z = m.p[k + 2] - z0; if (Y > t) t = Y; if (Y > top) top = Y; if (!land && Y < low) low = Y; const r = X * X + Z * Z; if (r > rad * rad) rad = Math.sqrt(r); } p.tall = t - p.y > TALL || !land || p.type === 'railbed'; }
        };
        if (d < 2) for (const p of list) build(p);
        else { for (const p of list) if (p.tall) build(p); far = m.i.length; for (const p of list) if (!p.tall) build(p); }
        const P = m.packStatic(); for (let k = 0; k < P.index.length; k++) P.index[k] += vtx;
        parts.push(P); lods.push({ first: idx, count: P.index.length, ground, verts: P.count }); vtx += P.count; idx += P.index.length;
      }
      lods.push({ ...lods[2], count: far });
      chunks.push({ x: x0, y: (low + top) / 2, z: z0, r: Math.hypot(rad, (top - low) / 2), h: (top - low) / 2, land, lods });
    };
    for (let cz = c0; cz < c1; cz++) {
      for (let cx = 0; cx < CN; cx++) {
        const list = by[cz * CN + cx], step = CHUNK / CELL; let lo = 1e9, hi = -1e9;
        for (let j = 0; j <= step; j++) for (let i = 0; i <= step; i++) { const h = this.T.H[(cz * step + j) * N + cx * step + i]; lo = Math.min(lo, h); hi = Math.max(hi, h); }
        if (hi < -4.5 && !list.length) continue;
        cut(list, cx, cz, lo, hi, hi >= -4.5);
      }
      yield (cz + 1 - c0) / (c1 - c0) * 0.9;
    }
    for (const { cx, cz, list } of high.values()) cut(list, cx, cz, 1e9, -1e9, false);
    yield 1;
    const data = new Uint8Array(vtx * 24), index = new Uint32Array(idx); let a = 0, b = 0;
    for (const P of parts) { data.set(P.data, a); a += P.data.length; index.set(P.index, b); b += P.index.length; }
    return { data, index, chunks, verts: vtx };
  }
  /** does the edge of a road or a paved circle run through this chunk? Then its middle distance keeps the small triangles, or the kerb would zigzag */
  paved(cx, cz) {
    const look = this.look ??= survey(), T = this.T; for (let j = 0; j <= 32; j += 2) for (let i = 0; i <= 32; i += 2) { const x = cx * CHUNK - HALF + i, z = cz * CHUNK - HALF + j, h = T.height(x, z); if (h > -1 && Math.abs(look(x, z, h, 0, T.paveDist(x, z)).pave) < 2.5) return true; } return false;
  }
  /**
   * The land of one chunk. Its corners carry what the ground is made of, where a prop has its colour:
   *   colour: r metres to the edge of the paving (0.5 is the edge, 12 m from 0 to 1) · g sand · b rock      material: sway how lush, gloss how wet, sparkle snow
   */
  meshTerrain(m, cx, cz, st, near = true) {
    const n = CHUNK / CELL / st, x0 = cx * CHUNK - HALF, z0 = cz * CHUNK - HALF, nrm = [0, 1, 0], base = m.count, w = n + 1, look = this.look ??= survey(), T = this.T;
    m.ao = null;
    const at = (i, j, drop) => {
      const x = x0 + i * st * CELL, z = z0 + j * st * CELL; T.normal(x, z, nrm);
      m.glow = this.glowAt(x, z); const h = T.H[(cz * CHUNK / CELL + j * st) * N + cx * CHUNK / CELL + i * st], o = look(x, z, h, 1 - nrm[1], T.paveDist(x, z));
      if (!near) o.pave = 9; // big triangles cannot follow a road: far away the picture alone shows it
      m.set({ ground: 1, sway: Math.max(0, o.grow), gloss: o.wet, sparkle: o.snow }).color([0.5 + o.pave / 12, o.sand, o.rock]);
      return m.v(x, h - drop, z, nrm[0], nrm[1], nrm[2]);
    };
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) at(i, j, 0);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = base + j * w + i; m.tri(q, q + w, q + 1); m.tri(q + 1, q + w, q + w + 1); }
    const drop = 0.7 * st, skirt = (f) => { // hides cracks between detail levels
      let pa = null, pb = null;
      for (let k = 0; k <= n; k++) { const [i, j] = f(k), a = base + j * w + i, b = at(i, j, drop); if (pa !== null) { m.quadI(pa, a, b, pb); m.quadI(pb, b, a, pa); } pa = a; pb = b; }
    };
    skirt((k) => [k, 0]); skirt((k) => [k, n]); skirt((k) => [0, k]); skirt((k) => [n, k]);
  }
}

/** strips of the island, each made on its own, become one again */
export function joinMeshes(list) {
  let verts = 0, idx = 0; for (const M of list) { verts += M.verts; idx += M.index.length; }
  const data = new Uint8Array(verts * 24), index = new Uint32Array(idx), chunks = []; let v = 0, q = 0;
  for (const M of list) {
    data.set(M.data, v * 24); for (let k = 0; k < M.index.length; k++) index[q + k] = M.index[k] + v;
    for (const c of M.chunks) { for (const l of c.lods) l.first += q; chunks.push(c); } v += M.verts; q += M.index.length;
  }
  return { data, index, chunks, verts };
}
