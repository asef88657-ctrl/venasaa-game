// Puzzles — pure, testable puzzle logic (no rendering imports).
// Chapter 04 water-pressure sequence: three valves must be turned in the
// painted order (red → blue → yellow). A wrong valve vents the pressure
// and the sequence restarts — feedback is immediate and visual, never a
// hidden guessing game (one difficulty, per the design document).

export const VALVE_ORDER = ['valveRed', 'valveBlue', 'valveYellow'];

/**
 * Advance the valve sequence by one interaction.
 * @param {number} step current progress 0..3
 * @param {string} id valve interactable id
 * @returns {{step:number, correct:boolean, complete:boolean}}
 */
export function advanceValve(step, id) {
  const current = Math.max(0, Math.min(3, step | 0));
  if (current >= 3) return { step: 3, correct: true, complete: true };
  if (id === VALVE_ORDER[current]) {
    const next = current + 1;
    return { step: next, correct: true, complete: next >= 3 };
  }
  return { step: 0, correct: false, complete: false };
}

/**
 * Moving-platform lever decision (Chapter 04).
 * Standing on a bank, the lever CALLS the platform to that bank — it never
 * strands the player by sending the platform away empty. Standing ON the
 * deck, the lever departs to the far bank (or reverses mid-ride).
 * @param {{onDeck:boolean, side:'west'|'east', tx:number, westX:number, eastX:number}} ctx
 * @returns {'west'|'east'} destination bank
 */
export function platformDestination({ onDeck, side, tx, westX, eastX }) {
  if (onDeck) return tx > (westX + eastX) / 2 ? 'west' : 'east';
  return side;
}

/** Name shown in prompts for a valve id. */
export function valveLabel(id) {
  return { valveRed: 'Red valve', valveBlue: 'Blue valve', valveYellow: 'Yellow valve' }[id] || 'Valve';
}
