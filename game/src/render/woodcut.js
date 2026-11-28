// The hand-printed signature of the cover and end cards, borrowed from a woodblock print: a
// carved ink border whose inner edge is bitten by chisel cuts, and lettering pulled twice (a
// rust impression a hair out of register under the main one) with gouges cut across it.
import { drawText, measureText } from './lettering.js';

const INK = '#120c18';

/** Same jitter every frame: a carved edge must not crawl. */
const cut = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** A carved ink frame round the whole card, its inner edge notched by chisel strokes. */
export function woodcutFrame(ctx, width, height, depth = 16) {
  ctx.save();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.rect(0, 0, width, height);
  const edge = [];
  const step = 34;
  const side = (x0, y0, x1, y1, nx, ny, seed) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    for (let d = 0; d < len; d += step) {
      const k = d / len;
      const r = cut(seed + d);
      edge.push([x0 + (x1 - x0) * k + nx * r * 4, y0 + (y1 - y0) * k + ny * r * 4]);
      const mid = Math.min(1, (d + step * (0.35 + r * 0.3)) / len);
      edge.push([x0 + (x1 - x0) * mid + nx * (8 + r * 12), y0 + (y1 - y0) * mid + ny * (8 + r * 12)]);
    }
  };
  side(depth, depth, width - depth, depth, 0, 1, 1);
  side(width - depth, depth, width - depth, height - depth, -1, 0, 2);
  side(width - depth, height - depth, depth, height - depth, 0, -1, 3);
  side(depth, height - depth, depth, depth, 1, 0, 4);
  ctx.moveTo(edge[0][0], edge[0][1]);
  for (let i = edge.length - 1; i >= 0; i -= 1) ctx.lineTo(edge[i][0], edge[i][1]);
  ctx.closePath();
  ctx.fill('evenodd');
  ctx.restore();
}

/**
 * Print `text` like a woodblock: a rust impression nudged down-right, the main ink-rimmed
 * impression over it, then short gouges cut across the letters in the colour behind them.
 */
export function printText(ctx, text, x, y, { size, fill, align = 'center', under = '#a3311f', gouge = '#141a3a', wobble = 0.4 } = {}) {
  const off = size * 0.06;
  drawText(ctx, text, x + off, y + off, { size, align, fill: under, ink: under, shadow: 0, outline: size * 0.05, weight: 1.15, wobble });
  drawText(ctx, text, x, y, { size, align, fill, ink: INK, shadow: 0, weight: 1.15, wobble });
  const width = measureText(text, size);
  const left = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  ctx.save();
  ctx.strokeStyle = gouge;
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.5, size * 0.03);
  ctx.beginPath();
  for (let i = 0; i < Math.round(width / (size * 0.16)); i += 1) {
    const r = cut(i * 3.1 + size);
    const gx = left + (i + r * 0.6) * size * 0.16;
    const gy = y - size * 0.1 + r * size * 0.45;
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + size * (0.07 + r * 0.06), gy + size * 0.015);
  }
  ctx.stroke();
  ctx.restore();
}
