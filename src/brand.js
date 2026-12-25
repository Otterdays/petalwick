// PETALWICK brand tokens. The single source of truth for colour, emblems and
// wardrobe palettes. Docs: docs/DESIGN_LANGUAGE.md. No raw hex anywhere else
// unless it is a one-off material inside a prop generator.

export const BRAND = {
  name: 'Petalwick',
  tagline: 'Everywhere you go, something blooms.',
};

/** '#rrggbb' -> [r,g,b] in 0..1 (display space; the renderer shades in display space on purpose) */
export const hex = (h) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
export const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const C = {
  rose: hex('#FF5FA2'), blush: hex('#FFA8CB'), peach: hex('#FFB199'), butter: hex('#FFE08A'),
  mint: hex('#8FE3C8'), sky: hex('#7CCBFF'), lilac: hex('#B79CFF'), plum: hex('#4A2355'),
  cream: hex('#FFF6EC'), gold: hex('#FFCB57'), white: [1, 1, 1],
};

// Every player is a colour AND a shape, so nobody needs to read or see colour well.
export const PLAYERS = [
  { id: 0, emblem: 'heart',  name: 'Heart',  glyph: '♥', color: hex('#FF4F9A'), css: '#FF4F9A' },
  { id: 1, emblem: 'star',   name: 'Star',   glyph: '★', color: hex('#FFB82E'), css: '#FFB82E' },
  { id: 2, emblem: 'moon',   name: 'Moon',   glyph: '☾', color: hex('#8E6BFF'), css: '#8E6BFF' },
  { id: 3, emblem: 'clover', name: 'Clover', glyph: '♣', color: hex('#17C3A2'), css: '#17C3A2' },
  { id: 4, emblem: 'diamond', name: 'Diamond', glyph: '♦', color: hex('#2FA8FF'), css: '#2FA8FF' },
];
export const SEATS_MAX = PLAYERS.length; // four controllers and the keyboard with the mouse

// Saved looks keep a colour's place in its list: only ever add at the END. The wardrobe sorts skin tones for the eye.
export const SKIN = ['#FFE3D1', '#FAD1B5', '#EDB98F', '#D99A6C', '#BD7A4E', '#97592F', '#70401F', '#4E2A17',
  '#C98A5E', '#A8683D', '#835030', '#3A1F12'].map(hex);
export const HAIR = ['#2B1B1E', '#5A3221', '#8E5330', '#C98545', '#F2C76B', '#FBE7B2', '#D9543A', '#FF7FB4',
  '#B98BFF', '#6EC6FF', '#5FDDBE', '#F4F0FF', '#8A1F3D', '#3D6FE0', '#2FA36B', '#C4BFD0', '#FF9A3D', '#6A3FC4'].map(hex);
export const EYES = ['#5B3A29', '#3E8E5A', '#3C86D8', '#8A5BE0', '#D9822B', '#D94F8C', '#7F8FA6', '#9A7B3E', '#2FB5B0', '#33222E'];

// [main, trim, accent]
export const FABRIC = [
  ['#FF5FA2', '#FFD3E4', '#FFF6EC'], ['#B79CFF', '#EDE4FF', '#FFE08A'], ['#7CCBFF', '#E1F4FF', '#FF9CC6'],
  ['#4FD1B0', '#DDFBF1', '#FFE08A'], ['#FFC94D', '#FFF4CF', '#FF7FB4'], ['#FF8E72', '#FFE5DA', '#8FE3C8'],
  ['#FFF1F7', '#FFB6D3', '#B79CFF'], ['#C03A82', '#FF9CC6', '#FFCB57'], ['#4B5BD6', '#BFD0FF', '#FFE9A8'],
  ['#2E1F4D', '#B79CFF', '#FFCB57'], ['#E8456B', '#FFD0DA', '#FFE08A'], ['#63B84E', '#E3F7CF', '#FFCB57'], ['#4F7CB8', '#FFF4CF', '#FF8E72'],
  ['#1E9BA8', '#CFF5F2', '#FFCB57'], ['#D7263D', '#FFF6EC', '#4A2355'], ['#A8D93A', '#F4FFD6', '#FF5FA2'], ['#8A5A44', '#FFE3C9', '#8FE3C8'],
  ['#C9C4DA', '#FFFFFF', '#B79CFF'], ['#FF7A3D', '#FFF0D6', '#7CCBFF'], ['#3A2A3F', '#FF9CC6', '#8FE3C8'],
].map((r) => r.map(hex));

