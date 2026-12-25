// docs/FEATURELIST.md is the owner's central list of everything in the game. This keeps it true: the counts marked
// "code" must match the game, the totals must add up, and everything with a name must be on the list.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
globalThis.addEventListener ??= () => { }; // Input registers key listeners in the browser
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js'), { Game } = await import('../src/game/game.js'),
  { ROWS, ROW_W } = await import('../src/gfx/layout.js'), { REGIONS } = await import('../src/world/terrain.js'), { PROPS } = await import('../src/world/props.js'),
  { homeKind } = await import('../src/world/homes.js'), { CRITTERS } = await import('../src/actors/critters.js'), { FRIENDS } = await import('../src/actors/playthings.js'),
  { STYLES, COOPERS } = await import('../src/actors/farmfolk.js'), { DRESS_ROWS } = await import('../src/ui/logic.js'), { PLACES, GIFTS, WINGS } = await import('../src/brand.js');

const doc = fs.readFileSync(new URL('../docs/FEATURELIST.md', import.meta.url), 'utf8').replace(/\r/g, '');
const world = new World(), gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { }, setFixed() { }, addBlob() { }, setMesh() { } };
const g = new Game({ world, paint: new Paint((x, z) => world.height(x, z)), gfx, sound: { fx() { }, update() { }, beat: () => 0, level: [0, 0, 0, 0] }, input: { rumble() { } } });
REGIONS.forEach((_, k) => g.wake(k, { brand: { color: [1, 1, 1] } })); // every lantern brings its Puffkins

const placed = (types) => world.props.filter((p) => types.includes(p.type)).length;
// props that belong to another line of the list; whatever is left is "Buildings and scenery"
const FAR = ['petalspire', 'cloudgarden', 'treehouses', 'fairyspire', 'falls', 'turtle', 'teaparty', 'wishwell', 'fairyring', 'balloons'];
const PLAY = ['wishfountain', 'boutique', 'merrybase', 'heartgoal', 'ballring', 'rainbowslide', 'petalkey', 'notepost', 'peekpot'];
const AIR = ['skyring', 'updraft'], scenery = Object.keys(PROPS).filter((t) => ![...FAR, ...PLAY, ...AIR, 'house', 'wheelbase'].includes(t));
const choices = DRESS_ROWS.flatMap((r) => (r.list ?? r.colors).filter((q) => q.id !== 'none')); // "nothing" is not a thing
const farm = g.farm.flock.filter((a) => a !== g.farm.hen); // the giant hen is a ride

const COUNTS = { // line in the "Final count" table: [kinds, how many on the island]
  'Regions': [REGIONS.length, REGIONS.length],
  'Places to discover': [Object.keys(PLACES).length, placed(FAR) + 1 + Object.keys(PLACES).length - 11], // + the farm, which is many props, and each newer place once
  'Homes': [new Set(world.props.filter((p) => p.type === 'house').map((p) => homeKind(p.v))).size, placed(['house'])],
  'Buildings and scenery': [scenery.length, placed(scenery)],
  'Things to fly through': [AIR.length, placed(AIR)],
  'Rides': [6, g.ponies.length + g.cars.length + placed(['wheelbase']) + 3], // + hen, cow, hay cart
  'Neighbours': [2, g.npcs.length + g.folk.list.length],
  'Puffkins': [1, g.puffs.length],
  'Wild animals': [Object.keys(CRITTERS).length, g.wild.all.length],
  'Farm animals': [new Set(farm.map((a) => a.kind)).size, farm.length],
  'Surprise friends': [FRIENDS + COOPERS.chumN, FRIENDS + COOPERS.chumN],
  'Farm surprises': [STYLES.flat().length + COOPERS.vegN, STYLES.flat().length + COOPERS.vegN],
  'Things to find': [3, world.stars.length + g.lanterns.length + g.farm.nests.length],
  'Dress-up choices': [choices.length, 0],
};
const num = (s) => (s === '-' ? 0 : Number(s.replace(/,/g, '')));
const lines = [...doc.split('## Final count')[1].split('\n## ')[0].matchAll(/^\| (?!Line|---)(.+?) \| (.+?) \| (.+?) \| (.+?) \|$/gm)]
  .map((m) => ({ name: m[1].replace(/\*/g, ''), kinds: num(m[2].replace(/\*/g, '')), many: num(m[3].replace(/\*/g, '')), by: m[4] }));

test('the feature list counts what is really in the game', () => {
  for (const [name, want] of Object.entries(COUNTS)) {
    const l = lines.find((q) => q.name === name); assert.ok(l, `docs/FEATURELIST.md has no line "${name}"`);
    assert.deepEqual([l.kinds, l.many], want, `update "${name}" in docs/FEATURELIST.md: [kinds, on the island]`);
  }
  for (const l of lines) if (l.by === 'code') assert.ok(COUNTS[l.name], `"${l.name}" says code, but nothing here counts it`);
});
test('its totals add up', () => {
  const total = lines.find((q) => q.name === 'TOTAL'), rest = lines.filter((q) => q !== total), sum = (k) => rest.reduce((a, l) => a + l[k], 0);
  assert.ok(total); assert.deepEqual([total.kinds, total.many], [sum('kinds'), sum('many')], 'update TOTAL in docs/FEATURELIST.md: [kinds, on the island]');
});
test('everything with a name is on it', () => {
  const names = [...REGIONS.map((r) => r.name), ...Object.values(PLACES), ...DRESS_ROWS.flatMap((r) => [r.name, ...(r.list ?? []).filter((q) => q.id !== 'none').map((q) => q.name)]), ...[...scenery, ...Object.keys(CRITTERS)].map((t) => '`' + t + '`')];
  assert.deepEqual(names.filter((n) => !doc.includes(n)), [], 'add these to docs/FEATURELIST.md');
  for (const r of DRESS_ROWS) { // each wardrobe row carries its own count
    const n = (r.list ?? r.colors).filter((q) => q.id !== 'none').length; assert.ok(doc.includes(`| ${r.name} | ${n} |`), `wardrobe row "${r.name}" should say ${n}`);
  }
  assert.ok(doc.includes(`**Gifts: ${GIFTS.length}**`), `there are ${GIFTS.length} gifts`);
});
test('every wing that can be chosen has a model', () => {
  const made = new Set(), G = { bones: gfx.bones, spawn() { }, setFixed() { }, addBlob() { }, setMesh: (n) => made.add(n), setCritter() { }, faceTexture() { } }; g.gfx = G; g.dress = () => { }; g.wild.build = g.folk.build = function* () { };
  for (const _ of g.build());
  assert.deepEqual(WINGS.filter((w) => !made.has('wing' + w.id)).map((w) => w.id), []);
});
if (process.env.COUNTS) { console.log(COUNTS); console.log(Object.fromEntries(scenery.map((t) => [t, placed([t])]))); const w = {}; for (const c of g.wild.all) w[c.gull ? 'gull' : c.kind] = (w[c.gull ? 'gull' : c.kind] || 0) + 1; console.log(w); }
