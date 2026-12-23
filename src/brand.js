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
];

export const SKIN = ['#FFE3D1', '#FAD1B5', '#EDB98F', '#D99A6C', '#BD7A4E', '#97592F', '#70401F', '#4E2A17'].map(hex);
export const HAIR = ['#2B1B1E', '#5A3221', '#8E5330', '#C98545', '#F2C76B', '#FBE7B2', '#D9543A', '#FF7FB4',
  '#B98BFF', '#6EC6FF', '#5FDDBE', '#F4F0FF'].map(hex);
export const EYES = ['#5B3A29', '#3E8E5A', '#3C86D8', '#8A5BE0', '#D9822B', '#D94F8C'];

// [main, trim, accent]
export const FABRIC = [
  ['#FF5FA2', '#FFD3E4', '#FFF6EC'], ['#B79CFF', '#EDE4FF', '#FFE08A'], ['#7CCBFF', '#E1F4FF', '#FF9CC6'],
  ['#4FD1B0', '#DDFBF1', '#FFE08A'], ['#FFC94D', '#FFF4CF', '#FF7FB4'], ['#FF8E72', '#FFE5DA', '#8FE3C8'],
  ['#FFF1F7', '#FFB6D3', '#B79CFF'], ['#C03A82', '#FF9CC6', '#FFCB57'], ['#4B5BD6', '#BFD0FF', '#FFE9A8'],
  ['#2E1F4D', '#B79CFF', '#FFCB57'],
].map((r) => r.map(hex));

export const OUTFITS = [
  { id: 'twirl',   name: 'Twirl Dress' },
  { id: 'skater',  name: 'Skater Day' },
  { id: 'tutu',    name: 'Tutu Cloud' },
  { id: 'explore', name: 'Explorer' },
  { id: 'gown',    name: 'Starlight Gown' },
  { id: 'tide',    name: 'Tide Gown' },
];
export const HAIRSTYLES = [
  { id: 'waves',  name: 'Long Waves' },
  { id: 'pony',   name: 'High Ponytail' },
  { id: 'puffs',  name: 'Cloud Puffs' },
  { id: 'curls',  name: 'Big Curls' },
  { id: 'braids', name: 'Twin Braids' },
  { id: 'bob',    name: 'Neat Bob' },
];
export const EXTRAS = [
  { id: 'none',   name: 'Nothing' },
  { id: 'bow',    name: 'Big Bow' },
  { id: 'flower', name: 'Flower Crown' },
  { id: 'ears',   name: 'Kitty Ears' },
  { id: 'tiara',  name: 'Tiara' },
  { id: 'horn',   name: 'Unicorn Horn' },
];
export const WINGS = [
  { id: 'fairy',     name: 'Fairy' },
  { id: 'butterfly', name: 'Butterfly' },
  { id: 'feather',   name: 'Feather' },
];
// Gifts, in the order they are unwrapped. Everything else is available from the first minute.
export const GIFTS = [
  ['extra', 'tiara'], ['wings', 'butterfly'], ['outfit', 'gown'], ['fabric', 7], ['extra', 'horn'],
  ['outfit', 'tide'], ['wings', 'feather'], ['fabric', 8], ['fabric', 9],
];
