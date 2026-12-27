// The places along the road, their order, and how the ground there rides. Rules only, no drawing.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const START = 180; // the first red light. START and GAP must sit in the middle of 40 m street pieces
export const GAP = 960; // metres from one stretch of city to the next
export const LANDS = ['jungle', 'desert', 'sea', 'snow', 'highway', 'canyon', 'base', 'mud', 'mountain'];
const inside = (d) => ((d - START) % GAP + GAP) % GAP;
export const inCity = (d) => { const at = inside(d); return d < START || at <= 150 || at >= GAP - 90; };
export const landOf = (d) => LANDS[Math.max(0, Math.floor((d - START) / GAP)) % LANDS.length];
export const zoneAt = (d) => (inCity(d) ? 'city' : landOf(d));
// 0 in the city, 1 well inside the land
export const landWeight = (d) => { if (d < START) return 0; const at = inside(d), f = clamp(Math.min((at - 140) / 70, (GAP - 80 - at) / 70), 0, 1); return f * f * (3 - 2 * f); };

// slow: top speed, grip: how quickly the bike turns. An off-road bike (off = 1 in RIDES) feels none of it.
// patch: what lies on the road there. fall: rocks come down. log: trees lie across it.
export const GROUND = {
  jungle: { slow: 1, grip: 0.85, patch: 'puddle', every: [7, 12], log: true },
  desert: { slow: 0.93, grip: 0.8, patch: 'sand', every: [2.6, 4.6] },
  snow: { slow: 0.97, grip: 0.4, patch: 'ice', every: [2.6, 4.6] },
  mud: { slow: 0.88, grip: 0.62, patch: 'puddle', every: [2.2, 4] },
  canyon: { slow: 1, grip: 0.95, fall: true },
};

// How much the road bends at this point: x to the right, y uphill
const TWIST = { mountain: 1.6, canyon: 1.5, snow: 1.35, jungle: 1.15, desert: 0.7 };
export function roadBend(d) {
  const start = clamp((d - 260) / 200, 0, 1), s = start * start * (3 - 2 * start), twist = 1 + ((TWIST[landOf(d)] || 1) - 1) * landWeight(d);
  return { x: s * twist * 0.00135 * Math.sin(d / 150 + 0.9 * Math.sin(d / 390)), y: s * 0.0005 * Math.sin(d / 210 + 2) };
}
