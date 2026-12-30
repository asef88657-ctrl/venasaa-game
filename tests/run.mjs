// VANESSA headless tests — run with `npm test` (no dependencies).
// Covers the pure game logic: chapter catalogue, save system, stealth math,
// input polling and audio-engine guards. The 3D layer is verified by
// serving the game (see README) — no browser is available in CI sandboxes.
import {
  CHAPTERS, CHECKPOINTS, chapterByNumber, playableChapters,
  PLAYABLE_MAX, GEN_ORIGIN_X, genBaseY, genLen, genStartX, genEndX,
  genDoors, genSwitchesPerDoor, genHasGap, chapterAtX,
} from '../src/game/Chapters.js';
import { SaveSystem, defaultSaveState } from '../src/core/SaveSystem.js';
import { segmentHitsRect, hasLineOfSight, detectionRate, effectiveRange, inFacingCone } from '../src/game/Stealth.js';
import { Input } from '../src/core/Input.js';
import { AudioEngine } from '../src/core/AudioEngine.js';
import { advanceValve, valveLabel, VALVE_ORDER, platformDestination } from '../src/game/Puzzles.js';

let passed = 0, failed = 0;
function check(name, cond) {
  if (cond) { passed++; }
  else { failed++; console.error(`FAIL: ${name}`); }
}
function eq(name, a, b) { check(`${name} (got ${JSON.stringify(a)}, want ${JSON.stringify(b)})`, a === b); }

// --- Chapter catalogue -------------------------------------------------
eq('catalogue has exactly 100 chapters (30 + 45 + 25)', CHAPTERS.length, 100);
check('chapter numbers are 1..100 contiguous', CHAPTERS.every((c, i) => c.n === i + 1));
check('chapter titles are non-empty', CHAPTERS.every((c) => c.title && c.title.length > 2));
check('chapter locations are present', CHAPTERS.every((c) => c.loc && c.loc.length > 2));
eq('playable slice is chapters 1-100', playableChapters().map((c) => c.n).join(','), Array.from({ length: 100 }, (_, i) => i + 1).join(','));
eq('chapter 15 keeps the banner title', chapterByNumber(15).title, 'The Ocean of Information');
eq('chapter 31 opens Part II', chapterByNumber(31).title, 'The Heavy Arm');
eq('chapter 75 closes Part II', chapterByNumber(75).title, 'The Last Door');
eq('chapter 100 closes the story', chapterByNumber(100).title, 'Vanessa');
check('Part II/III entries carry their part tag', [31, 75, 76, 100].every((n) => !!chapterByNumber(n).part));
eq('unknown chapter → null', chapterByNumber(101), null);
for (const id of ['house-start', 'street-entry', 'street-mid', 'alley-entry', 'gate']) {
  check(`checkpoint ${id} exists`, !!CHECKPOINTS[id]);
}

// --- Save system --------------------------------------------------------
function memoryStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    _map: m,
  };
}
{
  const st = memoryStorage();
  const s = new SaveSystem(st);
  eq('fresh save chapter', s.state.chapter, 1);
  eq('fresh save has no stored save', s.hasSave(), false);
  s.write({ chapter: 2, checkpoint: 'street-entry', flags: { keyTaken: true } });
  eq('hasSave after write', s.hasSave(), true);
  const s2 = new SaveSystem(st);
  eq('reload chapter', s2.state.chapter, 2);
  eq('reload flag', s2.state.flags.keyTaken, true);
  s2.unlockChapter(3); s2.unlockChapter(3); s2.unlockChapter(2);
  eq('unlock dedupes + sorts', s2.state.unlocked.join(','), '1,2,3');
  s2.addPage('page1'); s2.addPage('page1'); s2.addPage('page2');
  eq('pages dedupe', s2.state.pages.join(','), 'page1,page2');
  s2.saveSettings({ quality: 'low', volume: 0.4, muted: true });
  const s3 = new SaveSystem(st);
  eq('settings roundtrip', s3.loadSettings().quality, 'low');
  st.setItem('vanessa.save.v1', '{corrupt json');
  const s4 = new SaveSystem(st);
  eq('corrupt save falls back to defaults', s4.state.chapter, defaultSaveState().chapter);
  s4.clear();
  eq('clear removes save', s4.hasSave(), false);
}

