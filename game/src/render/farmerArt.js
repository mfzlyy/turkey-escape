// Farmer Brumley, drawn: a barrel of a man in denim overalls over a red plaid shirt, straw hat,
// bulb nose and a ginger walrus moustache, a carving knife in his fist. Poses: run, windup
// (crouched to dive), lunge (mid-dive), flop (belly-down, seeing stars), throw, search (hand to
// brow), confused, grab (waving a stolen feather), carry and fist. Origin between his boots.
import { box, circle, ellipse, glow, INK, inked, limb, poly, roundRectPath, TAU } from './ink.js';
import { drawWithRim } from './silhouette.js';

const SKIN = '#f1ad84';
const SHIRT = '#c8392b';
const SHIRT_LINE = '#7d1c16';
const DENIM = '#2f5f8f';
const DENIM_DARK = '#234a71';
const BOOT = '#4a2a17';
const HAT = '#eec35c';
const HAT_BAND = '#a3281f';
const BEARD = '#d4672a';

/** A carving knife: wooden handle at the origin, the long blade along +x. */
export function drawCarvingKnife(ctx, x, y, angle, size = 1, gleam = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  box(ctx, '#6b3a1c', -30, -7, 34, 14, 5, 4);
  circle(ctx, '#d9b66a', -20, 0, 2.6, 0);
  circle(ctx, '#d9b66a', -8, 0, 2.6, 0);
  box(ctx, '#9aa4ad', 2, -10, 7, 20, 2, 3.5);
  poly(ctx, '#e6edf3', [9, -9, 86, -6, 112, 3, 9, 8], 4);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(14, -4);
  ctx.lineTo(84, -2);
  ctx.stroke();
  if (gleam > 0) {
    ctx.globalAlpha = gleam;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < 4; i += 1) {
      const a = (i * TAU) / 4;
      ctx.moveTo(96, 0);
      ctx.lineTo(96 + Math.cos(a) * 22, Math.sin(a) * 22);
      ctx.lineTo(96 + Math.cos(a + 0.35) * 5, Math.sin(a + 0.35) * 5);
    }
    ctx.fill();
  }
  ctx.restore();
}

function plaidBelly(ctx, x, y, rx, ry) {
  ellipse(ctx, SHIRT, x, y, rx, ry, 0, 0);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.clip();
  ctx.strokeStyle = SHIRT_LINE;
  for (let i = -5; i <= 5; i += 1) {
    ctx.lineWidth = i % 2 ? 3 : 7;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(x + i * 18, y - ry);
    ctx.lineTo(x + i * 18, y + ry);
    ctx.moveTo(x - rx, y + i * 18);
    ctx.lineTo(x + rx, y + i * 18);
    ctx.stroke();
  }
  ctx.restore();
  ellipse(ctx, null, x, y, rx, ry, 0, 5);
}

function arm(ctx, shoulderX, shoulderY, elbowX, elbowY, handX, handY) {
  limb(ctx, SHIRT, [shoulderX, shoulderY, elbowX, elbowY, handX, handY], 26, 5);
  circle(ctx, SKIN, handX, handY, 15, 5);
}

function legs(ctx, phase, stride, crouch) {
  for (const [offset, hip] of [[Math.PI, -20], [0, 20]]) {
    const p = phase + offset;
    const footX = hip + Math.sin(p) * stride;
    const footY = -Math.max(0, Math.cos(p)) * 22;
    const kneeX = (hip + footX) / 2 + 14;
    const kneeY = -64 + crouch * 0.5 + footY * 0.3;
    limb(ctx, offset ? DENIM_DARK : DENIM, [hip, -118 + crouch, kneeX, kneeY, footX, footY - 14], 32, 5);
    box(ctx, BOOT, footX - 20, footY - 22, 46, 24, 10, 5);
  }
}

