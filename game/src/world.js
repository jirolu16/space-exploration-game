// The rules, with no drawing and no browser in them: a ship that
// drifts, planets that pull, scans that answer, a log of everything
// found — and now two things that change the next move. Every
// discovery picks up the next hidden signal on the atlas, so the map
// keeps growing as you fly it; and discoveries chained close
// together, without burning much fuel between them, build a survey
// streak that pays bonus data. step() moves the world one fixed step
// and returns what happened as bit flags, so the caller can react
// without the world knowing about screens or sound.
import { SHIP, SCAN, WORLD, STREAK } from './config.js';
import { SYSTEMS, PLANET_SLOTS, ANOMALY_SLOTS, STAR_POS, SHIP_START } from './data.js';

export const EVENT_DISCOVERY = 1;
export const EVENT_WARP_READY = 2;
export const EVENT_WARPED = 4;
export const EVENT_STRANDED = 8;
export const EVENT_COMPLETE = 16;
export const EVENT_FUEL_LOW = 32;

/** How far apart two points are. */
function gap(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** One place worth reaching, built from its atlas entry and its slot. */
function buildSite(entry, slot, isAnomaly, systemIndex, anomalyOrder) {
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
    anomalyOrder, // position among all six anomalies, system by system
    hidden: isAnomaly, // anomalies stay off the map until a find reveals them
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
    target: null, // the site the player clicked as a nav target
    message: '',
    messageTimer: 0,
    scanning: null,
    // --- the round-2 systems ---
    streak: 0, // discoveries chained without a wasteful burn between them
    bestStreak: 0,
    bonusData: 0, // data paid out by the streak so far
    lastBonus: 0, // bonus paid by the most recent discovery
    lastDiscoveryAt: -1, // mission clock when the last find landed
    fuelSinceDiscovery: 0, // fuel burned since the last find
    revealed: 0, // anomalies uncovered so far, of six
    fuelFlash: 0, // seconds left of the gold flash on the fuel gauge
  };

  /** Put the named system on the map and the ship back at its star. */
  function loadSystem(index) {
    const def = SYSTEMS[index];
    state.systemIndex = index;
    state.sites = [];
    def.planets.forEach((entry, i) => {
      state.sites.push(buildSite(entry, PLANET_SLOTS[i], false, index, -1));
    });
    def.anomalies.forEach((entry, i) => {
      const order = index * WORLD.anomaliesPerSystem + i;
      const site = buildSite(entry, ANOMALY_SLOTS[i], true, index, order);
      site.hidden = order >= state.revealed;
      state.sites.push(site);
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
    state.streak = 0;
    state.bestStreak = 0;
    state.bonusData = 0;
    state.lastBonus = 0;
    state.lastDiscoveryAt = -1;
    state.fuelSinceDiscovery = 0;
    state.revealed = 0;
    state.fuelFlash = 0;
    loadSystem(0);
    note('Expedition launched. Scan every world in AURELIA.');
  }

  /** Newest first, capped so the panel never grows past the screen. */
  function note(text) {
    state.log.unshift(text);
    if (state.log.length > 40) state.log.length = 40;
  }

  function planetsDone() {
    return state.sites.filter((s) => !s.isAnomaly).every((s) => s.scanned);
  }

  /** Jump onward once this system's planets are all scanned. */
  function warp() {
    if (!state.warpReady || state.complete) return 0;
    if (state.systemIndex + 1 >= SYSTEMS.length) return 0;
    loadSystem(state.systemIndex + 1);
    state.fuel = Math.min(SHIP.fuelMax, state.fuel + WORLD.warpRefuel);
    note(`Warped to ${SYSTEMS[state.systemIndex].name}. Fuel topped up +${WORLD.warpRefuel}.`);
    return EVENT_WARPED;
  }

  function scanRingRadius(site) {
    return site.radius + SCAN.ringPad;
  }

  /** The next anomaly still hidden, in atlas order, or null. */
  function nextHiddenAnomaly() {
    for (let i = 0; i < SYSTEMS.length; i += 1) {
      for (let j = 0; j < SYSTEMS[i].anomalies.length; j += 1) {
        const order = i * WORLD.anomaliesPerSystem + j;
        if (order >= state.revealed) {
          return { systemIndex: i, anomalyIndex: j, entry: SYSTEMS[i].anomalies[j] };
        }
      }
    }
    return null;
  }

  /** Uncover the next hidden signal and say so in the log. */
  function revealNext() {
    const next = nextHiddenAnomaly();
    if (!next) return;
    state.revealed += 1;
    for (const site of state.sites) {
      if (site.isAnomaly && site.anomalyOrder === next.systemIndex * WORLD.anomaliesPerSystem + next.anomalyIndex) {
        site.hidden = false;
      }
    }
    note(`Deep scan picked up a new signal: ${next.entry.name} (${next.entry.kind}) — marker added to the atlas.`);
  }

  /** Burn fuel to push the ship along `input`, and track the burn. */
  function burn(dt, input) {
    const tx = input.x;
    const ty = input.y;
    const burning = (tx !== 0 || ty !== 0) && state.fuel > 0;
    ship.thrusting = burning;
    if (!burning) return;
    const len = Math.hypot(tx, ty) || 1;
    ship.vx += (tx / len) * SHIP.thrust * dt;
    ship.vy += (ty / len) * SHIP.thrust * dt;
    ship.angle = Math.atan2(ty, tx);
    const spent = SHIP.fuelBurn * dt;
    state.fuel = Math.max(0, state.fuel - spent);
    state.fuelSinceDiscovery += spent;
    if (state.fuel <= 20 && !state.fuelLowAnnounced) {
      state.fuelLowAnnounced = true;
      note('Warning: fuel below 20. Discoveries salvage fuel.');
      return EVENT_FUEL_LOW;
    }
    return 0;
  }

  /** Every planet bends the drift toward itself. */
  function pull(dt) {
    for (const site of state.sites) {
      if (site.isAnomaly || site.mass === 0) continue;
      const dx = site.x - ship.x;
      const dy = site.y - ship.y;
      const d = Math.hypot(dx, dy);
      if (d > site.radius + WORLD.gravityRange || d < site.radius + 4) continue;
      const accel = (WORLD.gravity * site.mass) / (d * d);
      ship.vx += (dx / d) * accel * dt;
      ship.vy += (dy / d) * accel * dt;
    }
  }

  /** Drag, the speed cap, the move, and a soft bounce off rock. */
  function drift(dt) {
    const damp = Math.max(0, 1 - SHIP.drag * dt);
    ship.vx *= damp;
    ship.vy *= damp;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    ship.x = Math.min(1260, Math.max(20, ship.x));
    ship.y = Math.min(780, Math.max(20, ship.y));
    for (const site of state.sites) {
      if (site.isAnomaly) continue;
      const dx = ship.x - site.x;
      const dy = ship.y - site.y;
      const d = Math.hypot(dx, dy);
      const min = site.radius + SHIP.radius;
      if (d < min && d > 0.01) {
        ship.x = site.x + (dx / d) * min;
        ship.y = site.y + (dy / d) * min;
        const inward = (ship.vx * dx + ship.vy * dy) / d;
        if (inward < 0) {
          ship.vx -= 1.4 * inward * (dx / d);
          ship.vy -= 1.4 * inward * (dy / d);
        }
      }
    }
    ship.trail.push({ x: ship.x, y: ship.y });
    if (ship.trail.length > 48) ship.trail.shift();
    return speed;
  }

  /** Log one find: data, salvaged fuel, the streak, the next signal. */
  function logDiscovery(site) {
    site.scanned = true;
    site.scanProgress = 1;
    site.justFound = 3;
    state.discoveries += 1;

    // Chain the streak: quick and cheap since the last find.
    const gapSeconds = state.lastDiscoveryAt < 0 ? Infinity : state.elapsed - state.lastDiscoveryAt;
    const chained = gapSeconds <= STREAK.windowSeconds && state.fuelSinceDiscovery <= STREAK.maxFuelBetween;
    state.streak = chained ? state.streak + 1 : 1;
    if (state.streak > state.bestStreak) state.bestStreak = state.streak;
    state.lastBonus = state.streak > 1 ? (state.streak - 1) * STREAK.bonusPerStep : 0;
    state.bonusData += state.lastBonus;
    state.lastDiscoveryAt = state.elapsed;
    state.fuelSinceDiscovery = 0;

    state.data += site.data + state.lastBonus;
    state.fuel = Math.min(SHIP.fuelMax, state.fuel + SHIP.fuelSalvage);
    state.fuelFlash = 1.2;
    const bonusText = state.lastBonus > 0 ? `, streak x${state.streak} +${state.lastBonus} bonus` : '';
    note(`Found: ${site.name} — ${site.secret} (+${site.data} data${bonusText}, +${SHIP.fuelSalvage} fuel)`);
    state.message = `DISCOVERY: ${site.name}  +${site.data} DATA  +${SHIP.fuelSalvage} FUEL`;
    state.messageTimer = 3;
    revealNext();
  }

  /** Hold inside a site's ring and the scan answers; finish one here. */
  function scan(dt) {
    let events = 0;
    let scanning = null;
    for (const site of state.sites) {
      if (site.scanned || site.hidden) continue;
      const d = gap(ship.x, ship.y, site.x, site.y);
      const ring = scanRingRadius(site);
      if (d <= ring && d >= site.radius + 6) {
        scanning = site;
        const need = site.isAnomaly ? SCAN.anomalySeconds : SCAN.seconds;
        site.scanProgress += dt / need;
        if (site.scanProgress >= 1) {
          logDiscovery(site);
          events |= EVENT_DISCOVERY;
          if (planetsDone() && !state.warpReady) {
            state.warpReady = true;
            events |= EVENT_WARP_READY;
            if (state.systemIndex + 1 < SYSTEMS.length) {
              note(`All planets in ${SYSTEMS[state.systemIndex].name} scanned. Warp drive ready — press E.`);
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
      }
      site.scanProgress = Math.max(0, site.scanProgress - dt * 0.4);
    }
    state.scanning = scanning;
    return events;
  }

  function step(dt, input) {
    let events = 0;
    state.elapsed += dt;
    for (const site of state.sites) {
      if (site.justFound > 0) site.justFound -= dt;
    }
    if (state.messageTimer > 0) state.messageTimer -= dt;
    if (state.fuelFlash > 0) state.fuelFlash -= dt;

    events |= burn(dt, input);
    pull(dt);
    const speed = drift(dt);
    events |= scan(dt);

    // Out of fuel and barely drifting: the expedition strands.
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
  return { state, reset, step, warp, loadSystem, note, scanRingRadius, systemPlanetsScanned: planetsDone };
}
