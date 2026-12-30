# VANESSA — Test Report

Latest run: 2026-12-30 · version 3.0.0 · sandbox (Node 22, no browser)

## Automated unit tests — `npm test` ✅ 90 passed, 0 failed

Covers, without any rendering dependency:

- **Chapter catalogue:** exactly 100 chapters, numbers 1–100 contiguous,
  every title/location present, playable slice = Chapters 1–100,
  Part II/III boundary titles (31 *The Heavy Arm*, 75 *The Last Door*,
  100 *Vanessa*), Part tags present for 31–100.
- **Checkpoints:** all slice checkpoint ids exist.
- **SaveSystem:** fresh defaults, write/reload round-trip, flag merging,
  unlock dedupe/sort, page dedupe, settings round-trip, corrupt-JSON
  fallback to defaults, clear.
- **Stealth math:** segment↔AABB hits/misses, line-of-sight blocked/clear,
  detection ordering (closer > farther, run > crouch, out-of-range = 0),
  effective range by stance, facing cone (ahead/behind/point-blank).
- **Input:** keyboard axis, opposing keys cancel, edge-triggered
  jump/interact queues consumed exactly once, touch left.
- **AudioEngine guards:** zone/danger/volume clamping and safe no-ops
  before user-gesture init.
- **Chapter 04 puzzle (pure logic):** red→blue→yellow order advances,
  wrong valve resets to 0, full sequence completes and stays complete;
  Ch04 checkpoint ids exist at tunnel level (y = −2.2).

## Full-route physics simulation ✅ passed

Real Level geometry + real `PlayerController` with a stub model, scripted
bot (headless): spawn settles grounded → west front-door block → locked
back-door block → door opened → street traversal over cars/van-crates/
dumpsters → alley mouth → breaker area → ladder climb to platform (y=1.25)
→ closed-gate block → gate opened → tunnel descent.
Enemy smoke test: patrol robot reaches chase against an exposed player,
dog patrols at ground level and enters `distracted` on command, passive
humans loop, Vanessa model builds/animates.

**Generated chapters 05–100 (3.0.0):** static checks on all 96 chapters
(continuous floors sampled every 2 m, switch counts per spec, enemy
ranges in-bounds, chapter checkpoints) plus bot traversals of 17 sampled
chapters (5, 6, 8, 12, 15, 21, 30, 31, 44, 52, 61, 70, 72, 76, 85, 93, 100)
starting in the previous chapter — connector stairs, ladder gaps,
switch-door puzzles and exit stretches all traversed. Chapter 04 route
QA re-run: 34/34.

Bugs found & fixed by this simulation (0.1.0 cycle): background-wall
colliders teleporting the player, end-wall segments sealing doorways,
over-tall car colliders making the street impassable, dog ground-snapping
onto elevated platforms, and lost edits from parallel file writes
(repaired and re-verified with syntax checks).

## Serving & build checks ✅

- `node --check` on every JS module: clean.
- Static server: `/`, all `src/**`, `vendor/**`, and `share/VANESSA.html`
  return HTTP 200 with correct content types.
- Single-file share build: esbuild bundle inlines with zero remaining
  `type="module"`/importmap references, one `<script>` tag, 603 KiB.

## Not tested here (honest limits)

- **Rendered visuals / FPS:** no browser exists in the sandbox, so no
  screenshot QA or measured frame rate was possible. Adaptive-quality
  logic is unit-guarded, but a real-machine pass (Ch 01–03 captures,
  exposure/fog tuning) is still required before calling visuals final.
- **Blood tool:** `tools/blood/chapter_doctor.blood` is written to the
  v0.0.28 skill rules and cross-checked against `references/language.md`,
  but the Blood compiler could not be installed in this sandbox
  (release-asset host unreachable; no Clang), so it has never been
  compiled or run. See `docs/BLOOD_SKILL.md`.
- **Audio audibility:** engine logic is guarded; actual mix levels want
  ears on a real machine.

## How to re-run

```sh
npm test                # 51 headless checks
npm start               # play at http://localhost:4173
npm run build:share     # rebuild share/VANESSA.html
```
