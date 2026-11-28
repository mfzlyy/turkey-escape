// The things on the course, drawn where they stand: fences, pumpkins, the wheelbarrow, mud,
// washing lines, rolling barrels, low beams, rake tines, hanging carving knives, roasting pans,
// rolling pins, the oven that belches fire and the chopping knife that slams down; the hay,
// crates and table Gus hides in; corn, golden feathers and thrown knives. Each draw takes the
// thing's left edge on screen and the floor's y.
import { chopperDrop, HAZARDS, ovenPhase } from '../hazards.js';
import { drawCarvingKnife } from './farmerArt.js';
import { box, circle, clamp01, ellipse, glow, INK, inked, limb, poly, TAU } from './ink.js';
import { drawText } from './lettering.js';

const WOOD = '#a86b37';
const WOOD_DARK = '#7a4722';

function fence(ctx, x, g, e) {
  if (e.broken) {
    box(ctx, WOOD, x + 6, g - 70, 16, 70, 4, 4);
    poly(ctx, WOOD, [x + 20, g - 50, x + 70, g - 22, x + 66, g - 10, x + 18, g - 36], 4);
    poly(ctx, WOOD, [x + 40, g - 8, x + 96, g - 18, x + 98, g - 4, x + 42, g + 2], 4);
    return;
  }
  for (const px of [x + 6, x + 74]) box(ctx, WOOD, px, g - 82, 16, 82, 4, 4);
  for (const y of [g - 70, g - 38]) {
    box(ctx, '#c4874a', x - 4, y, 104, 15, 4, 4);
    // A moonlit top edge, so the jumpable fence reads against the night farmyard.
    limb(ctx, '#ffe9b8', [x, y + 3, x + 96, y + 3], 3, 0);
  }
  ctx.strokeStyle = 'rgba(42,18,10,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 10, g - 63);
  ctx.lineTo(x + 60, g - 63);
  ctx.stroke();
}

function pumpkin(ctx, x, y, r, tint) {
  for (let i = -1; i <= 1; i += 1) ellipse(ctx, tint, x + i * r * 0.42, y, r * 0.55, r * 0.8, 0, 4);
  ellipse(ctx, tint, x, y, r * 0.45, r * 0.82, 0, 4);
  limb(ctx, '#4f7a2a', [x, y - r * 0.75, x + 5, y - r * 1.05], 6, 3);
}

function pumpkins(ctx, x, g, e) {
  if (e.broken) {
    ellipse(ctx, '#e8772e', x + 30, g - 12, 30, 14, 0.2, 4);
    ellipse(ctx, '#f0a440', x + 80, g - 10, 26, 12, -0.3, 4);
    ellipse(ctx, '#ffd27a', x + 56, g - 4, 18, 5, 0, 0);
    return;
  }
  pumpkin(ctx, x + 30, g - 28, 30, '#e8772e');
  pumpkin(ctx, x + 88, g - 26, 28, '#d9622a');
  pumpkin(ctx, x + 58, g - 64, 22, '#f19a3a');
}

function barrow(ctx, x, g, e) {
  const tilt = e.broken ? 0.4 : 0;
  ctx.save();
  ctx.translate(x + 68, g - 40);
  ctx.rotate(tilt);
  limb(ctx, WOOD_DARK, [-70, -24, -100, -4], 8, 4);
  poly(ctx, '#c0392b', [-64, -46, 66, -46, 46, 6, -44, 6], 5);
  poly(ctx, '#e0524a', [-56, -40, 58, -40, 54, -30, -52, -30], 0);
  for (let i = 0; i < 4; i += 1) circle(ctx, i % 2 ? '#f2e6d0' : '#a35ab0', -34 + i * 22, -52, 13, 4);
  ctx.restore();
  circle(ctx, '#3a3a3a', x + 100, g - 20, 20, 5);
  circle(ctx, '#9aa4ad', x + 100, g - 20, 7, 3);
  limb(ctx, WOOD_DARK, [x + 30, g - 34, x + 30, g - 2], 7, 3.5);
}

