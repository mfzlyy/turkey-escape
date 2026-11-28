// The screens around the run: the title (Farmer Brumley, carving knife up and roasting pan ready,
// bearing down on Gus across the farmyard), how to play, pause, and the two endings, caught
// (carried to the oven by his feet) or escaped (free on a moonlit hill), each with the run's
// score, grade, medals and the buttons to go again.
import { GROUND_Y, TURKEY } from '../config.js';
import { MEDALS, tipFor } from '../scoring.js';
import { drawBackdrop } from './backdrops.js';
import { drawFarmer, drawFarmerRimmed, drawLanternLight } from './farmerArt.js';
import { box, circle, ellipse, glow, INK, limb, poly } from './ink.js';
import { drawText, measureText } from './lettering.js';
import { drawPropBack } from './propArt.js';
import { drawTurkeyRimmed } from './turkeyArt.js';
import { printText, woodcutFrame } from './woodcut.js';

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

/**
 * The logo, sized so the big line and its underline keep a clear margin inside `left`..`right`,
 * pulled like a woodblock print straight onto the night sky: no panel behind it.
 */
function titleLogo(ctx, left, right, t) {
  const cx = (left + right) / 2;
  const size = Math.min(104, (104 * (right - left - 30)) / measureText('THE MENU', 104));
  const w = measureText('THE MENU', size);
  ctx.save();
  ctx.translate(cx, Math.sin(t * 2.2) * 2);
  ctx.rotate(-0.03);
  printText(ctx, 'NOT ON', 0, 78, { size: size * 0.62, fill: ['#fff7d6', '#ffd56a'] });
  printText(ctx, 'THE MENU', 0, 172, { size, fill: ['#ffe066', '#f08a2c', '#d8462e'], wobble: 0.5 });
  limb(ctx, '#d8462e', [-w / 2 + 10, 238, w / 2 - 10, 233], 7, 3);
  drawText(ctx, 'HELP GUS DODGE THANKSGIVING DINNER!', 0, 270, { size: 17, align: 'center', fill: '#fff4dc' });
  ctx.restore();
}

/** A farmhouse far off, porch lamp and windows lit warm against the cold night. */
function litFarmhouse(ctx, x, base, s) {
  ctx.save();
  ctx.translate(x, base);
  ctx.scale(s, s);
  glow(ctx, 70, -40, 120, 'rgba(255,190,90,0.35)');
  box(ctx, '#3b2a4a', 0, -150, 200, 150, 4, 4);
  poly(ctx, '#271c36', [-14, -150, 100, -230, 214, -150], 4);
  for (const wx of [24, 124]) {
    box(ctx, '#ffcf6a', wx, -120, 46, 46, 3, 4);
    limb(ctx, '#3b2a4a', [wx + 23, -120, wx + 23, -74], 4, 0);
  }
  box(ctx, '#2a1d30', 84, -70, 40, 70, 3, 4);
  box(ctx, '#ffe7a0', 92, -60, 24, 50, 3, 0);
  box(ctx, '#271c36', -10, -78, 220, 12, 3, 4);
  circle(ctx, '#fff1b8', 70, -60, 7, 3);
  ctx.restore();
}

/** An autumn tree cut from the night: dark foliage with a cold moon edge and a few warm leaves. */
function nightTree(ctx, x, base, s, warm) {
  ctx.save();
  ctx.translate(x, base);
  ctx.scale(s, s);
  box(ctx, '#1d1426', -9, -150, 18, 150, 4, 4);
  for (const [dx, dy, r] of [[-40, -170, 54], [36, -180, 60], [0, -230, 62]]) {
    circle(ctx, warm, dx, dy, r, 4);
    circle(ctx, 'rgba(255,236,190,0.18)', dx + r * 0.3, dy - r * 0.35, r * 0.55, 0);
  }
  ctx.restore();
}

