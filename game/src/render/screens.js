// The screens around the run: the title (Farmer Brumley, carving knife up and roasting pan ready,
// bearing down on Gus across the farmyard), how to play, pause, and the two endings, caught
// (carried to the oven by his feet) or escaped (free on a moonlit hill), each with the run's
// score, grade, medals and the buttons to go again.
import { GROUND_Y, TURKEY } from '../config.js';
import { MEDALS, tipFor } from '../scoring.js';
import { drawBackdrop } from './backdrops.js';
import { drawFarmer, drawFarmerRimmed } from './farmerArt.js';
import { box, circle, ellipse, glow, INK, limb, poly } from './ink.js';
import { drawText, measureText } from './lettering.js';
import { drawPropBack } from './propArt.js';
import { drawTurkeyRimmed } from './turkeyArt.js';

const G = GROUND_Y;

/** A menu button; the selected one lifts, turns gold and gets an arrow, and its label shrinks to fit beside it. */
export function drawButton(ctx, button, active) {
  const lift = active ? -4 : 0;
  box(ctx, INK, button.x, button.y + 7, button.w, button.h, 16, 0);
  box(ctx, active ? '#ffd23f' : '#fff4dc', button.x, button.y + lift, button.w, button.h, 16, 5);
  const left = button.x + (active ? 44 : 16);
  const right = button.x + button.w - 16;
  const base = button.h > 64 ? 30 : 24;
  const size = Math.min(base, (base * (right - left)) / measureText(button.label, base));
  if (active) drawText(ctx, '→', button.x + 16, button.y + button.h / 2 + lift, { size: 20, fill: '#b5332a', shadow: 0, outline: 0, ink: '#b5332a' });
  drawText(ctx, button.label, (left + right) / 2, button.y + button.h / 2 + lift, {
    size, align: 'center', fill: active ? '#7a1f16' : '#3a2016', shadow: 0, outline: 0, ink: active ? '#7a1f16' : '#3a2016',
  });
}

export function drawButtons(ctx, buttons, selected, hover) {
  buttons.forEach((button, i) => drawButton(ctx, button, hover ? hover === button.id : i === selected));
}

function roastingPan(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  poly(ctx, '#3c3f45', [-70, -10, 70, -10, 56, 34, -56, 34], 5);
  box(ctx, '#5b6068', -82, -18, 164, 14, 6, 4);
  box(ctx, '#5b6068', -96, -16, 22, 12, 5, 4);
  box(ctx, '#5b6068', 74, -16, 22, 12, 5, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(-56, -2, 80, 6);
  ctx.restore();
}

/** The logo, sized so the big line and its underline keep a clear margin inside `left`..`right`. */
function titleLogo(ctx, left, right, t) {
  const cx = (left + right) / 2;
  const size = Math.min(100, (100 * (right - left - 40)) / measureText('THE MENU', 100));
  const w = measureText('THE MENU', size);
  const bob = Math.sin(t * 2.2) * 3;
  ctx.save();
  ctx.translate(cx, bob);
  ctx.rotate(-0.025);
  box(ctx, 'rgba(70,24,10,0.42)', -w / 2 - 28, 34, w + 56, 254, 30, 0);
  drawText(ctx, 'NOT ON', 0, 84, { size: size * 0.6, align: 'center', fill: ['#fff7d6', '#ffd56a'], weight: 1.1 });
  drawText(ctx, 'THE MENU', 0, 172, { size, align: 'center', fill: ['#ffe066', '#f08a2c', '#c8392b'], weight: 1.15, wobble: 0.5 });
  limb(ctx, '#c8392b', [-w / 2 + 4, 236, w / 2 - 4, 232], 8, 4);
  drawText(ctx, 'HELP GUS DODGE THANKSGIVING DINNER!', 0, 270, { size: 17, align: 'center', fill: '#fff4dc' });
  ctx.restore();
}

const LEAF_COLORS = ['#e0662a', '#f0a23a', '#c8402a', '#ffd056'];

/** Autumn leaves drifting down and across, placed by the clock alone so a frame always repeats. */
function fallingLeaves(ctx, t, count) {
  for (let i = 0; i < count; i += 1) {
    const speed = 40 + (i % 5) * 14;
    const x = (i * 197 + t * (60 + (i % 3) * 25)) % 1400 - 60;
    const y = (i * 131 + t * speed) % 760 - 40 + Math.sin(t * 1.5 + i) * 18;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * (1 + (i % 4) * 0.4) + i);
    ctx.scale(1, 0.55 + 0.45 * Math.sin(t * 3 + i));
    ellipse(ctx, LEAF_COLORS[i % LEAF_COLORS.length], 0, 0, 13, 8, 0, 3);
    limb(ctx, '#7a3a14', [-12, 0, 12, 0], 2, 0);
    ctx.restore();
  }
}

