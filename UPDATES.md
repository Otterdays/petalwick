# Updates

Newest first. One entry per working session: what changed for players, then what changed for builders.

## 0.4.0 · 25 December 2026 · The big world
**For players**
- **A world four times as large**, 1 km across and 1 km high. The first island is just as it was, except for 56 trees that made room for the railway. Saved islands come along.
- **Starlace Castle:** huge, to walk through and climb to the very top. **The Dressing Rose** beside the spawn: new clothes, a surprise, or a fresh start.
- **Six far isles:** sweets, an old village, a moon garden, a lagoon, a funfair with a coaster, and friendly dinosaurs.
- **The Starfall Express:** a train with snow all round it. Hop on, call it from any station, blow the whistle.
- **Up high:** eight places from 60 to 1000 m, a balloon, slides, a whale, and an airship with five rooms and a game room.
- **Five can play:** four controllers and the keyboard with the mouse.
- New grass, stones, sea and trees; ten new kinds of animal; little islands everywhere; ten songs.
- **Settings:** new Picture and Screen pages. Menus glide.

**For builders**
- New: docs/BUILDING.md (how to add big things, and the quality bar), docs/TRAIN.md, `lab.mjs shots`. Four or five players apart: 14.5 ms. Loading takes about 10 s on this PC.

## 24 December 2026 · A bigger, friendlier wardrobe
**For players**
- **Ready-made looks:** 12 whole outfits, one press each, from Pop Star to Puddle Jumper.
- **77 new choices**, 194 in all: hoodie, varsity jacket, denim, tracksuit, street and disco outfits; space buns, box braids and more hair; coloured streaks; face paint; necklaces and scarves; caps, bucket hats, kitty headphones; shades, high tops, platforms; more skin tones, hair, eye and dress colours.
- **Everything in sight:** picture tabs, and no more scrolling to find things.
- **Undo**, and turn the doll round with the look stick. The dice no longer changes height or hearing aids.
- Nothing rolls or walks in front of the mirror any more.

**For builders**
- `DRESS_TABS`, `STYLES`, `STREAKS`, `PAINTS`, `NECKS`. See "Dress-up" in docs/ARCHITECTURE.md. Saves stay `v: 1`: the new look fields are optional and old dolls look the same. 158 tests.

## 24 December 2026 · The feature list, and two lost wings
**For players**
- Dragonfly and Petal wings now show. They could be chosen before, but nothing appeared.

**For builders**
- New `docs/FEATURELIST.md`: everything in the game in one place, with a final count (303 kinds of things that day, 1,696 on the island). Start and finish there when adding content. `tests/featurelist.test.mjs` keeps the counts true.
- `Game.build()` makes every wing in `WINGS`, and a test checks it.

## 0.3.0 · 24 December 2026 · The island comes alive
**For players**
- **32 new neighbours** stroll, chat, dance, play ring-a-roses and give high fives.
- **About 330 animals:** bunnies, cats, hedgehogs, deer, penguins, crabs, ducks, frogs, fish, dolphins, birds, gulls, butterflies, fireflies, and one great cloud whale. Pat the ones on land and they follow you, or lead them in a parade.
- **Softer, cuter models:** ponies, Puffkins and all farm animals are now one smooth plush shape, with bigger eyes and smiles on the wild ones.
- **Settings in four picture tabs** (Visuals, Audio, Game, Controls), from the title or the pause menu. Any button or key can be changed.
- **Keyboard and mouse can do everything:** look around with the mouse, click every menu, and wave, cheer, sit and blow hearts. More kinds of controller work, and a worn stick no longer walks by itself.

**For builders**
- `src/gfx/skin.js` (seamless bodies), `src/gfx/thin.js` (far-away figurines), the critter shader, `src/world/life.js`, `src/game/folk.js`, `src/game/wild.js`, `tests/life.test.mjs`. Bone rows are now 96.
- `src/ui/settings.js` (what each setting is, tested), `src/ui/panel.js` (its picture), a rewritten `src/core/input.js`, `tests/settings.test.mjs`. Settings live in the browser under `petalwick.settings`; the island's save is untouched. 150 tests.
- Detail is chosen by how big things look in each tile, which paid for everyone new.

## 24 December 2026 · Picture gallery
**For builders**
- New `website/` folder: a plain HTML, CSS and JS gallery of 52 pictures taken in the game. Open `website/index.html`. The game does not use it.
- Seven new pictures (day and night, the whole world from high, Mirror Lake, Sugarfrost Peak, Pony Meadow at sunset, the HUD) and a fresh Starlace Palace in `images/` and `thumbs/`. Then a topographic map of the whole island with the landmarks named on it (`website/map/topo.svg`, drawn by `tools/topo.mjs` from the game's own heights, shown at the top of the gallery). Then 25 more: all six far isles by day, their places close up, night and sunset views, and Clover Farm's pond. The far isles are now built, so they are in.

## 0.2.0 · 24 December 2026 · Up, up and a farm
**For players**
- **Up high:** Petal Spire with a walk-up ramp, Cloud Garden, three Fairy Spires, treehouses with ribbon bridges, Rainbow Falls and Dozy Turtle Isle.
- **Flying:** sky rings, warm updrafts, mid-air twirls, and a little flying friend for each child.
- **Clover Farm:** a walk-in barn with a hay loft, animals to pet, brush, feed and parade with, hay-cart and giant-hen rides, eggs that hatch, mud, a duck pond and giant vegetables.
- **Near the start:** the new Wishing Fountain, a swan carousel, beach balls and a goal, a slide, a floor piano and peekaboo pots.
- **Homes:** five kinds of house to climb, doors to knock on, and a boutique you can walk into.
- **Together:** lead a parade of townsfolk, Puffkins and animals; dance or glide side by side to paint a ribbon.
- **Dolls:** friendlier faces, 7 new hairstyles, 8 outfits, extras, wings, eye shapes, cheeks, glasses, hearing aids, shoes, patterns and heights. Bodies move with weight, and hair and skirts swing.
- **Menus:** a picture title screen and pause menu, a sound and comfort page, dress-up in pictures, and a quieter screen while playing.
- **Sky:** pink clouds, floating isles, a crescent moon, shooting stars and northern lights. Birds by day, crickets by night.
- **Safer saves:** a save that cannot be opened is never written over, and two open windows can no longer overwrite each other.

**For builders**
- Four players apart draw in 12.9 ms (13.5 before) although the island grew by a fifth; at 75% resolution 10.5 ms (12.9 before). How: docs/PERFORMANCE.md.
- Each new system is one file in `src/world` and one in `src/game`. The UI is split by screen, with its decisions in `src/ui/logic.js`.
- 120 tests (14 before). All 64 bone rows are given out: docs/ARCHITECTURE.md.
- The save format is still `v: 1`. The lab's music beat now follows game time.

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