function headAndHat(ctx, x, y, { shout = false, eyes = 'angry', t = 0 } = {}) {
  circle(ctx, SKIN, x - 30, y + 2, 11, 4);
  circle(ctx, SKIN, x, y, 41, 5);
  ellipse(ctx, '#e8977a', x + 14, y + 12, 14, 9, 0, 0);
  if (shout) ellipse(ctx, '#7a1712', x + 22, y + 30, 14, 11, 0, 4);
  inked(ctx, BEARD, (c) => {
    c.moveTo(x - 8, y + 14);
    c.quadraticCurveTo(x + 6, y + 6, x + 24, y + 12);
    c.quadraticCurveTo(x + 44, y + 4, x + 58, y + 18);
    c.quadraticCurveTo(x + 52, y + 32, x + 38, y + 26);
    c.quadraticCurveTo(x + 26, y + 34, x + 12, y + 26);
    c.quadraticCurveTo(x - 2, y + 32, x - 8, y + 14);
  }, 4.5);
  ellipse(ctx, '#e0644f', x + 34, y + 4, 14, 12, 0, 4.5);
  ellipse(ctx, '#f6a594', x + 30, y, 4, 3, 0, 0);
  if (eyes === 'wide') {
    circle(ctx, '#ffffff', x + 14, y - 14, 8, 3.5);
    circle(ctx, '#ffffff', x + 34, y - 15, 8, 3.5);
    circle(ctx, INK, x + 16, y - 14, 3.5, 0);
    circle(ctx, INK, x + 36, y - 15, 3.5, 0);
  } else if (eyes === 'dizzy') {
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK;
    for (const ex of [14, 34]) {
      ctx.beginPath();
      ctx.arc(x + ex, y - 14, 6, t * 8, t * 8 + 5);
      ctx.stroke();
    }
  } else {
    circle(ctx, INK, x + 16, y - 13, 4.5, 0);
    circle(ctx, INK, x + 36, y - 14, 4.5, 0);
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  if (eyes === 'angry') {
    ctx.moveTo(x + 4, y - 30);
    ctx.lineTo(x + 24, y - 22);
    ctx.moveTo(x + 28, y - 22);
    ctx.lineTo(x + 46, y - 30);
  } else {
    ctx.moveTo(x + 4, y - 32);
    ctx.lineTo(x + 22, y - 34);
    ctx.moveTo(x + 28, y - 35);
    ctx.lineTo(x + 46, y - 33);
  }
  ctx.stroke();
  ellipse(ctx, HAT, x + 4, y - 38, 66, 13, -0.05, 5);
  inked(ctx, HAT, (c) => roundRectPath(c, x - 30, y - 82, 68, 46, 16), 5);
  box(ctx, HAT_BAND, x - 30, y - 52, 68, 12, 3, 4);
  ctx.strokeStyle = 'rgba(42,18,10,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x - 22 + i * 13, y - 78);
    ctx.lineTo(x - 26 + i * 13, y - 56);
    ctx.stroke();
  }
}

function torso(ctx) {
  plaidBelly(ctx, 0, -175, 68, 72);
  box(ctx, DENIM, -38, -206, 76, 104, 16, 5);
  box(ctx, DENIM_DARK, -20, -188, 40, 28, 6, 3.5);
  limb(ctx, DENIM, [-30, -204, -40, -244], 10, 3.5);
  limb(ctx, DENIM, [30, -204, 34, -244], 10, 3.5);
  circle(ctx, '#f2c14e', -26, -198, 6, 3.5);
  circle(ctx, '#f2c14e', 26, -198, 6, 3.5);
}

/**
 * Draw the farmer. pose as above; facing 1 (right) or -1 (left); cycle: running phase;
 * t: seconds; gleam: 0..1, a glint on the knife.
 */
