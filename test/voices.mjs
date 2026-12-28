// Every line that can be said has a recording, and no recording lies around unused
import { readFileSync } from 'node:fs';
import { SPOKEN } from '../src/voice.js';
import { CLIPS } from '../src/clips.js';
const said = new Set(Object.values(SPOKEN).flatMap((l) => l.slice(2))), code = readFileSync(new URL('../src/audio.js', import.meta.url), 'utf8');
const none = [...said].filter((t) => !CLIPS[t]), idle = Object.keys(CLIPS).filter((k) => k[0] !== '#' && !said.has(k) && !code.includes(`'${k}'`));
if (none.length || idle.length) { console.log('no recording:', none, 'never used:', idle); process.exit(1); }
console.log('voices OK,', said.size, 'lines');
