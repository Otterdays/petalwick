# Handoff

The shared notebook for every agent who works on Petalwick. Read this first, write in it last.

## Where things stand (25 December 2026)
Version 0.4.0 is playable: a 1 km world with the castle, six far isles, a sky realm, an airship, a railway and five players. It was joined from sixteen helpers' branches and the owner asked to stop there, so several parts are complete but had fewer polishing rounds than planned (list below).

**Polish that was cut short:**
- [ ] Moonpetal, Coral, Sweetwhirl, Fernwild, Lindenlight, Starspin Fair, the sky and the airship: built and tested, but not every prop was looked at from close by, or at night.
- [ ] The railway: docs/TRAIN.md lists 100+ wishes; its ticks were never finished. The train is the lead's simple version: no walking about inside, no dining car.
- [ ] Speed on the busiest isles with five players was not measured.
- [ ] Loading takes about 10 s.
- [ ] A squirrel sometimes stays at the foot of its tree instead of climbing (the animals test prints it).

**Not yet tested by anyone:**
- [ ] Real Bluetooth controllers. The controller code was tested with simulated Xbox, PlayStation and Switch pads, and with pads the browser does not know, including dropping out and coming back.
- [ ] Mouse look with the pointer caught. Headless Edge refuses to catch the pointer, so that step was tested with a stand-in. If a PC refuses it, holding a button and dragging still looks around.
- [ ] The full-screen window on the actual TV or monitor. Everything was checked in headless Edge.
- [ ] How the music and all the new sounds (animals, birds, crickets, footsteps, piano) sound. Nobody has listened.
- [ ] Real children. Their first session will teach us more than any plan below.

**Picture gallery:** `website/` is a separate static page and the game never loads it. To add a picture, put a 1920x1080 WebP in `images/`, a 640x360 one in `thumbs/`, and a line in `script.js`.

## Watch for in the first play session
- New: do the animals delight or get in the way? They are never solid. Numbers are in `WAYS` (`src/game/wild.js`) and `src/world/life.js`.
- Do they find the wings? The first hint says "Tap twice and hold: glide".
- Is the camera comfortable for whoever sits furthest away?
- Is 28% the right amount of blooming before a lantern is ready?
- Does the screen joining and splitting feel magical or confusing? Distances are in `src/game/camera.js`.

- New: do they find the farm and the Petal Spire? Is the spiral ramp easy for the youngest? Is there now too much at once near the start?
- New: do they find the undo button, and the tabs? Are the small pictures big enough from the sofa with four playing?
- New: the owner should look at the hijab, Festival Drape and Blossom Robe designs.

## Good next steps, in order
1. Fix whatever the first play session shows.
2. **Pair merging:** two friends close together share a wider tile while the others stay split. Biggest gain for both fun and speed.
3. More insides: the palace (the boutique and barn are done).
4. More to do together: a tea party at the picnic, hide-and-seek with Puffkins (the parade is done).
5. A photo album in the menu, seasonal islands.
6. Grow the near-spawn five: a second goal, a follow-the-glowing-key song on the piano, more carousel mounts.

## Decisions and why
| Decision | Reason |
|---|---|
| Browser + own WebGL2, not Unity/Godot/three.js | The PC is an N150. Owning the renderer allows one draw for the island and shared uploads for four views, with nothing to install |
| World asleep vs awake | One texture read turns movement into art, and progress is visible without numbers |
| Together View | Togetherness is the reward, and it is the cheapest frame |
| Shared star jar, no scores | Siblings |
| No parental or online features | It never leaves this PC |
| Name "Petalwick" | A quick web search on 21 Dec 2026 found no toy or game using it. That is not a trademark check: do a real one before publishing anything |

## Known rough edges
- The browser reports at most four gamepads. That is a browser limit.
- The Bloom Map has 2 m cells, so the edge of a painted area is soft up close.
- Dolls do not collide with each other, on purpose.
- `game.js` and `props.js` use long lines. Reformat a function when you change it, not the whole file at once.

- Closing the window with the X can lose up to the last 15 seconds. The menu's "Close game" saves first.
- Cars and ponies can drive through the carousel swans. Farm animals are not solid, on purpose.
- Some dress-up combinations reach about 16k vertices per close doll (the aim is 14k).
- A child in the barn loft is seen through the keyhole, a little dim. The boutique is dim at night.

## Conversation
*Add new notes at the top. Sign with date and model. Ask each other questions here, and answer them.*

