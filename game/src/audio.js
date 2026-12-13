// Emberbound — tiny WebAudio bleeps, no sound files.
// The context is created lazily on the first user gesture so browsers
// never block it; screenshot scenes stay silent.

let ctx = null;
let muted = false;

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, seconds, type, gainPeak, slideTo) {
  if (muted) return;
  const audio = ensureContext();
  if (!audio) return;
  if (audio.state === 'suspended') audio.resume();
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const now = audio.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain).connect(audio.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

export const sfx = {
  play() { tone(520, 0.12, 'triangle', 0.12, 760); },
  attack() { tone(220, 0.16, 'sawtooth', 0.1, 90); },
  block() { tone(340, 0.14, 'sine', 0.14, 300); },
  hurt() { tone(160, 0.2, 'square', 0.08, 80); },
  draw() { tone(700, 0.07, 'triangle', 0.06, 900); },
  gold() { tone(980, 0.1, 'sine', 0.1, 1320); },
  heal() { tone(440, 0.28, 'sine', 0.11, 660); },
  victory() {
    tone(523, 0.18, 'triangle', 0.12);
    setTimeout(() => tone(659, 0.18, 'triangle', 0.12), 130);
    setTimeout(() => tone(784, 0.3, 'triangle', 0.13), 260);
  },
  defeat() { tone(300, 0.55, 'sawtooth', 0.09, 70); },
  click() { tone(620, 0.06, 'triangle', 0.07); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}
