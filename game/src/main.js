// Boot and the one loop. Input is read every frame; the run advances in fixed 1/60 s steps (with
// a short freeze on big hits); the renderer paints whichever screen is up. Screens: title, how to
// play, the run, paused, and the end (caught or escaped). Sound follows what the run reports.
//
// ?seed=N fixes the course for every run. ?shot=title|barn|flop|kitchen|kitchenClear|caught|escaped
// stages that scene for a screenshot instead (see shots.js) and sets window.__shotReady once painted.
// Test-only: ?probe exposes a read-only view of the run, and ?probe&rotate makes each new run step
// on from the seed (N, N+1, ...) so a browser test gets varied but repeatable courses.
import { createAudio } from './audio.js';
import { STEP } from './config.js';
import { chopperDrop, ovenPhase } from './hazards.js';
import { createInput } from './input.js';
import { createRenderer } from './render/renderer.js';
import { loadRecord, recordRun, saveRecord, tipFor } from './scoring.js';
import { stageShot } from './shots.js';
import { STAGES } from './stages.js';
import { buttonAt, buttonsFor, moveSelection, SCREEN_END, SCREEN_HOWTO, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './ui.js';
import { createWorld, PHASE_RUN } from './world.js';

const MAX_FRAME = 0.25;
/** Seconds the end screen ignores Enter and Space, so a jump still held through the capture lands nowhere. */
const END_LOCK = 0.6;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
/** Only a test that asks for it (?probe&rotate) gets a fresh, repeatable course per new run under ?seed. */
const rotateSeed = params.has('probe') && params.has('rotate');
const randomSeed = () => Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

const ANNOUNCE = {
  hit: 'Hit! Lost a feather.',
  grabbed: 'Grabbed! Lost a feather.',
  windup: 'The farmer is about to dive. Jump!',
  aim: 'Knife incoming.',
  hide: 'Hidden. He did not see you.',
  hideSeen: 'He saw you hide!',
  sneak: 'Snuck away.',
  disguise: 'Playing pumpkin. Hold still while he stares.',
  trick: 'Pumpkin trick! He fell for it.',
  unmasked: 'Moved too soon. He knows it is you!',
  spotted: 'Spotted!',
  flop: 'He belly-flopped!',
};

/** Sounds for the oven and chopper on screen, which tick on their own clocks. */
function createHazardListener(audio) {
  const last = new WeakMap();
  return (state, camX) => {
    for (const entity of state.course.entities) {
      if (entity.x - camX > 1400) break;
      if (entity.x + entity.w - camX < -200) continue;
      let now = null;
      if (entity.kind === 'oven') now = ovenPhase(entity, state.time).stage;
      else if (entity.kind === 'chopper') now = chopperDrop(entity, state.time).drop > 0.95 ? 'down' : 'up';
      else continue;
      const before = last.get(entity);
      if (before && before !== now) {
        if (now === 'blast') audio.play('oven');
        else if (now === 'rattle') audio.play('rattle');
        else if (now === 'down') audio.play('chop');
      }
      last.set(entity, now);
    }
  };
}

function runGame() {
  const record = loadRecord();
  const audio = createAudio(record.muted);
  const input = createInput(canvas, renderer.toField, () => audio.unlock());
  const world = createWorld(Number.isInteger(seedParam) ? seedParam : randomSeed());
  const hazardSounds = createHazardListener(audio);
  let screen = SCREEN_TITLE;
  let selected = 0;
  let accumulator = 0;
  let last = performance.now();
  let clock = 0;
  let result = null;
  let news = null;
  let endShownAt = 0;
  let courseSeed = 0;
  let newRuns = 0;
  const courseTries = new Map();
  const courseBests = new Map();

  function go(next) {
    screen = next;
    selected = 0;
    pending = new Set();
    if (next === SCREEN_TITLE || next === SCREEN_HOWTO) audio.setMusic('title');
    if (next === SCREEN_END) audio.setMusic(null);
  }

  /** The course a new run gets: random, or ?seed=N's every time (stepping on only under ?probe&rotate). */
  function nextCourseSeed() {
    if (!Number.isInteger(seedParam)) return randomSeed();
    return rotateSeed ? seedParam + newRuns : seedParam;
  }

  /**
   * A new run (title RUN!, end-screen NEW RUN) or the same course again (end-screen RETRY, pause
   * RESTART, R), where this visit's best on that course is the score to beat.
   */
  function startRun(sameCourse = false) {
    if (!sameCourse) {
      courseSeed = nextCourseSeed();
      newRuns += 1;
    }
    world.reset(courseSeed);
    courseTries.set(courseSeed, (courseTries.get(courseSeed) ?? 0) + 1);
    accumulator = 0;
    go(SCREEN_PLAY);
    audio.setMusic(STAGES[0].id);
    audio.play('stage');
    announce('Run! The farmer is right behind you. Three feathers.');
  }

  function toggleMute() {
    audio.setMuted(!audio.muted);
    record.muted = audio.muted;
    saveRecord(record);
  }

  function activate(id) {
    audio.play('click');
    if (id === 'play' || id === 'newrun') startRun(false);
    else if (id === 'retry' || id === 'restart') startRun(true);
    else if (id === 'howto') go(SCREEN_HOWTO);
    else if (id === 'back' || id === 'quit') go(SCREEN_TITLE);
    else if (id === 'mute') toggleMute();
    else if (id === 'resume') go(SCREEN_PLAY);
    else if (id === 'pause') go(SCREEN_PAUSED);
    if (id === 'resume') audio.setMusic(STAGES[world.state.stageIndex].id);
  }

  function handleMenus(keys, clicks) {
    const buttons = buttonsFor(screen, audio.muted);
    for (const click of clicks) {
      const button = buttonAt(buttons, click.x, click.y);
      if (button) {
        activate(button.id);
        return;
      }
    }
    if (screen === SCREEN_PLAY) {
      const ending = world.state.phase !== PHASE_RUN;
      if (ending && (input.pressedAction(keys, 'confirm') || input.pressedAction(keys, 'restart'))) finish();
      else if (input.pressedAction(keys, 'pause')) go(SCREEN_PAUSED);
      if (input.pressedAction(keys, 'mute')) toggleMute();
      return;
    }
    if (input.pressedAction(keys, 'mute')) toggleMute();
    if (input.pressedAction(keys, 'restart') && (screen === SCREEN_END || screen === SCREEN_PAUSED)) {
      activate('retry');
      return;
    }
    if (screen === SCREEN_END && input.pressedAction(keys, 'pause')) {
      activate('quit');
      return;
    }
    // A jump still being hammered when Gus is caught must not skip the end screen unseen.
    if (screen === SCREEN_END && clock - endShownAt < END_LOCK) return;
    if (input.pressedAction(keys, 'up')) {
      selected = moveSelection(selected, buttons.length, -1);
      audio.play('move');
    }
    if (input.pressedAction(keys, 'down')) {
      selected = moveSelection(selected, buttons.length, 1);
      audio.play('move');
    }
    if (input.pressedAction(keys, 'confirm') && buttons[selected]) activate(buttons[selected].id);
    else if (input.pressedAction(keys, 'pause')) {
      if (screen === SCREEN_PAUSED) activate('resume');
      else if (screen === SCREEN_HOWTO) go(SCREEN_TITLE);
    }
  }

  function finish() {
    result = world.state.result;
    news = recordRun(record, result);
    const before = courseBests.get(courseSeed) ?? 0;
    courseBests.set(courseSeed, Math.max(before, result.score));
    news.course = { id: courseSeed % 10000, tries: courseTries.get(courseSeed) ?? 1, best: Math.max(before, result.score), beaten: before > 0 && result.score > before, toBeat: before };
    go(SCREEN_END);
    endShownAt = clock;
    announce(`${result.escaped ? 'Escaped' : 'Caught'}. Score ${result.score}. Grade ${result.grade}. ${result.escaped ? '' : `${tipFor(result.cause)}. `}Enter for a new course, R to retry this one.`);
  }

  /** Presses wait here until a simulation step takes them: a fast display runs frames with no step. */
  let pending = new Set();

  function stepRun(keys) {
    const state = world.state;
    for (const code of keys) pending.add(code);
    while (accumulator >= STEP && screen === SCREEN_PLAY) {
      accumulator -= STEP;
      if (state.fx.hitstop > 0) {
        state.fx.hitstop = Math.max(0, state.fx.hitstop - STEP);
        continue;
      }
      const events = world.step(STEP, input.controls(pending));
      pending = new Set();
      for (const name of events) {
        audio.play(name);
        if (name === 'look' && state.turkey.disguised) audio.play(state.farmer.facing === 1 ? 'doubleTake' : 'breath');
        if (ANNOUNCE[name]) announce(ANNOUNCE[name]);
        if (name === 'stage') {
          audio.setMusic(STAGES[state.stageIndex].id);
          announce(`Stage ${state.stageIndex + 1}: ${STAGES[state.stageIndex].title}.`);
        }
        if (name === 'caught' || name === 'escaped') audio.setMusic(null);
      }
      if (state.ended) finish();
    }
    audio.setTension(state.phase === PHASE_RUN ? 1 - Math.min(1, (state.farmer.gap - 120) / 400) : 0);
    audio.setStealth(state.phase === PHASE_RUN && state.turkey.hidden);
    hazardSounds(state, state.turkey.x - 540);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    clock += dt;
    const { keys, clicks } = input.take();
    handleMenus(keys, clicks);
    if (screen === SCREEN_PLAY) {
      accumulator += dt;
      stepRun(keys);
    } else accumulator = 0;
    const buttons = buttonsFor(screen, audio.muted);
    const hover = input.pointer.active ? buttonAt(buttons, input.pointer.x, input.pointer.y)?.id ?? null : null;
    canvas.style.cursor = hover ? 'pointer' : 'default';
    const endReady = Math.min(1, (clock - endShownAt) / END_LOCK);
    renderer.draw({ screen, state: world.state, shownScore: world.shownScore(), buttons, selected, hover, record, result, news, muted: audio.muted, clock, endReady });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) go(SCREEN_PAUSED);
  });
  // ?probe lets a test harness read (never change) the live run while it plays with real input.
  if (params.has('probe')) window.__probe = { state: () => world.state, screen: () => screen, muted: () => audio.muted, sounds: () => audio.recent, record: () => record, course: () => ({ seed: courseSeed, tries: courseTries.get(courseSeed) ?? 0, best: courseBests.get(courseSeed) ?? 0 }), news: () => news };
  audio.setMusic('title');
  announce('Not On The Menu. Press Enter or click Run to start.');
  requestAnimationFrame(frame);
}

function runShot(name) {
  const view = stageShot(name, Number.isInteger(seedParam) ? seedParam : 1);
  let painted = 0;
  function paint() {
    renderer.draw(view);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

if (shot) runShot(shot);
else runGame();
