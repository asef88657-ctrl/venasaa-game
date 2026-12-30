# VANESSA — Development Status

**Current version:** 2.0.0 (see `VERSION` / `CHANGELOG.md`)
**Director & Creator:** Asef Elahiyari Tabrizi

## Chapters

| Part | Chapters | Playable | Designed/catalogued |
|---|---|---|---|
| I — The Escape | 1–30 | **1–30** | — |
| II — The Lost World | 31–75 | **31–70** | 71–75 |
| III — The Last Light | 76–100 | — | all 25 |
| **Total** | **100** | **70** | **30** |

## Systems status

| System | State |
|---|---|
| Renderer (ACES, fog, shadows, adaptive quality) | ✅ shipped |
| Player controller (walk/run/jump/crouch/climb) | ✅ shipped (swim mode arrives with Ch 16) |
| Cinematic camera (dead-zone, reveals, menu drift) | ✅ shipped |
| Stealth (patrol robots, robot dogs) | ✅ shipped |
| Puzzles (key, valve→breaker; Ch04 pressure valves) | ✅ shipped |
| Procedural audio (rain, thunder, pads, danger) | ✅ shipped |
| Save/checkpoints/chapter select | ✅ shipped |
| Companion robot AI (Part II Giant) | ⏳ designed — Ch 37+ (systems spec in design doc) |
| Swimmable water volumes (Ch 16+) | ⏳ designed — controller is state-based for this |
| GitHub Pages deployment | ✅ workflow ready (enable Pages; see README) |
| Friend-share single file (`share/VANESSA.html`) | ✅ shipped — `npm run build:share` |

## How to run

```sh
npm start          # → http://localhost:4173
npm test           # headless logic tests (51 checks)
npm run build:share  # rebuild the single-file friend build
```

Or just open `share/VANESSA.html` in any modern browser.

## Known issues

- No browser-rendered screenshot QA has been possible inside the build
  sandbox (no browser available). Visual/exposure tuning wants one pass on
  a real machine (menu backdrop, Ch 01 window beat, Ch 02 patrol-under-lamp,
  Ch 03 alley). Logic, physics routing and serving are verified headlessly.
- Blood toolchain unavailable in the sandbox; `tools/blood/` is written to
  the skill's rules but uncompiled here (see `docs/BLOOD_SKILL.md`).
- Chapters 4–100 are catalogued design, not yet playable levels. The next
  production milestone is Chapter 04 — *Below the City*.

## Document map

`README.md` (run/share) · `docs/GDD.md` (game design document) ·
`docs/ARCHITECTURE.md` (engineering) · `docs/BLOOD_SKILL.md` (Blood report) ·
`CHANGELOG.md` · `TEST_REPORT.md` · originals in `docs/design/`.
