// Every hazard, hiding place and pickup the course is built from: its size, the move that beats
// it (jump, duck, hide or timing), how it moves or cycles, and the box that hurts at a given moment.
// Boxes are in course x and in height above the floor (y0 at the bottom, y1 at the top).

export const MOVE_JUMP = 'jump';
export const MOVE_DUCK = 'duck';
export const MOVE_TIME = 'time';
export const MOVE_HIDE = 'hide';
export const MOVE_SLOW = 'slow';

const CEILING = 420;

export const HAZARDS = {
  fence: { w: 96, move: MOVE_JUMP, low: 74 },
  pumpkins: { w: 118, move: MOVE_JUMP, low: 60 },
  barrow: { w: 136, move: MOVE_JUMP, low: 72 },
  mud: { w: 230, move: MOVE_SLOW },
  laundry: { w: 170, move: MOVE_DUCK, high: 82 },
  barrel: { w: 72, move: MOVE_JUMP, low: 70, roll: -240 },
  beam: { w: 112, move: MOVE_DUCK, high: 80 },
  forks: { w: 104, move: MOVE_JUMP, low: 54 },
  knifeRack: { w: 124, move: MOVE_DUCK, high: 80 },
  pan: { w: 96, move: MOVE_JUMP, low: 40 },
  rollingPin: { w: 100, move: MOVE_JUMP, low: 38, roll: -270 },
  oven: { w: 210, move: MOVE_TIME, period: 2.9 },
  chopper: { w: 92, move: MOVE_TIME, period: 2.25 },
  hay: { w: 156, move: MOVE_HIDE },
  crate: { w: 150, move: MOVE_HIDE },
  table: { w: 200, move: MOVE_HIDE },
  // A marked pumpkin patch: Gus squats among the pumpkins as one more. Unlike a hiding place it
  // works in plain sight, but only while he keeps still under the farmer's stare.
  patch: { w: 176, move: MOVE_HIDE, disguise: true },
};

export function isHideSpot(entity) {
  return HAZARDS[entity.kind]?.move === MOVE_HIDE;
}

export function isDisguiseSpot(entity) {
  return Boolean(HAZARDS[entity.kind]?.disguise);
}

/** 0 closed, rising to 1 while the oven door rattles, then the blast; returns { stage, k }. */
export function ovenPhase(entity, time) {
  const t = (time + entity.offset) % HAZARDS.oven.period;
  if (t < 1.6) return { stage: 'closed', k: t / 1.6 };
  if (t < 2.15) return { stage: 'rattle', k: (t - 1.6) / 0.55 };
  return { stage: 'blast', k: (t - 2.15) / 0.75 };
}

/** How far the carving knife has come down: 0 raised high, 1 buried in the board. */
export function chopperDrop(entity, time) {
  const t = (time + entity.offset) % HAZARDS.chopper.period;
  if (t < 1.1) return { drop: 0, shake: 0 };
  if (t < 1.5) return { drop: 0.04 * Math.sin(t * 90), shake: (t - 1.1) / 0.4 };
  if (t < 1.6) return { drop: (t - 1.5) / 0.1, shake: 0 };
  if (t < 2.0) return { drop: 1, shake: 0 };
  return { drop: 1 - (t - 2.0) / 0.25, shake: 0 };
}

/** The box that hurts the turkey right now, or null when this thing cannot hurt it. */
export function hazardBox(entity, time) {
  const spec = HAZARDS[entity.kind];
  if (!spec) return null;
  const x = entity.x;
  if (spec.low) return { x0: x + 10, x1: x + spec.w - 10, y0: 0, y1: spec.low };
  if (spec.high) return { x0: x + 8, x1: x + spec.w - 8, y0: spec.high, y1: CEILING };
  if (entity.kind === 'oven') {
    const phase = ovenPhase(entity, time);
    if (phase.stage !== 'blast' || phase.k > 0.92) return null;
    return { x0: x - 10, x1: x + spec.w + 30, y0: 0, y1: 88 };
  }
  if (entity.kind === 'chopper') {
    return chopperDrop(entity, time).drop > 0.55 ? { x0: x + 14, x1: x + spec.w - 14, y0: 0, y1: CEILING } : null;
  }
  return null;
}

/** Rolling things roll toward the turkey once it is close enough to see them. */
export function advanceHazard(entity, dt, turkeyX) {
  const spec = HAZARDS[entity.kind];
  if (spec?.roll && entity.x - turkeyX < 900) {
    entity.x += spec.roll * dt;
    entity.spin += (spec.roll * dt) / 36;
  }
}

export function makeEntity(kind, x, extra = {}) {
  return { kind, x, w: HAZARDS[kind]?.w ?? 0, offset: 0, spin: 0, hit: false, passed: false, used: false, hint: null, ...extra };
}

export function makeCorn(x, y, golden = false) {
  return { x, y, golden, taken: false, bob: (x * 0.013) % (Math.PI * 2) };
}
