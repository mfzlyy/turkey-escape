// The scenery behind the chase, in parallax layers: the farmyard at sunset (amber sky, rust hills,
// the farmhouse and silo, autumn trees, a rail fence), the barn at dusk (oxblood boards, moonlight
// through the hay loft, swinging lanterns), the farmhouse kitchen at night (mustard wallpaper,
// teal wainscot, a recipe for roast turkey on the wall, a checkered floor), and the woods outside
// the back door. Doorways join one stage to the next.
import { GROUND_Y, VIEW } from '../config.js';
import { hash01 } from '../random.js';
import { drawCarvingKnife } from './farmerArt.js';
import { box, circle, ellipse, glow, INK, inked, limb, poly, TAU } from './ink.js';
import { drawText } from './lettering.js';

const G = GROUND_Y;

/** Call draw(index, screenX) for every repeat of a layer that shows between x0 and x1. */
function repeat(camX, factor, period, x0, x1, draw, margin = 400) {
  const shift = camX * factor;
  const first = Math.floor((shift + x0 - margin) / period);
  const last = Math.floor((shift + x1 + margin) / period);
  for (let i = first; i <= last; i += 1) draw(i, i * period - shift);
}

function ridge(ctx, camX, factor, x0, x1, base, amp, color, seed) {
  inked(ctx, color, (c) => {
    c.moveTo(x0 - 10, VIEW.height);
    for (let sx = x0 - 10; sx <= x1 + 16; sx += 16) {
      const wx = sx + camX * factor + seed;
      c.lineTo(sx, base + Math.sin(wx * 0.0042) * amp + Math.sin(wx * 0.011 + 1.3) * amp * 0.45);
    }
    c.lineTo(x1 + 16, VIEW.height);
    c.closePath();
  }, 4);
}

function tree(ctx, sx, base, n) {
  const h = 120 + hash01(n) * 90;
  const colors = ['#e0662a', '#f0a23a', '#c8402a', '#e8b84a', '#d9552a'];
  const color = colors[Math.floor(hash01(n + 7) * colors.length)];
  limb(ctx, '#5e2f1d', [sx, base, sx + 4, base - h * 0.6], 14, 4);
  limb(ctx, '#5e2f1d', [sx + 2, base - h * 0.45, sx + 26, base - h * 0.7], 6, 3);
  for (const [dx, dy, r] of [[-30, -0.62, 0.3], [30, -0.66, 0.28], [0, -0.85, 0.36]]) circle(ctx, color, sx + dx, base + dy * h, r * h * 0.55 + 18, 4);
  ctx.fillStyle = 'rgba(255,240,200,0.25)';
  ctx.beginPath();
  ctx.arc(sx - 10, base - h * 0.92, h * 0.12, 0, TAU);
  ctx.fill();
}

function farmhouse(ctx, sx, base) {
  poly(ctx, '#a8492b', [sx, base, sx, base - 120, sx + 90, base - 190, sx + 180, base - 120, sx + 180, base], 4);
  box(ctx, '#7a2f1e', sx + 130, base - 210, 22, 60, 2, 4);
  for (const wx of [sx + 30, sx + 110]) box(ctx, '#ffd27a', wx, base - 95, 40, 40, 3, 4);
  glow(ctx, sx + 130, base - 75, 80, 'rgba(255,190,90,0.5)');
  ctx.fillStyle = 'rgba(255,230,200,0.55)';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(sx + 141 + i * 12, base - 228 - i * 22, 10 + i * 4, 0, TAU);
    ctx.fill();
  }
  box(ctx, '#c86a3a', sx + 230, base - 230, 60, 230, 26, 4);
  ellipse(ctx, '#d98a4a', sx + 260, base - 230, 30, 14, 0, 4);
}

