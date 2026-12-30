# VANESSA — Game Design Document

**Director and Creator:** Asef Elahiyari Tabrizi
**Genre:** Cinematic 2.5D atmospheric adventure · environmental storytelling · puzzle exploration · psychological dystopia
**Platform:** Web browser (WebGL). No install.
**Visual reference (principles only):** the silhouette composition, controlled side camera and restrained palette of atmospheric cinematic platformers. All assets and compositions in VANESSA are original.

---

## 1. Vision

A quiet, oppressive, beautiful escape. The player guides a small, silent girl through a robot-ruled world using nothing but movement, observation and timing. There is no dialogue, no combat system, no ability menu — only the world, and what it forces her to notice.

## 2. The world & Vanessa

- Robots run the cities, factories and transport. Humans have become passive, exhausted, dependent — disconnected from creativity and knowledge.
- **Vanessa** is ~10 years old, short, faceless (no visible features), silent. Intelligence is shown through posture and action, never explained.
- A very subtle warm light surrounds Vanessa (metaphor, not a power). Other humans are wrapped in a dark, almost-black aura and move with exhausted, repetitive slowness.
- Environmental English fragments carry the theme: `HUMANS ARE DYING.` · `ALONE.` · `NO FUTURE.` · `INFORMATION IS POWER.` · `THEY FORGOT HOW TO THINK.` · `THEY ARE WATCHING` — painted on walls, shutters and dead screens. The banner of Chapter 15: *"HUMANS DIE OF THIRST IN AN OCEAN OF INFORMATION."*

## 3. Structure — resolving the 30 vs 40–100 question

The original concept mentioned both 30 chapters and a possible 40–100 chapter expansion.

**Decision:** Part I is authored as exactly **30 chapters** (the detailed production specification). The engine is content-driven — chapters are data (`src/game/Chapters.js`), checkpoints and saves are generic, and zones are builders along one continuous world axis — so Part II/III chapters, and any expansion of Part I beyond 30, are added as content, never as an engine rewrite.

- **PART I — THE ESCAPE** (Ch 1–30): home → rainy streets → dogs → tunnels → submarine → city → aircraft → the Fall → the Ocean of Information → mechanical fish → the Tired Robot → robot village & sacrifice → second city & the Boy → the Giant (first component).
- **PART II — THE LOST WORLD** (Ch 31–75): restoring the Giant (arm, battery, armor) → the road to IA NEPO → the industrial world → the truth → the descent → the final approach to the core.
- **PART III — THE LAST LIGHT** (Ch 76–100): the Core of IA NEPO → the Collapse → the Last Journey (hill descent) → the Last Light (the shore at sunrise — she puts her hand into the sea; extreme long shot; no explanatory text). Credits: *Directed and Created by Asef Elahiyari Tabrizi.* Source: `docs/design/PART-TWO-ORIGINAL.txt` (Parts II & III).

## 4. Chapter catalogue (Part I)

Chapters 01–100 are **playable in this build** (01–04 handcrafted; 05–100 assembled from per-chapter specs on the same engine); a hand-polish pass per generated chapter remains future work.

| # | Title | Location | Status |
|---|---|---|---|
| 01 | The Last Home | Vanessa's house | ✅ Playable |
| 02 | The Rain | Residential streets | ✅ Playable |
| 03 | The Hunters | Alleyways & maintenance gate | ✅ Playable |
| 04 | Below the City | Drainage & maintenance tunnels | Designed |
| 05 | The Hidden Submarine | Submarine station | Designed |
| 06 | Descent | Inside the submarine | Designed |
| 07 | The Hunt Below | Deep ocean | Designed |
| 08 | The Surface | Ocean surface, coastal ruins | Designed |
| 09 | The City of Machines | Robot-controlled city | Designed |
| 10 | The Watchers | Surveillance district | Designed |
| 11 | The Airport | Abandoned airport | Designed |
| 12 | Takeoff | Aircraft & runway | Designed |
| 13 | The Sky of Lies | Above the dystopian world | Designed |
| 14 | The Fall | Sky & mountains (parachute) | Designed |
| 15 | The Ocean of Information | Empty landscape, the banner | Designed |
| 16 | The Shallow Water | Coastal ocean, swimming | Designed |
| 17 | The Silent Depths | Deep underwater | Designed |
| 18 | The Mechanical Fish | Robotic ecosystem | Designed |
| 19 | The Abandoned Facility | Submerged facility | Designed |
| 20 | The Tired Robot | Damaged chamber | Designed |
| 21 | The Guide | Passage to robot village | Designed |
| 22 | The Robot Village | Robot settlement | Designed |
| 23 | Civil War | Village centre | Designed |
| 24 | The Sacrifice | Escape route | Designed |
| 25 | The Second City | New urban environment | Designed |
| 26 | The Boy | Residential district | Designed |
| 27 | The Last Friend | Transport district | Designed |
| 28 | The Silence | Destroyed district | Designed |
| 29 | The Giant | Industrial outskirts | Designed |
| 30 | The First Component | Storage facility — *"Part I completed"* | Designed |