function mud(ctx, x, g, e, t) {
  ellipse(ctx, '#4a2a17', x + 115, g + 6, 122, 16, 0, 4);
  ellipse(ctx, '#6a3d20', x + 108, g + 4, 96, 9, 0, 0);
  ctx.fillStyle = 'rgba(255,230,190,0.5)';
  for (let i = 0; i < 4; i += 1) {
    const bx = x + 40 + i * 50;
    const swell = (Math.sin(t * 3 + i * 1.7) + 1) * 0.5;
    ctx.beginPath();
    ctx.ellipse(bx, g + 2, 6 + swell * 5, 3 + swell * 2, 0, 0, TAU);
    ctx.fill();
  }
}

function laundry(ctx, x, g, e, t, top) {
  const lineY = g - 250;
  for (const px of [x - 30, x + e.w + 18]) box(ctx, '#8a5a32', px, lineY - 30, 12, g - lineY + 30, 4, 4);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 24, lineY - 20);
  ctx.quadraticCurveTo(x + e.w / 2, lineY + 12, x + e.w + 24, lineY - 20);
  ctx.stroke();
  const items = [
    { w: 70, color: '#f4efe2', stripe: '#d64a3a' },
    { w: 56, color: '#3a77a8', stripe: '#2a5a80' },
    { w: 52, color: '#e8b04a', stripe: '#c48a2a' },
  ];
  let cx = x + 2;
  items.forEach((item, i) => {
    const sway = Math.sin(t * 2.4 + i) * 6;
    const bottom = g - 92 - (i === 1 ? 6 : 0);
    inked(ctx, item.color, (c) => {
      c.moveTo(cx, lineY - 2);
      c.lineTo(cx + item.w, lineY - 2);
      c.lineTo(cx + item.w + sway, bottom);
      if (i === 1) {
        c.lineTo(cx + item.w * 0.6 + sway, bottom);
        c.lineTo(cx + item.w * 0.5 + sway, bottom - 60);
        c.lineTo(cx + item.w * 0.4 + sway, bottom);
      }
      c.lineTo(cx + sway, bottom);
      c.closePath();
    }, 4);
    ctx.fillStyle = item.stripe;
    ctx.fillRect(cx + 4, lineY + 40, item.w - 8 + sway * 0.4, 9);
    box(ctx, '#d9b66a', cx + 6, lineY - 10, 8, 16, 2, 3);
    box(ctx, '#d9b66a', cx + item.w - 14, lineY - 10, 8, 16, 2, 3);
    cx += item.w + 2;
  });
}

function barrel(ctx, x, g, e) {
  const cx = x + 36;
  const cy = g - 36;
  circle(ctx, '#9a5a2a', cx, cy, 36, 5);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(e.spin);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i += 1) {
    const a = (i * TAU) / 6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 34, Math.sin(a) * 34);
    ctx.stroke();
  }
  ctx.restore();
  circle(ctx, null, cx, cy, 26, 5);
  ctx.strokeStyle = '#8b939b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 31, 0, TAU);
  ctx.stroke();
  circle(ctx, '#c9874a', cx, cy, 10, 4);
}

function beam(ctx, x, g, e, t) {
  const bottom = g - 86;
  for (const px of [x + 10, x + e.w - 26]) limb(ctx, '#5a5a5a', [px + 8, 0, px + 8, bottom - 40], 3, 1.5);
  box(ctx, '#7a4722', x - 10, bottom - 44, e.w + 20, 44, 6, 5);
  ctx.strokeStyle = 'rgba(42,18,10,0.45)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x, bottom - 26);
  ctx.lineTo(x + e.w * 0.7, bottom - 30);
  ctx.stroke();
  const sway = Math.sin(t * 2) * 0.15;
  const lx = x + e.w / 2 + Math.sin(sway) * 10;
  limb(ctx, '#5a5a5a', [x + e.w / 2, bottom, lx, bottom + 4], 3, 1.5);
  glow(ctx, lx, bottom + 16, 90, 'rgba(255,190,90,0.55)');
  box(ctx, '#3a3a3a', lx - 10, bottom + 2, 20, 6, 2, 3);
  box(ctx, '#ffd76a', lx - 9, bottom + 8, 18, 18, 4, 3.5);
}

function forks(ctx, x, g) {
  box(ctx, WOOD, x - 30, g - 14, 60, 10, 4, 4);
  box(ctx, '#7d868f', x + 6, g - 18, 92, 12, 3, 4);
  for (let i = 0; i < 7; i += 1) poly(ctx, '#d8dee4', [x + 10 + i * 14, g - 16, x + 16 + i * 14, g - 56, x + 22 + i * 14, g - 16], 3.5);
}

