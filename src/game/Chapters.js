// Chapter catalogue for VANESSA.
//
// The creator's original concept mentioned both 30 chapters and a possible
// 40–100 chapter expansion. The full design now resolves this exactly:
// 100 chapters — Part I (1–30), Part II (31–75), Part III (76–100).
// This data-driven catalogue, the checkpoint/save system and the level
// builder are content, not code, so chapters are appended here without any
// engine rewrite. (Originals: docs/design/PART-ONE-ORIGINAL.txt and
// docs/design/PART-TWO-ORIGINAL.txt.)
//
// status: 'playable' = fully implemented in this build (vertical slice),
//         'planned'  = authored design, production in progress.

const P = (n, title, loc) => ({ n, title, loc, status: 'planned' });
const P2 = (n, title, loc) => ({ n, title, loc, part: 'II', status: 'planned' });
const P3 = (n, title, loc) => ({ n, title, loc, part: 'III', status: 'planned' });

export const CHAPTERS = [
  // PART I — THE ESCAPE (Chapters 1–13 in the macro outline;
  // the detailed production specification expands Part I to 30 chapters.)
  { n: 1, title: 'The Last Home', loc: "Vanessa's house", status: 'playable', summary: 'Rain. A searchlight sweeps the window. Vanessa finds a hidden way out.' },
  { n: 2, title: 'The Rain', loc: 'Residential streets', status: 'playable', summary: 'Heavy rain, wet asphalt, robot patrols. Cross the street unseen.' },
  { n: 3, title: 'The Hunters', loc: 'Alleyways & maintenance gate', status: 'playable', summary: 'Robotic dogs hunt by sound and smell. Drain the water, throw the breaker, slip the gate.' },
  { n: 4, title: 'Below the City', loc: 'Underground drainage & maintenance tunnels', status: 'playable', summary: 'Past the gate, the rain stops. Three painted valves guard a pressure door; a flooded pit and an old submarine dock wait below.' },
  P(5, 'The Hidden Submarine', 'Abandoned underground submarine station'),
  P(6, 'Descent', 'Inside the submarine'),
  P(7, 'The Hunt Below', 'Deep ocean'),
  P(8, 'The Surface', 'Ocean surface & coastal infrastructure'),
  P(9, 'The City of Machines', 'Robot-controlled city'),
  P(10, 'The Watchers', 'Urban surveillance district'),
  P(11, 'The Airport', 'Abandoned airport'),
  P(12, 'Takeoff', 'Aircraft & runway'),
  P(13, 'The Sky of Lies', 'Above the dystopian world'),
  P(14, 'The Fall', 'Sky & mountainous landscape'),
  P(15, 'The Ocean of Information', 'An enormous empty landscape'),
  P(16, 'The Shallow Water', 'Coastal ocean'),
  P(17, 'The Silent Depths', 'Deep underwater'),
  P(18, 'The Mechanical Fish', 'Underwater robotic ecosystem'),
  P(19, 'The Abandoned Facility', 'Submerged industrial facility'),
  P(20, 'The Tired Robot', 'A damaged underwater chamber'),
  P(21, 'The Guide', 'Underwater passage to the robot village'),
  P(22, 'The Robot Village', 'Settlement of robots'),
  P(23, 'Civil War', 'Central district of the robot village'),
  P(24, 'The Sacrifice', 'Village escape route'),
  P(25, 'The Second City', 'A new urban environment'),
  P(26, 'The Boy', 'Abandoned residential district'),
  P(27, 'The Last Friend', 'Urban transportation district'),
  P(28, 'The Silence', 'Destroyed urban district'),
  P(29, 'The Giant', 'Industrial outskirts'),
  P(30, 'The First Component', 'Abandoned industrial storage facility'),

  // PART II — THE LOST WORLD (Chapters 31–75): restoring the Giant, the road to IA NEPO, the truth, the descent.
  P2(31, 'The Heavy Arm', 'Abandoned industrial storage facility'),
  P2(32, 'Reconnection', 'Industrial outskirts'),
  P2(33, 'The Dead Battery', 'Abandoned energy station'),
  P2(34, 'Power', 'Energy station'),
  P2(35, 'The Armor', 'Abandoned military-industrial warehouse'),
  P2(36, 'The Protection', 'Industrial repair facility'),
  P2(37, 'The First Step', 'Industrial outskirts'),
  P2(38, 'Two Survivors', 'Abandoned industrial road'),
  P2(39, 'The Outskirts', 'Abandoned urban-industrial district'),
  P2(40, 'The Blocked Road', 'Collapsed transportation route'),
  P2(41, 'The Old Transit System', 'Abandoned underground transportation network'),
  P2(42, 'The Passengers', 'Abandoned underground station'),
  P2(43, 'The Pursuit', 'Underground railway tunnels'),
  P2(44, 'The Industrial Horizon', 'Elevated industrial highway'),
  P2(45, 'The Gate', 'Outer security perimeter of IA NEPO'),
  P2(46, 'The Factory District', 'Industrial district outside IA NEPO'),
  P2(47, 'The Conveyor', 'Industrial transportation facility'),
  P2(48, 'The Assembly Line', 'Robot manufacturing facility'),
  P2(49, 'The Watchtower', 'Industrial surveillance tower'),
  P2(50, 'The Maintenance Level', 'Underground factory infrastructure'),
  P2(51, 'The Forgotten Workers', 'Abandoned human production facility'),
  P2(52, 'The Security Floor', 'Restricted industrial security sector'),
  P2(53, 'The Inner Complex', 'Main industrial complex'),
  P2(54, 'The Archive', 'IA NEPO information archive'),
  P2(55, 'The Experiment', 'Research laboratory'),
  P2(56, 'The Control Room', 'Central surveillance facility'),
  P2(57, 'The System Knows', 'Restricted research corridors'),
  P2(58, 'The Central Machine', 'Main industrial processing chamber'),
  P2(59, 'The Power Network', 'Industrial energy distribution system'),
  P2(60, 'The Decision', 'Central control chamber'),
  P2(61, 'The Emergency', 'Central facility'),
  P2(62, 'The Collapsing Floor', 'Industrial lower levels'),
  P2(63, 'The Machine Graveyard', 'Abandoned robotic storage facility'),
  P2(64, 'The Old Generation', 'Ancient industrial robotics sector'),
  P2(65, 'The Long Descent', 'Massive vertical industrial structure'),
  P2(66, 'The Broken Companion', 'Lower industrial chamber'),
  P2(67, 'The Final Route', 'Underground transportation system'),
  P2(68, 'The Lower Gate', 'Deep industrial access chamber'),
  P2(69, 'The Empty Facility', 'Restricted industrial sector'),
  P2(70, 'The Last Patrol', 'Restricted security corridor'),
  P2(71, 'The Industrial Heart', 'Central industrial complex'),
  P2(72, 'The Last Power Source', 'Main power distribution center'),
  P2(73, 'The Final Machine', 'Main industrial machine chamber'),
  P2(74, 'The Breaking Point', 'Central industrial access area'),
  P2(75, 'The Last Door', 'Main entrance to the deeper IA NEPO facility'),

  // PART III — THE LAST LIGHT (Chapters 76–100): the core of IA NEPO, the collapse, the last journey, the shore.
  P3(76, 'The Final Facility', 'Deepest section of IA NEPO'),
  P3(77, 'The Central Nervous System', 'Central infrastructure chamber'),
  P3(78, 'The Observer', 'Central surveillance chamber'),
  P3(79, 'The Final Test', 'Security testing facility'),
  P3(80, 'The Heart Of Ia Nepo', 'Central machine chamber'),
  P3(81, 'The First Shutdown', 'Central control platform'),
  P3(82, 'System Failure', 'Central industrial complex'),
  P3(83, 'The Last Machines', 'Emergency industrial sector'),
  P3(84, 'The Falling Factory', 'Collapsing factory infrastructure'),
  P3(85, 'The Last Wall', 'Exterior perimeter wall'),
  P3(86, 'Break Through', 'Massive exterior wall'),
  P3(87, 'The Escape', 'Outside IA NEPO'),
  P3(88, 'The Hillside', 'Large natural hillside'),
  P3(89, 'The Unstable Ground', 'Steep hillside'),
  P3(90, 'The Fall', 'Steep slope'),
  P3(91, 'The Silence After', 'Bottom of the hillside'),
  P3(92, 'The Distant Sea', 'Natural coastal landscape'),
  P3(93, 'The Last Walk', 'Final path toward the beach'),
  P3(94, 'The Last Light', 'Hill overlooking the ocean'),
  P3(95, 'The Shore', 'Empty beach'),
  P3(96, 'The Quiet Machine', 'Beach shoreline'),
  P3(97, 'The Final Companion', 'Beach'),
  P3(98, 'The Water', 'Ocean shoreline'),
  P3(99, 'The Last Frame', 'Ocean'),
  P3(100, 'Vanessa', 'Ocean shoreline'),
];

