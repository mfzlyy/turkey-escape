// Gus, drawn: a stout brown body under a huge banded tail fan, a blue head with a red snood and
// wattle, wide worried eyes and orange legs that scissor as he runs. Poses: run, jump, flap,
// duck, hit, peek (hiding), carried (upside down by the feet) and cheer. The origin is between
// his feet on the floor, and he faces right.
import { circle, ellipse, INK, limb, poly, TAU } from './ink.js';
import { drawWithRim } from './silhouette.js';

const FEATHER_BANDS = [
  { r: 1, color: '#f3e0b5' },
  { r: 0.86, color: '#4a2210' },
  { r: 0.74, color: '#b14a20' },
  { r: 0.6, color: '#e39a35' },
  { r: 0.47, color: '#6b3017' },
];
const BODY = '#6e3419';
const BREAST = '#8f4720';
const WING = '#4d2310';
const LEG = '#f29b2b';
const HEAD = '#9ec3e6';
const RED = '#e2363b';
const BEAK = '#f7c845';

function tailFan(ctx, cx, cy, radius, from, to, count, sway) {
  for (const band of FEATHER_BANDS) {
    const r = radius * band.r;
    for (let i = 0; i < count; i += 1) {
      const a = from + ((to - from) * i) / (count - 1) + Math.sin(sway + i) * 0.03;
      const along = r * 0.52;
      ellipse(ctx, band.color, cx + Math.cos(a) * along, cy + Math.sin(a) * along, r * 0.55, r * 0.17 + 6, a, 4);
    }
  }
  circle(ctx, '#5a2914', cx, cy, radius * 0.2, 4);
}

function leg(ctx, hipX, hipY, phase, stride, lift) {
  const footX = hipX + Math.sin(phase) * stride;
  const footY = -Math.max(0, Math.cos(phase)) * lift;
  const kneeX = (hipX + footX) / 2 + 9;
  const kneeY = (hipY + footY) / 2 - 4;
  limb(ctx, LEG, [hipX, hipY, kneeX, kneeY, footX, footY], 8, 3.5);
  limb(ctx, LEG, [footX - 6, footY, footX + 16, footY + 1], 5, 3);
  limb(ctx, LEG, [footX, footY, footX + 12, footY - 7], 4.5, 3);
}

function head(ctx, x, y, look, mood, t) {
  ctx.save();
  ctx.translate(x, y);
  if (look === 'back') ctx.scale(-1, 1);
  ellipse(ctx, RED, 6, 22, 9, 15, 0.15, 4);
  circle(ctx, HEAD, 0, 0, 21, 5);
  ellipse(ctx, '#bcd8f2', -6, -7, 8, 6, -0.4, 0);
  poly(ctx, BEAK, [15, -6, 36, 2, 15, 9], 4);
  ctx.beginPath();
  ctx.moveTo(15, -12);
  ctx.bezierCurveTo(28, -14, 30, 4, 25, 22);
  ctx.bezierCurveTo(19, 18, 17, 2, 13, -4);
  ctx.closePath();
  ctx.fillStyle = RED;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  if (mood === 'dazed') {
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-1, -13);
    ctx.lineTo(11, -3);
    ctx.moveTo(11, -13);
    ctx.lineTo(-1, -3);
    ctx.stroke();
  } else {
    const blink = mood !== 'scared' && Math.sin(t * 1.7) > 0.985;
    ellipse(ctx, '#ffffff', 5, -8, 9, blink ? 1.5 : 11, 0, 4);
    if (!blink) circle(ctx, INK, mood === 'scared' ? 4 : 8, mood === 'happy' ? -10 : -7, mood === 'scared' ? 3.4 : 4.6, 0);
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    if (mood === 'happy') {
      ctx.moveTo(-5, -22);
      ctx.quadraticCurveTo(5, -28, 15, -22);
    } else {
      ctx.moveTo(-5, -24);
      ctx.lineTo(14, mood === 'scared' ? -24 : -18);
    }
    ctx.stroke();
  }
  if (mood === 'scared') {
    ctx.fillStyle = '#bfe6ff';
    ctx.beginPath();
    ctx.moveTo(-20, -18);
    ctx.quadraticCurveTo(-27, -6, -20, -3);
    ctx.quadraticCurveTo(-13, -6, -20, -18);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.restore();
}

function body(ctx, lean, wingLift) {
  ellipse(ctx, BODY, 0, -70, 52, 41, lean, 5);
  ellipse(ctx, BREAST, 22, -66, 24, 29, lean, 0);
  ctx.strokeStyle = 'rgba(42,18,10,0.45)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(14 + i * 9, -78 + i * 13, 9, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(-8, -78);
  ctx.rotate(-0.2 - wingLift * 1.3);
  ellipse(ctx, WING, -6, 0, 34, 19, 0, 5);
  for (let i = 0; i < 3; i += 1) ellipse(ctx, '#3b1a0b', -30 + i * 9, 10 + i, 10, 5, 0.6, 3);
  ctx.restore();
}

/**
 * Draw Gus. pose: run | jump | flap | duck | hit | peek | carried | cheer | idle.
 * look: ahead | back. cycle: the running phase. t: seconds, for blinking and swaying.
 */
