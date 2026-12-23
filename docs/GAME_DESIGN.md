# Game design

**For** kids sharing a sofa, including ones who cannot read yet. **Feeling:** "look what we made".

## The loop
1. **Bloom.** Moving paints the ground. Dancing paints an expanding ring. Ponies and cars paint wider.
2. **Wake a Heart Lantern.** When 28% of a region has bloomed, its lantern sends up a beam. Anyone presses X: colour rolls across the whole region in everybody's colours, with fireworks and three new Puffkins.
3. **Collect wish stars.** One shared jar, never a contest. Ten stars unwrap a gift for everyone's wardrobe.
4. **All seven awake:** a festival. The menu then offers *a new dream*, which puts the island back to sleep and keeps clothes and befriended Puffkins.

## Regions
🎀 Ribbon Plaza · 👑 Starlace Palace · ❄️ Sugarfrost Peak · 🐚 Pearly Cove · 🐴 Pony Meadow · 🍄 Whisperwood · 🪷 Mirror Lake

## Toys
- **Wings:** tap jump again in the air and hold. **Skates:** RT.
- **Cloudponies** (6): gallop, or hold A to fly. **Petal Cruisers** (4): four seats, and they float.
- **Big wheel** at the Cove: two per cabin. **Bouncer mushrooms** lead up a stairway of clouds.
- **Puffkins:** befriend one and it follows you, even next time. **Townsfolk** wave and join your dances.
- **Photos:** 3-2-1 poses, saved as framed PNGs.

## Together View (our signature)
When everyone is close, the split lines melt and the tiles become one shared picture. Wander off and it splits again. It rewards being together without ever forcing it, and it is also the cheapest view to draw.

With three players, the fourth tile is a live map that colours itself in.

## Tuning numbers
| What | Where |
|---|---|
| Lantern threshold `WAKE`, stars per gift, day length | top of `src/game/game.js` |
| Walk, skate, glide speeds, jump | `foot()` in `src/game/player.js` |
| Merge and split distances (8.5 m / 13 m) | `Views.update` in `src/game/camera.js` |
| Gift order | `GIFTS` in `src/brand.js` |
