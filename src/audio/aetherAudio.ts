import type { TimeOfDay } from '../data/portfolioData';

// Pentatonic / Lydian frequencies (warm, serene floating-sanctuary tuning)
const ISLAND_CHIMES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
const CRYSTAL_PINGS = [523.25, 587.33, 659.25, 739.99, 783.99, 880.0, 987.77, 1046.5];

const MOOD_CHORDS: Record<TimeOfDay, { notes: number[]; cutoff: number }> = {
  day: { notes: [196.0, 246.94, 293.66, 392.0], cutoff: 580 }, // G major airy sky
  sunset: { notes: [174.61, 220.0, 261.63, 329.63], cutoff: 430 }, // Fmaj7 warm amber
  night: { notes: [146.83, 174.61, 220.0, 261.63], cutoff: 310 }, // Dm7 serene stars
};

class AetherAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private padOscs: OscillatorNode[] = [];
  private windFilter: BiquadFilterNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private enabled = false;
  private mood: TimeOfDay = 'day';

  private ensureContext(): boolean {
    if (typeof window === 'undefined') return false;
    if (this.ctx) return true;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0, ctx.currentTime);
      masterGain.connect(ctx.destination);

      // Soft ambient sky wind (filtered pink-ish noise buffer)
      const bufferSize = ctx.sampleRate * 3;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        output[i] = (b0 + b1 + b2) * 0.4;
      }

      const windSource = ctx.createBufferSource();
      windSource.buffer = noiseBuffer;
      windSource.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.setValueAtTime(420, ctx.currentTime);

      const windGain = ctx.createGain();
      windGain.gain.setValueAtTime(0.08, ctx.currentTime);

      windSource.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(masterGain);
      windSource.start();

      // Gentle harmonic drone pad
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(MOOD_CHORDS[this.mood].cutoff, ctx.currentTime);
      padFilter.Q.setValueAtTime(1.2, ctx.currentTime);

      const padGain = ctx.createGain();
      padGain.gain.setValueAtTime(0.045, ctx.currentTime);

      padFilter.connect(padGain);
      padGain.connect(masterGain);

      const oscs = MOOD_CHORDS[this.mood].notes.map((freq, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        osc.detune.setValueAtTime((idx - 1.5) * 4, ctx.currentTime);
        osc.connect(padFilter);
        osc.start();
        return osc;
      });

      this.ctx = ctx;
      this.masterGain = masterGain;
      this.padFilter = padFilter;
      this.padOscs = oscs;
      this.windFilter = windFilter;
      this.windSource = windSource;
      return true;
    } catch {
      return false;
    }
  }

  public toggle(): boolean {
    if (!this.enabled) {
      if (!this.ensureContext() || !this.ctx || !this.masterGain) {
        return false;
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.42, now + 0.45);
      this.enabled = true;
      this.applyMood(this.mood);
      this.playIslandChime(0);
    } else {
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.linearRampToValueAtTime(0, now + 0.35);
      }
      this.enabled = false;
    }
    return this.enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setMood(mode: TimeOfDay): void {
    this.mood = mode;
    if (this.ctx) {
      this.applyMood(mode);
    }
  }

  private applyMood(mode: TimeOfDay): void {
    if (!this.ctx || !this.padFilter) return;
    const now = this.ctx.currentTime;
    const preset = MOOD_CHORDS[mode];
    this.padFilter.frequency.cancelScheduledValues(now);
    this.padFilter.frequency.setTargetAtTime(preset.cutoff, now, 0.8);
    if (this.windFilter) {
      this.windFilter.frequency.setTargetAtTime(
        mode === 'night' ? 280 : mode === 'sunset' ? 360 : 460,
        now,
        0.8
      );
    }
    this.padOscs.forEach((osc, idx) => {
      if (preset.notes[idx] !== undefined) {
        osc.frequency.setTargetAtTime(preset.notes[idx], now, 0.65);
      }
    });
  }

  public playIslandChime(index: number): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const freq = ISLAND_CHIMES[Math.abs(index) % ISLAND_CHIMES.length];

    const osc = this.ctx.createOscillator();
    const oscOver = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    oscOver.type = 'triangle';
    oscOver.frequency.setValueAtTime(freq * 2, now);

    const overGain = this.ctx.createGain();
    overGain.gain.setValueAtTime(0.18, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);

    osc.connect(gain);
    oscOver.connect(overGain);
    overGain.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    oscOver.start(now);
    osc.stop(now + 1.45);
    oscOver.stop(now + 1.45);
  }

  public playCrystalPing(index: number): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const freq = CRYSTAL_PINGS[Math.abs(index) % CRYSTAL_PINGS.length];

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.01, now + 0.6);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.95);
  }

  public dispose(): void {
    try {
      this.windSource?.stop();
      this.padOscs.forEach((o) => o.stop());
      this.ctx?.close().catch(() => {});
    } catch {
      // Ignore cleanup errors on closed contexts
    }
    this.ctx = null;
    this.masterGain = null;
    this.padFilter = null;
    this.windFilter = null;
    this.windSource = null;
    this.padOscs = [];
    this.enabled = false;
  }
}

export const aetherAudio = new AetherAudioEngine();
