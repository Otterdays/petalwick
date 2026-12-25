import { PROPS } from './src/world/props.js';
import { MeshBuilder } from './src/gfx/meshbuilder.js';
await import('./src/world/isles/fair-props-rides.js'); await import('./src/world/isles/fair-props-town.js');
for (const n of Object.keys(PROPS).filter((n) => n.startsWith('fair'))) { const c = [0, 1, 2].map((d) => { const b = new MeshBuilder(); PROPS[n].build(b, d, 0.5); return b.count; }); console.log(n, c.join(' ')); }
