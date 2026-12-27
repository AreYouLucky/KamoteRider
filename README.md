# KamoteRider

A score-based 3D motorcycle game built with three.js. Weave through golden-hour traffic for points, run a red light and survive six police waves: motorcycles, patrol cars, a chopper, tanks, buggies, missiles.

- **Play:** open `dist/index.html` in a browser (double-click). It is one file and works offline.
- **Work on it:** `npm install`, then `npm run dev` and open http://localhost:5199
- **Rebuild:** `npm run build`
- **Test the rules:** `npm test` lets five bots of different skill play 30 rounds each and prints how far they get.
- **Practise a wave:** in dev, add `?wave=4` to the address to start at the tanks (1 to 6). These rides do not count as best score.

| Keys | |
| --- | --- |
| A D or arrows | Steer |
| Space or Shift | Nitro |
| W / S | Wheelie and faster / brake |
| F or left click | Shoot |
| E | Kick |
| G | Grenade |
| T | Freeze time |
| N | Nuke |
| C | Behind the bike or rider view |
| P, M | Pause, sound |

Points: a close pass pays more the faster you go, and double on the wrong side of the road. Wheelies pay for up to 4 seconds, then need a 3 second rest.

Difficulty lives at the top of `src/sim.js`: `STAGES` (when each wave starts, speed, how many police), `COPS` (damage, driving skill, points).

Graphics: the button on the start card switches between auto, best (glow, full sharpness, for strong graphics cards) and fast. All textures and models are made by the code, so there is nothing to license. Older versions are kept in `versions/`: version 1, version 2 with the rainy night, version 3 with the rider view, version 4 with the weather, version 5 with the weapons, version 6 with ramps and maps, version 7 with the street bike, garage and menu (code in `src-v5` to `src-v7`), version 8 with the new rider and wrecks (code in `src-v8`).

Weather: `WEATHER` and `SKY` at the sky part of `src/city.js` set how each weather looks and when it comes.

Garage: `src/garage.js` holds prices (`COST`), upgrades (`PARTS`), paints and how many coins a ride earns (`earned`). What they do is in `sim.js` and `arms.js` (search `this.up`), how they look is in `models.js` (`underbone`, `kHead`, `kFoot`). Coins are saved in the browser. The menus are the `#menu` sections in `index.html`.

Rider: `src/rider.js` holds the body (made with the tools in `src/skin.js`), the poses (`pose`) and the fall (`letGo`, `tumble`). Wrecks: `src/wreck.js`. Fire and smoke: kind 3 in `src/fx.js`.

Road and maps: `roadBend` and `LANDS` in `src/arms.js` set the curves and the order of the maps; `seaPiece`, `mountainPiece` and `basePiece` in `src/city.js` build them. Ramps: `stepJump` in `src/arms.js`. The rules use a straight road, the bend is only drawn (`BEND` in `src/look.js`).

Weapons: `src/arms.js` holds the rules (`GUNS` for power and ammo, `DROPS` for how often each weapon appears), `src/action.js` draws people, debris and the nuke. On phones the gun fires at police by itself.

Files: `look.js` film colours, haze, light through leaves, `shape.js` modelling kit, `textures.js` painted surfaces, `fx.js` smoke, glow and rain, `sim.js` rules, `view.js` drawing and camera, `models.js` vehicles, `cockpit.js` handlebars, dashboard and mirrors, `city.js` street, highway and sky, `audio.js` sound, `input.js` controls, `main.js` screens and score.
