// input.js — keyboard first, mouse if you like it.
//   W/S or Shift/Ctrl .. throttle        ↑/↓ .. climb / descend
//   A/D or ←/→ ......... bank            mouse .. steer toward pointer
//   Space .............. start / restart P ..... pause    M .. mute

export function makeInput(canvas) {
  const keys = new Set();
  const state = {
    throttleUp: false, throttleDown: false,
    pitchUp: false, pitchDown: false,
    rollLeft: false, rollRight: false,
    mousePitch: 0, mouseRoll: 0, mouseActive: false,
    pressed: new Set(), // edge-triggered, cleared each frame by main
  };
  const down = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!keys.has(e.code)) state.pressed.add(e.code);
    keys.add(e.code);
    sync();
  };
  const up = (e) => { keys.delete(e.code); sync(); };
  function sync() {
    const has = (...codes) => codes.some((c) => keys.has(c));
    state.throttleUp = has('KeyW', 'ShiftLeft', 'ShiftRight');
    state.throttleDown = has('KeyS', 'ControlLeft', 'ControlRight');
    state.pitchUp = has('ArrowUp');
    state.pitchDown = has('ArrowDown');
    state.rollLeft = has('KeyA', 'ArrowLeft');
    state.rollRight = has('KeyD', 'ArrowRight');
  }
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', () => { keys.clear(); sync(); });

  let mouseTimer = 0;
  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    // Dead zone in the middle so the mouse can rest without steering.
    state.mouseRoll = Math.abs(nx) < 0.12 ? 0 : (nx - Math.sign(nx) * 0.12) * 1.15;
    state.mousePitch = Math.abs(ny) < 0.12 ? 0 : -(ny - Math.sign(ny) * 0.12) * 0.95;
    state.mouseActive = true;
    clearTimeout(mouseTimer);
    mouseTimer = setTimeout(() => {
      state.mouseActive = false; state.mouseRoll = 0; state.mousePitch = 0;
    }, 2600);
  });
  canvas.addEventListener('pointerdown', () => state.pressed.add('Pointer'));
  return state;
}
