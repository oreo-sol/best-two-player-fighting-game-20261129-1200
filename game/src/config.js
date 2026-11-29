// Dusk Rooftop Duel — shared constants: arena, fighters, moves, timing.
// Two original fighters meet on a Jakarta rooftop at dusk: Kira "Ember" Sari,
// a fast kickboxer in ember orange, and Bram "Stone" Wijaya, a heavy silat
// brawler in slate blue. Nothing here copies any commercial fighting game.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FLOOR_Y = 600;
export const GRAVITY = 0.9;
export const WALK_SPEED = 4.2;
export const JUMP_VELOCITY = -16;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;

// Move table: every move has distinct reach, damage, startup and recovery,
// so the match-up rewards reading the opponent instead of mashing one button.
export const MOVES = {
  jab:   { name: 'Light Punch', reach: 62,  damage: 5,  startup: 4,  active: 3, recovery: 10, hitstop: 4, knockback: 3,  height: 'mid' },
  kick:  { name: 'Heavy Kick',  reach: 92,  damage: 10, startup: 10, active: 4, recovery: 18, hitstop: 6, knockback: 7,  height: 'mid' },
  special: { name: 'Ember Rush', reach: 118, damage: 16, startup: 16, active: 5, recovery: 26, hitstop: 9, knockback: 12, height: 'mid' },
};

// Fighter definitions: silhouette, palette and feel differ on purpose.
export const FIGHTERS = {
  kira: {
    id: 'kira', name: 'KIRA "EMBER" SARI', short: 'KIRA',
    color: '#ff6b35', dark: '#c23a12', trim: '#ffd23f', skin: '#8a5a3b',
    height: 168, width: 46, speed: 4.8, jump: -17,
    stance: 'kickboxer', blurb: 'Fast fists, faster feet. Her Ember Rush closes the gap in a blink.',
  },
  bram: {
    id: 'bram', name: 'BRAM "STONE" WIJAYA', short: 'BRAM',
    color: '#4a7dd6', dark: '#274a86', trim: '#9fd8ff', skin: '#6b4a2f',
    height: 186, width: 56, speed: 3.6, jump: -15,
    stance: 'silat', blurb: 'Slow, heavy, immovable. One clean kick ends arguments.',
  },
};

export const STAGE = {
  name: 'ROOFTOP AT DUSK — JAKARTA',
  skyTop: '#2b1a4d', skyMid: '#7a2d5e', skyLow: '#ff8c42',
  sun: '#ffd23f', floor: '#3a2f4a', floorEdge: '#ff6b35',
};

// Keyboard layout: two players share one keyboard, shown on screen.
export const KEYS_P1 = { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', kick: 'KeyG', special: 'KeyH' };
export const KEYS_P2 = { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'KeyK', kick: 'KeyL', special: 'Semicolon' };
export const KEY_CONFIRM = 'Enter';
export const KEY_MENU = 'Escape';

// How long player two may sit untouched before the sparring partner wakes.
export const P2_IDLE_FRAMES = 300;
export const COUNTDOWN_FRAMES = 180;
