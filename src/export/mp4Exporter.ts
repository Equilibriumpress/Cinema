import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import type { ProductionAudioTrack, ProductionRenderer, RenderContext } from '../renderer/types';
import { renderOfflineAudioBuffer } from '../audio/audioEngine';

export interface ExportCapabilities {
  webCodecsAvailable: boolean;
  h264Supported: boolean;
  selectedVideoCodec: string | null;
  aacSupported: boolean;
  reason?: string;
}

export interface ExportProgress {
  phase: 'checking' | 'initializing' | 'rendering' | 'audio' | 'muxing' | 'done';
  currentFrame: number;
  totalFrames: number;
  percent: number;
  elapsedSeconds: number;
  etaSeconds: number | null;
  message: string;
}

export interface ExportOptions {
  title: string;
  filename: string;
  width: number;
  height: number;
  fps: number;
  duration: number;
  bitrate?: number;
  createRenderer: () => Promise<ProductionRenderer> | ProductionRenderer;
  loadAudio?: (() => Promise<ProductionAudioTrack>) | null;
  preRenderedAudioBuffer?: AudioBuffer | null;
  signal?: AbortSignal;
  onProgress?: (progress: ExportProgress) => void;
}

const H264_CANDIDATE_CODECS = [
  'avc1.640028', // High Profile Level 4.0 (1080p)
  'avc1.4d002a', // Main Profile Level 4.2
  'avc1.4d0028', // Main Profile Level 4.0
  'avc1.42001f', // Baseline Profile Level 3.1 (720p)
  'avc1.42e01f', // Constrained Baseline Level 3.1
];

/**
 * Probes browser WebCodecs H.264 video and AAC audio capabilities explicitly.
 * Never fakes support or silently falls back to WebM.
 */
export async function probeMp4ExportCapabilities(
  width: number,
  height: number,
  fps: number,
  bitrate = 6_000_000,
): Promise<ExportCapabilities> {
  const evenW = width % 2 === 0 ? width : width - 1;
  const evenH = height % 2 === 0 ? height : height - 1;

  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
    return {
      webCodecsAvailable: false,
      h264Supported: false,
      selectedVideoCodec: null,
      aacSupported: false,
      reason: 'WebCodecs VideoEncoder is not available in this browser. Use Chromium, Chrome, Edge, or Safari 16.4+ over HTTPS/localhost.',
    };
  }

  let selectedVideoCodec: string | null = null;
  for (const codec of H264_CANDIDATE_CODECS) {
    try {
      const support = await VideoEncoder.isConfigSupported({
        codec,
        width: evenW,
        height: evenH,
        bitrate,
        framerate: fps,
        avc: { format: 'avc' },
      });
      if (support.supported) {
        selectedVideoCodec = codec;
        break;
      }
    } catch {
      // Try next H.264 profile
    }
  }

  let aacSupported = false;
  if (typeof AudioEncoder !== 'undefined' && typeof AudioData !== 'undefined') {
    try {
      const audioSupport = await AudioEncoder.isConfigSupported({
        codec: 'mp4a.40.2',
        sampleRate: 48000,
        numberOfChannels: 2,
        bitrate: 128_000,
      });
      aacSupported = Boolean(audioSupport.supported);
    } catch {
      aacSupported = false;
    }
  }

  return {
    webCodecsAvailable: true,
    h264Supported: selectedVideoCodec !== null,
    selectedVideoCodec,
    aacSupported,
    reason: selectedVideoCodec
      ? undefined
      : `No supported H.264 (AVC) WebCodecs encoder profile found for ${evenW}×${evenH} @ ${fps}fps in this browser.`,
  };
}

/**
 * Genuine browser-side deterministic MP4 export using WebCodecs + mp4-muxer.
 * Shares the exact same ProductionRenderer.renderFrame(t) implementation as live preview.
 */
