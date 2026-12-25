# Architecture

Plain ES modules, hand-written WebGL2, no build step. Edge runs the page; a small Node server hosts it and stores saves and photos.

```
Desktop icon -> launcher/serve.mjs -> tools/launch.mjs -> server.mjs + Edge (full screen, own profile in .browser/)
index.html -> src/main.js  (boot, main loop, photos, save timer)
```

| Folder | What | Notes |
|---|---|---|
| `src/brand.js` | names, colours, wardrobe lists, gift order | start here for content |
| `src/core/` | maths, input, audio, governor | `governor.js` holds 60 fps |
| `src/world/` | `terrain` heightfield, roads, ground bake · `props` buildings and trees · `homes` `fountain` `places` (tall and far places) `playground` `farm` `flight` (rings, updrafts) · `life` (who lives where) · `world` layout, collision, chunks · `paint` the Bloom Map · `worker` builds off-thread | deterministic: same island every time |
| `src/actors/` | `rig` skeleton and joint springs · `doll` · `friends` pony, car, puffkin, lantern, wheel · `playthings` balls, carousel, pot friends · `farmfolk` · `critters` wild animals · `companions` flying buddies · `poses` animation | |
| `src/game/` | `game` rules · `player` movement · `camera` split screen and Together View · one file per system: `together` (parade, ribbon) `fountain` `activities` `homes` `farm` `flight` `companions` `folk` (strolling neighbours) `wild` (animals) | a system has `update(dt)`, maybe `offer(p, put)` for prompts and `draw(D, blob)` | |
| `src/gfx/` | `meshbuilder` · `shaders` · `renderer` · `layout` bone texture · `skin` one seamless body from soft shapes · `thin` far-away figurines | |
| `src/ui/` | `ui` tiles and HUD · `title` `menu` `panel` (settings) `dress` `map` screens · `logic` and `settings` decisions, no DOM, tested · `icons` drawn pictures · `save` the save client | |
| `src/dev/` | the lab, loaded only with `?lab` | |

## Five ideas to understand
1. **Bloom Map** (`paint.js`): 512×512 texture over the 1024 m world. RGB is the blended player colour, A is how awake. Solo stops at 178, shared ground reaches 255. Shaders read it for ground, buildings and flowers alike.
2. **One draw for the island.** All static geometry sits in one buffer, cut into 32 m chunks with three detail levels, drawn by one multi-draw per view.
3. **Meadow with no buffers.** Flower positions are computed in the vertex shader from the instance number, wrapped around the camera.
4. **Bone texture.** Every moving thing owns one row. It is uploaded once per frame and shared by all views.
5. **Off-axis tiles.** Each tile interpolates from its own camera to its slice of one shared frustum. At t = 1 the tiles line up exactly, then we switch to a single view.

Also: anything between camera and doll dissolves in a cone (`uCut` in the shaders; only props in chunks the cone touches use the slower `worldHoleFS`), and rigs blend by easing joints toward whatever the current pose asks for.

## Crowds
- **Critters have no bone rows.** `wild.js` packs 16 numbers per animal (place, tilt, size, tint, joint angles). `packCritters` culls them for every view, uploads once, and `critterVS` bends seven simple joints. Another hundred animals cost very little.
- **Seamless skins** (`skin.js`): describe a body as balls and limbs that melt together (a smooth union of distance fields); only the outside is meshed, once, while loading. `patch` paints a spot without changing the shape. Shapes thinner than the grid are kept just thick enough.
- **Figurines** (`thin.js`): `setMesh('xL', ...)` also makes `xT`, the same model with details under 5 cm melted away, used beyond `FIGURE` metres.
- **Tiles need less detail.** `v.small` is 1 for a full screen and about 1.6 for a quarter tile; the island and figurines use it to pick detail.

## Bone rows (160)
| Rows | Who |
|---|---|
| 0-3 | players |
| 4-9, 10-13 | ponies, cars |
| 14-21 | townsfolk |
| 22-28, 29 | lanterns, big wheel |
| 30-53 | Puffkins |
| 54, 55, 56 | carousel, balls, pot friends |
| 57, 58 | farm |
| 59 | flying companions |
| 60-63 | Puffkins that answer the door |
| 64-95 | strolling neighbours (`folk.js`) |
| 96-101 | lanterns of the far isles |
| 102-125 | far isles, four each: sweet 102, linden 106, moon 110, coral 114, fair 118, fern 122 |
| 126-131 | the sky (`src/game/sky.js`) |
| 132-135 | the castle |
| 136-139 | airship |
| 140-143 | game room |
| 144, 145 | player five, and the Puffkin that answers their knock |
| 146-150 | the Starfall Express |
| 151-159 | free |