function farmyard(ctx, camX, x0, x1, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, G);
  sky.addColorStop(0, '#ffd59a');
  sky.addColorStop(0.55, '#f6a35a');
  sky.addColorStop(1, '#e06a3a');
  ctx.fillStyle = sky;
  ctx.fillRect(x0, 0, x1 - x0, G);
  glow(ctx, 980, 330, 260, 'rgba(255,240,190,0.7)');
  circle(ctx, '#fff1c4', 980, 330, 78, 0);
  repeat(camX, 0.06, 760, x0, x1, (i, sx) => {
    const y = 90 + hash01(i * 3) * 120;
    ctx.fillStyle = 'rgba(255,233,205,0.85)';
    for (const [dx, dy, r] of [[0, 0, 34], [40, -14, 42], [86, 0, 32], [44, 10, 30]]) {
      ctx.beginPath();
      ctx.arc(sx + dx, y + dy, r, 0, TAU);
      ctx.fill();
    }
  });
  ridge(ctx, camX, 0.12, x0, x1, 455, 30, '#eea36a', 0);
  repeat(camX, 0.22, 1700, x0, x1, (i, sx) => farmhouse(ctx, sx + 200, 470));
  ridge(ctx, camX, 0.32, x0, x1, 505, 22, '#d97f45', 900);
  const haze = ctx.createLinearGradient(0, 380, 0, 560);
  haze.addColorStop(0, 'rgba(255,226,180,0)');
  haze.addColorStop(1, 'rgba(255,226,180,0.35)');
  ctx.fillStyle = haze;
  ctx.fillRect(x0, 380, x1 - x0, 180);
  repeat(camX, 0.55, 240, x0, x1, (i, sx) => {
    if (hash01(i) < 0.3) return;
    tree(ctx, sx + hash01(i + 11) * 80, 560, i);
  });
  repeat(camX, 0.8, 130, x0, x1, (i, sx) => box(ctx, '#8a5a32', sx, G - 78, 14, 78, 3, 3.5));
  ctx.fillStyle = '#9a6538';
  ctx.fillRect(x0, G - 66, x1 - x0, 12);
  ctx.fillRect(x0, G - 36, x1 - x0, 12);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  for (const y of [G - 66, G - 54, G - 36, G - 24]) {
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.stroke();
  }
  ground(ctx, camX, x0, x1, '#7a4324', '#d79b45', '#5e321a');
}

function ground(ctx, camX, x0, x1, dirt, top, speck) {
  ctx.fillStyle = dirt;
  ctx.fillRect(x0, G, x1 - x0, VIEW.height - G);
  ctx.fillStyle = top;
  ctx.fillRect(x0, G, x1 - x0, 16);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x0, G);
  ctx.lineTo(x1, G);
  ctx.stroke();
  repeat(camX, 1, 90, x0, x1, (i, sx) => {
    const r = hash01(i * 5);
    ctx.fillStyle = speck;
    ctx.beginPath();
    ctx.ellipse(sx + r * 60, G + 40 + r * 50, 10 + r * 8, 4, 0, 0, TAU);
    ctx.fill();
    if (r > 0.45) limb(ctx, '#d9a64a', [sx + 30, G + 2, sx + 26, G - 14, sx + 34, G + 2, sx + 40, G - 12], 3, 1.5);
  });
}

