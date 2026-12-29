/**
 * All sound is synthesised, so there are no audio files to download or license.
 * Nothing is created until the visitor turns sound on, which also satisfies
 * browser autoplay rules.
 */
type Cue = 'page' | 'thud' | 'cover' | 'lamp' | 'slide';

class LibraryAudio {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private enabled = false;

  setEnabled(on: boolean): void {
    this.enabled = on;
    if (on && !this.context) this.start();
    if (!this.context || !this.master) return;
    if (on) void this.context.resume();
    this.master.gain.setTargetAtTime(on ? 0.8 : 0, this.context.currentTime, 0.25);
  }

  play(cue: Cue): void {
    if (!this.enabled || !this.context) return;
    const now = this.context.currentTime;
    switch (cue) {
      case 'page':
        this.swish(now, 0.34, 1500, 4600, 0.16);
        this.swish(now + 0.34, 0.18, 2600, 900, 0.1);
        break;
      case 'cover':
        this.swish(now, 0.4, 300, 900, 0.14);
        this.knock(now + 0.44, 120, 0.14);
        break;
      case 'slide':
        this.swish(now, 0.2, 500, 1400, 0.06);
        break;
      case 'thud':
        this.knock(now, 78, 0.6);
        this.swish(now, 0.12, 700, 200, 0.12);
        break;
      case 'lamp':
        this.knock(now, 1900, 0.09, 0.02);
        this.knock(now + 0.05, 1300, 0.07, 0.02);
        break;
    }
  }

  private start(): void {
    const context = new AudioContext();
    const master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    const noise = context.createBuffer(1, context.sampleRate * 4, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.context = context;
    this.master = master;
    this.noise = noise;

    // Room tone: heavily filtered noise, breathing slowly.
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 210;
    const level = context.createGain();
    level.gain.value = 0.07;
    const drift = context.createOscillator();
    drift.frequency.value = 0.07;
    const depth = context.createGain();
    depth.gain.value = 0.02;
    drift.connect(depth).connect(level.gain);
    source.connect(filter).connect(level).connect(master);
    source.start();
    drift.start();
  }

  private swish(at: number, length: number, from: number, to: number, volume: number): void {
    if (!this.context || !this.master || !this.noise) return;
    const source = this.context.createBufferSource();
    source.buffer = this.noise;
    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + length * 0.4);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(at, Math.random() * 3);
    source.stop(at + length + 0.05);
  }

  private knock(at: number, pitch: number, volume: number, length = 0.2): void {
    if (!this.context || !this.master) return;
    const oscillator = this.context.createOscillator();
    oscillator.frequency.setValueAtTime(pitch, at);
    oscillator.frequency.exponentialRampToValueAtTime(pitch * 0.5, at + length);
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    oscillator.connect(gain).connect(this.master);
    oscillator.start(at);
    oscillator.stop(at + length + 0.02);
  }
}

export const audio = new LibraryAudio();
