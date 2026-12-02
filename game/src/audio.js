// Tiny WebAudio synth: every sound is made in code, no audio files. The context is created
// on the first user gesture, so the game stays silent until it is played.

let context = null;
let master = null;

function ensureContext() {
  if (context !== null) return context;
  const AudioContext = window.AudioContext ?? window.webkitAudioContext;
  if (!AudioContext) return null;
  context = new AudioContext();
  master = context.createGain();
  master.gain.value = 0.25;
  master.connect(context.destination);
  return context;
}

/** Unlock audio from a user gesture (click or key press). */
export function unlockAudio() {
  const ctx = ensureContext();
  if (ctx !== null && ctx.state === 'suspended') ctx.resume();
}

/** A short sine blip that slides from `fromHz` to `toHz` over `seconds`. */
function blip(fromHz, toHz, seconds, when = 0) {
  const ctx = ensureContext();
  if (ctx === null) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(fromHz, t0);
  osc.frequency.exponentialRampToValueAtTime(toHz, t0 + seconds);
  gain.gain.setValueAtTime(0.5, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

/** A soft noise burst (water splash) made from a filtered noise buffer. */
function splash(seconds = 0.25) {
  const ctx = ensureContext();
  if (ctx === null) return;
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1200;
  const gain = ctx.createGain();
  gain.gain.value = 0.4;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start();
}

export const sfx = {
  plant() { blip(320, 520, 0.12); },
  water() { splash(0.28); },
  harvest() { blip(660, 660, 0.1); blip(880, 880, 0.14, 0.08); },
  coin() { blip(990, 1320, 0.12); },
  click() { blip(440, 380, 0.05); },
  error() { blip(180, 120, 0.15); },
  dayEnd() { blip(523, 523, 0.12); blip(659, 659, 0.12, 0.12); blip(784, 784, 0.2, 0.24); },
  rain() { splash(0.5); },
};