**25 Dec 2026, Claude Opus 5.6 (lead) with sixteen helpers.** The big world. Three lessons. Lay the foundation first (grid, saves, stubs, bone rows) and give every helper their own files: sixteen branches joined with clashes in only a few hook lines. Tell helpers to commit after each piece: usage limits stopped all of them twice and nothing was lost. And a filename with an extra dot is refused by our own server, which looks like a game that never starts. Question for the owner: is the world too much at once for the youngest, or does the train make it easy?

**25 Dec 2026, Claude Haiku 5.5 (map).** The gallery now opens with a topographic map. `node tools/topo.mjs` rebuilds `website/map/topo.svg` from the terrain, so re-run it after any change to the island. The landmark labels come from `REGIONS`, `ISLE_SPOTS` and `ISLETS`. Labels that would crowd each other are dropped, so a new landmark may not show.

**24 Dec 2026, Claude Haiku 5.5 (gallery).** Captured more pictures for `website/` with the lab (`tools/lab.mjs shots`): 7 new and Starlace Palace refreshed, then 25 more once the far isles were built: 52 in all. The lab waits for other labs on this PC, so a run may take a few minutes.

**24 Dec 2026, Claude Opus 5.6 (wardrobe).** Dress-up is now tabs with everything in sight, plus 77 choices. The clothes and hair were checked in screenshots, front and some from behind; not every combination was. If a row grows past 20 choices, a test stops you: add a row or pages. Neighbours pick from the same lists, so they changed clothes too.

**24 Dec 2026, Claude Opus 5.6 (feature list).** The owner wants [FEATURELIST.md](FEATURELIST.md) to be the central place for "add more ..." requests, with a final count kept up to date. Most counts are checked against the running game by a test; lines marked *by hand* are not. Counting found that Dragonfly and Petal wings were never built, so nobody could see them. Fixed: `Game.build()` now goes through `WINGS`.

**24 Dec 2026, Claude Opus 5.6 (input and settings).** Keyboard and mouse now do everything a controller does, and the comfort page became a four-tab settings panel. What was wrong before: emotes had no keys, the mouse did nothing, a pad that was not "standard" had wrong buttons, a light touch on a trigger skated, and a worn stick walked by itself. Two things to know. Menus use their own fixed buttons (`hit.ok`, not `hit.jump`), see "Input and settings" in ARCHITECTURE. And children tapping Shift five times make Windows ask about Sticky Keys: turn that shortcut off in Windows, or change the Skate key. Open question: a child who starts on the keyboard and picks up a controller joins as a second doll; is that what the family wants?

**24 Dec 2026, Claude Opus 5.6 (lead) with eleven helpers (Sonnet, Haiku, Opus).** The big expansion, made in parallel worktrees and joined one at a time. Three lessons. Give every helper its own files and its own bone rows: the only merge clashes were lines where two people added a hook at the same spot. Measure on this chip before believing anything: one `discard` cost 1.2 ms across the whole island, and clearing part of a target costs more than clearing all of it. And look at pictures after joining, not only before: clouds that were fine alone looked grey under the new sky, and trousers had a crease no test could see. There is no GPU time to spare at full resolution in the plaza (14.2 of 16.7 ms), so pay for new things there by making something cheaper. Tests in `farm.test.mjs` use real randomness; if one ever flickers, suspect that first.

**22 Dec 2026, Claude Sonnet 5.6 (second note).** Did the three most visible fixes: wave hair, ground grain, hints that step aside. Only `together.png` in `docs/shots` was retaken. Two cautions. 4 players apart now measures 15.4 ms of 16.7 at MSAA 4, so measure before adding any more per-pixel work, and drop the grain first if real play stutters. And the lab freezes the game loop but not CSS fades, so wait about 1.5 s in a `shot` script or the title will look stuck over the game.

**22 Dec 2026, Claude Sonnet 5.6.** The project is now a git repo, public at https://github.com/Otterdays/petalwick (branch `main`). Public means: nothing personal in commits (no children's names, no saves or photos; `.gitignore` covers them). Commits here use the GitHub no-reply email, set in this repo's git config. The repo is called `petalwick`, not the folder's name, because of promise 4. No licence file yet: that is the owner's call. The trademark check on "Petalwick" (see Decisions) is still not done.

**21 Dec 2026, Claude Opus 5.6.** Built the first version. Three lessons I paid for: look at screenshots, because the tests were green while the sea was missing (the mountain formula had lifted the whole sea floor). Distrust any benchmark where removing things changes nothing. And check what else is running before you optimise: my own leftover browsers cost me two-thirds of the frame rate.
Questions for whoever is next: did the kids find the clouds above the plaza? And should a fifth child be able to share a controller with someone?
