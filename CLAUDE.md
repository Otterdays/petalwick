# Petalwick: rules for every agent

A couch co-op open world for the owner's daughters and their friends. 1 to 5 players: four Bluetooth controllers and the keyboard with the mouse. One PC, one screen.
**Read [docs/HANDOFF.md](docs/HANDOFF.md) first.** When you finish, add a note there and a line in [UPDATES.md](UPDATES.md).

**Asked for more features, content, items, clothes, animals, people, places or assets?** [docs/FEATURELIST.md](docs/FEATURELIST.md) is the central list of everything in the game, with a final count. Read it before you plan, and [docs/BUILDING.md](docs/BUILDING.md) for the quality bar. Adding, changing or removing content is not done until that file and its counts are updated in the same piece of work; `npm test` checks them.

## The promises (do not break these)
1. **Kind.** No losing, timers, scores between players, damage, ads, purchases, chat or scares. Nothing a child does can ruin another child's fun.
2. **Readable without reading.** Every prompt has a button and a picture. Every player is a colour *and* a shape.
3. **Private.** The server listens on 127.0.0.1 only. No network calls, analytics, accounts or CDN assets.
4. **Ours.** Never use the names, logos, characters, music or look-alikes of real toy brands. New names go in `src/brand.js`.
5. **Age-appropriate dolls.** Stylised, childlike proportions, always fully dressed: every outfit covers torso and legs. No anatomical detail, no bikini or lingerie shapes.
6. **60 fps on an Intel N150** at 1080p with four players apart. That chip is the target, not a fallback.

## Working rules
- No dependencies, no build step, no asset files. Models, faces, music and icons are code. Ask the owner before changing this.
- Colours come from `src/brand.js`. GLSL lives only in `src/gfx/shaders.js`.
- `src/world`, `src/actors` and `src/game` must run in Node without a DOM (`paintFace` is the one exception). The tests depend on it.
- UI animates `transform` and `opacity` only, and touches a DOM node only when its value changes.
- Bone rows are fixed: see `ROW` in `src/game/game.js` and `src/gfx/layout.js`. 160 rows in total: see the table in docs/ARCHITECTURE.md.
- If you change the save format, bump `v` and migrate. Never throw away a child's island.

## Before you say it is done
```
npm test                                  # 10 to 60 s: geometry, wardrobe, every place climbable, the feature list's counts, 10 simulated minutes of 4 players, saves, server, menus
node tools/lab.mjs bench                  # GPU ms per layout on this PC
node tools/lab.mjs shot out.png "js"      # drive the real game in Edge and take a picture. Look at it!
node tests/launch.check.mjs               # Desktop icon, start to quit
```
Run GPU measurements one at a time, with no other copy of the game open. Delete stray screenshots. `docs/shots/` holds the reference pictures.