## 5. Decisions (Phase-1 questions, answered with professional defaults)

The design document asks for 10 questions before architecture is frozen. The creator directed that the game be built now, so each question was resolved with the default the document itself leans toward; every one is reversible in Settings/code without touching the world build.

| # | Question | Decision in this build |
|---|---|---|
| 1 | Graphics technology | **Three.js / WebGL**, ES modules, no build step. Blood evaluated separately (docs/BLOOD_SKILL.md). |
| 2 | Visual quality | Cinematic PBR lighting, ACES tonemapping, soft shadows, fog, fake-bloom sprites. Auto quality scaling targets stable frame pacing on integrated GPUs; High tier on discrete GPUs. |
| 3 | World scale / freedom | Continuous side-scrolling world (2.5D), depth-layered, not open-world. Zones flow into each other; backtracking is allowed. |
| 4 | Number of chapters | **100 chapters total**: Part I 1–30 (playable slice 1–100), Part II 31–75, Part III 76–100 — all catalogued in-game; production proceeds chapter by chapter. |
| 5 | Mechanics | Walk, run, jump, crouch, climb (ladders), interact, hide/stealth. Swimming arrives with Ch 16 (controller already state-based). No combat controls — ever. |
| 6 | Puzzle complexity | One difficulty. Puzzles are observation → logic → action (key in drawer; drain-then-breaker). Visual feedback, no guessing, no timers except enemy patience. |
| 7 | Audio | Fully procedural Web Audio: rain, wind, thunder, footsteps, servos, sparks; sparse pad music per zone; danger pulse. Silence is a storytelling tool. |
| 8 | Save system | Automatic localStorage saves at checkpoints & puzzle beats; Continue + chapter select (unlocked). |
| 9 | Deployment | Static files; GitHub Pages workflow included; relative paths only. |
| 10 | Artistic/narrative preferences | As specified: INSIDE-philosophy silhouettes (original compositions), restrained palette, environmental English fragments, no dialogue, quiet ending reserved for Part III. |

## 6. Gameplay rules (Chapters 01–100)

- **Patrol robots** sweep with a searchlight. Detection fills faster when you are close, standing, or running; crouching behind cars/dumpsters breaks line of sight. Eye colour tells you what they know: blue → amber → red. Caught = wake at checkpoint.
- **Robot dogs** hunt by sight *and* sound/smell. Running near them is loud. Crouch still behind cover and they lose the scent. The breaker's crack of noise is a weapon of distraction, not violence.
- **Puzzles** teach by consequence: sparks in standing water refuse the hand until the valve drains it.
- **Folded pages** (3 hidden) are the only collectibles — fragments of a careful handwriting the world tried to erase.

## 7. Production roadmap

| Milestone | Scope | State |
|---|---|---|
| M1 | Architecture, renderer, menu, controller, camera | ✅ Done |
| M2 | First environment, character, interaction, lighting | ✅ Done (Ch 01) |
| M3 | Rain, patrols, stealth, first puzzles | ✅ Done (Ch 02–03) |
| M4 | Part I completion (tunnels → ocean → first component) | Next — Ch 04–30 catalogued |
| M5b | Part II — Lost World: Giant restoration, IA NEPO road, the descent | Designed — Ch 31–75 catalogued |
| M6b | Part III — Last Light: core, collapse, last journey, shore finale | Designed — Ch 76–100 catalogued |
| M5 | City, aircraft, ocean, robot companions | Planned — Ch 09–24 |
| M6 | Factory (IA NEPO), final cinematic, credits | Planned — Ch 25–30 + Part III |
| M7 | Audio polish, saving, optimisation, QA passes | Rolling — audio & saves live; polish per chapter |

## 8. Asset requirements (all procedural — no downloads)

Canvas-painted: asphalt, concrete, brick, plaster, wood, rust, building facades, signs/posters, TV static. Geometry: composed primitives with shared materials. Sound: synthesised. This keeps the game self-contained for GitHub Pages and legally clean.