export function drawTurkey(ctx, x, y, { pose = 'run', look = 'ahead', cycle = 0, t = 0, scale = 1, alpha = 1, mood = null, lean = 0, squash = 1 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  // squash < 1 flattens him from the feet (anticipation), > 1 stretches him tall (release).
  ctx.scale(scale / Math.sqrt(squash), scale * squash);
  // Lean from the feet: forward into a dash, back on his heels when he brakes.
  if (lean) ctx.rotate(lean);
  ctx.globalAlpha *= alpha;
  const phase = cycle * TAU;
  const face = mood ?? (look === 'back' ? 'scared' : pose === 'hit' ? 'dazed' : 'determined');

  if (pose === 'carried') {
    ctx.rotate(Math.PI);
    ctx.translate(0, 40);
  }
  if (pose === 'peek') {
    tailFan(ctx, -10, -40, 70, -2.6, -0.9, 7, t * 3);
    head(ctx, 16, -58, look, 'scared', t);
    ctx.restore();
    return;
  }

  const bob = pose === 'run' ? Math.abs(Math.sin(phase)) * 6 : 0;
  const duck = pose === 'duck';
  ctx.translate(0, -bob + (duck ? 30 : 0));
  if (pose === 'hit') ctx.rotate(-0.35);
  if (duck) ctx.scale(1.12, 0.72);

  const fanFrom = duck ? -3.25 : -3.05;
  const fanTo = duck ? -1.9 : pose === 'cheer' ? -0.15 : -0.75;
  tailFan(ctx, -34, duck ? -60 : -88, duck ? 80 : pose === 'cheer' ? 112 : 98, fanFrom, fanTo, 9, t * 2 + cycle);

  if (pose === 'jump' || pose === 'flap' || pose === 'carried') {
    limb(ctx, LEG, [-6, -40, -20, -16, -4, -6], 8, 3.5);
    limb(ctx, LEG, [10, -40, 2, -18, 18, -10], 8, 3.5);
  } else if (pose === 'cheer' || pose === 'idle') {
    leg(ctx, -10, -40, 0.2, 10, 0);
    leg(ctx, 12, -40, -0.2, 10, 0);
  } else {
    leg(ctx, -6, -40, phase + Math.PI, duck ? 22 : 32, 16);
    leg(ctx, 10, -40, phase, duck ? 22 : 32, 16);
  }

  const wingLift = pose === 'flap' ? 0.6 + Math.sin(t * 40) * 0.5 : pose === 'jump' ? 0.35 : pose === 'cheer' ? 0.9 : Math.sin(phase * 2) * 0.08;
  body(ctx, duck ? 0.1 : -0.08, wingLift);

  if (duck) {
    limb(ctx, '#b9d3ec', [34, -80, 58, -72], 16, 4);
    head(ctx, 70, -76, look, face, t);
  } else {
    limb(ctx, '#b9d3ec', [30, -92, 44, -122], 17, 4);
    head(ctx, 48, -138, look, face, t);
  }
  ctx.restore();
}

/**
 * Gus as a pumpkin: squatting in the patch with a pumpkin shell pulled over him, googly eyes
 * peering out, tail tips poking up behind. `nerves` (0..1) makes him tremble while he is stared at.
 */
export function drawPumpkinGus(ctx, x, y, { t = 0, nerves = 0, look = 'ahead', squash = 1 } = {}) {
  ctx.save();
  ctx.translate(x + Math.sin(t * 40) * 2.5 * nerves, y);
  ctx.scale(1 / Math.sqrt(squash), squash);
  for (let i = 0; i < 5; i += 1) {
    const a = -2.5 + i * 0.28;
    ellipse(ctx, i % 2 ? '#b14a20' : '#f3e0b5', -30 + Math.cos(a) * 52, -58 + Math.sin(a) * 52, 9, 22, a + Math.PI / 2, 4);
  }
  for (let i = -2; i <= 2; i += 1) ellipse(ctx, i % 2 ? '#e8772e' : '#f08a2c', i * 20, -46, 26, 46, 0, 5);
  ellipse(ctx, '#f19a3a', 0, -46, 22, 46, 0, 0);
  ctx.strokeStyle = 'rgba(42,18,10,0.45)';
  ctx.lineWidth = 3;
  for (const dx of [-26, 0, 26]) {
    ctx.beginPath();
    ctx.moveTo(dx, -88);
    ctx.quadraticCurveTo(dx * 1.3, -46, dx, -4);
    ctx.stroke();
  }
  limb(ctx, '#4f7a2a', [0, -90, 6, -112, 16, -116], 7, 3.5);
  const pupil = look === 'back' ? -4 : 4;
  for (const ex of [-18, 18]) {
    circle(ctx, '#ffffff', ex, -58, 13, 4);
    circle(ctx, INK, ex + pupil + Math.sin(t * 9 + ex) * 2 * nerves, -56, 5.5, 0);
  }
  poly(ctx, BEAK, [-6, -40, 6, -40, 0, -30], 3);
  limb(ctx, LEG, [-14, -4, -16, 6], 5, 3);
  limb(ctx, LEG, [14, -4, 16, 6], 5, 3);
  ctx.restore();
}

/** Gus with a light sticker rim, so his fan-tailed silhouette reads on any stage. */
export function drawTurkeyRimmed(ctx, x, y, options = {}, rim = '#fff1d2', width = 5) {
  const s = options.scale ?? 1;
  const carried = options.pose === 'carried';
  drawWithRim(ctx, x - 160 * s, y - (carried ? 60 : 320) * s, 300 * s, (carried ? 330 : 350) * s, rim, width, (c) => drawTurkey(c, x, y, options));
}