export function drawFarmer(ctx, x, y, { pose = 'run', facing = 1, cycle = 0, t = 0, scale = 1, gleam = 0, alpha = 1, lantern = false, take = 0 } = {}) {
  const entry = ctx.getTransform();
  let lanternPoint = null;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);
  ctx.globalAlpha *= alpha;
  const phase = cycle * TAU;

  if (pose === 'flop') {
    ctx.translate(-120, -66);
    ctx.rotate(Math.PI / 2 - 0.08);
    legs(ctx, 0.6, 18, 0);
    torso(ctx);
    arm(ctx, 34, -222, 70, -260, 96, -300);
    arm(ctx, -30, -222, -10, -270, 10, -312);
    headAndHat(ctx, 12, -268, { eyes: 'dizzy', t });
    ctx.restore();
    return;
  }
  if (pose === 'lunge') {
    ctx.translate(-70, -40);
    ctx.rotate(1.2);
  }
  const crouch = pose === 'windup' ? 26 : 0;
  const bob = pose === 'run' || pose === 'pounce' ? Math.abs(Math.sin(phase)) * 9 : 0;
  ctx.translate(0, crouch - bob);
  if (pose === 'run' || pose === 'pounce') ctx.rotate(0.1);
  if (pose === 'windup') ctx.rotate(0.32);
  if (pose === 'search') ctx.rotate(0.06);

  const stride = pose === 'run' || pose === 'pounce' ? 40 : pose === 'lunge' ? 30 : pose === 'windup' ? 26 : 8;
  legs(ctx, pose === 'lunge' ? 2.2 : pose === 'windup' ? 1.3 : phase, stride, crouch * 0.6);

  // The back arm, behind the body; in most poses its hand carries the lantern.
  const hand = backHand(pose, phase);
  if (pose === 'search') arm(ctx, -30, -222, -62, -270, hand[0], hand[1]);
  else if (pose === 'confused') arm(ctx, -30, -222, -30, -282, hand[0], hand[1]);
  else if (pose === 'lunge') arm(ctx, -30, -222, -22, -292, hand[0], hand[1]);
  else if (pose === 'windup') arm(ctx, -30, -222, 10, -210, hand[0], hand[1]);
  else if (pose === 'carry') arm(ctx, -30, -222, -64, -190, hand[0], hand[1]);
  else arm(ctx, -30, -222, -58 - Math.sin(phase) * 18, -186, hand[0], hand[1]);

  torso(ctx);
  // A double take (take 1 → 0): the head snaps up and forward, eyes wide, then settles.
  const snap = take * take;
  headAndHat(ctx, 12 + snap * 12, -268 - snap * 18, {
    shout: pose === 'run' || pose === 'windup' || pose === 'lunge' || pose === 'throw' || pose === 'pounce' || pose === 'fist',
    eyes: take > 0 || pose === 'windup' || pose === 'lunge' || pose === 'confused' ? 'wide' : 'angry',
    t,
  });

  // The front arm and the knife.
  if (pose === 'throw') {
    arm(ctx, 34, -222, 12, -280, -36, -302);
    drawCarvingKnife(ctx, -36, -302, -2.5, 0.9);
  } else if (pose === 'lunge') {
    arm(ctx, 34, -222, 46, -292, 54, -352);
    drawCarvingKnife(ctx, 54, -352, -1.45, 0.95, gleam);
  } else if (pose === 'windup') {
    arm(ctx, 34, -222, 76, -214, 112, -206);
    drawCarvingKnife(ctx, 112, -206, -0.3, 0.9, gleam);
  } else if (pose === 'grab') {
    arm(ctx, 34, -222, 70, -270, 74, -320);
    ellipse(ctx, '#b14a20', 74, -364, 10, 38, 0.25, 4);
    ellipse(ctx, '#f3e0b5', 82, -394, 8, 10, 0.25, 3);
  } else if (pose === 'carry') {
    arm(ctx, 34, -222, 100, -248, 136, -300);
    drawCarvingKnife(ctx, -70, -150, 0.6, 0.9, gleam);
  } else if (pose === 'fist') {
    arm(ctx, 34, -222, 74, -262, 88, -320);
  } else {
    const swing = pose === 'run' || pose === 'pounce' ? Math.sin(phase) * 0.35 : 0;
    const elbowX = 70 + swing * 20;
    const handX = 82 + swing * 26;
    const handY = -292 - swing * 16;
    arm(ctx, 34, -222, elbowX, -250, handX, handY);
    drawCarvingKnife(ctx, handX, handY, -1.25 + swing * 0.5, 0.95, gleam);
  }
  // The lantern hangs from the back fist, drawn last so a raised lamp is never lost behind his head.
  if (lantern && pose !== 'carry') {
    const swing = Math.sin(phase * 2 + t * 3) * 0.12;
    lanternPoint = heldLantern(ctx, hand[0], hand[1], swing, entry);
  }
  ctx.restore();
  return lanternPoint;
}