function barn(ctx, camX, x0, x1, t) {
  ctx.fillStyle = '#6a2620';
  ctx.fillRect(x0, 0, x1 - x0, G);
  repeat(camX, 0.6, 64, x0, x1, (i, sx) => {
    ctx.fillStyle = hash01(i) > 0.5 ? '#7a2e25' : '#62231d';
    ctx.fillRect(sx, 0, 62, G);
    ctx.fillStyle = 'rgba(20,6,6,0.6)';
    ctx.fillRect(sx + 60, 0, 4, G);
  }, 64);
  repeat(camX, 0.6, 820, x0, x1, (i, sx) => {
    box(ctx, '#1c2440', sx + 100, 120, 90, 90, 6, 5);
    circle(ctx, '#dfeaf5', sx + 160, 150, 18, 0);
    limb(ctx, '#3a1210', [sx + 145, 120, sx + 145, 210], 6, 0);
    limb(ctx, '#3a1210', [sx + 100, 165, sx + 190, 165], 6, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(127,178,217,0.16)';
    ctx.beginPath();
    ctx.moveTo(sx + 100, 210);
    ctx.lineTo(sx + 190, 210);
    ctx.lineTo(sx + 420, G);
    ctx.lineTo(sx + 250, G);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    const stall = sx + 480;
    box(ctx, '#7a3a24', stall, G - 200, 230, 200, 4, 5);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(stall + 8, G - 192);
    ctx.lineTo(stall + 222, G - 8);
    ctx.moveTo(stall + 222, G - 192);
    ctx.lineTo(stall + 8, G - 8);
    ctx.stroke();
    ellipse(ctx, '#c9973e', stall + 115, G - 205, 110, 24, 0, 4);
    for (let k = 0; k < 6; k += 1) limb(ctx, '#e9c46a', [stall + 30 + k * 32, G - 218, stall + 40 + k * 32, G - 236], 3, 0);
  });
  repeat(camX, 0.9, 400, x0, x1, (i, sx) => {
    poly(ctx, '#3a1210', [sx, 74, sx + 30, 74, sx + 200, 0, sx + 170, 0], 4);
  });
  ctx.fillStyle = '#3a1210';
  ctx.fillRect(x0, 60, x1 - x0, 34);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.strokeRect(x0 - 10, 60, x1 - x0 + 20, 34);
  repeat(camX, 0.85, 640, x0, x1, (i, sx) => {
    const swing = Math.sin(t * 1.6 + i) * 8;
    limb(ctx, '#2a2a2a', [sx + 200, 94, sx + 200 + swing, 190], 3, 1.5);
    glow(ctx, sx + 200 + swing, 230, 300, 'rgba(255,180,80,0.55)');
    box(ctx, '#2a2a2a', sx + 188 + swing, 186, 24, 8, 2, 3);
    box(ctx, '#ffd76a', sx + 189 + swing, 194, 22, 28, 5, 4);
  });
  ground(ctx, camX, x0, x1, '#8a5a2c', '#e8b860', '#5e3818');
  const shade = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  shade.addColorStop(0, 'rgba(20,4,6,0.4)');
  shade.addColorStop(0.45, 'rgba(20,4,6,0)');
  shade.addColorStop(1, 'rgba(20,4,6,0.2)');
  ctx.fillStyle = shade;
  ctx.fillRect(x0, 0, x1 - x0, VIEW.height);
}

function recipeCard(ctx, sx) {
  ctx.save();
  ctx.translate(sx, 170);
  ctx.rotate(-0.04);
  box(ctx, '#7a4722', -10, -10, 220, 170, 8, 5);
  box(ctx, '#fbf1da', 0, 0, 200, 150, 4, 3);
  drawText(ctx, 'ROAST', 100, 26, { size: 22, align: 'center', fill: '#b5332a', shadow: 0, outline: 2 });
  drawText(ctx, 'TURKEY', 100, 58, { size: 22, align: 'center', fill: '#b5332a', shadow: 0, outline: 2 });
  ctx.fillStyle = '#c9b48a';
  for (let i = 0; i < 4; i += 1) ctx.fillRect(18, 84 + i * 14, 120 - (i % 2) * 40, 5);
  ellipse(ctx, '#c77a36', 160, 112, 26, 18, 0, 3.5);
  limb(ctx, '#f3e0b5', [140, 106, 132, 98], 5, 2);
  limb(ctx, '#f3e0b5', [180, 106, 188, 98], 5, 2);
  ctx.restore();
}

function kitchen(ctx, camX, x0, x1, t) {
  ctx.fillStyle = '#dfa64a';
  ctx.fillRect(x0, 0, x1 - x0, 430);
  repeat(camX, 0.7, 64, x0, x1, (i, sx) => {
    ctx.fillStyle = 'rgba(176,112,34,0.45)';
    for (let row = 0; row < 7; row += 1) {
      const cx = sx + (row % 2) * 32;
      const cy = 30 + row * 60;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 9);
      ctx.lineTo(cx + 9, cy);
      ctx.lineTo(cx, cy + 9);
      ctx.lineTo(cx - 9, cy);
      ctx.fill();
    }
  }, 64);
  repeat(camX, 0.7, 1100, x0, x1, (i, sx) => {
    box(ctx, '#f2e3c4', sx + 120, 90, 200, 220, 8, 5);
    const night = ctx.createLinearGradient(0, 100, 0, 300);
    night.addColorStop(0, '#16224a');
    night.addColorStop(1, '#3b3f7a');
    ctx.fillStyle = night;
    ctx.fillRect(sx + 134, 104, 172, 192);
    circle(ctx, '#f8f1d0', sx + 260, 150, 22, 0);
    ctx.fillStyle = '#f8f1d0';
    for (let s = 0; s < 6; s += 1) ctx.fillRect(sx + 145 + hash01(i * 9 + s) * 150, 115 + hash01(i * 13 + s) * 150, 3, 3);
    poly(ctx, '#1b2a2a', [sx + 134, 296, sx + 170, 220, sx + 200, 296], 0);
    poly(ctx, '#1b2a2a', [sx + 230, 296, sx + 270, 200, sx + 306, 296], 0);
    limb(ctx, '#f2e3c4', [sx + 220, 104, sx + 220, 296], 8, 3);
    limb(ctx, '#f2e3c4', [sx + 134, 200, sx + 306, 200], 8, 3);
    for (const cx of [sx + 104, sx + 300]) {
      inked(ctx, '#c8392b', (c) => {
        c.moveTo(cx, 80);
        c.lineTo(cx + 36, 80);
        c.quadraticCurveTo(cx + 30, 200, cx + 40, 320);
        c.lineTo(cx - 4, 320);
        c.quadraticCurveTo(cx + 6, 200, cx, 80);
      }, 4);
    }
    box(ctx, '#8a5a32', sx + 90, 70, 260, 14, 5, 4);
    if (i % 2 === 0) recipeCard(ctx, sx + 520);
    else {
      box(ctx, '#7a4722', sx + 500, 150, 260, 16, 4, 4);
      for (let j = 0; j < 4; j += 1) {
        const jx = sx + 520 + j * 60;
        box(ctx, ['#d7473a', '#f2e3c4', '#2f6f73', '#e2a83f'][j], jx, 104, 40, 46, 8, 4);
        box(ctx, '#f2e3c4', jx + 6, 96, 28, 10, 3, 3);
      }
      drawCarvingKnife(ctx, sx + 560, 210, 0, 1.1);
      drawCarvingKnife(ctx, sx + 560, 246, 0, 1.1);
      box(ctx, '#6b3a1c', sx + 520, 196, 16, 70, 4, 4);
    }
  });
  repeat(camX, 0.85, 520, x0, x1, (i, sx) => {
    limb(ctx, '#7d868f', [sx + 40, 0, sx + 40, 44], 3, 1.5);
    ellipse(ctx, '#c8733a', sx + 40, 76, 30, 30, 0, 5);
    ellipse(ctx, '#e8a060', sx + 32, 68, 10, 12, 0, 0);
    box(ctx, '#6b3a1c', sx + 34, 104, 12, 30, 4, 4);
  });
  ctx.fillStyle = '#2f6f73';
  ctx.fillRect(x0, 430, x1 - x0, G - 430);
  repeat(camX, 0.7, 120, x0, x1, (i, sx) => box(ctx, '#3f8c8c', sx + 14, 452, 92, G - 470, 6, 3.5), 120);
  box(ctx, '#f2e3c4', x0 - 10, 420, x1 - x0 + 20, 16, 2, 4);
  const tile = 54;
  repeat(camX, 1, tile, x0, x1, (i, sx) => {
    for (let row = 0; row < 2; row += 1) {
      ctx.fillStyle = (i + row) % 2 === 0 ? '#f2e3c4' : '#2c5d63';
      ctx.fillRect(sx, G + row * tile, tile, tile);
    }
  }, tile);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x0, G);
  ctx.lineTo(x1, G);
  ctx.stroke();
  glow(ctx, 640, 260, 700, 'rgba(255,200,120,0.12)');
}

