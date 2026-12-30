# Blood skill — honest integration report

The design document (Phase 0) requires inspecting [anomalyco/blood](https://github.com/anomalyco/blood), reading its skill, and **not pretending the skill is installed if it is not**. This file records exactly what was read, what was attempted, and what is — and isn't — used.

## What the repository actually is

`anomalyco/blood` is **Blood, "a stupidly fast language for building anything"** — a general-purpose programming language (pre-alpha, MIT) that compiles to native code and WebAssembly, with memory safety via compile-time ownership checking, structured concurrency, and a large first-party library (`ui`, `sql`, `http`, `audio`, `image`, math, …). It is **not a game engine**, and it contains no Three.js/WebGL game stack. Its skill for coding agents lives at `skills/blood/SKILL.md` (218 lines, snapshot v0.0.28).

## What the skill prescribes (read in full)

- Before coding: `blood pkg search`, `blood map --sig …` — never hand-roll what already exists in `std`/`pkg`.
- Style: `pub` on exported items/fields, `priv` hidden; `let i: u64 = 0` (never `let mut`); `loop (i: u64 = 0) { … continue(…) }`; `provide { … }` service replacement in tests; `.len()` methods; `get_view`/`get_cloned` instead of trapping indexing; `f()?` / `f() ?? default` error handling; effects declared with `needs { … } fails { … }` **after** the return type.
- Inner loop `blood test`, finish gate `blood check` + `blood lint`, `blood build` for binaries.
- Install needs: Linux x86-64 (glibc 2.27+, Clang 16+, Haswell/Zen+), or the official installer from blood-lang.org / GitHub Releases.

## Attempted installation in this sandbox — and why it failed

1. Downloaded the skill and examples directly from GitHub (`gh api`): ✅ worked.
2. Attempted the official v0.0.28 release binary (`blood-0.0.28-linux-x86_64.tar.gz`): ❌ the sandbox's outbound proxy only permits `github.com`, `codeload.github.com`, `api.github.com`, `registry.npmjs.org`, `pypi.org` — release assets redirect to `release-assets.githubusercontent.com`, which is unreachable (SSL/EOF failure, confirmed via both `curl` and `gh release download`).
3. Building Blood from source was not viable: it is self-hosting (written in Blood, ~3.6M lines) and needs Clang 16+, which is also absent from the sandbox.

**Conclusion: the Blood compiler was NOT installed, and no Blood code in this repository has been compiled or tested.** Nothing below claims otherwise.

## What was genuinely used

1. **The skill's engineering discipline, applied to the game code:** pure-logic modules with explicit, testable contracts (the JS equivalent of Blood's service/`provide` testability), property-style invariants in `npm test` (catalogue contiguity, save round-trips incl. corruption, detection monotonicity), deterministic seeded generation, and one-canonical-API naming.
2. **A Blood tool written to the skill's rules:** `tools/blood/chapter_doctor.blood` — a catalogue validator (`pub` exports, typed `u64` bitmask results, `loop`/`continue` arithmetic from the skill's own tour example, `main() -> u8 needs { std.sys.Stdio } fails { std.sys.IoError }`, inline `test` blocks). It is **unverified** — written by copying only constructs that appear in the skill's checked examples (`hello.blood`, `tour.blood`), and it mirrors the real JS validator in `tests/run.mjs`. Run it where Blood exists:

```sh
# install Blood per https://github.com/anomalyco/blood#get-started (needs Clang 16+)
blood test tools/blood/chapter_doctor.blood
blood run  tools/blood/chapter_doctor.blood
blood check tools/blood/chapter_doctor.blood
blood lint  tools/blood/chapter_doctor.blood
```

## Why the game itself is not written in Blood

- The design document (Phase 2) specifies a browser game on Three.js/WebGL — Blood's browser story is its `ui.web` package aimed at native-style UI, not a 3D game engine, and the language is pre-alpha with explicit "no backward compatibility" warnings.
- A previewable, playable result in this environment required the WebGL stack. Shipping an untestable-in-sandbox Blood/WASM game binary would violate the document's own rule: *never claim something works without testing it.*
- Honest future path: keep Blood where it is strong — build-time tooling (chapter/save validators like the doctor above, asset checks, migrations) compiled locally with `blood build`, invoked from CI — while the runtime game stays Three.js. When Blood's WASM/web story and a WebGL binding mature, re-evaluate with real hardware.

*Blood is © anomalyco contributors, MIT-licensed. This report describes it; no Blood code is vendored into the game.*
