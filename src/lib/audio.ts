import { createStore } from './store';

/** 'off' until the visitor asks for sound; 'muted' once they have said no. */
export const sound = createStore<'off' | 'on' | 'muted'>('off');

const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** A tiny synthesizer: no audio files, every sound is computed. */
class Synth {
  private context?: AudioContext;
  private master!: GainNode;
  private room!: GainNode;
  private wave!: PeriodicWave;
  private noise!: AudioBuffer;
  private readonly strings = new Map<number, AudioBuffer>();

  /** Must first be called from a click, tap or key press. */
  private start(): AudioContext | null {
    if (typeof AudioContext === 'undefined') return null;
    if (!this.context) {
      const context = new AudioContext();
      this.context = context;
      const limiter = new DynamicsCompressorNode(context, { threshold: -14, ratio: 5, release: 0.2 });
      this.master = new GainNode(context, { gain: 0.5 });
      this.master.connect(limiter).connect(context.destination);

      const length = context.sampleRate * 2.6;
      const impulse = context.createBuffer(2, length, context.sampleRate);
      for (let channel = 0; channel < 2; channel++) {
        const data = impulse.getChannelData(channel);
        for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3.4;
      }
      this.room = new GainNode(context, { gain: 0.32 });
      this.room.connect(new ConvolverNode(context, { buffer: impulse })).connect(this.master);

      const harmonics = [0, 1, 0.56, 0.3, 0.2, 0.11, 0.07, 0.05, 0.02];
      this.wave = context.createPeriodicWave(new Float32Array(harmonics.length), new Float32Array(harmonics));
      this.noise = context.createBuffer(1, context.sampleRate * 0.5, context.sampleRate);
      const hiss = this.noise.getChannelData(0);
      for (let i = 0; i < hiss.length; i++) hiss[i] = Math.random() * 2 - 1;
    }
    if (this.context.state === 'suspended') void this.context.resume();
    return this.context;
  }

  unlock(): void {
    this.start();
  }

  piano(midi: number, velocity = 0.7, delay = 0): void {
    const context = this.start();
    if (!context) return;
    const at = context.currentTime + delay;
    const pitch = frequency(midi);
    const ring = Math.min(5.5, 2.6 * Math.sqrt(262 / pitch) + 0.6);

    const loudness = new GainNode(context, { gain: 0 });
    loudness.gain.setValueAtTime(0, at);
    loudness.gain.linearRampToValueAtTime(velocity * 0.5, at + 0.004);
    loudness.gain.exponentialRampToValueAtTime(velocity * 0.2, at + 0.22);
    loudness.gain.exponentialRampToValueAtTime(0.0004, at + ring);

    const tone = new BiquadFilterNode(context, { type: 'lowpass', Q: 0.4 });
    tone.frequency.setValueAtTime(Math.min(9000, pitch * (5 + velocity * 9)), at);
    tone.frequency.exponentialRampToValueAtTime(Math.max(420, pitch * 1.6), at + ring * 0.5);
    tone.connect(loudness);
    loudness.connect(this.master);
    loudness.connect(this.room);

    for (const detune of [-2.5, 2.5]) {
      const string = new OscillatorNode(context, { frequency: pitch, detune });
      string.setPeriodicWave(this.wave);
      string.connect(tone);
      string.start(at);
      string.stop(at + ring + 0.05);
    }
    this.hiss(at, 0.03, 1900, velocity * 0.12);
  }

  private hiss(at: number, seconds: number, cutoff: number, gain: number): void {
    const { context } = this;
    if (!context) return;
    const level = new GainNode(context, { gain });
    level.gain.setValueAtTime(gain, at);
    level.gain.exponentialRampToValueAtTime(0.0004, at + seconds);
    const source = new AudioBufferSourceNode(context, { buffer: this.noise });
    source.connect(new BiquadFilterNode(context, { type: 'lowpass', frequency: cutoff })).connect(level).connect(this.master);
    source.start(at);
    source.stop(at + seconds + 0.02);
  }