function outside(ctx, camX, x0, x1, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, G);
  sky.addColorStop(0, '#101a3a');
  sky.addColorStop(1, '#3a3f78');
  ctx.fillStyle = sky;
  ctx.fillRect(x0, 0, x1 - x0, G);
  circle(ctx, '#f8f1d0', 1060, 140, 60, 0);
  glow(ctx, 1060, 140, 200, 'rgba(240,240,200,0.4)');
  ctx.fillStyle = '#f8f1d0';
  for (let s = 0; s < 40; s += 1) ctx.fillRect(hash01(s) * 1280, hash01(s + 99) * 380, 3, 3);
  ridge(ctx, camX, 0.2, x0, x1, 500, 30, '#202a4a', 0);
  repeat(camX, 0.5, 150, x0, x1, (i, sx) => poly(ctx, '#17203a', [sx, 580, sx + 50, 380 - hash01(i) * 80, sx + 100, 580], 4));
  ground(ctx, camX, x0, x1, '#233050', '#3b4f6a', '#1a2440');
}

export const BACKDROPS = [farmyard, barn, kitchen, outside];

/** Draw stage `index`'s scenery into the screen strip x0..x1, scrolled to camX. */
export function drawBackdrop(ctx, index, camX, x0, x1, t) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, 0, x1 - x0, VIEW.height);
  ctx.clip();
  BACKDROPS[index](ctx, camX, x0, x1, t);
  ctx.restore();
}

