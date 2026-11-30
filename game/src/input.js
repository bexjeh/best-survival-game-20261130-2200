// Tidehollow Beacon — keyboard and mouse input with a small press buffer,
// so a key tapped a fraction early still lands.

export function makeInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(), // keys pressed since the last frame was consumed
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
    mousePressed: false,
    anyKey: false,
  };

  const codeOf = (e) => e.code;

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      input.keys.add(codeOf(e));
      input.pressed.add(codeOf(e));
      input.anyKey = true;
    }
  });
  window.addEventListener('keyup', (e) => input.keys.delete(codeOf(e)));
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * 1280;
    input.mouseY = ((e.clientY - r.top) / r.height) * 720;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) {
      input.mouseDown = true;
      input.mousePressed = true;
      input.anyKey = true;
    }
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });

  return input;
}

export function axis(input, neg, pos) {
  const a = input.keys.has(neg) ? -1 : 0;
  const b = input.keys.has(pos) ? 1 : 0;
  return a + b;
}

export function moveVector(input) {
  const x = axis(input, 'ArrowLeft', 'ArrowRight') + axis(input, 'KeyA', 'KeyD');
  const y = axis(input, 'ArrowUp', 'ArrowDown') + axis(input, 'KeyW', 'KeyS');
  const len = Math.hypot(x, y);
  if (len === 0) return { x: 0, y: 0 };
  return { x: x / len, y: y / len };
}

export function wasPressed(input, ...codes) {
  return codes.some((c) => input.pressed.has(c));
}

export function endFrame(input) {
  input.pressed.clear();
  input.mousePressed = false;
  input.anyKey = false;
}
