// The dotted line ahead of the ship: where gravity alone will carry
// her if the pilot stops burning, and what it would cost in fuel to
// break out of the nearest planet's pull instead. Both are computed
// from the same gravity the world itself uses, so the preview never
// lies about the bend — fly the line and the ship follows it.
import { SHIP, VIEW, WORLD, TRAJECTORY } from './config.js';

/** The pull of one planet on a point, in px/s^2. */
function pullAt(planet, px, py) {
  const dx = planet.x - px;
  const dy = planet.y - py;
  const d = Math.hypot(dx, dy);
  if (d > planet.radius + WORLD.gravityRange || d < planet.radius + 4) return { ax: 0, ay: 0 };
  const pull = (WORLD.gravity * planet.mass) / (d * d);
  return { ax: (dx / d) * pull, ay: (dy / d) * pull };
}

/**
 * Step the ship forward with no thrust, gravity and drag only, and
 * return the plotted points plus where the line ends: 'coast' while it
 * is still flying, 'hit' when it would touch a planet.
 */
export function predictPath(state) {
  const planets = state.sites.filter((s) => !s.isAnomaly);
  let x = state.ship.x;
  let y = state.ship.y;
  let vx = state.ship.vx;
  let vy = state.ship.vy;
  const points = [{ x, y }];
  const step = TRAJECTORY.step;
  let end = 'coast';
  for (let t = 0; t < TRAJECTORY.seconds; t += step) {
    let ax = 0;
    let ay = 0;
    for (const planet of planets) {
      const p = pullAt(planet, x, y);
      ax += p.ax;
      ay += p.ay;
    }
    vx += ax * step;
    vy += ay * step;
    const damp = Math.max(0, 1 - SHIP.drag * step);
    vx *= damp;
    vy *= damp;
    x += vx * step;
    y += vy * step;
    points.push({ x, y });
    for (const planet of planets) {
      if (Math.hypot(x - planet.x, y - planet.y) < planet.radius + SHIP.radius) {
        end = 'hit';
        break;
      }
    }
    if (end === 'hit' || x < 0 || x > VIEW.width || y < 0 || y > VIEW.height) break;
  }
  return { points, end };
}

/**
 * What a burn out of the nearest planet's pull would cost, in fuel.
 * Escape speed at the ship's distance is sqrt(2 * G * m / d); the
 * fuel is the burn needed to raise the outward speed to it. When the
 * ship is already flying clear, or no planet is near, the cost is 0
 * and the pilot is coasting free.
 */
export function escapeCost(state) {
  let nearest = null;
  let nearestD = Infinity;
  for (const site of state.sites) {
    if (site.isAnomaly) continue;
    const d = Math.hypot(state.ship.x - site.x, state.ship.y - site.y);
    if (d < site.radius + WORLD.gravityRange && d < nearestD) {
      nearest = site;
      nearestD = d;
    }
  }
  if (!nearest) return null;
  const dx = state.ship.x - nearest.x;
  const dy = state.ship.y - nearest.y;
  const d = Math.max(nearestD, 1);
  const outward = (state.ship.vx * dx + state.ship.vy * dy) / d;
  const escapeSpeed = Math.sqrt((2 * WORLD.gravity * nearest.mass) / d);
  const needed = Math.max(0, escapeSpeed - outward);
  const fuel = (needed / SHIP.thrust) * SHIP.fuelBurn;
  return { site: nearest, fuel: Math.ceil(fuel), escaping: needed <= 0 };
}
