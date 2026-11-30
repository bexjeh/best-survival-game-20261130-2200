// Tidehollow Beacon — sound, synthesised live with the Web Audio API.
// No audio files, no network: wind, fire crackle, pickup blips, wisp
// hisses and a dawn chime, all built from oscillators and filtered noise.

export function makeSound() {
  const s = {
    ctx: null,
    master: null,
    windGain: null,
    fireGain: null,
    enabled: false,
  };
  return s;
}

export function ensureAudio(s) {
  if (s.ctx) {
    if (s.ctx.state === 'suspended') s.ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    s.ctx = new AC();
    s.master = s.ctx.createGain();
    s.master.gain.value = 0.5;
    s.master.connect(s.ctx.destination);
    startWind(s);
    startFireBed(s);
    s.enabled = true;
  } catch {
    s.ctx = null;
  }
}

function noiseBuffer(ctx, seconds = 2) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function startWind(s) {
  const src = s.ctx.createBufferSource();
  src.buffer = noiseBuffer(s.ctx);
  src.loop = true;
  const filter = s.ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 320;
  filter.Q.value = 0.6;
  s.windGain = s.ctx.createGain();
  s.windGain.gain.value = 0.05;
  src.connect(filter);
  filter.connect(s.windGain);
  s.windGain.connect(s.master);
  src.start();
  // Slow swell on the wind.
  const lfo = s.ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = s.ctx.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain);
  lfoGain.connect(s.windGain.gain);
  lfo.start();
}

function startFireBed(s) {
  const src = s.ctx.createBufferSource();
  src.buffer = noiseBuffer(s.ctx);
  src.loop = true;
  src.playbackRate.value = 0.7;
  const filter = s.ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  s.fireGain = s.ctx.createGain();
  s.fireGain.gain.value = 0.035;
  src.connect(filter);
  filter.connect(s.fireGain);
  s.fireGain.connect(s.master);
  src.start();
  // Random crackle pops.
  const pop = () => {
    if (!s.ctx) return;
    if (Math.random() < 0.75 && s.fireGain) {
      const t = s.ctx.currentTime;
      const o = s.ctx.createOscillator();
      o.type = 'square';
      o.frequency.value = 900 + Math.random() * 1600;
      const g = s.ctx.createGain();
      g.gain.setValueAtTime(0.06, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      o.connect(g);
      g.connect(s.master);
      o.start(t);
      o.stop(t + 0.06);
    }
    setTimeout(pop, 120 + Math.random() * 500);
  };
  setTimeout(pop, 200);
}

function tone(s, freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
  if (!s.ctx || !s.enabled) return;
  const t = s.ctx.currentTime;
  const o = s.ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo !== null) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  const g = s.ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g);
  g.connect(s.master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  pickup(s) { tone(s, 660, 0.09, 'sine', 0.14); setTimeout(() => tone(s, 990, 0.12, 'sine', 0.12), 70); },
  blip(s, freq, dur) { tone(s, freq, dur, 'sine', 0.1); },
  craft(s) { tone(s, 440, 0.1, 'triangle', 0.14); setTimeout(() => tone(s, 660, 0.14, 'triangle', 0.12), 90); },
  deny(s) { tone(s, 160, 0.16, 'square', 0.06, 120); },
  feed(s) { tone(s, 300, 0.2, 'sine', 0.1, 520); },
  swoosh(s) { tone(s, 500, 0.14, 'sawtooth', 0.05, 180); },
  disperse(s) { tone(s, 880, 0.25, 'sine', 0.12, 240); },
  hurt(s) { tone(s, 220, 0.25, 'sawtooth', 0.12, 90); },
  crash(s) { tone(s, 140, 0.3, 'square', 0.12, 60); },
  dusk(s) { tone(s, 330, 0.5, 'sine', 0.1, 220); setTimeout(() => tone(s, 220, 0.6, 'sine', 0.09), 200); },
  dawn(s) { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(s, f, 0.5, 'sine', 0.1), i * 130)); },
  lost(s) { [392, 330, 262].forEach((f, i) => setTimeout(() => tone(s, f, 0.5, 'sine', 0.1), i * 200)); },
  fireOut(s) { tone(s, 200, 0.4, 'sine', 0.08, 80); },
};