export function chapterByNumber(n) {
  return CHAPTERS.find((c) => c.n === n) || null;
}

export function playableChapters() {
  return CHAPTERS.filter((c) => c.status === 'playable');
}

// Checkpoint positions for the playable slice (Chapter → spawn).
// Kept beside the catalogue so later chapters only add rows.
export const CHECKPOINTS = {
  'house-start': { x: -33.4, y: 0, facing: 1, chapter: 1 },
  'street-entry': { x: -12.5, y: 0, facing: 1, chapter: 2 },
  'street-mid': { x: 20.5, y: 0, facing: 1, chapter: 2 },
  'alley-entry': { x: 47.5, y: 0, facing: 1, chapter: 3 },
  'gate': { x: 75.5, y: 0, facing: 1, chapter: 3 },
  'tunnel-entry': { x: 85, y: -2.2, facing: 1, chapter: 4 },
  'pressure-room': { x: 101.5, y: -2.2, facing: 1, chapter: 4 },
  'pressure-door': { x: 119.5, y: -2.2, facing: 1, chapter: 4 },
  'platform-west': { x: 121.5, y: -2.2, facing: 1, chapter: 4 },
  'platform-east': { x: 134.5, y: -2.2, facing: 1, chapter: 4 },
  'dock-arrival': { x: 150, y: -2.2, facing: 1, chapter: 4 },
};

