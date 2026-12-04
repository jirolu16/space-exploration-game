// Keyboard and mouse, read fresh every frame: WASD or arrows thrust the
// ship in that direction, W warps when the drive is ready, Space or a
// click confirms, P pauses, and clicking a planet sets it as the nav
// target the map draws a line to.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_WARP = 4;

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  let click = null; // {x, y} in canvas pixels, consumed by the caller

  function onKeyDown(event) {
    if (event.repeat) return;
    const dir = KEYMAP[event.code];
    if (dir) {
      held.add(dir);
      event.preventDefault();
      return;
    }
    if (event.code === 'Space' || event.code === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.code === 'KeyE') {
      actions |= ACTION_WARP;
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      actions |= ACTION_PAUSE;
    }
  }

  function onKeyUp(event) {
    const dir = KEYMAP[event.code];
    if (dir) held.delete(dir);
  }

  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    click = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
    actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);

  /** Thrust direction this frame: -1, 0 or 1 on each axis. */
  function direction() {
    const x = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
    const y = (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0);
    return { x, y };
  }

  /** One-shot actions since the last call, then cleared. */
  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  /** The last click in canvas pixels, if any, then cleared. */
  function takeClick() {
    const taken = click;
    click = null;
    return taken;
  }

  return { direction, takeActions, takeClick };
}
