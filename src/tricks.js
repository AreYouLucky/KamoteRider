// The weak spot of every boss. No drawing.
// text = the goal at the top of the screen. part = how much of the boss one success takes
export const TRICK = {
  bigtruck: { text: 'Kick the barrels back', part: 0.17 },
  mecha: { text: 'Kick police into the robot', part: 0.34 },
  bigjeep: { text: 'Lure it over the weak bridge', part: 0.5, trap: 'bridge' },
  dozer: { text: 'Lure it into the mud pit', part: 0.5, trap: 'pit' },
  gunship: { text: 'Ride into the fireworks', part: 0.5, trap: 'rockets' },
};
