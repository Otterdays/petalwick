# Feature list

**Everything in the game, with counts. This is the central list.** Asked for more features, items, clothes, animals, people, places or anything else? Start here and finish here.

## Adding something
1. **Look here first.** Is it in already? Which section is thin? Unbuilt ideas are in [HANDOFF.md](HANDOFF.md), "Good next steps".
2. **Build it** with the recipes in [ARCHITECTURE.md](ARCHITECTURE.md). The promises in [CLAUDE.md](../CLAUDE.md) come before any request for "more".
3. **Update this file in the same piece of work:** the item's own section, its line in the final count, and TOTAL.
4. **Run `node --test tests/featurelist.test.mjs`.** It names what is missing or miscounted. Lines marked *by hand* are not checked, so count those yourself.

**Rules for counting:** each thing is counted in one section only. *Kinds* = different things. *On the island* = how many a child can find. "Nothing" and "None" choices do not count. A new kind of content gets its own section and its own line in the final count (and in `COUNTS` in the test, if code can count it).

**Cheap or costly?** Clothes, wild animals and scenery kinds are cheap. New people, rides and big moving things need a bone row, and all 96 are taken: share one. Anything big near the plaza costs frame time ([PERFORMANCE.md](PERFORMANCE.md)).

## Final count
Counted 24 December 2026, version 0.3.0.

| Line | Kinds | On the island | Counted |
|---|---|---|---|
| Regions | 7 | 7 | code |
| Places to discover | 11 | 13 | code |
| Play spots by the start | 7 | 7 | by hand |
| Homes | 5 | 7 | code |
| Buildings and scenery | 35 | 1033 | code |
| Things to fly through | 2 | 17 | code |
| Rides | 6 | 14 | code |
| Neighbours | 2 | 40 | code |
| Puffkins | 1 | 23 | code |
| Wild animals | 14 | 330 | code |
| Farm animals | 8 | 18 | code |
| Surprise friends | 8 | 8 | code |
| Farm surprises | 10 | 10 | code |
| Things to find | 3 | 169 | code |
| Dress-up choices | 194 | - | code |
| Moves and poses | 18 | - | by hand |
| Sky | 8 | - | by hand |
| Sounds and music | 41 | - | by hand |
| **TOTAL** | **380** | **1696** | sum |

---

# Places

## Regions (7)
Each has a Heart Lantern to wake: 🎀 Ribbon Plaza · 👑 Starlace Palace · ❄️ Sugarfrost Peak · 🐚 Pearly Cove · 🐴 Pony Meadow · 🍄 Whisperwood · 🪷 Mirror Lake

## Places to discover (11 kinds, 13 places)
| Place | What it is |
|---|---|
| Petal Spire | spiral ramp to 34 m, bouncer on top |
| Cloud Garden | a garden 44 m up |
| Fairy Spires (3) | mushroom and ring climbs between the regions |
| Nestling Treehouses | three decks joined by ribbon bridges |
| Rainbow Falls | islet with a grotto and a floating islet above |
| Dozy Turtle Isle | an islet that is a sleeping turtle |
| Tea Picnic, Wishing Well, Fairy Ring, Balloon Post | small finds along the way |
| Clover Farm | see Farm below |

## Play spots by the start (7)
- **Wishing Fountain:** four pop-up pads, three tiers, a wish at the top
- **Blossom Carousel:** six swans; dancing spins it faster
- **Heart Goal:** two beach balls, any goal is a party
- **Rainbow Slide**
- **Petal Piano:** eight keys to step on
- **Peekaboo Pots:** five pots, five hidden friends
- **Boutique:** walk in, dress up at the mirror

## Homes (5 kinds, 7 houses)
Mushroom (2) · teacup (2) · turret · flower-pot · cupcake. All climbable, with stars on the roof. Knock and a Puffkin hops out.

