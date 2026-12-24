# Design language

Pictures to match: [together](shots/together.png), [four apart](shots/four-apart.png), [dress-up](shots/dress-up.png), [farm](shots/farm.png).

## The idea: porcelain wakes into colour
The world has two states, and the difference between them *is* the art direction.

- **Asleep:** moon-pearl lilac porcelain. Pretty, never sad or scary. Shapes read; colours rest.
- **Awake:** candy pastel, kissed with the colour of whoever woke it.
- **Awake together** (two or more players on the same ground): bigger flowers that glow at night.

Anything new must look right in both. The world shader does this for free for every static prop.

## Shape
- Nothing has a hard edge. Buildings are `rbox()` (soft-cornered), roofs are bell-curved, trees are stacked puffs.
- Trim is icing: scallops, piping, a gold bauble. One flourish per object, not five.
- Repeating motifs: **bow, heart, five-petal flower, star**. Use these before inventing another.
- Dolls: head about a quarter of the height, big glossy eyes, small smile, friendly brows (inner ends high; the first set looked cross).

## Colour (`src/brand.js`)
| Token | Hex | Use |
|---|---|---|
| rose | `#FF5FA2` | brand, primary |
| butter / gold | `#FFE08A` / `#FFCB57` | light, reward, metal |
| mint / sky / lilac | `#8FE3C8` `#7CCBFF` `#B79CFF` | supporting pastels |
| plum | `#4A2355` | ink. We never use black |
| cream | `#FFF6EC` | paper. We rarely use pure white |

Shadows lean plum or warm, never grey. Large flat areas stay below about 95% brightness, or they bloom out to white.

**Players:** ♥ rose, ★ gold, ☾ violet, ♣ teal. Colour and shape always travel together.

## Light
Fixed sun direction (shadows are baked), changing colour. One day lasts 12 minutes: long bright day, peach-violet sunset, short indigo night with lamps, fireflies and aurora. Night is cosy, never dark.

## Movement
Everything is springy: hair and skirts trail, flowers pop open slightly too big and settle, puffkins hop. All dancing follows the song's beat, so everyone on the island is in time.

## Sound
Each player *is* an instrument: harp, music box, strings, marimba. Friends close together make the song fuller. Major key, soft attacks, no harsh or failing sounds.

## Interface
- Cream card, thick ribbon border in the player's colour, very round corners, plum text, weight 700+.
- One prompt per child at a time: button, picture, two or three words.
- Destructive choices are *held*, not pressed.
- Settings: four picture tabs, one row per thing, steps or a switch rather than numbers. 👯 marks what everyone shares. A change is heard, felt or seen at once.
- The wordmark is drawn from strokes in `src/ui/wordmark.js`. Do not retype it in a font.

## Words
Short, warm, concrete. "Wake the lantern", "Fly to a friend", "Controller is napping". Never "error", "failed" or "invalid" where a child can see it.
