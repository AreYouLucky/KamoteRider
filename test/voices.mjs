// Every line that can be said has a recording, and no recording lies around unused
import { readFileSync } from 'node:fs';
import { SPOKEN } from '../src/voice.js';
import { CLIPS } from '../src/clips.js';
const said = new Set(Object.values(SPOKEN).flatMap((l) => l.slice(2))), code = readFileSync(new URL('../src/audio.js', import.meta.url), 'utf8');
const none = [...said].filter((t) => !CLIPS[t]), idle = Object.keys(CLIPS).filter((k) => k[0] !== '#' && !said.has(k) && !code.includes(`'${k}'`));
if (none.length || idle.length) { console.log('no recording:', none, 'never used:', idle); process.exit(1); }
// A shout of pain never cuts off or covers somebody who is talking; the blow itself is still heard
import { Sound } from '../src/audio.js';
const s = new Sound(), heard = []; s.ctx = { currentTime: 1 }; s.clips.set('Ughhh!', { duration: 0.5 });
s.play = (name) => { heard.push(name); return { stop() { heard.push('cut'); } }; };
s.saying = { source: {}, from: 0.5, dur: 2 }; s.shout('Ughhh!'); s.play('thud');
if (heard.join() !== 'thud') { console.log('a shout over a spoken line:', heard); process.exit(1); }
s.ctx.currentTime = 3; s.shout('Ughhh!');
if (heard.at(-1) !== 'Ughhh!') { console.log('no shout after the line is over'); process.exit(1); }
console.log('voices OK,', said.size, 'lines');