## Buildings and scenery (35 kinds, 1033 placed)
Names are the ids in `PROPS`.
- **Buildings (6):** `palace` 1, `barn` 1 (walk-in, with a hay loft), `lighthouse` 1, `pier` 1, `stage` 1, `hencoop` 1
- **Farm (7):** `duckpond` 1, `mudpuddle` 1, `goattower` 1, `veggarden` 1, `treatstall` 1, `bale` 5, `fence` 29
- **Town and beach (8):** `lamp` 53, `bench` 7, `arch` 5, `planter` 4, `topiary` 9, `fountain` 2, `parasol` 4, `sandcastle` 3
- **Trees and plants (9):** `blossom` 252, `swirl` 88, `pine` 54, `palm` 58, `bush` 90, `sunflower` 90, `lily` 37, `bigshroom` 26, `glowshroom` 21
- **Other (5):** `bouncer` 34 (bouncy mushrooms), `cloud` 8 (a stairway to jump up), `rock` 62, `crystal` 22, `shell` 59

The meadow flowers are drawn by maths and not counted.

## Things to fly through (2 kinds, 17 placed)
**Sky rings** 13, in 4 routes · **Warm updrafts** 4

# Who lives here

## Rides (6 kinds, 14 to ride)
Cloudponies 6 (gallop or fly) · Petal Cruisers 4 (four seats, and they float) · big wheel 1 (8 cabins, two per cabin) · giant hen 1 · cow 1 · hay cart 1 (four seats). The carousel is a play spot.

## Neighbours (2 kinds, 40 people)
- **Townsfolk** 8: wave, dance and join parades
- **Strolling neighbours** 32: stroll 12, ring-a-roses 8, chat 6, dance at the stage 4, sit by the water 2. High five them. They share 14 different looks.

## Puffkins (23)
2 at the start and 3 from each lantern. Befriend one and it follows you. The one that answers a door is a visitor and not counted.

## Wild animals (14 kinds, 330 animals)
| Kind | How many | |
|---|---|---|
| `bunny` | 26 | pat it, it follows, joins parades |
| `cat` | 7 | same |
| `hedgehog` | 9 | same |
| `deer` | 10 | same |
| `penguin` | 10 | same, and belly slides |
| `crab` | 13 | same |
| `bird` | 68 | 7 flocks of 8, and 12 gulls |
| `butterfly` | 56 | by day; visit a child who dances or stands still |
| `glowbug` | 84 | fireflies, by night |
| `duck` | 12 | two mothers with five ducklings each |
| `frog` | 9 | hop between lily pads |
| `fish` | 16 | leap |
| `dolphin` | 9 | 3 pods |
| `whale` | 1 | the cloud whale, round the island every 7 minutes |

## Farm animals (8 kinds, 18 animals)
Sheep 3 · pigs 3 · goat 1 · bunny 1 · hens 2 · chicks 4 · duck 1 · ducklings 3. The cow and giant hen are under Rides.

## Surprise friends (8)
- **In the pots (5):** bunny, chick, frog, kitten, bear cub
- **From the eggs (3):** pink chick, butterfly, star frog

# Things to find and collect

## Things to find (3 kinds, 169 placed)
- **Heart Lanterns** 7 · **Eggs** 3
- **Wish stars** 159. Each comes back after 4 minutes. Ten unwrap a gift.

| Where the stars are | |
|---|---|
| Regions, five each | 35 |
| Roads | 24 |
| Roofs of homes and the boutique | 17 |
| Cloud stairway | 16 |
| Petal Spire 10, Rainbow Falls 10, Fairy Spires 9, Cloud Garden 8 | 37 |
| Treehouses 7, Turtle Isle 7, Balloon Post 2, Tea Picnic 1, Wishing Well 1 | 18 |
| Pier 5, farm 5, slide 1, pots 1 | 12 |

## Farm surprises (10)
- **Silly sheep coats (6):** candy, rainbow, sunshine, blossom, cloud, stripes
- **Giant vegetables (4):** pumpkin, carrot, giant bloom, strawberry

## Gifts
**Gifts: 11**, in this order. They are dress-up choices, so they are counted there and not again.
Tiara · Butterfly wings · Starlight Gown · fabric 8 · Unicorn Horn · Tide Gown · Feather wings · fabric 9 · fabric 10 · Royal Crown · Dragonfly wings

# Dress-up choices (194)
Lists live in `src/brand.js`; tabs and rows in `src/ui/logic.js`. Five picture tabs (Looks, Me, Hair, Clothes, Sparkle), then Go. A row holds at most 20 choices and a tab 8 rows, so nothing scrolls.

