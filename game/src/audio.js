// Synthesized WebAudio sound effects — oscillators and filtered noise only,
// no audio files. The context is created lazily on the first user gesture so
// browsers never block it, and everything is silent until then.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = value;
  return muted;
}
export function isMuted() {
  return muted;
}

// One oscillator note with a simple decay envelope.
function tone(freq, { type = 'sine', dur = 0.18, gain = 0.16, slide = 0, delay = 0 } = {}) {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

// Short burst of filtered noise (hits, splashes, shuffles).
function noise({ dur = 0.15, gain = 0.14, freq = 900, q = 0.8, delay = 0 } = {}) {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  click: () => tone(620, { type: 'triangle', dur: 0.07, gain: 0.08 }),
  hover: () => tone(880, { type: 'sine', dur: 0.04, gain: 0.03 }),
  draw: () => noise({ dur: 0.09, gain: 0.06, freq: 2400, q: 0.5 }),
  playCard: () => { noise({ dur: 0.12, gain: 0.1, freq: 1600 }); tone(440, { type: 'triangle', dur: 0.12, gain: 0.08, slide: 160 }); },
  attack: () => { noise({ dur: 0.16, gain: 0.18, freq: 700 }); tone(160, { type: 'sawtooth', dur: 0.14, gain: 0.1, slide: -90 }); },
  bigHit: () => { noise({ dur: 0.3, gain: 0.24, freq: 420 }); tone(90, { type: 'sawtooth', dur: 0.32, gain: 0.18, slide: -50 }); },
  block: () => { tone(300, { type: 'square', dur: 0.1, gain: 0.07 }); noise({ dur: 0.08, gain: 0.08, freq: 3200 }); },
  hurt: () => tone(220, { type: 'sawtooth', dur: 0.2, gain: 0.12, slide: -120 }),
  heal: () => { tone(523, { dur: 0.22, gain: 0.1 }); tone(784, { dur: 0.3, gain: 0.1, delay: 0.1 }); },
  gold: () => { tone(1320, { type: 'triangle', dur: 0.09, gain: 0.09 }); tone(1760, { type: 'triangle', dur: 0.14, gain: 0.09, delay: 0.07 }); },
  power: () => { tone(392, { dur: 0.3, gain: 0.1 }); tone(587, { dur: 0.36, gain: 0.1, delay: 0.12 }); tone(784, { dur: 0.44, gain: 0.1, delay: 0.24 }); },
  death: () => tone(330, { type: 'triangle', dur: 0.6, gain: 0.14, slide: -240 }),
  victory: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.4, gain: 0.12, delay: i * 0.14 })),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.5, gain: 0.12, delay: i * 0.18 })),
  bell: () => { tone(196, { dur: 1.1, gain: 0.16 }); tone(294, { dur: 0.9, gain: 0.07 }); tone(392, { dur: 0.7, gain: 0.05 }); },
  potion: () => { noise({ dur: 0.2, gain: 0.1, freq: 1100 }); tone(700, { dur: 0.18, gain: 0.08, slide: 300 }); },
  turn: () => tone(494, { type: 'triangle', dur: 0.1, gain: 0.07 }),
};
