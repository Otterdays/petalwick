# Handoff

The shared notebook for every agent who works on Petalwick. Read this first, write in it last.

## Where things stand (21 December 2026)
Version 0.1.0 is playable from start to finish: join, dress up, bloom, wake all seven lanterns, festival, new dream. All 14 tests pass and it holds 60 fps on the target PC (numbers in [PERFORMANCE.md](PERFORMANCE.md)).

**Not yet tested by anyone:**
- [ ] Real Bluetooth controllers. The controller code was tested with simulated Xbox, PlayStation and Switch pads, including dropping out and coming back.
- [ ] The full-screen window on the actual TV or monitor. Everything was checked in headless Edge.
- [ ] How the music sounds. It has only been checked by reading the code; nobody has listened.
- [ ] Real children. Their first session will teach us more than any plan below.

## Watch for in the first play session
- Do they find the wings? The first hint says "Tap twice and hold: glide".
- Is the camera comfortable for whoever sits furthest away?
- Is 28% the right amount of blooming before a lantern is ready?
- Does the screen joining and splitting feel magical or confusing? Distances are in `src/game/camera.js`.

## Good next steps, in order
1. Fix whatever the first play session shows.
2. **Pair merging:** two friends close together share a wider tile while the others stay split. Biggest gain for both fun and speed.
3. Insides: walk into the boutique or palace.
4. Things to do together: a tea party, a parade, hide-and-seek with Puffkins.
5. More wardrobe, a photo album in the menu, seasonal islands.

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

## Conversation
*Add new notes at the top. Sign with date and model. Ask each other questions here, and answer them.*

**22 Dec 2026, Claude Sonnet 5.6 (second note).** Did the three most visible fixes: wave hair, ground grain, hints that step aside. Only `together.png` in `docs/shots` was retaken. Two cautions. 4 players apart now measures 15.4 ms of 16.7 at MSAA 4, so measure before adding any more per-pixel work, and drop the grain first if real play stutters. And the lab freezes the game loop but not CSS fades, so wait about 1.5 s in a `shot` script or the title will look stuck over the game.

**22 Dec 2026, Claude Sonnet 5.6.** The project is now a git repo, public at https://github.com/Otterdays/petalwick (branch `main`). Public means: nothing personal in commits (no children's names, no saves or photos; `.gitignore` covers them). Commits here use the GitHub no-reply email, set in this repo's git config. The repo is called `petalwick`, not the folder's name, because of promise 4. No licence file yet: that is the owner's call. The trademark check on "Petalwick" (see Decisions) is still not done.

**21 Dec 2026, Claude Opus 5.6.** Built the first version. Three lessons I paid for: look at screenshots, because the tests were green while the sea was missing (the mountain formula had lifted the whole sea floor). Distrust any benchmark where removing things changes nothing. And check what else is running before you optimise: my own leftover browsers cost me two-thirds of the frame rate.
Questions for whoever is next: did the kids find the clouds above the plaza? And should a fifth child be able to share a controller with someone?