function knifeRack(ctx, x, g, e, t) {
  const barY = g - 250;
  limb(ctx, '#7d868f', [x + 20, 0, x + 20, barY], 4, 2);
  limb(ctx, '#7d868f', [x + e.w - 20, 0, x + e.w - 20, barY], 4, 2);
  box(ctx, '#6b3a1c', x - 6, barY - 14, e.w + 12, 20, 6, 5);
  for (let i = 0; i < 4; i += 1) {
    const kx = x + 16 + i * 30;
    const swing = Math.sin(t * 3 + i * 0.9) * 0.08;
    drawCarvingKnife(ctx, kx, barY + 4, Math.PI / 2 + swing, 1.3, i === 1 ? 0.5 + Math.sin(t * 5) * 0.4 : 0);
  }
}

function roastPan(ctx, x, g, e, t) {
  ellipse(ctx, 'rgba(255,80,30,0.35)', x + 48, g - 4, 64, 10, 0, 0);
  poly(ctx, '#3c3f45', [x - 4, g - 38, x + 100, g - 38, x + 90, g, x + 6, g], 5);
  box(ctx, '#5b6068', x - 12, g - 44, 120, 10, 4, 4);
  ellipse(ctx, '#b0331f', x + 48, g - 40, 40, 5, 0, 0);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i += 1) {
    const sx = x + 22 + i * 26;
    const rise = (t * 40 + i * 20) % 60;
    ctx.globalAlpha = 1 - rise / 60;
    ctx.beginPath();
    ctx.moveTo(sx, g - 48 - rise);
    ctx.quadraticCurveTo(sx + 8, g - 58 - rise, sx, g - 68 - rise);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function rollingPin(ctx, x, g, e) {
  const cy = g - 19;
  box(ctx, '#e0b77a', x + 14, cy - 18, 72, 36, 16, 5);
  box(ctx, '#a66b33', x - 6, cy - 7, 22, 14, 6, 4);
  box(ctx, '#a66b33', x + 84, cy - 7, 22, 14, 6, 4);
  ctx.strokeStyle = 'rgba(42,18,10,0.4)';
  ctx.lineWidth = 2.5;
  const roll = (e.spin * 18) % 24;
  for (let i = 0; i < 4; i += 1) {
    const lx = x + 18 + ((i * 24 + roll + 96) % 68);
    ctx.beginPath();
    ctx.moveTo(lx, cy - 16);
    ctx.lineTo(lx, cy + 16);
    ctx.stroke();
  }
}

/** The oven sits against the wall; drawn behind Gus. Its flames are drawn in front by ovenFlames. */
function ovenBody(ctx, x, g, e, t) {
  const phase = ovenPhase(e, t);
  const heat = phase.stage === 'closed' ? 0.25 : phase.stage === 'rattle' ? 0.4 + phase.k * 0.6 : 1;
  const shake = phase.stage === 'rattle' ? Math.sin(t * 70) * 3 * phase.k : 0;
  const ox = x + shake;
  limb(ctx, '#2b2b30', [ox + 150, g - 250, ox + 150, g - 420], 26, 5);
  box(ctx, '#33363d', ox - 6, g - 262, 222, 262, 14, 6);
  box(ctx, '#4a4f58', ox + 8, g - 250, 194, 42, 8, 4);
  for (let i = 0; i < 4; i += 1) circle(ctx, '#d6d9dd', ox + 30 + i * 40, g - 229, 9, 4);
  glow(ctx, ox + 105, g - 110, 150 + heat * 60, `rgba(255,${120 - heat * 40},30,${0.25 + heat * 0.5})`);
  if (phase.stage === 'blast') {
    poly(ctx, '#4a4f58', [ox + 18, g - 40, ox + 192, g - 40, ox + 230, g + 4, ox - 20, g + 4], 5);
    box(ctx, '#1a0b06', ox + 18, g - 196, 174, 150, 10, 5);
    glow(ctx, ox + 105, g - 120, 120, 'rgba(255,220,120,0.9)');
  } else {
    box(ctx, '#4a4f58', ox + 14, g - 196, 182, 164, 12, 5);
    box(ctx, `rgb(${200 + heat * 55},${90 + heat * 90},${30 + heat * 20})`, ox + 40, g - 172, 130, 82, 10, 5);
    box(ctx, '#d6d9dd', ox + 60, g - 64, 90, 14, 6, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(ox + 52, g - 166, 30, 8);
  }
  box(ctx, '#2b2b30', ox + 4, g - 26, 20, 26, 4, 4);
  box(ctx, '#2b2b30', ox + 186, g - 26, 20, 26, 4, 4);
}

function flameTongue(ctx, x, y, length, height, t, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  const steps = 7;
  for (let i = 0; i <= steps; i += 1) {
    const u = i / steps;
    const wave = Math.sin(t * 30 + i * 1.9) * height * 0.18;
    ctx.lineTo(x + u * length, y - height * Math.sin(Math.PI * (0.15 + u * 0.85)) * (1 - u * 0.4) + wave);
  }
  ctx.lineTo(x + length, y);
  ctx.closePath();
  ctx.fill();
}

function ovenFlames(ctx, x, g, e, t) {
  const phase = ovenPhase(e, t);
  if (phase.stage === 'rattle') {
    ctx.save();
    ctx.globalAlpha = 0.25 + 0.35 * phase.k * (0.6 + 0.4 * Math.sin(t * 30));
    ellipse(ctx, '#ff5a1f', x + 115, g + 4, 132, 14, 0, 0);
    ctx.restore();
    return;
  }
  if (phase.stage !== 'blast' || phase.k > 0.92) return;
  const grow = clamp01(phase.k * 6) * (1 - clamp01((phase.k - 0.8) * 8));
  const reach = 262 * grow;
  ctx.save();
  ctx.lineJoin = 'round';
  flameTongue(ctx, x - 14, g + 2, reach, 104, t, '#d8361b');
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  flameTongue(ctx, x - 6, g + 2, reach * 0.9, 80, t + 0.4, '#ff7a1a');
  flameTongue(ctx, x + 4, g + 2, reach * 0.75, 52, t + 0.8, '#ffd23f');
  ctx.restore();
  glow(ctx, x + 120, g - 40, 220, 'rgba(255,140,40,0.6)');
}

function chopperBack(ctx, x, g) {
  for (const px of [x - 18, x + 92]) box(ctx, '#6b3a1c', px, g - 420, 18, 420, 4, 5);
  box(ctx, '#6b3a1c', x - 26, g - 430, 144, 24, 6, 5);
  box(ctx, '#c99a5a', x - 14, g - 12, 120, 14, 4, 4);
}

function chopperBlade(ctx, x, g, e, t) {
  const { drop, shake } = chopperDrop(e, t);
  const edge = g - 250 + drop * 248;
  const jitter = shake ? Math.sin(t * 80) * 4 * shake : 0;
  if (shake > 0) {
    ctx.save();
    ctx.globalAlpha = 0.3 + shake * 0.5;
    for (let i = 0; i < 3; i += 1) poly(ctx, '#ff3b2f', [x + 10 + i * 26, g - 26, x + 24 + i * 26, g - 40, x + 38 + i * 26, g - 26], 0);
    ctx.restore();
  }
  limb(ctx, '#9aa4ad', [x + 46, g - 410, x + 46, edge - 150], 6, 3);
  ctx.save();
  ctx.translate(x + 46 + jitter, edge);
  box(ctx, '#6b3a1c', -13, -200, 26, 58, 8, 4);
  circle(ctx, '#d9b66a', 0, -186, 3, 0);
  circle(ctx, '#d9b66a', 0, -164, 3, 0);
  box(ctx, '#9aa4ad', -26, -148, 54, 12, 3, 4);
  inked(ctx, '#e6edf3', (c) => {
    c.moveTo(-24, -136);
    c.lineTo(28, -136);
    c.quadraticCurveTo(34, -40, -6, 6);
    c.lineTo(-24, -20);
    c.closePath();
  }, 5);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-16, -124);
  ctx.lineTo(-16, -30);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(42,18,10,0.35)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(20, -126);
  ctx.quadraticCurveTo(24, -46, -4, -6);
  ctx.stroke();
  ctx.restore();
  if (drop > 0.95) {
    ctx.fillStyle = '#fff4c2';
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + (i - 2) * 0.5;
      ctx.beginPath();
      ctx.moveTo(x + 46, g - 6);
      ctx.lineTo(x + 46 + Math.cos(a) * 46, g - 6 + Math.sin(a) * 30);
      ctx.lineTo(x + 46 + Math.cos(a + 0.12) * 20, g - 6 + Math.sin(a + 0.12) * 14);
      ctx.fill();
    }
  }
}

