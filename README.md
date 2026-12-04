[![Best Space Exploration Game](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/jirolu16/space-exploration-game/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/jirolu16/space-exploration-game/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

# Slingshot Atlas

A space exploration game for the [Best Space Exploration Game](https://make.fun/c/best-space-exploration-game-20261204-1200) bounty on make.fun.

**The twist:** fuel burns only when you leave a planet's pull. Thrust costs fuel; coasting on gravity is free. Every route is a chain of slingshots: fall toward a planet, let its gravity bend you, and burn just enough to escape toward the next world.

## The atlas

- **3 star systems** — Aurelia, Boreal, Calyx
- **12 planets** — four in each system, each with its own secret
- **6 anomalies** — derelicts, signals, a monolith
- **18 discoveries** to log in the discovery log

## How to play

- **WASD / arrow keys** — thrust (fuel burns only while you thrust)
- **Hold inside a planet's dashed ring** — the scan runs; hold still until it answers and the discovery is logged
- **Click a planet** — set it as your nav target
- **E** — warp to the next system once all four of its planets are scanned
- **P** — pause · **Space** — launch / fly again

Every discovery salvages **+14 fuel** and logs data. Scan all four planets of a system to ready the warp drive; log all 18 discoveries to complete the atlas. Run out of fuel and drift to a stop and the expedition is over.

## Run it

No build step, no network, no install. Serve `game/` with any static server and open `game/index.html` in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

## How it was tested

Played end to end in headless Chromium (Playwright cache): launched, flew a full route across all three systems, scanned planets and anomalies, warped twice, and completed the atlas with all 18 discoveries logged. Screenshots in `screenshots/` are real renders of the running game, staged with `?shot=map|flight|discovery|report&seed=1`.

## Layout

- `game/index.html` — the page
- `game/src/config.js` — tunables (fuel, gravity, scan times)
- `game/src/data.js` — the three systems, their planets, anomalies and secrets
- `game/src/world.js` — physics, gravity, scanning, warp, the discovery log
- `game/src/render.js` — all canvas drawing: star map, ship, HUD, log
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — small Web Audio bleeps, no sound files
- `game/src/shots.js` — screenshot scenes played by a real autopilot
- `game/src/main.js` — boot, the fixed-step loop, screens
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`

## License

MIT — see [LICENSE](LICENSE).
