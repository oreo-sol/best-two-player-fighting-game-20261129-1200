// Fighters: state, physics and the move state machine.
// Each fighter owns its position, health, facing, current move and timers.
// Combat resolution lives in combat.js; this file only moves bodies.

import { FLOOR_Y, GRAVITY, MOVES, WALK_SPEED } from './config.js';

export const STATE_IDLE = 'idle';
export const STATE_WALK = 'walk';
export const STATE_JUMP = 'jump';
export const STATE_CROUCH = 'crouch';
export const STATE_BLOCK = 'block';
export const STATE_ATTACK = 'attack';
export const STATE_HIT = 'hit';
export const STATE_KO = 'ko';
export const STATE_WIN = 'win';

/** Build a fighter from a FIGHTERS definition, standing on its start side. */
export function createFighter(def, x, facing) {
  return {
    def, x, y: FLOOR_Y, vx: 0, vy: 0, facing,
    hp: 100, roundsWon: 0, state: STATE_IDLE,
    move: null, moveFrame: 0, hasHit: false,
    hitTimer: 0, blockHeld: false, crouching: false,
    airborne: false, anim: 0, walkPhase: 0,
  };
}

/** Place a fighter back at its start spot for a fresh round. */
export function resetFighter(f, x, facing) {
  f.x = x; f.y = FLOOR_Y; f.vx = 0; f.vy = 0; f.facing = facing;
  f.hp = 100; f.state = STATE_IDLE; f.move = null; f.moveFrame = 0;
  f.hasHit = false; f.hitTimer = 0; f.airborne = false; f.anim = 0;
}

/** Start a move if the fighter is free to act; returns true when it starts. */
export function startMove(f, moveKey) {
  if (f.state === STATE_KO || f.state === STATE_HIT) return false;
  if (f.state === STATE_ATTACK) return false;
  const move = MOVES[moveKey];
  if (!move) return false;
  f.move = moveKey; f.moveFrame = 0; f.hasHit = false;
  f.state = STATE_ATTACK; f.vx = 0;
  if (moveKey === 'special') f.vx = 3 * f.facing; // the rush lunges forward
  return true;
}

/** Is the fighter in a frame where its attack can connect? */
export function attackIsActive(f) {
  if (f.state !== STATE_ATTACK || !f.move) return false;
  const m = MOVES[f.move];
  return f.moveFrame >= m.startup && f.moveFrame < m.startup + m.active;
}

/** Is the fighter holding a block that faces the attacker? */
export function isBlocking(f, attacker) {
  return f.state === STATE_BLOCK && f.facing === -attacker.facing;
}

/** Is the fighter still locked in recovery after an attack? */
export function attackIsRecovering(f) {
  if (f.state !== STATE_ATTACK || !f.move) return false;
  const m = MOVES[f.move];
  return f.moveFrame >= m.startup + m.active;
}

/** Advance one fixed step: timers, gravity, walking and move progress. */
export function stepFighter(f, input, floorY = FLOOR_Y) {
  f.anim += 1;
  if (f.hitTimer > 0) {
    f.hitTimer -= 1;
    if (f.hitTimer === 0 && f.state === STATE_HIT) f.state = STATE_IDLE;
    return;
  }
  if (f.state === STATE_KO || f.state === STATE_WIN) return;

  if (f.state === STATE_ATTACK) {
    f.moveFrame += 1;
    const m = MOVES[f.move];
    if (f.move === 'special' && f.moveFrame <= m.startup) f.x += f.vx;
    if (f.moveFrame >= m.startup + m.active + m.recovery) {
      f.move = null; f.moveFrame = 0; f.vx = 0; f.state = STATE_IDLE;
    }
    return;
  }

  const speed = f.def.speed ?? WALK_SPEED;
  f.crouching = !!input.block && !f.airborne;
  f.blockHeld = !!input.block && !f.airborne;
  if (input.block && !f.airborne) {
    f.state = STATE_BLOCK; f.vx = 0;
  } else if (input.jump && !f.airborne) {
    f.vy = f.def.jump; f.airborne = true; f.state = STATE_JUMP;
  } else if (input.left || input.right) {
    const dir = input.left ? -1 : 1;
    f.vx = dir * speed;
    f.x += f.vx;
    f.facing = dir;
    f.state = STATE_WALK;
    f.walkPhase += 0.25;
  } else {
    f.vx = 0;
    f.state = f.airborne ? STATE_JUMP : (f.crouching ? STATE_CROUCH : STATE_IDLE);
  }

  if (f.airborne) {
    f.vy += GRAVITY;
    f.y += f.vy;
    if (f.y >= floorY) { f.y = floorY; f.vy = 0; f.airborne = false; f.state = STATE_IDLE; }
  }
  f.x = Math.max(60, Math.min(1220, f.x));
}

/** Mark a fighter as hit: damage, knockback and a short stun. */
export function applyHit(f, damage, knockback, fromX) {
  if (f.state === STATE_KO) return;
  f.hp = Math.max(0, f.hp - damage);
  f.x += (f.x >= fromX ? 1 : -1) * knockback;
  f.x = Math.max(60, Math.min(1220, f.x));
  f.move = null; f.moveFrame = 0;
  if (f.hp <= 0) { f.state = STATE_KO; f.hitTimer = 0; }
  else { f.state = STATE_HIT; f.hitTimer = 12; }
}
