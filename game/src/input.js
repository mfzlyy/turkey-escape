// Keyboard and mouse. Held keys steer the run; presses are queued until the loop takes them, so
// a tap between two frames is never lost and never counted twice. The pointer is tracked on the
// 1280x720 field for hovering and clicking menu buttons.

const KEYS = {
  jump: ['Space', 'ArrowUp', 'KeyW'],
  duck: ['ArrowDown', 'KeyS'],
  sprint: ['ArrowRight', 'KeyD', 'ShiftLeft', 'ShiftRight'],
  brake: ['ArrowLeft', 'KeyA'],
  pause: ['KeyP', 'Escape'],
  mute: ['KeyM'],
  confirm: ['Enter', 'NumpadEnter', 'Space'],
  restart: ['KeyR'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
};
const HANDLED = new Set(Object.values(KEYS).flat());

export function createInput(canvas, toField, onGesture) {
  const held = new Set();
  let pressed = new Set();
  let clicks = [];
  const pointer = { x: -1, y: -1, active: false };

  window.addEventListener('keydown', (event) => {
    if (!HANDLED.has(event.code)) return;
    event.preventDefault();
    onGesture();
    held.add(event.code);
    if (!event.repeat) pressed.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('pointermove', (event) => {
    Object.assign(pointer, toField(event.clientX, event.clientY), { active: true });
  });
  canvas.addEventListener('pointerleave', () => {
    pointer.active = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    onGesture();
    const at = toField(event.clientX, event.clientY);
    Object.assign(pointer, at, { active: true });
    clicks.push(at);
  });

  const isHeld = (action) => KEYS[action].some((code) => held.has(code));
  const wasPressed = (keys, action) => KEYS[action].some((code) => keys.has(code));

  return {
    pointer,
    /** The presses and clicks since the last call. */
    take() {
      const taken = { keys: pressed, clicks };
      pressed = new Set();
      clicks = [];
      return taken;
    },
    pressedAction: wasPressed,
    /** The run's controls for one step; `keys` are this frame's presses (given to the first step only). */
    controls(keys) {
      const jumpPressed = wasPressed(keys, 'jump');
      const duckPressed = wasPressed(keys, 'duck');
      return {
        jumpPressed,
        jumpHeld: isHeld('jump'),
        duck: isHeld('duck'),
        duckPressed,
        sprint: isHeld('sprint'),
        brake: isHeld('brake'),
        leavePressed: jumpPressed || duckPressed || wasPressed(keys, 'sprint'),
      };
    },
  };
}
