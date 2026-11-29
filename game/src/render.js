// Render: everything the player sees — the Jakarta rooftop stage, the two
// fighters drawn as distinct vector silhouettes, health bars, timer, round
// pips, hit sparks, and every screen (title, select, fight, KO, rematch).

import { FLOOR_Y, STAGE, VIEW_H, VIEW_W } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_SELECT = 'select';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_ROUND_END = 'roundEnd';
export const SCREEN_MATCH_END = 'matchEnd';

const SPARK_COLORS = ['#ffd23f', '#ff6b35', '#ffffff', '#ff9e00'];

/** Create a renderer bound to the canvas; call draw(state, screen) each frame. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const sparks = [];

  function addSpark(x, y, big) {
    for (let i = 0; i < (big ? 16 : 8); i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (big ? 7 : 4) * (0.5 + Math.random());
      sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: big ? 16 : 10, max: big ? 16 : 10, color: SPARK_COLORS[i % SPARK_COLORS.length] });
    }
  }

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    g.addColorStop(0, STAGE.skyTop); g.addColorStop(0.55, STAGE.skyMid); g.addColorStop(1, STAGE.skyLow);
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, FLOOR_Y);
    // Low sun over the skyline.
    ctx.fillStyle = STAGE.sun;
    ctx.beginPath(); ctx.arc(1020, 470, 58, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,210,63,0.25)';
    ctx.beginPath(); ctx.arc(1020, 470, 86, 0, Math.PI * 2); ctx.fill();
    // Distant towers with lit windows.
    ctx.fillStyle = '#241636';
    const towers = [[40, 300, 90, 300], [170, 220, 70, 380], [270, 330, 110, 270], [830, 260, 80, 340], [1140, 300, 100, 300]];
    for (const [x, y, w, h] of towers) ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#ffd23f';
    for (let i = 0; i < 40; i++) {
      const tx = 40 + ((i * 137) % 1180); const ty = 240 + ((i * 89) % 300);
      if (tx < 1180) ctx.fillRect(tx, ty, 4, 6);
    }
    // Near rooftop edge, water tank and antenna silhouettes.
    ctx.fillStyle = '#1c1228';
    ctx.fillRect(0, 520, 150, 80); ctx.fillRect(1130, 500, 150, 100);
    ctx.fillRect(60, 470, 8, 60); ctx.fillRect(1180, 450, 8, 60);
    ctx.fillStyle = '#241636';
    ctx.beginPath(); ctx.arc(75, 500, 34, Math.PI, 0); ctx.fill();
    ctx.fillRect(41, 500, 68, 20);
  }

  function drawFloor() {
    ctx.fillStyle = STAGE.floor; ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
    ctx.fillStyle = STAGE.floorEdge; ctx.fillRect(0, FLOOR_Y, VIEW_W, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let x = 0; x < VIEW_W; x += 90) ctx.fillRect(x, FLOOR_Y + 14, 60, 3);
    ctx.fillStyle = 'rgba(255,107,53,0.35)';
    ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('— JAKARTA ROOFTOP · DUSK —', VIEW_W / 2, FLOOR_Y + 96);
  }

  function drawFighter(f, flash, scale = 1.3) {
    const d = f.def;
    const h = f.crouching ? d.height * 0.62 : d.height;
    const bob = f.state === 'walk' ? Math.sin(f.walkPhase * 2) * 3 : (f.state === 'idle' ? Math.sin(f.anim * 0.06) * 2 : 0);
    const top = f.y - h + bob;
    const cx = f.x;
    const dir = f.facing;
    const lean = f.state === 'attack' ? dir * 10 : (f.state === 'block' ? -dir * 6 : 0);
    ctx.save();
    // Draw the fighter 1.3x around its feet so it reads at a glance.
    // (All body parts are drawn relative to x=0; the shadow too.)
    ctx.translate(cx + lean, 0);
    ctx.translate(0, f.y);
    ctx.scale(scale, scale);
    ctx.translate(0, -f.y);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(0, f.y + 6, d.width * 0.7, 7, 0, 0, Math.PI * 2); ctx.fill();
    // Legs.
    const legSwing = f.state === 'walk' ? Math.sin(f.walkPhase * 2) * 12 : 0;
    ctx.strokeStyle = d.dark; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, top + h * 0.52);
    ctx.lineTo(-8 + legSwing, f.y); ctx.moveTo(0, top + h * 0.52);
    ctx.lineTo(10 - legSwing, f.y); ctx.stroke();
    // Torso.
    ctx.fillStyle = flash ? '#ffffff' : d.color;
    ctx.beginPath();
    ctx.moveTo(-d.width / 2, top + h * 0.55); ctx.lineTo(-d.width / 2 + 4, top + h * 0.18);
    ctx.lineTo(d.width / 2 - 4, top + h * 0.18); ctx.lineTo(d.width / 2, top + h * 0.55);
    ctx.closePath(); ctx.fill();
    // Belt / trim.
    ctx.fillStyle = d.trim; ctx.fillRect(-d.width / 2, top + h * 0.5, d.width, 6);
    // Head with headband.
    ctx.fillStyle = flash ? '#ffffff' : d.skin;
    ctx.beginPath(); ctx.arc(dir * 4, top + 14, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = d.trim; ctx.fillRect(-14, top + 2, 30, 5);
    ctx.fillStyle = d.trim; ctx.fillRect(-14 - dir * 2, top + 6, 12, 4);
    // Arms: pose by state.
    ctx.strokeStyle = flash ? '#ffffff' : d.color; ctx.lineWidth = 11;
    const armY = top + h * 0.28;
    ctx.beginPath();
    if (f.state === 'attack' && f.move === 'jab') {
      ctx.moveTo(dir * 6, armY); ctx.lineTo(dir * 58, armY - 4);
      ctx.moveTo(-dir * 6, armY + 8); ctx.lineTo(-dir * 4, armY + 22);
    } else if (f.state === 'attack' && f.move === 'kick') {
      ctx.moveTo(dir * 6, armY); ctx.lineTo(dir * 26, armY + 6);
      ctx.moveTo(-dir * 6, armY + 8); ctx.lineTo(-dir * 4, armY + 22);
      // Extended leg.
      ctx.strokeStyle = d.dark; ctx.lineWidth = 13;
      ctx.moveTo(0, top + h * 0.55); ctx.lineTo(dir * 92, top + h * 0.42);
    } else if (f.state === 'attack' && f.move === 'special') {
      ctx.moveTo(dir * 6, armY); ctx.lineTo(dir * 44, armY - 10);
      ctx.moveTo(dir * 6, armY + 10); ctx.lineTo(dir * 44, armY + 2);
      ctx.strokeStyle = d.trim; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(dir * 52, armY - 4, 14, 0, Math.PI * 2); ctx.stroke();
    } else if (f.state === 'block') {
      ctx.moveTo(dir * 4, armY); ctx.lineTo(dir * 16, armY - 14);
      ctx.moveTo(dir * 4, armY + 8); ctx.lineTo(dir * 16, armY - 6);
    } else {
      const guard = Math.sin(f.anim * 0.08) * 3;
      ctx.moveTo(dir * 6, armY); ctx.lineTo(dir * 24, armY - 8 + guard);
      ctx.moveTo(-dir * 6, armY + 6); ctx.lineTo(dir * 14, armY + 16);
    }
    ctx.stroke();
    // Hit flash ring.
    if (flash) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, top + h / 2, d.width * 0.9, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  function drawSparks() {
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx; s.y += s.vy; s.vy += 0.3; s.life -= 1;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.globalAlpha = s.life / s.max;
      ctx.fillStyle = s.color;
      ctx.beginPath(); ctx.arc(s.x, s.y, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function healthBar(x, y, w, hp, flip, color) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x - 3, y - 3, w + 6, 26);
    ctx.fillStyle = '#3a0d0d'; ctx.fillRect(x, y, w, 20);
    const fw = Math.max(0, (w * hp) / 100);
    ctx.fillStyle = hp > 30 ? color : '#ff2d2d';
    if (flip) ctx.fillRect(x + w - fw, y, fw, 20);
    else ctx.fillRect(x, y, fw, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x, y, w, 4);
  }

  function drawHud(a, b, timeLeft, round, wins) {
    // Portraits + names.
    ctx.textAlign = 'left';
    ctx.fillStyle = a.def.color; ctx.fillRect(30, 22, 54, 54);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 26px sans-serif';
    ctx.fillText('K', 46, 60);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif';
    ctx.fillText(a.def.short, 96, 44);
    ctx.font = '14px sans-serif'; ctx.fillStyle = '#ffd23f';
    ctx.fillText(a.def.stance.toUpperCase(), 96, 66);
    ctx.textAlign = 'right';
    ctx.fillStyle = b.def.color; ctx.fillRect(1204, 22, 46, 54);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 26px sans-serif';
    ctx.fillText('B', 1218, 60);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif';
    ctx.fillText(b.def.short, 1192, 44);
    ctx.font = '14px sans-serif'; ctx.fillStyle = '#9fd8ff';
    ctx.fillText(b.def.stance.toUpperCase(), 1192, 66);
    // Health bars.
    healthBar(96, 84, 420, a.hp, false, '#ffb020');
    healthBar(764, 84, 420, b.hp, true, '#ffb020');
    // Timer.
    ctx.fillStyle = '#0d0d18'; ctx.beginPath(); ctx.arc(640, 66, 38, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(timeLeft))), 640, 78);
    // Round pips.
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = i < wins.a ? '#ffd23f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(560 + i * 24, 116, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < wins.b ? '#ffd23f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(696 - i * 24, 116, 8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif';
    ctx.fillText('ROUND ' + round, 640, 140);
  }

  function drawControlsBar() {
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, VIEW_H - 34, VIEW_W, 34);
    ctx.fillStyle = '#e8e8f0'; ctx.font = '15px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('P1  A/D move · W jump · S block · F punch · G kick · H special      |      P2  ←/→ move · ↑ jump · ↓ block · K punch · L kick · ; special      |      Enter start · Esc menu', VIEW_W / 2, VIEW_H - 12);
  }

  function button(rect, label, accent) {
    ctx.fillStyle = accent ? '#ff6b35' : 'rgba(255,255,255,0.12)';
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 8);
    return rect;
  }

  function drawTitle() {
    drawSky(); drawFloor();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 130, VIEW_W, 210);
    ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 30px sans-serif';
    ctx.fillText('TWO-PLAYER FIGHTING GAME', VIEW_W / 2, 175);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 84px sans-serif';
    ctx.fillText('DUSK ROOFTOP', VIEW_W / 2, 265);
    ctx.fillStyle = '#ff6b35'; ctx.font = 'bold 84px sans-serif';
    ctx.fillText('DUEL', VIEW_W / 2, 330);
    ctx.fillStyle = '#e8e8f0'; ctx.font = '20px sans-serif';
    ctx.fillText('Kira “Ember” Sari vs Bram “Stone” Wijaya — one rooftop, one winner.', VIEW_W / 2, 372);
    button({ x: 490, y: 420, w: 300, h: 56 }, 'FIGHT  (Enter)', true);
    ctx.fillStyle = '#c9c9d8'; ctx.font = '16px sans-serif';
    ctx.fillText('Best of 3 rounds · 60 seconds a round · First to 2 round wins takes the night', VIEW_W / 2, 510);
    ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 20px sans-serif';
    ctx.fillText('KIRA  vs  BRAM — pick a side, settle it on the roof.', VIEW_W / 2, 545);
    drawControlsBar();
  }

  function drawSelect(selected) {
    drawSky(); drawFloor();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff'; ctx.font = 'bold 44px sans-serif';
    ctx.fillText('CHOOSE YOUR FIGHTER', VIEW_W / 2, 110);
    ctx.font = '18px sans-serif'; ctx.fillStyle = '#e8e8f0';
    ctx.fillText('P1 picks with A / D and confirms with F · P2 picks with ← / → and confirms with K', VIEW_W / 2, 142);
    const cards = [
      { def: { id: 'kira', name: 'KIRA "EMBER" SARI', color: '#ff6b35', dark: '#c23a12', trim: '#ffd23f', skin: '#8a5a3b', height: 168, width: 46, stance: 'kickboxer', blurb: 'Fast fists, faster feet. Her Ember Rush closes the gap in a blink.' }, x: 240 },
      { def: { id: 'bram', name: 'BRAM "STONE" WIJAYA', color: '#4a7dd6', dark: '#274a86', trim: '#9fd8ff', skin: '#6b4a2f', height: 186, width: 56, stance: 'silat', blurb: 'Slow, heavy, immovable. One clean kick ends arguments.' }, x: 700 },
    ];
    for (const card of cards) {
      const isSel = selected === card.def.id;
      ctx.fillStyle = isSel ? 'rgba(255,210,63,0.16)' : 'rgba(0,0,0,0.45)';
      ctx.fillRect(card.x, 170, 340, 380);
      ctx.strokeStyle = isSel ? '#ffd23f' : 'rgba(255,255,255,0.3)'; ctx.lineWidth = isSel ? 4 : 2;
      ctx.strokeRect(card.x, 170, 340, 380);
      // Big portrait silhouette.
      const fake = { def: card.def, x: card.x + 170, y: 470, facing: 1, state: 'idle', anim: 30, walkPhase: 0, crouching: false, move: null };
      drawFighter(fake, false, 1.0);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 24px sans-serif';
      ctx.fillText(card.def.name, card.x + 170, 220);
      ctx.fillStyle = card.def.color; ctx.font = 'bold 18px sans-serif';
      ctx.fillText(card.def.stance.toUpperCase() + '  ·  ' + (card.def.id === 'kira' ? 'SPEED ★★★★' : 'POWER ★★★★★'), card.x + 170, 250);
      ctx.fillStyle = '#e8e8f0'; ctx.font = '16px sans-serif';
      wrapText(card.def.blurb, card.x + 170, 492, 300, 22);
      if (isSel) { ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 20px sans-serif'; ctx.fillText('▶ P1 SELECTED', card.x + 170, 540); }
    }
    button({ x: 490, y: 590, w: 300, h: 52 }, 'START THE FIGHT', true);
  }

  function wrapText(text, cx, y, maxW, lh) {
    const words = text.split(' ');
    let line = ''; let yy = y;
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, cx, yy); line = w; yy += lh; }
      else line = test;
    }
    ctx.fillText(line, cx, yy);
  }

  function drawBanner(big, small, color) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 220, VIEW_W, 170);
    ctx.fillStyle = color; ctx.font = 'bold 96px sans-serif';
    ctx.fillText(big, VIEW_W / 2, 310);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 30px sans-serif';
    ctx.fillText(small, VIEW_W / 2, 360);
  }

  function draw(state, screen) {
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    if (screen === SCREEN_TITLE) { drawTitle(); return; }
    if (screen === SCREEN_SELECT) { drawSelect(state.selected); return; }
    drawSky(); drawFloor();
    const a = state.p1; const b = state.p2;
    drawFighter(a, state.flashA > 0);
    drawFighter(b, state.flashB > 0);
    drawSparks();
    drawHud(a, b, state.timeLeft, state.round, { a: a.roundsWon, b: b.roundsWon });
    if (screen === SCREEN_FIGHT) {
      if (state.announce) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 64px sans-serif';
        ctx.fillText(state.announce, VIEW_W / 2, 300);
      }
      if (state.countdown > 0) {
        ctx.fillStyle = '#fff'; ctx.font = 'bold 110px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(String(Math.ceil(state.countdown / 60)), VIEW_W / 2, 340);
      }
    }
    if (screen === SCREEN_ROUND_END) {
      drawBanner('K.O.!', state.roundWinnerName + ' takes round ' + state.round, '#ff2d2d');
      button({ x: 490, y: 420, w: 300, h: 52 }, 'NEXT ROUND  (Enter)', true);
    }
    if (screen === SCREEN_MATCH_END) {
      drawBanner(state.matchWinnerName + ' WINS!', 'Champion of the Jakarta rooftop — best of 3, ' + state.matchScore, '#ffd23f');
      button({ x: 440, y: 420, w: 400, h: 56 }, 'REMATCH  (Enter)', true);
      ctx.fillStyle = '#e8e8f0'; ctx.font = '18px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Press Enter or click REMATCH to fight again', VIEW_W / 2, 510);
    }
    drawControlsBar();
  }

  return { draw, addSpark, SCREEN_TITLE, SCREEN_SELECT, SCREEN_FIGHT, SCREEN_ROUND_END, SCREEN_MATCH_END, buttonRects: { start: { x: 490, y: 420, w: 300, h: 56 }, rematch: { x: 440, y: 420, w: 400, h: 56 }, next: { x: 490, y: 420, w: 300, h: 52 }, selectStart: { x: 490, y: 590, w: 300, h: 52 } } };
}
