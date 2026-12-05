// The screenshot scenes behind ?shot=map|flight|discovery|report.
// Each one plays the real rules forward from a fresh world, steered
// by a simple autopilot (thrust toward the nearest unscanned site,
// hold its ring until the scan answers, warp when the system clears),
// so every frame is what a real game looks like and the same seed
// always gives the same frame. The cover is a mid-expedition state,
// not a fresh start: most of the atlas still ahead, but the log
// already full of finds.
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
  // Inside the ring and slow: stop burning and let the scan run.
  if (d < ring - 6 && d > site.radius + 10 && speed < 60) return { x: 0, y: 0 };
  // Coming in too hot: burn against the drift to brake.
  if (d < 130 && speed > 90) {
    return { x: -ship.vx / speed, y: -ship.vy / speed };
  }
  // Otherwise burn toward a point just inside the ring.
  const aim = Math.max(0, d - (ring - 14));
  const ax = (dx / (d || 1)) * aim;
  const ay = (dy / (d || 1)) * aim;
  const len = Math.hypot(ax, ay) || 1;
  return { x: ax / len, y: ay / len };
}

/** The nearest site still worth flying to: unscanned and on the map. */
function nearestOpen(state) {
  let best = null;
  let bestD = Infinity;
  for (const site of state.sites) {
    if (site.scanned || site.hidden) continue;
    const d = Math.hypot(site.x - state.ship.x, site.y - state.ship.y);
    if (d < bestD) {
      bestD = d;
      best = site;
    }
  }
  return best;
}

/**
 * Play one autopilot step: fly to the next open site, scan it, warp
 * when the system clears. Returns false when there is nothing left
 * to do in this system and no warp is ready.
 */
function playStep(world) {
  const state = world.state;
  const site = nearestOpen(state);
  if (!site) {
    if (state.warpReady) {
      world.warp();
      return true;
    }
    return false;
  }
  world.step(STEP, autopilot(state, site));
  return true;
}

/** Fly until `count` discoveries are logged, warping on the way. */
function flyToDiscoveries(world, count) {
  const state = world.state;
  let guard = 0;
  while (state.discoveries < count && !state.complete && !state.stranded && guard < 60 * 60 * 12) {
    if (!playStep(world)) break;
    guard += 1;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * map: mid-expedition — eight finds logged, a full log, fuel partly
 * spent, the ship under way toward the next planet with a course line.
 * flight: a slingshot pass — the ship diving past a planet fast, the
 * dotted trajectory bending around its pull, flame lit.
 * discovery: a later find — the seventh scan finishing, banner and log live.
 * report: the atlas complete, expedition report on screen.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();

  if (name === 'report') {
    flyToDiscoveries(world, 18);
    return { screen: SCREEN_REPORT };
  }

  if (name === 'discovery') {
    // Six finds in the log already, then the seventh scan finishing.
    flyToDiscoveries(world, 6);
    let guard = 0;
    while (state.discoveries < 7 && !state.stranded && guard < 60 * 90) {
      if (!playStep(world)) break;
      guard += 1;
    }
    // Let the banner and the log settle for half a second.
    for (let i = 0; i < 30; i += 1) world.step(STEP, { x: 0, y: 0 });
    return { screen: SCREEN_PLAY };
  }

  if (name === 'flight') {
    // A slingshot pass, staged by hand: burn toward a flyby point
    // offset from Vess, top-left where the frame is open, then cut
    // the engine and coast, so the ship is caught diving past the
    // planet fast, the dotted trajectory bending around its pull.
    const site = state.sites[0]; // Vess, top-left of AURELIA
    const offX = site.x - state.ship.x;
    const offY = site.y - state.ship.y;
    const offLen = Math.hypot(offX, offY) || 1;
    // A point 110 px to the side of the planet: close enough for the
    // pull to bend the line, far enough to miss the body.
    const sideX = -offY / offLen;
    const sideY = offX / offLen;
    const aimX = site.x + sideX * 110;
    const aimY = site.y + sideY * 110;
    const dirX = aimX - state.ship.x;
    const dirY = aimY - state.ship.y;
    const dirLen = Math.hypot(dirX, dirY) || 1;
    // One second of burn, then coast: she ends near the planet, fast.
    for (let i = 0; i < 60; i += 1) {
      world.step(STEP, { x: dirX / dirLen, y: dirY / dirLen });
    }
    for (let i = 0; i < 24; i += 1) world.step(STEP, { x: 0, y: 0 });
    const next = nearestOpen(state);
    if (next) state.target = next;
    return { screen: SCREEN_PLAY };
  }

  // map (and anything unknown): eight finds, then under way to the next.
  flyToDiscoveries(world, 8);
  // Let the eighth find's banner and secret flash fade out, so the
  // cover is the flight itself, not the moment of the find.
  state.messageTimer = 0;
  for (const site of state.sites) site.justFound = 0;
  const next = nearestOpen(state);
  if (next) {
    state.target = next;
    // Fly toward it for a few seconds, but stop while still 200 px
    // out, so the ship is mid-route with speed on her and the
    // trajectory arc ahead of her — not parked in the scan ring.
    let guard = 0;
    while (guard < 60 * 3) {
      const d = Math.hypot(next.x - state.ship.x, next.y - state.ship.y);
      if (d < 200) break;
      world.step(STEP, autopilot(state, next));
      guard += 1;
    }
  }
  return { screen: SCREEN_PLAY };
}
