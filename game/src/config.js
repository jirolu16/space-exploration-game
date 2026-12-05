// Tunables for SLINGSHOT ATLAS, round 2. One fixed view of a whole
// star system; the ship spends fuel only while it burns, and every
// planet's pull bends the drift into a slingshot. The numbers below
// are the whole game balance: thrust, gravity, scan times, the survey
// streak window, and how far ahead the trajectory preview looks.
export const VIEW = { width: 1280, height: 800 };

export const SHIP = {
  radius: 11,
  thrust: 260, // px/s^2 while a thrust key is held down
  maxSpeed: 340,
  drag: 0.12, // per second; drift settles slowly, never stops dead
  fuelMax: 100,
  fuelBurn: 7, // fuel spent per second of thrust
  fuelSalvage: 14, // fuel recovered with every discovery
};

export const SCAN = {
  seconds: 2.6, // hold inside a planet's ring this long to log it
  anomalySeconds: 1.8,
  ringPad: 34, // the scan ring sits this far outside the body's edge
};

export const WORLD = {
  gravity: 26000, // pull strength of a planet, scaled by its mass
  gravityRange: 260, // px past which a planet's pull stops mattering
  systemCount: 3,
  planetsPerSystem: 4,
  anomaliesPerSystem: 2,
  discoveriesTotal: 18,
  strandedSeconds: 6, // out of fuel and barely moving this long ends it
  strandedSpeed: 12,
  warpRefuel: 20, // fuel topped up on every warp to the next system
};

// A discovery chains the survey streak when it lands soon after the
// last one and cheaply: little fuel burned since the last find means
// the route was clean, so the atlas pays a bonus for it.
export const STREAK = {
  windowSeconds: 45, // max gap between discoveries to keep chaining
  maxFuelBetween: 15, // max fuel burned since the last find
  bonusPerStep: 15, // extra data per streak step past the first
};

// The trajectory preview: how far ahead the dotted line looks, and
// how many points it plots along the way.
export const TRAJECTORY = {
  seconds: 2.5,
  step: 1 / 30,
};

export const STEP = 1 / 60;
export const BEST_KEY = 'slingshot-atlas-best-data';
