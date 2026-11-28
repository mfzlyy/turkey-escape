// Headless balance check: plays many seeded runs with the autopilot at a few skill levels and
// prints how often Gus escapes, where he gets caught, what hits him and what a run scores.
//   node tools/balance.mjs [runs]
import { createAutopilot } from '../game/src/autopilot.js';
import { STEP } from '../game/src/config.js';
import { STAGES } from '../game/src/stages.js';
import { createWorld, PHASE_RUN } from '../game/src/world.js';

const runs = Number(process.argv[2] ?? 120);
// reaction and jitter model a person: late to notice the farmer's "!", and never quite on the beat.
const profiles = [
  { name: 'expert', skill: 0.99, hide: true },
  { name: 'good', skill: 0.95, hide: true },
  { name: 'casual', skill: 0.88, hide: false },
  { name: 'player (0.22s reaction, ±60ms timing)', skill: 0.97, hide: false, reaction: 0.22, jitter: 0.06 },
  { name: 'new player (0.28s reaction, ±90ms, 8% misreads)', skill: 0.92, hide: false, reaction: 0.28, jitter: 0.09 },
];

for (const profile of profiles) {
  let escapes = 0;
  let score = 0;
  let time = 0;
  const caughtIn = STAGES.map(() => 0);
  const hitsBy = {};
  const totals = { sneaks: 0, flops: 0, corn: 0, knifeDodges: 0 };
  const grades = {};
  for (let seed = 1; seed <= runs; seed += 1) {
    const world = createWorld(seed * 7919);
    const drive = createAutopilot({ ...profile, seed });
    const original = world.state.fx.popup;
    world.state.fx.popup = (x, y, text, ...rest) => {
      if (/OUCH|SCORCHED|CHOPPED|NICKED|YOINK|FOUND/.test(text)) {
        const near = world.state.course.entities.find((e) => Math.abs(e.x + e.w / 2 - world.state.turkey.x) < 160 && e.hit);
        const key = text === 'OUCH!' && near ? near.kind : text;
        hitsBy[key] = (hitsBy[key] ?? 0) + 1;
      }
      original(x, y, text, ...rest);
    };
    let steps = 0;
    while (world.state.phase === PHASE_RUN && steps < 60 * 240) {
      world.step(STEP, drive(world.state));
      steps += 1;
    }
    const result = world.state.result;
    if (!result) continue;
    grades[result.grade] = (grades[result.grade] ?? 0) + 1;
    if (result.escaped) {
      escapes += 1;
      time += result.time;
    } else caughtIn[result.stage] += 1;
    score += result.score;
    for (const key of Object.keys(totals)) totals[key] += result[key];
  }
  console.log(`\n${profile.name}: escaped ${escapes}/${runs}, mean score ${Math.round(score / runs)}, mean escape time ${(time / Math.max(1, escapes)).toFixed(1)}s`);
  console.log(`  caught in: ${STAGES.map((s, i) => `${s.id} ${caughtIn[i]}`).join(', ')}`);
  console.log(`  grades: ${JSON.stringify(grades)}`);
  console.log(`  hits: ${JSON.stringify(hitsBy)}`);
  console.log(`  per run: ${Object.entries(totals).map(([k, v]) => `${k} ${(v / runs).toFixed(2)}`).join(', ')}`);
}
