// The three connected stages of the escape, in course order: out of the farmyard, through the
// barn, across the farmhouse kitchen and out of its back door. Each names its palette, how far
// the farmer can see in it, how fast he runs and which hazard patterns the course draws from.

export const STAGES = [
  {
    id: 'farmyard',
    title: 'THE FARMYARD',
    tagline: 'RUN FOR THE BARN!',
    length: 6200,
    sight: 560,
    farmerSpeed: 398,
    throwEvery: [6.5, 9.5],
    spacing: [560, 440],
    patterns: ['fence', 'pumpkins', 'mud', 'barrow', 'laundry', 'fenceLaundry', 'hayHide', 'doubleFence', 'mudLaundry'],
    opening: ['fence', 'pumpkinPatch', 'laundry', 'hayHide', 'pumpkins'],
    palette: { sky: ['#ffd9a0', '#f39a4c', '#c9532e'], ground: '#8a4f2a', groundTop: '#b8742f', accent: '#e8b04a', shade: '#5e2f1d' },
  },
  {
    id: 'barn',
    title: 'THE BARN',
    tagline: 'STAY IN THE SHADOWS',
    length: 6000,
    sight: 450,
    farmerSpeed: 412,
    throwEvery: [5.5, 8],
    spacing: [520, 400],
    patterns: ['barrel', 'beam', 'forks', 'crateHide', 'beamForks', 'barrelBeam', 'hayHide', 'doubleBarrel', 'pumpkinPatch'],
    opening: ['beam', 'barrel', 'crateHide'],
    palette: { wall: '#5b1f1c', wallDark: '#3b1213', floor: '#7a4b22', floorTop: '#d9a64a', light: '#ffcf73', moon: '#7fb2d9', shade: '#240b0d' },
  },
  {
    id: 'kitchen',
    title: 'THE KITCHEN',
    tagline: 'MIND THE OVEN!',
    length: 6600,
    sight: 640,
    farmerSpeed: 426,
    throwEvery: [4, 6],
    spacing: [500, 380],
    patterns: ['oven', 'chopper', 'knifeRack', 'pan', 'rollingPin', 'tableHide', 'ovenRack', 'chopperPan', 'oven', 'chopper'],
    opening: ['oven', 'knifeRack', 'chopper', 'tableHide'],
    palette: { wall: '#2f6f73', wallLight: '#3f8c8c', paper: '#e2a83f', tileA: '#f2e3c4', tileB: '#2c5d63', counter: '#b5532f', shade: '#173a3d' },
  },
];

/** Where each stage starts and ends on the course, and where the back door is. */
export function stageBounds() {
  const bounds = [];
  let x = 0;
  for (const stage of STAGES) {
    bounds.push({ stage, start: x, end: x + stage.length });
    x += stage.length;
  }
  return bounds;
}

export const COURSE_LENGTH = STAGES.reduce((sum, stage) => sum + stage.length, 0);

export function stageIndexAt(x) {
  let start = 0;
  for (let index = 0; index < STAGES.length; index += 1) {
    start += STAGES[index].length;
    if (x < start) return index;
  }
  return STAGES.length - 1;
}
