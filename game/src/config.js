// Tunables for SLINGSHOT ATLAS: one fixed view of a whole star system,
// a ship that only spends fuel while it burns, and planets whose pull
// bends every route into a slingshot.
export const VIEW = { width: 1280, height: 800 };

export const SHIP = {
  radius: 11,
  thrust: 260, // px/s^2 while a thrust key is held
  maxSpeed: 340,
  drag: 0.12, // gentle drag per second, so drift settles but never stops dead
  fuelMax: 100,
  fuelBurn: 7, // fuel per second of thrust
  fuelSalvage: 14, // fuel found with each discovery
};

export const SCAN = {
  seconds: 2.6, // hold inside a site's scan ring this long to log it
  anomalySeconds: 1.8,
  ringPad: 34, // scan ring sits this far outside the body's edge
};

export const WORLD = {
  gravity: 26000, // pull strength of a planet, scaled by its mass
  gravityRange: 260, // px beyond which a planet's pull stops mattering
  systemCount: 3,
  planetsPerSystem: 4,
  anomaliesPerSystem: 2,
  discoveriesTotal: 18,
  strandedSeconds: 6, // out of fuel and barely moving this long ends the run
  strandedSpeed: 12,
};

export const STEP = 1 / 60;
export const BEST_KEY = 'slingshot-atlas-best-data';
