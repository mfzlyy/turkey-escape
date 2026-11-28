// A sticker-style rim around a character: the figure is drawn once into an offscreen canvas, its
// shape is flooded with one light colour and stamped around it, and the figure goes on top. The
// rim keeps Gus and the farmer readable as bold silhouettes against any stage, dark barn boards
// or busy kitchen wallpaper alike, and at the small sizes the screenshots are shown at.

const layers = { figure: null, shape: null };

function layer(name, width, height) {
  let canvas = layers[name];
  if (!canvas) canvas = layers[name] = document.createElement('canvas');
  if (canvas.width < width || canvas.height < height) {
    canvas.width = Math.max(canvas.width, width);
    canvas.height = Math.max(canvas.height, height);
  }
  return canvas;
}

const RING = Array.from({ length: 12 }, (_, i) => [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)]);

/**
 * Draw `paint(ctx)` (which draws in field coordinates) with a `rim`-pixel outline of `color`.
 * left, top, width, height: a field-space box sure to hold the figure.
 */
export function drawWithRim(ctx, left, top, width, height, color, rim, paint) {
  const m = ctx.getTransform();
  const scale = Math.hypot(m.a, m.b) || 1;
  const pad = rim + 2;
  const w = Math.ceil((width + pad * 2) * scale);
  const h = Math.ceil((height + pad * 2) * scale);
  const figure = layer('figure', w, h);
  const shape = layer('shape', w, h);
  const f = figure.getContext('2d');
  f.setTransform(1, 0, 0, 1, 0, 0);
  f.clearRect(0, 0, w, h);
  f.setTransform(scale, 0, 0, scale, (pad - left) * scale, (pad - top) * scale);
  f.globalAlpha = ctx.globalAlpha;
  paint(f);
  f.globalAlpha = 1;
  const s = shape.getContext('2d');
  s.setTransform(1, 0, 0, 1, 0, 0);
  s.globalCompositeOperation = 'source-over';
  s.clearRect(0, 0, w, h);
  s.drawImage(figure, 0, 0, w, h, 0, 0, w, h);
  s.globalCompositeOperation = 'source-in';
  s.fillStyle = color;
  s.fillRect(0, 0, w, h);
  s.globalCompositeOperation = 'source-over';
  const x = left - pad;
  const y = top - pad;
  const fw = w / scale;
  const fh = h / scale;
  ctx.save();
  ctx.globalAlpha = 1;
  for (const [dx, dy] of RING) ctx.drawImage(shape, 0, 0, w, h, x + dx * rim, y + dy * rim, fw, fh);
  ctx.drawImage(figure, 0, 0, w, h, x, y, fw, fh);
  ctx.restore();
}
