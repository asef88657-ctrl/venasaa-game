# Changelog — VANESSA

All notable changes. Versions follow the playable slice; chapter catalogue
entries marked "catalogued" are designed and tracked, not yet playable.

## [3.0.0] — 2026-12-30

All 100 chapters are playable end-to-end. The generated-production
system now covers 05–100 (Part II finale, Part III — the Core of IA
NEPO, reactor depths, and the final ascent to first light), extending
1–70 from 2.0.0 without changing any existing content.

### Added
- Chapters 71–100 assembled from the same per-chapter specs (floor
  blocks −2.2/0, ladder gaps, switch doors, patrol/dog exit guards,
  biome lamps and location signs); world now extends to x=4956 with
  the slice end wall after Chapter 100 ("DEEP STATION").
- Chapter Select opens all 100 chapters for existing saves
  (New Game still starts fresh at Chapter 01).

### Notes
- Ocean chapters remain flooded walkable passages pending the swim
  controller; per-chapter hand-polish set-pieces are future work.
- Tests: 90 unit tests pass; static checks on all 96 generated
  chapters; bot traversals of 17 sampled chapters incl. 72–100 and
  every floor-block boundary; Ch01–04 route QA 34/34.

## [2.0.0] — 2026-12-30

Chapters 01–70 are now playable. Chapters 01–04 remain handcrafted;
05–70 are produced from deterministic per-chapter specs on the same
engine (`src/game/Chapters.js` layout math + a generator in
`src/world/Level.js`), so the whole 1–70 run is one continuous world
from the house to x=3456.

### Added
- 66 production chapters (05–70): level-connector staircases between
  floor levels (−2.2 underground ↔ 0 surface), floors with optional
  ladder gaps, cover crates/barrels, biome lighting fixtures and
  painted location signs, switch-door puzzles (throw 2–3 switches),
  patrol robots and robot dogs guarding chapter exits.
- Chapter-start checkpoints `ch5-start` … `ch70-start`, `deep-end`
  slice end at Ch70, generalised zone/chapter triggers
  (`chapterAtX`, per-chapter audio/rain zones), generated-switch
  interactables persisted in save flags (`genSwitches`).
- Distant enemies sleep beyond 80 m (the world now holds ~100 patrols
  and dogs); chapter select unlocks all 70 playable chapters.

### Notes
- Ocean chapters (15–23) are flooded walkable passages for now; the
  dedicated swim controller is still future work (see GDD roadmap).
- 71–100 remain catalogue/design. Hand-polish passes per generated
  chapter (bespoke set-pieces) are future work; mechanics, puzzles and
  pacing are spec-driven and QA-traversed.
- Tests: 89 unit tests pass; headless traversals of 12 sampled
  generated chapters + static checks on all 66; Ch01–04 route QA 34/34.

## [0.3.1] — 2026-12-30

### Fixed
- Chapter 04 moving-platform levers sent the platform AWAY from the bank
  the player stood on, stranding Vanessa when she pressed them before
  boarding (reported: "it went and never came back"). Levers are now
  context-aware (`platformDestination` in `src/game/Puzzles.js`): on a
  bank they CALL the platform to that bank; standing on the deck they
  depart to the far bank (and reverse mid-ride). Lever reach widened to
  3.2 m so the prompt works from the deck at its home bank. Covered by
  unit tests and a headless lever-flow route test (call → board → depart
  → return trip, no soft-lock).

## [0.3.0] — 2026-12-30

Chapter 04 — *Below the City* is now playable (incremental extension of the
01–03 slice; saves from 0.2.0 continue at the gate and descend).

### Added
- Full tunnel/dock level beyond the maintenance gate (x 84–154): descending
  stairs, crawl pipe (crouch to pass), wall signage in the creator's voice
  (`SECTOR 7 — SUB-BASEMENT`, `WATCH YOUR HEAD`, `PRESSURE ROUTE`), teal work
  lamps (one faulty), cover crates/barrels.
