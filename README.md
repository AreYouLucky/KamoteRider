# KamoteRider

A score-based 3D motorcycle game built with three.js. Weave through golden-hour traffic for points, run a red light and survive six police waves: motorcycles, patrol cars, a chopper, tanks, buggies, missiles.

- **Play:** run `npm run build:one` and open `dist-one/index.html` in a browser (double-click). It is one file and works offline.
- **Work on it:** `npm install`, then `npm run dev` and open http://localhost:5199
- **Rebuild:** `npm run build` for the website, `npm run build:one` for the one file
- **Test the rules:** `npm test` lets five bots of different skill play 30 rounds each and prints how far they get.
- **Practise a wave:** in dev, add `?wave=4` to the address to start at the tanks (1 to 6). These rides do not count as best score.

| Keys | |
| --- | --- |
| A D or arrows | Steer |
| Space or Shift | Nitro |
| V | Fullscreen (also a button in the menu, in the settings and during the ride) |
| W / S | Wheelie and faster / brake |
| F or left click | Shoot |
| E | Kick, or a trick in the air and on the back wheel |
| G | Grenade |
| T | Freeze time |
| N | Nuke |
| C | Behind the bike or rider view |
| P, M | Pause, sound |

Points: a close pass pays more the faster you go, and double on the wrong side of the road. Wheelies pay for up to 4 seconds, then need a 3 second rest.

Difficulty lives at the top of `src/sim.js`: `STAGES` (when each wave starts, speed, how many police), `COPS` (damage, driving skill, points).

Graphics: the button on the start card switches between auto, best (glow, full sharpness, for strong graphics cards) and fast. Streets, cars, textures and most models are made by the code. From others: motorcycles from mint.gg (CC0), people from Microsoft Rocketbox (MIT), font Archivo (OFL), voices and sound effects from ElevenLabs. The credits and the licence text are in the game under How to play and must stay there.

Weather: `WEATHER` and `SKY` at the sky part of `src/city.js` set how each weather looks and when it comes.

Garage: `src/garage.js` holds prices (`COST`), upgrades (`PARTS`), paints and how many coins a ride earns (`earned`). What they do is in `sim.js` and `arms.js` (search `this.up`), how they look is in `models.js` (`underbone`, `kHead`, `kFoot`). Coins are saved in the browser. The menus are the `#menu` sections in `index.html`.

Rider: `src/rider.js` holds the body (made with the tools in `src/skin.js`), the poses (`pose`) and the fall (`letGo`, `tumble`). Wrecks: `src/wreck.js`. Fire and smoke: kind 3 in `src/fx.js`.

Road and maps: `src/road.js` lays out the bends and the order of the maps, `src/lands.js` names the worlds, `src/worlds.js` builds USA, Russia, China and Egypt, `src/dimensions.js` builds alien, heaven, hell and rainbow, `src/ocean.js` builds the open sea. Ramps: `stepJump` in `src/arms.js`.

Tricks, checkpoints, how hard it gets (`hard`) and going on after a crash: `src/stunts.js`.

Goals, a different stretch after every checkpoint, the powers in the gates and the rival: `src/legs.js` (rules, `LEGS` and `PERKS`) and `src/perks.js` (names, colours, signs). Checked by `test/legs.mjs`.

Choices on the road: `src/errands.js` packages, `src/company.js` hiding from the police and passengers, `src/weak.js` and `src/tricks.js` the weak spot of every boss. Signs and names for them are in `src/perks.js`. Bets with game coins: `src/bets.js`. Each has its own test in `test/`.

Upload to Vercel: use this whole folder (Vercel finds Vite by itself and serves `dist`), or only the `dist` folder. `.vercelignore` keeps the raw models and recordings out.

Weapons: `src/arms.js` holds the rules (`GUNS` for power and ammo, `DROPS` for how often each weapon appears), `src/action.js` draws people, debris and the nuke. On phones the gun fires at police by itself.

Trouble: `src/trouble.js` holds the roadblocks, gang, riot, SWAT van, twister, angry jeepney and Kamote mode, `src/props.js` their models (see them in `test/props.html`). Bosses: `src/extra.js`.

Sound: `src/audio.js` plays everything, `src/voice.js` holds the spoken lines and tita's phone call. Spoken lines are in `voices/set6`, effects in `voices/set3`; `node voices/cut.mjs <scratch folder>` (with the dev server running) cuts them into `src/clips.js`.

Speed: what costs time on a phone is the number of draw calls, so things are grouped. `src/street.js` draws all road pieces of one kind at once, lamps are part of the mesh they sit on (`Shape.build`), and `twin` / `many` in `shape.js` give each way of drawing its own material (one material shared by single, repeated and boned meshes makes three.js work out its program again at every switch). Culling knows about the bends (`look.js`). Sparks and smoke live in one block of numbers (`Bits` in `view.js`). Models are packed with `tools/numbers.js` and read back in `src/real.js`; `slim` keeps finished shapes at 28 bytes a corner. Speed look: `Wind` in `fx.js` and the blur in `blur.js`, both set near the end of `render` in `view.js`.

Files: `look.js` film colours, haze, light through leaves, `shape.js` modelling kit, `textures.js` painted surfaces, `fx.js` smoke, glow and rain, `sim.js` rules, `view.js` drawing and camera, `models.js` vehicles, `cockpit.js` handlebars, dashboard and mirrors, `city.js` street, highway and sky, `audio.js` sound, `input.js` controls, `main.js` screens and score.

Leaderboard: run `supabase/leaderboard.sql` once in the SQL editor of the Supabase project. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`; in Vercel set the same two under Environment Variables and deploy again after a change. `src/online.js` reads them. Never put a secret key in the game. Rows can be removed in the table `kamote_scores`.

Music: `src/tune.js` fades between chase, hot (many police) and boss; `LOUD` and `mood` set how loud and when. The tracks are in `voices/music`, and `node voices/music.mjs <scratch folder>` turns them into `src/music.js`.

## Two builds

- `npm run build` makes the website in `dist/`. The menu comes first, the models are a file of their own, and voices and music follow in the background.
- `npm run build:one` puts everything into one file, `dist-one/index.html`, which opens with a double-click.

## Speed and difficulty

**The first ride and what opens later** are in src/learn.js: `STEPS` (steering, kicking, nitro, one at a time, in the line at the top) and `OPEN` (after how many checkpoints, counted over all rides, deliveries, hiding places, passengers and bets open). Players with progress from before keep everything. How to play has a button for the lesson. `node test/learn.mjs` checks it.

**A calm start.** After the red light the police only ask: they ride alongside with a HINTO sign for `ASK` seconds (src/sim.js). Then, or after an attack by the rider, they kick. The later waves are in `STAGES`. `node test/pace.mjs` checks this and how many weapons and power-ups lie on the road.

**No stops during a ride.** `ready()` in src/view.js draws everything once behind the loading screen, in the same way as the ride will (with glow and shadows). The glow only changes between rides, and a model that cannot be drawn is left out and reported in the console.

- `src/view.js`, `LEVELS`: seven steps from light to everything on. The loading screen measures the device and picks one. During a ride it only goes down, between rides it may go up again.
- `src/sim.js`, `NITRO` and `CRUISE`: how much nitro there is and how fast the bike rides without it.
- `src/drive.js`: how long a tank lasts, how often fuel cans come, and how fast a skid in a bend turns into a fall. `test/drive.mjs` checks that both are announced in time and can be avoided.
- `node test/bot.mjs careless` and `node test/bot.mjs careful` compare a wild rider with a good one.
