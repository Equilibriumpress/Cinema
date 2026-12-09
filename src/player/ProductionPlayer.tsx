import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Captions,
  Check,
  Copy,
  Download,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Maximize2,
  Mic,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  ProductionEntry,
  ProductionRenderer,
  RenderContext,
  ShowcaseExample,
} from '../renderer/types';
import { createUpstreamIframeRenderer } from '../adapters/upstreamIframeAdapter';
import { StudioAudioPlayer } from '../audio/audioEngine';
import {
  audioBufferToWavBlob,
  discoverProductionVoiceScript,
  discoverShowcaseVoiceScript,
  formatCuesToScriptText,
  mixSoundtrackAndVoiceOver,
  parseScriptTextToCues,
  synthesizeVoiceOverTrack,
  type DiscoveredVoiceScript,
  type KokoroVoiceId,
  type SynthesizedVoiceOver,
  type VoiceOverProgress,
} from '../audio/voiceOverEngine';
import {
  exportProductionToMp4,
  probeMp4ExportCapabilities,
  triggerFileDownload,
  type ExportCapabilities,
  type ExportProgress,
} from '../export/mp4Exporter';
import { formatDuration, formatTimecode, parseSrt } from '../renderer/math';
import { MarkdownView } from '../components/MarkdownView';
import { VoiceOverPanel } from './VoiceOverPanel';

interface ProductionPlayerProps {
  kind: 'production' | 'showcase';
  production?: ProductionEntry;
  showcase?: ShowcaseExample;
  onBack: () => void;
  onOpenSeries?: (seriesId: string) => void;
}

type DetailTab = 'treatment' | 'review' | 'metadata' | 'technical' | 'voiceover';

