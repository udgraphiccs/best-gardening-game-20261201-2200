// audio.js — tiny synthesized garden sounds (WebAudio, no files, no network).

let ctx = null;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, delay = 0, slideTo = null) {
  const ac = ensureContext();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, gain = 0.1, delay = 0) {
  const ac = ensureContext();
  if (!ac) return;
  const t = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1400;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t);
}

export function playSound(event) {
  try {
    if (event === 'plant') { tone(220, 0.12, 'triangle', 0.14, 0, 140); noiseBurst(0.08, 0.05); }
    else if (event === 'water') { noiseBurst(0.45, 0.13); tone(520, 0.3, 'sine', 0.05, 0.05, 300); }
    else if (event === 'harvest') { tone(392, 0.1, 'triangle', 0.13); tone(523, 0.12, 'triangle', 0.13, 0.07); tone(784, 0.18, 'triangle', 0.12, 0.14); }
    else if (event === 'coin') { tone(988, 0.09, 'square', 0.06); tone(1319, 0.16, 'square', 0.06, 0.07); }
    else if (event === 'refill') { tone(330, 0.2, 'sine', 0.1, 0, 520); noiseBurst(0.2, 0.06, 0.05); }
    else if (event === 'dayend') { tone(262, 0.25, 'sine', 0.1); tone(330, 0.25, 'sine', 0.1, 0.15); tone(392, 0.4, 'sine', 0.1, 0.3); }
    else if (event === 'seasonend') { [262, 330, 392, 523, 659].forEach((f, i) => tone(f, 0.3, 'triangle', 0.11, i * 0.13)); }
    else if (event === 'error') { tone(150, 0.14, 'sawtooth', 0.05); }
    else if (event === 'select') { tone(660, 0.05, 'sine', 0.05); }
  } catch { /* sound is decoration; never break the garden for it */ }
}