  /** A book leaving the shelf. */
  page(): void {
    const context = this.start();
    if (!context) return;
    this.hiss(context.currentTime, 0.2, 2400, 0.09);
    this.hiss(context.currentTime + 0.16, 0.12, 4200, 0.05);
  }

  meow(): void {
    const context = this.start();
    if (!context) return;
    const at = context.currentTime;
    const voice = new OscillatorNode(context, { type: 'sawtooth' });
    voice.frequency.setValueCurveAtTime(new Float32Array([540, 700, 790, 760, 640, 500]), at, 0.5);
    const mouth = new BiquadFilterNode(context, { type: 'bandpass', Q: 3.2 });
    mouth.frequency.setValueCurveAtTime(new Float32Array([800, 1500, 2100, 1800, 1200, 750]), at, 0.5);
    const level = new GainNode(context, { gain: 0 });
    level.gain.setValueCurveAtTime(new Float32Array([0, 0.34, 0.42, 0.36, 0.18, 0]), at, 0.5);
    voice.connect(mouth).connect(level);
    level.connect(this.master);
    level.connect(this.room);
    voice.start(at);
    voice.stop(at + 0.52);
  }

  /** One plucked string, worked out sample by sample the first time a note is needed (Karplus and Strong, 1983). */
  private plucked(context: AudioContext, midi: number): AudioBuffer {
    const known = this.strings.get(midi);
    if (known) return known;
    const rate = context.sampleRate;
    const seconds = midi < 55 ? 3.4 : 2.6;
    const buffer = context.createBuffer(1, Math.floor(rate * seconds), rate);
    const out = buffer.getChannelData(0);
    const period = rate / frequency(midi) - 0.5;
    const whole = Math.floor(period);
    const part = period - whole;
    // The finger: a soft burst of noise, picked a fifth of the way along the string.
    let last = 0;
    const burst = Float32Array.from({ length: whole + 2 }, () => (last += (Math.random() * 2 - 1 - last) * 0.55));
    const pick = Math.floor(whole * 0.2);
    for (let i = 0; i < burst.length; i++) out[i] = burst[i] - (i >= pick ? burst[i - pick] : 0);
    const keep = 0.9965 - Math.max(0, midi - 52) * 0.00006;
    for (let i = whole + 2; i < out.length; i++) {
      const a = out[i - whole];
      const b = out[i - whole - 1];
      const c = out[i - whole - 2];
      out[i] = keep * ((1 - part) * (a + b) + part * (b + c)) * 0.5;
    }
    const fade = Math.floor(rate * 0.3);
    for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade;
    this.strings.set(midi, buffer);
    return buffer;
  }

  /** A guitar string through a wooden body. */
  guitar(midi: number, velocity = 0.7, delay = 0): void {
    const context = this.start();
    if (!context) return;
    const source = new AudioBufferSourceNode(context, { buffer: this.plucked(context, midi) });
    const tone = new BiquadFilterNode(context, { type: 'lowpass', frequency: 1800 + velocity * 4200, Q: 0.3 });
    const wood = new BiquadFilterNode(context, { type: 'peaking', frequency: 205, Q: 1.1, gain: 6 });
    const level = new GainNode(context, { gain: velocity * 0.62 });
    source.connect(tone).connect(wood).connect(level);
    level.connect(this.master);
    level.connect(this.room);
    source.start(context.currentTime + delay);
  }
}

export const synth = new Synth();

/** Plays only when the visitor has turned sound on. */
export function whenAudible(play: () => void): void {
  if (sound.get() === 'on') play();
}

/** For direct requests, such as pressing a piano key: turns sound on unless it was muted. */
export function onRequest(play: () => void): void {
  if (sound.get() === 'muted') return;
  sound.set('on');
  play();
}

export function toggleSound(): void {
  const turnOn = sound.get() !== 'on';
  sound.set(turnOn ? 'on' : 'muted');
  if (turnOn) {
    synth.unlock();
    synth.piano(73, 0.4);
  }
}