/** The cover's stage: a huge harvest moon as a backplate, layered hills, a lit farmhouse, trees and the fence. */
function titleSet(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, G);
  sky.addColorStop(0, '#0b0e2c');
  sky.addColorStop(0.7, '#232a62');
  sky.addColorStop(1, '#3d335f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = 'rgba(255,244,214,0.75)';
  for (let s = 0; s < 70; s += 1) {
    const sx = (s * 389) % 1280;
    const sy = (s * 157) % 360;
    ctx.fillRect(sx, sy, 2, 2);
  }
  glow(ctx, MOON.x, MOON.y, MOON.r * 1.7, 'rgba(255,226,160,0.45)');
  circle(ctx, '#ffe8b0', MOON.x, MOON.y, MOON.r, 0);
  circle(ctx, 'rgba(226,190,130,0.45)', MOON.x - 90, MOON.y - 60, 40, 0);
  circle(ctx, 'rgba(226,190,130,0.45)', MOON.x + 110, MOON.y + 70, 28, 0);
  circle(ctx, 'rgba(226,190,130,0.35)', MOON.x + 40, MOON.y - 130, 18, 0);
  ellipse(ctx, '#1e2350', 1000, 640, 520, 150, 0, 0);
  ellipse(ctx, '#252a5a', 160, 650, 460, 140, 0, 0);
  litFarmhouse(ctx, 760, 560, 0.62);
  nightTree(ctx, 70, 600, 1.15, '#5a2a24');
  nightTree(ctx, 700, 590, 0.75, '#6a3a1e');
  nightTree(ctx, 890, 600, 0.95, '#4e2420');
  ctx.fillStyle = '#20142a';
  ctx.fillRect(0, G, 1280, 720 - G);
  for (let i = 0; i < 40; i += 1) {
    const gx = (i * 211) % 1280;
    limb(ctx, 'rgba(190,160,120,0.25)', [gx, G + 30 + (i % 4) * 20, gx + 30, G + 31 + (i % 4) * 20], 3, 0);
  }
  for (let px = -20; px < 1300; px += 120) box(ctx, '#3a2418', px, G - 84, 16, 84, 3, 3.5);
  for (const y of [G - 72, G - 40]) {
    box(ctx, '#4a2e1c', -10, y, 1300, 14, 3, 3.5);
    limb(ctx, 'rgba(255,232,180,0.55)', [-10, y + 2, 1290, y + 2], 2, 0);
  }
}

/** The moon the chase is staged against. */
const MOON = { x: 560, y: 300, r: 250 };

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

/** The title farmer's lantern flame as drawn last frame: its beam goes in under him. */
let titleLamp = null;

