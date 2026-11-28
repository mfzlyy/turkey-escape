// "Harvest Block", the game's own lettering: every letter is a few thick strokes on a 4-by-6 grid,
// drawn with round ends, an ink outline and a drop shadow, so titles, buttons and the HUD share
// one chunky hand-lettered look and need no font file. Lower case is drawn as capitals.
import { INK } from './ink.js';

const DOT = (x, y) => [x, y, x + 0.01, y];

/** Each glyph: its width in grid units and its strokes, each a flat list of x,y pairs. */
const GLYPHS = {
  A: [4, [0, 6, 0, 2, 2, 0, 4, 2, 4, 6], [0, 3.7, 4, 3.7]],
  B: [4, [0, 3, 0, 0, 2.9, 0, 3.9, 1, 3.9, 2, 2.9, 3, 0, 3], [0, 3, 3.1, 3, 4.1, 4, 4.1, 5, 3.1, 6, 0, 6, 0, 3]],
  C: [4, [4, 1.2, 3, 0, 1, 0, 0, 1, 0, 5, 1, 6, 3, 6, 4, 4.8]],
  D: [4, [0, 0, 0, 6, 2.4, 6, 4, 4.4, 4, 1.6, 2.4, 0, 0, 0]],
  E: [3.6, [3.6, 0, 0, 0, 0, 6, 3.6, 6], [0, 3, 2.8, 3]],
  F: [3.6, [3.6, 0, 0, 0, 0, 6], [0, 3, 2.8, 3]],
  G: [4, [4, 1.2, 3, 0, 1, 0, 0, 1, 0, 5, 1, 6, 3, 6, 4, 5, 4, 3.4, 2.3, 3.4]],
  H: [4, [0, 0, 0, 6], [4, 0, 4, 6], [0, 3, 4, 3]],
  I: [2, [0, 0, 2, 0], [1, 0, 1, 6], [0, 6, 2, 6]],
  J: [3.6, [3.6, 0, 3.6, 5, 2.6, 6, 1, 6, 0, 5]],
  K: [4, [0, 0, 0, 6], [4, 0, 0.2, 3.6], [1.5, 2.6, 4, 6]],
  L: [3.4, [0, 0, 0, 6, 3.4, 6]],
  M: [5, [0, 6, 0, 0, 2.5, 3.4, 5, 0, 5, 6]],
  N: [4, [0, 6, 0, 0, 4, 6, 4, 0]],
  O: [4.2, [1.1, 0, 3.1, 0, 4.2, 1.1, 4.2, 4.9, 3.1, 6, 1.1, 6, 0, 4.9, 0, 1.1, 1.1, 0]],
  P: [4, [0, 6, 0, 0, 3, 0, 4, 1, 4, 2.3, 3, 3.3, 0, 3.3]],
  Q: [4.2, [1.1, 0, 3.1, 0, 4.2, 1.1, 4.2, 4.9, 3.1, 6, 1.1, 6, 0, 4.9, 0, 1.1, 1.1, 0], [2.6, 4.4, 4.4, 6.4]],
  R: [4, [0, 6, 0, 0, 3, 0, 4, 1, 4, 2.3, 3, 3.3, 0, 3.3], [2, 3.3, 4, 6]],
  S: [4, [4, 1, 3, 0, 1, 0, 0, 1, 0, 2, 1, 3, 3, 3, 4, 4, 4, 5, 3, 6, 1, 6, 0, 5]],
  T: [4, [0, 0, 4, 0], [2, 0, 2, 6]],
  U: [4, [0, 0, 0, 5, 1, 6, 3, 6, 4, 5, 4, 0]],
  V: [4.4, [0, 0, 2.2, 6, 4.4, 0]],
  W: [5.6, [0, 0, 1.3, 6, 2.8, 2.4, 4.3, 6, 5.6, 0]],
  X: [4, [0, 0, 4, 6], [4, 0, 0, 6]],
  Y: [4, [0, 0, 2, 3, 4, 0], [2, 3, 2, 6]],
  Z: [4, [0, 0, 4, 0, 0, 6, 4, 6]],
  0: [4, [1, 0, 3, 0, 4, 1, 4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0]],
  1: [3, [0, 1.3, 1.6, 0, 1.6, 6], [0, 6, 3, 6]],
  2: [4, [0, 1, 1, 0, 3, 0, 4, 1, 4, 2.2, 0, 6, 4, 6]],
  3: [4, [0, 0.8, 1, 0, 3, 0, 4, 1, 4, 2, 3, 3, 1.6, 3], [3, 3, 4, 4, 4, 5, 3, 6, 1, 6, 0, 5.2]],
  4: [4.2, [3.2, 6, 3.2, 0, 0, 4, 4.2, 4]],
  5: [4, [3.8, 0, 0.3, 0, 0, 2.7, 3, 2.7, 4, 3.7, 4, 5, 3, 6, 1, 6, 0, 5.2]],
  6: [4, [3.6, 0.6, 2.8, 0, 1, 0, 0, 1, 0, 5, 1, 6, 3, 6, 4, 5, 4, 4, 3, 3, 1, 3, 0, 4]],
  7: [4, [0, 0, 4, 0, 1.4, 6]],
  8: [4, [1, 3, 0, 2, 0, 1, 1, 0, 3, 0, 4, 1, 4, 2, 3, 3, 1, 3, 0, 4, 0, 5, 1, 6, 3, 6, 4, 5, 4, 4, 3, 3]],
  9: [4, [0.4, 5.4, 1.2, 6, 3, 6, 4, 5, 4, 1, 3, 0, 1, 0, 0, 1, 0, 2, 1, 3, 3, 3, 4, 2]],
  '!': [1, [0.5, 0, 0.5, 3.9], DOT(0.5, 5.8)],
  '?': [4, [0, 1, 1, 0, 3, 0, 4, 1, 4, 2, 2, 3.3, 2, 4], DOT(2, 5.8)],
  '.': [1, DOT(0.5, 5.8)],
  ',': [1, [0.8, 5.5, 0.2, 7]],
  ':': [1, DOT(0.5, 1.9), DOT(0.5, 5.6)],
  "'": [1, [0.5, 0, 0.5, 1.8]],
  '-': [3, [0, 3, 3, 3]],
  '+': [4, [0, 3, 4, 3], [2, 1, 2, 5]],
  '/': [3, [0, 6, 3, 0]],
  '%': [4, [0, 6, 4, 0], DOT(0.5, 0.9), DOT(3.5, 5.1)],
  '(': [1.6, [1.6, 0, 0.3, 1.6, 0.3, 4.4, 1.6, 6]],
  ')': [1.6, [0, 0, 1.3, 1.6, 1.3, 4.4, 0, 6]],
  '↑': [4, [2, 6, 2, 0.4], [0, 2.2, 2, 0.2, 4, 2.2]],
  '↓': [4, [2, 0, 2, 5.6], [0, 3.8, 2, 5.8, 4, 3.8]],
  '←': [5, [5, 3, 0.4, 3], [2.2, 1, 0.2, 3, 2.2, 5]],
  '→': [5, [0, 3, 4.6, 3], [2.8, 1, 4.8, 3, 2.8, 5]],
  '×': [3, [0, 1.8, 3, 4.8], [3, 1.8, 0, 4.8]],
  '#': [4.4, [1.4, 0.6, 1, 5.4], [3.4, 0.6, 3, 5.4], [0, 2, 4.4, 2], [0, 4, 4.4, 4]],
  ' ': [2.2],
};