function hay(ctx, x, g, e) {
  if (e.used) {
    ellipse(ctx, '#d9a64a', x + 78, g - 14, 84, 18, 0, 4);
    ellipse(ctx, '#e9c46a', x + 60, g - 24, 40, 12, 0.2, 0);
    return;
  }
  for (const [bx, by, w, h] of [[x, g - 64, 156, 64], [x + 18, g - 120, 120, 56]]) {
    box(ctx, '#e3b04f', bx, by, w, h, 10, 5);
    ctx.strokeStyle = '#b8862e';
    ctx.lineWidth = 3;
    for (let i = 1; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(bx + 8, by + (h * i) / 5);
      ctx.lineTo(bx + w - 8, by + (h * i) / 5 + 2);
      ctx.stroke();
    }
    limb(ctx, '#8a4b22', [bx + w * 0.3, by + 2, bx + w * 0.3, by + h - 2], 4, 2);
    limb(ctx, '#8a4b22', [bx + w * 0.7, by + 2, bx + w * 0.7, by + h - 2], 4, 2);
  }
}

function crate(ctx, x, g, e) {
  if (e.used) {
    poly(ctx, WOOD, [x + 10, g, x + 70, g - 30, x + 80, g - 18, x + 20, g + 4], 4);
    poly(ctx, WOOD, [x + 80, g, x + 140, g - 12, x + 140, g + 2, x + 80, g + 4], 4);
    return;
  }
  for (const [bx, by, s] of [[x, g - 80, 80], [x + 76, g - 70, 70], [x + 30, g - 146, 66]]) {
    box(ctx, '#b27a3e', bx, by, s, s, 6, 5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(bx + 6, by + 6);
    ctx.lineTo(bx + s - 6, by + s - 6);
    ctx.moveTo(bx + s - 6, by + 6);
    ctx.lineTo(bx + 6, by + s - 6);
    ctx.stroke();
  }
}

function table(ctx, x, g, e) {
  const top = g - 124;
  if (!e.used) {
    inked(ctx, '#f4efe2', (c) => {
      c.moveTo(x - 8, top);
      c.lineTo(x + e.w + 8, top);
      c.lineTo(x + e.w + 18, g - 2);
      c.lineTo(x - 18, g - 2);
      c.closePath();
    }, 5);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - 8, top);
    ctx.lineTo(x + e.w + 8, top);
    ctx.lineTo(x + e.w + 18, g - 2);
    ctx.lineTo(x - 18, g - 2);
    ctx.clip();
    ctx.fillStyle = '#d7473a';
    for (let i = -1; i < 9; i += 1) ctx.fillRect(x - 18 + i * 28, top, 14, g - top);
    for (let j = 0; j < 5; j += 1) ctx.fillRect(x - 18, top + j * 28, e.w + 40, 14);
    ctx.restore();
    inked(ctx, null, (c) => {
      c.moveTo(x - 8, top);
      c.lineTo(x + e.w + 8, top);
      c.lineTo(x + e.w + 18, g - 2);
      c.lineTo(x - 18, g - 2);
      c.closePath();
    }, 5);
  } else {
    box(ctx, WOOD, x - 10, top, e.w + 20, 16, 4, 5);
    for (const lx of [x + 6, x + e.w - 20]) box(ctx, WOOD_DARK, lx, top + 14, 14, g - top - 14, 3, 4);
    poly(ctx, '#f4efe2', [x - 20, g - 2, x + 60, g - 24, x + 120, g - 6, x + 40, g + 4], 4);
  }
  ellipse(ctx, '#e2a83f', x + 60, top - 22, 40, 22, 0, 4);
  ellipse(ctx, '#b5532f', x + 60, top - 30, 28, 10, 0, 0);
  box(ctx, '#ffffff', x + 120, top - 30, 44, 28, 4, 4);
  limb(ctx, '#d7473a', [x + 128, top - 18, x + 156, top - 18], 3, 0);
}

