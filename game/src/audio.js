// Audio: every sound is synthesized with WebAudio — short oscillator blips
// and filtered noise bursts. No audio files, no network, nothing to load.

let ctx = null;
let muted = false;

/** Create (or resume) the audio context on the first user gesture. */
export function ensureAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch { /* audio is optional; the game plays silent without it */ }
  return ctx;
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur);
  } catch { /* ignore */ }
}

function noise(dur, vol, cutoff) {
  if (!ctx || muted) return;
  try {
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
  } catch { /* ignore */ }
}

/** Named sound effects; each maps to one short synth gesture. */
export const sfx = {
  jab() { tone(220, 0.07, 'square', 0.18, 110); noise(0.05, 0.12, 1800); },
  kick() { tone(140, 0.12, 'sawtooth', 0.22, 60); noise(0.09, 0.2, 1200); },
  special() { tone(520, 0.22, 'sawtooth', 0.2, 120); noise(0.18, 0.22, 2400); },
  block() { tone(880, 0.05, 'triangle', 0.14); },
  hit() { tone(180, 0.09, 'square', 0.2, 90); noise(0.07, 0.18, 900); },
  jump() { tone(300, 0.12, 'sine', 0.1, 620); },
  select() { tone(660, 0.07, 'triangle', 0.16); tone(990, 0.09, 'triangle', 0.14); },
  bell() { tone(1240, 0.5, 'sine', 0.22); tone(1860, 0.4, 'sine', 0.1); },
  ko() { tone(90, 0.6, 'sawtooth', 0.3, 40); noise(0.5, 0.3, 500); },
  round() { tone(1046, 0.35, 'sine', 0.2); tone(1568, 0.3, 'sine', 0.1); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.16), i * 110)); },
};
