// The little places in the empty sea and in the low sky: where they are, and the shape of the sea floor under them.
// Pure numbers, no props: terrain.js reads this before anything is built. The first island's land (inside 213 m) never changes.
import { lerp, smooth } from '../core/math.js';
import { heartOutline, starOutline } from '../gfx/meshbuilder.js';

/** The railway runs round the world between these two distances from the middle: nothing of ours stands there. */
export const RAIL = [238, 268];

/** islets that stand on the sea floor. r = how far the dry land reaches, top = height of the flat middle.
 *  Inside a shape, more than 4 m from its edge, the ground is exactly `top`: that is where things are built. */
export const SMALL = [
  { id: 'shell', name: 'Big Shell Sandbar', x: 60, z: 284, r: 13, top: 1.35, shape: 'oval', b: 8 },
  { id: 'heart', name: 'Heartring Atoll', x: 187, z: 351, r: 20, top: 2.2, shape: 'heart' },
  { id: 'star', name: 'Starfish Shoals', x: -59, z: 421, r: 19, top: 1.35, shape: 'star' },
  { id: 'mush', name: 'Boing Isle', x: -35, z: 283, r: 12, top: 2.4 },
  { id: 'volcano', name: 'Petal Volcano', x: -325, z: 99, r: 18, top: 2.2, shape: 'volcano' },
  { id: 'cat', name: 'Sleepy Cat Rock', x: -256, z: 208, r: 15, top: 2.4 },
  { id: 'teacup', name: 'Teacup Isle', x: -284, z: -25, r: 12, top: 2.2 },
  { id: 'stones', name: 'Chiming Stones', x: -435, z: -123, r: 14, top: 2.8 },
  { id: 'forest', name: 'Thimblewood', x: 328, z: 34, r: 19, top: 2.8 },
  { id: 'light', name: 'Peppermint Light', x: 414, z: -58, r: 11, top: 3.2 },
  { id: 'arch', name: 'Keyhole Arch', x: 274, z: 100, r: 18, top: 2.4, shape: 'twin', gap: 11, lobe: 8, ry: 0.4 },
  { id: 'twins', name: 'Rainbow Twins', x: 399, z: 130, r: 21, top: 2.8, shape: 'twin', gap: 12.5, lobe: 8.5, ry: -1.25 },
  { id: 'swing', name: 'Swingpalm Cay', x: 236, z: -236, r: 10, top: 2.0 },
  { id: 'geode', name: 'Glimmer Geode', x: 0, z: -300, r: 12, top: 2.4 },
  { id: 'bottle', name: 'Message Beach', x: -183, z: -218, r: 11, top: 1.4, shape: 'oval', b: 8 },
  { id: 'paper', name: 'Paper Boat Cove', x: -216, z: -398, r: 13, top: 1.6 },
  { id: 'pads', name: 'Hopscotch Stones', x: -298, z: 331, r: 7, top: 1.5 },
];

/** islets that float. y is the lawn you land on. */
export const FLOATS = [
  { id: 'cascade', name: 'Cascade Garden', x: 286, z: 50, y: 36, r: 13 },
  { id: 'roots', name: 'Dangleroot Grove', x: 159, z: -177, y: 30, r: 11 },
  { id: 'lantern', name: 'Lantern Lift', x: 57, z: 325, y: 44, r: 9 },
  { id: 'teapot', name: 'Teapot Pour', x: -258, z: 66, y: 22, r: 10 },
  { id: 'moon', name: 'Moon Nest', x: -167, z: 199, y: 33, r: 9 },
  { id: 'gazebo', name: 'Sky Gazebo', x: -225, z: -120, y: 40, r: 10 },
  { id: 'comet', name: 'Crystal Comet', x: 0, z: -240, y: 49, r: 9 },
  { id: 'drift', name: 'Mushroom Drift', x: 353, z: 246, y: 27, r: 9 },
];

/** things in the water itself (none of them raise the sea floor) */
export const WATER_THINGS = {
  raft: [[97, 262], [-53, 309], [-247, 143], [283, -25], [0, -425], [-419, 29], [289, 345], [259, -331], [-320, -37]],
  coral: [[12, 350], [293, 128], [-272, 127], [285, -40], [-297, -297], [87, -270], [-231, 219], [-308, -17], [-16, 455], [372, -246]],
  buoy: [[172, 225], [-96, 266], [-295, 247], [-344, 24], [362, -48], [319, 116], [0, -355], [-212, -253]],
  needle: [[121, 423], [-372, 215], [-443, -78], [-46, -283], [221, -245], [455, 0], [-429, -149]],
  boat: [[22, 290], [339, 104], [-369, -26], [-262, 365], [19, -326]],
};

/** the outline of an odd-shaped islet, in its own metres, x east and z south */
const outline = (i) => (i.shape === 'heart' ? heartOutline(i.r * 0.82, 48).map(([a, b]) => [a, -b]) : starOutline(i.r, i.r * 0.52));
const OUT = new Map();
function polyDist(pts, x, z) { // signed: negative inside
  let d = 1e18, inside = false;
  for (let k = 0, j = pts.length - 1; k < pts.length; j = k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[j], ex = bx - ax, ez = bz - az, wx = x - ax, wz = z - az;
    const t = Math.max(0, Math.min(1, (wx * ex + wz * ez) / (ex * ex + ez * ez || 1))), px = wx - ex * t, pz = wz - ez * t;
    d = Math.min(d, px * px + pz * pz);
    if ((az > z) !== (bz > z) && x < ax + ((z - az) / (bz - az)) * ex) inside = !inside;
  }
  return (inside ? -1 : 1) * Math.sqrt(d);
}
/** metres from the shore of islet i at local x, z: negative on the islet */
export function shore(i, x, z) {
  if (i.shape === 'oval') return (Math.sqrt((x / i.r) ** 2 + (z / i.b) ** 2) - 1) * (i.b + i.r) / 2;
  if (i.shape === 'twin') { // two round humps with a channel between, turned by ry
    const c = Math.cos(i.ry), s = Math.sin(i.ry), a = x * c - z * s, b = x * s + z * c;
    return Math.sqrt((Math.abs(a) - i.gap) ** 2 + b * b) - i.lobe;
  }
  if (i.shape === 'heart' || i.shape === 'star') {
    if (!OUT.has(i.id)) OUT.set(i.id, outline(i));
    const d = polyDist(OUT.get(i.id), x, z);
    if (i.shape === 'star') return d - 2.2;               // fat arms
    return Math.abs(d + 3.6) - 4.6;                       // a ring of land with a lagoon inside
  }
  return Math.sqrt(x * x + z * z) - i.r;
}
/** the volcano's cone on top of its beach: a ring of rim round a shallow crater */
export const CONE = { rim: 4.6, foot: 12.5, rise: 6.4, pit: 2.2 };
const coneAt = (q) => (q > CONE.foot ? 0 : q > CONE.rim ? CONE.rise * ((CONE.foot - q) / (CONE.foot - CONE.rim)) ** 1.15 : CONE.rise - CONE.pit * (1 - smooth(1.5, CONE.rim, q)));

/** raise the sea floor under x, z. h is what was there: land is only ever added, never taken. */
export function smallHeight(x, z, h) {
  for (const i of SMALL) {
    const dx = x - i.x, dz = z - i.z, R = i.r + 12;
    if (dx > R || dx < -R || dz > R || dz < -R) continue;
    let y = lerp(-9, i.top, 1 - smooth(-4, 8, shore(i, dx, dz)));
    if (i.shape === 'volcano') y += coneAt(Math.sqrt(dx * dx + dz * dz));
    if (y > h) h = y;
  }
  return h;
}