A row holds about 30 bones, so one row can move many small rigid things (see `bone()` in `activities.js`). Share a row before asking for more.

## The parts of 0.4.0
- **Far isles:** `src/world/isles/`, `src/game/isles/`; how to add one is in BUILDING.md. **Sky:** `sky*.js`. **Castle and Dressing Rose:** `castle.js`, `wardrobe.js`. **Airship and game room:** `airship*.js`, `gameroom.js`. **Little islands, plants:** `small*.js`, `foliage.js`.
- **Railway:** `src/world/rail/` (line maths, routes as data, mounds, viaducts, stations), `src/actors/rail/express.js`, `src/game/rail/index.js`.
- **Guard** (`src/core/guard.js`): each system runs inside it. One that fails is put to sleep and logged; the rest play on.
- **Saves are `v: 2`:** the Bloom Map is kept in tiles of 32 cells. Version 1 is read and lands in the middle of the larger map.
- **Rides:** `getOn` and `getOff` in `src/game/rides.js`.
- **Panels** are drawn with `paint()` in `src/ui/dom.js`, which keeps the nodes that did not change, so highlights glide.

## Input and settings
- **One Pad for everything** (`src/core/input.js`): four gamepads and two keyboard halves; the first keyboard player also has the mouse. Pads the browser does not call "standard" are read in their maker's raw order (`RAW`), with triggers or D-pad as axes.
- **Two kinds of button.** Play buttons (`jump use back dance run find photo map` and the D-pad's four) follow the child's own choices in `pad.conf`. Menu buttons (`ok no prev next dice gear`) never change. In a panel read `pad.hit.ok`, not `pad.hit.jump`, and draw `keyHTML(pad, 'ok')`.
- **Nobody can be locked out:** taking a button that is in use swaps the two, so every action always has one, and Menu, Escape and Backspace cannot be given away.
- **Clicks:** anything clickable in a panel carries `data-go="what:which"`; `UI.clicks()` turns it into the press a controller would make.
- **Settings** (`src/ui/settings.js`): one line in `SETTINGS` gives a row, its limits, keeping and reset. Then use the value in `UI.apply()`. They are kept in the browser (`petalwick.settings`), never in the island's save. `Governor.limits()` holds the Visuals choices; Auto is the full range.

## Dress-up
`DRESS_ROWS` (`src/ui/logic.js`) says what can be chosen; its order is fixed, add at the end. `DRESS_TABS` says where a child finds it. A row's `view` aims the mirror (`MIRROR` in `camera.js`). `STYLES` in `brand.js` are ready-made outfits: clothes only, nothing still wrapped as a gift. `p.past` is the undo list and is not saved. In a mirror view, moving things between camera and doll are not drawn (`v.clear`).

## Saving
`src/ui/save.js` reads the island once and writes it back only if it could open it. The server gives every save a `rev`; a window holding an older one is refused, so two windows cannot overwrite each other. Unreadable files are kept as `island.json.damaged-<time>`, never deleted. The format is `v: 2`; `rev` and new look fields are optional.

## Recipes
After any of these, update [FEATURELIST.md](FEATURELIST.md): the item, its count and TOTAL. `tests/featurelist.test.mjs` checks.

- **New prop:** add to `PROPS` (`build(m, d, v)` for detail 0, 1, 2, plus `shadows` and `solids`), then place it in `World.layout()`. Tests check winding and that detail gets cheaper.
- **New critter:** a shape in `CRITTERS` (`src/actors/critters.js`), a home in `src/world/life.js`, a line in `WAYS` (`src/game/wild.js`) if it walks.
- **New outfit / hair / extra:** add to the list in `brand.js` a branch in `buildDoll()` (or `paintFace()`), and a picture in `src/ui/icons.js`. Add colours at the end of their list: saves store the place. A row fits 20 choices (`FIT`). A new look field must be optional (`NEWER` in `doll.js`). Add it to `GIFTS` to make it a present.
- **New dance:** a branch in `POSES.dance`, and change the `% 4` in `game.js`, `player.js` and `poses.js`.
- **New thing to do with X:** one `put(...)` in `Game.nearest()`.
- **New sound:** one entry in `Sound.fx`.
- **New setting:** one line in `SETTINGS` and one in `UI.apply()`.

Useful addresses while `npm run dev` runs: `http://localhost:5317/?perf` (live numbers), `/?fresh` (ignore and never touch the save), `/?lab` (frozen, drive by hand).
