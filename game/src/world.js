// The game's rules and state, with no drawing and no browser in it:
// a ship that drifts, planets that pull, scans that answer, and a log
// of everything found. step() advances one fixed step and returns what
// happened as bit flags, so the caller can react without the world
// knowing about screens or sound.
import { SHIP, SCAN, WORLD } from './config.js';
import { SYSTEMS, PLANET_SLOTS, ANOMALY_SLOTS, STAR_POS, SHIP_START } from './data.js';

export const EVENT_DISCOVERY = 1;
export const EVENT_WARP_READY = 2;
export const EVENT_WARPED = 4;
export const EVENT_STRANDED = 8;
export const EVENT_COMPLETE = 16;
export const EVENT_FUEL_LOW = 32;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Build one site (planet or anomaly) from its data entry and slot. */
function makeSite(entry, slot, isAnomaly, systemIndex) {
  return {
    name: entry.name,
    kind: entry.kind,
    color: entry.color,
    radius: isAnomaly ? 16 : entry.radius,
    mass: isAnomaly ? 0 : entry.mass,
    data: entry.data,
    secret: entry.secret,
    x: slot.x,
    y: slot.y,
    isAnomaly,
    systemIndex,
    scanned: false,
    scanProgress: 0,
    justFound: 0, // seconds left to flash the discovery banner
  };
}