/** The title scene; `clock` drives the run cycle and the scroll. */
export function drawTitle(ctx, view) {
  const t = view.clock;
  drawBackdrop(ctx, 0, 2600 + t * 90, 0, 1280, t);
  const shade = ctx.createLinearGradient(0, 0, 0, 330);
  shade.addColorStop(0, 'rgba(60,18,8,0.55)');
  shade.addColorStop(1, 'rgba(60,18,8,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 1280, 330);
  glow(ctx, 600, 430, 420, 'rgba(255,214,140,0.55)');
  fallingLeaves(ctx, t, 16);
  ellipse(ctx, 'rgba(42,18,10,0.3)', 260, G + 14, 170, 18, 0, 0);
  ellipse(ctx, 'rgba(42,18,10,0.3)', 640, G + 10, 120, 14, 0, 0);
  const farmerCycle = t * 1.5;
  drawFarmerRimmed(ctx, 250, G + 6, { pose: 'run', cycle: farmerCycle, t, scale: 1.52, gleam: 0.5 + 0.5 * Math.sin(t * 4) }, '#fff1d2', 7);
  const swing = Math.sin(farmerCycle * Math.PI * 2);
  roastingPan(ctx, 250 + (-40 - swing * 34) * 1.52 + 10, G - 150 * 1.52, 0.95);
  drawTurkeyRimmed(ctx, 650, G - 6, { pose: 'run', look: 'back', cycle: t * 2.3, t, scale: 1.72 }, '#fff1d2', 7);
  titleLogo(ctx, 590, 1236, t);
  drawButtons(ctx, view.buttons, view.selected, view.hover);
  const record = view.record;
  box(ctx, 'rgba(42,18,10,0.72)', 912, 584, 320, 92, 14, 4);
  drawText(ctx, `BEST  ${record.best}`, 932, 612, { size: 22, fill: '#ffe066' });
  drawText(ctx, `MEDALS  ${record.medals.length}/${MEDALS.length}`, 932, 650, { size: 22, fill: '#9fd8ff' });
  box(ctx, 'rgba(42,18,10,0.72)', 20, 620, 600, 68, 14, 4);
  drawText(ctx, 'SPACE JUMP    ↓ DUCK / HIDE    ← → SPEED', 40, 641, { size: 16, fill: '#fff4dc' });
  drawText(ctx, "GOAL: OUT THE KITCHEN'S BACK DOOR!", 40, 669, { size: 15, fill: '#ffe066' });
}

function keycap(ctx, x, y, label) {
  const w = Math.max(44, measureText(label, 18) + 26);
  box(ctx, INK, x, y - 18, w, 42, 9, 0);
  box(ctx, '#fff4dc', x, y - 22, w, 40, 9, 4);
  drawText(ctx, label, x + w / 2, y - 2, { size: 18, align: 'center', fill: '#3a2016', shadow: 0, outline: 0, ink: '#3a2016' });
  return w;
}

const HOWTO = [
  [['→', 'D'], 'DASH: BURNS STAMINA, GAINS GROUND ON HIM'],
  [['←', 'A'], 'BRAKE: WAIT OUT THE OVEN AND THE CHOPPER'],
  [['SPACE', '↑'], 'JUMP: HOLD FOR HEIGHT, PRESS AGAIN TO FLAP'],
  [['↓', 'S'], 'DUCK: UNDER BEAMS, WASHING AND HIGH KNIVES'],
  [['↓'], 'AT HAY, CRATES OR A TABLE: HIDE. IF HE DID NOT'],
  [[], 'SEE YOU GO IN, HE SEARCHES: SLIP OUT WHEN HIS BACK TURNS'],
  [[], 'JUMP HIS DIVE AND HE BELLY-FLOPS. CORN REFILLS DASH.'],
  [['P', 'M', 'R'], 'PAUSE  /  SOUND  /  RETRY THE SAME COURSE'],
];

export function drawHowto(ctx, view) {
  drawTitle(ctx, { ...view, buttons: [] });
  ctx.fillStyle = 'rgba(20,8,4,0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  box(ctx, '#3a2016', 110, 40, 1060, 548, 24, 6);
  box(ctx, null, 124, 54, 1032, 520, 18, 3);
  drawText(ctx, 'HOW TO ESCAPE', 640, 92, { size: 44, align: 'center', fill: ['#ffe066', '#f08a2c'] });
  HOWTO.forEach(([keys, text], i) => {
    const y = 160 + i * 52;
    let x = 160;
    for (const key of keys) x += keycap(ctx, x, y, key) + 10;
    drawText(ctx, text, 340, y - 2, { size: 19, fill: i === 6 ? '#7cf2c2' : '#fff4dc' });
  });
  drawText(ctx, '3 FEATHERS. LOSE THEM ALL: DINNER.', 640, 562, { size: 18, align: 'center', fill: '#ff9a7a' });
  drawButtons(ctx, view.buttons, view.selected, view.hover);
}

export function drawPause(ctx, view) {
  ctx.fillStyle = 'rgba(20,8,4,0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  box(ctx, '#3a2016', 430, 120, 420, 470, 24, 6);
  drawText(ctx, 'PAUSED', 640, 186, { size: 54, align: 'center', fill: ['#ffe066', '#f08a2c'] });
  drawButtons(ctx, view.buttons, view.selected, view.hover);
}

function caughtScene(ctx, t) {
  drawBackdrop(ctx, 2, 15200, 0, 1280, t);
  drawPropBack(ctx, { kind: 'oven', x: 0, w: 210, offset: 1.9 - (t % 0.5) }, 470, G, 0);
  ctx.fillStyle = 'rgba(30,8,4,0.35)';
  ctx.fillRect(0, 0, 1280, 720);
  glow(ctx, 560, 480, 300, 'rgba(255,120,40,0.5)');
  roastingPan(ctx, 470, G - 20, 1.25);
  const sway = Math.sin(t * 3) * 0.08;
  drawFarmerRimmed(ctx, 210, G + 6, { pose: 'carry', t, scale: 1.22, gleam: 0.6 }, '#fff8ea', 6);
  ctx.save();
  ctx.translate(210 + 136 * 1.22, G + 6 - 300 * 1.22);
  ctx.rotate(sway);
  drawTurkeyRimmed(ctx, 0, 0, { pose: 'carried', t, scale: 1.05, mood: 'scared' }, '#fff8ea', 6);
  ctx.restore();
}

/** A firework of autumn sparks: rays that burst out from (x, y) and fade, on a loop of `period` seconds. */
function firework(ctx, x, y, t, period, colors) {
  const k = (t % period) / period;
  if (k > 0.7) return;
  const p = k / 0.7;
  const r = 30 + 80 * Math.sqrt(p);
  ctx.save();
  ctx.globalAlpha = 1 - p * p;
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * Math.PI * 2;
    ctx.strokeStyle = colors[i % colors.length];
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55 + p * 20);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r + p * 30);
    ctx.stroke();
  }
  ctx.restore();
  glow(ctx, x, y, r * 1.2, 'rgba(255,210,120,0.35)', 1 - p);
}

