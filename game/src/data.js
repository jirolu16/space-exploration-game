// The atlas itself: three star systems, four planets and two anomalies
// in each, eighteen places worth reaching and eighteen secrets worth
// logging. Every name, colour and secret here is invented for this game.
export const SYSTEMS = [
  {
    name: 'AURELIA',
    star: 'amber dwarf',
    starColor: '#ffb347',
    blurb: 'A warm old star. Its planets keep their secrets close.',
    planets: [
      { name: 'Vess', kind: 'glass desert', color: '#e8c07a', radius: 34, mass: 1.0, data: 120, secret: 'A river of liquid glass runs beneath the crust of Vess, still warm.' },
      { name: 'Mirell', kind: 'shallow ocean', color: '#4db8d8', radius: 42, mass: 1.3, data: 150, secret: 'Mirell’s seas are ankle-deep everywhere, and something swims in them.' },
      { name: 'Keth', kind: 'rust dunes', color: '#c96a3b', radius: 30, mass: 0.8, data: 110, secret: 'Keth’s dunes sing at dusk. The sand is hollow underneath.' },
      { name: 'Ostryn', kind: 'ice shelf', color: '#bfe8f2', radius: 38, mass: 1.1, data: 140, secret: 'Ostryn’s ice is a single frozen wave, a kilometre tall, caught mid-crash.' },
    ],
    anomalies: [
      { name: 'Ark K-7', kind: 'derelict ark', color: '#d8d8e8', data: 200, secret: 'Ark K-7 left no crew log. Its greenhouse is still growing.' },
      { name: 'Whisper Signal', kind: 'signal source', color: '#c9a7ff', data: 180, secret: 'The Whisper Signal counts down from a number nobody set.' },
    ],
  },
  {
    name: 'BOREAL',
    star: 'blue-white giant',
    starColor: '#9fd0ff',
    blurb: 'A fierce young star. Its worlds are loud, hot, or frozen solid.',
    planets: [
      { name: 'Talv', kind: 'frozen steppe', color: '#dfeef7', radius: 36, mass: 1.0, data: 130, secret: 'Talv’s snow never melts, even under its noon sun.' },
      { name: 'Rurik', kind: 'volcanic', color: '#e8542f', radius: 32, mass: 0.9, data: 160, secret: 'Rurik erupts on a strict timetable, once every eleven hours.' },
      { name: 'Sable', kind: 'ringed giant', color: '#d8b98a', radius: 58, mass: 2.2, data: 190, secret: 'Sable’s rings are made of frozen letters in a dead alphabet.' },
      { name: 'Fenna', kind: 'jungle canopy', color: '#5fbf6a', radius: 40, mass: 1.2, data: 150, secret: 'Fenna’s canopy hides a city that grows its own streets.' },
    ],
    anomalies: [
      { name: 'Frozen Relay', kind: 'dead relay', color: '#a8d8e8', data: 210, secret: 'The Frozen Relay still answers pings, a second too late.' },
      { name: 'Ghost Freighter', kind: 'ghost ship', color: '#8fa8c8', data: 220, secret: 'The Ghost Freighter’s cargo bay is full of unopened letters home.' },
    ],
  },
  {
    name: 'CALYX',
    star: 'violet ember',
    starColor: '#c9a7ff',
    blurb: 'A dim violet star at the edge of the charts. Nothing here is ordinary.',
    planets: [
      { name: 'Ivo', kind: 'crystal fields', color: '#b48ce8', radius: 34, mass: 1.0, data: 170, secret: 'Ivo’s crystals hum one note each, together a chord no one wrote.' },
      { name: 'Nara', kind: 'storm world', color: '#e8e878', radius: 44, mass: 1.4, data: 180, secret: 'Nara’s great storm has an eye shaped exactly like a keyhole.' },
      { name: 'Pell', kind: 'barren rock', color: '#9a938a', radius: 28, mass: 0.7, data: 120, secret: 'Pell is barren, except for one door, standing alone in the dust.' },
      { name: 'Umbra', kind: 'dark side', color: '#5a5a78', radius: 36, mass: 1.0, data: 160, secret: 'Umbra never turns. Its night side keeps a lighthouse burning.' },
    ],
    anomalies: [
      { name: 'Silent Monolith', kind: 'monolith', color: '#e8e8f2', data: 240, secret: 'The Silent Monolith is warm to the touch, and it is listening.' },
      { name: 'Echo Buoy', kind: 'echo buoy', color: '#ffd28a', data: 200, secret: 'The Echo Buoy repeats your own transmissions back, a day late.' },
    ],
  },
];

/** Fixed layout slots so every system reads as a map, not a scatter. */
export const PLANET_SLOTS = [
  { x: 300, y: 250 },
  { x: 900, y: 220 },
  { x: 340, y: 600 },
  { x: 940, y: 610 },
];
export const ANOMALY_SLOTS = [
  { x: 640, y: 150 },
  { x: 640, y: 660 },
];
export const STAR_POS = { x: 640, y: 400 };
export const SHIP_START = { x: 640, y: 400 };