export function createWorld(random) {
  const ship = {
    x: SHIP_START.x, y: SHIP_START.y, vx: 0, vy: 0,
    angle: -Math.PI / 2, thrusting: false, trail: [],
  };
  const state = {
    ship,
    systemIndex: 0,
    sites: [],
    fuel: SHIP.fuelMax,
    data: 0,
    discoveries: 0,
    elapsed: 0,
    log: [],
    warpReady: false,
    complete: false,
    stranded: false,
    strandedTimer: 0,
    fuelLowAnnounced: false,
    target: null, // site the player clicked as a nav target
    message: '',
    messageTimer: 0,
  };

  function loadSystem(index) {
    const def = SYSTEMS[index];
    state.systemIndex = index;
    state.sites = [];
    def.planets.forEach((entry, i) => {
      state.sites.push(makeSite(entry, PLANET_SLOTS[i], false, index));
    });
    def.anomalies.forEach((entry, i) => {
      state.sites.push(makeSite(entry, ANOMALY_SLOTS[i], true, index));
    });
    state.warpReady = false;
    state.target = null;
    ship.x = SHIP_START.x;
    ship.y = SHIP_START.y;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = -Math.PI / 2;
    ship.trail.length = 0;
  }

  function reset() {
    state.fuel = SHIP.fuelMax;
    state.data = 0;
    state.discoveries = 0;
    state.elapsed = 0;
    state.log = [];
    state.complete = false;
    state.stranded = false;
    state.strandedTimer = 0;
    state.fuelLowAnnounced = false;
    state.message = '';
    state.messageTimer = 0;
    loadSystem(0);
    note('Expedition launched. Scan every world in AURELIA.');
  }

  function note(text) {
    state.log.unshift(text);
    if (state.log.length > 40) state.log.length = 40;
  }

  function systemPlanetsScanned() {
    return state.sites.filter((s) => !s.isAnomaly).every((s) => s.scanned);
  }

  /** Jump to the next system once its planets are all scanned. */
  function warp() {
    if (!state.warpReady || state.complete) return 0;
    if (state.systemIndex + 1 >= SYSTEMS.length) return 0;
    loadSystem(state.systemIndex + 1);
    state.fuel = Math.min(SHIP.fuelMax, state.fuel + 20);
    note(`Warped to ${SYSTEMS[state.systemIndex].name}. Fuel topped up +20.`);
    return EVENT_WARPED;
  }

  function scanRingRadius(site) {
    return site.radius + SCAN.ringPad;
  }

  function step(dt, input) {
    let events = 0;
    state.elapsed += dt;
    for (const site of state.sites) {
      if (site.justFound > 0) site.justFound -= dt;
    }
    if (state.messageTimer > 0) state.messageTimer -= dt;

    // --- thrust: fuel only burns while a key is held ---
    const tx = input.x;
    const ty = input.y;
    const wantThrust = (tx !== 0 || ty !== 0) && state.fuel > 0;
    ship.thrusting = wantThrust;
    if (wantThrust) {
      const len = Math.hypot(tx, ty) || 1;
      ship.vx += (tx / len) * SHIP.thrust * dt;
      ship.vy += (ty / len) * SHIP.thrust * dt;
      ship.angle = Math.atan2(ty, tx);
      state.fuel = Math.max(0, state.fuel - SHIP.fuelBurn * dt);
      if (state.fuel <= 20 && !state.fuelLowAnnounced) {
        state.fuelLowAnnounced = true;
        events |= EVENT_FUEL_LOW;
        note('Warning: fuel below 20. Discoveries salvage fuel.');
      }
    }

    // --- gravity: every planet bends the drift ---
    for (const site of state.sites) {
      if (site.isAnomaly || site.mass === 0) continue;
      const dx = site.x - ship.x;
      const dy = site.y - ship.y;
      const d = Math.hypot(dx, dy);
      if (d > site.radius + WORLD.gravityRange || d < site.radius + 4) continue;
      const pull = (WORLD.gravity * site.mass) / (d * d);
      ship.vx += (dx / d) * pull * dt;
      ship.vy += (dy / d) * pull * dt;
    }

    // --- drag and speed cap, then move ---
    const drag = Math.max(0, 1 - SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    ship.x = Math.min(1260, Math.max(20, ship.x));
    ship.y = Math.min(780, Math.max(20, ship.y));

    // Soft bounce off a planet's surface: the ship never flies through one.
    for (const site of state.sites) {
      if (site.isAnomaly) continue;
      const dx = ship.x - site.x;
      const dy = ship.y - site.y;
      const d = Math.hypot(dx, dy);
      const min = site.radius + SHIP.radius;
      if (d < min && d > 0.01) {
        ship.x = site.x + (dx / d) * min;
        ship.y = site.y + (dy / d) * min;
        const push = (ship.vx * dx + ship.vy * dy) / d;
        if (push < 0) {
          ship.vx -= 1.4 * push * (dx / d);
          ship.vy -= 1.4 * push * (dy / d);
        }
      }
    }

    // Trail for the drift to be seen.
    ship.trail.push({ x: ship.x, y: ship.y });
    if (ship.trail.length > 42) ship.trail.shift();

    // --- scanning: hold inside a site's ring and the scan answers ---
    let scanning = null;
    for (const site of state.sites) {
      if (site.scanned) continue;
      const d = distance(ship.x, ship.y, site.x, site.y);
      const ring = scanRingRadius(site);
      if (d <= ring && d >= site.radius + 6) {
        scanning = site;
        const need = site.isAnomaly ? SCAN.anomalySeconds : SCAN.seconds;
        site.scanProgress += dt / need;
        if (site.scanProgress >= 1) {
          site.scanned = true;
          site.scanProgress = 1;
          site.justFound = 3;
          state.discoveries += 1;
          state.data += site.data;
          state.fuel = Math.min(SHIP.fuelMax, state.fuel + SHIP.fuelSalvage);
          note(`Found: ${site.name} — ${site.secret} (+${site.data} data, +${SHIP.fuelSalvage} fuel)`);
          state.message = `DISCOVERY: ${site.name}`;
          state.messageTimer = 3;
          events |= EVENT_DISCOVERY;
          if (systemPlanetsScanned() && !state.warpReady) {
            state.warpReady = true;
            events |= EVENT_WARP_READY;
            if (state.systemIndex + 1 < SYSTEMS.length) {
              note(`All planets in ${SYSTEMS[state.systemIndex].name} scanned. Warp drive ready — press W.`);
            }
          }
          if (state.discoveries >= WORLD.discoveriesTotal) {
            state.complete = true;
            state.message = '';
            state.messageTimer = 0;
            events |= EVENT_COMPLETE;
            note('Atlas complete. All 18 discoveries logged. Expedition a success.');
          }
        }
        break;
      } else {
        site.scanProgress = Math.max(0, site.scanProgress - dt * 0.4);
      }
    }
    state.scanning = scanning;

    // --- stranded: out of fuel and barely drifting ---
    if (!state.complete && state.fuel <= 0 && speed < WORLD.strandedSpeed) {
      state.strandedTimer += dt;
      if (state.strandedTimer >= WORLD.strandedSeconds) {
        state.stranded = true;
        events |= EVENT_STRANDED;
        note('Stranded: fuel gone, drift stopped. Expedition over.');
      }
    } else {
      state.strandedTimer = 0;
    }

    return events;
  }

  reset();
  return { state, reset, step, warp, loadSystem, note, scanRingRadius, systemPlanetsScanned };
}
