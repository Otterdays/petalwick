import { PROPS } from './src/world/props.js';
import { MeshBuilder } from './src/gfx/meshbuilder.js';
await import('./src/world/isles/index.js'); await import('./src/world/places.js'); await import('./src/world/playground.js');
for (const n of ['blossom','swirl','bush','planter','bench','topiary','rock','shell','palm','parasol','lamp','flowerbed']) { if (!PROPS[n]) continue; const c = [0, 1, 2].map((d) => { const b = new MeshBuilder(); PROPS[n].build(b, d, 0.5); return b.count; }); console.log(n, c.join(' '), c[0]+c[1]+c[2]); }
