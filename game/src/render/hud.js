// The heads-up display and the cues drawn into the scene: tail feathers left (lives), the DASH
// stamina bar, the course track (farmyard, barn, kitchen) with Gus and the farmer on it, the
// farmer's eye (spotted, searching, unseen), score and streak, the farmer's distance when he is
// off screen, and the prompts that teach each danger the first time it shows up.
import { FARMER, GROUND_Y, PIXELS_PER_METRE, TURKEY, VIEW } from '../config.js';
import { MODE_SEARCH, MODE_THROW, MODE_WINDUP } from '../farmer.js';
import { COURSE_LENGTH, STAGES } from '../stages.js';
import { box, circle, clamp01, easeBack, ellipse, INK, limb, poly } from './ink.js';
import { drawText, measureText } from './lettering.js';

const STAGE_COLORS = ['#e8a33c', '#9a2f25', '#2f8a8a'];

export function featherIcon(ctx, x, y, filled, size = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.rotate(0.35);
  if (filled) {
    ellipse(ctx, '#b14a20', 0, 0, 13, 30, 0, 4);
    ellipse(ctx, '#e39a35', 0, 4, 8, 20, 0, 0);
    ellipse(ctx, '#f3e0b5', 0, -22, 9, 9, 0, 3);
  } else {
    ctx.globalAlpha = 0.45;
    ellipse(ctx, '#3a2016', 0, 0, 13, 30, 0, 4);
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 34);
  ctx.lineTo(0, -26);
  ctx.stroke();
  ctx.restore();
}

export function eyeIcon(ctx, x, y, open, color) {
  if (open) {
    ctx.beginPath();
    ctx.moveTo(x - 26, y);
    ctx.quadraticCurveTo(x, y - 24, x + 26, y);
    ctx.quadraticCurveTo(x, y + 24, x - 26, y);
    ctx.fillStyle = '#fff4dc';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    circle(ctx, color, x, y, 9, 3.5);
    circle(ctx, INK, x, y, 4, 0);
  } else {
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(x - 24, y - 2);
    ctx.quadraticCurveTo(x, y + 14, x + 24, y - 2);
    ctx.stroke();
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + i * 12, y + 6);
      ctx.lineTo(x + i * 15, y + 14);
      ctx.stroke();
    }
  }
}

/** A speech-bubble label pointing down at (x, y). */
export function bubble(ctx, x, y, text, { fill = '#fff4dc', color = '#2a120a', size = 22, pulse = 0 } = {}) {
  const s = 1 + pulse * 0.08;
  const w = measureText(text, size) + 34;
  const h = size + 24;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  poly(ctx, fill, [-12, -2, 12, -2, 0, 14], 4);
  box(ctx, fill, -w / 2, -h - 2, w, h, 12, 4);
  poly(ctx, fill, [-10, -6, 10, -6, 0, 9], 0);
  drawText(ctx, text, 0, -h / 2 - 2, { size, align: 'center', fill: color, outline: 0, shadow: 0, ink: color });
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  box(ctx, 'rgba(42,18,10,0.72)', x, y, w, h, 16, 4);
}

/** A small flag on the track where the furthest run so far ended: something to beat next time. */
function furthestFlag(ctx, x, y, w, metres) {
  const k = (metres * PIXELS_PER_METRE) / COURSE_LENGTH;
  if (metres <= 0 || k >= 0.99) return;
  const fx = x + k * w;
  limb(ctx, '#fff4dc', [fx, y + 30, fx, y - 14], 3, 2);
  poly(ctx, '#7cf2c2', [fx, y - 14, fx + 18, y - 9, fx, y - 3], 3);
  drawText(ctx, 'BEST', fx + 4, y + 40, { size: 10, align: 'center', fill: '#7cf2c2', shadow: 0, outline: 2 });
}

function track(ctx, state, furthest) {
  const x = 420;
  const y = 30;
  const w = 440;
  const h = 26;
  panel(ctx, x - 16, y - 16, w + 32, h + 64);
  let cursor = x;
  STAGES.forEach((stage, i) => {
    const sw = (stage.length / COURSE_LENGTH) * w;
    box(ctx, STAGE_COLORS[i], cursor, y, sw, h, i === 0 ? 10 : i === 2 ? 10 : 0, 0);
    drawText(ctx, stage.id === 'farmyard' ? 'FARM' : stage.id.toUpperCase(), cursor + sw / 2, y + h / 2, { size: 13, align: 'center', fill: '#fff4dc', shadow: 0, outline: 2 });
    cursor += sw;
  });
  box(ctx, null, x, y, w, h, 10, 4);
  furthestFlag(ctx, x, y, w, furthest);
  box(ctx, '#2f6f73', x + w + 2, y - 8, 20, 40, 3, 4);
  circle(ctx, '#ffe066', x + w + 16, y + 12, 3, 0);
  const farmerX = x + clamp01((state.turkey.x - state.farmer.gap) / COURSE_LENGTH) * w;
  box(ctx, '#eec35c', farmerX - 14, y - 12, 28, 14, 5, 3.5);
  box(ctx, '#eec35c', farmerX - 8, y - 22, 16, 12, 4, 3.5);
  const gusX = x + clamp01(state.turkey.x / COURSE_LENGTH) * w;
  poly(ctx, '#9ec3e6', [gusX - 7, y + h + 2, gusX + 7, y + h + 2, gusX, y + h - 8], 3);
  circle(ctx, '#9ec3e6', gusX, y + h + 10, 9, 3.5);
  ellipse(ctx, '#e2363b', gusX + 7, y + h + 16, 3.5, 5.5, 0, 2.5);
  circle(ctx, INK, gusX + 2, y + h + 8, 2.2, 0);
}

