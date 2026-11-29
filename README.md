# TUMBLEWORKS: Gravity Forge

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Liuxinguyu/physics-sandbox-game/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Liuxinguyu/physics-sandbox-game/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

Build machines above Twin Rim Canyon, put them under load, and see which joints hold.

Run `node serve.ts` and open http://localhost:8080 in desktop Chrome. Everything runs locally without downloads from external hosts.

## How to play

1. Start building. Drag to set a part's endpoints on the **12 px grid**. Ends snap onto nearby sockets and weld. For a wheel or ball, drag from its center to set the radius. Drag a thruster from nozzle to nose to aim it.
2. Insert a preset or design your own. Triangulate frames to keep them stiff, hang loads from rope, and use springs where you want a joint to flex.
3. Press **B** to simulate. Steer wheels with **← / →**, toggle thrusters with **F**, and inspect stressed joints with **V**. Press **B** again to edit the current arrangement.
4. Earn **3 badges**. Keep 12 joined parts above the height line for 0.45 seconds, take a connected wheel from the near bank to a landing on the far bank, and launch any part at least 48 px upward through the cloud line.

| Key | Action |
| --- | --- |
| **1–9** | Beam, Steel Beam, Block, Wheel, Rope, Thruster, Ball, Spring, Eraser |
| **B / Space** | Switch Build and Play / pause or resume Play |
| **← / → / F** | Drive wheels left or right / toggle thrusters |
| **G / W / V** | Toggle gravity / wind / stress view |
| **M** | Mute |
| **C / R** | Clear the field / end the run and show results |
| **Enter** | Start or restart at the title or results |

The workbench holds **240 parts** and ships with **4 presets**. The **1280 × 720** canvas fits the viewport. A custom **60 Hz Verlet** solver runs **9 constraint passes per tick** with distance joints, disc contacts and canyon collision. The score adds one point per part placed and one point per 12 px of peak height or forward wheel travel.

## Capture and dossier

Open the four URLs in [shots.json](shots.json) and wait for `window.__shotReady`. Save the browser renders under their listed names in `screenshots/`. Run `MAKEFUN_OUTPUT_DIR=/tmp/phys-out node main.ts` to build locally. Before capture this writes a draft with an empty image list. The submission gate requires the real browser renders.