const SPACING = 1.5;

function glyphOf(char) {
  return GLYPHS[char] ?? GLYPHS[char.toUpperCase()] ?? GLYPHS[' '];
}

/** The width of `text` at a cap height of `size` pixels. */
export function measureText(text, size, spacing = SPACING) {
  const unit = size / 6;
  let width = 0;
  for (const char of text) width += (glyphOf(char)[0] + spacing) * unit;
  return Math.max(0, width - spacing * unit);
}

function tracePath(ctx, text, x, y, unit, spacing, wobble) {
  ctx.beginPath();
  let cursor = x;
  let index = 0;
  for (const char of text) {
    const [width, ...strokes] = glyphOf(char);
    const lift = wobble ? Math.sin(index * 2.3) * wobble * unit : 0;
    for (const stroke of strokes) {
      ctx.moveTo(cursor + stroke[0] * unit, y + lift + stroke[1] * unit);
      for (let i = 2; i < stroke.length; i += 2) ctx.lineTo(cursor + stroke[i] * unit, y + lift + stroke[i + 1] * unit);
    }
    cursor += (width + spacing) * unit;
    index += 1;
  }
}

/**
 * Letter `text` with its middle at y. Options: size (cap height), fill (a colour, or two for a
 * top-to-bottom gradient), align (left, center, right), weight (stroke thickness), outline
 * (ink width), shadow (drop in pixels), wobble (a hand-lettered bounce), alpha, spacing.
 */
export function drawText(ctx, text, x, y, options = {}) {
  const { size = 32, fill = '#fff4dc', align = 'left', weight = 1, outline = null, shadow = null, wobble = 0, alpha = 1, spacing = SPACING, ink = INK } = options;
  const unit = size / 6;
  const width = measureText(text, size, spacing);
  const left = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  const top = y - size / 2;
  const stroke = Math.max(2, unit * 1.25 * weight);
  const rim = outline ?? Math.max(2.5, stroke * 0.55);
  const drop = shadow ?? Math.max(2, size * 0.09);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (drop > 0) {
    tracePath(ctx, text, left, top + drop, unit, spacing, wobble);
    ctx.strokeStyle = ink;
    ctx.lineWidth = stroke + rim * 2;
    ctx.stroke();
  }
  tracePath(ctx, text, left, top, unit, spacing, wobble);
  ctx.strokeStyle = ink;
  ctx.lineWidth = stroke + rim * 2;
  ctx.stroke();
  if (Array.isArray(fill)) {
    const gradient = ctx.createLinearGradient(0, top, 0, top + size);
    fill.forEach((color, i) => gradient.addColorStop(i / (fill.length - 1), color));
    ctx.strokeStyle = gradient;
  } else ctx.strokeStyle = fill;
  ctx.lineWidth = stroke;
  ctx.stroke();
  ctx.restore();
  return width;
}