export const OUTFITS = [
  { id: 'twirl',   name: 'Twirl Dress' },
  { id: 'skater',  name: 'Skater Day' },
  { id: 'tutu',    name: 'Tutu Cloud' },
  { id: 'explore', name: 'Explorer' },
  { id: 'gown',    name: 'Starlight Gown' },
  { id: 'tide',    name: 'Tide Gown' },
  { id: 'dungarees', name: 'Dungarees' },
  { id: 'football',  name: 'Football Kit' },
  { id: 'space',     name: 'Space Suit' },
  { id: 'rain',      name: 'Puddle Coat' },
  { id: 'knight',    name: 'Brave Knight' },
  { id: 'festive',   name: 'Festival Drape' },
  { id: 'kimono',    name: 'Blossom Robe' },
  { id: 'coat',      name: 'Snuggle Coat' },
  { id: 'hoodie',    name: 'Comfy Hoodie' },
  { id: 'varsity',   name: 'Varsity Jacket' },
  { id: 'denim',     name: 'Denim Day' },
  { id: 'track',     name: 'Sporty Stripes' },
  { id: 'street',    name: 'Street Dancer' },
  { id: 'disco',     name: 'Disco Jumpsuit' },
];
export const HAIRSTYLES = [
  { id: 'waves',  name: 'Long Waves' },
  { id: 'pony',   name: 'High Ponytail' },
  { id: 'puffs',  name: 'Cloud Puffs' },
  { id: 'curls',  name: 'Big Curls' },
  { id: 'braids', name: 'Twin Braids' },
  { id: 'bob',    name: 'Neat Bob' },
  { id: 'straight', name: 'Long and Straight' },
  { id: 'afro',     name: 'Round Afro' },
  { id: 'locs',     name: 'Locs' },
  { id: 'bantu',    name: 'Bantu Knots' },
  { id: 'cornrows', name: 'Cornrows' },
  { id: 'crop',     name: 'Short Crop' },
  { id: 'hijab',    name: 'Hijab' },
  { id: 'spacebuns', name: 'Space Buns' },
  { id: 'halfup',    name: 'Waves and Topknot' },
  { id: 'boxbraids', name: 'Box Braids' },
  { id: 'mermaid',   name: 'Mermaid Braid' },
  { id: 'crownbraid', name: 'Braid Crown' },
];
export const EXTRAS = [
  { id: 'none',   name: 'Nothing' },
  { id: 'bow',    name: 'Big Bow' },
  { id: 'flower', name: 'Flower Crown' },
  { id: 'ears',   name: 'Kitty Ears' },
  { id: 'tiara',  name: 'Tiara' },
  { id: 'horn',   name: 'Unicorn Horn' },
  { id: 'crown',  name: 'Royal Crown' },
  { id: 'beanie', name: 'Bobble Hat' },
  { id: 'sunhat', name: 'Sun Hat' },
  { id: 'phones', name: 'Headphones' },
  { id: 'clips',  name: 'Star Clips' },
  { id: 'backpack', name: 'Backpack' },
  { id: 'cap',      name: 'Star Cap' },
  { id: 'bucket',   name: 'Bucket Hat' },
  { id: 'catphones', name: 'Kitty Headphones' },
  { id: 'bunny',    name: 'Bunny Ears' },
  { id: 'daisy',    name: 'Big Daisy' },
];
export const WINGS = [
  { id: 'fairy',     name: 'Fairy' },
  { id: 'butterfly', name: 'Butterfly' },
  { id: 'feather',   name: 'Feather' },
  { id: 'dragonfly', name: 'Dragonfly' },
  { id: 'petal',     name: 'Petal' },
];
// Looks added after the first release. The FIRST entry of each list is what a saved look without the field shows.
export const EYE_SHAPES = [{ id: 'round', name: 'Round' }, { id: 'almond', name: 'Almond' }, { id: 'sparkle', name: 'Sparkly' }, { id: 'gentle', name: 'Gentle' }];
export const CHEEKS = [{ id: 'rosy', name: 'Rosy' }, { id: 'freckles', name: 'Freckles' }, { id: 'hearts', name: 'Hearts' }, { id: 'stars', name: 'Stars' }, { id: 'rainbow', name: 'Rainbows' }, { id: 'natural', name: 'Just Me' }];
export const SHOES = [{ id: 'match', name: 'Matching' }, { id: 'sneakers', name: 'Trainers' }, { id: 'boots', name: 'Boots' }, { id: 'sandals', name: 'Sandals' }, { id: 'bunny', name: 'Bunny Slippers' }, { id: 'hightops', name: 'High Tops' }, { id: 'platforms', name: 'Rainbow Platforms' }, { id: 'glitter', name: 'Sparkle Shoes' }];
export const PRINTS = [{ id: 'plain', name: 'Plain' }, { id: 'dots', name: 'Spots' }, { id: 'stars', name: 'Stars' }, { id: 'flowers', name: 'Flowers' }, { id: 'rainbow', name: 'Rainbow Spots' }, { id: 'hearts', name: 'Little Hearts' }, { id: 'clouds', name: 'Clouds' }, { id: 'butterflies', name: 'Butterflies' }];
export const SPECS = [{ id: 'none', name: 'No Glasses' }, { id: 'round', name: 'Round' }, { id: 'square', name: 'Square' }, { id: 'heart', name: 'Heart' }, { id: 'star', name: 'Star' }, { id: 'shades', name: 'Cool Shades' }, { id: 'cateye', name: 'Cat Eye' }, { id: 'flower', name: 'Flower' }];
export const AIDS = [{ id: 'none', name: 'None' }, { id: 'sky', name: 'Blue Hearing Aids' }, { id: 'rose', name: 'Pink Hearing Aids' }, { id: 'star', name: 'Star Hearing Aids' }];
export const HEIGHTS = [{ id: 1, name: 'Middle' }, { id: 0.93, name: 'Little' }, { id: 1.06, name: 'Tall' }];
export const STREAKS = [{ id: 'none', name: 'No Streaks' }, { id: 'pink', name: 'Pink Streaks', color: '#FF5FA2' }, { id: 'blue', name: 'Blue Streaks', color: '#4FA8FF' }, { id: 'purple', name: 'Purple Streaks', color: '#9A6BFF' },
  { id: 'mint', name: 'Mint Streaks', color: '#4FE0B8' }, { id: 'gold', name: 'Gold Streaks', color: '#FFCB57' }, { id: 'rainbow', name: 'Rainbow Streaks' }];