// --- Stealth math -------------------------------------------------------
const wall = { x1: 2, x2: 4, y1: 0, y2: 2 };
check('segment through wall hits', segmentHitsRect(0, 1, 6, 1, wall));
check('segment above wall misses', !segmentHitsRect(0, 3, 6, 3, wall));
check('segment short of wall misses', !segmentHitsRect(0, 1, 1.5, 1, wall));
check('vertical segment through wall hits', segmentHitsRect(3, -1, 3, 3, wall));
check('LOS blocked by wall', !hasLineOfSight(0, 1, 6, 1, [wall]));
check('LOS clear without wall', hasLineOfSight(0, 3, 6, 3, [wall]));
check('closer = faster detection', detectionRate(2, 9, 'walk') > detectionRate(8, 9, 'walk'));
check('running detected faster than crouching', detectionRate(4, 9, 'run') > detectionRate(4, 9, 'crouch'));
check('out of range = no detection', detectionRate(9.5, 9, 'run') === 0);
check('crouch shrinks sense range', effectiveRange(9, 'crouch') < effectiveRange(9, 'walk'));
check('target ahead is in cone', inFacingCone(0, 1, 1, 5, 1, 9));
check('target behind is not in cone', !inFacingCone(0, 1, 1, -5, 1, 9));
check('point-blank target is in cone', inFacingCone(0, 1, 1, -0.8, 1, 9));

// --- Input ---------------------------------------------------------------
{
  const inp = new Input();
  let s = inp.poll();
  eq('idle move = 0', s.move, 0);
  inp.keys.add('KeyD');
  s = inp.poll();
  eq('D moves right', s.move, 1);
  inp.keys.add('KeyA');
  s = inp.poll();
  eq('A+D cancel', s.move, 0);
  inp.setTouch('jump', true);
  s = inp.poll();
  eq('touch jump queued', s.jump, true);
  s = inp.poll();
  eq('jump queue consumed once', s.jump, false);
  inp.setTouch('interact', true);
  s = inp.poll();
  eq('interact queued', s.interact, true);
  s = inp.poll();
  eq('interact consumed', s.interact, false);
  inp.keys.clear();
  inp.setTouch('left', true);
  s = inp.poll();
  eq('touch left', s.move, -1);
}

// --- Audio guards (no AudioContext in Node) ------------------------------
{
  const a = new AudioEngine();
  a.setZone('street'); a.setZone('interior'); // must not throw pre-init
  a.setDanger(2); eq('danger clamps to 1', a.danger, 1);
  a.setDanger(-1); eq('danger clamps to 0', a.danger, 0);
  a.setVolume(4); eq('volume clamps to 1', a.volume, 1);
  a.footstep(true); a.spark(); a.gate(); // no-ops before init, must not throw
  check('audio not ready without gesture', a.ready === false);
}

// --- Chapter 04: pressure-valve puzzle (pure logic) ----------------------
{
  eq('valve order is red-blue-yellow', VALVE_ORDER.join('>'), 'valveRed>valveBlue>valveYellow');
  let r = advanceValve(0, 'valveRed');
  check('red first advances', r.correct && r.step === 1 && !r.complete);
  r = advanceValve(r.step, 'valveYellow');
  check('wrong valve vents pressure (reset)', !r.correct && r.step === 0);
  r = advanceValve(0, 'valveBlue');
  check('blue first is wrong', !r.correct && r.step === 0);
  r = advanceValve(advanceValve(advanceValve(0, 'valveRed').step, 'valveBlue').step, 'valveYellow');
  check('full sequence completes', r.correct && r.complete && r.step === 3);
  r = advanceValve(3, 'valveRed');
  check('completed sequence stays complete', r.complete && r.step === 3);
  eq('valve labels', [valveLabel('valveRed'), valveLabel('valveBlue'), valveLabel('valveYellow')].join('/'), 'Red valve/Blue valve/Yellow valve');
}

