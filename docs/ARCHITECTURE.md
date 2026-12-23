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
| `src/world/` | `terrain` heightfield, roads, ground bake · `props` every building and tree · `world` layout, collision, chunks · `paint` the Bloom Map · `worker` builds off-thread | deterministic: same island every time |
| `src/actors/` | `rig` skeleton · `doll` · `friends` pony, car, puffkin, lantern, wheel · `poses` animation | |
| `src/game/` | `game` rules · `player` movement · `camera` split screen and Together View | |
| `src/gfx/` | `meshbuilder` · `shaders` · `renderer` · `layout` bone texture | |
| `src/ui/` | DOM panels, map, wordmark | |
| `src/dev/` | the lab, loaded only with `?lab` | |

## Five ideas to understand
1. **Bloom Map** (`paint.js`): 256×256 texture over the 512 m world. RGB is the blended player colour, A is how awake. Solo stops at 178, shared ground reaches 255. Shaders read it for ground, buildings and flowers alike.
2. **One draw for the island.** All static geometry sits in one buffer, cut into 32 m chunks with three detail levels, drawn by one multi-draw per view.
3. **Meadow with no buffers.** Flower positions are computed in the vertex shader from the instance number, wrapped around the camera.
4. **Bone texture.** Every moving thing owns one row. It is uploaded once per frame and shared by all views.
5. **Off-axis tiles.** Each tile interpolates from its own camera to its slice of one shared frustum. At t = 1 the tiles line up exactly, then we switch to a single view.

Also: anything between camera and doll dissolves in a cone (`uCut` in the shaders), and rigs blend by easing joints toward whatever the current pose asks for.

## Recipes
- **New prop:** add to `PROPS` (`build(m, d, v)` for detail 0, 1, 2, plus `shadows` and `solids`), then place it in `World.layout()`. Tests check winding and that detail gets cheaper.
- **New outfit / hair / extra:** add to the list in `brand.js` and a branch in `buildDoll()`. Add it to `GIFTS` to make it a present.
- **New dance:** a branch in `POSES.dance`, and change the `% 4` in `game.js`, `player.js` and `poses.js`.
- **New thing to do with X:** one `put(...)` in `Game.nearest()`.
- **New sound:** one entry in `Sound.fx`.

Useful addresses while `npm run dev` runs: `http://localhost:5317/?perf` (live numbers), `/?fresh` (ignore and never touch the save), `/?lab` (frozen, drive by hand).