function sightStatus(ctx, state, t) {
  const farmer = state.farmer;
  const x = 560;
  const y = 90;
  let label = 'UNSEEN';
  let color = '#9fd8ff';
  let open = false;
  if (state.turkey.hidden && farmer.mode === MODE_SEARCH) {
    label = farmer.facing === 1 ? 'HE IS LOOKING...' : 'HIS BACK IS TURNED!';
    color = farmer.facing === 1 ? '#ffd36b' : '#7cf2c2';
    open = farmer.facing === 1;
  } else if (state.turkey.hidden) {
    label = 'HIDING';
  } else if (farmer.sees) {
    label = 'SPOTTED!';
    color = '#ff6b4a';
    open = true;
  }
  eyeIcon(ctx, x, y, open, color);
  const pulse = label === 'SPOTTED!' ? 1 + Math.sin(t * 12) * 0.05 : 1;
  drawText(ctx, label, x + 40, y, { size: 22 * pulse, fill: color });
}

function lives(ctx, state) {
  panel(ctx, 18, 14, 262, 112);
  for (let i = 0; i < TURKEY.feathers; i += 1) featherIcon(ctx, 52 + i * 46, 54, i < state.turkey.feathers, 0.95);
  drawText(ctx, 'DASH', 36, 104, { size: 16, fill: '#ffe9b0' });
  const bx = 96;
  const k = state.turkey.stamina / TURKEY.staminaMax;
  box(ctx, '#3a2016', bx, 92, 166, 24, 8, 4);
  if (k > 0.02) box(ctx, k < 0.25 ? '#ff6b4a' : state.turkey.sprinting ? '#fff07a' : '#ffd23f', bx + 3, 95, 160 * k, 18, 6, 0);
  box(ctx, null, bx, 92, 166, 24, 8, 4);
}

/**
 * Score, distance and streak each own a fixed slot: the score right-aligned on its own line, the
 * distance right-aligned under it with its label on the left, and the streak as a separate badge
 * below the panel, so no value can run into another whatever its length.
 */
function score(ctx, shown, state) {
  panel(ctx, 1010, 14, 252, 112);
  drawText(ctx, 'SCORE', 1030, 32, { size: 15, fill: '#ffe9b0' });
  drawText(ctx, String(shown), 1244, 66, { size: 36, align: 'right', fill: ['#fff7d6', '#ffc84a'] });
  drawText(ctx, 'RUN', 1030, 106, { size: 15, fill: '#ffe9b0' });
  drawText(ctx, `${Math.floor(state.turkey.x / PIXELS_PER_METRE)} M`, 1244, 106, { size: 18, align: 'right', fill: '#fff4dc' });
  if (state.streak > 1) {
    box(ctx, '#1f6b55', 1102, 134, 160, 34, 12, 4);
    drawText(ctx, `STREAK ×${state.streak}`, 1182, 151, { size: 17, align: 'center', fill: '#9dffd9' });
  }
}

/** The two small round buttons at the bottom right: pause and sound. */
export function drawCornerButtons(ctx, muted, hover) {
  for (const [id, x] of [['pause', 1172], ['mute', 1230]]) {
    circle(ctx, hover === id ? '#ffe066' : '#fff4dc', x, 668, 24, 4);
    if (id === 'pause') {
      box(ctx, INK, x - 9, 656, 6, 24, 2, 0);
      box(ctx, INK, x + 3, 656, 6, 24, 2, 0);
    } else {
      poly(ctx, INK, [x - 12, 662, x - 5, 662, x + 4, 654, x + 4, 682, x - 5, 674, x - 12, 674], 0);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      if (muted) {
        ctx.moveTo(x + 8, 661);
        ctx.lineTo(x + 16, 675);
        ctx.moveTo(x + 16, 661);
        ctx.lineTo(x + 8, 675);
      } else ctx.arc(x + 6, 668, 9, -0.9, 0.9);
      ctx.stroke();
    }
  }
}

