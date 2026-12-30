// Chapter catalogue for VANESSA.
//
// The creator's original concept mentioned both 30 chapters and a possible
// 40–100 chapter expansion. Architecture decision (recorded in docs/GDD.md):
// Part I is authored as exactly 30 chapters. This data-driven catalogue, the
// checkpoint/save system and the level builder are content, not code — so the
// story can expand beyond 30 (toward 40–100) by appending chapters here,
// without any engine rewrite. Parts II and III get their own catalogues.
//
// status: 'playable' = fully implemented in this build (vertical slice),
//         'planned'  = authored design, production in progress.

const P = (n, title, loc) => ({ n, title, loc, status: 'planned' });

export const CHAPTERS = [
  // PART I — THE ESCAPE (Chapters 1–13 in the macro outline;
  // the detailed production specification expands Part I to 30 chapters.)
  { n: 1, title: 'The Last Home', loc: "Vanessa's house", status: 'playable', summary: 'Rain. A searchlight sweeps the window. Vanessa finds a hidden way out.' },
  { n: 2, title: 'The Rain', loc: 'Residential streets', status: 'playable', summary: 'Heavy rain, wet asphalt, robot patrols. Cross the street unseen.' },
  { n: 3, title: 'The Hunters', loc: 'Alleyways & maintenance gate', status: 'playable', summary: 'Robotic dogs hunt by sound and smell. Drain the water, throw the breaker, slip the gate.' },
  P(4, 'Below the City', 'Underground drainage & maintenance tunnels'),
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

  // PART II — THE LOST WORLD and PART III — THE LAST LIGHT are registered
  // in docs/CHAPTER_PLAN.md and plug into this same catalogue structure.
  // (Expand `part` field + entries when production reaches them.)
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
};

export function checkpoint(id) {
  return CHECKPOINTS[id] || CHECKPOINTS['house-start'];
}
