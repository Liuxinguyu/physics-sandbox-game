You are building an entry for the make.fun competition "Make the best physics sandbox game" (slug best-physics-sandbox-game-20261129-0300, deadline 2026-11-30 11:00 CST, prize pool $100).

WORKING DIRECTORY (your cwd, already set with -C): this repo directory. All files you write must go here, using your write/edit tools. Do NOT copy code with cp/sed; write every source file yourself with your file tools.

KIT LOCATION (read-only reference): /home/hatch/workspace/goals/web3/files/makefun-build-packs/work/kits-new/best-physics-sandbox-game-20261129-0300/best-physics-sandbox-game-20261129-0300-kit
First read these kit files: RULES.txt, kit.json, starter/main.ts, starter/serve.ts, starter/shots.json, starter/game/index.html, starter/game/src/*.js. The starter is a minimal "Block Dodger" example — replace it with your own original game, but keep the same repo layout and the same main.ts dossier pattern (copy game/ + screenshots/ to /output, buildDossier from vendor/makefun-game.ts, MAKEFUN_OUTPUT_DIR fallback).

FILES TO PRODUCE in this repo directory:
- vendor/makefun-game.ts — copy EXACTLY from kit starter/vendor/makefun-game.ts (this one file may be copied verbatim; it must be unchanged).
- serve.ts — copy the kit starter's serve.ts verbatim (tiny static server, fine to reuse as-is).
- LICENSE — MIT license text (SPDX MIT), copyright holder "Liuxinguyu".
- main.ts — adapt the kit starter's main.ts (same dossier caps, same refusal-reporting block). Keep Node 22 stdlib only.
- README.md — game title, how to play, controls, features with real numbers, and the make.fun badge + bounty link: https://make.fun/bounty/best-physics-sandbox-game-20261129-0300 . Badge markdown: [![make.fun](https://make.fun/badge.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
- game/index.html + game/src/*.js — the game itself (see below). Zero network requests: every script/font/image/sound is a file under game/ or a data: URI. No CDN links.
- shots.json — screenshot scene list for 4 shots: 1-start.jpg (?shot=start&seed=7), 2-build.jpg (?shot=build&seed=7), 3-collapse.jpg (?shot=collapse&seed=7), 4-flight.jpg (?shot=flight&seed=7).
- game/src/shots.js — stageShot(name, world) that deterministically sets up each named scene from the real game simulation (like the starter's shots.js, but for this game). The screenshots I take later MUST be real renders of this code via ?shot= URLs.

THE GAME — "TUMBLEWORKS: Gravity Forge" (original name, original art, no copied game):
A 2D physics sandbox on HTML5 canvas, keyboard + mouse, offline. Custom Verlet physics engine written from scratch in game/src (particles + distance constraints + ground/wall collision + breakable joints). No external libraries.

Core features (all must actually work):
1. BUILD MODE (default): mouse drag to place parts on a grid-snapped canvas. Toolbar (always visible, top or left) with tools: Beam (wood), Steel Beam, Block, Wheel, Rope, Thruster (rocket), Ball, Spring, Eraser, plus presets: Tower, Bridge, Catapult, Rocket Cart. Show part counts and cost/weight per tool. Keyboard 1-9 selects tools, B toggles build/play, Space pauses, R resets, C clears, G toggles gravity, W toggles wind.
2. PLAY MODE: press Play (or B) — physics runs: structures stand, wobble, and collapse under their own weight; joints SNAP (with a visible crack flash + sound) when stress exceeds a threshold; wheels roll; thrusters fire with flame particles and push vehicles; ropes swing. A "stress view" toggle colours beams by load (green→yellow→red).
3. CHALLENGES / HUD: top HUD shows part count, FPS, stress meter, timer, and 3 challenge goals with live progress: (a) "Sky Tower — stack 12 parts above the red line", (b) "Gap Crosser — drive a wheeled vehicle across the canyon", (c) "Sky Breaker — launch any part above the cloud line". Completing one shows a badge + confetti burst. Score = parts placed + height reached + distance driven.
4. WORLD: sky gradient, sun, drifting clouds, layered hills, a ground with a canyon gap on the right, a red height line and a cloud line. Clean flat-vector art, consistent palette (deep navy sky, warm wood, steel blue, orange thrusters).
5. SOUND: WebAudio-synthesised only (no audio files): place click, snap/crack, thruster rumble, success chime, UI clicks. Mute button (M).
6. TITLE SCREEN: big title "TUMBLEWORKS" + subtitle with REAL numbers, e.g. "2D PHYSICS SANDBOX · 9 BUILD TOOLS · 240-PART LIMIT · 60 FPS VERLET ENGINE". Start button + "How to play" panel. Game over / results panel when a challenge set is completed or on reset, with Restart button.
7. SCREENSHOT SCENES (stageShot must produce these from the real sim, seeded RNG):
   - start: title screen over a pre-built wooden tower + bridge scene, parts gently swaying.
   - build: build mode with toolbar visible, a half-built tower + rocket cart on screen, ghost preview of a beam being placed, part counter visible.
   - collapse: play mode mid-collapse — a tall tower buckling, beams snapping mid-air, debris flying, stress colours on.
   - flight: play mode mid-flight — rocket cart with thrusters firing, airborne over the canyon, flame particles, wheels spinning.
   Each scene must show the toolbar and HUD (they are part of the product). Canvas 1280x720 logical size, scales to window. NO text overflow, NO clipped buttons, NO elements off-canvas at 1280x720.

QUALITY BAR (the judge only sees screenshots + a code outline, so screenshots are the product):
- Dense, polished, finished-looking frames: every screenshot must look like a product promo shot.
- All UI text legible at 1280x720, buttons with padding, toolbar icons drawn as clean canvas shapes with labels.
- Deterministic seeded RNG (seed from URL ?seed=) so the same URL always renders the same frame.
- Verify as you go: run `node --check` on each JS file, run `node serve.ts` and curl the pages, and run the dossier build `MAKEFUN_OUTPUT_DIR=/tmp/phys-out node main.ts` (Node 22+ stdlib only; use `node --experimental-strip-types` if needed for .ts — check what works; the grader runs main.ts on Node 22) and confirm dossier.json is written without refusals. Note screenshots/ does not exist yet — I will add real screenshots after your build; make main.ts tolerate a missing screenshots dir (the starter already does) but ALSO make sure buildDossier does not fail when screenshots/ is empty/missing.
- Do NOT write any files under screenshots/ yourself (I take real browser renders later). Do NOT invent fake session logs.

When done, print a short summary: files created, how to serve (node serve.ts), the 4 ?shot= URLs, and any check failures. Keep the build tight and complete — this is your one session; do not leave TODOs.
