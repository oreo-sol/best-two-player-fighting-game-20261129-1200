// Input: keyboard state for both players plus mouse clicks on menu buttons.
// Keys are read as a held set; edge detection (just pressed) lives here so a
// single tap never fires the same attack twice.

import { KEY_CONFIRM, KEYS_P1, KEYS_P2 } from './config.js';

function emptyPlayer() {
  return { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
}

/** Create the input tracker and wire its listeners to the window. */
export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const clicks = [];
  const state = {
    p1: emptyPlayer(), p2: emptyPlayer(),
    confirm: false, menu: false,
  };

  function mapKeys(mapping, out) {
    out.left = held.has(mapping.left);
    out.right = held.has(mapping.right);
    out.jump = held.has(mapping.jump);
    out.block = held.has(mapping.block);
    out.jab = pressed.has(mapping.jab);
    out.kick = pressed.has(mapping.kick);
    out.special = pressed.has(mapping.special);
  }

  function onKeyDown(e) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
    if (e.code === KEY_CONFIRM) state.confirm = true;
    if (e.code === 'Escape') state.menu = true;
  }
  function onKeyUp(e) { held.delete(e.code); }
  function onClick(e) {
    const rect = canvas.getBoundingClientRect();
    clicks.push({
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    });
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('click', onClick);

  return {
    /** Refresh the per-player snapshots from the held/pressed sets. */
    poll() {
      mapKeys(KEYS_P1, state.p1);
      mapKeys(KEYS_P2, state.p2);
    },
    /** Clear one-frame edge presses; call once per frame after the game reads them. */
    endFrame() {
      pressed.clear();
      state.confirm = false;
      state.menu = false;
    },
    /** Take and clear the clicks since the last frame. */
    takeClicks() { const c = clicks.splice(0); return c; },
    state,
  };
}

/** Did a click land inside this rectangle (canvas coordinates)? */
export function clickedIn(clicks, rect) {
  return clicks.some((c) => c.x >= rect.x && c.x <= rect.x + rect.w && c.y >= rect.y && c.y <= rect.y + rect.h);
}

/** A quiet P2: true when player two has pressed nothing lately. */
export function p2IsIdle(idleFrames) { return idleFrames > 300; }

/** True when either player pressed any gameplay key this frame. */
export function anyKeyPressed(s) {
  const p = (o) => o.left || o.right || o.jump || o.block || o.jab || o.kick || o.special;
  return p(s.p1) || p(s.p2);
}
