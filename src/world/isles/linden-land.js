// Lindenlight: the lie of the land. Pure numbers, no props: terrain.js reads this before anything is built.
// All coordinates here are local: 0, 0 is the middle of the isle. The coast and beach are made by terrain.js outside r - 14.
import { fbm } from '../../core/math.js';

export default {
  id: 'linden', name: 'Lindenlight', icon: '🏘️', x: -120, z: -329, r: 78, color: '#FFB46B', grass: '#A5DDA0',
  lantern: [0, 12],                     // where its Heart Lantern stands
  way: [[-48,-104],[-70,-160],[-88,-214],[-106,-276],[-120,-329]], // the causeway from the first island, in world coordinates
  paths: [],                            // more paths, each a list of local [x, z]
  /** height in metres at a local point; q = distance from the middle */
  land(x, z, q) { return 3.4 + (fbm(x * 0.03 + -120, z * 0.03 + -329, 3) - 0.5) * 3 * Math.min(1, q / 30); },
  /** paint your own ground: return { c: [r, g, b], k: how strongly 0..1, grow: flowers 0..1 }, or null for grass */
  ground(x, z, h, n1, n2) { return null; },
};
