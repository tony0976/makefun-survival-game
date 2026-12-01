// Sound, synthesized live with WebAudio: no audio files, no network.
// A soft pluck for pickups, a thunk for chopping, a low howl at nightfall.
let audioContext = null;

export function ensureAudio() {
  if (audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume();
    return audioContext;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    audioContext = new Ctor();
  } catch {
    audioContext = null;
  }
  return audioContext;
}

function tone(freq, duration, type, gainValue, slideTo) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
  gain.gain.setValueAtTime(gainValue, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

export function playChop() {
  tone(180, 0.09, 'square', 0.08, 90);
  tone(90, 0.12, 'triangle', 0.12, 55);
}

export function playPickup() {
  tone(660, 0.12, 'sine', 0.1, 990);
}

export function playEat() {
  tone(420, 0.1, 'sine', 0.09, 560);
  setTimeout(() => tone(520, 0.12, 'sine', 0.08, 700), 90);
}

export function playBuild() {
  tone(240, 0.1, 'triangle', 0.12, 180);
  setTimeout(() => tone(330, 0.14, 'triangle', 0.12, 260), 110);
}

export function playHurt() {
  tone(140, 0.25, 'sawtooth', 0.12, 70);
}

export function playWolfDown() {
  tone(300, 0.3, 'triangle', 0.1, 90);
}

export function playHowl() {
  tone(520, 1.1, 'sine', 0.05, 760);
  setTimeout(() => tone(610, 0.9, 'sine', 0.04, 480), 500);
}

export function playDawn() {
  tone(392, 0.35, 'sine', 0.08, 523);
  setTimeout(() => tone(523, 0.4, 'sine', 0.08, 659), 200);
}