/** Where the back hand is in each pose (body coordinates): it holds the lantern. */
function backHand(pose, phase) {
  if (pose === 'search') return [-56, -340];
  if (pose === 'confused') return [4, -312];
  if (pose === 'lunge') return [-8, -350];
  if (pose === 'windup') return [60, -200];
  if (pose === 'carry') return [-70, -150];
  return [-40 - Math.sin(phase) * 34, -150];
}

/**
 * A storm lantern hanging from the fist at (hx, hy), swinging a little with his stride. Returns
 * the flame's position in the coordinates the farmer was drawn in, so the light comes from it.
 */
function heldLantern(ctx, hx, hy, swing, entry) {
  ctx.save();
  ctx.translate(hx, hy + 8);
  ctx.rotate(swing);
  limb(ctx, '#3a3a3a', [-8, -4, 0, 12, 8, -4], 3, 1.5);
  box(ctx, '#3a2a1a', -14, 12, 28, 8, 3, 3.5);
  box(ctx, '#ffd36a', -12, 20, 24, 30, 6, 4);
  circle(ctx, '#fff4c2', 0, 34, 6, 0);
  box(ctx, '#3a2a1a', -14, 50, 28, 7, 3, 3.5);
  const flame = ctx.getTransform().transformPoint(new DOMPoint(0, 34));
  ctx.restore();
  return entry.inverse().transformPoint(flame);
}

/**
 * The farmer's lantern light: a warm wedge thrown from the flame in his hand the way he faces,
 * `reach` long (how far he can see), brighter while he has Gus in view. It shows his gaze, not
 * anything that hurts.
 */
export function drawLanternLight(ctx, lamp, facing, reach, floorY, bright) {
  // Drawn before the farmer, so his own body blocks the beam where it leaves the flame.
  const end = lamp.x + facing * reach;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const light = ctx.createRadialGradient(lamp.x, lamp.y, 8, lamp.x, lamp.y, reach);
  const alpha = typeof bright === 'number' ? bright : bright ? 0.42 : 0.26;
  light.addColorStop(0, `rgba(255,196,100,${alpha})`);
  light.addColorStop(0.65, `rgba(255,196,100,${alpha * 0.6})`);
  light.addColorStop(1, 'rgba(255,200,110,0)');
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(lamp.x, lamp.y - 8);
  ctx.lineTo(end, lamp.y - 150);
  ctx.lineTo(end, floorY + 8);
  ctx.lineTo(lamp.x + facing * 60, floorY + 8);
  ctx.lineTo(lamp.x, lamp.y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  glow(ctx, lamp.x, lamp.y, 70, 'rgba(255,214,130,0.8)');
}

/** The farmer with a light sticker rim, so his bulk and raised knife read on any stage; returns his lantern's point. */
export function drawFarmerRimmed(ctx, x, y, options = {}, rim = '#fff1d2', width = 5) {
  const s = options.scale ?? 1;
  let lantern = null;
  drawWithRim(ctx, x - 380 * s, y - 480 * s, 760 * s, 520 * s, rim, width, (c) => {
    lantern = drawFarmer(c, x, y, options);
  });
  return lantern;
}
