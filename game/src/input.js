// Keyboard and pointer input. Held keys give a movement direction; one-shot presses (start,
// pause, dash, mute) are queued as flags and taken once by the loop, so a press between two
// frames is never lost and never counted twice. The mouse steers the skiff: moving the pointer
// sets a target the ship eases toward, and a click dashes. Keyboard movement always wins over
// the mouse while a movement key is held.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Enter']);
const DASH = new Set(['Space', 'ShiftLeft', 'ShiftRight']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let actions = 0;
  let dash = false;
  let muted = false;
  let mouse = { x: 640, y: 600 };
  let mouseSeen = false;
  let mouseSeenAt = 0;

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (DASH.has(event.code)) {
      if (!event.repeat) {
        dash = true;
        actions |= ACTION_CONFIRM;
      }
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyM') {
      if (!event.repeat) muted = true;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    up = false;
    down = false;
    left = false;
    right = false;
  });
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    mouseSeen = true;
    mouseSeenAt = performance.now();
    dash = true;
    actions |= ACTION_CONFIRM;
  });
  target.addEventListener('pointermove', (event) => {
    const rect = target.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    mouseSeen = true;
    mouseSeenAt = performance.now();
  });

  return {
    /** Movement direction, each component -1, 0 or 1. */
    move() {
      return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Whether Space / Shift / click was pressed since the last call. */
    takeDash() {
      const taken = dash;
      dash = false;
      return taken;
    },
    takeMute() {
      const taken = muted;
      muted = false;
      return taken;
    },
    /** Last known mouse position in canvas CSS pixels, or null if never moved. */
    mouse() {
      if (!mouseSeen) return null;
      return { x: mouse.x, y: mouse.y, at: mouseSeenAt };
    },
  };
}
