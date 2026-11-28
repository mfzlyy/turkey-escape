// The screens and their buttons: where each button sits on the 1280x720 field, which one the
// keyboard has selected, which one the pointer is over, and what a click or Enter does. Drawing
// is left to render/screens.js; actions are handed to main.js by id.

export const SCREEN_TITLE = 'title';
export const SCREEN_HOWTO = 'howto';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_END = 'end';

function column(x, y, w, h, gap, items) {
  return items.map(([id, label], i) => ({ id, label, x, y: y + i * (h + gap), w, h }));
}

/** The buttons a screen shows, top to bottom (the keyboard moves through them in this order). */
export function buttonsFor(screen, muted) {
  const sound = muted ? 'SOUND: OFF' : 'SOUND: ON';
  switch (screen) {
    case SCREEN_TITLE:
      return column(912, 318, 320, 70, 16, [['play', 'RUN!'], ['howto', 'HOW TO PLAY'], ['mute', sound]]);
    case SCREEN_HOWTO:
      return [{ id: 'back', label: 'GOT IT!', x: 500, y: 610, w: 280, h: 66 }];
    case SCREEN_PAUSED:
      return column(480, 250, 320, 62, 14, [['resume', 'RESUME'], ['restart', 'RESTART'], ['mute', sound], ['quit', 'QUIT TO TITLE']]);
    case SCREEN_END:
      return [
        { id: 'newrun', label: 'NEW RUN', x: 726, y: 598, w: 206, h: 64 },
        { id: 'retry', label: 'RETRY', x: 944, y: 598, w: 150, h: 64 },
        { id: 'quit', label: 'MENU', x: 1106, y: 598, w: 118, h: 64 },
      ];
    case SCREEN_PLAY:
      return [
        { id: 'pause', label: '', x: 1148, y: 644, w: 48, h: 48 },
        { id: 'mute', label: '', x: 1206, y: 644, w: 48, h: 48 },
      ];
    default:
      return [];
  }
}

export function buttonAt(buttons, x, y) {
  return buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) ?? null;
}

/** Keyboard focus that wraps around the list; play's corner buttons are mouse-only. */
export function moveSelection(index, count, step) {
  if (count === 0) return 0;
  return (index + step + count) % count;
}
