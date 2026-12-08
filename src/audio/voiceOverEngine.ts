import { parseSrt } from '../renderer/math';

export interface KokoroVoiceOption {
  id: KokoroVoiceId;
  label: string;
  accent: string;
  gender: 'Female' | 'Male';
  character: string;
}

export type KokoroVoiceId =
  | 'af_heart'
  | 'af_bella'
  | 'af_nova'
  | 'af_sarah'
  | 'af_sky'
  | 'am_michael'
  | 'am_adam'
  | 'am_fenrir'
  | 'bf_emma'
  | 'bf_isabella'
  | 'bm_george'
  | 'bm_fable'
  | 'bm_lewis';

export const KOKORO_VOICES: KokoroVoiceOption[] = [
  { id: 'bm_george', label: 'George · UK Documentary', accent: 'British', gender: 'Male', character: 'Warm documentary narrator' },
  { id: 'af_heart', label: 'Heart · US Warm Lead', accent: 'American', gender: 'Female', character: 'Expressive & natural' },
  { id: 'bm_fable', label: 'Fable · UK Storyteller', accent: 'British', gender: 'Male', character: 'Theatrical & crisp' },
  { id: 'af_bella', label: 'Bella · US Clear', accent: 'American', gender: 'Female', character: 'Bright & articulate' },
  { id: 'am_michael', label: 'Michael · US Broadcast', accent: 'American', gender: 'Male', character: 'Steady explainer' },
  { id: 'bf_emma', label: 'Emma · UK Editorial', accent: 'British', gender: 'Female', character: 'Composed & refined' },
  { id: 'am_fenrir', label: 'Fenrir · US Cinema', accent: 'American', gender: 'Male', character: 'Deep & cinematic' },
  { id: 'af_nova', label: 'Nova · US Modern', accent: 'American', gender: 'Female', character: 'Contemporary presenter' },
  { id: 'bf_isabella', label: 'Isabella · UK Classic', accent: 'British', gender: 'Female', character: 'Poised & measured' },
  { id: 'bm_lewis', label: 'Lewis · UK Analyst', accent: 'British', gender: 'Male', character: 'Calm & precise' },
  { id: 'af_sarah', label: 'Sarah · US Studio', accent: 'American', gender: 'Female', character: 'Balanced studio voice' },
  { id: 'am_adam', label: 'Adam · US Direct', accent: 'American', gender: 'Male', character: 'Direct & clear' },
  { id: 'af_sky', label: 'Sky · US Light', accent: 'American', gender: 'Female', character: 'Light & conversational' },
];

const VALID_VOICE_IDS = new Set<string>(KOKORO_VOICES.map((v) => v.id));

export interface VoiceOverCue {
  id: string;
  startTime: number | null;
  text: string;
  voice?: KokoroVoiceId;
  speed?: number;
}

export interface DiscoveredVoiceScript {
  sourceLabel: string;
  defaultVoice: KokoroVoiceId;
  defaultSpeed: number;
  cues: VoiceOverCue[];
}

export interface VoiceOverProgress {
  phase: 'loading-model' | 'synthesizing' | 'mixing' | 'done';
  percent: number;
  message: string;
  currentCue?: number;
  totalCues?: number;
}

export interface SynthesizedVoiceOver {
  buffer: AudioBuffer;
  spans: Array<{ id: string; start: number; end: number; text: string }>;
  device: 'webgpu' | 'wasm';
  voice: KokoroVoiceId;
  speed: number;
}

interface KokoroInstance {
  generate: (
    text: string,
    options?: { voice?: KokoroVoiceId; speed?: number },
  ) => Promise<{ audio: Float32Array; sampling_rate: number }>;
}

let cachedKokoroPromise: Promise<{ tts: KokoroInstance; device: 'webgpu' | 'wasm' }> | null = null;

function normalizeVoiceId(raw: unknown): KokoroVoiceId | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return VALID_VOICE_IDS.has(trimmed) ? (trimmed as KokoroVoiceId) : undefined;
}

/**
 * Formats cues into editable script lines (`[MM:SS] Text` when timed, or plain lines).
 */
export function formatCuesToScriptText(cues: VoiceOverCue[]): string {
  return cues
    .map((cue) => {
      if (cue.startTime !== null && Number.isFinite(cue.startTime)) {
        const total = Math.max(0, Math.round(cue.startTime));
        const mins = Math.floor(total / 60);
        const secs = total % 60;
        const stamp = `[${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}]`;
        return `${stamp} ${cue.text}`;
      }
      return cue.text;
    })
    .join('\n');
}

