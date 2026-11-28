// Plays the normal game (not the ?shot= scenes) in Chrome with real key and mouse events sent
// through the DevTools protocol, and checks what happened through the read-only ?probe hook.
// It walks the title menu by mouse and keyboard, toggles sound, opens how-to-play, plays one run
// with the autopilot's decisions turned into key presses (pausing and muting along the way) to
// an ending, restarts from the end screen, tests each control on its own, lets a run end in a
// capture, retries the same course and deals a new one, quits to the title, checks that ?seed
// alone pins one course for every run and restart, plays the pumpkin disguise both right (leave
// when his back turns) and wrong (move while he stares), and reports page errors and any request
// that leaves the game.
//   node tools/playtest.mjs [--base http://localhost:8080/] [--out /tmp/playtest] [--seed 4332]
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const option = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const base = option('base', 'http://localhost:8080/');
const out = option('out', '/tmp/playtest');
// A course on which run A meets every hazard kind and a pumpkin patch (re-pick if the course rules change).
const seed = option('seed', '4332');
const port = 9334;
mkdirSync(out, { recursive: true });

const profile = mkdtempSync(join(tmpdir(), 'playtest-'));
const chrome = spawn(option('chrome', 'google-chrome'), ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--window-size=1280,720', '--autoplay-policy=no-user-gesture-required', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let ws = null;
for (let i = 0; i < 100 && !ws; i += 1) {
  try {
    const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((p) => p.type === 'page');
    if (page) ws = page.webSocketDebuggerUrl;
  } catch {
    await sleep(100);
  }
}
const socket = new WebSocket(ws);
await new Promise((resolve) => socket.addEventListener('open', resolve, { once: true }));
let id = 0;
const waiting = new Map();
const problems = [];
const requests = new Set();
socket.addEventListener('message', (message) => {
  const data = JSON.parse(message.data);
  if (data.id) waiting.get(data.id)?.(data);
  else if (data.method === 'Runtime.exceptionThrown') problems.push(`exception: ${data.params.exceptionDetails.exception?.description ?? data.params.exceptionDetails.text}`);
  else if (data.method === 'Runtime.consoleAPICalled' && (data.params.type === 'error' || data.params.type === 'warning')) problems.push(`console.${data.params.type}: ${data.params.args.map((a) => a.value ?? a.description).join(' ')}`);
  else if (data.method === 'Log.entryAdded' && data.params.entry.level === 'error') problems.push(`log: ${data.params.entry.text}`);
  else if (data.method === 'Network.requestWillBeSent') {
    const url = data.params.request.url;
    requests.add(url.replace(/\?.*$/, ''));
    if (!url.startsWith(base) && !url.startsWith('data:')) problems.push(`request outside the game: ${url}`);
  }
});
const send = (method, params = {}) => new Promise((resolve) => {
  id += 1;
  waiting.set(id, resolve);
  socket.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;

const KEYS = {
  ArrowRight: [39, 'ArrowRight'], ArrowLeft: [37, 'ArrowLeft'], ArrowUp: [38, 'ArrowUp'], ArrowDown: [40, 'ArrowDown'],
  Space: [32, ' '], Enter: [13, 'Enter'], Escape: [27, 'Escape'], KeyP: [80, 'p'], KeyM: [77, 'm'], KeyR: [82, 'r'],
};
const held = new Set();
async function key(type, code) {
  const [keyCode, keyName] = KEYS[code];
  if (type === 'keyDown') held.add(code);
  else held.delete(code);
  await send('Input.dispatchKeyEvent', { type, code, key: keyName, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
}
/** Resolve after the page has drawn two more frames, so the game loop has taken any queued input. */
const frames = () => evaluate('new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))');
async function tap(code, hold = 50) {
  await key('keyDown', code);
  await sleep(hold);
  await key('keyUp', code);
  await frames();
}
async function releaseAll() {
  for (const code of [...held]) await key('keyUp', code);
}
async function move(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
}
async function click(x, y) {
  await move(x, y);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
  await frames();
  await sleep(60);
}
let shotIndex = 0;
async function snap(label) {
  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
  shotIndex += 1;
  writeFileSync(join(out, `${String(shotIndex).padStart(2, '0')}-${label}.jpg`), Buffer.from(shot.result.data, 'base64'));
}

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
}
const screen = () => evaluate('window.__probe.screen()');
const muted = () => evaluate('window.__probe.muted()');
const turkey = () => evaluate('(({x,y,speed,onGround,ducking,flapped,sprinting,stamina,feathers,hidden}) => ({x,y,speed,onGround,ducking,flapped,sprinting,stamina,feathers,hidden}))(window.__probe.state().turkey)');

const BOT = `(async () => {
  const pilot = await import('/src/autopilot.js');
  const hazards = await import('/src/hazards.js');
  window.__startBot = (options) => { window.__bot = pilot.createAutopilot(options); };
  window.__decide = () => {
    const s = window.__probe.state();
    const camX = s.turkey.x - 540;
    const view = s.course.entities.filter((e) => e.x - camX < 1280 && e.x + e.w - camX > 0);
    const flags = {
      ovenBlast: view.some((e) => e.kind === 'oven' && hazards.ovenPhase(e, s.time).stage === 'blast'),
      chopperDown: view.some((e) => e.kind === 'chopper' && hazards.chopperDrop(e, s.time).drop > 0.9),
      knife: s.knives.some((k) => !k.passed),
      aim: s.farmer.mode === 'throw',
      windup: s.farmer.mode === 'windup',
      flop: s.farmer.mode === 'stunned' && s.farmer.faceplant,
      hidden: s.turkey.hidden,
      search: s.farmer.mode === 'search',
      doorOpen: s.phase === 'escaped' && s.phaseTime > 0.35,
      doorSlam: s.phase === 'escaped' && s.phaseTime > 1.1,
      hint: view.some((e) => e.hint && !e.passed),
    };
    return { c: window.__bot ? window.__bot(s) : null, screen: window.__probe.screen(), phase: s.phase, ended: s.ended, time: s.time, stage: s.stageIndex, feathers: s.turkey.feathers, gap: s.farmer.gap, flags };
  };
  return true;
})()`;

/** Turn one autopilot decision into key downs and ups, as a player's fingers would. */
async function press(c) {
  if (c.jumpPressed) {
    if (held.has('Space')) await key('keyUp', 'Space');
    await key('keyDown', 'Space');
  } else if (!c.jumpHeld && held.has('Space')) await key('keyUp', 'Space');
  if (c.duckPressed) {
    if (held.has('ArrowDown')) await key('keyUp', 'ArrowDown');
    await key('keyDown', 'ArrowDown');
  } else if (!c.duck && held.has('ArrowDown')) await key('keyUp', 'ArrowDown');
  if (c.leavePressed && !c.jumpPressed && !c.duckPressed) {
    if (held.has('ArrowRight')) await key('keyUp', 'ArrowRight');
    await key('keyDown', 'ArrowRight');
  } else if (c.sprint && !held.has('ArrowRight')) await key('keyDown', 'ArrowRight');
  else if (!c.sprint && held.has('ArrowRight')) await key('keyUp', 'ArrowRight');
  if (c.brake && !held.has('ArrowLeft')) await key('keyDown', 'ArrowLeft');
  else if (!c.brake && held.has('ArrowLeft')) await key('keyUp', 'ArrowLeft');
}

/** Play until the run ends, with `during(info)` called on every decision. */
async function playRun(label, during, limitSeconds = 150) {
  const seen = {};
  const started = Date.now();
  let info = await evaluate('window.__decide()');
  while ((Date.now() - started) / 1000 < limitSeconds) {
    info = await evaluate('window.__decide()');
    if (info.screen === 'end') break;
    if (info.screen === 'play' && info.c) await press(info.c);
    for (const [flag, on] of Object.entries(info.flags)) {
      if (on && !seen[flag]) {
        seen[flag] = info.time;
        await snap(`${label}-${flag}`);
      }
    }
    if (info.stage !== seen.lastStage) {
      seen.lastStage = info.stage;
      await snap(`${label}-stage${info.stage + 1}`);
    }
    await during?.(info);
    await sleep(8);
  }
  await releaseAll();
  return { info, seen };
}

function courseSummary(state) {
  const kinds = {};
  for (const e of state.course.entities) {
    if (e.x > state.turkey.x) continue;
    kinds[e.kind] ??= { met: 0, hit: 0 };
    kinds[e.kind].met += 1;
    if (e.hit) kinds[e.kind].hit += 1;
  }
  return kinds;
}

await send('Runtime.enable');
await send('Network.enable');
await send('Log.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
// The routes below ask for ?rotate on purpose, so each new run gets its own repeatable course;
// a later section reloads with ?seed alone to check that it pins one course, as players get it.
await send('Page.navigate', { url: `${base}?probe&rotate&seed=${seed}` });
for (let i = 0; i < 100 && !(await evaluate('Boolean(window.__probe)')); i += 1) await sleep(100);
await evaluate(BOT);
await frames();

// Title: mouse hover and clicks, keyboard selection, sound switch.
check('title screen shows first', (await screen()) === 'title');
await move(1072, 446);
await sleep(200);
await snap('title-hover-howto');
const cursor = await evaluate("document.getElementById('game').style.cursor");
check('pointer cursor over a button', cursor === 'pointer', cursor);
await click(1072, 446);
check('click HOW TO PLAY opens it', (await screen()) === 'howto');
await snap('howto');
await tap('Escape');
await sleep(150);
check('Escape leaves how-to-play', (await screen()) === 'title');
await click(1072, 446);
await click(640, 643);
check('click GOT IT returns to title', (await screen()) === 'title');
await tap('ArrowDown');
await tap('ArrowDown');
await tap('Enter');
await sleep(120);
check('keyboard Down Down Enter turns sound off', (await muted()) === true);
await snap('title-sound-off');
await tap('ArrowUp');
const lastSound = async () => (await evaluate('window.__probe.sounds()')).at(-1);
const mutedMove = await lastSound();
await tap('ArrowDown');
await click(1072, 525);
check('click SOUND turns it back on', (await muted()) === false);
await tap('ArrowUp');
const heardMove = await lastSound();
await tap('ArrowDown');
check('effects go silent while muted and play again once unmuted', mutedMove?.name === 'move' && !mutedMove.audible && heardMove?.name === 'move' && heardMove.audible, `${JSON.stringify(mutedMove)} then ${JSON.stringify(heardMove)}`);
await tap('KeyM');
await sleep(100);
const mOff = await muted();
await tap('KeyM');
await sleep(100);
check('M toggles sound on the title', mOff === true && (await muted()) === false);
await click(1072, 360);
await sleep(300);
check('click RUN! starts a run', (await screen()) === 'play');
if ((await screen()) !== 'play') {
  console.log(`stopping early: the run never started. ${problems.join(' | ')}`);
  chrome.kill();
  process.exit(1);
}
await snap('run-start');

// Run A: real key presses from the autopilot, hiding whenever unseen, with pause and mute along the way.
await evaluate('window.__startBot({ skill: 1, hideBelow: 101, sprintGap: 700, seed: 3 })');
let paused = false;
let clickedPause = false;
let mutedInRun = false;
const runA = await playRun('A', async (info) => {
  if (!paused && info.time > 6) {
    paused = true;
    await releaseAll();
    await tap('KeyP');
    await sleep(150);
    const frozen = (await turkey()).x;
    await sleep(500);
    const still = (await turkey()).x;
    check('P pauses and the run stands still', (await screen()) === 'paused' && frozen === still);
    await snap('A-paused');
    await tap('KeyP');
    await sleep(100);
    check('P resumes', (await screen()) === 'play');
  }
  if (!clickedPause && info.time > 11) {
    clickedPause = true;
    await releaseAll();
    await click(1172, 668);
    check('clicking the pause button pauses', (await screen()) === 'paused');
    await click(640, 281);
    check('clicking RESUME resumes', (await screen()) === 'play');
  }
  if (!mutedInRun && info.time > 14) {
    mutedInRun = true;
    await tap('KeyM');
    await sleep(80);
    const off = await muted();
    await click(1230, 668);
    check('M and the speaker button mute and unmute in a run', off === true && (await muted()) === false);
  }
});
await tap('Enter');
await sleep(60);
const guarded = (await screen()) === 'end';
const stateA = await evaluate('(() => { const s = window.__probe.state(); return { result: s.result, stats: s.stats, x: s.turkey.x, course: s.course.entities.map(({ kind, x, hit }) => ({ kind, x, hit })) }; })()');
await sleep(400);
await snap('A-end');
const kindsA = {};
for (const e of stateA.course) {
  if (e.x > stateA.x) continue;
  kindsA[e.kind] ??= { met: 0, hit: 0 };
  kindsA[e.kind].met += 1;
  if (e.hit) kindsA[e.kind].hit += 1;
}
check('run A reached an end screen', (await screen()) === 'end', stateA.result ? `${stateA.result.escaped ? 'ESCAPED' : 'CAUGHT'} score ${stateA.result.score} grade ${stateA.result.grade} time ${stateA.result.time.toFixed(1)}s feathers ${stateA.result.feathers}` : 'no result');
console.log('  run A hazards met/hit:', JSON.stringify(kindsA));
console.log('  run A stats:', JSON.stringify(stateA.stats));
console.log('  run A moments seen (game seconds):', JSON.stringify(runA.seen));
check('every hazard kind came up in run A', ['fence', 'pumpkins', 'barrow', 'mud', 'laundry', 'barrel', 'beam', 'forks', 'oven', 'chopper', 'knifeRack', 'pan', 'rollingPin'].every((kind) => kindsA[kind]?.met > 0));
check('run A hid, was searched for and snuck away', runA.seen.hidden && runA.seen.search && stateA.stats.sneaks > 0, `sneaks ${stateA.stats.sneaks}`);
check('run A saw the oven blast and the chopper come down', runA.seen.ovenBlast && runA.seen.chopperDown);

// Restart from the end screen with Enter (once its short guard has passed), then test each control.
check('Enter pressed the moment the end screen appears is ignored', guarded);
await sleep(400);
await tap('Enter');
await sleep(300);
check('Enter on the end screen starts a new run', (await screen()) === 'play');
await evaluate('window.__startBot(null)');
await evaluate('window.__bot = null');
await sleep(400);
await key('keyDown', 'ArrowRight');
await sleep(500);
const dash = await turkey();
await key('keyUp', 'ArrowRight');
check('holding → dashes and burns stamina', dash.sprinting && dash.speed > 500 && dash.stamina < 100, `speed ${Math.round(dash.speed)} stamina ${Math.round(dash.stamina)}`);
await key('keyDown', 'ArrowLeft');
await sleep(400);
const brake = await turkey();
await key('keyUp', 'ArrowLeft');
check('holding ← brakes', brake.speed < 260, `speed ${Math.round(brake.speed)}`);
await key('keyDown', 'Space');
let peak = 0;
for (let i = 0; i < 12; i += 1) {
  peak = Math.max(peak, (await turkey()).y);
  await sleep(20);
}
await key('keyUp', 'Space');
await sleep(80);
await tap('Space');
await sleep(60);
const flap = await turkey();
check('Space jumps, Space again in the air flaps', peak > 100 && flap.flapped, `peak ${Math.round(peak)} px, flapped ${flap.flapped}`);
await sleep(700);
await key('keyDown', 'ArrowDown');
await sleep(150);
const duck = await turkey();
await key('keyUp', 'ArrowDown');
check('holding ↓ ducks', duck.ducking || duck.hidden, `ducking ${duck.ducking} hidden ${duck.hidden}`);
await snap('B-controls');

// Run B: hands off until the farmer and the hazards catch Gus, then the quickest keyboard retry.
const phase = () => evaluate('window.__probe.state().phase');
for (let i = 0; i < 1200 && (await phase()) === 'run'; i += 1) await sleep(50);
const caughtAt = Date.now();
check('a hands-off run is caught', (await phase()) === 'caught');
await tap('Enter');
await sleep(80);
check('Enter during the capture skips straight to the end screen', (await screen()) === 'end');
const stateB = await evaluate('(() => { const s = window.__probe.state(); return { result: s.result }; })()');
await tap('Space');
await sleep(80);
check('a jump still mashed right after the capture does not restart unseen', (await screen()) === 'end');
await snap('B-end');
const courseB = await evaluate('window.__probe.course()');
const signature = "window.__probe.state().course.entities.slice(0, 12).map((e) => e.kind + '@' + Math.round(e.x)).join(',')";
const layoutB = await evaluate(signature);
await sleep(600);
await tap('KeyR');
await sleep(120);
check('R on the end screen retries', (await screen()) === 'play', `caught → running again in ${((Date.now() - caughtAt) / 1000).toFixed(2)} s; last feather lost to: ${stateB.result?.cause}`);
const courseRetry = await evaluate('window.__probe.course()');
check('R retries the very same course and counts the try', courseRetry.seed === courseB.seed && courseRetry.tries === courseB.tries + 1 && (await evaluate(signature)) === layoutB, `course #${courseB.seed % 10000}, try ${courseRetry.tries}, best so far ${courseRetry.best}`);

// Run B2: caught again on the same course; the end screen names the score to beat; then a new course by mouse.
for (let i = 0; i < 1200 && (await screen()) !== 'end'; i += 1) await sleep(50);
const newsRetry = await evaluate('window.__probe.news()');
check('the retry end screen carries the course goal', newsRetry?.course?.tries === courseRetry.tries && newsRetry.course.best >= courseB.best, JSON.stringify(newsRetry?.course));
await snap('B2-end-course-goal');
await sleep(700);
await click(829, 630);
check('click NEW RUN starts a new run', (await screen()) === 'play');
const courseNew = await evaluate('window.__probe.course()');
check('NEW RUN deals a different course', courseNew.seed !== courseB.seed && courseNew.tries === 1 && (await evaluate(signature)) !== layoutB, `course #${courseNew.seed % 10000}`);
await tap('Escape');
await sleep(120);
check('Escape pauses', (await screen()) === 'paused');
await click(640, 509);
check('click QUIT TO TITLE goes to the title', (await screen()) === 'title');
await snap('title-after-quit');
const record = await evaluate('window.__probe.record()');
check('best score and runs are kept', record.best > 0 && record.runs >= 2, `best ${record.best} runs ${record.runs} medals ${record.medals.join(',')}`);
await tap('Enter');
await sleep(300);
// Run C: never dash, so the farmer stays close and dives; jumping the dive should make him belly-flop.
await evaluate('window.__startBot({ skill: 1, sprintGap: 0, hide: false, seed: 9 })');
const runC = await playRun('C', null, 150);
const stateC = await evaluate('(() => { const s = window.__probe.state(); return { result: s.result, stats: s.stats }; })()');
check('run C: he winds up, dives, and belly-flops when Gus jumps it', runC.seen.windup && stateC.stats.flops > 0, `flops ${stateC.stats.flops}, ${stateC.result?.escaped ? 'escaped' : 'caught'} at ${Math.round(runC.info.time)}s`);
check('run C: he aims and throws carving knives, and Gus dodges them', runC.seen.aim && runC.seen.knife && stateC.stats.knifeDodges > 0, `dodged ${stateC.stats.knifeDodges}`);
await sleep(300);
await click(1165, 630);
check('click MENU on the end screen goes to the title', (await screen()) === 'title');

// Run D: an ordinary keyboard route: arrows and Space only, no hiding, a person's reaction time
// (0.22 s to notice the farmer's "!") and timing that wobbles ±60 ms on every press.
await sleep(300);
await tap('Enter');
await sleep(300);
await evaluate('window.__startBot({ skill: 1, hide: false, reaction: 0.22, jitter: 0.06, seed: 21 })');
let firstLife = null;
const opening = new Set();
const runD = await playRun('D', async (info) => {
  for (const at of [2.5, 4, 6, 10]) {
    if (info.time >= at && !opening.has(at)) {
      opening.add(at);
      await snap(`D-opening-${at}s`);
    }
  }
  if (!firstLife && info.time >= 30) {
    firstLife = await evaluate("(() => { const s = window.__probe.state(); return { jumped: s.cleared.has('jump'), ducked: s.cleared.has('duck'), feathers: s.turkey.feathers, metres: Math.round(s.turkey.x / 40), stage: s.stageIndex + 1, banner: s.banner }; })()");
    await snap('D-30s');
  }
}, 150);
check('first 30 s of an ordinary run: first jump and duck cleared, still running', firstLife?.jumped && firstLife.ducked && firstLife.feathers > 0, JSON.stringify(firstLife));
const stateD = await evaluate('(() => { const s = window.__probe.state(); return { result: s.result }; })()');
check('an ordinary keyboard route (no hiding, human timing) escapes', stateD.result?.escaped, stateD.result ? `${stateD.result.escaped ? 'ESCAPED' : 'CAUGHT'} in ${stateD.result.time.toFixed(1)} s, feathers ${stateD.result.feathers}, grade ${stateD.result.grade}` : 'no result');
const escapeSound = (await evaluate('window.__probe.sounds()')).find((s) => s.name === 'escaped');
check('the back-door escape passed through its open and slam frames, with its door cue heard (unmuted)', Boolean(runD.seen.doorOpen && runD.seen.doorSlam && escapeSound?.audible && !(await muted())), `door open at ${runD.seen.doorOpen?.toFixed(1)} s, slam at ${runD.seen.doorSlam?.toFixed(1)} s, cue ${JSON.stringify(escapeSound)}`);
await snap('D-end');

// Fixed seed, as a player uses it: ?seed=N with no ?rotate pins the course for every run, and
// pause RESTART, P then R, NEW RUN and the end screen's R all replay that same route.
await releaseAll();
await send('Page.navigate', { url: `${base}?probe&seed=777` });
for (let i = 0; i < 100 && !(await evaluate('Boolean(window.__probe)')); i += 1) await sleep(100);
await frames();
const layout = () => evaluate(signature);
await tap('Enter');
await sleep(200);
const fixedFirst = await evaluate('window.__probe.course()');
const fixedLayout = await layout();
check('?seed=N pins the first run to course N', fixedFirst.seed === 777 && fixedFirst.tries === 1, `course ${fixedFirst.seed}`);
await sleep(1500);
await tap('KeyP');
await click(640, 357);
const afterPauseRestart = await evaluate('window.__probe.course()');
check('pause RESTART replays the same route from the start', (await screen()) === 'play' && afterPauseRestart.seed === 777 && afterPauseRestart.tries === 2 && (await layout()) === fixedLayout && (await evaluate('window.__probe.state().time')) < 1, `try ${afterPauseRestart.tries}`);
await sleep(800);
await tap('KeyP');
await tap('KeyR');
const afterPauseR = await evaluate('window.__probe.course()');
check('P then R also replays the same route', (await screen()) === 'play' && afterPauseR.seed === 777 && afterPauseR.tries === 3, `try ${afterPauseR.tries}`);
for (let i = 0; i < 1200 && (await screen()) !== 'end'; i += 1) await sleep(50);
await sleep(700);
await snap('fixed-seed-end');
await click(829, 630);
const fixedNew = await evaluate('window.__probe.course()');
check('with ?seed=N, NEW RUN keeps course N too (pinned, not rotated)', (await screen()) === 'play' && fixedNew.seed === 777 && (await layout()) === fixedLayout, `course ${fixedNew.seed}, try ${fixedNew.tries}`);
for (let i = 0; i < 1200 && (await screen()) !== 'end'; i += 1) await sleep(50);
await sleep(700);
await tap('KeyR');
const fixedRetry = await evaluate('window.__probe.course()');
check('end-screen R on a pinned course replays it', (await screen()) === 'play' && fixedRetry.seed === 777 && fixedRetry.tries === fixedNew.tries + 1, `try ${fixedRetry.tries}`);
await releaseAll();

// The pumpkin trick, played with real keys on the normal game. The autopilot (never hiding)
// only carries Gus to the first pumpkin patch; from there the keys are pressed by hand: ↓ to
// become a pumpkin, then → either when the farmer's back is turned (the trick works) or while he
// is staring (too soon: he knows it is Gus and dives again).
const probe = (expression) => evaluate(`(() => { const s = window.__probe.state(); return ${expression}; })()`);
async function toPatch() {
  await evaluate(BOT);
  await evaluate('window.__startBot({ skill: 1, seed: 5, hide: false })');
  for (let i = 0; i < 2000 && !(await probe("s.hideCandidate?.kind === 'patch'")); i += 1) {
    const info = await evaluate('window.__decide()');
    if (info.c) await press(info.c);
    await sleep(8);
  }
  await evaluate('window.__bot = null');
  await releaseAll();
  return probe('({ t: s.time, gap: Math.round(s.farmer.gap), stage: s.stageIndex })');
}
const waitFor = async (expression, ms = 9000) => {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    if (await probe(expression)) return true;
    await sleep(16);
  }
  return false;
};
const reached = await toPatch();
await tap('ArrowDown', 60);
await frames();
const squat = await probe('({ disguised: s.turkey.disguised, hidden: s.turkey.hidden, mode: s.farmer.mode })');
check('↓ at a marked pumpkin patch turns Gus into a pumpkin within the first 10 s', squat.disguised && squat.hidden && reached.t < 10, `at ${reached.t.toFixed(1)} s, farmer ${reached.gap} px behind, then ${squat.mode}`);
const stared = await waitFor("s.farmer.mode === 'search' && s.farmer.facing === 1 && s.turkey.disguised");
await snap('P-stared');
const stillPumpkin = stared && (await waitFor("s.farmer.mode === 'search' && s.farmer.facing === -1"));
check('he comes over and stares at the pumpkin; holding still fools him', stared && stillPumpkin && (await probe('s.turkey.disguised')), '');
await snap('P-back-turned');
await tap('ArrowRight', 60);
await frames();
const trick = await probe('({ tricks: s.stats.tricks, hidden: s.turkey.hidden, mode: s.farmer.mode, gap: s.farmer.gap })');
await sleep(900);
const after = await probe('({ gap: s.farmer.gap, mode: s.farmer.mode })');
check('→ when his back turns: PUMPKIN TRICK, he is baffled and Gus gains ground', trick.tricks === 1 && !trick.hidden && trick.mode === 'confused' && after.gap > trick.gap + 60, `gap ${Math.round(trick.gap)} → ${Math.round(after.gap)} px`);
await snap('P-trick');
await tap('KeyP');
await frames();
await tap('KeyR');
await frames();
await toPatch();
await tap('ArrowDown', 60);
await frames();
await waitFor("s.farmer.mode === 'search' && s.farmer.facing === 1 && s.farmer.lookAge > 0.2");
await tap('ArrowRight', 60);
await frames();
const unmasked = await probe("({ tricks: s.stats.tricks, hidden: s.turkey.hidden, mode: s.farmer.mode, popup: s.fx.popups.some((p) => p.text === \"THAT'S NO PUMPKIN!\") })");
await snap('P-unmasked');
check('→ while he stares: unmasked, no trick, and he winds up to dive again', unmasked.tricks === 0 && !unmasked.hidden && unmasked.mode === 'windup' && unmasked.popup, JSON.stringify(unmasked));
const patchesUsed = await probe("s.course.entities.filter((e) => e.kind === 'patch' && e.used).length");
await tap('ArrowDown', 60);
await frames();
check('a used patch cannot be farmed again', !(await probe('s.turkey.disguised')) && patchesUsed >= 1);
await releaseAll();

await sleep(300);
const local = [...requests].filter((url) => url.startsWith(base)).map((url) => url.slice(base.length) || '/');
console.log(`  files the page loaded: ${local.length} (${local.join(', ')})`);
check('no page errors and no request outside the game', problems.length === 0, problems.join(' | '));
console.log(`\n${results.filter((r) => r.ok).length}/${results.length} checks passed; screenshots in ${out}`);
socket.close();
chrome.kill();
process.exit(results.every((r) => r.ok) ? 0 : 1);
