// The screenshot scenes behind ?shot=map|flight|discovery|report. Each
// one plays the real rules forward from a fresh world, steered by a
// simple autopilot (thrust toward the nearest unscanned site, hold its
// ring until the scan answers), so every frame is what a short game
// really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_COMPLETE, EVENT_STRANDED } from './world.js';
import { SCREEN_PLAY, SCREEN_REPORT } from './render.js';

/** Steer toward `site`, then hold still inside its scan ring. */
function autopilot(state, site) {
  const ship = state.ship;
  const dx = site.x - ship.x;
  const dy = site.y - ship.y;
  const d = Math.hypot(dx, dy);
  const ring = site.radius + 34;
  const speed = Math.hypot(ship.vx, ship.vy);
  // Inside the ring and slow: stop thrusting and let the scan run.
  if (d < ring - 6 && d > site.radius + 10 && speed < 60) return { x: 0, y: 0 };
  // Braking: if we are flying at the site too fast, thrust against it.
  if (d < 130 && speed > 90) {
    return { x: -ship.vx / speed, y: -ship.vy / speed };
  }
  // Otherwise thrust toward a point just inside the ring.
  const aim = Math.max(0, d - (ring - 14));
  const ax = (dx / (d || 1)) * aim;
  const ay = (dy / (d || 1)) * aim;
  const tx = ship.x + ax - ship.x;
  const ty = ship.y + ay - ship.y;
  const len = Math.hypot(tx, ty) || 1;
  return { x: tx / len, y: ty / len };
}

function nearestUnscanned(state) {
  let best = null;
  let bestD = Infinity;
  for (const site of state.sites) {
    if (site.scanned) continue;
    const d = Math.hypot(site.x - state.ship.x, site.y - state.ship.y);
    if (d < bestD) {
      bestD = d;
      best = site;
    }
  }
  return best;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * map: fresh system, ship mid-flight toward the first planet, HUD and
 * log on show. flight: thrusting hard with a long drift trail.
 * discovery: a scan finishing on a planet, banner and log entry live.
 * report: the atlas complete, expedition report on screen.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  if (name === 'report') {
    // Fly the whole atlas: scan everything, warping as systems clear.
    let guard = 0;
    while (!state.complete && !state.stranded && guard < 60 * 60 * 12) {
      const site = nearestUnscanned(state);
      if (!site) {
        if (state.warpReady) world.warp();
        else break;
      } else {
        world.step(STEP, autopilot(state, site));
      }
      guard += 1;
    }
    return { screen: SCREEN_REPORT };
  }

  if (name === 'flight') {
    // A raw diagonal burn for a second and a half, no autopilot and no
    // braking: the ship is caught mid-space, flame lit, a drift trail
    // behind her, planets still ahead of her.
    for (let i = 0; i < 90; i += 1) {
      world.step(STEP, { x: 0.7, y: -0.7 });
    }
    return { screen: SCREEN_PLAY };
  }

  if (name === 'discovery') {
    // Scan the nearest planet to the brink, then one more breath.
    const site = nearestUnscanned(state);
    let guard = 0;
    while (site && !site.scanned && guard < 60 * 90) {
      world.step(STEP, autopilot(state, site));
      guard += 1;
    }
    // Let the banner and the log settle for a beat.
    for (let i = 0; i < 30; i += 1) world.step(STEP, { x: 0, y: 0 });
    return { screen: SCREEN_PLAY };
  }

  // map (and anything unknown): a short hop toward the first planet so
  // the cover shows the ship under way, the rings, the HUD and the log.
  const site = state.sites[0];
  for (let i = 0; i < 60 * 3; i += 1) {
    world.step(STEP, autopilot(state, site));
  }
  return { screen: SCREEN_PLAY };
}