export const PAINTS = [{ id: 'none', name: 'No Face Paint' }, { id: 'butterfly', name: 'Butterfly Face' }, { id: 'cat', name: 'Kitty Whiskers' }, { id: 'tiger', name: 'Tiger' }, { id: 'flowers', name: 'Flower Face' }, { id: 'glitter', name: 'Festival Glitter' }, { id: 'mask', name: 'Hero Mask' }];
export const NECKS = [{ id: 'none', name: 'Nothing Here' }, { id: 'beads', name: 'Rainbow Beads' }, { id: 'locket', name: 'Heart Locket' }, { id: 'scarf', name: 'Cosy Scarf' }, { id: 'bandana', name: 'Bandana' }, { id: 'garland', name: 'Flower Garland' }, { id: 'bowtie', name: 'Bow Tie' }, { id: 'medal', name: 'Star Medal' }];
// Whole outfits in one press, for the smallest hands. They change clothes only: never a child's skin, hair, face, glasses or
// hearing aids. Nothing here may still be wrapped as a gift (tested).
const style = (id, name, outfit, fabric, extra, shoes, print, neck) => ({ id, name, look: { outfit, fabric, extra, shoes, print, neck } });
export const STYLES = [
  style('popstar', 'Pop Star', 'disco', 0, 'catphones', 'platforms', 'plain', 'none'),
  style('cosy', 'Cosy Day', 'hoodie', 1, 'beanie', 'bunny', 'clouds', 'none'),
  style('champion', 'Champion', 'track', 14, 'cap', 'hightops', 'plain', 'medal'),
  style('artist', 'Little Artist', 'dungarees', 12, 'bucket', 'hightops', 'rainbow', 'bandana'),
  style('blossom', 'Blossom Fairy', 'tutu', 6, 'flower', 'glitter', 'flowers', 'garland'),
  style('cool', 'Cool Crew', 'varsity', 10, 'phones', 'sneakers', 'plain', 'none'),
  style('dancer', 'Show Time', 'street', 19, 'cap', 'hightops', 'stars', 'beads'),
  style('sunny', 'Sunny Picnic', 'denim', 4, 'sunhat', 'sandals', 'flowers', 'locket'),
  style('astronaut', 'Moon Explorer', 'space', 2, 'none', 'match', 'plain', 'none'),
  style('puddles', 'Puddle Jumper', 'rain', 3, 'bucket', 'match', 'dots', 'none'),
  style('hero', 'Brave Hero', 'knight', 11, 'none', 'boots', 'plain', 'none'),
  style('party', 'Birthday Party', 'twirl', 18, 'bow', 'glitter', 'hearts', 'locket'),
];
// Places off the beaten path. None of them has a lantern; they are just worth finding.
export const PLACES = {
  petalspire: 'Petal Spire', cloudgarden: 'Cloud Garden', treehouses: 'Nestling Treehouses', fairyspire: 'Fairy Spires',
  falls: 'Rainbow Falls', turtle: 'Dozy Turtle Isle', teaparty: 'Tea Picnic', wishwell: 'Wishing Well',
  fairyring: 'Fairy Ring', balloons: 'Balloon Post', farm: 'Clover Farm',
  moonobservatory: 'Moon Observatory', moonflowers: 'Moonflower Garden', mooncave: 'Crystal Cave', moonpool: 'Moon Pool',
  faircoaster: 'Star Comet Station', fairbigtop: 'Twinkle Big Top', fairrink: 'Glow Skating Ring', fairswings: 'Sky Swings', // Starspin Fair
  halt_meadow: 'Buttercup Meadow', halt_sweet: 'Sweetwhirl Shore', halt_cove: 'Pearly Cove Halt', halt_frost: 'Sugarfrost Ledge', halt_linden: 'Lindenlight Halt', halt_moon: 'Moonpetal Shore', halt_wood: 'Whisperwood Halt', halt_coral: 'Coral Shore',
};