function corn(ctx, x, y) {
  for (let i = -2; i <= 2; i += 1) limb(ctx, '#d9a64a', [x, y, x + i * 9, y - 70 - Math.abs(i) * -6], 6, 3);
  limb(ctx, '#7a3a14', [x - 16, y - 30, x + 16, y - 30], 5, 2);
}

/** The payoff: Gus cheering on a moonlit hilltop, fireworks overhead, the farmer fuming far behind. */
function escapedScene(ctx, t) {
  drawBackdrop(ctx, 3, 20000, 0, 1280, t);
  glow(ctx, 380, 360, 420, 'rgba(255,236,190,0.5)');
  circle(ctx, '#fff6d8', 380, 360, 215, 0);
  circle(ctx, 'rgba(230,214,170,0.6)', 230, 300, 30, 0);
  circle(ctx, 'rgba(230,214,170,0.6)', 540, 420, 24, 0);
  circle(ctx, 'rgba(230,214,170,0.6)', 500, 240, 16, 0);
  firework(ctx, 150, 260, t, 1.6, ['#ffd23f', '#e8772e', '#fff4dc']);
  firework(ctx, 600, 230, t + 0.7, 1.9, ['#ff6b4a', '#ffd23f', '#9dffd9']);
  firework(ctx, 560, 420, t + 1.2, 2.2, ['#f0a23a', '#fff4dc', '#c8402a']);
  ellipse(ctx, '#202b4c', 120, 700, 420, 200, 0, 5);
  ellipse(ctx, '#2c3b62', 380, 760, 360, 230, 0, 5);
  box(ctx, '#a8492b', 30, 520, 120, 100, 4, 4);
  poly(ctx, '#7a2f1e', [20, 520, 90, 466, 160, 520], 4);
  box(ctx, '#ffd27a', 66, 560, 44, 60, 3, 4);
  glow(ctx, 88, 580, 110, 'rgba(255,190,90,0.7)');
  drawFarmer(ctx, 88, 622, { pose: 'fist', t, scale: 0.42 });
  drawText(ctx, '!!', 120, 430 + Math.sin(t * 12) * 3, { size: 28, fill: '#ff6b4a' });
  corn(ctx, 220, 580);
  for (const [x, y, r] of [[560, 590, 26], [600, 600, 20], [250, 600, 18]]) {
    ellipse(ctx, '#e8772e', x, y, r * 1.2, r, 0, 4);
    limb(ctx, '#4f7a2a', [x, y - r, x + 4, y - r - 10], 5, 2);
  }
  fallingLeaves(ctx, t, 10);
  const hop = Math.abs(Math.sin(t * 5)) * -16;
  ellipse(ctx, 'rgba(10,14,30,0.45)', 380, 552, 90, 14, 0, 0);
  drawTurkeyRimmed(ctx, 380, 548 + hop, { pose: 'cheer', t, scale: 1.75, mood: 'happy' }, '#ffe9a8', 8);
  ctx.save();
  ctx.strokeStyle = '#fff4dc';
  ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  for (const [a, len] of [[-2.6, 40], [-2.2, 30], [-0.6, 30], [-0.95, 40]]) {
    ctx.beginPath();
    ctx.moveTo(380 + Math.cos(a) * 210, 360 + Math.sin(a) * 150);
    ctx.lineTo(380 + Math.cos(a) * (210 + len), 360 + Math.sin(a) * (150 + len));
    ctx.stroke();
  }
  ctx.restore();
}

