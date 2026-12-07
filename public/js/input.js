// Keyboard (3 players share one keyboard) + gamepads (pad 1 = player 1, etc.)
const keys = {};
const just = new Set();
const PREVENT = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
addEventListener('keydown', e => {
  if (!keys[e.code]) just.add(e.code);
  keys[e.code] = true;
  if (PREVENT.includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

export const SCHEMES = [
  { left: ['KeyA'], right: ['KeyD'], jump: ['KeyW', 'Space'], action: ['KeyS', 'KeyF'], label: 'A / D move · W jump · S catch & throw' },
  { left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], action: ['ArrowDown'], label: '← / → move · ↑ jump · ↓ catch & throw' },
  { left: ['KeyJ'], right: ['KeyL'], jump: ['KeyI'], action: ['KeyK'], label: 'J / L move · I jump · K catch & throw' },
];

const prev = [{}, {}, {}];
export function pollInput() {
  const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
  return SCHEMES.map((s, i) => {
    const any = list => list.some(k => keys[k]);
    let left = any(s.left), right = any(s.right), jump = any(s.jump), action = any(s.action), start = false;
    const pad = pads[i];
    if (pad) {
      const ax = pad.axes[0] || 0, b = n => !!(pad.buttons[n] && pad.buttons[n].pressed);
      left = left || ax < -0.4 || b(14); right = right || ax > 0.4 || b(15);
      jump = jump || b(0); action = action || b(2) || b(1); start = b(9);
    }
    const p = prev[i];
    const out = { left, right, jump, action, start, jumpPressed: jump && !p.jump, actionPressed: action && !p.action, startPressed: start && !p.start };
    prev[i] = { jump, action, start };
    return out;
  });
}

export const pressed = code => just.has(code);
export function endFrame() { just.clear(); }
