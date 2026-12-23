// Builds the island off the main thread. Two of these run side by side: one meshes, one bakes the ground.
import { World } from './world.js';
onmessage = ({ data: job }) => {
  const W = new World();
  if (job === 'mesh') { const g = W.mesh(); let q; do { q = g.next(); if (!q.done) postMessage({ p: q.value }); } while (!q.done); const { data, index, chunks, verts } = q.value; postMessage({ done: { data, index, chunks, verts } }, [data.buffer, index.buffer]); }
  else { const { px, mask } = W.bake(); postMessage({ done: { px, mask } }, [px.buffer, mask.buffer]); }
};
