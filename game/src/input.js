// Input: mouse and keyboard, one small surface. The game listens for
// clicks and Space; the caller decides what each press means in its state.
export function newInput() {
  return {
    mouseX: 0,
    mouseY: 0,
    clicked: false, // consumed by the game loop each frame
    clickX: 0,
    clickY: 0,
    spaceDown: false,
    spacePressed: false, // consumed by the game loop each frame
    reelHeld: false, // mouse held OR space held: the reel
    keys: {},
  };
}

export function bindInput(input, canvas) {
  const pos = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = pos(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = pos(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.clicked = true;
    input.clickX = p.x;
    input.clickY = p.y;
    input.reelHeld = true;
  });
  window.addEventListener('mouseup', () => {
    input.reelHeld = false;
  });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      if (!input.keys.Space) input.spacePressed = true;
      input.keys.Space = true;
      input.spaceDown = true;
      input.reelHeld = true;
      e.preventDefault();
    }
    if (e.code === 'KeyM') input.keys.M = true;
    if (e.code === 'Escape') input.keys.Escape = true;
    if (e.code === 'Digit1') input.keys.Digit1 = true;
    if (e.code === 'Digit2') input.keys.Digit2 = true;
    if (e.code === 'Digit3') input.keys.Digit3 = true;
    if (e.code === 'KeyS') input.keys.KeyS = true;
    if (e.code === 'KeyB') input.keys.KeyB = true;
    if (e.code === 'Enter') input.keys.Enter = true;
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
      input.keys.Space = false;
      input.spaceDown = false;
      if (!input.mouseDown) input.reelHeld = false;
    }
  });
  // Keep mouse-held state honest when the pointer leaves the canvas.
  canvas.addEventListener('mouseleave', () => {
    input.reelHeld = input.spaceDown;
  });
}

/** Clear the one-frame presses after the game has read them. */
export function endFrameInput(input) {
  input.clicked = false;
  input.spacePressed = false;
  input.keys.M = false;
  input.keys.Escape = false;
  input.keys.Digit1 = false;
  input.keys.Digit2 = false;
  input.keys.Digit3 = false;
  input.keys.KeyS = false;
  input.keys.KeyB = false;
  input.keys.Enter = false;
}

/** Is the pointer inside the given rectangle? */
export function hitRect(input, x, y, w, h) {
  return input.mouseX >= x && input.mouseX <= x + w && input.mouseY >= y && input.mouseY <= y + h;
}

/** Was this frame's click inside the given rectangle? */
export function clickedRect(input, x, y, w, h) {
  return input.clicked && hitRect(input, x, y, w, h);
}
