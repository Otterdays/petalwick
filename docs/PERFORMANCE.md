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

## Rules
- Light the world per vertex, dolls per pixel. At most two texture reads in the world fragment shader.
- One upload per frame per resource, shared by all views. Never per view.
- No allocation of GPU targets during play. Dynamic resolution moves the viewport inside a fixed target.
- Resist full-screen passes. Each one costs more here than hundreds of trees.
- `governor.js` remembers settings per layout, so joining, splitting and merging start at the right quality.

## Traps we already fell into
- **Timing with `readPixels` lies.** It snaps to the display clock, so everything reads 33 ms. Use `LAB.bench()` (GPU timer queries) and `LAB.pace()` (real frame gaps).
- **Orphaned browsers ruin measurements.** Edge re-parents itself on Windows, so killing the process you spawned does nothing. `tools/lab.mjs` now closes by profile name.
- Warm the GPU up before the first number, and never run two GPU measurements together.

## Ideas if we need more room
Bloom at 1/8 resolution, skipping the final pass at 100% scale, or merging pairs of nearby players into one tile.
