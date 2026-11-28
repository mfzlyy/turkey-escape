// The screenshot scenes behind ?shot=. Each one plays the real game forward from a seeded course
// with the autopilot at the controls and stops at a moment worth showing: the farmer diving at
// Gus in the farmyard, the kitchen oven blasting while the farmer closes in, or the end of a run
// (caught or escaped). The title shows the record of a real autopilot run, so its best score is
// one the game actually produced. The same seed always gives the same frame.
import { createAutopilot } from './autopilot.js';
import { STEP } from './config.js';
import { MODE_LUNGE, MODE_SEARCH, MODE_STUNNED } from './farmer.js';
import { HAZARDS, MOVE_DUCK, ovenPhase } from './hazards.js';
import { recordRun } from './scoring.js';
import { buttonsFor, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './ui.js';
import { createWorld, ENDING_TIME, PHASE_RUN } from './world.js';

const LIMIT = 60 * 200;

function play(world, drive, stop) {
  for (let i = 0; i < LIMIT; i += 1) {
    if (stop(world.state)) return true;
    world.step(STEP, drive(world.state));
    if (world.state.ended) return stop(world.state);
  }
  return false;
}

function blankRecord() {
  return { best: 0, fastest: 0, furthest: 0, medals: [], runs: 0, escapes: 0, muted: false };
}

function finishedRun(seed, skill) {
  const world = createWorld(seed);
  play(world, createAutopilot({ skill, seed }), (state) => state.phase !== PHASE_RUN);
  for (let t = 0; t < ENDING_TIME + STEP; t += STEP) world.step(STEP);
  return world;
}

const near = (s, from, to, test) => s.course.entities.some((e) => e.x > s.turkey.x + from && e.x < s.turkey.x + to && test(e));
const overhead = (e) => HAZARDS[e.kind].move === MOVE_DUCK;

const PREDICATES = {
  farm: (s) => s.stageIndex === 0 && s.banner === 0 && s.farmer.mode === MODE_LUNGE && s.turkey.y > 40 && s.farmer.gap > 165 && !near(s, -300, 300, overhead) && near(s, 150, 650, () => true),
  barn: (s) => s.stageIndex === 1 && s.banner === 0 && s.farmer.gap > 250 && s.farmer.sees && !s.turkey.hidden
    && s.knives.some((k) => k.high && !k.passed && k.x > s.turkey.x - s.farmer.gap + 200 && k.x < s.turkey.x - 100) && near(s, 120, 700, () => true),
  flop: (s) => s.stageIndex === 1 && s.banner === 0 && s.farmer.mode === MODE_STUNNED && s.farmer.faceplant && s.turkey.y > 90 && s.turkey.vy > 0 && s.farmer.gap > 120,
  kitchen: (s) => s.stageIndex === 2 && s.banner === 0 && s.farmer.gap > 230 && s.farmer.gap < 430 && !s.turkey.hidden && !near(s, -300, 300, overhead)
    && near(s, -40, 420, (e) => e.kind === 'oven' && ovenPhase(e, s.time).stage === 'blast' && ovenPhase(e, s.time).k > 0.15)
    && near(s, -560, 740, (e) => e.kind === 'chopper' || e.kind === 'knifeRack'),
  /** The kitchen with nothing in the way: the oven blasting, the chopping knife in view, the farmer clear, no pop-up text. */
  kitchenClear: (s) => PREDICATES.kitchen(s) && s.fx.popups.length === 0 && near(s, -480, 700, (e) => e.kind === 'chopper'),
  /** Gus playing pumpkin in the patch while the farmer, lantern up, does a double take at him. */
  pumpkin: (s) => s.stageIndex < 2 && s.banner === 0 && s.turkey.disguised && s.farmer.mode === MODE_SEARCH && s.farmer.facing === 1
    && s.farmer.lookAge > 0.1 && s.farmer.lookAge < 0.4 && s.fx.popups.length === 0,
};

/** Build the view for the named scene: title, farm, kitchen, caught or escaped. */
export function stageShot(name, seed) {
  const base = { selected: 0, hover: null, muted: false, news: { best: false, fastest: false, medals: [] } };
  if (PREDICATES[name]) {
    const world = createWorld(seed);
    play(world, createAutopilot({ skill: 1, seed, sprintGap: 220, disguise: name === 'pumpkin' }), PREDICATES[name]);
    return { ...base, screen: SCREEN_PLAY, state: world.state, shownScore: world.shownScore(), buttons: buttonsFor(SCREEN_PLAY, false), record: blankRecord(), clock: world.state.time };
  }
  if (name === 'caught' || name === 'escaped') {
    const wanted = name === 'escaped';
    let world = finishedRun(seed, wanted ? 1 : 0.8);
    for (let next = seed + 1; world.state.result.escaped !== wanted && next < seed + 40; next += 1) world = finishedRun(next, wanted ? 1 : 0.8);
    const record = blankRecord();
    recordRun(record, finishedRun(seed + 100, 1).state.result, false);
    const news = recordRun(record, world.state.result, false);
    news.course = { id: world.state.seed % 10000, tries: 1, best: world.state.result.score, beaten: false, toBeat: 0 };
    return { ...base, screen: SCREEN_END, state: world.state, result: world.state.result, news, record, buttons: buttonsFor(SCREEN_END, false), clock: 1.3 };
  }
  const record = blankRecord();
  recordRun(record, finishedRun(seed, 1).state.result, false);
  const fresh = createWorld(seed);
  return { ...base, screen: SCREEN_TITLE, state: fresh.state, shownScore: 0, record, buttons: buttonsFor(SCREEN_TITLE, false), clock: 0.35 };
}