/** The title scene; `clock` drives the run cycle and the scroll. */
export function drawTitle(ctx, view) {
  const t = view.clock;
  // A chase on a diagonal: Brumley low on the left, lantern up and blade raised against the moon;
  // Gus mid-leap across the moon's face, heading up and out toward the title.
  titleSet(ctx, t);
  fallingLeaves(ctx, t, 8);
  drawPropBack(ctx, { kind: 'patch', x: 0, used: false }, 570, G, t);
  const farmerCycle = t * 1.5;
  if (titleLamp) drawLanternLight(ctx, titleLamp, 1, 700, G, 0.45);
  ellipse(ctx, 'rgba(8,6,16,0.55)', 200, G + 14, 160, 16, 0, 0);
  titleLamp = drawFarmerRimmed(ctx, 200, G + 10, { pose: 'run', cycle: farmerCycle, t, scale: 1.38, lantern: true, gleam: 0.5 + 0.5 * Math.sin(t * 4) }, '#ffe7b0', 6);
  const hop = Math.sin(t * 3) * 10;
  ellipse(ctx, 'rgba(8,6,16,0.45)', 660, G + 10, 90, 12, 0, 0);
  drawTurkeyRimmed(ctx, 650, 450 + hop, { pose: 'flap', look: 'back', cycle: t * 2.3, t, scale: 1.62 }, '#fff4dc', 7);
  titleLogo(ctx, 760, 1230, t);
  drawButtons(ctx, view.buttons, view.selected, view.hover);
  const record = view.record;
  box(ctx, 'rgba(18,12,24,0.82)', 912, 584, 320, 92, 14, 4);
  drawText(ctx, `BEST  ${record.best}`, 932, 612, { size: 22, fill: '#ffe066' });
  drawText(ctx, `MEDALS  ${record.medals.length}/${MEDALS.length}`, 932, 650, { size: 22, fill: '#9fd8ff' });
  box(ctx, 'rgba(18,12,24,0.82)', 24, 620, 600, 68, 14, 4);
  drawText(ctx, 'SPACE JUMP    ↓ DUCK / HIDE / BE A PUMPKIN    ← → SPEED', 44, 641, { size: 15, fill: '#fff4dc' });
  drawText(ctx, "GOAL: OUT THE KITCHEN'S BACK DOOR!", 44, 669, { size: 15, fill: '#ffe066' });
  woodcutFrame(ctx, 1280, 720, 12);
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
  [['↓'], 'AT HAY, CRATES OR A TABLE: HIDE WHERE HE CANNOT SEE'],
  [['↓'], 'AT A PUMPKIN PATCH: BE A PUMPKIN, EVEN IN HIS LIGHT'],
  [[], 'HOLD STILL; SLIP OUT WHEN HIS BACK TURNS. JUMP HIS DIVE!'],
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

/**
 * The payoff: the kitchen's back door flung open at the left edge, warm light pouring out over
 * Brumley stuck in the doorway shaking his fist, while Gus leaps free across a huge cold moon.
 */
function escapedScene(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, G);
  sky.addColorStop(0, '#0b0e2c');
  sky.addColorStop(1, '#2c2f66');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = 'rgba(255,244,214,0.75)';
  for (let s = 0; s < 60; s += 1) ctx.fillRect((s * 389) % 1280, (s * 157) % 380, 2, 2);
  glow(ctx, 450, 330, 400, 'rgba(255,230,170,0.45)');
  circle(ctx, '#fff1c4', 450, 330, 230, 0);
  circle(ctx, 'rgba(226,196,140,0.5)', 370, 260, 34, 0);
  circle(ctx, 'rgba(226,196,140,0.5)', 560, 400, 24, 0);
  firework(ctx, 560, 150, t, 1.6, ['#ffd23f', '#e8772e', '#fff4dc']);
  firework(ctx, 680, 300, t + 0.7, 1.9, ['#ff6b4a', '#ffd23f', '#9dffd9']);
  firework(ctx, 300, 140, t + 1.2, 2.2, ['#f0a23a', '#fff4dc', '#c8402a']);
  ellipse(ctx, '#1c2250', 640, 690, 620, 140, 0, 0);
  ctx.fillStyle = '#1a1226';
  ctx.fillRect(0, G, 1280, 720 - G);
  // The kitchen wall and its open back door, light spilling out across the yard.
  box(ctx, '#d9dde0', -10, 150, 200, G - 150, 0, 5);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255,190,90,0.32)';
  ctx.beginPath();
  ctx.moveTo(58, G);
  ctx.lineTo(166, G);
  ctx.lineTo(620, 720);
  ctx.lineTo(80, 720);
  ctx.fill();
  ctx.restore();
  const doorway = ctx.createLinearGradient(0, 330, 0, G);
  doorway.addColorStop(0, '#ffb24a');
  doorway.addColorStop(1, '#ffe7a0');
  box(ctx, '#2b2b3a', 50, 318, 124, G - 318, 0, 5);
  ctx.fillStyle = doorway;
  ctx.fillRect(58, 326, 108, G - 326);
  glow(ctx, 112, 470, 170, 'rgba(255,190,90,0.55)');
  poly(ctx, '#2f6f73', [166, 326, 236, 300, 236, G + 30, 166, G], 5);
  circle(ctx, '#e2a83f', 222, 470, 7, 3);
  const shake = Math.sin(t * 14) * 0.1;
  ctx.save();
  ctx.translate(112, G);
  ctx.rotate(shake * 0.3);
  drawFarmer(ctx, 0, 0, { pose: 'fist', t, scale: 0.62 });
  ctx.restore();
  drawText(ctx, '!!', 150, 300 + Math.sin(t * 12) * 3, { size: 34, fill: '#ff6b4a' });
  corn(ctx, 640, G + 6);
  for (const [x, y, r] of [[590, G + 6, 26], [700, G + 10, 20], [300, G + 14, 18]]) {
    ellipse(ctx, '#e8772e', x, y - r * 0.6, r * 1.2, r, 0, 4);
    limb(ctx, '#4f7a2a', [x, y - r * 1.6, x + 4, y - r * 1.6 - 10], 5, 2);
  }
  fallingLeaves(ctx, t, 8);
  // Gus mid-leap across the moon, motion arcs behind him.
  const k = (t * 0.9) % 1;
  const lift = Math.sin(k * Math.PI) * 60;
  ellipse(ctx, 'rgba(8,6,16,0.45)', 450, G + 8, 90 - lift * 0.5, 12, 0, 0);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,244,220,0.7)';
  ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  for (const dy of [-60, -10, 40]) {
    ctx.beginPath();
    ctx.moveTo(250, 470 + dy - lift * 0.4);
    ctx.quadraticCurveTo(310, 440 + dy - lift, 340, 440 + dy - lift);
    ctx.stroke();
  }
  ctx.restore();
  drawTurkeyRimmed(ctx, 450, 560 - lift, { pose: 'cheer', t, scale: 1.7, mood: 'happy' }, '#ffe9a8', 8);
}

