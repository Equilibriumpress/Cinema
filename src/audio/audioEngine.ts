import type { ProductionAudioTrack } from '../renderer/types';

/**
 * Renders a deterministic procedural soundtrack offline into a stereo AudioBuffer.
 * Shared by both live timeline playback (zero-drift seeking) and WebCodecs AAC MP4 export.
 */
export async function renderOfflineAudioBuffer(
  track: ProductionAudioTrack,
  duration: number,
  sampleRate = 48000,
  channels = 2,
): Promise<AudioBuffer> {
  const length = Math.max(1, Math.ceil(duration * sampleRate));
  const offlineCtx = new OfflineAudioContext(channels, length, sampleRate);

  const master = offlineCtx.createGain();
  master.gain.setValueAtTime(0.0001, 0);
  master.gain.linearRampToValueAtTime(0.88, Math.min(0.45, duration * 0.1));
  master.gain.setValueAtTime(0.88, Math.max(0.5, duration - 1.2));
  master.gain.linearRampToValueAtTime(0.0001, duration);

  const compressor = offlineCtx.createDynamicsCompressor();
  compressor.threshold.value = -14;
  compressor.knee.value = 18;
  compressor.ratio.value = 4;
  compressor.attack.value = 0.005;
  compressor.release.value = 0.18;

  compressor.connect(master);
  master.connect(offlineCtx.destination);

  track.schedule(offlineCtx, compressor, duration);

  return offlineCtx.startRendering();
}

/**
 * Synchronized live player for pre-rendered procedural AudioBuffers.
 * Supports instant play, pause, seek, volume, and mute without timeline drift.
 */
export class StudioAudioPlayer {
  private ctx: AudioContext | null = null;
  private buffer: AudioBuffer | null = null;
  private source: AudioBufferSourceNode | null = null;
  private gainNode: GainNode | null = null;
  private volume = 0.85;
  private muted = false;
  private isPlaying = false;

  async load(track: ProductionAudioTrack, duration: number, sampleRate = 48000): Promise<AudioBuffer> {
    this.stop();
    this.buffer = await renderOfflineAudioBuffer(track, duration, sampleRate, 2);
    return this.buffer;
  }

  loadBuffer(buffer: AudioBuffer | null): void {
    this.stop();
    this.buffer = buffer;
  }

  getBuffer(): AudioBuffer | null {
    return this.buffer;
  }

  private ensureContext(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new AudioContext();
      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.value = this.muted ? 0 : this.volume;
      this.gainNode.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  async play(offsetSeconds: number): Promise<void> {
    if (!this.buffer) return;
    this.stop();
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    const clampedOffset = Math.max(0, Math.min(offsetSeconds, Math.max(0, this.buffer.duration - 0.05)));
    const source = ctx.createBufferSource();
    source.buffer = this.buffer;
    source.connect(this.gainNode!);
    source.start(0, clampedOffset);
    this.source = source;
    this.isPlaying = true;
    source.onended = () => {
      if (this.source === source) {
        this.isPlaying = false;
      }
    };
  }

  stop(): void {
    if (this.source) {
      try {
        this.source.stop();
        this.source.disconnect();
      } catch {
        // already stopped
      }
      this.source = null;
    }
    this.isPlaying = false;
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.gainNode && !this.muted) {
      this.gainNode.gain.value = this.volume;
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.gainNode) {
      this.gainNode.gain.value = muted ? 0 : this.volume;
    }
  }

  get playing(): boolean {
    return this.isPlaying;
  }

  dispose(): void {
    this.stop();
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close();
    }
    this.ctx = null;
    this.gainNode = null;
    this.buffer = null;
  }
}

/** Shared deterministic sound synthesis helpers for production audio tracks */
export function schedulePluckNote(
  ctx: BaseAudioContext,
  dest: AudioNode,
  freq: number,
  startTime: number,
  duration = 0.7,
  volume = 0.14,
  type: OscillatorType = 'triangle',
): void {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(5200, freq * 5), startTime);
  filter.frequency.exponentialRampToValueAtTime(Math.max(240, freq * 1.3), startTime + duration);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.03);
}

export function scheduleWarmPad(
  ctx: BaseAudioContext,
  dest: AudioNode,
  freqs: number[],
  startTime: number,
  duration: number,
  volume = 0.055,
): void {
  const bus = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1100, startTime);
  filter.frequency.linearRampToValueAtTime(1700, startTime + duration * 0.5);
  filter.frequency.linearRampToValueAtTime(900, startTime + duration);

  bus.gain.setValueAtTime(0.0001, startTime);
  bus.gain.linearRampToValueAtTime(volume, startTime + Math.min(1.1, duration * 0.25));
  bus.gain.setValueAtTime(volume, startTime + Math.max(0.2, duration - 1.2));
  bus.gain.linearRampToValueAtTime(0.0001, startTime + duration);

  filter.connect(bus);
  bus.connect(dest);

  for (const f of freqs) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, startTime);
    osc.connect(filter);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }
}

export function scheduleNoiseBurst(
  ctx: BaseAudioContext,
  dest: AudioNode,
  startTime: number,
  duration: number,
  filterFreq: number,
  q = 2.0,
  volume = 0.08,
  seed = 1337,
): void {
  const sampleCount = Math.max(128, Math.floor(ctx.sampleRate * duration));
  const noiseBuf = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = noiseBuf.getChannelData(0);
  let a = seed >>> 0;
  for (let i = 0; i < sampleCount; i++) {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    data[i] = r * 2 - 1;
  }

  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, startTime);
  filter.Q.setValueAtTime(q, startTime);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + Math.min(0.04, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(dest);

  src.start(startTime);
  src.stop(startTime + duration + 0.02);
}
