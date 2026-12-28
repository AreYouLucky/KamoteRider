// How the powers look and what they are called. The signs hang in the gates, the small ones stand in the corner of the screen.
export const PERK = {
  fire: ['Fire kick', 'Kicked police explode', '#ff5a1c', 'M12 1c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 2-5 1-9z'],
  legs: ['Long legs', 'Kick from further away', '#ffc42e', 'M6 2h7v9l8 4.5c1.500 1 1.500 4.500 0 4.500H6z'],
  thunder: ['Thunder counter', 'A counter kick strikes all police near you', '#9a7bff', 'M14 1L4 14h7l-1 9L20 10h-7z'],
  nitro: ['Big nitro', 'Nitro lasts longer', '#3f9bff', 'M8 5h8v3l2 3v11H6V11l2-3zM10 1h4v3h-4z'],
  combo: ['Combo keeper', 'The combo lasts longer, a hit takes only half', '#ff5fc0', 'M7 7a5 5 0 0 1 5 5 5 5 0 1 1-5-5zm10 0a5 5 0 1 1-5 5 5 5 0 0 1 5-5zM7 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zm10 0a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z'],
  score: ['More points', 'A quarter more points', '#ffc42e', 'M12 1l3.300 7 7.700.900-5.700 5.200 1.600 7.600L12 18l-6.900 3.700 1.600-7.600L1 8.900 8.700 8z'],
  shield: ['Shield', 'Takes one hit on every stretch', '#4ad0ff', 'M12 1l9 3v7c0 6-4 10-9 12-5-2-9-6-9-12V4z'],
  fix: ['Vulcanizing', 'A whole bike now, faster repairs later', '#3ddc84', 'M9 2h6v7h7v6h-7v7H9v-7H2V9h7z'],
  ammo: ['Extra ammo', 'Weapons come sooner and last longer', '#ff8a1c', 'M5 22V9c0-3 1-5 2-7 1 2 2 4 2 7v13zM10 22V9c0-3 1-5 2-7 1 2 2 4 2 7v13zM15 22V9c0-3 1-5 2-7 1 2 2 4 2 7v13z'],
  magnet: ['Magnet', 'Everything on the road comes to you', '#ff3a4a', 'M3 2h6v10a3 3 0 0 0 6 0V2h6v10a9 9 0 0 1-18 0z'],
  spring: ['Strong springs', 'Higher jumps, and the landing blows police away', '#a6e34a', 'M12 1l7 7h-4v4H9V8H5zM5 14h14v3H5zM5 19h14v3H5z'],
};
export function perkSign(kind) { // drawn once per power
  const [name, , color, path] = PERK[kind], c = document.createElement('canvas'), W = (c.width = 320), H = (c.height = 256), x = c.getContext('2d');
  x.fillStyle = 'rgba(12,13,16,.86)'; x.fillRect(0, 0, W, H); x.strokeStyle = color; x.lineWidth = 12; x.strokeRect(6, 6, W - 12, H - 12);
  x.save(); x.translate(W / 2 - 66, 26); x.scale(5.5, 5.5); x.fillStyle = color; x.fill(new Path2D(path)); x.restore();
  x.fillStyle = '#fff'; x.textAlign = 'center'; let size = 50; do x.font = `italic 900 ${size--}px Archivo, sans-serif`; while (x.measureText(name).width > W - 34);
  x.fillText(name, W / 2, 222);
  return c;
}