/** The run's tally on a printed paper ticket: score and grade, three key numbers, tricks, medals. */
function resultCard(ctx, result, news, record) {
  const ink = '#2a1a12';
  const rust = '#a3311f';
  const text = (s, x, y, size, color = ink, align = 'left') => drawText(ctx, s, x, y, { size, align, fill: color, ink: color, shadow: 0, outline: 0.5 });
  ctx.save();
  ctx.translate(992, 380);
  ctx.rotate(-0.012);
  box(ctx, 'rgba(8,6,16,0.5)', -238, -194, 488, 400, 10, 0);
  box(ctx, '#f3e3c0', -244, -200, 488, 400, 10, 5);
  ctx.strokeStyle = 'rgba(42,26,18,0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(-230, -186, 460, 372);
  ctx.setLineDash([]);
  text('SCORE', -214, -166, 18, rust);
  text(String(result.score), -214, -116, 58);
  if (news.best) {
    ctx.save();
    ctx.translate(-120, -66);
    ctx.rotate(-0.08);
    box(ctx, rust, -76, -18, 152, 36, 6, 3);
    drawText(ctx, 'NEW BEST!', 0, 0, { size: 20, align: 'center', fill: '#fff4dc', shadow: 0, outline: 0 });
    ctx.restore();
  } else text(`BEST ${record.best}`, -214, -66, 18);
  circle(ctx, null, 168, -124, 56, 0);
  ctx.strokeStyle = rust;
  ctx.lineWidth = 6;
  ctx.stroke();
  drawText(ctx, result.grade, 168, -126, { size: 64, align: 'center', fill: rust, ink: rust, shadow: 0, outline: 0.5 });
  text('GRADE', 168, -52, 14, rust, 'center');
  const cells = [
    result.escaped ? ['TIME', `${result.time.toFixed(1)}S`] : ['DISTANCE', `${result.metres}M`],
    ['FEATHERS', `${result.feathers}/${TURKEY.feathers}`],
    ['CORN', String(result.corn)],
  ];
  cells.forEach(([label, value], i) => {
    const cx = -150 + i * 150;
    text(value, cx, -6, 30, ink, 'center');
    text(label, cx, 26, 13, rust, 'center');
  });
  const feats = [result.tricks > 0 && `PUMPKIN TRICKS ${result.tricks}`, result.sneaks > 0 && `SNEAKS ${result.sneaks}`, result.flops > 0 && `FLOPS ${result.flops}`].filter(Boolean);
  if (feats.length) text(feats.join('   '), 0, 64, 17, result.tricks > 0 ? '#c2571a' : ink, 'center');
  text(result.bonus ? `ESCAPE BONUS +${result.bonus}` : tipFor(result.cause), 0, 98, result.bonus ? 17 : 15, result.bonus ? '#2f6f73' : rust, 'center');
  MEDALS.forEach((medal, i) => {
    const state = result.medals.includes(medal.id) ? 'now' : record.medals.includes(medal.id) ? 'before' : 'never';
    const mx = -150 + i * 100;
    circle(ctx, { now: '#ffd23f', before: '#d9b25a', never: '#d8c8a8' }[state], mx, 138, 20, 3);
    text(state === 'never' ? '?' : medal.name[0], mx, 138, 18, state === 'never' ? '#9a8070' : '#7a1f16', 'center');
    if (news.medals.includes(medal.id)) text('NEW!', mx + 30, 120, 12, '#2f6f73', 'center');
  });
  courseLine(ctx, news.course);
  ctx.restore();
}

