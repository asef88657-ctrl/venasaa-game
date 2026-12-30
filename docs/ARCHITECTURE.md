# VANESSA — Technical Architecture

## Principles

1. **Modular, boring, testable.** Pure logic (stealth math, saves, catalogue) has no rendering imports and runs headlessly (`npm test`).
2. **One continuous world axis.** Chapters flow eastward along +X in a single scene for Part I; density is managed by frustum culling (Three.js default) and modest draw calls, not by scene-hopping.
3. **2.5D movement in a real 3D world.** Gameplay is XY; depth (z) is composition, parallax and occlusion — never a second gameplay plane in this slice.
4. **Cinematic camera is a system, not an accident.** `CameraDirector` owns dead-zone tracking, lookahead, per-zone framing, chapter reveals and a drifting menu shot.

## Module map

| File | Responsibility |
|---|---|
| `src/main.js` | Entry, WebGL probe, fatal-error surface |
| `src/game/Game.js` | Orchestrator: states (menu/playing/paused/caught/ended), loop, chapters/checkpoints, interactables, puzzle wiring, autosave |
| `src/game/PlayerController.js` | AABB physics: run/walk/jump (coyote+buffer)/crouch/ladder climb, step-up assist, footstep hooks |
| `src/game/CameraDirector.js` | Dead-zone follow, zone framing, reveals, menu/fixed modes |
| `src/game/Stealth.js` | **Pure** LOS (segment↔AABB), detection rates, facing cones — unit-tested |
| `src/game/Chapters.js` | **Pure** 30-chapter catalogue + checkpoint table (expansion-safe) |
| `src/world/Level.js` | Handcrafted Chapters 01–03: geometry, colliders/occluders, ladders, anchors, rain, TV, drone searchlight, lamps, gate, spark bursts, pages |
| `src/entities/Vanessa.js` | Original model + procedural animation (walk/run/crouch/jump/climb/idle), subtle halo light |
| `src/entities/Robots.js` | PatrolRobot (searchlight, chase/search), RobotDog (stalk/chase/distract), PassiveHuman (aura loops) |
| `src/render/Renderer.js` | ACES, fog, PMREM room environment, shadow sizing, adaptive quality tiers |
| `src/render/Textures.js` | Deterministic canvas textures (seeded): surfaces, facades, signs, glow, rain |
| `src/core/Input.js` | Keyboard + touch → one `poll()` snapshot; edge-triggered jump/interact buffers |
| `src/core/SaveSystem.js` | localStorage save/settings, corruption-safe defaults |
| `src/core/AudioEngine.js` | Procedural Web Audio: rain/wind/thunder, footsteps, sparks/gate/servos, zone pads, danger pulse, distance-panned enemy cues |
| `src/ui/UI.js` | Menus, chapter select, settings, pause, title cards, prompt/hint, danger vignette, touch controls |

## The collider contract (important!)

Two rect sets, both `{x1,x2,y1,y2}` in the XY plane:

- **colliders** — things Vanessa's body occupies *in the play plane* (z≈0): floors, cars, crates, dumpsters, barriers, the platform, door barriers, ladders' hosts.
- **occluders** — things that block *sight lines*: back walls, facades, furniture, cars, dumpsters.

**Background architecture parallel to the play plane (back walls, facades, wall furniture) is occluder-only.** Giving it colliders teleports the player on top of it (caught by QA). Perpendicular end-walls are represented solely by their door colliders — their z-segments would otherwise seal the doorway in XY projection. Y-resolution only lands when the feet were above the top last frame; side penetrations never teleport.

## Detection model

`detectionRate(distance, range, stance)` rises when close/running, falls when crouched/still; LOS via segment↔AABB against occluders (targets inside a rect are shrunk out first). Patrols: patrol → chase → search. Dogs add hearing radii by stance and a `distracted` state (breaker puzzle). Enemy eye colour + the red vignette + danger pulse communicate state with zero HUD text.

## Save format (localStorage `vanessa.save.v1`)

```json
{ "version":1, "chapter":2, "checkpoint":"street-entry", "pos":{"x":-12.5,"y":0},
  "facing":1, "flags":{ "keyTaken":true, "backDoorOpen":true, "valveDone":false,
  "breakerDone":false, "gateOpen":false, "windowSeen":true },
  "pages":["page1"], "unlocked":[1,2], "playtime":123, "updatedAt":0 }
```

Settings live under `vanessa.settings.v1` (quality/volume/mute).

## Adding Chapter 04 (worked pattern)

1. **Catalogue:** flip Ch 04 to `playable` in `Chapters.js`; add checkpoint rows.
2. **World:** append a zone builder in `Level.js` continuing +X at the same ground level (or a new `src/world/zones/tunnels.js` exporting a builder that takes the shared helpers — the current `box()` helper pattern is intentionally copyable). Register colliders/occluders/ladders/anchors the same way.
3. **Logic:** add interactables in `Game.buildInteractables()` keyed to flags; add a chapter threshold in `updateTriggers()`; extend `CHAPTER_START`/`CHAPTER_ZONE`.
4. **Enemies:** instantiate from `Robots.js` classes with bounds on the new ground.
5. **Test:** `npm test` still green; walk the route headlessly (the QA harness pattern used for Ch 01–03: stub model + real `PlayerController`).

Swimming (Ch 16+) becomes a controller mode (`zone: watervolumes`) — the stance/state machine already separates `climbing`, so `swimming` slots in without touching stealth or saves.

## Performance notes

- One shadow-casting light (moon, follows player in 8 m snaps; shadow camera ≈52 m wide). Lamp light is shadowless points; glows are sprites.
- ~40 colliders / ~60 occluders for the slice; geometry/materials shared; buildings use single facade textures instead of window meshes.
- Adaptive quality: EMA frame time steps High→Medium→Low (pixel ratio ≤2/1.5/1, shadows 2048/1024, rain 1800/1200/700).
- No post-processing chain: ACES + fog + additive sprites carry the cinematic grade at a fraction of the cost.

## Verified in this build

- `npm test`: 47 headless checks (catalogue, saves incl. corruption fallback, stealth math, input, audio guards).
- Route simulation (real Level geometry + real PlayerController, scripted bot): spawn → front-door block → locked back door → street cars/van/dumpster → alley → platform ladder → closed gate → open gate → end trigger. Enemies construct and run their state machines headlessly.
- **Not verifiable in the sandbox:** actual rendered screenshots (no browser available). Visual QA loop (Phase 12 of the design doc) should run on a real machine: capture Ch 01 window, Ch 02 patrol-under-lamp, Ch 03 dog alley, tune exposure/fog if needed.
