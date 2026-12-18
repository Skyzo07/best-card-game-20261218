// Lanternfall sound: a tiny WebAudio synth. No audio files, nothing fetched —
// every pluck, thump and chime is an oscillator shaped on the spot.

let ctx = null;
let muted = false;
let padNodes = null;

export function isMuted() { return muted; }
export function toggleMute() {
  muted = !muted;
  if (muted) stopPad();
  return muted;
}

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.16, delay = 0, slideTo = null) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, gain = 0.12, delay = 0, lowpass = 900) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

// A slow harbour pad under the duel: two detuned triangles through a gentle filter.
export function startPad() {
  if (muted || padNodes) return;
  const ac = ensure();
  if (!ac) return;
  const amp = ac.createGain();
  amp.gain.value = 0;
  amp.gain.linearRampToValueAtTime(0.035, ac.currentTime + 2.5);
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 620;
  const oscs = [110, 164.8, 220].map((f, i) => {
    const osc = ac.createOscillator();
    osc.type = i === 2 ? 'sine' : 'triangle';
    osc.frequency.value = f;
    osc.detune.value = i * 4 - 4;
    osc.connect(filter);
    osc.start();
    return osc;
  });
  filter.connect(amp).connect(ac.destination);
  padNodes = { oscs, amp };
}

function stopPad() {
  if (!padNodes || !ctx) return;
  const { oscs, amp } = padNodes;
  amp.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
  setTimeout(() => oscs.forEach((o) => { try { o.stop(); } catch { /* already stopped */ } }), 500);
  padNodes = null;
}

export const sfx = {
  select() { tone(660, 0.09, 'triangle', 0.07); },
  play() { tone(392, 0.16, 'triangle', 0.14); tone(587, 0.22, 'triangle', 0.12, 0.07); noise(0.12, 0.05, 0, 2400); },
  spell() { tone(880, 0.3, 'sine', 0.13, 0, 1560); tone(1320, 0.24, 'sine', 0.07, 0.08); },
  hit() { noise(0.16, 0.2, 0, 700); tone(120, 0.18, 'sine', 0.22, 0, 55); },
  face() { noise(0.22, 0.24, 0, 520); tone(90, 0.3, 'sine', 0.28, 0, 42); tone(196, 0.2, 'square', 0.05, 0.02); },
  heal() { tone(523, 0.24, 'sine', 0.11); tone(659, 0.24, 'sine', 0.11, 0.1); tone(784, 0.34, 'sine', 0.12, 0.2); },
  draw() { noise(0.09, 0.06, 0, 3200); },
  error() { tone(180, 0.16, 'square', 0.06, 0, 140); },
  turn() { tone(440, 0.14, 'triangle', 0.1); tone(554, 0.2, 'triangle', 0.1, 0.09); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.5, 'triangle', 0.15, i * 0.14)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.55, 'triangle', 0.13, i * 0.2)); },
};
