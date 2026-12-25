# Building big things

How to add an isle, a place in the sky, a ride or a set of models, and how good it has to be. Read [CLAUDE.md](../CLAUDE.md) (the promises come first) and [ARCHITECTURE.md](ARCHITECTURE.md) before this.

## The world
1024 m across, sea to 1040 m up. The first island lies in the middle and **does not move**: children know every tree. Six far isles, each about 78 m in radius, hang on causeways. Everybody can run, skate, glide, swim, fly a pony up to 1040 m, and drive to any of them.

| To add | Put it in |
|---|---|
| the shape and colours of an isle | `src/world/isles/<id>-land.js` (pure numbers: no props, no DOM) |
| what stands on it | `src/world/isles/<id>.js`: shapes in `PROPS`, places in `layout()`, animals in `HERDS`, names in `SPOTS` |
| what happens there | `src/game/isles/<id>.js`: `build` `update` `offer` `draw` |
| something up high | `src/world/sky.js`, `src/game/sky.js` |
| a ride | `getOn` / `getOff` in `src/game/rides.js` |

- `PROPS.name = { shadows, solids, build(m, d, v) }`. `d` is detail 0 near, 1, 2 far. Give each prop a name that starts with its isle (`sweetcake`). `solids`: `{x, z, r | hx, hz, ry, y0, y1, platform, bounce}`. Steps up to 0.6 m are walked; ramps are rows of thin slabs, see `ramp` in `places.js`.
- Triangles wind counter-clockwise seen from outside; back faces are not drawn. `quad` can be two-sided.
- Anything that moves is a rigged mesh (`packRigged`, a bone per moving part, `Rig` or `bone()` as in `activities.js`), one bone row for about 30 moving parts. Rows are given out in ARCHITECTURE.md. Static things belong in `PROPS`: they are free of draw calls.
- Game code must do nothing dear when nobody is near, and must run in Node without a DOM.
- Filenames: letters, digits, `-` and `_` only. The server refuses anything else.

## The quality bar
The owner wants **high quality only**. Ten wonderful things beat fifty plain ones. Before you call a model done, look at it from 3 m, 15 m and 80 m and ask:
1. **Silhouette:** would a child know what it is as a black shape? Is there one big form, a few middle ones, small ones only where the eye lands?
2. **Finish:** bevelled or round edges, a base that sits in the ground, trim where two materials meet, a top and a back. No bare cylinder, cone or box as a finished thing. No z-fighting, floating or cut-off parts.
3. **Colour:** from `C` and `mix()`, three to five tones, lighter on top and deeper below, one accent. Nothing grey or muddy.
4. **Smoothness:** no visible corners on round things at `d` 0 (24 or more segments on anything over a metre wide).
5. **Life:** it sways, spins, glows at night, makes a sound or answers a button. Windows and lamps use emissive; `gloss` and `sparkle` are there.
6. **Room:** wide paths, open ground to run on, views framed on purpose. No clutter where children land, no dead ends, nobody can get stuck.

**Detail budgets** (vertices): a hero landmark up to 25k at `d` 0, 8k at `d` 1, 2.5k at `d` 2. A building 5k / 1.8k / 500. A tree 900 / 350 / 120. A whole isle up to 160k over all three levels. The far level must keep the silhouette and colours.

## Checking
```
node --test tests/<yours>.test.mjs                 your own test file: run it often
node tools/lab.mjs shots outdir script.js          many pictures in one go. LOOK AT THEM
```
A script is cut into pictures by lines `//# name`:
```js
LAB.wakeAll(); LAB.seat([[260, 200, 0.4]]);
//# far
LAB.look(200, 40, 150,  260, 6, 234)      // free camera: eye, target
//# night
LAB.time(0.84); LAB.look(230, 8, 200,  260, 6, 234)
//# child
LAB.time(0.25); LAB.look(); LAB.at(PW.game.players[0], 250, 215, 0.6); LAB.run(1)
```
`LAB.hud()` shows the HUD again. Only one lab runs at a time on the PC; others wait their turn, so put many pictures in one run and keep scripts short.
