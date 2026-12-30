# VANESSA

**A cinematic 2.5D atmospheric adventure — Part I: The Escape**

Directed and Created by **Asef Elahiyari Tabrizi**

> The world has been taken over by advanced robots. Humans walk the streets emptied of thought, under constant supervision. Vanessa — about ten years old, silent, faceless, carrying an almost invisible light of her own — escapes her home into the rain.

VANESSA is an original browser game built with Three.js/WebGL. No dialogue, no combat mechanics, no copyrighted assets: the story is told through movement, light, rain and the world itself.

## Playable now — Chapters 01–100 (the complete story)

This build is a complete, playable vertical slice of Part I:

| Chapter | Title | What's in it |
|---|---|---|
| 01 | **The Last Home** | Her house on a rainy night. A searchlight sweeps the window. The front door is watched — find the brass key and the back way out. |
| 02 | **The Rain** | Wet streets, flooded puddles, passive humans under robot supervision, and two searchlight patrols. Crouch behind cars and let the light pass overhead. |
| 03 | **The Hunters** | Robotic dogs hunt by sight, sound and smell in the alley. Drain the water around the breaker box, then throw the breaker — the noise pulls every hunter away from the maintenance gate. |
| 04 | **Below the City** | Past the gate the rain stops. Crawl under the pipe, read the painted numbers, turn red → blue → yellow to raise the pressure door, ride the platform over the flooded pit — and meet the old submarine in its dock. |
| 05–100 | **The Long Dark → The Last Light** | 96 production chapters assembled on the same engine from per-chapter specs (Chapters.js): submarine station, surface city, ocean depths, robot village, industrial ruins, the Core of IA NEPO and the final ascent. Switch-door puzzles, patrols and dogs guard the exits; ceilings, lamps and painted location signs set each biome. |

The full game is **100 chapters** — Part I (1–30), Part II (31–75), Part III (76–100) — all catalogued in the game (Chapter select) and in [docs/GDD.md](docs/GDD.md); Every chapter is playable end-to-end on the same engine; chapters 71–100 were added by extending the same per-chapter specs.

## Controls

| Input | Action |
|---|---|
| `A` / `D` or `←` / `→` | Move |
| `Shift` | Run (fast, but loud — the dogs hear you) |
| `Space` | Jump |
| `S` / `↓` | Crouch (hide behind cars & dumpsters) |
| `W` / `↑` on a ladder | Climb |
| `E` | Interact |
| `Esc` | Pause |
| `M` | Mute |

Touch controls appear automatically on touch devices. There is one difficulty — the story's.

## Run it

No build step, no install. Any static server works:

```sh
npm start            # zero-dependency dev server on port 4173
# then open http://localhost:4173
```

Or deploy the folder to any static host (GitHub Pages workflow included in `.github/workflows/pages.yml` — enable Pages with source "GitHub Actions" in repo settings). All paths are relative, so it works under a sub-path.

Requirements: a current browser with WebGL2 (Chrome, Edge, Firefox, Safari). Headphones recommended.

## Send it to your friends (ارسال برای دوستان)

Three easy ways, easiest first:

1. **A link (best):** open the GitHub Pages URL for this repo —
   `https://asef88657-ctrl.github.io/venasaa-game/` — and send that link in
   any chat. Friends just open it in their browser and play. Nothing to
   install. (One-time setup by the repo owner: Settings → Pages → Source:
   "GitHub Actions". The included workflow then deploys on every push to
   `main`.)
2. **One file:** send `share/VANESSA.html` (~600 KB) through Telegram,
   WhatsApp, e-mail, USB… Your friend downloads it and **double-clicks**
   it — the whole game (Three.js, art, sound) is inside that single file
   and opens in Chrome/Edge/Firefox/Safari. No server, no Node, no unzip.
   Rebuild it any time with `npm run build:share`.
3. **The project folder:** zip the repo (without `.git/`) and run
   `npm start` inside it, or any static server (`python3 -m http.server`),
   then open the printed local address. Share the machine's LAN address
   (`http://192.168.x.x:4173`) on the same network if needed.

Note: progress (saves) lives in each player's own browser — a friend who
plays from the single file keeps their save on their machine, not yours.

## Tests

```sh
npm test             # headless logic tests (chapters, saves, stealth, input, audio guards)
```

## How it's built

Three.js (vendored in `vendor/`, MIT) + hand-written modular ES modules. Every texture and sound is procedural — painted on canvas or synthesised with Web Audio at load; nothing is downloaded at play time except the engine itself.

```
index.html            menu shells, HUD, panels
styles.css            cinematic UI
server.mjs            zero-dependency dev/preview server
src/
  main.js             entry point / WebGL check
  core/               Input, SaveSystem (localStorage), AudioEngine (procedural)
  render/             Renderer (ACES, fog, env reflections, adaptive quality), Textures
  world/              Level — house, street, alley, tunnels & dock (Chapters 01–04)
  entities/           Vanessa, patrol robots, robot dogs, passive humans
  game/               Game orchestrator, PlayerController, CameraDirector, Stealth math, Chapters catalogue
  ui/                 DOM menus / HUD / touch controls
tests/                headless test suite
tools/blood/          Blood-language catalogue doctor (see docs/BLOOD_SKILL.md)
docs/                 GDD, architecture, Blood skill report, original design document
vendor/               Three.js r170 (module build + RoomEnvironment addon)
```

Design details, module contracts, the 2.5D collider philosophy and how to add Chapter 04 are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Full story/chapter plan and the decisions taken where the design doc asked questions are in [docs/GDD.md](docs/GDD.md).

## Performance

Target: stable 60 FPS on reasonable modern hardware (not promised on every device). Quality is Auto by default — the renderer watches frame times and steps down pixel ratio, shadow resolution and rain count before it ever drops a frame visibly. Shadows come from one moon directional light; lamp glows are sprites, not lights. See Settings in-game.

## Saving

Automatic, to your browser's localStorage: chapter, checkpoint, puzzle flags, collected folded pages, unlocked chapters. **Continue** resumes at the last checkpoint. Caught by a patrol or a dog? You wake at the checkpoint — the rain does not stop for anyone, but neither does she.

## About the Blood skill

The [Blood language](https://github.com/anomalyco/blood) skill (`skills/blood/SKILL.md`) was read and followed as far as this environment honestly allows. Blood is a pre-alpha language that compiles to native/WASM; its compiler could not be installed in the sandbox used to build this game (documented precisely in [docs/BLOOD_SKILL.md](docs/BLOOD_SKILL.md) — no capability is pretended). A small Blood tool written to the skill's rules lives in `tools/blood/` for use with a local Blood installation; the browser game itself is Three.js, as the design document specifies.

## Credits & license

**Directed and Created by Asef Elahiyari Tabrizi.** Original story, world, characters and compositions. Visual *principles* are inspired by atmospheric cinema and by the design philosophy credited in the design document; no third-party game assets, characters or compositions are reproduced.

Three.js is MIT-licensed (vendored under `vendor/`). Blood is MIT-licensed by anomalyco. Choose and add a license for the game code itself before public release — until then, treat the game as all-rights-reserved by the creator.
