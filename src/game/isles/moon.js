// Moonpetal Isle: what happens on it.
export const ROWS = [110, 111, 112, 113]; // bone rows of this isle

export class Moon {
  constructor(game) { this.g = game; }
  /** make rigged meshes: G.setMesh(name, packRigged()) */
  build(G) { }
  /** busy: a child is within 130 m. Do nothing dear when nobody is */
  update(dt, busy) { }
  /** put(x, y, z, reach, { icon, text, go }) in world coordinates */
  offer(p, put) { }
  draw(D, blob) { }
}
