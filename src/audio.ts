const MUTE_KEY = 'meowtchi.muted';
let ctx: AudioContext | null = null;
let muted = localStorage.getItem(MUTE_KEY) === '1';

export const isMuted = (): boolean => muted;

export function setMuted(value: boolean): void {
  muted = value;
  localStorage.setItem(MUTE_KEY, value ? '1' : '0');
}

function audio(): AudioContext | null {
  if (muted) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function envelope(ac: AudioContext, peak: number, attack: number, release: number, start = ac.currentTime): GainNode {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(peak, start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, start + attack + release);
  g.connect(ac.destination);
  return g;
}

function tone(type: OscillatorType, freqs: [number, number][], peak: number, attack: number, release: number, delay = 0): void {
  const ac = audio();
  if (!ac) return;
  const start = ac.currentTime + delay;
  const osc = ac.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freqs[0][0], start);
  for (const [f, at] of freqs.slice(1)) osc.frequency.linearRampToValueAtTime(f, start + at);
  osc.connect(envelope(ac, peak, attack, release, start));
  osc.start(start);
  osc.stop(start + attack + release + 0.05);
}

function noise(duration: number, filterType: BiquadFilterType, freq: number, peak: number): void {
  const ac = audio();
  if (!ac) return;
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * duration), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.value = freq;
  src.connect(filter).connect(envelope(ac, peak, 0.02, duration));
  src.start();
}

export const sfx = {
  meow(): void {
    const ac = audio();
    if (!ac) return;
    const start = ac.currentTime;
    const pitch = 0.85 + Math.random() * 0.3;
    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(500 * pitch, start);
    osc.frequency.linearRampToValueAtTime(820 * pitch, start + 0.15);
    osc.frequency.linearRampToValueAtTime(560 * pitch, start + 0.5);
    const formant = ac.createBiquadFilter();
    formant.type = 'bandpass';
    formant.Q.value = 4;
    formant.frequency.setValueAtTime(900, start);
    formant.frequency.linearRampToValueAtTime(1800, start + 0.18);
    formant.frequency.linearRampToValueAtTime(1000, start + 0.5);
    osc.connect(formant).connect(envelope(ac, 0.5, 0.06, 0.5, start));
    osc.start(start);
    osc.stop(start + 0.62);
  },
  purr(): void {
    const ac = audio();
    if (!ac) return;
    const start = ac.currentTime;
    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 48;
    const lfo = ac.createOscillator();
    lfo.frequency.value = 24;
    const lfoGain = ac.createGain();
    lfoGain.gain.value = 0.5;
    const amp = ac.createGain();
    amp.gain.value = 0.5;
    lfo.connect(lfoGain).connect(amp.gain);
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 300;
    osc.connect(amp).connect(lp).connect(envelope(ac, 0.35, 0.15, 0.9, start));
    osc.start(start);
    lfo.start(start);
    osc.stop(start + 1.1);
    lfo.stop(start + 1.1);
  },
  pop: () => tone('sine', [[660, 0], [990, 0.08]], 0.25, 0.01, 0.12),
  coin: () => {
    tone('square', [[988, 0]], 0.08, 0.005, 0.08);
    tone('square', [[1319, 0]], 0.08, 0.005, 0.2, 0.08);
  },
  squeak: () => tone('sine', [[1800, 0], [2600, 0.06], [2000, 0.12]], 0.15, 0.005, 0.12),
  bark: () => tone('sawtooth', [[220, 0], [140, 0.12]], 0.3, 0.01, 0.15),
  hiss: () => noise(0.35, 'highpass', 3000, 0.25),
  splash: () => noise(0.6, 'bandpass', 900, 0.4),
  nope: () => tone('triangle', [[300, 0], [200, 0.15]], 0.2, 0.01, 0.18),
  levelUp: () => [523, 659, 784, 1047].forEach((f, i) => tone('triangle', [[f, 0]], 0.2, 0.01, 0.25, i * 0.09)),
};
