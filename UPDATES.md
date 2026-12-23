# Updates

Newest first. One entry per working session: what changed for players, then what changed for builders.

## 22 December 2026 · Closer looks
**For players**
- Long Waves hair flows in one soft wave instead of zigzag strands.
- The ground has a soft pebbled texture up close.
- The "glide" and "dance" hints step aside after a few seconds and come back later, so they stop covering the screen.

**For builders**
- The ground grain is maths in `worldFS`, with no extra texture reads. It costs about 0.7 to 1.2 ms of GPU time on the N150 (4 apart: 14.6 to 15.4 ms at MSAA 4). That leaves little headroom at MSAA 4.
- Hint timing is `TIP_SHOW` and `TIP_EVERY` in `src/game/game.js`.

## 22 December 2026 · On GitHub
**For builders**
- The project is now a public git repo: https://github.com/Otterdays/petalwick. The game itself is unchanged.

## 0.1.0 · 21 December 2026 · First bloom
**For players**
- The whole island: seven regions, day and night, a sea you can swim and drive on.
- 1 to 4 players, join any time, screens that melt together when friends meet.
- Dress-up: 6 hairstyles, 6 outfits, 10 fabrics, 6 extras, 3 wings, 8 skin tones, 12 hair colours. Nine gifts to unwrap.
- Skating, gliding, flying ponies, four-seat cars, the big wheel, bouncy mushrooms, four dances, photos.
- Progress saves by itself.

**For builders**
- Own WebGL2 renderer, procedural everything, no dependencies.
- 14 tests, a lab for screenshots and benchmarks, a launch check.
- The Desktop icon made by another session now runs the real launcher (`launcher/serve.mjs` hands over to `tools/launch.mjs`).
