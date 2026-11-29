// Dusk Rooftop Duel — boot and the one loop.
// Screens: title → select → fight → round end → match end → rematch.
// The loop runs in fixed 1/60 s steps; hit-stop freezes it for a few frames
// so hits land with weight. ?shot=title|select|fight|ko stages a screenshot.

import { FIGHTERS, FLOOR_Y, MAX_HP, ROUND_TIME, ROUNDS_TO_WIN, VIEW_H, VIEW_W } from './config.js';
import { createFighter, resetFighter, startMove, stepFighter, STATE_KO, STATE_WIN } from './fighters.js';
import { EVENT_BLOCK, EVENT_HIT, EVENT_KO, faceEachOther, resolveAttack, separateBodies } from './combat.js';
import { clickedIn, createInput, p2IsIdle } from './input.js';
import { ensureAudio, sfx } from './audio.js';
import { createRenderer, SCREEN_FIGHT, SCREEN_MATCH_END, SCREEN_ROUND_END, SCREEN_SELECT, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const input = createInput(canvas);

const state = {
  p1: createFighter(FIGHTERS.kira, 420, 1),
  p2: createFighter(FIGHTERS.bram, 860, -1),
  screen: SCREEN_TITLE,
  selected: 'kira',
  round: 1,
  timeLeft: ROUND_TIME,
  announce: '',
  countdown: 0,
  hitstop: 0,
  flashA: 0,
  flashB: 0,
  roundWinnerName: '',
  matchWinnerName: '',
  matchScore: '',
  p2IdleFrames: 0,
  aiTimer: 0,
};

function setStatus(text) { status.textContent = text; }

function startRound() {
  resetFighter(state.p1, 420, 1);
  resetFighter(state.p2, 860, -1);
  state.timeLeft = ROUND_TIME;
  state.countdown = 180; // 3-2-1, then FIGHT
  state.announce = '';
  state.screen = SCREEN_FIGHT;
  state.hitstop = 0;
  state.p2IdleFrames = 0;
  sfx.bell();
  setStatus('Round ' + state.round + ' — fight!');
}

function endRound(winner, loser, byTimeout) {
  const wName = winner.def.short;
  state.roundWinnerName = wName;
  winner.roundsWon += 1;
  winner.state = STATE_WIN;
  loser.state = STATE_KO;
  sfx.ko();
  if (winner.roundsWon >= ROUNDS_TO_WIN) {
    state.matchWinnerName = wName;
    state.matchScore = state.p1.roundsWon + ' – ' + state.p2.roundsWon;
    state.screen = SCREEN_MATCH_END;
    sfx.win();
    setStatus(wName + ' wins the match ' + state.matchScore);
  } else {
    state.screen = SCREEN_ROUND_END;
    setStatus(wName + ' takes round ' + state.round + (byTimeout ? ' on time' : ' by K.O.'));
  }
}

/** Very light P2 sparring partner: only wakes when nobody plays player two. */
function p2Ai(dt) {
  const ai = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
  const gap = state.p1.x - state.p2.x;
  state.aiTimer += dt;
  if (state.aiTimer < 0.35) return ai;
  state.aiTimer = 0;
  if (Math.abs(gap) > 130) ai[gap > 0 ? 'right' : 'left'] = true;
  else if (Math.random() < 0.55) ai.jab = true;
  else if (Math.random() < 0.3) ai.kick = true;
  if (Math.abs(gap) < 200 && Math.random() < 0.12) ai.block = true;
  return ai;
}

function stepFight() {
  const s = state;
  if (s.countdown > -40) {
    s.countdown -= 1;
    if (s.countdown === 0) { s.announce = 'FIGHT!'; sfx.bell(); }
    if (s.countdown === -40) s.announce = '';
    return;
  }
  if (s.hitstop > 0) { s.hitstop -= 1; return; }
  if (s.flashA > 0) s.flashA -= 1;
  if (s.flashB > 0) s.flashB -= 1;

  // Timer ticks once a second of play.
  s.timeLeft -= STEP;
  if (s.timeLeft <= 0) {
    s.timeLeft = 0;
    const winner = s.p1.hp >= s.p2.hp ? s.p1 : s.p2;
    const loser = winner === s.p1 ? s.p2 : s.p1;
    endRound(winner, loser, true);
    return;
  }

  input.poll();
  const p1in = input.state.p1;
  let p2in = input.state.p2;
  const p2Touched = p2in.left || p2in.right || p2in.jump || p2in.block || p2in.jab || p2in.kick || p2in.special;
  if (p2Touched) s.p2IdleFrames = 0; else s.p2IdleFrames += 1;
  if (p2IsIdle(s.p2IdleFrames)) p2in = p2Ai(STEP);

  // Attacks fire on the press edge.
  if (p1in.jab && startMove(s.p1, 'jab')) sfx.jab();
  if (p1in.kick && startMove(s.p1, 'kick')) sfx.kick();
  if (p1in.special && startMove(s.p1, 'special')) sfx.special();
  if (p2in.jab && startMove(s.p2, 'jab')) sfx.jab();
  if (p2in.kick && startMove(s.p2, 'kick')) sfx.kick();
  if (p2in.special && startMove(s.p2, 'special')) sfx.special();
  if ((p1in.jab || p1in.kick || p1in.special || p2in.jab || p2in.kick || p2in.special || p1in.jump || p2in.jump)) ensureAudio();

  stepFighter(s.p1, p1in);
  stepFighter(s.p2, p2in);
  faceEachOther(s.p1, s.p2);
  separateBodies(s.p1, s.p2);

  for (const [att, def, flashKey, sparkX] of [[s.p1, s.p2, 'flashB', 1], [s.p2, s.p1, 'flashA', -1]]) {
    const r = resolveAttack(att, def);
    if (r.event === EVENT_HIT || r.event === EVENT_KO) {
      s.hitstop = r.hitstop;
      s[flashKey] = 6;
      const pt = att.x + att.facing * 70;
      renderer.addSpark(pt, def.y - def.def.height * 0.55, r.event === EVENT_KO);
      sfx.hit();
      if (r.event === EVENT_KO) { endRound(att, def, false); return; }
    } else if (r.event === EVENT_BLOCK) {
      s.hitstop = r.hitstop;
      sfx.block();
    }
  }
}

function step() {
  input.poll();
  const clicks = input.takeClicks();
  const R = renderer.buttonRects;

  if (state.screen === SCREEN_TITLE) {
    if (input.state.confirm || clickedIn(clicks, R.start)) {
      ensureAudio(); sfx.select();
      state.screen = SCREEN_SELECT;
      setStatus('Choose your fighter');
    }
  } else if (state.screen === SCREEN_SELECT) {
    if (input.state.p1.left || input.state.p1.right) state.selected = state.selected === 'kira' ? 'bram' : 'kira';
    if (input.state.p1.jab || input.state.confirm || clickedIn(clicks, R.selectStart)) {
      ensureAudio(); sfx.select();
      state.round = 1;
      state.p1.roundsWon = 0; state.p2.roundsWon = 0;
      // P1 plays the selected fighter; P2 takes the other.
      if (state.selected === 'bram') {
        state.p1 = createFighter(FIGHTERS.bram, 420, 1);
        state.p2 = createFighter(FIGHTERS.kira, 860, -1);
      } else {
        state.p1 = createFighter(FIGHTERS.kira, 420, 1);
        state.p2 = createFighter(FIGHTERS.bram, 860, -1);
      }
      startRound();
    }
  } else if (state.screen === SCREEN_FIGHT) {
    if (input.state.menu) { state.screen = SCREEN_TITLE; setStatus('Dusk Rooftop Duel'); }
    else stepFight();
  } else if (state.screen === SCREEN_ROUND_END) {
    if (input.state.confirm || clickedIn(clicks, R.next)) {
      state.round += 1;
      startRound();
    }
  } else if (state.screen === SCREEN_MATCH_END) {
    if (input.state.confirm || clickedIn(clicks, R.rematch)) {
      sfx.select();
      state.round = 1;
      state.p1.roundsWon = 0; state.p2.roundsWon = 0;
      startRound();
    }
  }
  input.endFrame();
}

function runShot(name) {
  const staged = stageShot(name, state);
  if (staged.state.sparkAt) renderer.addSpark(staged.state.sparkAt.x, staged.state.sparkAt.y, true);
  let painted = 0;
  function paint() {
    renderer.draw(staged.state, staged.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 5) { step(); acc -= STEP; n += 1; }
    if (n === 5) acc = 0;
    renderer.draw(state, state.screen);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Keep the canvas at its 1280x720 internal size; CSS stretches it to the window.
canvas.width = VIEW_W;
canvas.height = VIEW_H;
setStatus('Dusk Rooftop Duel — press Enter to fight');
if (shot) runShot(shot);
else runGame();