export function ProductionPlayer({
  kind,
  production,
  showcase,
  onBack,
  onOpenSeries,
}: ProductionPlayerProps) {
  const isProduction = kind === 'production' && Boolean(production);
  const title = isProduction ? production!.manifest.title : showcase?.title ?? 'Untitled';
  const subtitle = isProduction
    ? production!.manifest.subtitle || production!.manifest.styleName
    : showcase?.styleName ?? '';
  const description = isProduction ? production!.manifest.description : showcase?.description ?? '';
  const width = isProduction ? production!.manifest.width : showcase?.width ?? 1920;
  const height = isProduction ? production!.manifest.height : showcase?.height ?? 1080;
  const fps = isProduction ? production!.manifest.fps : showcase?.fps ?? 30;
  const duration = isProduction ? production!.manifest.duration : showcase?.duration ?? 45;
  const aspectRatio = isProduction ? production!.manifest.aspectRatio : showcase?.aspectRatio ?? '16:9';
  const styleName = isProduction ? production!.manifest.styleName : showcase?.styleName ?? '';
  const rendererLabel = isProduction ? production!.manifest.rendererId : showcase?.renderingTechnique ?? '';
  const scenes = useMemo(() => (isProduction ? production!.manifest.scenes : []), [isProduction, production]);
  const subtitleCues = useMemo(
    () => (isProduction ? parseSrt(production!.subtitlesSrt) : []),
    [isProduction, production],
  );

  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const stageHostRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<ProductionRenderer | null>(null);
  const renderCtxRef = useRef<RenderContext | null>(null);
  const audioRef = useRef<StudioAudioPlayer | null>(null);
  const frameQueueRef = useRef<{renderer: ProductionRenderer; next: number | null; task: Promise<void> | null} | null>(null);
  const [runtimeWarnings, setRuntimeWarnings] = useState<string[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [audioReady, setAudioReady] = useState(false);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeTab, setActiveTab] = useState<DetailTab>(isProduction ? 'treatment' : 'technical');
  const [copiedMeta, setCopiedMeta] = useState(false);

  // Thumbnail & MP4 Export state
  const [thumbPreviewUrl, setThumbPreviewUrl] = useState<string | null>(null);
  const [exportCaps, setExportCaps] = useState<ExportCapabilities | null>(null);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportDoneMessage, setExportDoneMessage] = useState<string | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);

  // Local Browser AI Voice-Over (Kokoro-82M) state
  const [discoveredScript, setDiscoveredScript] = useState<DiscoveredVoiceScript | null>(null);
  const [voScriptText, setVoScriptText] = useState('');
  const [voVoice, setVoVoice] = useState<KokoroVoiceId>('bm_george');
  const [voSpeed, setVoSpeed] = useState(1.0);
  const [voDuckMusic, setVoDuckMusic] = useState(true);
  const [voEnabled, setVoEnabled] = useState(true);
  const [voProgress, setVoProgress] = useState<VoiceOverProgress | null>(null);
  const [voError, setVoError] = useState<string | null>(null);
  const [voSynthesized, setVoSynthesized] = useState<SynthesizedVoiceOver | null>(null);
  const [musicBuffer, setMusicBuffer] = useState<AudioBuffer | null>(null);
  const mixedAudioBufferRef = useRef<AudioBuffer | null>(null);
  const voAbortRef = useRef<AbortController | null>(null);
  const dossierRef = useRef<HTMLDivElement | null>(null);

  const timeRef = useRef(0);
  const playingRef = useRef(false);
  const rafRef = useRef<number>(0);
  const lastFrameTsRef = useRef<number>(0);

  // Probe real WebCodecs H.264 / AAC support for this production's exact resolution
  useEffect(() => {
    let active = true;
    probeMp4ExportCapabilities(width, height, fps).then((caps) => {
      if (active) setExportCaps(caps);
    });
    return () => {
      active = false;
    };
  }, [width, height, fps]);

  const drawAtTime = useCallback((t: number) => {
    const renderer = rendererRef.current;
    const ctx = renderCtxRef.current;
    if (!renderer || !ctx) return;
    const clamped = Math.max(0, Math.min(duration, t));
    timeRef.current = clamped;
    setCurrentTime(clamped);
    let queue = frameQueueRef.current;
    if (!queue || queue.renderer !== renderer) {
      queue = { renderer, next: null, task: null };
      frameQueueRef.current = queue;
    }
    const currentQueue = queue;
    currentQueue.next = clamped;
    const drain = () => {
      if (currentQueue.task || rendererRef.current !== renderer) return;
      currentQueue.task = (async () => {
        while (currentQueue.next !== null && rendererRef.current === renderer) {
          const time = currentQueue.next;
          currentQueue.next = null;
          await renderer.renderFrame(time, ctx);
        }
      })().catch(error => {
        currentQueue.next = null;
        if (rendererRef.current !== renderer) return;
        playingRef.current = false;
        cancelAnimationFrame(rafRef.current);
        audioRef.current?.stop();
        setIsPlaying(false);
        setLoadError(error instanceof Error ? error.message : String(error));
      }).finally(() => {
        currentQueue.task = null;
        if (currentQueue.next !== null) drain();
      });
    };
    drain();
  }, [duration]);

  const captureCurrentThumbnail = useCallback(async (): Promise<string | null> => {
    const renderer = rendererRef.current;
    const canvas = canvasRef.current;
    if (!renderer) return null;
    await frameQueueRef.current?.task;
    if (rendererRef.current !== renderer) return null;

    const capture = document.createElement('canvas');
    capture.width = width;
    capture.height = height;
    const ctx = capture.getContext('2d');
    if (!ctx) return null;

    if (renderer.captureCanvas) {
      await renderer.captureCanvas(capture);
    } else if (canvas) {
      ctx.drawImage(canvas, 0, 0, width, height);
    }
    return capture.toDataURL('image/png');
  }, [width, height]);

  // Initialize production or upstream showcase renderer & audio deterministically
  useEffect(() => {
    let cancelled = false;
    let mountingRenderer: ProductionRenderer | null = null;
    setRuntimeWarnings([]);
    setIsLoading(true);
    setLoadError(null);
    setIsPlaying(false);
    playingRef.current = false;
    setCurrentTime(0);
    timeRef.current = 0;
    setThumbPreviewUrl(null);
    setExportError(null);
    setExportDoneMessage(null);
    setAudioReady(false);
    setMusicBuffer(null);
    setVoSynthesized(null);
    setVoProgress(null);
    setVoError(null);
    mixedAudioBufferRef.current = null;
    voAbortRef.current?.abort();
    voAbortRef.current = null;

    const audioPlayer = new StudioAudioPlayer();
    audioRef.current = audioPlayer;

    const mount = async () => {
      const host = stageHostRef.current;
      if (!host) return;
      host.innerHTML = '';

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      host.appendChild(canvas);
      canvasRef.current = canvas;

      try {
        let renderer: ProductionRenderer;
        if (isProduction && production) {
          renderer = await production.loadRenderer();
        } else if (showcase?.demoEntryUrl) {
          renderer = createUpstreamIframeRenderer(showcase.demoEntryUrl, width, height);
        } else {
          throw new Error('This showcase entry is cataloged for reference and does not have an adapted browser renderer yet.');
        }

        mountingRenderer = renderer;
        if (cancelled) {
          renderer.dispose();
          return;
        }

        const renderCtx: RenderContext = {
          canvas,
          ctx2d: renderer.adapterId === 'canvas2d' ? canvas.getContext('2d') : null,
          container: host,
          width,
          height,
          fps,
          duration,
          pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
          isExporting: false,
        };

        await renderer.initialize(renderCtx);
        if (cancelled) {
          renderer.dispose();
          return;
        }

        rendererRef.current = renderer;
        renderCtxRef.current = renderCtx;

        // Render opening frame immediately and reveal the stage without blocking on thumbnail encoding
        const startAt = isProduction ? 0.25 : 0.5;
        await renderer.renderFrame(startAt, renderCtx);
        timeRef.current = startAt;
        if (!cancelled) {
          setCurrentTime(startAt);
          setRuntimeWarnings(renderer.getDiagnostics?.() || []);
          setIsLoading(false);
        }

        // Capture lightweight side-panel thumbnail asynchronously after first paint
        window.setTimeout(async () => {
          if (cancelled || rendererRef.current !== renderer || playingRef.current) return;
          try {
            const thumbW = Math.min(width, 480);
            const thumbH = Math.max(1, Math.round((height / width) * thumbW));
            const capture = document.createElement('canvas');
            capture.width = thumbW;
            capture.height = thumbH;
            const c2d = capture.getContext('2d');
            if (!c2d) return;
            if (renderer.captureCanvas) {
              await renderer.captureCanvas(capture);
            } else if (canvasRef.current) {
              c2d.drawImage(canvasRef.current, 0, 0, thumbW, thumbH);
            }
            if (!cancelled) setThumbPreviewUrl(capture.toDataURL('image/jpeg', 0.85));
          } catch {
            // non-fatal
          }
        }, 60);

        // Load procedural soundtrack asynchronously without blocking visual readiness
        if (isProduction && production?.loadAudio) {
          const track = await production.loadAudio();
          if (!cancelled) {
            const rendered = await audioPlayer.load(track, duration, production.manifest.audio.sampleRate || 48000);
            if (!cancelled) {
              setMusicBuffer(rendered);
              mixedAudioBufferRef.current = rendered;
              setAudioReady(true);
            }
          }
        }
      } catch (err) {
        if (!cancelled) {
          mountingRenderer?.dispose();
          rendererRef.current = null;
          renderCtxRef.current = null;
          setLoadError(err instanceof Error ? err.message : 'Unable to initialize film renderer.');
          setIsLoading(false);
        }
      }
    };

    void mount();

    const onResize = () => {
      rendererRef.current?.resize(width, height);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelled = true;
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(rafRef.current);
      exportAbortRef.current?.abort();
      voAbortRef.current?.abort();
      try {
        (rendererRef.current || mountingRenderer)?.dispose();
      } catch {
        // ignore
      }
      rendererRef.current = null;
      renderCtxRef.current = null;
      frameQueueRef.current = null;
      audioPlayer.dispose();
      audioRef.current = null;
    };
  }, [isProduction, production, showcase, width, height, fps, duration, captureCurrentThumbnail]);

  // Auto-discover narration script for the active production or upstream showcase
  useEffect(() => {
    let active = true;
    const loadScript = async () => {
      const discovered = isProduction && production
        ? discoverProductionVoiceScript(production.subtitlesSrt, title, description)
        : await discoverShowcaseVoiceScript(showcase?.demoEntryUrl, duration, title, description);
      if (!active) return;
      setDiscoveredScript(discovered);
      setVoScriptText(formatCuesToScriptText(discovered.cues));
      setVoVoice(discovered.defaultVoice);
      setVoSpeed(discovered.defaultSpeed);
    };
    void loadScript();
    return () => {
      active = false;
    };
  }, [isProduction, production, showcase, duration, title, description]);

  // Re-mix soundtrack + active AI voice-over buffer whenever audio inputs change
  useEffect(() => {
    let cancelled = false;
    const activeVoice = voEnabled && voSynthesized ? voSynthesized : null;
    const updateMix = async () => {
      const mixed = await mixSoundtrackAndVoiceOver({
        musicBuffer,
        voiceBuffer: activeVoice?.buffer ?? null,
        voiceSpans: activeVoice?.spans,
        duration,
        duckMusic: voDuckMusic,
      });
      if (cancelled) return;
      mixedAudioBufferRef.current = mixed;
      audioRef.current?.loadBuffer(mixed);
      setAudioReady(Boolean(mixed));
      if (playingRef.current && mixed) {
        void audioRef.current?.play(timeRef.current);
      }
    };
    void updateMix();
    return () => {
      cancelled = true;
    };
  }, [musicBuffer, voSynthesized, voEnabled, voDuckMusic, duration]);

  // Deterministic playback loop anchored to elapsed wall clock (never frame-delta drift)
  const stopPlayback = useCallback(() => {
    playingRef.current = false;
    setIsPlaying(false);
    cancelAnimationFrame(rafRef.current);
    audioRef.current?.stop();
  }, []);

  const startPlayback = useCallback(() => {
    if (!rendererRef.current || isLoading || loadError) return;
    if (timeRef.current >= duration - 0.05) {
      timeRef.current = 0;
    }
    playingRef.current = true;
    setIsPlaying(true);
    lastFrameTsRef.current = performance.now();
    if (audioReady) {
      void audioRef.current?.play(timeRef.current);
    }

    const step = (now: number) => {
      if (!playingRef.current) return;
      const dt = (now - lastFrameTsRef.current) / 1000;
      if (dt < 0.95 / fps) { rafRef.current = requestAnimationFrame(step); return; }
      lastFrameTsRef.current = now;
      const nextTime = timeRef.current + dt;
      if (nextTime >= duration) {
        drawAtTime(duration);
        stopPlayback();
        return;
      }
      drawAtTime(nextTime);
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }, [audioReady, drawAtTime, duration, fps, isLoading, loadError, stopPlayback]);

  const togglePlay = useCallback(() => {
    if (playingRef.current) stopPlayback();
    else startPlayback();
  }, [startPlayback, stopPlayback]);

  const seekTo = useCallback(
    (targetTime: number) => {
      const clamped = Math.max(0, Math.min(duration, targetTime));
      drawAtTime(clamped);
      if (playingRef.current && audioReady) {
        void audioRef.current?.play(clamped);
      }
    },
    [audioReady, drawAtTime, duration],
  );

  const stepFrame = useCallback(
    (deltaFrames: number) => {
      stopPlayback();
      seekTo(timeRef.current + deltaFrames / fps);
    },
    [fps, seekTo, stopPlayback],
  );

  const restart = useCallback(() => {
    seekTo(0);
    if (!playingRef.current) startPlayback();
  }, [seekTo, startPlayback]);

  // Keyboard shortcuts for cinema screening (Space, ArrowLeft, ArrowRight, F)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        stepFrame(-1);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        stepFrame(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stepFrame, togglePlay]);

  useEffect(() => {
    audioRef.current?.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    audioRef.current?.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (!stageWrapRef.current) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void stageWrapRef.current.requestFullscreen();
    }
  };

  const handleDownloadThumbnail = async () => {
    let dataUrl: string | null;
    try { dataUrl = await captureCurrentThumbnail(); }
    catch (error) { setExportError(error instanceof Error ? error.message : String(error)); return; }
    if (!dataUrl) return;
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const slug = isProduction ? production!.manifest.id : showcase?.id ?? 'frame';
    triggerFileDownload(blob, `${slug}-thumbnail.png`);
  };

  const handleDownloadSrt = () => {
    if (!isProduction || !production?.subtitlesSrt) return;
    const blob = new Blob([production.subtitlesSrt], { type: 'text/plain;charset=utf-8' });
    triggerFileDownload(blob, `${production.manifest.id}.srt`);
  };

  const handleStartMp4Export = async () => {
    if (exportProgress && exportProgress.phase !== 'done') return;
    stopPlayback();
    setExportError(null);
    setExportDoneMessage(null);

    const controller = new AbortController();
    exportAbortRef.current = controller;
    const slug = isProduction ? production!.manifest.id : showcase?.id ?? 'cinema-studio';

    try {
      const result = await exportProductionToMp4({
        title,
        filename: `${slug}.mp4`,
        width,
        height,
        fps,
        duration,
        bitrate: isProduction ? production!.manifest.export.bitrate : 7_000_000,
        createRenderer: () => {
          if (isProduction && production) return production.loadRenderer();
          if (showcase?.demoEntryUrl) return createUpstreamIframeRenderer(showcase.demoEntryUrl, width, height);
          throw new Error('No exportable renderer available for this item.');
        },
        loadAudio: isProduction ? production!.loadAudio : null,
        preRenderedAudioBuffer: mixedAudioBufferRef.current,
        signal: controller.signal,
        onProgress: (p) => setExportProgress(p),
      });

      triggerFileDownload(result.blob, `${slug}.mp4`);
      setExportDoneMessage(
        `Exported ${slug}.mp4 (${(result.byteLength / (1024 * 1024)).toFixed(2)} MB · ${result.videoCodec}${
          result.audioIncluded ? ' + AAC' : ' · video only'
        })`,
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setExportError('MP4 export cancelled.');
      } else {
        setExportError(err instanceof Error ? err.message : 'MP4 export failed.');
      }
      setExportProgress(null);
    } finally {
      exportAbortRef.current = null;
    }
  };

  const handleCancelExport = () => {
    exportAbortRef.current?.abort();
  };

  const isGeneratingVoice = Boolean(voProgress && voProgress.phase !== 'done');

  const handleGenerateVoiceOver = async () => {
    if (isGeneratingVoice) return;
    setVoError(null);
    const controller = new AbortController();
    voAbortRef.current = controller;
    try {
      const cues = parseScriptTextToCues(voScriptText);
      const result = await synthesizeVoiceOverTrack({
        cues,
        duration,
        voice: voVoice,
        speed: voSpeed,
        signal: controller.signal,
        onProgress: (p) => setVoProgress(p),
      });
      setVoSynthesized(result);
      setVoEnabled(true);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setVoError('Voice-over generation cancelled.');
      } else {
        setVoError(err instanceof Error ? err.message : 'Failed to generate local AI voice-over.');
      }
      setVoProgress(null);
    } finally {
      voAbortRef.current = null;
    }
  };

  const handleCancelVoiceOver = () => {
    voAbortRef.current?.abort();
  };

  const handleClearVoiceOver = () => {
    setVoSynthesized(null);
    setVoProgress(null);
    setVoError(null);
  };

  const handleDownloadVoiceWav = () => {
    if (!voSynthesized) return;
    const slug = isProduction ? production!.manifest.id : showcase?.id ?? 'voiceover';
    const blob = audioBufferToWavBlob(voSynthesized.buffer);
    triggerFileDownload(blob, `${slug}-voiceover.wav`);
  };

  const handleOpenVoiceOverTab = () => {
    setActiveTab('voiceover');
    dossierRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activeSubtitle = useMemo(() => {
    if (!showSubtitles || subtitleCues.length === 0) return null;
    return subtitleCues.find((c) => currentTime >= c.start && currentTime <= c.end) ?? null;
  }, [currentTime, showSubtitles, subtitleCues]);

  const activeScene = useMemo(() => {
    return scenes.find((s) => currentTime >= s.start && currentTime < s.end) ?? scenes[scenes.length - 1] ?? null;
  }, [currentTime, scenes]);

  const isPortraitLike = height > width;
  const isExporting = Boolean(exportProgress && exportProgress.phase !== 'done');

  return (
    <div className="space-y-8 pb-16">
      {/* Top Breadcrumb & Primary Film Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div className="space-y-1.5 min-w-0">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA] hover:text-[#F4F4F0] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {isProduction ? 'Productions' : 'Original Showcase'}</span>
          </button>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F4F0] text-balance">
            {title}
          </h1>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A1A1AA]">
            <span>{subtitle}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{aspectRatio}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">
              {width}×{height} @ {fps}fps
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{formatDuration(duration)}</span>
            <span aria-hidden="true">·</span>
            <span>{rendererLabel}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isProduction && production?.manifest.seriesId && onOpenSeries && (
            <button
              onClick={() => onOpenSeries(production.manifest.seriesId!)}
              className="px-3.5 py-2 text-xs font-medium text-[#D4D4D8] bg-[#17171D] border border-white/[0.09] rounded-lg hover:bg-[#202028] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              View Series
            </button>
          )}
          <button
            onClick={handleDownloadThumbnail}
            disabled={isLoading || Boolean(loadError)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#D4D4D8] bg-[#17171D] border border-white/[0.09] rounded-lg hover:bg-[#202028] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Download PNG</span>
          </button>
          {isProduction && production?.subtitlesSrt && (
            <button
              onClick={handleDownloadSrt}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#D4D4D8] bg-[#17171D] border border-white/[0.09] rounded-lg hover:bg-[#202028] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Subtitles .srt</span>
            </button>
          )}
          <button
            onClick={handleOpenVoiceOverTab}
            disabled={isLoading || Boolean(loadError)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
              voSynthesized && voEnabled
                ? 'text-[#E5A93B] bg-[#E5A93B]/10 border-[#E5A93B]/40 hover:bg-[#E5A93B]/15'
                : 'text-[#D4D4D8] bg-[#17171D] border-white/[0.09] hover:bg-[#202028]'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            <span>{voSynthesized && voEnabled ? 'AI Voice-Over On' : 'AI Voice-Over'}</span>
          </button>
          <button
            onClick={isExporting ? handleCancelExport : handleStartMp4Export}
            disabled={isLoading || Boolean(loadError) || (exportCaps !== null && !exportCaps.h264Supported)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#09090B] bg-[#E5A93B] rounded-lg hover:bg-[#EEB850] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isExporting ? <Square className="w-3.5 h-3.5" /> : <Film className="w-3.5 h-3.5" />}
            <span>{isExporting ? 'Cancel Export' : 'Export MP4'}</span>
          </button>
        </div>
      </div>

      {!isProduction && runtimeWarnings.length > 0 && (
        <details className="rounded-lg border border-amber-500/30 p-3 text-xs text-amber-300">
          <summary>Original runtime diagnostics ({runtimeWarnings.length})</summary>
          {runtimeWarnings.map((warning) => <p key={warning} className="mt-1 break-all">{warning}</p>)}
        </details>
      )}
      {/* Main Screening Viewport & Transport Deck */}
      <div
        ref={stageWrapRef}
        className="rounded-xl bg-[#0D0D11] border border-white/[0.08] overflow-hidden"
      >
        {/* Aspect-Preserving Cinema Projection Frame */}
        <div className="relative flex items-center justify-center bg-[#050507] px-3 py-4 sm:px-6 sm:py-6 min-h-[340px]">
          <div
            className="relative w-full overflow-hidden rounded-lg bg-[#050507] shadow-2xl"
            style={{
              aspectRatio: `${width} / ${height}`,
              maxHeight: isFullscreen ? '82vh' : isPortraitLike ? '68vh' : '64vh',
              maxWidth: isPortraitLike ? `calc(${isFullscreen ? '82vh' : '68vh'} * ${width / height})` : '100%',
            }}
          >
            <div ref={stageHostRef} className="w-full h-full relative" />

            {isLoading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#09090B]/90 text-center p-6">
                <p className="text-sm font-medium text-[#F4F4F0]">Initializing deterministic renderer…</p>
                <p className="font-mono text-xs text-[#A1A1AA] mt-1.5">
                  {width}×{height} · {fps}fps · {styleName}
                </p>
              </div>
            )}

            {loadError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#09090B]/95 text-center p-6">
                <p className="text-sm font-medium text-[#F4F4F0]">Unable to play this production</p>
                <p className="text-xs text-[#A1A1AA] mt-2 max-w-md">{loadError}</p>
              </div>
            )}

            {/* Synchronized SRT Subtitles Overlay */}
            {activeSubtitle && !isLoading && !loadError && (
              <div className="pointer-events-none absolute inset-x-4 bottom-4 flex justify-center">
                <div className="bg-[#09090B]/82 border border-white/[0.1] px-4 py-2 rounded-md text-center max-w-[85%]">
                  <p className="text-xs sm:text-sm font-medium text-[#F4F4F0] whitespace-pre-line leading-snug">
                    {activeSubtitle.text}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Timeline Scrubber & Scene Markers */}
        <div className="px-4 sm:px-6 pt-3 pb-4 border-t border-white/[0.08] bg-[#111116] space-y-3">
          <div className="relative pt-1">
            <input
              type="range"
              aria-label="Production timeline scrubber"
              min={0}
              max={duration}
              step={1 / fps}
              value={currentTime}
              onChange={(e) => seekTo(Number(e.target.value))}
              className="w-full h-1.5 accent-[#E5A93B] bg-white/[0.12] rounded-lg cursor-pointer"
            />
            {scenes.length > 0 && (
              <div className="relative h-2 mt-1">
                {scenes.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    title={`${sc.title} (${formatDuration(sc.start)})`}
                    onClick={() => seekTo(sc.start)}
                    style={{ left: `${(sc.start / duration) * 100}%` }}
                    className="absolute top-0 w-1 h-2 bg-[#E5A93B]/60 hover:bg-[#E5A93B] rounded-full -translate-x-1/2 cursor-pointer"
                  />
                ))}
              </div>
            )}
          </div>

          {/* Primary Transport Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <button
                onClick={togglePlay}
                disabled={isLoading || Boolean(loadError)}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#E5A93B] text-[#09090B] hover:bg-[#EEB850] disabled:opacity-40 transition-colors cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
              </button>
              <button
                onClick={restart}
                disabled={isLoading || Boolean(loadError)}
                aria-label="Restart film"
                title="Restart"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#D4D4D8] hover:bg-white/[0.07] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={() => stepFrame(-1)}
                disabled={isLoading || Boolean(loadError)}
                aria-label="Previous frame"
                title="Step -1 frame (Left Arrow)"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#D4D4D8] hover:bg-white/[0.07] transition-colors cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                onClick={() => stepFrame(1)}
                disabled={isLoading || Boolean(loadError)}
                aria-label="Next frame"
                title="Step +1 frame (Right Arrow)"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#D4D4D8] hover:bg-white/[0.07] transition-colors cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>

              <div className="ml-2 font-mono text-xs text-[#F4F4F0] tabular-nums">
                <span>{formatTimecode(currentTime, fps)}</span>
                <span className="text-[#71717A] mx-1.5">/</span>
                <span className="text-[#A1A1AA]">{formatTimecode(duration, fps)}</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {activeScene && (
                <span className="hidden lg:inline text-xs text-[#A1A1AA] truncate max-w-[260px]">
                  {activeScene.title}
                </span>
              )}

              {audioReady && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setMuted((m) => !m)}
                    aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#D4D4D8] hover:bg-white/[0.07] transition-colors cursor-pointer"
                  >
                    {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <input
                    type="range"
                    aria-label="Audio volume"
                    min={0}
                    max={1}
                    step={0.05}
                    value={muted ? 0 : volume}
                    onChange={(e) => {
                      setVolume(Number(e.target.value));
                      if (muted) setMuted(false);
                    }}
                    className="w-20 h-1 accent-[#E5A93B] bg-white/[0.14] rounded cursor-pointer"
                  />
                </div>
              )}

              {subtitleCues.length > 0 && (
                <button
                  onClick={() => setShowSubtitles((s) => !s)}
                  aria-label="Toggle subtitles"
                  title="Toggle Subtitles"
                  className={`inline-flex items-center justify-center w-9 h-9 rounded-lg transition-colors cursor-pointer ${
                    showSubtitles
                      ? 'text-[#E5A93B] bg-[#E5A93B]/10'
                      : 'text-[#A1A1AA] hover:bg-white/[0.07]'
                  }`}
                >
                  <Captions className="w-4 h-4" />
                </button>
              )}

              <button
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#D4D4D8] hover:bg-white/[0.07] transition-colors cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Real-Time MP4 Export Progress & Honest Capability Status */}
          {(exportProgress || exportError || exportDoneMessage || (exportCaps && !exportCaps.h264Supported)) && (
            <div className="pt-2 border-t border-white/[0.06] space-y-2">
              {exportProgress && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#F4F4F0]">{exportProgress.message}</span>
                    <span className="font-mono text-[#E5A93B]">
                      {exportProgress.percent}%
                      {exportProgress.etaSeconds !== null ? ` · ETA ${Math.ceil(exportProgress.etaSeconds)}s` : ''}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-white/[0.08] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#E5A93B] transition-all duration-150"
                      style={{ width: `${exportProgress.percent}%` }}
                    />
                  </div>
                </div>
              )}
              {exportDoneMessage && <p className="text-xs text-[#E5A93B]">{exportDoneMessage}</p>}
              {exportError && <p className="text-xs text-rose-400">{exportError}</p>}
              {exportCaps && !exportCaps.h264Supported && (
                <p className="text-xs text-amber-300">{exportCaps.reason}</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Scene Navigation Strip */}
      {scenes.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-sm font-semibold text-[#F4F4F0]">Scenes</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {scenes.map((scene) => {
              const isCurrent = currentTime >= scene.start && currentTime < scene.end;
              return (
                <button
                  key={scene.id}
                  onClick={() => seekTo(scene.start)}
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[#1A1814] border-[#E5A93B]/60'
                      : 'bg-[#121216] border-white/[0.07] hover:border-white/[0.16]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#A1A1AA]">
                    <span>
                      {formatDuration(scene.start)} – {formatDuration(scene.end)}
                    </span>
                    {isCurrent && <span className="text-[#E5A93B]">Active</span>}
                  </div>
                  <p className="text-sm font-semibold text-[#F4F4F0] mt-1.5">{scene.title}</p>
                  <p className="text-xs text-[#A1A1AA] mt-1 line-clamp-2 leading-relaxed">{scene.summary}</p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Production Dossier & Technical Metadata Tabs */}
      <div ref={dossierRef} className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2">
        <div className="lg:col-span-8 space-y-5">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#121216] border border-white/[0.07] rounded-lg w-fit">
            {isProduction && (
              <>
                <button
                  onClick={() => setActiveTab('treatment')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'treatment' ? 'bg-[#22222A] text-[#F4F4F0]' : 'text-[#A1A1AA] hover:text-[#F4F4F0]'
                  }`}
                >
                  Director Treatment
                </button>
                <button
                  onClick={() => setActiveTab('review')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'review' ? 'bg-[#22222A] text-[#F4F4F0]' : 'text-[#A1A1AA] hover:text-[#F4F4F0]'
                  }`}
                >
                  Production Review
                </button>
                <button
                  onClick={() => setActiveTab('metadata')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'metadata' ? 'bg-[#22222A] text-[#F4F4F0]' : 'text-[#A1A1AA] hover:text-[#F4F4F0]'
                  }`}
                >
                  Publication Metadata
                </button>
              </>
            )}
            <button
              onClick={() => setActiveTab('voiceover')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'voiceover'
                  ? 'bg-[#22222A] text-[#F4F4F0]'
                  : voSynthesized && voEnabled
                    ? 'text-[#E5A93B] hover:text-[#F4F4F0]'
                    : 'text-[#A1A1AA] hover:text-[#F4F4F0]'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>AI Voice-Over</span>
            </button>
            <button
              onClick={() => setActiveTab('technical')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'technical' ? 'bg-[#22222A] text-[#F4F4F0]' : 'text-[#A1A1AA] hover:text-[#F4F4F0]'
              }`}
            >
              Technical Details
            </button>
          </div>

          <div className="rounded-xl bg-[#121216] border border-white/[0.07] p-6">
            {activeTab === 'voiceover' && (
              <VoiceOverPanel
                scriptText={voScriptText}
                onScriptChange={setVoScriptText}
                scriptSourceLabel={discoveredScript?.sourceLabel ?? 'Loading script…'}
                onResetScript={() => {
                  if (!discoveredScript) return;
                  setVoScriptText(formatCuesToScriptText(discoveredScript.cues));
                  setVoVoice(discoveredScript.defaultVoice);
                  setVoSpeed(discoveredScript.defaultSpeed);
                }}
                voice={voVoice}
                onVoiceChange={setVoVoice}
                speed={voSpeed}
                onSpeedChange={setVoSpeed}
                hasMusicBed={Boolean(musicBuffer)}
                duckMusic={voDuckMusic}
                onDuckMusicChange={setVoDuckMusic}
                voiceEnabled={voEnabled}
                onVoiceEnabledChange={setVoEnabled}
                isGenerating={isGeneratingVoice}
                progress={voProgress}
                error={voError}
                synthesized={voSynthesized}
                onGenerate={handleGenerateVoiceOver}
                onCancel={handleCancelVoiceOver}
                onClear={handleClearVoiceOver}
                onDownloadWav={handleDownloadVoiceWav}
                onSeekTo={(sec) => {
                  seekTo(sec);
                  if (!playingRef.current) startPlayback();
                }}
              />
            )}
            {activeTab === 'treatment' && isProduction && <MarkdownView content={production!.treatment} />}
            {activeTab === 'review' && isProduction && <MarkdownView content={production!.review} />}

            {activeTab === 'metadata' && isProduction && production?.metadata && (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#A1A1AA]">Publish Title</p>
                    <h3 className="font-display text-lg font-semibold text-[#F4F4F0] mt-1">
                      {production.metadata.publishTitle}
                    </h3>
                  </div>
                  <button
                    onClick={() => {
                      const text = `${production.metadata!.publishTitle}\n\n${production.metadata!.longDescription}\n\nChapters:\n${production
                        .metadata!.chapters.map((c) => `${c.time} ${c.title}`)
                        .join('\n')}`;
                      void navigator.clipboard?.writeText(text);
                      setCopiedMeta(true);
                      window.setTimeout(() => setCopiedMeta(false), 2000);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#D4D4D8] bg-[#1B1B22] border border-white/[0.08] rounded-md hover:bg-[#23232C] cursor-pointer"
                  >
                    {copiedMeta ? <Check className="w-3.5 h-3.5 text-[#E5A93B]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedMeta ? 'Copied' : 'Copy Copyblock'}</span>
                  </button>
                </div>
                <div>
                  <p className="text-xs text-[#A1A1AA]">Synopsis</p>
                  <p className="text-sm text-[#D4D4D8] leading-relaxed mt-1">{production.metadata.longDescription}</p>
                </div>
                <div>
                  <p className="text-xs text-[#A1A1AA]">Tags</p>
                  <p className="text-xs text-[#D4D4D8] mt-1">{production.metadata.tags.join(' · ')}</p>
                </div>
                <div>
                  <p className="text-xs text-[#A1A1AA] mb-2">Chapters</p>
                  <div className="space-y-1.5 font-mono text-xs text-[#D4D4D8]">
                    {production.metadata.chapters.map((ch) => (
                      <div key={ch.time} className="flex gap-4">
                        <span className="text-[#E5A93B]">{ch.time}</span>
                        <span className="font-sans">{ch.title}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'technical' && (
              <div className="space-y-5">
                <p className="text-sm text-[#D4D4D8] leading-relaxed">{description}</p>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-xs pt-2 border-t border-white/[0.07]">
                  <div>
                    <dt className="text-[#A1A1AA]">Style</dt>
                    <dd className="text-[#F4F4F0] font-medium mt-0.5">{styleName}</dd>
                  </div>
                  <div>
                    <dt className="text-[#A1A1AA]">Rendering Adapter</dt>
                    <dd className="text-[#F4F4F0] font-medium mt-0.5">{rendererLabel}</dd>
                  </div>
                  <div>
                    <dt className="text-[#A1A1AA]">Native Canvas</dt>
                    <dd className="font-mono text-[#F4F4F0] mt-0.5">
                      {width} × {height} ({aspectRatio}) @ {fps} fps
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#A1A1AA]">WebCodecs Export Status</dt>
                    <dd className="text-[#F4F4F0] mt-0.5">
                      {exportCaps?.h264Supported
                        ? `Ready (${exportCaps.selectedVideoCodec}${exportCaps.aacSupported ? ' + AAC' : ', video only'})`
                        : exportCaps?.reason || 'Probing browser encoder…'}
                    </dd>
                  </div>
                  {isProduction ? (
                    <>
                      <div>
                        <dt className="text-[#A1A1AA]">Audio Synthesis</dt>
                        <dd className="text-[#D4D4D8] mt-0.5">{production!.manifest.audio.description}</dd>
                      </div>
                      <div>
                        <dt className="text-[#A1A1AA]">License & Attribution</dt>
                        <dd className="text-[#D4D4D8] mt-0.5">
                          {production!.manifest.licensing.code} · {production!.manifest.licensing.attribution}
                        </dd>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <dt className="text-[#A1A1AA]">Upstream Attribution</dt>
                        <dd className="text-[#D4D4D8] mt-0.5">{showcase?.attribution}</dd>
                      </div>
                      <div>
                        <dt className="text-[#A1A1AA]">Licensing</dt>
                        <dd className="text-[#D4D4D8] mt-0.5">{showcase?.license}</dd>
                      </div>
                      {showcase?.notes && (
                        <div className="sm:col-span-2">
                          <dt className="text-[#A1A1AA]">Browser Adaptation Notes</dt>
                          <dd className="text-[#D4D4D8] mt-0.5 leading-relaxed">{showcase.notes}</dd>
                        </div>
                      )}
                      {showcase?.sourceReference && (
                        <div className="sm:col-span-2">
                          <dt className="text-[#A1A1AA]">Original Upstream Source</dt>
                          <dd className="mt-1">
                            <a
                              href={showcase.sourceReference}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-[#E5A93B] hover:underline"
                            >
                              <span>{showcase.sourceReference}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </dd>
                        </div>
                      )}
                    </>
                  )}
                </dl>
              </div>
            )}
          </div>
        </div>

        {/* Side Column: Iconic Thumbnail Preview & Package Provenance */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-xl bg-[#121216] border border-white/[0.07] p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-[#F4F4F0]">Thumbnail Frame</h3>
              <span className="font-mono text-[11px] text-[#A1A1AA]">
                {isProduction ? `${production!.manifest.thumbnailTime.toFixed(1)}s` : 'Key Frame'}
              </span>
            </div>
            <div
              className="w-full overflow-hidden rounded-lg bg-[#09090B] border border-white/[0.06] flex items-center justify-center"
              style={{ aspectRatio: `${width} / ${height}`, maxHeight: '260px' }}
            >
              {thumbPreviewUrl ? (
                <img
                  src={thumbPreviewUrl}
                  alt={`Thumbnail preview of ${title}`}
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="text-xs text-[#71717A]">Capturing key frame…</span>
              )}
            </div>
            <button
              onClick={handleDownloadThumbnail}
              disabled={isLoading || Boolean(loadError)}
              className="w-full py-2 px-4 text-xs font-medium text-[#F4F4F0] bg-[#1B1B22] border border-white/[0.09] rounded-lg hover:bg-[#24242E] disabled:opacity-40 transition-colors cursor-pointer"
            >
              Download Current Frame as PNG
            </button>
          </div>

          <div className="rounded-xl bg-[#121216] border border-white/[0.07] p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#F4F4F0]">Deterministic Pipeline</h3>
            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              Live playback, timeline scrubbing, frame stepping, thumbnail capture, and WebCodecs MP4 export all invoke the same pure{' '}
              <code className="font-mono text-[#E5A93B]">renderFrame(t)</code> implementation directly inside your browser.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