/** The doorway from stage `index` into the next, standing at screen x sx (the boundary). */
export function drawDoorway(ctx, index, sx, t) {
  if (index === 0) {
    poly(ctx, '#b5332a', [sx - 160, 0, sx + 30, 0, sx + 30, G, sx - 40, G, sx - 40, 260, sx - 160, 260], 6);
    box(ctx, '#f4efe2', sx - 54, 240, 84, 24, 4, 5);
    box(ctx, '#f4efe2', sx - 54, 240, 22, G - 240, 4, 5);
    inked(ctx, '#b5332a', (c) => {
      c.moveTo(sx - 54, 270);
      c.lineTo(sx - 230, 300);
      c.lineTo(sx - 230, G - 10);
      c.lineTo(sx - 54, G);
      c.closePath();
    }, 5);
    ctx.strokeStyle = '#f4efe2';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(sx - 64, 282);
    ctx.lineTo(sx - 220, G - 18);
    ctx.moveTo(sx - 220, 310);
    ctx.lineTo(sx - 64, G - 8);
    ctx.stroke();
    box(ctx, '#f4efe2', sx - 150, 150, 150, 56, 6, 5);
    drawText(ctx, 'BARN', sx - 75, 178, { size: 30, align: 'center', fill: '#b5332a', shadow: 0 });
  } else if (index === 1) {
    box(ctx, '#3a1210', sx - 90, 0, 90, G, 0, 6);
    box(ctx, '#f2e3c4', sx, 0, 70, G, 0, 6);
    box(ctx, '#e2a83f', sx + 70, 0, 30, G, 0, 5);
    circle(ctx, null, sx + 35, 190, 40, 0);
    for (let i = 0; i < 12; i += 1) {
      const a = (i * TAU) / 12;
      ellipse(ctx, ['#d9552a', '#f0a23a', '#c8402a'][i % 3], sx + 35 + Math.cos(a) * 34, 190 + Math.sin(a) * 34, 14, 8, a, 3);
    }
    box(ctx, '#7a3a24', sx - 60, G - 10, 170, 14, 4, 4);
    drawText(ctx, 'FARMHOUSE', sx + 35, 300, { size: 16, align: 'center', fill: '#2f6f73', shadow: 0, outline: 2 });
  } else {
    box(ctx, '#f2e3c4', sx - 30, 60, 40, G - 60, 0, 6);
    box(ctx, '#f2e3c4', sx - 30, 60, 260, 36, 0, 6);
    inked(ctx, '#2f6f73', (c) => {
      c.moveTo(sx + 10, 96);
      c.lineTo(sx - 120, 120);
      c.lineTo(sx - 120, G - 6);
      c.lineTo(sx + 10, G);
      c.closePath();
    }, 5);
    circle(ctx, '#e2a83f', sx - 100, 360, 8, 4);
    box(ctx, '#2c5d63', sx + 40, 20, 160, 40, 6, 4);
    drawText(ctx, 'FREEDOM', sx + 120, 40, { size: 22, align: 'center', fill: '#ffe066', shadow: 0 });
  }
}