// --- Chapter 04: platform lever (call vs depart) ---------------------------
{
  const W = 125.2, E = 130.9;
  // Reported bug: platform away east, player on west bank pressing E must
  // CALL it back — never strand her by "sending" it east again.
  eq('west bank lever calls platform home', platformDestination({ onDeck: false, side: 'west', tx: E, westX: W, eastX: E }), 'west');
  eq('west lever at home stays', platformDestination({ onDeck: false, side: 'west', tx: W, westX: W, eastX: E }), 'west');
  eq('east bank lever calls platform home', platformDestination({ onDeck: false, side: 'east', tx: W, westX: W, eastX: E }), 'east');
  eq('on deck at west departs east', platformDestination({ onDeck: true, side: 'west', tx: W, westX: W, eastX: E }), 'east');
  eq('on deck at east departs west', platformDestination({ onDeck: true, side: 'east', tx: E, westX: W, eastX: E }), 'west');
  eq('on deck mid-ride reverses', platformDestination({ onDeck: true, side: 'east', tx: E, westX: W, eastX: E }), 'west');
}

// --- Chapter 04: catalogue + checkpoints ----------------------------------
{
  const ch4 = chapterByNumber(4);
  eq('chapter 4 title', ch4.title, 'Below the City');
  eq('chapter 4 playable', ch4.status, 'playable');
  eq('one hundred playable chapters', playableChapters().length, 100);
  for (const id of ['tunnel-entry', 'pressure-room', 'pressure-door', 'platform-west', 'platform-east', 'dock-arrival']) {
    const cp = CHECKPOINTS[id];
    check(`checkpoint ${id} exists (ch4, underground)`, !!cp && cp.chapter === 4 && cp.y === -2.2);
  }
}

// --- Generated chapters 05..70: specs, layout, checkpoints -----------------
{
  eq('PLAYABLE_MAX is 100', PLAYABLE_MAX, 100);
  eq('chapter 70 playable', chapterByNumber(70).status, 'playable');
  eq('chapter 71 playable', chapterByNumber(71).status, 'playable');
  eq('chapter 100 playable', chapterByNumber(100).status, 'playable');
  eq('genesis x before ch5 = 156', genStartX(5), GEN_ORIGIN_X);
  check('world extends past x=4800', genEndX(100) > 4800, `end=${genEndX(100)}`);
  let mono = true;
  for (let n = 5; n < 100; n++) if (genStartX(n + 1) !== genEndX(n)) mono = false;
  check('generated chapters are contiguous (no holes/overlaps)', mono);
  eq('baseY blocks: sub=-2.2 surface=0', [genBaseY(5), genBaseY(8), genBaseY(15), genBaseY(31), genBaseY(70), genBaseY(71), genBaseY(76), genBaseY(88), genBaseY(95), genBaseY(100)].join(','), '-2.2,0,-2.2,-2.2,0,-2.2,0,-2.2,0,0');
  eq('chapterAtX samples', [chapterAtX(-20), chapterAtX(0), chapterAtX(50), chapterAtX(100), chapterAtX(200), chapterAtX(99999)].join(','), '1,2,3,4,5,100');
  check('ch5 checkpoint on tunnel floor', CHECKPOINTS['ch5-start']?.chapter === 5 && CHECKPOINTS['ch5-start']?.y === -2.2);
  check('ch70 checkpoint exists', CHECKPOINTS['ch70-start']?.chapter === 70);
  check('deep-end checkpoint exists (ch100)', CHECKPOINTS['deep-end']?.chapter === 100);
  check('ch100 checkpoint exists', CHECKPOINTS['ch100-start']?.chapter === 100);
  let genCp = 0;
  for (let n = 5; n <= 100; n++) if (CHECKPOINTS[`ch${n}-start`]) genCp++;
  eq('all 96 generated chapter checkpoints exist', genCp, 96);
  check('door chapters follow spec (every 3rd has none)', genDoors(5) === 1 && genDoors(6) === 0 && genDoors(7) === 1);
  check('switch counts 2-3 per door', genSwitchesPerDoor(5) === 2 && genSwitchesPerDoor(8) === 3);
  check('gap chapters exist', genHasGap(8) === true && genHasGap(5) === false);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
