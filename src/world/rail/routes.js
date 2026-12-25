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
    // Buttercup Meadow, heading east along the south shore
    [-22, 172], [-4, 172], [14, 172], [32, 172], [52, 171],
    [70, 167], [88, 165],
    // out over the sea to the ring, over the Sweetwhirl causeway, then the halt
    [105, 169], [123, 180], [147, 189], [172, 185], [189, 168], [199, 154], [211, 137], [222, 119],
    [229, 99], [226, 76], [213, 54],
    // ashore at Pearly Cove, heading north
    [197, 34], [190, 14], [189, -6],
    [186, -28], [181, -48], [177, -68], [173, -87],
    // Sugarfrost ledge, then round the north of the mountain
    [171, -103], [165, -121], [154, -136],
    [140, -146], [123, -152], [107, -155], [92, -161], [80, -170], [68, -182], [54, -200], [35, -224], [12, -243], [-20, -251],
    // the north sea viaduct behind the castle: Lindenlight halt, then over its causeway
    [-44, -248], [-65, -243], [-86, -236],
    [-108, -227], [-146, -205], [-179, -175], [-204, -146],
    // Moonpetal halt, before its causeway
    [-216, -129], [-228, -108], [-232, -86],
    // ashore on the west side, inside the falls islet
    [-226, -64], [-213, -49], [-195, -38], [-180, -28], [-170, -12], [-165, 8], [-165, 26], [-167, 43], [-166, 66],
    // Whisperwood
    [-160, 84], [-154, 99], [-148, 116],
    // past the coral road, with its halt
    [-139, 132], [-128, 145], [-114, 154], [-98, 160], [-81, 161], [-64, 164], [-45, 170],
  ],
  stations: [
    { id: 'meadow', name: 'Buttercup Meadow', icon: '🌼', at: [14, 172], side: 'in', col: 'butter' },
    { id: 'sweet', name: 'Sweetwhirl Shore', icon: '🧁', at: [211, 137], side: 'in', col: 'rose', sea: true },
    { id: 'cove', name: 'Pearly Cove Halt', icon: '🐚', at: [190, 14], side: 'in', col: 'peach' },
    { id: 'frost', name: 'Sugarfrost Ledge', icon: '❄️', at: [165, -121], side: 'out', col: 'sky' },
    { id: 'linden', name: 'Lindenlight Halt', icon: '🏮', at: [-65, -243], side: 'in', col: 'peach', sea: true },
    { id: 'moon', name: 'Moonpetal Shore', icon: '🌙', at: [-219, -119], side: 'in', col: 'lilac', sea: true },
    { id: 'wood', name: 'Whisperwood Halt', icon: '🍄', at: [-154, 99], side: 'in', col: 'mint' },
    { id: 'coral', name: 'Coral Shore', icon: '🐠', at: [-126, 147], side: 'in', col: 'sky' },
  ],
  /** places where a little path crosses the track, with gates */
  crossings: [{ at: [46, 171] }, { at: [-165, 36] }],
}];

export const TRAINS = [
  { line: 'starfall', start: 'meadow', row: 146, cars: ['sleeper', 'dining', 'sleeper', 'observation', 'caboose'] },
];

/** the stations as places with a name, for the map and the sign at the top of a child's view */
export const RAIL_SPOTS = LINES.flatMap((l) => l.stations.map((q) => ({ key: 'halt_' + q.id, icon: q.icon, name: q.name, x: q.at[0], z: q.at[1], r: 14, y: null })));
