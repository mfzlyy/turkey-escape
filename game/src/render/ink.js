// The drawing kit every picture in the game is made with: shapes filled flat and outlined in one
// warm brown-black ink, so the turkey, the farmer, the props and the lettering read as one
// hand-inked cartoon. Each helper builds a path and then fills and inks it.

export const INK = '#2a120a';
export const TAU = Math.PI * 2;

/** Fill (when `fill` is set) and ink the path that `build` lays down. */
export function inked(ctx, fill, build, width = 5, ink = INK) {
  ctx.beginPath();
  build(ctx);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (width > 0) {
    ctx.lineWidth = width;
    ctx.strokeStyle = ink;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

export function ellipse(ctx, fill, x, y, rx, ry, rotation = 0, width = 5) {
  inked(ctx, fill, (c) => c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rotation, 0, TAU), width);
}

export function circle(ctx, fill, x, y, r, width = 5) {
  ellipse(ctx, fill, x, y, r, r, 0, width);
}

export function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function box(ctx, fill, x, y, w, h, r = 6, width = 5) {
  inked(ctx, fill, (c) => roundRectPath(c, x, y, w, h, r), width);
}

export function poly(ctx, fill, points, width = 5, close = true) {
  inked(ctx, fill, (c) => {
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    if (close) c.closePath();
  }, width);
}

/** A thick limb: an ink line with a coloured line inside it. */
export function limb(ctx, color, points, width, ink = 5) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  };
  trace();
  ctx.strokeStyle = INK;
  ctx.lineWidth = width + ink * 2;
  ctx.stroke();
  trace();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

/** A soft round light, added on top of what is there. */
export function glow(ctx, x, y, r, color, alpha = 1) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = gradient;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function clamp01(t) {
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

/** Ease out with a little overshoot, for things that pop in. */
export function easeBack(t) {
  const s = 1.7;
  const u = t - 1;
  return 1 + u * u * ((s + 1) * u + s);
}