export async function exportProductionToMp4(options: ExportOptions): Promise<{
  blob: Blob;
  byteLength: number;
  videoCodec: string;
  audioIncluded: boolean;
}> {
  const {
    width: rawWidth,
    height: rawHeight,
    fps,
    duration,
    bitrate = 6_000_000,
    createRenderer,
    loadAudio,
    preRenderedAudioBuffer,
    signal,
    onProgress,
  } = options;

  const width = rawWidth % 2 === 0 ? rawWidth : rawWidth - 1;
  const height = rawHeight % 2 === 0 ? rawHeight : rawHeight - 1;
  const totalFrames = Math.max(1, Math.round(duration * fps));
  const startedAt = performance.now();

  const report = (phase: ExportProgress['phase'], currentFrame: number, message: string) => {
    const elapsedSeconds = (performance.now() - startedAt) / 1000;
    const ratio = totalFrames > 0 ? Math.min(1, currentFrame / totalFrames) : 0;
    const etaSeconds =
      phase === 'rendering' && currentFrame > 4
        ? Math.max(0, (elapsedSeconds / currentFrame) * (totalFrames - currentFrame))
        : null;
    onProgress?.({
      phase,
      currentFrame,
      totalFrames,
      percent: Math.round(ratio * 100),
      elapsedSeconds,
      etaSeconds,
      message,
    });
  };

  report('checking', 0, 'Checking browser WebCodecs H.264 and AAC capabilities…');
  const caps = await probeMp4ExportCapabilities(width, height, fps, bitrate);
  if (!caps.h264Supported || !caps.selectedVideoCodec) {
    throw new Error(caps.reason || 'H.264 MP4 encoding is unsupported in this browser.');
  }

  if (signal?.aborted) throw new DOMException('Export cancelled', 'AbortError');

  // Use pre-rendered/mixed audio buffer (e.g. AI voice-over + soundtrack) or synthesize offline soundtrack
  let audioBuffer: AudioBuffer | null = null;
  if (preRenderedAudioBuffer && caps.aacSupported) {
    audioBuffer = preRenderedAudioBuffer;
  } else if (loadAudio && caps.aacSupported) {
    report('audio', 0, 'Synthesizing synchronized stereo soundtrack…');
    try {
      const track = await loadAudio();
      audioBuffer = await renderOfflineAudioBuffer(track, duration, 48000, 2);
    } catch {
      audioBuffer = null;
    }
  }

  if (signal?.aborted) throw new DOMException('Export cancelled', 'AbortError');

  // Create isolated offscreen rendering host for deterministic export
  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '-99999px';
  host.style.top = '0';
  host.style.width = `${width}px`;
  host.style.height = `${height}px`;
  host.style.overflow = 'hidden';
  host.style.pointerEvents = 'none';
  document.body.appendChild(host);

  const stageCanvas = document.createElement('canvas');
  stageCanvas.width = width;
  stageCanvas.height = height;
  host.appendChild(stageCanvas);

  const captureCanvas = document.createElement('canvas');
  captureCanvas.width = width;
  captureCanvas.height = height;

  let renderer: ProductionRenderer | null = null;
  let videoEncoder: VideoEncoder | null = null;
  let audioEncoder: AudioEncoder | null = null;
  const disposeOnAbort=()=>{try{renderer?.dispose();}catch{}};
  signal?.addEventListener('abort',disposeOnAbort,{once:true});

  try {
    report('initializing', 0, 'Initializing deterministic renderer…');
    renderer = await createRenderer();
    if(signal?.aborted)throw new DOMException('Export cancelled','AbortError');

    const context: RenderContext = {
      canvas: stageCanvas,
      ctx2d: renderer.adapterId === 'canvas2d' ? stageCanvas.getContext('2d') : null,
      container: host,
      width,
      height,
      fps,
      duration,
      pixelRatio: 1,
      isExporting: true,
    };
    await renderer.initialize(context);
    if(signal?.aborted)throw new DOMException('Export cancelled','AbortError');

    const target = new ArrayBufferTarget();
    const muxer = new Muxer({
      target,
      video: {
        codec: 'avc',
        width,
        height,
      },
      ...(audioBuffer && caps.aacSupported
        ? {
            audio: {
              codec: 'aac',
              numberOfChannels: audioBuffer.numberOfChannels,
              sampleRate: audioBuffer.sampleRate,
            },
          }
        : {}),
      fastStart: 'in-memory',
      firstTimestampBehavior: 'offset',
    });

    let encoderError: Error | null = null;

    videoEncoder = new VideoEncoder({
      output: (chunk, meta) => {
        try{muxer.addVideoChunk(chunk, meta);}catch(e){encoderError=e instanceof Error?e:new Error(String(e));}
      },
      error: (err) => {
        encoderError = err instanceof Error ? err : new Error(String(err));
      },
    });

    videoEncoder.configure({
      codec: caps.selectedVideoCodec,
      width,
      height,
      bitrate,
      framerate: fps,
      avc: { format: 'avc' },
    });

    if (audioBuffer && caps.aacSupported) {
      audioEncoder = new AudioEncoder({
        output: (chunk, meta) => {
          try{muxer.addAudioChunk(chunk, meta);}catch(e){encoderError=e instanceof Error?e:new Error(String(e));}
        },
        error: (err) => {
          encoderError = err instanceof Error ? err : new Error(String(err));
        },
      });
      audioEncoder.configure({
        codec: 'mp4a.40.2',
        numberOfChannels: audioBuffer.numberOfChannels,
        sampleRate: audioBuffer.sampleRate,
        bitrate: 128_000,
      });
    }

    const frameDurationUs = Math.round(1_000_000 / fps);
    const keyFrameInterval = Math.max(fps * 2, 30);

    for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
      if (signal?.aborted) {
        throw new DOMException('Export cancelled by user', 'AbortError');
      }
      if (encoderError) throw encoderError;

      const t = frameIdx / fps;
      await renderer.renderFrame(t, context);
      if(signal?.aborted)throw new DOMException('Export cancelled','AbortError');

      let sourceCanvas = stageCanvas;
      if (renderer.captureCanvas) {
        await renderer.captureCanvas(captureCanvas);
        sourceCanvas = captureCanvas;
      }

      if(signal?.aborted)throw new DOMException('Export cancelled','AbortError');
      if(encoderError)throw encoderError;
      // Apply backpressure so VideoEncoder memory stays bounded
      while (videoEncoder.encodeQueueSize > 8) {
        await new Promise((r) => setTimeout(r, 4));
        if(encoderError)throw encoderError;
        if (signal?.aborted) throw new DOMException('Export cancelled by user', 'AbortError');
      }

      const timestampUs = Math.round((frameIdx * 1_000_000) / fps);
      const frame = new VideoFrame(sourceCanvas, {
        timestamp: timestampUs,
        duration: frameDurationUs,
      });

      try{videoEncoder.encode(frame, { keyFrame: frameIdx % keyFrameInterval === 0 });}finally{frame.close();}

      if (frameIdx % 4 === 0 || frameIdx === totalFrames - 1) {
        report(
          'rendering',
          frameIdx + 1,
          `Encoding frame ${frameIdx + 1} of ${totalFrames} (${width}×${height} @ ${fps}fps)…`,
        );
        // Yield briefly to keep UI responsive during heavy exports
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    // Encode synchronized planar float32 audio chunks into AAC
    if (audioBuffer && audioEncoder) {
      report('audio', totalFrames, 'Encoding synchronized AAC audio track…');
      const chunkFrames = 4096;
      const numChannels = audioBuffer.numberOfChannels;
      const sampleRate = audioBuffer.sampleRate;
      const totalSamples = audioBuffer.length;
      const channelArrays = Array.from({ length: numChannels }, (_, c) => audioBuffer!.getChannelData(c));

      for (let offset = 0; offset < totalSamples; offset += chunkFrames) {
        if (signal?.aborted) throw new DOMException('Export cancelled by user', 'AbortError');
        const count = Math.min(chunkFrames, totalSamples - offset);
        const planar = new Float32Array(count * numChannels);
        for (let c = 0; c < numChannels; c++) {
          planar.set(channelArrays[c].subarray(offset, offset + count), c * count);
        }
        const audioData = new AudioData({
          format: 'f32-planar',
          sampleRate,
          numberOfFrames: count,
          numberOfChannels: numChannels,
          timestamp: Math.round((offset / sampleRate) * 1_000_000),
          data: planar,
        });
        audioEncoder.encode(audioData);
        audioData.close();
      }
      await audioEncoder.flush();
    }

    report('muxing', totalFrames, 'Flushing H.264 bitstream and finalizing MP4 container…');
    await videoEncoder.flush();
    if (encoderError) throw encoderError;

    muxer.finalize();
    const blob = new Blob([target.buffer], { type: 'video/mp4' });
    report('done', totalFrames, `MP4 ready (${(blob.size / (1024 * 1024)).toFixed(2)} MB)`);

    return {
      blob,
      byteLength: blob.size,
      videoCodec: caps.selectedVideoCodec,
      audioIncluded: Boolean(audioBuffer && audioEncoder),
    };
  } finally {
    signal?.removeEventListener('abort',disposeOnAbort);
    try {
      if (videoEncoder && videoEncoder.state !== 'closed') videoEncoder.close();
    } catch {
      // ignore
    }
    try {
      if (audioEncoder && audioEncoder.state !== 'closed') audioEncoder.close();
    } catch {
      // ignore
    }
    try {
      renderer?.dispose();
    } catch {
      // ignore
    }
    host.remove();
  }
}

export function triggerFileDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
