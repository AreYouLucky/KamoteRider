// The places along the road, their order, and how the ground there rides. Rules only, no drawing.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const START = 180; // the first red light. START and GAP must sit in the middle of 40 m street pieces
export const GAP = 960; // metres from one stretch of city to the next
export const LANDS = ['jungle', 'usa', 'sea', 'russia', 'alien', 'canyon', 'ocean', 'china', 'heaven', 'base', 'egypt', 'hell', 'highway', 'desert', 'rainbow', 'mud', 'snow', 'mountain'];
// The countries: each has its own weapon lying around and its own animal on the road
export const WORLDS = {
  usa: { name: 'USA', gun: 'shotgun', animal: 'bison' }, russia: { name: 'Russia', gun: 'katyusha', animal: 'bear' },
  china: { name: 'China', gun: 'fireworks', animal: 'panda' }, egypt: { name: 'Egypt', gun: 'staff', animal: 'camel' },
  alien: { name: 'Alien planet', gun: 'raygun', animal: 'mooncow' }, heaven: { name: 'Heaven', gun: 'halo', animal: 'angelbull' },
  hell: { name: 'Hell', gun: 'trident', animal: 'demonbull' }, rainbow: { name: 'Rainbow land', gun: 'candy', animal: 'unicorn' },
  ocean: { name: 'Open sea', gun: 'bangus', animal: 'crab' },
};
// Where a ride may start. The order of the rest stays the same.
export const STARTS = ['jungle', ...Object.keys(WORLDS)];
let turn = 0;
export const FIRST = { value: 0 }; // the same number for the shaders, which count lands along the road too
export const startIn = (land) => { turn = FIRST.value = Math.max(0, LANDS.indexOf(land)); };
export const firstLand = () => LANDS[turn];
const inside = (d) => ((d - START) % GAP + GAP) % GAP;
export const inCity = (d) => { const at = inside(d); return d < START || at <= 150 || at >= GAP - 90; };
export const landOf = (d) => LANDS[(Math.max(0, Math.floor((d - START) / GAP)) + turn) % LANDS.length];
export const zoneAt = (d) => (inCity(d) ? 'city' : landOf(d));
// 0 in the city, 1 well inside the land
export const landWeight = (d) => { if (d < START) return 0; const at = inside(d), f = clamp(Math.min((at - 140) / 70, (GAP - 80 - at) / 70), 0, 1); return f * f * (3 - 2 * f); };

// slow: top speed, grip: how quickly the bike turns. An off-road bike (off = 1 in RIDES) feels none of it.
// float: how strongly the ground pulls after a jump. look: the same danger with another face.
// guns: battleships fire at the road.
// patch: what lies on the road there. fall: what comes down from above. log: trees lie across it. roll: stone balls. twist: a twister waits.
export const GROUND = {
  jungle: { slow: 1, grip: 0.85, patch: 'puddle', every: [7, 12], log: true },
  desert: { slow: 0.93, grip: 0.8, patch: 'sand', every: [2.6, 4.6] },
  snow: { slow: 0.97, grip: 0.4, patch: 'ice', every: [2.6, 4.6] },
  mud: { slow: 0.88, grip: 0.62, patch: 'puddle', every: [2.2, 4] },
  canyon: { slow: 1, grip: 0.95, fall: 'rock' },
  usa: { twist: true },
  russia: { slow: 0.98, grip: 0.62, patch: 'ice', every: [4.5, 8] },
  china: { fall: 'cracker' },
  egypt: { slow: 0.96, grip: 0.9, patch: 'sand', every: [4, 7], roll: true },
  alien: { float: 0.5, patch: 'goo', every: [4, 7], fall: 'rock', look: 'meteor' },
  heaven: { float: 0.62, fall: 'rock', look: 'harp' },
  hell: { patch: 'lava', every: [3.4, 6], fall: 'rock', look: 'fireball' },
  rainbow: { patch: 'boost', every: [3.5, 6], roll: true, look: 'gumball' },
  ocean: { patch: 'weed', every: [5, 9], fall: 'rock', look: 'shark', guns: true },
};
