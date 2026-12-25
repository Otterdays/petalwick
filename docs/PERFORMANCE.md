# Performance

**Target:** 60 fps, 1920×1080, four players apart, on an Intel N150 (4 small cores, basic integrated graphics).

## Measured on that PC, 21 December 2026 (Edge, headless, 1080p)
Real pacing of the actual loop with every player running, governor on:

| Layout | fps | 95% of frames within | Resolution chosen |
|---|---|---|---|
| 4 apart | 59.8 | 16.9 ms | 84% |
| 2 apart | 60 | 16.8 ms | 100% |

One 50 ms hitch was seen in the 12-second four-player run; another program was busy at the time, and its cause was not confirmed.

Where the GPU time goes, four apart, everything at full quality, 4× MSAA:

| Change | GPU ms | Saves |
|---|---|---|
| baseline | 14.4 | |
| 2× MSAA (**now the default**) | 12.8 | 1.6 |
| 75% resolution | 13.7 | 0.7 |
| half the flowers | 13.8 | 0.6 |
| coarser distance detail (2.0) | 14.0 | 0.5 |
| post effects with no scene at all | 4.4 | the fixed cost |

CPU: about 0.6 ms per frame for simulation and scene list with four players.

## Measured 24 December 2026, after the big expansion
4 apart, 1080p, MSAA 2, `LAB.bench(25)`. The island grew from 892k to about 1.1M vertices, yet draws faster, thanks to the fixes below.

| Where the four stand | 100% | 75% |
|---|---|---|
| old test spots, before | 13.5 ms | 12.9 ms |
| old test spots, now | 12.9 ms | 10.5 ms |
| round the Petal Spire | 13.6 ms | 11.2 ms |
| all in the plaza, facing in (the worst found) | 14.2 ms | 11.7 ms |
| at the farm | 13.3 ms | 10.9 ms |

Real pacing, governor on, four players running: 60 fps in the plaza (95% within 16.9 ms, worst 33.4, resolution 92%) and at the old test spots (worst 18.5, resolution 100%; it was 84% on 21 December).

What paid for it:
| Fix | Saved |
|---|---|
| `discard` only where the keyhole is (`worldHoleFS`); a shader that may discard cannot write depth early | 1.2 ms |
| clear and resolve the whole target, not the part in use | 2 ms at 75%, nothing at 100% |
| flowers outside the circle or off the side leave the vertex shader early | 0.35 ms |

Tried and useless: fewer varyings, branching round the ground grain (slower).

## Measured later on 24 December 2026, with 32 more neighbours and about 330 animals
Same method, four apart. Everybody new costs 0.1 to 0.9 ms; the savings below paid for them.

| Where the four stand | 100% | 75% |
|---|---|---|
| old test spots | 13.3 ms | 10.9 ms |
| spread round the plaza (the worst found) | 14.7 ms | 12.2 ms |
| at the farm | 13.8 ms | 11.2 ms |
| at Pearly Cove | 12.8 ms | 10.6 ms |

Real pacing, governor on, four players running, measured while another program kept the processor at 100%: 59.7 fps round the plaza (95% within 17 ms, one 50 ms frame, resolution 85%) and 60 fps at the old test spots (worst 20 ms, resolution 95%).

| Fix | Saved in the plaza |
|---|---|
| detail chosen by how big things look in a tile, not only by distance; far people and ponies are figurines | 1.2 ms |

Characters cost 1.5 ms even at a quarter of the resolution: it was triangles smaller than a pixel, not pixels. Intel's guides warn about exactly this.
`Math.hypot` is many times slower than `Math.sqrt` in V8. Fine for a few hundred calls a frame, not in a mesher.

## Measured 25 December 2026, version 0.4.0
`LAB.bench(25)`, 1080p, MSAA 2, old test spots: four apart 14.5 ms, five apart 14.6 ms, CPU 1.5 ms a frame for five players, ready in 10.5 s. Not measured yet: the worst spots on the far isles, and real pacing over minutes.

## Rules
- No `discard` in a shader that covers the screen.
- Keep `skyFS` to one line. On this chip, code in it costs time even behind a branch that is never taken. Sun, moon, stars and aurora are small geometry instead.
- Light the world per vertex, dolls per pixel. At most two texture reads in the world fragment shader.
- One upload per frame per resource, shared by all views. Never per view.
- No allocation of GPU targets during play. Dynamic resolution moves the viewport inside a fixed target.
- Resist full-screen passes. Each one costs more here than hundreds of trees.
- `governor.js` remembers settings per layout, so joining, splitting and merging start at the right quality.

## Traps we already fell into
- **Timing with `readPixels` lies.** It snaps to the display clock, so everything reads 33 ms. Use `LAB.bench()` (GPU timer queries) and `LAB.pace()` (real frame gaps).
- **Orphaned browsers ruin measurements.** Edge re-parents itself on Windows, so killing the process you spawned does nothing. `tools/lab.mjs` now closes by profile name.
- **Check nothing else is busy.** A big build in another window made the tests 7 times slower and the game drop to 53 fps.
- Warm the GPU up before the first number, and never run two GPU measurements together.

## Ideas if we need more room
Bloom at 1/8 resolution, skipping the final pass at 100% scale, or merging pairs of nearby players into one tile.