/** The same-course goal: which course this was, how many tries, and the score to beat on it. */
function courseLine(ctx, course) {
  if (!course) return;
  const id = String(course.id).padStart(4, '0');
  if (course.beaten) drawText(ctx, `COURSE #${id} RECORD! BEAT ${course.toBeat}`, 916, 226, { size: 15, align: 'center', fill: '#7cf2c2' });
  else if (course.tries > 1) drawText(ctx, `COURSE #${id}  TRY ${course.tries}  TO BEAT: ${course.best}`, 916, 226, { size: 15, align: 'center', fill: '#9fd8ff' });
  else drawText(ctx, `COURSE #${id}  R: RETRY IT`, 916, 226, { size: 15, align: 'center', fill: '#9fd8ff' });
}

function statRow(ctx, x, y, label, value) {
  drawText(ctx, label, x, y, { size: 16, fill: '#e9c9a0' });
  drawText(ctx, value, x + 220, y, { size: 22, align: 'right', fill: '#fff4dc' });
}

function medalBadge(ctx, x, y, medal, state) {
  const colors = { now: '#ffd23f', before: '#c9a04a', never: '#5a4436' };
  circle(ctx, colors[state], x, y, 30, 5);
  circle(ctx, null, x, y, 21, 3);
  drawText(ctx, state === 'never' ? '?' : medal.name[0], x, y, { size: 24, align: 'center', fill: state === 'never' ? '#9a8070' : '#7a1f16', shadow: 0 });
  drawText(ctx, medal.name, x, y + 46, { size: 12, align: 'center', fill: state === 'never' ? '#9a8070' : '#fff4dc', shadow: 0, outline: 2 });
}