// The Starfall Express, our own midnight winter train: deep blue and warm gold, lit windows, and the railway under it.
export const RAIL = Object.fromEntries(Object.entries({
  navy: '#27317A', navy2: '#3B4AA6', deep: '#171C47', ink: '#20183F', gold: '#FFC94F', brass: '#E3A33C', cream: '#FFF3E2', berry: '#B43C74', wine: '#7C2A66', teal: '#2E8C93',
  steel: '#8C90BC', steelHi: '#E2E5FF', sleeper: '#93637A', sleeper2: '#7C5070', gravel: '#B9ABD2', gravel2: '#9C8CBB', stone: '#D4C4EE', stone2: '#B59FD9', stoneLo: '#9A84C4',
  grass: '#8FDDA8', grassHi: '#BCEE9E', grassLo: '#58C9AC', snow: '#F8F7FF', ice: '#CDEBFF', ember: '#FF8A3C', lamp: '#FFEBA8', glow: '#FFD27A', wood: '#C28468', wood2: '#A5684F', coal: '#2A2350',
}).map(([k, v]) => [k, hex(v)]));

// Gifts, in the order they are unwrapped. Everything else is available from the first minute.
export const GIFTS = [
  ['extra', 'tiara'], ['wings', 'butterfly'], ['outfit', 'gown'], ['fabric', 7], ['extra', 'horn'],
  ['outfit', 'tide'], ['wings', 'feather'], ['fabric', 8], ['fabric', 9],
  ['extra', 'crown'], ['wings', 'dragonfly'],
];

