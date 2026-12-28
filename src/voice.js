// What people say: a Filipino speaker (made with ElevenLabs) and one small line of text at the bottom.
// who, how often (1 = every time), and the lines. Shouts of pain have no text: see audio.js.
const LINES = {
  start: ['me', 1, 'Bahala na si Batman!'],
  near: ['me', 0.3, 'Muntik na \'yon! My heart!', "Kuya, 'yung side mirror mo, bye-bye!", 'Busina naman diyan, boss!'],
  down: ['me', 0.35, 'Oh, keep the change!', 'Pahinga ka muna, Sir! Good night!', 'Next, please!'],
  steal: ['me', 1, 'Pahiram muna, ha! Thank you po!'],
  boss: ['me', 1, "Boss? Sino'ng boss?! Ang laki!"],
  bossdown: ['me', 1, 'Oh, keep the change!', 'Next, please!'],
  low: ['me', 1, 'Mommy! Nanay ko po!'],
  fast: ['me', 1, 'No brakes! Wala akong preno!'],
  excuse: ['me', 1, "Hindi ako 'to! Kakambal ko 'to!", 'Sir, may exam po ako! Math pa!', "Sir, it's not me! It's the motor!"],
  opo: ['me', 1, 'Tita, nasa library po ako! Shhh!', 'Hello? Tita? Choppy ka! Krrrk! Choppy!'],
  superman: ['me', 0.8, "I'm Superman! Lipaaad!"],
  nohands: ['me', 0.8, 'Look, Ma! No hands!'],
  handstand: ['me', 0.8, 'Baligtad ang mundo! Wooh, nahihilo ako!'],
  stand: ['me', 0.8, 'Statue of Liberty! Pero pogi!'],
  cancan: ['me', 0.8, 'Sayaw muna, mga besh!'],
  badland: ['me', 1, 'Aray ko! My likod! My beautiful likod!', 'Hoy! Who turned on the gravity?!'],
  gate: ['me', 0.7, 'Checkpoint, baby! Tuloy ang ligaya!'],
  gatefast: ['me', 0.7, 'Ang bilis ko! Did you see that?!'],
  gateclean: ['me', 0.7, 'No scratch! Still pogi!'],
  goback: ['me', 1, "I'm alive! Isa pa! Isa pa!", "Hindi pa tapos 'to! Promise!"],
  usa: ['me', 1, 'Wow, America! Nasaan ang Jollibee?!'],
  russia: ['me', 1, 'Ang l-l-lamig! Naka-tsinelas lang ako!'],
  china: ['me', 1, 'Hello, China! Pasalubong please!'],
  egypt: ['me', 1, 'Egypt... ang init... halo-halo, please...'],
  alien: ['me', 1, "Hala! Nasa ibang planeta na tayo! Do you speak Tagalog?"],
  heaven: ['me', 1, "Teka, langit na ba 'to? Patay na ba ako?!"],
  hell: ['me', 1, "Ang init! Parang EDSA pag tanghali!"],
  rainbow: ['me', 1, "Wow, rainbow road! Bawal ang sad dito!"],
  ocean: ['me', 1, "Dagat na 'to ah! May pating! Hindi ako marunong lumangoy!"],
  bear: ['me', 1, 'Bear! Bear! Totoong bear!'],
  panda: ['me', 1, 'Aww, panda! So cute! Tabi!'],
  camel: ['me', 1, 'Camel?! Bakit may camel?!'],
  stage: ['police', 1, 'Stop! Stop in the name of... basta, stop!', "Pulis 'to! You cannot escape!", 'Attention, all units! May kamote, naka-motor!', "Hinto! Don't you try me, ha!"],
  pull: ['police', 1, 'Stop! Stop in the name of... basta, stop!', "Pulis 'to! You cannot escape!"],
  signal: ['police', 0.6, "Hinto! Don't you try me, ha!", 'Stop! Stop in the name of... basta, stop!', "Hinto! Last warning na 'yan! Last na talaga!"],
  bare: ['police', 1, 'No helmet! No license! No brain!'],
  chopper: ['police', 1, "Chopper! Sundan mo 'yan!"],
  star: ['police', 0.6, "Backup! Backup! Bilisan n'yo!", "All units! Hulihin 'yan!"],
  windup: ['police', 0.4, "Hinto! Last warning na 'yan! Last na talaga!", "Hinto! Don't you try me, ha!"],
  copdown: ['police', 0.25, 'Man down! Man down! Tawag ng ambulansya!', "Bagong motor 'yon! Hulugan pa 'yon!"],
  roadblock: ['police', 1, "Harangan n'yo! Block him! Block him!"],
  bust: ['police', 1, 'Baba! Dapa! Hands up!'],
  busted: ['police', 1, "Huli ka, balbon! You're finished!"],
  circus: ['police', 0.6, "Ano 'yan, circus?!", 'Bumaba ka diyan! That is illegal!'],
  slipped: ['police', 0.5, 'Lumusot na naman! Follow that kamote!'],
  harder: ['police', 1, 'Ubos na... ang pasensya... KO!'],
  hardest: ['police', 1, "Release everything. Pati 'yung tangke."],
  abroad: ['police', 1, 'Nasa ibang bansa na siya?! How?! Paano?!'],
  back: ['police', 1, 'Buhay pa siya?! Impossible!'],
  gobas: ['tita', 1, 'Gobas ka na naman...'],
  again: ['tita', 1, "Hoy! Don't you hang up on me!"],
  call: ['tita', 1, 'I saw you on Facebook! Nakatayo ka sa motor!', 'You are not Superman! Bumaba ka riyan!', "Sino'ng magbabayad niyan?! Me?! Ako?!", 'Three hours na! Nasaan ang suka ko?!', "Kapag nahuli ka, don't call me! Don't call me!", 'Ang pinsan mo, nurse na sa Canada! Ikaw, ano ka?!', "Motor ng tito mo 'yan! Lagot ka!", 'Nasunog na ang sinaing! Because of you!', 'Pag-uwi mo, humanda ka sa akin.'],
  callabroad: ['tita', 1, 'Bakit nasa abroad ka?! May pasok ka bukas!', 'Pasalubong ko, ha, chocolate. Pero humanda ka pa rin!'],
  // Errands, hiding, passengers, bosses and bets
  jobsafe: ['me', 0.9, 'Pandesal delivery! Easy lang!'],
  jobcake: ['me', 1, 'Wedding cake?! Sa motor?! Sige, laban!'],
  delivered: ['me', 1, "Delivery! Five stars please, ma'am!"],
  ruined: ['me', 1, 'Hala... yung cake... naging pancake!'],
  escaped: ['me', 1, 'Nawala sila! Ninja kamote!'],
  jacket: ['me', 1, "Bagong jacket, bagong tao! Hindi ako 'yon!"],
  betwon: ['me', 1, 'Panalo! Doble ang barya!'],
  betlost: ['me', 1, "Ay, talo... pang-ulam ko pa naman 'yon..."],
  lost: ['police', 1, "Nasaan na?! Nasaan na siya?! Hanapin n'yo!"],
  fooled: ['police', 1, "Sir, iba po ang jacket... hindi yata siya 'yon..."],
  on_friend: ['friend', 1, 'Angkas, pre! Bilisan mo!'],
  do_friend: ['friend', 0.5, 'Tsinelas attack! Hiyaaa!'],
  off_friend: ['friend', 1, 'Dito na lang ako! Ayoko na!'],
  on_mechanic: ['mechanic', 1, 'Sige, takbo lang. Ako bahala sa makina.'],
  do_mechanic: ['mechanic', 0.7, "Konting pukpok lang 'yan..."],
  on_titaback: ['titaback', 1, 'Ihatid mo ako sa palengke! Dahan-dahan!'],
  do_titaback: ['titaback', 0.7, "Hoy! Pamangkin ko 'yan! Layuan n'yo!"],
  on_lola: ['lola', 1, 'Apo, may baon akong gasolina!'],
  do_lola: ['lola', 0.7, 'Wooo! Bilisan mo pa, apo!'],
};
export const SPOKEN = LINES;
const ABROAD = new Set(['usa', 'russia', 'china', 'egypt', 'alien', 'heaven', 'hell', 'rainbow', 'ocean']);
// Not set off by an event of the same name
const OWN = new Set(['start', 'fast', 'excuse', 'opo', 'bare', 'chopper', 'copdown', 'bust', 'down', 'low', 'gobas', 'again', 'call', 'callabroad', 'gate', 'goback', 'ruined', 'jacket', 'lost', 'fooled']);
const CALLS = new Set(['gobas', 'again', 'call', 'callabroad']);
const any = (list) => list[Math.floor(Math.random() * list.length)];
const WHO = { me: 'Kamote', police: 'Pulis', tita: 'Tita', friend: 'Tropa', mechanic: 'Mekaniko', titaback: 'Tita', lola: 'Lola' };

