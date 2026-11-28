// A computer player that reads the same state a person sees and presses the same controls: it
// jumps low things, ducks high ones and thrown knives, waits out the oven and the chopping knife,
// leaps the farmer's dive, dashes when he gets close and hides when he has lost sight. Its
// `skill` sets how often it misreads a hazard, so the screenshot scenes can show a narrow escape
// or a capture, and the balance runs can measure how hard each stage is.
import { FARMER, KNIFE, TURKEY } from './config.js';
import { MODE_APPROACH, MODE_LUNGE, MODE_POUNCE, MODE_SEARCH, MODE_WINDUP } from './farmer.js';
import { HAZARDS, hazardBox, isDisguiseSpot, isHideSpot, MOVE_DUCK, MOVE_JUMP, MOVE_SLOW, MOVE_TIME } from './hazards.js';
import { createRandom } from './random.js';
import { STAGES } from './stages.js';

const HALF = TURKEY.width / 2;

function dangerAhead(entity, state, speed) {
  const turkey = state.turkey;
  const dist = entity.x - 20 - (turkey.x + HALF);
  const across = entity.w + 80 + TURKEY.width;
  const start = Math.max(0, dist) / speed;
  const span = across / speed;
  for (let i = 0; i <= 10; i += 1) {
    const at = start + (span * i) / 10;
    if (hazardBox(entity, state.time + at)) return true;
  }
  return false;
}

/**
 * skill: the chance of reading each hazard right. jitter: up to this many seconds early or late on
 * each press, as a person's timing wobbles. reaction: seconds before the farmer's wind-up "!"
 * registers, as it does for a person.
 */
export function createAutopilot({ skill = 1, hide = true, hideBelow = 70, sprintGap = 330, seed = 7, jitter = 0, reaction = 0, disguise = false } = {}) {
  const rng = createRandom(seed);
  const misread = new WeakSet();
  const judged = new WeakSet();
  const offsets = new WeakMap();
  const offsetOf = (thing) => {
    if (!offsets.has(thing)) offsets.set(thing, jitter ? rng.range(-jitter, jitter) : 0);
    return offsets.get(thing);
  };
  let jumpWasDown = false;
  let duckWasDown = false;
  let leaveWasDown = false;

  function judge(thing) {
    if (!judged.has(thing)) {
      judged.add(thing);
      if (!rng.chance(skill)) misread.add(thing);
    }
    return !misread.has(thing);
  }

  return function drive(state) {
    const turkey = state.turkey;
    const farmer = state.farmer;
    const stage = STAGES[state.stageIndex];
    let jump = false;
    let hold = !turkey.onGround && turkey.vy > 0;
    let duck = false;
    let sprint = false;
    let brake = false;
    let leave = false;
    let hideNow = false;

    if (turkey.hidden) {
      leave = (farmer.mode === MODE_SEARCH && farmer.facing === -1) || farmer.mode === MODE_POUNCE;
      if (farmer.mode === MODE_APPROACH && farmer.gap > stage.sight + 200) leave = false;
    } else {
      let timedDecision = false;
      for (const entity of state.course.entities) {
        const spec = HAZARDS[entity.kind];
        const dist = entity.x - (turkey.x + HALF);
        if (dist > 560) break;
        if (entity.x + entity.w < turkey.x - HALF - 10 || entity.hit) continue;
        if (spec.move === MOVE_TIME) {
          if (dist < 420 && judge(entity)) {
            timedDecision = true;
            if (dangerAhead(entity, state, TURKEY.cruise)) {
              if (!dangerAhead(entity, state, TURKEY.sprint) && turkey.stamina > 12) sprint = true;
              else if (dist < 30) sprint = true;
              else brake = true;
            }
          }
          continue;
        }
        if (!judge(entity)) continue;
        const closing = turkey.speed - (spec.roll ?? 0);
        const lead = closing * (0.15 + offsetOf(entity)) + 8;
        if (spec.move === MOVE_JUMP || spec.move === MOVE_SLOW) {
          const overhead = state.course.entities.some((other) => HAZARDS[other.kind].move === MOVE_DUCK && Math.abs(other.x - entity.x) < 120);
          if (spec.move === MOVE_SLOW && overhead) {
            if (dist < 50 && entity.x + entity.w > turkey.x) duck = true;
          } else if (dist < lead && dist > -entity.w * 0.5) jump = true;
          if (!turkey.onGround && dist < entity.w && dist > -entity.w) hold = true;
        } else if (spec.move === MOVE_DUCK) {
          if (dist < 46 + closing * offsetOf(entity)) duck = true;
        } else if (isHideSpot(entity)) {
          // Handled below with the hide decision.
        }
      }
      for (const knife of state.knives) {
        if (knife.passed || knife.x - KNIFE.width > turkey.x + HALF || !judge(knife)) continue;
        const time = (turkey.x - HALF - knife.x) / Math.max(1, knife.vx - turkey.speed);
        if (knife.high && time < 0.3 + offsetOf(knife)) duck = true;
        if (!knife.high && time < 0.17 + offsetOf(knife)) jump = true;
      }
      const windupSeen = FARMER.lungeWindup - farmer.timer;
      const jumpAt = reaction ? reaction + offsetOf(farmer.lungeToken ?? (farmer.lungeToken = {})) : FARMER.lungeWindup - 0.05;
      if (farmer.mode === MODE_LUNGE || (farmer.mode === MODE_WINDUP && windupSeen >= jumpAt)) {
        if (judge(farmer.lungeToken ?? (farmer.lungeToken = {}))) jump = true;
        hold = true;
      } else if (farmer.mode !== MODE_WINDUP) farmer.lungeToken = null;
      if (farmer.gap < sprintGap && turkey.stamina > 8 && !timedDecision) sprint = true;
      if (hide && state.hideCandidate && !farmer.sees && farmer.gap > FARMER.lungeRange && turkey.stamina < hideBelow) hideNow = true;
      if (disguise && state.hideCandidate && isDisguiseSpot(state.hideCandidate) && farmer.gap > FARMER.lungeRange) hideNow = true;
      if (jump && duck) duck = false;
    }

    const controls = {
      jumpPressed: jump && !jumpWasDown,
      jumpHeld: jump || hold,
      duck: duck || hideNow,
      duckPressed: (duck || hideNow) && !duckWasDown,
      sprint,
      brake,
      leavePressed: leave && !leaveWasDown,
    };
    jumpWasDown = jump;
    duckWasDown = duck || hideNow;
    leaveWasDown = leave;
    return controls;
  };
}
