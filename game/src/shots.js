// Shots: staged preset states for honest screenshots, rendered by the game's
// own code. ?shot=title | select | fight | ko paints that scene and sets
// window.__shotReady once it has been painted twice.

import { createFighter, startMove } from './fighters.js';
import { FIGHTERS, ROUND_TIME } from './config.js';

/** Build the world state each shot needs, then return its screen + state. */
export function stageShot(name, state) {
  const p1 = createFighter(FIGHTERS.kira, 420, 1);
  const p2 = createFighter(FIGHTERS.bram, 860, -1);
  if (name === 'title') {
    return { screen: 'title', state: { ...state, p1, p2, timeLeft: ROUND_TIME, round: 1, announce: '', countdown: 0, flashA: 0, flashB: 0, selected: 'kira' } };
  }
  if (name === 'select') {
    return { screen: 'select', state: { ...state, p1, p2, timeLeft: ROUND_TIME, round: 1, announce: '', countdown: 0, flashA: 0, flashB: 0, selected: 'kira' } };
  }
  if (name === 'ko') {
    // Final round, Bram down at 0 HP, Kira standing over the win.
    // Fighters stand wide so the winner banner and rematch button stay clear.
    p1.x = 300; p2.x = 980;
    p2.hp = 0; p2.state = 'ko';
    p1.hp = 34; p1.roundsWon = 2; p2.roundsWon = 1;
    return {
      screen: 'matchEnd',
      state: { ...state, p1, p2, timeLeft: 0, round: 3, announce: '', countdown: 0, flashA: 0, flashB: 0, selected: 'kira', roundWinnerName: 'KIRA', matchWinnerName: 'KIRA', matchScore: '2 – 1' },
    };
  }
  // fight: mid-fight, both healthy-ish, Kira mid-special with a spark.
  p1.hp = 78; p2.hp = 64;
  p1.roundsWon = 1; p2.roundsWon = 0;
  p1.x = 560; p2.x = 700;
  startMove(p1, 'special');
  p1.moveFrame = 17; // active frames: the Ember Rush is out
  return {
    screen: 'fight',
    state: { ...state, p1, p2, timeLeft: 47, round: 2, announce: '', countdown: 0, flashA: 0, flashB: 8, selected: 'kira', sparkAt: { x: 700, y: 480 } },
  };
}

/** Shot names, in the order the screenshots are taken. */
export const SHOT_NAMES = ['title', 'select', 'fight', 'ko'];
