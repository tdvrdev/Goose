// Merges keyboard, touch and gamepad (Switch Pro / Joy-Con) into one button state.
export const BUTTON_NAMES = ['left', 'right', 'up', 'down', 'light', 'heavy', 'special', 'block', 'assist', 'start'];

export function emptyButtons() {
  const b = {};
  for (const n of BUTTON_NAMES) b[n] = false;
  return b;
}

const DEAD = 0.5;

// Standard mapping (Safari exposes Switch controllers this way):
// 0 bottom, 1 right, 2 left, 3 top, 4-5 L/R (block), 6-7 ZL/ZR (Pamela), 8 select(-), 9 start(+), 12-15 dpad.
export function mapGamepad(gp) {
  const b = emptyButtons();
  if (!gp || !gp.buttons) return b;
  const p = (i) => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5));
  const ax = gp.axes || [];
  const x = ax[0] || 0;
  const y = ax[1] || 0;
  b.left = p(14) || x < -DEAD;
  b.right = p(15) || x > DEAD;
  b.up = p(12) || p(0) || y < -DEAD;
  b.down = p(13) || y > DEAD;
  b.light = p(2);
  b.heavy = p(3);
  b.special = p(1);
  b.block = p(4) || p(5);
  b.assist = p(6) || p(7);
  b.start = p(9) || p(8);
  // Some non-standard pads report the d-pad as a hat on axis 9.
  if (gp.mapping !== 'standard' && ax.length > 9) {
    const h = ax[9];
    if (h > -1.1 && h < 1.1 && Math.abs(h) > 0.01) {
      const dir = Math.round((h + 1) * 3.5); // 0 up .. 7 up-left
      if ([0, 1, 7].includes(dir)) b.up = true;
      if ([1, 2, 3].includes(dir)) b.right = true;
      if ([3, 4, 5].includes(dir)) b.down = true;
      if ([5, 6, 7].includes(dir)) b.left = true;
    }
  }
  return b;
}

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', Space: 'up',
  ArrowDown: 'down', KeyS: 'down',
  KeyJ: 'light', KeyZ: 'light',
  KeyK: 'heavy', KeyX: 'heavy',
  KeyL: 'special', KeyC: 'special',
  ShiftLeft: 'block', ShiftRight: 'block', KeyI: 'block', KeyV: 'block',
  KeyO: 'assist', KeyU: 'assist', KeyB: 'assist',
  Enter: 'start', Escape: 'start', KeyP: 'start',
};

export function createInput({ getGamepads, listen = true, target } = {}) {
  const keys = emptyButtons();
  const touch = emptyButtons();
  const latch = emptyButtons(); // remembers very short taps between two polls
  let prev = emptyButtons();
  const pads = getGamepads || (() => (typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : []));
  let lastSource = 'keyboard';

  function setKey(code, down) {
    const name = KEYMAP[code];
    if (name) { keys[name] = down; if (down) latch[name] = true; }
    return !!name;
  }

  if (listen && target) {
    target.addEventListener('keydown', (e) => { if (setKey(e.code, true)) { lastSource = 'keyboard'; e.preventDefault(); } });
    target.addEventListener('keyup', (e) => { setKey(e.code, false); });
    target.addEventListener('blur', () => { for (const n of BUTTON_NAMES) keys[n] = false; });
  }

  function poll() {
    const s = emptyButtons();
    let list = [];
    try { list = pads() || []; } catch { list = []; }
    for (const gp of list) {
      if (!gp) continue;
      const m = mapGamepad(gp);
      for (const n of BUTTON_NAMES) if (m[n]) { s[n] = true; lastSource = 'gamepad'; }
    }
    for (const n of BUTTON_NAMES) {
      if (keys[n]) s[n] = true;
      if (touch[n]) { s[n] = true; lastSource = 'touch'; }
      if (latch[n]) { s[n] = true; latch[n] = false; }
    }
    const pressed = {};
    let any = false;
    for (const n of BUTTON_NAMES) {
      pressed[n] = s[n] && !prev[n];
      if (pressed[n]) any = true;
    }
    prev = { ...s };
    s.pressed = pressed;
    s.any = any;
    s.source = lastSource;
    return s;
  }

  return {
    poll,
    setKey,
    setTouch(name, down) { if (name in touch) { touch[name] = down; if (down) latch[name] = true; } },
    get source() { return lastSource; },
  };
}
