// A helper that makes pieces of the island off the main thread. crew.js hands out the work.
// lesson: the land as numbers (terrain.js: terrainData). Without it the helper works the land out for itself.
import { World } from './world.js';
import { revive } from './terrain.js';
import { doJob, cargo } from './jobs.js';
let T, W; const world = () => (W ??= new World(T));
onmessage = ({ data }) => {
  if (data.lesson) { T = revive(data.lesson); return; }
  try { const done = doJob(world, data.job); postMessage({ id: data.id, done }, cargo(done)); } catch (e) { postMessage({ id: data.id, error: `${JSON.stringify(data.job)}: ${e.message}` }); }
};
