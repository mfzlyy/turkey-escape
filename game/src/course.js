// Builds one run's course from a seed: each stage opens with a fixed teaching order of its
// hazards, then draws patterns from its own pool, packed tighter as the stage goes on. Corn trails
// mark the line through each pattern, and one golden feather per stage hangs where only a flap reaches.
import { HAZARDS, MOVE_TIME, makeCorn, makeEntity } from './hazards.js';
import { stageBounds } from './stages.js';

const HINTS = {
  jump: 'SPACE  JUMP',
  duck: '↓  DUCK',
  hide: '↓  HIDE WHILE UNSEEN',
  disguise: '↓  BE A PUMPKIN, EVEN IF SEEN',
  slow: 'JUMP THE MUD',
  oven: 'WAIT, OR DASH + JUMP THE FIRE',
  chopper: '←  WAIT FOR THE KNIFE',
};

function cornArc(corn, centre, count, peak) {
  for (let i = 0; i < count; i += 1) {
    const u = count === 1 ? 0.5 : i / (count - 1);
    corn.push(makeCorn(centre + (u - 0.5) * 210, 70 + peak * Math.sin(Math.PI * u)));
  }
}

function cornLine(corn, x, count, y, gap = 54) {
  for (let i = 0; i < count; i += 1) corn.push(makeCorn(x + i * gap, y));
}

function place(entities, kind, x, extra) {
  const entity = makeEntity(kind, x, extra);
  entities.push(entity);
  return entity;
}

/** Each pattern places its things from x on and returns how much course it used. */
const PATTERNS = {
  fence(x, rng, d, out) {
    place(out.entities, 'fence', x);
    cornArc(out.corn, x + 48, 3, 90);
    return 96;
  },
  pumpkins(x, rng, d, out) {
    place(out.entities, 'pumpkins', x);
    cornArc(out.corn, x + 59, 4, 80);
    return 118;
  },
  barrow(x, rng, d, out) {
    place(out.entities, 'barrow', x);
    cornArc(out.corn, x + 68, 3, 100);
    return 136;
  },
  mud(x, rng, d, out) {
    place(out.entities, 'mud', x);
    cornArc(out.corn, x + 115, 4, 70);
    return 230;
  },
  laundry(x, rng, d, out) {
    place(out.entities, 'laundry', x);
    cornLine(out.corn, x + 10, 3, 30, 70);
    return 170;
  },
  fenceLaundry(x, rng, d, out) {
    place(out.entities, 'fence', x);
    place(out.entities, 'laundry', x + 360 - 50 * d);
    return 530;
  },
  doubleFence(x, rng, d, out) {
    place(out.entities, 'fence', x);
    place(out.entities, 'fence', x + 330 - 60 * d);
    cornArc(out.corn, x + 210, 3, 60);
    return 430;
  },
  mudLaundry(x, rng, d, out) {
    place(out.entities, 'mud', x);
    place(out.entities, 'laundry', x + 40);
    return 230;
  },
  hayHide(x, rng, d, out) {
    place(out.entities, 'hay', x);
    cornLine(out.corn, x - 170, 3, 30);
    return 156;
  },
  pumpkinPatch(x, rng, d, out) {
    place(out.entities, 'patch', x);
    cornLine(out.corn, x + 230, 3, 30);
    return 176;
  },
  barrel(x, rng, d, out) {
    place(out.entities, 'barrel', x + 300);
    cornArc(out.corn, x + 120, 3, 80);
    return 300;
  },
  doubleBarrel(x, rng, d, out) {
    place(out.entities, 'barrel', x + 300);
    place(out.entities, 'barrel', x + 620 - 80 * d);
    return 560;
  },
  beam(x, rng, d, out) {
    place(out.entities, 'beam', x);
    cornLine(out.corn, x, 3, 28, 52);
    return 112;
  },
  forks(x, rng, d, out) {
    place(out.entities, 'forks', x);
    cornArc(out.corn, x + 52, 3, 85);
    return 104;
  },
  crateHide(x, rng, d, out) {
    place(out.entities, 'crate', x);
    cornLine(out.corn, x - 160, 3, 30);
    return 150;
  },
  beamForks(x, rng, d, out) {
    place(out.entities, 'beam', x);
    place(out.entities, 'forks', x + 330 - 50 * d);
    return 440;
  },
  barrelBeam(x, rng, d, out) {
    place(out.entities, 'beam', x);
    place(out.entities, 'barrel', x + 980);
    return 640;
  },
  oven(x, rng, d, out) {
    place(out.entities, 'oven', x, { offset: rng.range(0, HAZARDS.oven.period) });
    cornArc(out.corn, x + 105, 3, 110);
    return 210;
  },
  chopper(x, rng, d, out) {
    place(out.entities, 'chopper', x, { offset: rng.range(0, HAZARDS.chopper.period) });
    cornLine(out.corn, x + 20, 1, 40);
    return 92;
  },
  knifeRack(x, rng, d, out) {
    place(out.entities, 'knifeRack', x);
    cornLine(out.corn, x + 10, 3, 28, 52);
    return 124;
  },
  pan(x, rng, d, out) {
    place(out.entities, 'pan', x);
    cornArc(out.corn, x + 48, 3, 70);
    return 96;
  },
  rollingPin(x, rng, d, out) {
    place(out.entities, 'rollingPin', x + 320);
    return 320;
  },
  tableHide(x, rng, d, out) {
    place(out.entities, 'table', x);
    cornLine(out.corn, x - 170, 3, 30);
    return 200;
  },
  ovenRack(x, rng, d, out) {
    place(out.entities, 'oven', x, { offset: rng.range(0, HAZARDS.oven.period) });
    place(out.entities, 'knifeRack', x + 640 - 40 * d);
    return 760;
  },
  chopperPan(x, rng, d, out) {
    place(out.entities, 'pan', x);
    place(out.entities, 'chopper', x + 360 - 40 * d, { offset: rng.range(0, HAZARDS.chopper.period) });
    return 450;
  },
};

export const PATTERN_NAMES = Object.keys(PATTERNS);

/** The whole run: hazards and hiding places sorted by x, the corn, and the stage bounds. */
export function buildCourse(rng) {
  const out = { entities: [], corn: [] };
  const bounds = stageBounds();
  bounds.forEach(({ stage, start, end }, stageIndex) => {
    let x = start + (stageIndex === 0 ? 1000 : 760);
    let count = 0;
    let last = '';
    while (x < end - 700) {
      const d = (x - start) / stage.length;
      let name = count < stage.opening.length ? stage.opening[count] : rng.pick(stage.patterns);
      if (name === last && count >= stage.opening.length) name = rng.pick(stage.patterns);
      const used = PATTERNS[name](x, rng, d, out);
      last = name;
      count += 1;
      x += used + (stage.spacing[0] + (stage.spacing[1] - stage.spacing[0]) * d) * rng.range(0.85, 1.2);
    }
    const lows = out.entities.filter((e) => e.x > start + stage.length / 2 && e.x < end && HAZARDS[e.kind].low);
    if (lows.length) {
      const host = rng.pick(lows);
      out.corn.push(makeCorn(host.x + host.w / 2, 250, true));
    }
  });
  out.entities.sort((a, b) => a.x - b.x);
  const taught = new Set();
  for (const entity of out.entities) {
    const move = HAZARDS[entity.kind].move;
    const key = move === MOVE_TIME ? entity.kind : HAZARDS[entity.kind].disguise ? 'disguise' : move;
    if (!taught.has(key)) {
      taught.add(key);
      entity.hint = HINTS[key];
    }
  }
  return { ...out, bounds };
}
