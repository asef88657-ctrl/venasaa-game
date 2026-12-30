# Changelog — VANESSA

All notable changes. Versions follow the playable slice; chapter catalogue
entries marked "catalogued" are designed and tracked, not yet playable.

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