export function drawEnd(ctx, view) {
  const { result, news, record, clock: t } = view;
  if (result.escaped) escapedScene(ctx, t);
  else caughtScene(ctx, t);
  const title = result.escaped ? 'ESCAPED!' : 'CAUGHT!';
  drawText(ctx, title, 340, 92, { size: 96, align: 'center', fill: result.escaped ? ['#fff7b0', '#ffc23a', '#e8771e'] : ['#ffd0b0', '#ff5a3c', '#b11f16'], weight: 1.15, wobble: 0.6 });
  drawText(ctx, result.escaped ? 'NOT ON THE MENU THIS YEAR!' : 'GUS IS ON THE MENU...', 340, 170, { size: 26, align: 'center', fill: '#fff4dc' });

  box(ctx, 'rgba(42,18,10,0.94)', 700, 40, 548, 650, 24, 6);
  drawText(ctx, 'SCORE', 730, 72, { size: 18, fill: '#e9c9a0' });
  drawText(ctx, String(result.score), 730, 136, { size: 60, fill: ['#fff7d6', '#ffc84a'] });
  if (news.best) {
    ctx.save();
    ctx.translate(800, 186);
    ctx.rotate(-0.06);
    box(ctx, '#ff6b4a', -70, -20, 170, 40, 10, 4);
    drawText(ctx, 'NEW BEST!', 15, 0, { size: 22, align: 'center', fill: '#fff4dc', shadow: 0 });
    ctx.restore();
  } else drawText(ctx, `BEST ${record.best}`, 730, 186, { size: 20, fill: '#ffe066' });
  circle(ctx, '#fff4dc', 1160, 128, 64, 6);
  circle(ctx, null, 1160, 128, 52, 3);
  drawText(ctx, result.grade, 1160, 126, { size: 70, align: 'center', fill: result.grade === 'S' ? ['#ffe066', '#e8771e'] : '#b5332a', shadow: 0 });
  drawText(ctx, 'GRADE', 1160, 214, { size: 16, align: 'center', fill: '#e9c9a0' });

  const metres = `${result.metres} M`;
  const time = `${result.time.toFixed(1)} S`;
  statRow(ctx, 730, 262, 'DISTANCE', metres);
  statRow(ctx, 990, 262, 'TIME', result.escaped ? time : '--');
  statRow(ctx, 730, 304, 'CORN', String(result.corn));
  statRow(ctx, 990, 304, 'FEATHERS', `${result.feathers}/${TURKEY.feathers}`);
  statRow(ctx, 730, 346, 'BELLY FLOPS', String(result.flops));
  statRow(ctx, 990, 346, 'SNEAKS', String(result.sneaks));
  if (result.bonus) drawText(ctx, `ESCAPE BONUS +${result.bonus}`, 974, 396, { size: 20, align: 'center', fill: '#7cf2c2' });
  else drawText(ctx, tipFor(result.cause), 974, 396, { size: 17, align: 'center', fill: '#ffb38a' });

  drawText(ctx, 'MEDALS', 974, 440, { size: 18, align: 'center', fill: '#e9c9a0' });
  MEDALS.forEach((medal, i) => {
    const state = result.medals.includes(medal.id) ? 'now' : record.medals.includes(medal.id) ? 'before' : 'never';
    medalBadge(ctx, 800 + i * 116, 494, medal, state);
    if (news.medals.includes(medal.id)) drawText(ctx, 'NEW!', 800 + i * 116 + 26, 466, { size: 14, fill: '#7cf2c2' });
  });
  const next = MEDALS.find((medal) => !record.medals.includes(medal.id));
  if (next) drawText(ctx, `NEXT: ${next.detail}`, 974, 570, { size: 15, align: 'center', fill: '#9fd8ff' });
  if (news.furthest && !news.best && !result.escaped) drawText(ctx, 'FURTHEST YET!', 1000, 186, { size: 18, fill: '#7cf2c2' });
  courseLine(ctx, news.course);
  const ready = view.endReady ?? 1;
  ctx.save();
  ctx.globalAlpha = 0.4 + 0.6 * ready;
  drawButtons(ctx, view.buttons, view.selected, view.hover);
  ctx.restore();
  drawText(ctx, 'ENTER: NEW RUN     R: SAME COURSE     ESC: MENU', 974, 680, { size: 12, align: 'center', fill: '#e9c9a0', shadow: 0, outline: 2 });
}
