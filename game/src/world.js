// One run of the escape, start to finish, with no drawing and no page: it moves Gus and the
// farmer, hits Gus with what he runs into, lets him hide, collects corn, keeps the score and
// streak, and ends the run caught (no feathers left) or escaped (out of the kitchen's back door).
// step() returns the names of what happened that step, for sound, effects and screen readers.
import { CORN, FARMER, KNIFE, SCORE, TURKEY } from './config.js';
import { buildCourse } from './course.js';
import { createFarmer, MODE_SEARCH, noticeDisguise, noticeHiding, noticeLeaving, resetFarmer, stepFarmer } from './farmer.js';
import { createFx } from './fx.js';
import { advanceHazard, hazardBox, HAZARDS, isDisguiseSpot, isHideSpot, MOVE_DUCK, MOVE_JUMP, MOVE_TIME } from './hazards.js';
import { createRandom } from './random.js';
import { createStats, distanceMetres, finishRun } from './scoring.js';
import { COURSE_LENGTH, STAGES, stageIndexAt } from './stages.js';
import { bounceTurkey, createTurkey, resetTurkey, stepTurkey, turkeyBox } from './turkey.js';

export const PHASE_RUN = 'run';
export const PHASE_CAUGHT = 'caught';
export const PHASE_ESCAPED = 'escaped';
/** How long the caught or escaped moment plays before the end screen. */
export const ENDING_TIME = 1.7;
export const DOOR_X = COURSE_LENGTH - 240;

const BREAKABLE = new Set(['fence', 'pumpkins', 'barrow', 'pan']);

function overlaps(a, b) {
  return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
}

export const NO_CONTROLS = { jumpPressed: false, jumpHeld: false, duck: false, duckPressed: false, sprint: false, brake: false, leavePressed: false };

