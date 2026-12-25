// Railway data only: where the lines run, where they stop, and which trains run on them. No code, no DOM.
// Add a line, a station or a train here and the rest of the rail code finds it.
//
// A line's points run round a closed loop in the direction of travel. A station sits at `at` (snapped onto the
// line); give three points in a row, straight through it, and it stands on a straight. `side` is where its
// platform goes: 'in' towards the middle of the world, 'out' away from it. A 'sea' halt has stairs down to the
// causeway it stands beside.

/** over the sea the line keeps this far from the middle of the world: the islets leave a ring free for it */
export const SEA_RING = 252;

export const LINES = [{
  id: 'starfall',
  points: [
    // Buttercup Meadow, heading east
    [-20, 178], [-3, 176], [14, 176], [32, 176], [50, 176],
    [78, 179], [120, 188], [157, 190], [182, 178],
    // over the Sweetwhirl causeway, then the halt
    [198, 156], [211, 137], [222, 119],
    [229, 97], [225, 73], [212, 52],
    // Pearly Cove, heading north
    [200, 30], [196, 10], [196, -9],
    [200, -33], [205, -53], [203, -73], [194, -91],
    // Sugarfrost ledge
    [179, -106], [163, -120], [148, -139],
    [127, -157], [101, -171], [76, -188], [46, -215], [12, -242], [-22, -251],
    // Lindenlight halt, then over its causeway
    [-41, -249], [-61, -244], [-81, -239],
    [-106, -231], [-146, -207], [-190, -167], [-222, -122], [-235, -94],
    // Moonpetal halt
    [-240, -79], [-245, -60], [-249, -40],
    [-246, -10], [-232, 22], [-208, 51], [-183, 68],
    // Whisperwood
    [-169, 81], [-157, 97], [-150, 115],
    [-150, 134], [-151, 153],
    // Coral Shore, then over its causeway
    [-149, 170], [-141, 185], [-127, 198],
    [-102, 209], [-74, 206], [-47, 189],
  ],
  stations: [
    { id: 'meadow', name: 'Buttercup Meadow', icon: '🌼', at: [14, 176], side: 'in', col: 'butter' },
    { id: 'sweet', name: 'Sweetwhirl Shore', icon: '🧁', at: [211, 137], side: 'in', col: 'rose', sea: true },
    { id: 'cove', name: 'Pearly Cove Halt', icon: '🐚', at: [196, 10], side: 'in', col: 'peach' },
    { id: 'frost', name: 'Sugarfrost Ledge', icon: '❄️', at: [162, -119], side: 'out', col: 'sky' },
    { id: 'linden', name: 'Lindenlight Halt', icon: '🏮', at: [-61, -244], side: 'in', col: 'peach', sea: true },
    { id: 'moon', name: 'Moonpetal Shore', icon: '🌙', at: [-245, -60], side: 'in', col: 'lilac', sea: true },
    { id: 'wood', name: 'Whisperwood Halt', icon: '🍄', at: [-157, 97], side: 'in', col: 'mint' },
    { id: 'coral', name: 'Coral Shore', icon: '🐠', at: [-141, 185], side: 'in', col: 'sky', sea: true },
  ],
  /** places where a little path crosses the track, with gates */
  crossings: [{ at: [62, 177] }, { at: [-150, 134] }],
}];

export const TRAINS = [
  { line: 'starfall', start: 'meadow', row: 146, cars: ['sleeper', 'dining', 'sleeper', 'observation', 'caboose'] },
];
