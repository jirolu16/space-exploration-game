[![Best Space Exploration Game](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/jirolu16/space-exploration-game/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/jirolu16/space-exploration-game/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

# Slingshot Atlas

A space exploration game for the [Best Space Exploration Game](https://make.fun/c/best-space-exploration-game-20261204-1200) bounty on make.fun.

**The twist:** fuel burns only when you leave a planet's pull. Thrust costs fuel; coasting on gravity is free. Every route is a chain of slingshots: fall toward a planet, let its gravity bend you, and burn just enough to escape toward the next world.

**What you can see on screen:** a dotted trajectory line ahead of the ship shows where gravity will carry her if you stop burning, and a readout above the ship says what a burn out of the nearest planet's pull would cost ("ESCAPE Vess PULL · BURN 3 FUEL", or "COASTING FREE" when you are already clear). Faint rings mark how far each planet's pull reaches.

## The atlas

- **3 star systems** — Aurelia, Boreal, Calyx
- **12 planets** — four in each system, each with its own secret
- **6 anomalies** — derelicts, signals, a monolith
- **18 discoveries** to log in the discovery log

## How to play

- **WASD / arrow keys** — thrust (fuel burns only while you thrust)
- **Hold inside a planet's dashed ring** — the scan runs; hold still until it answers and the discovery is logged
- **Click a planet** — set it as your nav target; a gold course line is drawn to it
- **E** — warp to the next system once all four of its planets are scanned
- **P** — pause · **Space** — launch / fly again

Every discovery salvages **+14 fuel** and logs data. Scan all four planets of a system to ready the warp drive; log all 18 discoveries to complete the atlas. Run out of fuel and drift to a stop and the expedition is over.

## Two systems that change the next move

- **Chained signals.** Anomalies start hidden — they are not on the map at all. Every discovery picks up the next hidden signal and adds its marker to the atlas, and the log says which one. The map keeps growing as you fly it, so each find opens the next place worth reaching.
- **Survey streak.** Discoveries chained close together (within 45 seconds) without burning much fuel between them (15 or less) build a streak, shown in the HUD. Each step past the first pays **+15 bonus data**, and the report screen records your best streak. Coast efficiently, chain your scans, and the atlas pays you for it.

## Run it

No build step, no network, no install. Serve `game/` with any static server and open `game/index.html` in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

## How it was tested

Played end to end in headless Chromium (via the Playwright browser cache, driven over CDP): launched, flew a full route across all three systems, scanned planets and anomalies, watched the streak build and anomalies reveal one by one, warped twice, and completed the atlas with all 18 discoveries logged. The staging autopilot's full run finishes at 18/18, DATA 3060, fuel 46 left, mission time 01:24. Screenshots in `screenshots/` are real renders of the running game, staged with `?shot=map|flight|discovery|report&seed=1` — the cover is a mid-expedition state (8 discoveries, a full log, fuel partly spent, course set for the next planet).

## Layout

- `game/index.html` — the page
- `game/src/config.js` — tunables (fuel, gravity, scan times, streak window, trajectory lookahead)
- `game/src/data.js` — the three systems, their planets, anomalies and secrets
- `game/src/world.js` — physics, gravity, scanning, warp, the discovery log, streak and signal reveals
- `game/src/trajectory.js` — the predicted path and the escape-fuel readout
- `game/src/render.js` — the world on canvas: star map, gravity rings, ship, nav line, trajectory
- `game/src/hud.js` — top bar, discovery log, banners, title / paused / report screens
- `game/src/effects.js` — thrust trail, engine sparks, discovery burst, scan pulse
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — small Web Audio bleeps, no sound files
- `game/src/shots.js` — screenshot scenes played by a real autopilot
- `game/src/main.js` — boot, the fixed-step loop, screens
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`

## License

MIT — see [LICENSE](LICENSE).