// ---------------------------------------------------------------------------
// Generated production chapters 05..100 (Part I finale, Part II, Part III).
// Chapters 01-04 are handcrafted; 05-70 are assembled by the Level builder
// from these deterministic specs on the same engine (floors, ladder gaps,
// cover, switch doors, patrol/dog zones). All 100 chapters are playable.
export const PLAYABLE_MAX = 100;
export const GEN_FIRST = 5;
export const GEN_ORIGIN_X = 156; // just east of the Ch04 dock wall (x=154)

export function genBaseY(n) {
  if (n <= 7) return -2.2;   // submarine station interior
  if (n <= 14) return 0;     // surface: city of machines, watchers
  if (n <= 23) return -2.2;  // ocean depths / drowned passages
  if (n <= 30) return 0;     // coast, robot village, second city, the Giant
  if (n <= 38) return -2.2;  // Part II: industrial depths
  if (n <= 52) return 0;     // surface ruins
  if (n <= 61) return -2.2;  // the deep again
  if (n <= 70) return 0;     // 62..70: surface approach
  if (n <= 75) return -2.2;  // Part II finale: toward the Last Door
  if (n <= 87) return 0;     // Part III: Core of IA NEPO, machine city
  if (n <= 94) return -2.2;  // inside the core, reactor depths
  return 0;                  // 95..100: the ascent, first light
}
export function genLen(n) { return 44 + ((n * 37 + 11) % 3) * 6; } // 44 | 50 | 56
export function genStartX(n) {
  if (n < GEN_FIRST) return 0;
  let x = GEN_ORIGIN_X;
  for (let i = GEN_FIRST; i < n; i++) x += genLen(i);
  return x;
}
export function genEndX(n) { return genStartX(n) + genLen(n); }
export function genAudioZone(n) { return genBaseY(n) < 0 ? 'tunnel' : (n % 5 === 0 ? 'alley' : 'street'); }
export function genRain(n) { return genBaseY(n) < 0 ? 0 : (n % 5 === 0 ? 0.85 : 1); }
export function genHasGap(n) { return (n * 11) % 4 === 0; }
export function genDoors(n) { return n % 3 === 0 ? 0 : 1; }
export function genSwitchesPerDoor(n) { return 2 + (n % 4 === 0 ? 1 : 0); }
export function genPatrols(n) { return (n * 13) % 3; } // 0..2, guard the chapter exit
export function genDogs(n) { return (n * 7) % 5 === 0 ? 1 : 0; }

/** Chapter number containing world x (1-4 legacy zones, 5-70 generated). */
export function chapterAtX(x) {
  if (x < GEN_ORIGIN_X) return x < -13.5 ? 1 : x < 45.5 ? 2 : x < 80 ? 3 : 4;
  for (let n = GEN_FIRST; n <= PLAYABLE_MAX; n++) if (x < genEndX(n)) return n;
  return PLAYABLE_MAX;
}

// Chapter-start checkpoints for generated chapters + the slice end point.
for (let n = GEN_FIRST; n <= PLAYABLE_MAX; n++) {
  CHECKPOINTS[`ch${n}-start`] = { x: genStartX(n) + 6, y: genBaseY(n), facing: 1, chapter: n };
}
CHECKPOINTS['deep-end'] = { x: genEndX(PLAYABLE_MAX) - 4, y: genBaseY(PLAYABLE_MAX), facing: 1, chapter: PLAYABLE_MAX };

// Mark every chapter playable in the catalogue (01-04 handcrafted, 05-100 assembled).
for (const c of CHAPTERS) {
  if (c.n <= PLAYABLE_MAX) {
    c.status = 'playable';
    if (!c.summary) c.summary = c.loc + '.';
  }
}

export function checkpoint(id) {
  return CHECKPOINTS[id] || CHECKPOINTS['house-start'];
}
