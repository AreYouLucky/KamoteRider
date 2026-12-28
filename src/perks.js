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
