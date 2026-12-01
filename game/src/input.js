// Keyboard + mouse input. Keys are tracked by code so WASD and arrows both
// work; mouse position is converted to world coordinates by the renderer.
export function createInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicked: false,
    clickX: 0,
    clickY: 0,
    pressedKeys: new Set(),
  };
  const keyMap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
  };
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return; // holding a key must not re-trigger toggles
    const dir = keyMap[event.code];
    if (dir) {
      input[dir] = true;
      event.preventDefault();
    }
    input.pressedKeys.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    const dir = keyMap[event.code];
    if (dir) input[dir] = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    input.mouseDown = true;
    input.clicked = true;
    const rect = canvas.getBoundingClientRect();
    input.clickX = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.clickY = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  return input;
}

export function consumeKey(input, code) {
  if (input.pressedKeys.has(code)) {
    input.pressedKeys.delete(code);
    return true;
  }
  return false;
}

export function consumeClick(input) {
  if (!input.clicked) return null;
  input.clicked = false;
  return { x: input.clickX, y: input.clickY };
}