// The signs after a gate: packages to carry. [name on the sign, in the gauges, icon]
export const JOB = {
  pandesal: ['Pandesal', 'M12 5c6 0 10 3 10 7 0 2-1 3-2 3.500V20H4v-4.500C3 15 2 14 2 12c0-4 4-7 10-7zM8 8l-2 4h2l2-4zm5 0l-2 4h2l2-4zm5 0l-2 4h2l1-3z', 'Bread'],
  pares: ['Hot pares', 'M2 11h20a10 10 0 0 1-6 9v2H8v-2a10 10 0 0 1-6-9zM8 1c2 3-2 4 0 8H6c-2-4 2-5 0-8zm5 0c2 3-2 4 0 8h-2c-2-4 2-5 0-8zm5 0c2 3-2 4 0 8h-2c-2-4 2-5 0-8z', 'Pares'],
  eggs: ['Balut eggs', 'M8 3c3 0 5 5 5 8.500A5 5 0 0 1 3 11.500C3 8 5 3 8 3zm9 5c2.500 0 4.500 4 4.500 7a4.500 4.500 0 0 1-9 0c0-3 2-7 4.500-7zM2 19h20v3H2z', 'Balut'],
  halo: ['Halo-halo', 'M12 1a4 4 0 0 1 4 4 4 4 0 0 1 4 5H4a4 4 0 0 1 4-5 4 4 0 0 1 4-4zM4 12h16l-3 9h-3v2h-4v-2H7z', 'Halo'],
  cake: ['Wedding cake', 'M11 1h2v3h-2zM8 5h8v5H8zM5 11h14v5H5zM2 17h20v6H2z', 'Cake'],
};
// Ways to lose the police: [name, word in the bar, colour, icon]
export const HIDEOUT = {
  market: ['Hide here', 'MARKET', '#4ad0ff', 'M1 8l3-6h16l3 6v3H1zM3 12h3v10H3zM18 12h3v10h-3zM9 14h6v8H9z'],
  jacket: ['New jacket', 'UKAY-UKAY', '#4ad0ff', 'M8 2l4 3 4-3 6 4v16h-5V11h-1v11H8V11H7v11H2V6z'],
  trucks: ['Slip through', 'LOSE THEM', '#4ad0ff', 'M1 5h8v14H1zM15 5h8v14h-8zM12 2l2.500 5H13v15h-2V7H9.500z'],
};
// Who wants a ride: [name, what they do, colour, icon]
export const MATE = {
  friend: ['Tropa', 'HITS POLICE', '#ff8a1c', 'M9 1c4 0 6 3 6 8 0 3-1 4-1 7 0 4-1 7-5 7s-5-3-5-7c0-3-1-4-1-7 0-5 2-8 6-8zM6 9l3-3 3 3-1 1-2-2-2 2z'],
  mechanic: ['Mekaniko', 'REPAIRS', '#3ddc84', 'M21 6a6 6 0 0 1-8 6l-8 9-3-3 9-8a6 6 0 0 1 7-8l-3.500 3.500 2 2L20.500 4z'],
  titaback: ['Tita', 'SCARES POLICE', '#ff5fc0', 'M2 9v6h4l7 5V4L6 9zM16 8c2 2 2 6 0 8l1.500 1.500c3-3 3-8 0-11zM19 5c4 4 4 10 0 14l1.500 1.500c5-5 5-12 0-17z'],
  lola: ['Lola', 'BRINGS FUEL', '#ffc42e', 'M9 1h6v4h-1v2l4 4v12H6V11l4-4V5H9zM9 13v6h6v-6z'],
};
// tag = the word in the coloured bar, big = the number beside the icon, if there is one
export function roadSign(name, path, color, tag, big) {
  const c = document.createElement('canvas'), W = (c.width = 320), H = (c.height = 256), x = c.getContext('2d');
  x.fillStyle = 'rgba(12,13,16,.9)'; x.fillRect(0, 0, W, H); x.fillStyle = color; x.fillRect(0, 0, W, 58); x.strokeStyle = color; x.lineWidth = 12; x.strokeRect(6, 6, W - 12, H - 12);
  const fit = (t, y, most, col) => { let size = most; do x.font = `italic 900 ${size--}px Archivo, sans-serif`; while (x.measureText(t).width > W - 34); x.fillStyle = col; x.fillText(t, W / 2, y); };
  x.textAlign = 'center'; fit(tag, 45, 42, '#0c0d10');
  x.save(); x.translate(big ? 34 : W / 2 - 50, 74); x.scale(4.1, 4.1); x.fillStyle = '#fff'; x.fill(new Path2D(path)); x.restore();
  if (big) { x.font = 'italic 900 78px Archivo, sans-serif'; x.fillStyle = '#ffc42e'; x.fillText(big, 218, 146); }
  fit(name, 228, 46, '#fff');
  return c;
}