export function drawHud(ctx, state, shown, muted, hover, t, furthest = 0) {
  lives(ctx, state);
  track(ctx, state, furthest);
  sightStatus(ctx, state, t);
  score(ctx, shown, state);
  drawCornerButtons(ctx, muted, hover);
  const farmerScreen = TURKEY.screenX - state.farmer.gap;
  if (farmerScreen < -70 && !state.turkey.hidden) {
    box(ctx, 'rgba(42,18,10,0.72)', 10, 400, 118, 70, 14, 4);
    box(ctx, '#eec35c', 28, 420, 40, 18, 6, 3.5);
    box(ctx, '#eec35c', 36, 406, 24, 18, 5, 3.5);
    circle(ctx, '#f1ad84', 48, 450, 12, 3.5);
    drawText(ctx, `${Math.round(state.farmer.gap / PIXELS_PER_METRE)}M`, 80, 438, { size: 20, fill: '#fff4dc' });
  }
}

/** Cues drawn in the scene itself: threat warnings, hide prompts and first-time hints. */
export function drawCues(ctx, state, camX, t) {
  const turkey = state.turkey;
  const farmer = state.farmer;
  const gx = turkey.x - camX;
  const farmerSX = gx - farmer.gap;
  if (farmer.mode === MODE_THROW && !turkey.hidden) {
    const y = GROUND_Y - (farmer.throwHigh ? 74 : 16);
    ctx.save();
    ctx.setLineDash([18, 14]);
    ctx.lineDashOffset = -t * 120;
    ctx.strokeStyle = 'rgba(255,70,50,0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(farmerSX + 60, y);
    ctx.lineTo(gx + 70, y);
    ctx.stroke();
    ctx.restore();
    bubble(ctx, gx, GROUND_Y - 200, farmer.throwHigh ? '↓ DUCK!' : '↑ JUMP!', { fill: '#ff6b4a', color: '#fff4dc', pulse: Math.sin(t * 20) });
  }
  if (farmer.mode === MODE_WINDUP) {
    const k = 1 - farmer.timer / FARMER.lungeWindup;
    drawText(ctx, '!', farmerSX + 20, GROUND_Y - 380, { size: 70 + k * 20, align: 'center', fill: ['#fff07a', '#ff6b4a'] });
    if (!turkey.hidden) bubble(ctx, gx, GROUND_Y - 200, 'JUMP HIS DIVE!', { fill: '#ffe066', pulse: Math.sin(t * 20) });
  }
  if (turkey.hidden && farmer.mode === MODE_SEARCH) {
    const go = farmer.facing === -1;
    bubble(ctx, gx, GROUND_Y - 170, go ? 'GO! →' : 'WAIT...', { fill: go ? '#7cf2c2' : '#fff4dc', pulse: go ? Math.sin(t * 16) : 0 });
    drawText(ctx, '?', farmerSX + 40, GROUND_Y - 390 + Math.sin(t * 5) * 6, { size: 56, align: 'center', fill: '#ffe066' });
  }
  if (state.hideCandidate && !turkey.hidden) {
    const spot = state.hideCandidate;
    const seen = farmer.sees;
    bubble(ctx, spot.x + spot.w / 2 - camX, GROUND_Y - 150, seen ? '↓ HIDE?  HE CAN SEE YOU' : '↓ HIDE', { fill: seen ? '#ffd0b0' : '#9fd8ff', size: seen ? 18 : 22, pulse: seen ? 0 : Math.sin(t * 8) * 0.5 });
  }
  for (const entity of state.course.entities) {
    const sx = entity.x - camX;
    if (sx > VIEW.width + 50) break;
    if (!entity.hint || entity.passed || sx < gx - 40 || sx > gx + 720) continue;
    bubble(ctx, sx + entity.w / 2, GROUND_Y - (entity.kind === 'oven' ? 290 : entity.kind === 'chopper' ? 450 : 270), entity.hint, { size: 20 });
  }
}

/** The stage title card that sweeps in when Gus reaches a new stage. */
export function drawBanner(ctx, state) {
  if (state.banner <= 0) return;
  const p = 1 - state.banner / 2.6;
  const enter = easeBack(clamp01(p / 0.22));
  const leave = clamp01((p - 0.8) / 0.2);
  const stage = STAGES[state.stageIndex];
  const x = 640 + (1 - enter) * 900 - leave * 900;
  ctx.save();
  ctx.globalAlpha = 1 - leave;
  box(ctx, 'rgba(42,18,10,0.78)', x - 330, 136, 660, 150, 22, 5);
  drawText(ctx, `STAGE ${state.stageIndex + 1} OF 3`, x, 160, { size: 18, align: 'center', fill: '#ffe9b0' });
  drawText(ctx, stage.title, x, 216, { size: 54, align: 'center', fill: ['#fff7d6', STAGE_COLORS[state.stageIndex] === '#9a2f25' ? '#ff8a5a' : STAGE_COLORS[state.stageIndex]], wobble: 0.6 });
  drawText(ctx, stage.tagline, x, 264, { size: 20, align: 'center', fill: '#9fd8ff' });
  ctx.restore();
}
