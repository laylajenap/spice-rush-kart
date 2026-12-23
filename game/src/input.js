// Keyboard and pointer input. Held keys give steering, throttle and drift;
// one-shot presses (use the item, confirm, pause) are queued as bit flags
// and taken once by the loop, so a press between two frames is never lost
// and never counted twice.
//
// Space does double duty: hold it to drift in a race, press it to confirm
// on a menu. Enter confirms on a menu and uses the item in a race. The
// loop only reads the flags its screen cares about, so the two jobs never
// fight.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_ITEM = 4;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const DRIFT = new Set(['ShiftLeft', 'ShiftRight', 'Space']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let drift = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (DRIFT.has(event.code)) {
      drift = true;
      if (event.code === 'Space' && !event.repeat) actions |= ACTION_CONFIRM;
    } else if (event.code === 'Enter') {
      if (!event.repeat) actions |= ACTION_CONFIRM | ACTION_ITEM;
    } else if (event.code === 'KeyE') {
      if (!event.repeat) actions |= ACTION_ITEM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (DRIFT.has(event.code)) drift = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    up = false;
    down = false;
    drift = false;
  });
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM;
  });

  return {
    /** The driving control for this frame, for stepKart. */
    control() {
      return {
        throttle: up,
        brake: down,
        steer: (right ? 1 : 0) - (left ? 1 : 0),
        drift,
        useItem: false,
      };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
