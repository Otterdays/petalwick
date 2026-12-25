// One piece of work on the island. Helpers (worker.js) and, when there are none, the page itself use the same code.
import * as patterns from '../gfx/detail.js';
export function doJob(world, job) {
  if (job.kind === 'mesh') { const g = world().mesh(job.c0, job.c1); let q; do q = g.next(); while (!q.done); return q.value; }
  if (job.kind === 'bake') return world().bake(job.v0, job.v1);
  if (job.kind === 'ground' || job.kind === 'water') return patterns[job.kind]();
  throw new Error(`no such job: ${job.kind}`);
}
/** the big arrays in an answer: handed over, not copied */
export const cargo = (v) => (ArrayBuffer.isView(v) ? [v.buffer] : Object.values(v).filter(ArrayBuffer.isView).map((a) => a.buffer));