/**
 * Parses an editable script box (supporting optional `[MM:SS]` or `[SS.s]` prefixes per line).
 */
export function parseScriptTextToCues(scriptText: string): VoiceOverCue[] {
  const lines = scriptText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((line, idx) => {
    const match = line.match(/^\[(\d{1,2}):(\d{2}(?:\.\d+)?)\]\s*(.+)$/);
    if (match) {
      const startTime = Number(match[1]) * 60 + Number(match[2]);
      return { id: `cue-${idx + 1}`, startTime, text: match[3].trim() };
    }
    const secMatch = line.match(/^\[(\d+(?:\.\d+)?)s?\]\s*(.+)$/);
    if (secMatch) {
      return { id: `cue-${idx + 1}`, startTime: Number(secMatch[1]), text: secMatch[2].trim() };
    }
    return { id: `cue-${idx + 1}`, startTime: null, text: line };
  });
}

/**
 * Extracts timed cues from a Cinema Studio production's SRT file.
 */
export function discoverProductionVoiceScript(
  subtitlesSrt: string,
  title: string,
  description: string,
): DiscoveredVoiceScript {
  const parsed = parseSrt(subtitlesSrt);
  if (parsed.length > 0) {
    return {
      sourceLabel: `Production subtitles (${parsed.length} cues)`,
      defaultVoice: 'af_heart',
      defaultSpeed: 1.0,
      cues: parsed.map((c, idx) => ({
        id: `srt-${idx + 1}`,
        startTime: c.start,
        text: c.text.replace(/\s+/g, ' ').trim(),
      })),
    };
  }
  return {
    sourceLabel: 'Generated from synopsis',
    defaultVoice: 'bm_george',
    defaultSpeed: 1.0,
    cues: [
      { id: 'cue-1', startTime: 0.8, text: `${title}. ${description}` },
    ],
  };
}

/**
 * Auto-discovers the original upstream Lemo-Opuscar narration script (and preferred Kokoro voice)
 * from the bundled demo directory when available.
 */
export async function discoverShowcaseVoiceScript(
  demoEntryUrl: string | null | undefined,
  duration: number,
  title: string,
  description: string,
): Promise<DiscoveredVoiceScript> {
  if (demoEntryUrl) {
    const cleanEntry = demoEntryUrl.replace(/^\/+/, '');
    const baseDir = cleanEntry.slice(0, cleanEntry.lastIndexOf('/') + 1);
    const candidates = [
      'lines_en.json',
      'lines.json',
      'voice/lines.json',
      'audio/lines.json',
      'vo/lines.json',
      'tts/lines.json',
    ];

    for (const rel of candidates) {
      try {
        const url = `${import.meta.env.BASE_URL}${baseDir}${rel}`;
        const res = await fetch(url);
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (!res.ok || ct.includes('text/html')) continue;
        const data: unknown = await res.json();
        const cues = extractCuesFromUpstreamJson(data);
        if (cues.length > 0) {
          const detectedVoice = cues.find((c) => c.voice)?.voice ?? 'bm_george';
          const speeds = cues.map((c) => c.speed).filter((s): s is number => typeof s === 'number' && s >= 0.7 && s <= 1.4);
          const avgSpeed = speeds.length > 0
            ? Math.round((speeds.reduce((a, b) => a + b, 0) / speeds.length) * 20) / 20
            : 1.0;

          // Distribute untimed lines proportionally across the film duration
          const pacedCues = paceUntimedCues(cues, duration);
          return {
            sourceLabel: `Original script (${rel} · ${pacedCues.length} lines)`,
            defaultVoice: detectedVoice,
            defaultSpeed: avgSpeed,
            cues: pacedCues,
          };
        }
      } catch {
        // Try next candidate
      }
    }
  }

  return {
    sourceLabel: 'Generated from synopsis',
    defaultVoice: 'bm_george',
    defaultSpeed: 1.0,
    cues: [
      { id: 'cue-1', startTime: 0.8, text: `${title}.` },
      { id: 'cue-2', startTime: 3.5, text: description },
    ].filter((c) => c.text.trim().length > 1),
  };
}

