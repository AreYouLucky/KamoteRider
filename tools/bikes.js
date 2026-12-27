// Measured from the downloaded models, in their own units, front to -z, wheels standing on y = 0.
// f, r = front and rear wheel [z, y of the axle, radius, half width]. size = metres per unit. tail, head = lamps.
export const RAW = {
  moto: { file: 'red-commuter-motorcycle', size: 1.03, f: [-0.644, 0.308, 0.31, 0.062], r: [0.637, 0.308, 0.31, 0.062], mask: 'red' },
  scooter: { file: 'mint-green-retro-scooter', size: 0.98, f: [-0.706, 0.236, 0.239, 0.06], r: [0.603, 0.236, 0.239, 0.06], mask: 'mint' },
  dirt: { file: 'dirt-bike', size: 1.02, f: [-0.625, 0.343, 0.346, 0.06], r: [0.644, 0.347, 0.325, 0.06], mask: 'orange' },
  cafe: { file: 'cafe-racer-motorcycle', size: 1.08, down: 0.022, f: [-0.64, 0.325, 0.328, 0.058], r: [0.634, 0.323, 0.326, 0.058], mask: 'green', cut: (x, y, z) => y < 0.2 && z > 0.06 && z < 0.32 },
  electric: { file: 'electric-motorcycle', size: 0.87, f: [-0.637, 0.378, 0.381, 0.145], r: [0.58, 0.398, 0.401, 0.145], mask: 'white' },
  cruiser: { file: 'black-cruiser-motorcycle', size: 1.18, f: [-0.666, 0.29, 0.293, 0.06], r: [0.678, 0.292, 0.295, 0.085], mask: 'tank' },
  rally: { file: 'adventure-touring-motorcycle', size: 1.12, f: [-0.678, 0.29, 0.292, 0.06], r: [0.56, 0.268, 0.271, 0.065], mask: 'grey' },
  naked: { file: 'naked-street-motorcycle', size: 1.08, f: [-0.653, 0.32, 0.31, 0.075], r: [0.653, 0.303, 0.306, 0.108], mask: 'dark' },
  super: { file: 'sport-motorcycle', size: 1.07, f: [-0.6375, 0.331, 0.334, 0.08], r: [0.634, 0.331, 0.334, 0.105], mask: 'blue' },
  police: { file: 'police-motorcycle', size: 1.12, f: [-0.66, 0.3, 0.3, 0.065], r: [0.63, 0.295, 0.29, 0.075], mask: '' },
};