| Row | Choices | |
|---|---|---|
| Looks | 12 | whole outfits in one press: Pop Star, Cosy Day, Champion, Little Artist, Blossom Fairy, Cool Crew, Show Time, Sunny Picnic, Moon Explorer, Puddle Jumper, Brave Hero, Birthday Party |
| Skin | 12 | tones |
| Hair | 18 | Long Waves, High Ponytail, Cloud Puffs, Big Curls, Twin Braids, Neat Bob, Long and Straight, Round Afro, Locs, Bantu Knots, Cornrows, Short Crop, Hijab, Space Buns, Waves and Topknot, Box Braids, Mermaid Braid, Braid Crown |
| Hair colour | 18 | colours |
| Hair streaks | 6 | Pink Streaks, Blue Streaks, Purple Streaks, Mint Streaks, Gold Streaks, Rainbow Streaks |
| Eyes | 10 | colours |
| Outfit | 20 | Twirl Dress, Skater Day, Tutu Cloud, Explorer, Starlight Gown, Tide Gown, Dungarees, Football Kit, Space Suit, Puddle Coat, Brave Knight, Festival Drape, Blossom Robe, Snuggle Coat, Comfy Hoodie, Varsity Jacket, Denim Day, Sporty Stripes, Street Dancer, Disco Jumpsuit |
| Colours | 20 | fabrics |
| Extra | 16 | Big Bow, Flower Crown, Kitty Ears, Tiara, Unicorn Horn, Royal Crown, Bobble Hat, Sun Hat, Headphones, Star Clips, Backpack, Star Cap, Bucket Hat, Kitty Headphones, Bunny Ears, Big Daisy |
| Neck | 7 | Rainbow Beads, Heart Locket, Cosy Scarf, Bandana, Flower Garland, Bow Tie, Star Medal |
| Wings | 5 | Fairy, Butterfly, Feather, Dragonfly, Petal |
| Eye shape | 4 | Round, Almond, Sparkly, Gentle |
| Cheeks | 6 | Rosy, Freckles, Hearts, Stars, Rainbows, Just Me |
| Face paint | 6 | Butterfly Face, Kitty Whiskers, Tiger, Flower Face, Festival Glitter, Hero Mask |
| Glasses | 7 | Round, Square, Heart, Star, Cool Shades, Cat Eye, Flower |
| Hearing aids | 3 | Blue Hearing Aids, Pink Hearing Aids, Star Hearing Aids |
| Shoes | 8 | Matching, Trainers, Boots, Sandals, Bunny Slippers, High Tops, Rainbow Platforms, Sparkle Shoes |
| Pattern | 8 | Plain, Spots, Stars, Flowers, Rainbow Spots, Little Hearts, Clouds, Butterflies |
| Height | 3 | Little, Middle, Tall |
| Flying friend | 5 | Twinkle light, Butterfly pair, Puff cloud, Ribbon kite, Star sprite |

# Moves, sky and sound

## Moves and poses (18)
- **Getting about (4):** jump, skate, glide, swim
- **Dances (4)** · **Photo poses (4)**
- **Waves and feelings (4):** wave, cheer, sit, hearts
- **In the air (2):** twirl, and a loop every third time

## Sky (8)
Sun, crescent moon, stars, shooting stars, northern lights, clouds, floating isles, and a rainbow that grows brighter with every lantern.

## Sounds and music (41)
- **Music (5):** one song, and one instrument per player: harp, music box, strings, marimba
- **Effects (24):** the entries in `Sound.fx`
- **Farm voices (10):** `VOICES` in `src/game/farm.js`
- **Nature (2):** birds by day, crickets by night

# How it plays
Features rather than items, so not in the final count.

- **The heart of it:** bloom the ground by moving, wake 7 lanterns, festival, then a new dream
- **Together:** 1 to 4 players joining any time, split screen that melts into one, parades, dance ribbon, sky ribbon, fly to a friend, group photos
- **At the farm:** brush, pet, share treats, hatch eggs, water the garden, splash in mud, leap into the hay
- **World:** 12-minute day and night, a sea to swim and float on, a live map
- **Dress-up:** a whole look in one press, surprise dice, undo, turn the doll round, everything in pictures
- **Screens:** title, dress-up, map, pause menu, settings (4 tabs, 19 settings, every button changeable)
- **Playing with:** Xbox, PlayStation, Switch and other controllers, two on one keyboard, mouse
- **Looking after things:** saves by itself with a backup, holds 60 fps by itself