/**
 * A pumpkin patch, clearly marked as a place to play pumpkin: a dark soil mound, a row of
 * pumpkins with one gap the size of a turkey, a dashed chalk ring and a hand-painted sign.
 */
function patch(ctx, x, g, e) {
  ellipse(ctx, '#3a2414', x + 88, g + 4, 100, 16, 0, 4);
  ctx.save();
  ctx.setLineDash([10, 8]);
  ellipse(ctx, null, x + 88, g + 2, 112, 22, 0, 0);
  ctx.strokeStyle = e.used ? 'rgba(255,240,200,0.25)' : '#ffd27a';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  for (const [px, r, tint] of [[x + 18, 22, '#d9622a'], [x + 156, 24, '#e8772e'], [x + 128, 16, '#f19a3a']]) pumpkin(ctx, px, g - r * 0.8, r, tint);
  box(ctx, '#7a4722', x + 164, g - 118, 10, 118, 3, 4);
  ctx.save();
  ctx.translate(x + 169, g - 120);
  ctx.rotate(-0.08);
  box(ctx, '#e9c46a', -50, -34, 100, 34, 5, 4);
  drawText(ctx, 'PUMPKINS', 0, -17, { size: 14, align: 'center', fill: '#7a1f16', shadow: 0, outline: 0, ink: '#7a1f16' });
  ctx.restore();
}