/** The same-course goal: which course this was, how many tries, and the score to beat on it. */
function courseLine(ctx, course) {
  if (!course) return;
  const id = String(course.id).padStart(4, '0');
  const style = (fill) => ({ size: 14, align: 'center', fill, ink: fill, shadow: 0, outline: 0.5 });
  if (course.beaten) drawText(ctx, `COURSE #${id} RECORD! BEAT ${course.toBeat}`, 0, 176, style('#2f6f73'));
  else if (course.tries > 1) drawText(ctx, `COURSE #${id}  TRY ${course.tries}  TO BEAT: ${course.best}`, 0, 176, style('#2a1a12'));
  else drawText(ctx, `COURSE #${id}  R: RETRY IT`, 0, 176, style('#2a1a12'));
}

export function drawEnd(ctx, view) {
  const { result, news, record, clock: t } = view;
  if (result.escaped) escapedScene(ctx, t);
  else caughtScene(ctx, t);
  printText(ctx, result.escaped ? 'ESCAPED!' : 'CAUGHT!', 640, 96, {
    size: 112,
    fill: result.escaped ? ['#fff7b0', '#ffc23a', '#e8771e'] : ['#ffd0b0', '#ff5a3c', '#b11f16'],
    gouge: result.escaped ? '#141a3a' : '#2a0c0a',
    wobble: 0.6,
  });
  drawText(ctx, result.escaped ? 'NOT ON THE MENU THIS YEAR!' : 'GUS IS ON THE MENU...', 640, 162, { size: 22, align: 'center', fill: '#fff4dc' });
  resultCard(ctx, result, news, record);
  if (news.furthest && !news.best && !result.escaped) drawText(ctx, 'FURTHEST YET!', 640, 192, { size: 18, align: 'center', fill: '#7cf2c2' });
  const ready = view.endReady ?? 1;
  ctx.save();
  ctx.globalAlpha = 0.4 + 0.6 * ready;
  drawButtons(ctx, view.buttons, view.selected, view.hover);
  ctx.restore();
  drawText(ctx, 'ENTER: NEW RUN     R: SAME COURSE     ESC: MENU', 974, 682, { size: 13, align: 'center', fill: '#f3e3c0', shadow: 0, outline: 2 });
  woodcutFrame(ctx, 1280, 720, 12);
}
