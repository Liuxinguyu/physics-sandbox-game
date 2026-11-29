You built TUMBLEWORKS in this repo in the previous session. Play-testing found ONE real defect to fix; everything else verified good (4 screenshots clean, drag-to-place works, B toggles simulation, beam falls under gravity, zero console errors, zero external requests).

DEFECT (reproduced twice in headless Chromium, viewport 1280x720, DPR 1):
- On the title screen, clicking directly on the "START BUILDING" button (canvas coords ~660, 509, well inside the button) does NOTHING — the title panel stays up and the backdrop simulation keeps running.
- Pressing Enter DOES dismiss the title and enters build mode, so the keyboard path works but the mouse path is broken.
- Drag-to-place works after Enter, so pointerdown itself registers; the failure is specific to the title panel button hit-test (likely a coordinate-space mismatch: field/logical coords vs CSS/client coords, or the button rect is computed differently from where it is drawn).

FIX REQUIRED:
1. Find and fix the title panel button hit-testing so a click on START BUILDING (and any other title-panel button) starts the game. Verify the same for the top-bar buttons (PLAY, PAUSE, GRAV, WIND, STRESS, AUDIO, R) and the left toolbar/preset buttons if they share the hit-test code — a mouse user must be able to start, select tools, and press PLAY with the mouse alone.
2. Secondary cosmetic fix (only if quick): the "TWIN RIM CANYON" ground label is partly hidden behind the bottom hint bar in the start/build/collapse shots — nudge it up or shorten the bar so it reads cleanly.
3. Verify with a real headless-Chromium test (you used meta-chromium renders before): load http://localhost:8080/ (serve with `node serve.ts`), click at (660, 509), and confirm the title panel is gone afterwards; then click the PLAY top-bar button with the mouse and confirm the mode switches to simulation. Report the exact click coordinates you tested and the observed result.
4. Re-run `node --check` on every JS file you touch and re-run the dossier build `MAKEFUN_OUTPUT_DIR=/tmp/phys-out node main.ts` (screenshots/ now has 4 real JPEGs — confirm the dossier build still succeeds WITH images; if buildDossier refuses, say so verbatim and fix it).
5. Do NOT touch screenshots/ (they are real renders I took), do NOT rewrite the game, do NOT change the ?shot= scenes. Keep the fix minimal and targeted.

When done, print a short summary: what the bug was, what you changed (files + lines), and the click-test results.