// A little friend that flies along with each child. Chosen in dress-up; 'none' for old islands.
export const BUDDIES = [
  { id: 'none', name: 'Just me' }, { id: 'fairy', name: 'Twinkle light' }, { id: 'butterflies', name: 'Butterfly pair' },
  { id: 'cloud', name: 'Puff cloud' }, { id: 'kite', name: 'Ribbon kite' }, { id: 'star', name: 'Star sprite' },
];

// Wild critters, and what they are tinted.
export const CRITTER = {
  fur: ['#FFF4EC', '#F3D3B8', '#D9B8CF', '#C9BFEA', '#FFD3E4'].map(hex), cat: ['#FFD9B0', '#FFF4EC', '#B9A6D8', '#F7B58C', '#8E7FA8'].map(hex), deer: ['#F0BE98', '#E8AE9C', '#F6D2B0'].map(hex),
  bird: ['#7CCBFF', '#FFA8CB', '#FFE08A', '#8FE3C8', '#B79CFF', '#FFB199'].map(hex), frog: ['#7FDDB0', '#A7E58A', '#6FD3C8'].map(hex), crab: ['#FF8E72', '#FF7BAC', '#FFB36B'].map(hex),
  dusk: hex('#6E4660'), fox: ['#FF9A5E', '#FFB27C', '#EDE6FB'].map(hex), owl: ['#B9A1E0', '#EBC3A0', '#F5CFE0'].map(hex), squirrel: ['#EE9C6E', '#C79CCB', '#F3BD83'].map(hex), panda: ['#E5764A', '#EC8A55'].map(hex), cygnet: hex('#DCD3F0'), turtle: ['#8FE3B4', '#86D9D6', '#BDE88C'].map(hex), shell: ['#3FB394', '#C8F0B8'].map(hex), seal: ['#CFC8EE', '#FFF4EC', '#E3C9D8'].map(hex), foal: ['#FFF6FB', '#EFE7FF', '#FFEADB'].map(hex), wool: ['#FFF8FA', '#FFDCEB', '#E7DCFF', '#DCF5E9'].map(hex), peacock: ['#35B7C8', '#4F86EA', '#F2EEFF'].map(hex),
  spine: hex('#A9808F'), spine2: hex('#C79FA6'), face: hex('#FFE9D6'), coat: hex('#5D5FA8'), whale: hex('#A9C4FF'), dolphin: hex('#8FB8F2'), belly: hex('#FFF6FA'), beak: hex('#FFB04D'), duck: hex('#FFE46E'), nose: hex('#FF7FA0'), iris: hex('#A9714F'), ink: hex('#3A1F33'), glow: hex('#FFF0A0'), hoof: hex('#8A5F6E'),
};

// The farm by Pony Meadow's barn: coats, straw, soil and water.
export const FARM = {
  barn: hex('#FF9DB8'), barnIn: hex('#FFE4EC'), roof: hex('#B79CFF'), roof2: hex('#A486F5'),
  wood: hex('#D9A58C'), plank: hex('#FFD9C0'), plank2: hex('#F6BFAE'),
  straw: hex('#FFD877'), straw2: hex('#FFE8A6'), mud: hex('#BE8E7E'), mud2: hex('#D2A591'), soil: hex('#C99A86'),
  water: hex('#8FE0F5'), leaf: hex('#7FDDB0'), stone: hex('#CDBBEA'), stone2: hex('#B9A0E0'),
  wool: hex('#FFF4FA'), sheepFace: hex('#D9B8CF'), pig: hex('#FFB7CE'), pig2: hex('#FF93B6'),
  cow: hex('#FFF8F2'), cowPatch: hex('#C9A8E8'), muzzle: hex('#FFC0CF'), goat: hex('#F3E6D8'),
  hen: hex('#FFE3AE'), chick: hex('#FFE46E'), beak: hex('#FFA64D'), orange: hex('#FF9A52'), ink: hex('#3A1F33'),
};
