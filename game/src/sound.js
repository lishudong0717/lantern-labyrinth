// Generated WebAudio sounds — no audio files, everything is oscillators.
// A soft step, a hedge thud, a gem chime, the gate's brass clank, a win arpeggio.

let audioContext = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function context() {
  if (!audioContext) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return null;
    audioContext = new Factory();
  }
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

function tone(freq, seconds, type, gainPeak, slideTo = null, delay = 0) {
  if (muted) return;
  const ctx = context();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

export const sounds = {
  step() { tone(210, 0.07, "sine", 0.05, 150); },
  bump() { tone(95, 0.13, "triangle", 0.14, 60); },
  locked() { tone(160, 0.16, "square", 0.06, 120); tone(160, 0.16, "square", 0.06, 120, 0.18); },
  gem() { tone(1180, 0.16, "sine", 0.1); tone(1760, 0.22, "sine", 0.08, null, 0.07); },
  key() { tone(880, 0.14, "triangle", 0.11); tone(1318, 0.24, "triangle", 0.11, null, 0.1); },
  lantern() { tone(520, 0.3, "sine", 0.09, 780); },
  mud() { tone(140, 0.25, "sine", 0.13, 70); },
  gate() { tone(330, 0.35, "square", 0.07, 196); tone(990, 0.2, "triangle", 0.09, null, 0.12); },
  hint() { tone(740, 0.2, "sine", 0.08, 1108); },
  win() {
    [523, 659, 784, 1046].forEach((freq, i) => tone(freq, 0.34, "triangle", 0.12, null, i * 0.13));
    tone(1318, 0.55, "sine", 0.1, null, 0.55);
  },
};