function extractCuesFromUpstreamJson(data: unknown): VoiceOverCue[] {
  const arr = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { lines?: unknown[] }).lines)
      ? (data as { lines: unknown[] }).lines
      : null;
  if (!arr) return [];

  const cues: VoiceOverCue[] = [];
  for (let i = 0; i < arr.length; i++) {
    const item = arr[i];
    if (Array.isArray(item) && item.length >= 2 && typeof item[1] === 'string') {
      const text = item[1].trim();
      if (text) {
        cues.push({ id: String(item[0] ?? `L${i + 1}`), startTime: null, text });
      }
    } else if (item && typeof item === 'object') {
      const obj = item as Record<string, unknown>;
      const rawText =
        (typeof obj.say === 'string' && obj.say.trim()) ||
        (typeof obj.en === 'string' && obj.en.trim()) ||
        (typeof obj.text === 'string' && obj.text.trim()) ||
        '';
      if (!rawText) continue;
      // Skip purely CJK-only entries if there is no Latin text (Kokoro-82M English voices only pronounce Latin scripts cleanly)
      const hasLatin = /[A-Za-z]/.test(rawText);
      if (!hasLatin) continue;
      const startTime =
        typeof obj.t === 'number'
          ? obj.t
          : typeof obj.start === 'number'
            ? obj.start
            : typeof obj.t0 === 'number'
              ? obj.t0
              : null;
      const speed = typeof obj.speed === 'number' ? obj.speed : undefined;
      cues.push({
        id: String(obj.id ?? `L${i + 1}`),
        startTime,
        text: rawText.replace(/\s+/g, ' ').trim(),
        voice: normalizeVoiceId(obj.voice),
        speed,
      });
    }
  }
  return cues;
}

function paceUntimedCues(cues: VoiceOverCue[], duration: number): VoiceOverCue[] {
  if (cues.length === 0) return cues;
  if (cues.every((c) => c.startTime !== null)) return cues;

  const usableStart = 0.8;
  const usableEnd = Math.max(usableStart + 2, duration - 3.2);
  const span = usableEnd - usableStart;
  const weights = cues.map((c) => Math.max(18, c.text.length + 14));
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  let acc = 0;
  return cues.map((cue, idx) => {
    const startTime = cue.startTime ?? +(usableStart + (acc / totalWeight) * span).toFixed(1);
    acc += weights[idx];
    return { ...cue, startTime };
  });
}

async function detectWebGpuAvailable(): Promise<boolean> {
  try {
    const nav = navigator as Navigator & {
      gpu?: { requestAdapter?: () => Promise<unknown> };
    };
    if (!nav.gpu || typeof nav.gpu.requestAdapter !== 'function') return false;
    const adapter = await nav.gpu.requestAdapter();
    return Boolean(adapter);
  } catch {
    return false;
  }
}

/**
 * Lazy-loads the Kokoro-82M ONNX neural TTS model directly in the browser (WebGPU or WASM fallback).
 * Cached in memory for the session and in Browser Cache Storage across page reloads.
 */
export async function loadKokoroEngine(
  onProgress?: (progress: VoiceOverProgress) => void,
): Promise<{ tts: KokoroInstance; device: 'webgpu' | 'wasm' }> {
  if (cachedKokoroPromise) {
    return cachedKokoroPromise;
  }

  cachedKokoroPromise = (async () => {
    onProgress?.({
      phase: 'loading-model',
      percent: 2,
      message: 'Loading Kokoro-82M browser TTS engine…',
    });

    const { KokoroTTS } = await import('kokoro-js');
    const modelId = 'onnx-community/Kokoro-82M-v1.0-ONNX';

    const progressCallback = (info: { status?: string; file?: string; progress?: number }) => {
      if (info.status === 'progress' && typeof info.progress === 'number') {
        const pct = Math.max(4, Math.min(96, Math.round(info.progress)));
        const fileLabel = info.file ? ` (${info.file.split('/').pop()})` : '';
        onProgress?.({
          phase: 'loading-model',
          percent: pct,
          message: `Downloading local Kokoro voice model${fileLabel} · ${pct}%`,
        });
      } else if (info.status === 'initiate' && info.file) {
        onProgress?.({
          phase: 'loading-model',
          percent: 5,
          message: `Preparing ${info.file.split('/').pop()}…`,
        });
      }
    };

    const canUseWebGpu = await detectWebGpuAvailable();
    if (canUseWebGpu) {
      try {
        const tts = await KokoroTTS.from_pretrained(modelId, {
          dtype: 'fp32',
          device: 'webgpu',
          progress_callback: progressCallback,
        });
        return { tts: tts as unknown as KokoroInstance, device: 'webgpu' as const };
      } catch {
        // Fall back seamlessly to WASM quantized model
      }
    }

    const tts = await KokoroTTS.from_pretrained(modelId, {
      dtype: 'q8',
      device: 'wasm',
      progress_callback: progressCallback,
    });
    return { tts: tts as unknown as KokoroInstance, device: 'wasm' as const };
  })().catch((err) => {
    cachedKokoroPromise = null;
    throw err;
  });

  return cachedKokoroPromise;
}

