# Game design

How it should feel and work. For what is in the game, counted, see [FEATURELIST.md](FEATURELIST.md).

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
- **Puffkins:** befriend one and it follows you, even next time. **Townsfolk** wave and join your dances; walk up to one of the strolling neighbours for a high five.
- **Photos:** 3-2-1 poses, saved as framed PNGs.

## Places up high
| Place | Where | Up |
|---|---|---|
| Petal Spire | (-48,-5) | walk the spiral ramp to 34 m |
| Cloud Garden | (-74,29), 44 m up | bounce and glide from the spire |
| Fairy Spires | (58,-72), (72,-4), (-52,82) | mushroom, ring, mushroom, ring |
| Nestling Treehouses | (-46,147) | ramp, then ribbon bridges at 5, 10, 15 m |
| Rainbow Falls, Dozy Turtle Isle | (-207,16), (2,212) | swim, float a car, or glide |

Small finds: tea picnic, wishing well, balloon post. **Sky rings** (13, in 4 routes) and four **warm updrafts** join the high places; dance in mid-air to **twirl**.

## Near the start
- **Wishing Fountain** (0,10): wade, pop up from the four pads, climb three tiers, make a wish at the top. Everyone up together: a bigger show.
- **Blossom Carousel** (-14,-5) · **Heart Goal and beach balls** (-3,35) · **Rainbow Slide** (20,16) · **Petal Piano** (z = -10) · **Peekaboo Pots** (-21,10).
- **Homes:** mushroom, teacup, turret, flower-pot and cupcake houses, all climbable; knock and a Puffkin hops out. Walk into the **boutique** to dress up at the mirror.

Each one is a baseline to extend: tuning is in constants at the top of its file in `src/game/`.

## Clover Farm (67,145), by the barn
Walk into the barn, climb to the loft and leap into the haystack. Pet the animals, brush the sheep into silly coats, share treats from the basket, ride the giant hen, or fill the hay cart (four seats, plus one on the cow). Carry an egg and something small hatches and follows you. Water or dance in the garden for giant vegetables. Animals join parades. They are always happy: never hungry, lost or food.

## Who lives here
Nobody is hungry, hurt or afraid. Everyone is curious about children, dances along, and joins parades.
- **Neighbours:** stroll the roads, chat, dance at the stage, play ring-a-roses, sit by the water. They skip aside for cars, cheering.
- **Bunnies, cats, hedgehogs, deer, penguins, crabs:** come and say hello if you stand still. Pat one and it follows you for a while.
- **Birds** swirl up when you run through and settle elsewhere. **Butterflies** visit a child who dances or stands still; **fireflies** come out at night.
- **On the water:** ducklings in a row, frogs hopping between lily pads, leaping fish, dolphins offshore. **In the sky:** gulls and the cloud whale, once round the island every seven minutes.

## Doing things together
- **Parade:** dance near townsfolk, Puffkins or animals, then walk. They follow in your footsteps, to the beat.
- **Dance ribbon:** two dancers within 7 m tie a ribbon of bloom between them. Gliding side by side paints one in the sky.
- Each child may have a **flying friend** (dress-up): twinkle light, butterflies, cloud, kite or star.

## Together View (our signature)
When everyone is close, the split lines melt and the tiles become one shared picture. Wander off and it splits again. It rewards being together without ever forcing it, and it is also the cheapest view to draw.

With three players, the fourth tile is a live map that colours itself in.

## Dress-up
A child who cannot read should have a doll she loves within ten seconds, and still find new things after an hour. So: whole looks first, one press each; every choice in sight as a picture; up and down alone reach everything, shoulder buttons are a shortcut; the dice surprises but never changes skin, height or hearing aids; and anything can be undone.

## Tuning numbers
| What | Where |
|---|---|
| Lantern threshold `WAKE`, stars per gift, day length | top of `src/game/game.js` |
| Walk, skate, glide speeds, jump | `foot()` in `src/game/player.js` |
| Merge and split distances (8.5 m / 13 m) | `Views.update` in `src/game/camera.js` |
| Gift order | `GIFTS` in `src/brand.js` |
| Parade and ribbon | top of `src/game/together.js` |
| Fountain, activities, flight | top of `src/game/fountain.js`, `activities.js`, `flight.js` |
| Skates, coyote time, landing, wings | top of `src/game/player.js` |