- Water-pressure puzzle: three coloured valves (red → blue → yellow, painted
  order) light a pipe-run and raise the pressure door; a wrong wheel vents
  and resets the sequence (`src/game/Puzzles.js`, unit-tested).
- Moving platform over a flooded pit with cause/effect levers on both banks,
  pit ladders as escape routes, and falling-in-the-water respawn to the last
  dry checkpoint.
- Submarine dock reveal (old submarine, lit portholes, wet dock) as the new
  slice end point; end card updated. Six new checkpoints (`tunnel-entry` …
  `dock-arrival`), tunnel music zone, wider/lower tunnel camera framing,
  rain fades out underground.
- Headless route QA for Chapter 04 (25 checks): stairs, crawl pipe, valve
  logic, door, platform carry, pit fall/ladder, dock arrival, Ch01–03
  regression spot-checks.

### Fixed
- `PlayerController` world-floor safety was hard-coded at y = −2 (pre-tunnel
  assumption) and teleported Vanessa to y = 0 underground; the floor now
  derives from the world's lowest collider.
- Crawl-pipe collider spanned floor-to-pipe (a wall); it now spans only the
  pipe body, so crouching genuinely slips under while standing does not.
- Platform levers/barrels blocked the 2D walkway lane; they are front/back
  plane props reached by proximity instead.

### Notes
- No enemies in the tunnels yet — Chapter 04 is the quiet descent; the
  submarine (Ch05) is the next production step.
- Tests: 67 unit tests pass; route QA 25/25. Rendered visuals still await a
  real-browser pass (no browser in the build sandbox).

## [0.2.0] — 2026-12-30

Full-story catalogue + friend-share build (incremental update; no existing
systems rebuilt).

### Added
- Part II (Chapters 31–75, *The Lost World*) and Part III (Chapters 76–100,
  *The Last Light*) catalogued in-game with titles/locations from the
  creator's updated design document (`docs/design/PART-TWO-ORIGINAL.txt`).
  The game is now a defined 100-chapter story.
- `share/VANESSA.html` — a single-file, double-click-to-play build
  (~600 KiB, CSS + JS + Three.js inlined) for sending to friends without
  any server or install. Rebuild any time with `npm run build:share`.
- `VERSION`, `DEVELOPMENT_STATUS.md`, `TEST_REPORT.md` project documents.
- Blood skill references (`language.md`, `traps.md`, `errors.md`,
  `packages.md`) read and cross-checked against
  `tools/blood/chapter_doctor.blood`; doctor updated to the 100-chapter
  catalogue (still uncompiled — no Blood toolchain in the build sandbox;
  see `docs/BLOOD_SKILL.md`).

### Changed
- Chapter select now lists all 100 chapters (playable 1–3 unlock in play;
  the rest are shown as in production).
- Version bumped to 0.2.0 (`package.json`, `VERSION`).

## [0.1.0] — 2026-12-30

Vertical slice: Part I, Chapters 01–03 playable.

### Added
- Three.js/WebGL cinematic 2.5D engine: ACES tonemapping, fog, PMREM
  environment reflections, soft shadows, adaptive quality tiers.
- Chapter 01 *The Last Home* (house, searchlight beat, brass-key puzzle),
  Chapter 02 *The Rain* (two searchlight patrol robots, passive humans),
  Chapter 03 *The Hunters* (robot dogs, valve→breaker distraction puzzle,
  maintenance gate finale).
- Procedural everything: canvas textures, Web Audio rain/wind/thunder/
  footsteps/pads/danger pulse. No external assets.
- Systems: player controller (run/jump/crouch/climb), cinematic camera
  director, stealth detection (LOS + hearing + smell), checkpoints and
  localStorage autosave, chapter select, settings, credits, touch controls.
- Headless test suite (`npm test`) and full-route physics QA simulation.
- GitHub Pages deployment workflow.
- Original creation by Asef Elahiyari Tabrizi, documented in
  `docs/design/PART-ONE-ORIGINAL.txt`.