/**
 * Synthesizes an entire voice-over cue sheet locally in the browser using Kokoro-82M
 * and renders it into a broadcast-clean 48 kHz stereo AudioBuffer synced to the film timeline.
 */
export async function synthesizeVoiceOverTrack(options: {
  cues: VoiceOverCue[];
  duration: number;
  voice: KokoroVoiceId;
  speed: number;
  signal?: AbortSignal;
  onProgress?: (progress: VoiceOverProgress) => void;
}): Promise<SynthesizedVoiceOver> {
  const { cues, duration, voice, speed, signal, onProgress } = options;
  const activeCues = paceUntimedCues(
    cues.filter((c) => c.text.trim().length > 0),
    duration,
  );
  if (activeCues.length === 0) {
    throw new Error('Add at least one line of narration text before generating a voice-over.');
  }

  const { tts, device } = await loadKokoroEngine(onProgress);
  if (signal?.aborted) throw new DOMException('Voice-over generation cancelled', 'AbortError');

  const renderedClips: Array<{
    cue: VoiceOverCue;
    pcm: Float32Array;
    sampleRate: number;
    clipDuration: number;
  }> = [];

  for (let i = 0; i < activeCues.length; i++) {
    if (signal?.aborted) throw new DOMException('Voice-over generation cancelled', 'AbortError');
    const cue = activeCues[i];
    const pct = Math.round(((i) / activeCues.length) * 100);
    onProgress?.({
      phase: 'synthesizing',
      percent: pct,
      currentCue: i + 1,
      totalCues: activeCues.length,
      message: `Synthesizing line ${i + 1} of ${activeCues.length} (${device.toUpperCase()})…`,
    });

    const raw = await tts.generate(cue.text, {
      voice,
      speed,
    });

    const trimmed = trimSilence(raw.audio, raw.sampling_rate);
    renderedClips.push({
      cue,
      pcm: trimmed,
      sampleRate: raw.sampling_rate,
      clipDuration: trimmed.length / raw.sampling_rate,
    });

    // Yield briefly so UI progress & cancel button remain responsive
    await new Promise((r) => setTimeout(r, 0));
  }

  if (signal?.aborted) throw new DOMException('Voice-over generation cancelled', 'AbortError');

  onProgress?.({
    phase: 'mixing',
    percent: 96,
    message: 'Mastering 48 kHz stereo voice-over track…',
  });

  const targetRate = 48000;
  const totalSamples = Math.max(1, Math.ceil(duration * targetRate));
  const offline = new OfflineAudioContext(2, totalSamples, targetRate);

  // Broadcast voice mastering chain: 80 Hz high-pass -> subtle 3 kHz clarity -> smooth dynamics
  const highpass = offline.createBiquadFilter();
  highpass.type = 'highpass';
  highpass.frequency.value = 82;

  const presence = offline.createBiquadFilter();
  presence.type = 'peaking';
  presence.frequency.value = 3100;
  presence.Q.value = 1.1;
  presence.gain.value = 2.2;

  const compressor = offline.createDynamicsCompressor();
  compressor.threshold.value = -16;
  compressor.knee.value = 14;
  compressor.ratio.value = 3.5;
  compressor.attack.value = 0.004;
  compressor.release.value = 0.14;

  const outGain = offline.createGain();
  outGain.gain.value = 0.96;

  highpass.connect(presence);
  presence.connect(compressor);
  compressor.connect(outGain);
  outGain.connect(offline.destination);

  // Place clips on timeline while preventing collisions between consecutive lines
  const spans: Array<{ id: string; start: number; end: number; text: string }> = [];
  let cursor = 0.25;
  for (const clip of renderedClips) {
    const requested = clip.cue.startTime ?? cursor;
    const start = Math.max(cursor, requested);
    if (start >= duration - 0.15) break;

    const audioBuf = offline.createBuffer(1, clip.pcm.length, clip.sampleRate);
    audioBuf.getChannelData(0).set(clip.pcm);

    const src = offline.createBufferSource();
    src.buffer = audioBuf;

    // Gentle 12ms fade-in/out to guarantee zero clicks
    const env = offline.createGain();
    const maxPlayable = Math.min(clip.clipDuration, Math.max(0.05, duration - start));
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(1.0, start + Math.min(0.015, maxPlayable * 0.2));
    env.gain.setValueAtTime(1.0, start + Math.max(0.015, maxPlayable - 0.02));
    env.gain.linearRampToValueAtTime(0.0001, start + maxPlayable);

    src.connect(env);
    env.connect(highpass);
    src.start(start, 0, maxPlayable);

    const end = start + maxPlayable;
    spans.push({ id: clip.cue.id, start, end, text: clip.cue.text });
    cursor = end + 0.22;
  }

  const buffer = await offline.startRendering();
  onProgress?.({
    phase: 'done',
    percent: 100,
    message: `Voice-over ready (${spans.length} lines · ${device.toUpperCase()})`,
  });

  return { buffer, spans, device, voice, speed };
}

