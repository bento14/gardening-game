// Keyboard, mouse and touch input, read as one small state object.
// Arrow keys or WASD walk the gardener; Space waters the bed in front;
// E plants a seed or harvests a ripe crop; Enter or a click starts and
// restarts; P pauses; M mutes.

const KEYS = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  Space: 'water',
  KeyE: 'action',
  Enter: 'confirm',
  KeyP: 'pause',
  KeyM: 'mute',
};

export function makeInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let mouseX = null;
  let mouseDown = false;

  function onKeyDown(event) {
    const name = KEYS[event.code];
    if (!name) return;
    event.preventDefault();
    if (!held.has(name)) pressed.add(name);
    held.add(name);
  }
  function onKeyUp(event) {
    const name = KEYS[event.code];
    if (name) held.delete(name);
  }
  function onPointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
  }
  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    mouseDown = true;
    pressed.add('confirm');
  }
  function onPointerUp() {
    mouseDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  /** The input for this frame: -1, 0 or 1 on each axis, plus one-shot flags. */
  function read() {
    let x = 0;
    if (held.has('left')) x -= 1;
    if (held.has('right')) x += 1;
    let y = 0;
    if (held.has('up')) y -= 1;
    if (held.has('down')) y += 1;
    const out = {
      x, y,
      water: held.has('water'),
      action: pressed.has('action'),
      confirm: pressed.has('confirm'),
      pause: pressed.has('pause'),
      mute: pressed.has('mute'),
      mouseX,
      mouseDown,
    };
    pressed.clear();
    return out;
  }

  return { read };
}