export function createWorld(seed) {
  const state = {
    seed, time: 0, phase: PHASE_RUN, phaseTime: 0, ended: false, result: null,
    turkey: createTurkey(), farmer: createFarmer(), course: null, knives: [],
    stageIndex: 0, banner: 0, score: 0, streak: 0, stats: createStats(), hideCandidate: null, fx: createFx(seed),
  };
  let rng = createRandom(seed);
  let events = [];

  function award(points, label, color = '#ffe066') {
    state.streak = Math.min(SCORE.streakMax, state.streak + 1);
    state.stats.bestStreak = Math.max(state.stats.bestStreak, state.streak);
    const gained = points * state.streak;
    state.score += gained;
    state.fx.popup(state.turkey.x, 170, `${label} +${gained}`, color, 30);
  }

  function loseFeather(kind) {
    const turkey = state.turkey;
    turkey.feathers -= 1;
    turkey.invulnerable = TURKEY.invulnerable;
    turkey.hurt = TURKEY.invulnerable;
    state.streak = 0;
    state.stats.hits += 1;
    state.fx.emit('feather', turkey.x - 20, 70, 14, 1.1, ['#7a3b1c', '#c8602a', '#efb54a', '#f4e2c0']);
    state.fx.burst(turkey.x + 10, 70, '#ffe066', 1.2);
    state.fx.kick(16, 0.5, '#ff5a3c', 0.09);
    events.push(kind);
    if (turkey.feathers <= 0) endRun(PHASE_CAUGHT);
  }

  function hit(entity) {
    const turkey = state.turkey;
    entity.hit = true;
    state.lastHurt = entity.kind;
    if (BREAKABLE.has(entity.kind)) {
      entity.broken = true;
      state.fx.emit('splinter', entity.x + entity.w / 2, 40, 10, 1, entity.kind === 'pumpkins' ? ['#e8772e', '#f4a340'] : ['#a5672f', '#6e3d1b']);
    }
    if (entity.kind === 'oven') state.fx.emit('smoke', turkey.x, 60, 10, 0.6);
    turkey.stumble = TURKEY.stumbleTime;
    state.fx.popup(turkey.x, 150, entity.kind === 'oven' ? 'SCORCHED!' : entity.kind === 'chopper' ? 'CHOPPED!' : 'OUCH!', '#ff6b4a', 34);
    loseFeather('hit');
  }

  const farmerHooks = {
    grab() {
      const turkey = state.turkey;
      if (turkey.invulnerable > 0 && turkey.feathers > 0) {
        state.farmer.gap = FARMER.contactGap + 40;
        return;
      }
      state.fx.popup(turkey.x, 170, 'YOINK!', '#ff6b4a', 38);
      if (state.lastHurt !== 'found') state.lastHurt = state.farmer.mode === 'lunge' ? 'dive' : 'grab';
      turkey.speed = TURKEY.sprint;
      turkey.stumble = 0;
      loseFeather('grabbed');
      if (state.phase === PHASE_RUN) state.farmer.gap = FARMER.contactGap + 10;
    },
    found() {
      const turkey = state.turkey;
      const disguised = turkey.disguised;
      turkey.hidden = false;
      turkey.disguised = false;
      if (turkey.hideSpot) turkey.hideSpot.used = true;
      turkey.hideSpot = null;
      state.fx.popup(turkey.x, 190, disguised ? 'NOT A PUMPKIN!' : 'FOUND YOU!', '#ff6b4a', 38);
      state.fx.emit('splinter', turkey.x, 60, 12, 1, ['#e9c46a', '#c99a3a']);
      events.push('found');
      turkey.invulnerable = 0;
      state.lastHurt = 'found';
      farmerHooks.grab();
    },
    dodged(kind) {
      if (kind === 'lunge') {
        state.stats.flops += 1;
        bounceTurkey(state.turkey, 640);
        state.turkey.invulnerable = Math.max(state.turkey.invulnerable, 0.9);
        state.fx.emit('star', state.turkey.x - 30, 40, 5, 0.5, ['#ffe066']);
        state.fx.burst(state.turkey.x - 40, 30, '#fff4c2', 1.4);
        state.fx.emit('dust', state.turkey.x - 40, 10, 12, 1);
        state.fx.kick(10, 0.25, '#fff4c2');
        award(SCORE.lungeDodge, 'BELLY FLOP!', '#7cf2c2');
        events.push('flop');
      } else {
        state.fx.emit('dust', state.turkey.x - state.farmer.gap, 10, 10, 1);
        award(SCORE.lungeDodge / 2, 'OUTRAN HIM!', '#7cf2c2');
        events.push('short');
      }
    },
    /** He only dives when the jump that beats it would not carry Gus into something overhead. */
    clearToDive() {
      const turkey = state.turkey;
      for (const entity of state.course.entities) {
        if (entity.x > turkey.x + 420) break;
        if (entity.x + entity.w > turkey.x - 40 && HAZARDS[entity.kind].move === MOVE_DUCK) return false;
      }
      return true;
    },
    /**
     * The knife reaches Gus about a second after the wind-up starts, somewhere in the next 750 px:
     * over that stretch it flies high under anything overhead, low over anything on the floor,
     * and is not thrown at all (null) where it could only be beaten by ducking and jumping at once.
     */
    pickThrowHeight(high) {
      const turkey = state.turkey;
      let overhead = false;
      let floor = false;
      for (const entity of state.course.entities) {
        if (entity.x > turkey.x + 750) break;
        if (entity.x + entity.w < turkey.x - 60) continue;
        const move = HAZARDS[entity.kind].move;
        if (move === MOVE_DUCK) overhead = true;
        if (move === MOVE_JUMP || move === MOVE_TIME) floor = true;
      }
      if (overhead && floor) return null;
      return overhead ? true : floor ? false : high;
    },
    throwKnife(high) {
      const x = state.turkey.x - state.farmer.gap + 40;
      state.knives.push({ x, y: high ? KNIFE.highY : KNIFE.lowY, high, vx: FARMER.knifeSpeed + STAGES[state.stageIndex].farmerSpeed, spin: 0, hit: false, passed: false });
      events.push('throw');
    },
    event(name) {
      events.push(name);
    },
  };

  function endRun(phase) {
    if (state.phase !== PHASE_RUN) return;
    state.phase = phase;
    state.phaseTime = 0;
    state.result = finishRun(state, phase === PHASE_ESCAPED);
    events.push(phase);
  }

  function reset(newSeed = state.seed) {
    state.seed = newSeed;
    rng = createRandom(newSeed);
    state.course = buildCourse(rng);
    state.fx = createFx(newSeed);
    resetTurkey(state.turkey, 260);
    resetFarmer(state.farmer);
    Object.assign(state, { time: 0, phase: PHASE_RUN, phaseTime: 0, ended: false, result: null, knives: [], stageIndex: 0, banner: 2.6, score: 0, streak: 0, stats: createStats(), hideCandidate: null, lastHurt: null, cleared: new Set(), wasSprinting: false });
  }

  function tryHiding(controls) {
    const turkey = state.turkey;
    const stage = STAGES[state.stageIndex];
    if (turkey.hidden) {
      if (controls.leavePressed) {
        const disguised = turkey.disguised;
        turkey.hidden = false;
        turkey.disguised = false;
        turkey.hideSpot.used = true;
        turkey.hideSpot = null;
        turkey.speed = TURKEY.cruise * 0.6;
        const outcome = noticeLeaving(state.farmer, stage);
        if (outcome === 'sneak' && disguised) {
          state.stats.tricks += 1;
          award(SCORE.trick, 'PUMPKIN TRICK!', '#ffb347');
          state.fx.emit('splinter', turkey.x, 50, 12, 1, ['#e8772e', '#f4a340', '#4f7a2a']);
        } else if (outcome === 'sneak') {
          state.stats.sneaks += 1;
          award(SCORE.sneak, 'SNUCK AWAY!', '#9fd8ff');
        } else if (outcome === 'spotted') state.fx.popup(turkey.x, 180, disguised ? "THAT'S NO PUMPKIN!" : 'SPOTTED!', '#ff6b4a', 34);
        const name = outcome === 'none' ? 'unhide' : outcome;
        events.push(disguised ? { sneak: 'trick', spotted: 'unmasked', unhide: 'unhide' }[name] : name);
      }
      return;
    }
    state.hideCandidate = null;
    if (!turkey.onGround) return;
    for (const entity of state.course.entities) {
      if (entity.x > turkey.x + 40) break;
      if (isHideSpot(entity) && !entity.used && turkey.x > entity.x - TURKEY.hideReach && turkey.x < entity.x + entity.w + TURKEY.hideReach) state.hideCandidate = entity;
    }
    if (state.hideCandidate && controls.duckPressed) {
      turkey.hidden = true;
      turkey.hideSpot = state.hideCandidate;
      turkey.x = Math.min(Math.max(turkey.x, state.hideCandidate.x + 30), state.hideCandidate.x + state.hideCandidate.w - 30);
      turkey.ducking = false;
      if (isDisguiseSpot(state.hideCandidate)) {
        turkey.disguised = true;
        noticeDisguise(state.farmer);
        state.fx.emit('splinter', turkey.x, 50, 8, 0.6, ['#e8772e', '#4f7a2a']);
        state.fx.popup(turkey.x, 190, 'JUST A PUMPKIN...', '#ffb347', 28);
        events.push('disguise');
        return;
      }
      const seen = noticeHiding(state.farmer, stage);
      state.fx.emit('splinter', turkey.x, 60, 8, 0.6, ['#e9c46a', '#c99a3a']);
      state.fx.popup(turkey.x, 190, seen ? 'HE SAW THAT!' : 'HIDDEN', seen ? '#ff6b4a' : '#9fd8ff', 30);
      events.push(seen ? 'hideSeen' : 'hide');
    }
  }

  function stepHazards(dt) {
    const turkey = state.turkey;
    const box = turkeyBox(turkey);
    let inMud = false;
    for (const entity of state.course.entities) {
      if (entity.x > turkey.x + 1400) break;
      if (entity.x + entity.w < turkey.x - 900) continue;
      advanceHazard(entity, dt, turkey.x);
      const spec = HAZARDS[entity.kind];
      if (entity.kind === 'mud' && turkey.onGround && turkey.x > entity.x && turkey.x < entity.x + entity.w) inMud = true;
      if (!turkey.hidden && !entity.hit && turkey.invulnerable <= 0) {
        const hurt = hazardBox(entity, state.time);
        if (hurt && overlaps(box, hurt)) hit(entity);
      }
      if (!entity.passed && entity.x + entity.w < box.x0) {
        entity.passed = true;
        if ((spec.move === MOVE_JUMP || spec.move === MOVE_DUCK) && !entity.hit) {
          events.push('clear');
          if (!state.cleared.has(spec.move)) {
            state.cleared.add(spec.move);
            state.fx.popup(turkey.x, spec.move === MOVE_JUMP ? 190 : 120, spec.move === MOVE_JUMP ? 'NICE JUMP!' : 'NICE DUCK!', '#9dffd9', 30);
          }
        }
        if (spec.move === MOVE_TIME && !entity.hit) {
          state.stats.timedPasses += 1;
          award(SCORE.timedPass, entity.kind === 'oven' ? 'NOT TODAY, OVEN!' : 'CLOSE SHAVE!');
        }
      }
    }
    return inMud;
  }

  function stepKnives(dt) {
    const turkey = state.turkey;
    const box = turkeyBox(turkey);
    for (const knife of state.knives) {
      knife.x += knife.vx * dt;
      knife.spin += dt * 24;
      const blade = { x0: knife.x - KNIFE.width, x1: knife.x, y0: knife.y - KNIFE.height / 2, y1: knife.y + KNIFE.height / 2 };
      if (!knife.hit && !turkey.hidden && turkey.invulnerable <= 0 && overlaps(box, blade)) {
        knife.hit = true;
        turkey.stumble = TURKEY.stumbleTime;
        state.lastHurt = knife.high ? 'knifeHigh' : 'knifeLow';
        state.fx.popup(turkey.x, 150, 'NICKED!', '#ff6b4a', 34);
        loseFeather('hit');
      }
      if (!knife.passed && blade.x0 > box.x1) {
        knife.passed = true;
        if (!knife.hit && !turkey.hidden) {
          state.stats.knifeDodges += 1;
          award(SCORE.knifeDodge, knife.high ? 'DUCKED IT!' : 'HOPPED IT!', '#ffd36b');
          events.push('knifeDodge');
        }
      }
    }
    state.knives = state.knives.filter((knife) => knife.x - KNIFE.width < turkey.x + 1300);
  }

  function stepCorn() {
    const turkey = state.turkey;
    const box = turkeyBox(turkey);
    for (const cob of state.course.corn) {
      if (cob.taken || Math.abs(cob.x - turkey.x) > 80 || turkey.hidden) continue;
      const half = CORN.size / 2 + 6;
      if (overlaps(box, { x0: cob.x - half, x1: cob.x + half, y0: cob.y - half, y1: cob.y + half })) {
        cob.taken = true;
        if (cob.golden) {
          state.stats.golden += 1;
          if (turkey.feathers < TURKEY.feathers) {
            turkey.feathers += 1;
            state.fx.popup(cob.x, cob.y + 40, 'GOLDEN FEATHER!', '#ffe066', 34);
          } else {
            state.score += 750;
            state.fx.popup(cob.x, cob.y + 40, 'GOLDEN +750', '#ffe066', 34);
          }
          state.fx.emit('corn', cob.x, cob.y, 18, 1, ['#fff3a0', '#ffd23f']);
          events.push('golden');
        } else {
          state.stats.corn += 1;
          state.score += SCORE.corn;
          turkey.stamina = Math.min(TURKEY.staminaMax, turkey.stamina + CORN.stamina);
          state.fx.emit('corn', cob.x, cob.y, 5, 0.5, ['#fff3a0', '#ffd23f']);
          events.push('corn');
        }
      }
    }
  }

  function stepEnding(dt) {
    state.phaseTime += dt;
    const turkey = state.turkey;
    if (state.phase === PHASE_ESCAPED) {
      turkey.hidden = false;
      turkey.x += TURKEY.sprint * dt;
      turkey.cycle += (TURKEY.sprint * dt) / 70;
      state.farmer.gap += TURKEY.sprint * dt * 0.4;
    } else {
      turkey.speed = 0;
      state.farmer.gap = Math.max(10, state.farmer.gap - 600 * dt);
    }
    if (state.phaseTime >= ENDING_TIME) state.ended = true;
  }

  function step(dt, controls = NO_CONTROLS) {
    events = [];
    state.fx.step(dt);
    if (state.phase !== PHASE_RUN) {
      stepEnding(dt);
      return events;
    }
    state.time += dt;
    state.banner = Math.max(0, state.banner - dt);
    tryHiding(controls);
    const inMud = stepHazards(dt);
    if (state.phase !== PHASE_RUN) return events;
    stepTurkey(state.turkey, dt, state.turkey.hidden ? NO_CONTROLS : controls, inMud, events);
    if (events.includes('land')) state.fx.emit('dust', state.turkey.x - 10, 4, 6, 0.6);
    if (events.includes('jump')) state.fx.emit('dust', state.turkey.x - 20, 4, 8, 0.7);
    if (events.includes('flap')) state.fx.emit('feather', state.turkey.x - 30, state.turkey.y + 70, 5, 0.6, ['#4d2310', '#b14a20', '#f3e0b5']);
    if (state.turkey.sprinting && !state.wasSprinting) {
      events.push('dash');
      state.fx.emit('dust', state.turkey.x - 40, 6, 8, 0.9);
    }
    state.wasSprinting = state.turkey.sprinting;
    stepKnives(dt);
    stepCorn();
    if (state.phase !== PHASE_RUN) return events;
    stepFarmer(state.farmer, dt, state.turkey, STAGES[state.stageIndex], rng, farmerHooks);
    if (state.phase !== PHASE_RUN) return events;

    const reached = stageIndexAt(state.turkey.x);
    if (reached > state.stageIndex) {
      state.stageIndex = reached;
      state.banner = 2.6;
      state.score += SCORE.stageClear * state.turkey.feathers;
      state.fx.popup(state.turkey.x, 200, `STAGE CLEAR +${SCORE.stageClear * state.turkey.feathers}`, '#ffe066', 34);
      events.push('stage');
    }
    if (state.turkey.x >= DOOR_X) endRun(PHASE_ESCAPED);
    return events;
  }

  reset(seed);
  return {
    state,
    reset,
    step,
    /** Score shown on the HUD: points earned plus a point a metre. */
    shownScore: () => state.score + distanceMetres(state.turkey.x) * SCORE.metre,
    isSearching: () => state.farmer.mode === MODE_SEARCH,
  };
}