const BACK = { fence, pumpkins, barrow, mud, barrel, forks, pan: roastPan, rollingPin, oven: ovenBody, chopper: chopperBack, hay, crate, table, patch };
const FRONT = { laundry, beam, knifeRack, oven: ovenFlames, chopper: chopperBlade };

/** Drawn before Gus: things on the floor and against the wall. */
export function drawPropBack(ctx, entity, sx, g, t) {
  BACK[entity.kind]?.(ctx, sx, g, entity, t);
}

/** Drawn after Gus: overhead things and fire, which he passes under or through. */
export function drawPropFront(ctx, entity, sx, g, t) {
  FRONT[entity.kind]?.(ctx, sx, g, entity, t);
}

export function propWidth(entity) {
  return HAZARDS[entity.kind]?.w ?? 0;
}

export function drawCorn(ctx, x, y, t, golden) {
  const bob = Math.sin(t * 4 + x * 0.05) * 5;
  if (golden) {
    glow(ctx, x, y + bob, 70, 'rgba(255,220,90,0.8)');
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate(Math.sin(t * 3) * 0.3 + 0.4);
    ellipse(ctx, '#ffd23f', 0, 0, 12, 34, 0, 4);
    limb(ctx, '#b8862e', [0, 30, 0, -26], 3, 0);
    ellipse(ctx, '#fff3a0', 0, -24, 7, 9, 0, 0);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(0.45);
  ellipse(ctx, '#ffd23f', 0, -4, 12, 20, 0, 4);
  ctx.fillStyle = '#e8902a';
  for (let row = -3; row <= 2; row += 1) {
    for (let col = -1; col <= 1; col += 1) {
      ctx.beginPath();
      ctx.arc(col * 6 + (row % 2) * 2, row * 6, 2.2, 0, TAU);
      ctx.fill();
    }
  }
  inked(ctx, '#6fa236', (c) => {
    c.moveTo(0, 18);
    c.quadraticCurveTo(-18, 8, -14, -14);
    c.quadraticCurveTo(-6, 4, 0, 10);
    c.quadraticCurveTo(6, 4, 14, -14);
    c.quadraticCurveTo(18, 8, 0, 18);
  }, 3.5);
  ctx.restore();
}

/** A thrown carving knife spinning end over end, with speed lines behind it. */
export function drawThrownKnife(ctx, x, y, spin) {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i += 1) {
    ctx.strokeStyle = i === 1 ? 'rgba(255,90,60,0.8)' : 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - 70 - i * 10, y - 14 + i * 14);
    ctx.lineTo(x - 170 - i * 26, y - 14 + i * 14);
    ctx.stroke();
  }
  ctx.restore();
  glow(ctx, x - 37, y, 70, 'rgba(255,255,255,0.35)');
  drawCarvingKnife(ctx, x - 37, y, spin, 1.05, 0.6);
}