function trimSilence(pcm: Float32Array, sampleRate: number): Float32Array {
  const threshold = 0.004;
  let start = 0;
  let end = pcm.length - 1;
  while (start < pcm.length && Math.abs(pcm[start]) < threshold) start++;
  while (end > start && Math.abs(pcm[end]) < threshold) end--;
  const pad = Math.floor(sampleRate * 0.03);
  const s = Math.max(0, start - pad);
  const e = Math.min(pcm.length, end + pad);
  return pcm.subarray(s, Math.max(s + 64, e));
}

/**
 * Mixes an optional procedural music bed with an optional AI voice-over buffer
 * into a single synchronized 48 kHz stereo AudioBuffer (with automatic ducking under speech).
 */
export async function mixSoundtrackAndVoiceOver(options: {
  musicBuffer: AudioBuffer | null;
  voiceBuffer: AudioBuffer | null;
  voiceSpans?: Array<{ start: number; end: number }>;
  duration: number;
  musicGain?: number;
  voiceGain?: number;
  duckMusic?: boolean;
}): Promise<AudioBuffer | null> {
  const {
    musicBuffer,
    voiceBuffer,
    voiceSpans = [],
    duration,
    musicGain = 0.72,
    voiceGain = 1.0,
    duckMusic = true,
  } = options;

  if (!musicBuffer && !voiceBuffer) return null;
  if (voiceBuffer && !musicBuffer && Math.abs(voiceGain - 1) < 0.01) return voiceBuffer;
  if (musicBuffer && !voiceBuffer && Math.abs(musicGain - 1) < 0.01) return musicBuffer;

  const sampleRate = 48000;
  const totalSamples = Math.max(1, Math.ceil(duration * sampleRate));
  const offline = new OfflineAudioContext(2, totalSamples, sampleRate);

  if (musicBuffer) {
    const mSrc = offline.createBufferSource();
    mSrc.buffer = musicBuffer;
    const mGain = offline.createGain();
    mGain.gain.setValueAtTime(musicGain, 0);

    if (voiceBuffer && duckMusic && voiceSpans.length > 0) {
      const ducked = musicGain * 0.42;
      for (const sp of voiceSpans) {
        const tIn = Math.max(0, sp.start - 0.12);
        const tOut = Math.min(duration, sp.end + 0.18);
        mGain.gain.setTargetAtTime(ducked, tIn, 0.06);
        mGain.gain.setTargetAtTime(musicGain, tOut, 0.14);
      }
    }

    mSrc.connect(mGain);
    mGain.connect(offline.destination);
    mSrc.start(0);
  }

  if (voiceBuffer) {
    const vSrc = offline.createBufferSource();
    vSrc.buffer = voiceBuffer;
    const vGain = offline.createGain();
    vGain.gain.value = voiceGain;
    vSrc.connect(vGain);
    vGain.connect(offline.destination);
    vSrc.start(0);
  }

  return offline.startRendering();
}

/**
 * Encodes a stereo AudioBuffer into a downloadable 16-bit PCM WAV Blob.
 */
export function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const out = new ArrayBuffer(44 + dataSize);
  const view = new DataView(out);

  const writeStr = (off: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels = Array.from({ length: numChannels }, (_, c) => buffer.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([out], { type: 'audio/wav' });
}
