// How a run is scored and graded, the four medals worth chasing, and the record kept in this
// browser between visits: best score, fastest escape, medals won, runs played and the mute switch.
import { PIXELS_PER_METRE, SCORE, STORAGE_KEY, TURKEY } from './config.js';

export const MEDALS = [
  { id: 'unplucked', name: 'UNPLUCKED', detail: 'ESCAPE WITH ALL 3 FEATHERS', earned: (r) => r.escaped && r.feathers === TURKEY.feathers },
  { id: 'ghost', name: 'GHOST BIRD', detail: 'SNEAK AWAY TWICE IN ONE RUN', earned: (r) => r.sneaks >= 2 },
  { id: 'matador', name: 'MATADOR', detail: 'MAKE HIM BELLY-FLOP 3 TIMES', earned: (r) => r.flops >= 3 },
  { id: 'hoarder', name: 'CORN HOARDER', detail: 'GOBBLE 45 CORN IN ONE RUN', earned: (r) => r.corn >= 45 },
];

const JUMP_TIP = 'TIP: TAP SPACE JUST BEFORE IT';
const DUCK_TIP = 'TIP: HOLD ↓ UNDER OVERHEAD THINGS';
const TIPS = {
  fence: JUMP_TIP, pumpkins: JUMP_TIP, barrow: JUMP_TIP, forks: JUMP_TIP, pan: JUMP_TIP, barrel: JUMP_TIP, rollingPin: JUMP_TIP,
  laundry: DUCK_TIP, beam: DUCK_TIP, knifeRack: DUCK_TIP,
  oven: 'TIP: HOLD ← TILL THE OVEN SHUTS',
  chopper: 'TIP: GO UNDER WHILE THE KNIFE IS UP',
  knifeHigh: 'TIP: HIGH RED LINE MEANS ↓ DUCK',
  knifeLow: 'TIP: LOW RED LINE MEANS JUMP',
  dive: 'TIP: WHEN HE SHOUTS ! JUMP HIS DIVE',
  grab: 'TIP: HOLD → TO DASH CLEAR OF HIM',
  found: 'TIP: HIDE ONLY WHILE UNSEEN',
};

/** One line of advice aimed at whatever took Gus's last feather. */
export function tipFor(cause) {
  return TIPS[cause] ?? 'TIP: CORN REFILLS YOUR DASH';
}

export function createStats() {
  return { corn: 0, sneaks: 0, tricks: 0, flops: 0, knifeDodges: 0, hits: 0, timedPasses: 0, golden: 0, bestStreak: 0 };
}

export function distanceMetres(x) {
  return Math.max(0, Math.floor(x / PIXELS_PER_METRE));
}

/** The letter for a finished run: escapes earn C to S, a capture earns D or E by how far Gus got. */
export function gradeRun(result) {
  if (!result.escaped) return result.stage >= 2 ? 'D' : 'E';
  if (result.score >= 16500) return 'S';
  if (result.score >= 13500) return 'A';
  if (result.score >= 10500) return 'B';
  return 'C';
}

/** The run's final tally: the bonus for getting out, and the grade and medals it earns. */
export function finishRun(state, escaped) {
  const feathers = state.turkey.feathers;
  let bonus = 0;
  if (escaped) bonus = SCORE.escape + feathers * SCORE.featherBonus + Math.max(0, Math.round((SCORE.parTime - state.time) * SCORE.timeBonus));
  const result = {
    escaped,
    feathers,
    time: state.time,
    metres: distanceMetres(state.turkey.x),
    stage: state.stageIndex,
    cause: state.lastHurt ?? null,
    bonus,
    score: state.score + distanceMetres(state.turkey.x) * SCORE.metre + bonus,
    ...state.stats,
  };
  result.grade = gradeRun(result);
  result.medals = MEDALS.filter((medal) => medal.earned(result)).map((medal) => medal.id);
  return result;
}

export function loadRecord() {
  const blank = { best: 0, fastest: 0, furthest: 0, medals: [], runs: 0, escapes: 0, muted: false };
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
    return saved && typeof saved === 'object' ? { ...blank, ...saved } : blank;
  } catch {
    return blank;
  }
}

export function saveRecord(record) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Storage can be off (private windows): the record then lasts this visit only.
  }
}

/** Fold a finished run into the record; returns what was new (best score, fastest, medals). */
export function recordRun(record, result, save = true) {
  const news = { best: result.score > record.best, fastest: false, medals: result.medals.filter((id) => !record.medals.includes(id)) };
  record.runs += 1;
  if (news.best) record.best = result.score;
  news.furthest = result.metres > (record.furthest ?? 0);
  if (news.furthest) record.furthest = result.metres;
  if (result.escaped) {
    record.escapes += 1;
    news.fastest = !record.fastest || result.time < record.fastest;
    if (news.fastest) record.fastest = result.time;
  }
  record.medals = [...record.medals, ...news.medals];
  if (save) saveRecord(record);
  return news;
}