export class Voice {
  constructor(root, sound) {
    this.root = root; this.sound = sound; this.on = true;
    this.bag = {}; this.rides = 0; this.reset();
  }
  reset() { this.rest = 0; this.left = 0; this.callIn = 40 + Math.random() * 15; this.call = null; this.next = null; this.fastT = 0; this.wasLow = this.wasBust = false; this.topic = 'call'; this.met = null; this.zone = ''; }
  // Every ride opens with tita on the phone, the first one always with the same words
  begin() { this.reset(); if (!this.on) return; this.topic = this.rides++ ? 'call' : 'gobas'; this.ring(true); }
  ring(opening) { this.call = { t: 0, rings: 0, opening }; this.show('tita ringing', 'Tita', [document.createTextNode('is calling')]); }
  // An answer to what was just said
  then(key, wait = 0.25) { this.next = { key, wait }; }
  // Never the same line twice in a row: all of them come round first
  line(key) {
    const all = LINES[key].slice(2), bag = (this.bag[key] ||= []);
    if (!bag.length) bag.push(...all.sort(() => Math.random() - 0.5));
    if (bag[0] === this.said && all.length > 1) { if (bag.length === 1) bag.push(any(all.filter((t) => t !== this.said))); bag.push(bag.shift()); }
    return (this.said = bag.shift());
  }
  say(key) {
    const [who, often] = LINES[key], must = often === 1;
    if (!this.on || (this.call && !CALLS.has(key) && key !== 'busted') || (!must && (this.rest > 0 || Math.random() > often))) return false;
    if (must && this.left > 0.5 && key !== 'busted' && !CALLS.has(key)) return false; // let the other one finish
    const text = this.line(key);
    if (!this.sound.muted && !this.sound.has(text)) return false; // still on its way
    this.left = 1 + text.length * 0.05; this.rest = this.left + 4 + Math.random() * 4;
    // Each word lights up as it is spoken: long words take longer
    const words = text.split(' '), all = words.reduce((a, w) => a + w.length + 1, 0); let sum = 0;
    this.words = words.map((w) => { const el = Object.assign(document.createElement('b'), { textContent: w }), at = sum / all; sum += w.length + 1; return { el, at }; });
    this.show(who, WHO[who], this.words.flatMap(({ el }, i) => (i ? [' ', el] : [el])));
    this.synced = this.heard = false;
    this.light(1);
    if (this.sound.muted) return true;
    this.sound.speak(text, who);
    this.synced = !!this.sound.saying && this.sound.ctx.state === 'running';
    if (this.synced) this.light(0);
    return true;
  }
  show(kind, name, kids) { this.root.className = `on ${kind}`; this.root.replaceChildren(Object.assign(document.createElement('small'), { textContent: name }), ...kids); }
  light(said) { for (const { el, at } of this.words) el.className = said > at ? 'said' : ''; }
  hear(e) {
    if (e.type === 'over') { this.hangUp(); if (e.why === 'busted') this.say('busted'); }
    else if (e.type === 'stage') { if (this.say(e.stage === 1 ? 'pull' : e.stage === 3 ? 'chopper' : e.stage === 2 && !this.helmet ? 'bare' : 'stage') && e.stage !== 3) this.then('excuse'); }
    else if (e.type === 'serious') this.say('harder');
    else if (e.type === 'boom' && e.cop) this.say(Math.random() < 0.5 ? 'down' : 'copdown');
    else if (e.type === 'trouble') { if (e.kind === 'roadblock') this.say('roadblock'); }
    else if (e.type === 'trick') { if (this.say(e.kind) && Math.random() < 0.5) this.then('circus'); }
    else if (e.type === 'land') { if (e.bad) this.say('badland'); }
    else if (e.type === 'gate') { if (e.n === 8) this.say('hardest'); else if (this.say(e.fast ? 'gatefast' : e.clean ? 'gateclean' : 'gate')) this.then('slipped'); }
    else if (e.type === 'goback') { if (this.say('goback')) this.then('back'); }
    else if (e.type === 'boxin') this.say('windup');
    else if (e.type === 'job') { if (e.kind === 'cake') this.say('jobcake'); else if (e.kind === 'pandesal') this.say('jobsafe'); }
    else if (e.type === 'ruined') { if (e.kind === 'cake') this.say('ruined'); }
    else if (e.type === 'escape') { if (this.say(e.how === 'jacket' ? 'jacket' : 'escaped')) this.then(e.how === 'jacket' ? 'fooled' : 'lost'); }
    else if (e.type === 'ride_on') this.say(`on_${e.kind}`);
    else if (e.type === 'ride_do') this.say(`do_${e.kind}`);
    else if (e.type === 'ride_off') { if (e.kind === 'friend' && e.scared) this.say('off_friend'); }
    else if (LINES[e.type] && !OWN.has(e.type)) this.say(e.type);
  }
  // A quiet moment, so that a phone call does not get in the way
  calm(sim) {
    const p = sim.p;
    return sim.stage && !sim.boss && !sim.twister && !sim.frozen && p.bust < 0.02 && p.armor > 40 && !(p.mad > 0) && !p.y && !sim.strikes.some((s) => s.kind !== 'bullet' || s.t < 1)
      && !sim.cops.some((c) => c.state === 'windup' || c.state === 'ram' || c.state === 'front') && !sim.things.some((o) => o.block && o.d > p.d && o.d < p.d + 130);
  }
  // Tita rings first. She only gets through when nothing is going on.
  phone(dt, sim) {
    const c = this.call;
    if (!c) {
      if ((this.callIn -= dt) > 0 || this.left > 0 || !this.calm(sim)) return;
      this.ring();
      return;
    }
    if (c.talking) {
      if (this.left > 0) return;
      this.call = null; this.callIn = 55 + Math.random() * 35; this.topic = 'call';
      this.sound.tone(480, 480, 0.12, 0.08, 'sine'); this.sound.tone(480, 480, 0.12, 0.08, 'sine', 0.22);
      if (c.opening) this.then('start', 0.4);
      else if (this.say('opo') && this.said.startsWith('Hello?')) { this.callIn = 7; this.topic = 'again'; } // hanging up on her is a mistake
      return;
    }
    c.t += dt;
    if (!c.opening && (sim.boss || sim.twister || sim.p.bust > 0.3 || sim.p.armor < 24)) { this.hangUp(); this.callIn = 14; return; } // she rings through small trouble
    if (c.rings < (c.opening ? 1 : 2) && c.t > c.rings * 1.35) { c.rings++; c.ring = this.sound.play('ring', 0.5, { phone: true }); }
    if (c.t > (c.opening ? 1.25 : 2.7)) { c.talking = true; this.say(this.topic === 'call' && ABROAD.has(sim.zone) && Math.random() < 0.7 ? 'callabroad' : this.topic); }
  }
  // Where the rider is now: a word on arriving in another country, and one on the first big animal in the way
  look(sim) {
    const z = sim.zone, p = sim.p;
    if (z !== this.zone && !this.call && this.left <= 0) { this.zone = z; this.met = null; if (ABROAD.has(z) && sim.time > 6 && this.say(z) && Math.random() < 0.6 && sim.stage) this.then('abroad'); }
    if (!this.met && ABROAD.has(z)) { const a = sim.traffic.find((t) => (t.kind === 'bear' || t.kind === 'panda' || t.kind === 'camel') && !t.wrecked && t.d > p.d + 15 && t.d < p.d + 75); if (a && this.left <= 0 && this.say(a.kind)) this.met = a.kind; }
  }
  hangUp() { if (!this.call) return; try { this.call.ring?.stop(); } catch { /* rung out */ } if (this.call.talking) this.sound.hush(); this.call = null; this.callIn = 40; this.left = 0; this.root.className = ''; }
  update(dt, sim, view, playing) {
    if (playing) {
      const p = sim.p, low = p.armor < 24 && !sim.ride.stolen, bust = p.bust > 0.4;
      this.rest -= dt;
      if (low && !this.wasLow) this.say('low');
      if (bust && !this.wasBust) this.say('bust');
      if (!low) this.wasLow = p.armor < 45 && this.wasLow; else this.wasLow = true;
      this.wasBust = bust || (this.wasBust && p.bust > 0.02);
      this.fastT = p.boosting && p.v > 50 ? this.fastT + dt : Math.min(0, this.fastT + dt);
      if (this.fastT > 1.2 && this.say('fast')) this.fastT = -60;
      if (this.next && this.left <= 0 && (this.next.wait -= dt) <= 0) { const k = this.next.key; this.next = null; this.say(k); }
      if (this.on) { this.look(sim); this.phone(dt, sim); }
    }
    if (this.left <= 0) return;
    const now = this.synced && this.sound.spoken(); // the text stays exactly as long as the voice
    if (now) { this.light(now.said + 0.02); this.heard = true; this.left = now.left + 0.45; } else if (this.synced && this.heard) { this.light(1); this.heard = this.synced = false; this.left = Math.min(this.left, 0.45); }
    if ((this.left -= dt) <= 0) this.root.className = '';
  }
  quiet() { this.hangUp(); this.reset(); this.heard = false; this.root.className = ''; this.sound.hush(); }
}
