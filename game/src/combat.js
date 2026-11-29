// Combat: hit detection, blocking, chip damage, hit-stop and round flow.
// A hit lands when the attacker's extended limb overlaps the defender's body
// while the move is in its active frames. Blocking halves the blow to chip.

import { MOVES } from './config.js';
import { applyHit, attackIsActive, isBlocking } from './fighters.js';

export const EVENT_NONE = 'none';
export const EVENT_HIT = 'hit';
export const EVENT_BLOCK = 'block';
export const EVENT_KO = 'ko';

/** The attack's reach segment this frame (from the fighter's front to the move's reach). */
export function attackRange(f) {
  const m = MOVES[f.move];
  const near = f.x + f.facing * (f.def.width / 2);
  const far = f.x + f.facing * m.reach;
  return { left: Math.min(near, far), right: Math.max(near, far), y: f.y - f.def.height * 0.55, move: f.move, damage: m.damage };
}

/** Body box of a fighter, used for overlap tests. */
export function bodyBox(f) {
  const h = f.crouching ? f.def.height * 0.62 : f.def.height;
  return { left: f.x - f.def.width / 2, right: f.x + f.def.width / 2, top: f.y - h, bottom: f.y };
}

/**
 * Resolve one attacker's active frames against the defender.
 * Returns an event name and, on a hit, the hit-stop frames to freeze the game.
 */
export function resolveAttack(attacker, defender) {
  if (!attackIsActive(attacker) || attacker.hasHit) return { event: EVENT_NONE, hitstop: 0 };
  const range = attackRange(attacker);
  const box = bodyBox(defender);
  const inRange = range.right >= box.left - 6 && range.left <= box.right + 6;
  const inHeight = range.y >= box.top - 10 && range.y <= box.bottom;
  if (!inRange || !inHeight) return { event: EVENT_NONE, hitstop: 0 };
  attacker.hasHit = true;
  const m = MOVES[attacker.move];
  const blocked = isBlocking(defender, attacker);
  if (blocked) {
    applyHit(defender, 1, 2, attacker.x); // chip damage only, no stun
    defender.state = STATE_BLOCK;
    return { event: EVENT_BLOCK, hitstop: 3 };
  }
  applyHit(defender, m.damage, m.knockback, attacker.x);
  if (defender.hp <= 0) return { event: EVENT_KO, hitstop: 14 };
  return { event: EVENT_HIT, hitstop: m.hitstop };
}

/** Facing rule: fighters always turn toward each other on the ground. */
export function faceEachOther(a, b) {
  if (a.airborne || b.airborne) return;
  if (a.state === 'attack' || b.state === 'attack') return;
  const dir = a.x < b.x ? 1 : -1;
  a.facing = dir; b.facing = -dir;
}

/** Keep the two bodies from overlapping each other. */
export function separateBodies(a, b) {
  const minGap = (a.def.width + b.def.width) / 2 + 4;
  const gap = b.x - a.x;
  if (Math.abs(gap) < minGap) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x = Math.max(60, a.x - push * dir);
    b.x = Math.min(1220, b.x + push * dir);
  }
}
