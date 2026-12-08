import { Download, Mic, RotateCcw, Square, Trash2, Volume2 } from 'lucide-react';
import {
  KOKORO_VOICES,
  type KokoroVoiceId,
  type SynthesizedVoiceOver,
  type VoiceOverProgress,
} from '../audio/voiceOverEngine';
import { formatDuration } from '../renderer/math';

interface VoiceOverPanelProps {
  scriptText: string;
  onScriptChange: (next: string) => void;
  scriptSourceLabel: string;
  onResetScript: () => void;
  voice: KokoroVoiceId;
  onVoiceChange: (voice: KokoroVoiceId) => void;
  speed: number;
  onSpeedChange: (speed: number) => void;
  hasMusicBed: boolean;
  duckMusic: boolean;
  onDuckMusicChange: (duck: boolean) => void;
  voiceEnabled: boolean;
  onVoiceEnabledChange: (enabled: boolean) => void;
  isGenerating: boolean;
  progress: VoiceOverProgress | null;
  error: string | null;
  synthesized: SynthesizedVoiceOver | null;
  onGenerate: () => void;
  onCancel: () => void;
  onClear: () => void;
  onDownloadWav: () => void;
  onSeekTo: (seconds: number) => void;
}

export function VoiceOverPanel({
  scriptText,
  onScriptChange,
  scriptSourceLabel,
  onResetScript,
  voice,
  onVoiceChange,
  speed,
  onSpeedChange,
  hasMusicBed,
  duckMusic,
  onDuckMusicChange,
  voiceEnabled,
  onVoiceEnabledChange,
  isGenerating,
  progress,
  error,
  synthesized,
  onGenerate,
  onCancel,
  onClear,
  onDownloadWav,
  onSeekTo,
}: VoiceOverPanelProps) {
  const lineCount = scriptText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-[#F4F4F0]">
            Local Browser AI Voice-Over (Kokoro-82M)
          </h3>
          <p className="text-xs text-[#A1A1AA] mt-1 leading-relaxed">
            Runs 100% locally in your browser via WebGPU or WASM (no API key or backend; works on GitHub Pages).
            Generated narration syncs to playback and exports directly as 48 kHz AAC audio inside MP4.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetScript}
          disabled={isGenerating}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#D4D4D8] bg-[#1B1B22] border border-white/[0.08] rounded-md hover:bg-[#23232C] disabled:opacity-40 cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Script</span>
        </button>
      </div>

      {/* Voice, Speed, and Mix Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-3 border-t border-white/[0.07]">
        <div className="sm:col-span-6 space-y-1.5">
          <label htmlFor="vo-voice-select" className="block text-xs text-[#A1A1AA]">
            Narrator Voice
          </label>
          <select
            id="vo-voice-select"
            value={voice}
            onChange={(e) => onVoiceChange(e.target.value as KokoroVoiceId)}
            disabled={isGenerating}
            className="w-full px-3 py-2 text-xs text-[#F4F4F0] bg-[#18181F] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#E5A93B]/60 disabled:opacity-50"
          >
            {KOKORO_VOICES.map((v) => (
              <option key={v.id} value={v.id} className="bg-[#18181F] text-[#F4F4F0]">
                {v.label} — {v.character}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="vo-speed-range" className="text-[#A1A1AA]">
              Speed
            </label>
            <span className="font-mono text-[#F4F4F0]">{speed.toFixed(2)}×</span>
          </div>
          <input
            id="vo-speed-range"
            type="range"
            min={0.8}
            max={1.3}
            step={0.05}
            value={speed}
            onChange={(e) => onSpeedChange(Number(e.target.value))}
            disabled={isGenerating}
            className="w-full h-1.5 mt-2 accent-[#E5A93B] bg-white/[0.14] rounded cursor-pointer"
          />
        </div>

        <div className="sm:col-span-3 flex flex-col justify-end">
          {hasMusicBed ? (
            <label className="inline-flex items-center gap-2 text-xs text-[#D4D4D8] cursor-pointer py-2">
              <input
                type="checkbox"
                checked={duckMusic}
                onChange={(e) => onDuckMusicChange(e.target.checked)}
                className="accent-[#E5A93B] rounded cursor-pointer"
              />
              <span>Auto-duck music</span>
            </label>
          ) : (
            <div className="text-xs text-[#71717A] py-2 font-mono">
              48 kHz · Stereo AAC
            </div>
          )}
        </div>
      </div>

      {/* Editable Script Box */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <label htmlFor="vo-script-input" className="text-[#A1A1AA]">
            Narration Script <span className="text-[#71717A]">· {scriptSourceLabel}</span>
          </label>
          <span className="font-mono text-[11px] text-[#71717A]">
            {lineCount} {lineCount === 1 ? 'line' : 'lines'} · optional [MM:SS] prefix
          </span>
        </div>
        <textarea
          id="vo-script-input"
          rows={7}
          value={scriptText}
          onChange={(e) => onScriptChange(e.target.value)}
          disabled={isGenerating}
          placeholder="[00:01] Write one narration line per row..."
          className="w-full px-3.5 py-2.5 text-xs font-mono text-[#F4F4F0] bg-[#0C0C10] border border-white/[0.09] rounded-lg leading-relaxed focus:outline-none focus:border-[#E5A93B]/60 resize-y disabled:opacity-50"
        />
      </div>

      {/* Primary Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={isGenerating ? onCancel : onGenerate}
            disabled={!isGenerating && lineCount === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#09090B] bg-[#E5A93B] rounded-lg hover:bg-[#EEB850] disabled:opacity-40 transition-colors cursor-pointer"
          >
            {isGenerating ? <Square className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            <span>
              {isGenerating
                ? 'Cancel Generation'
                : synthesized
                  ? 'Regenerate Voice-Over'
                  : 'Generate AI Voice-Over'}
            </span>
          </button>

          {synthesized && !isGenerating && (
            <>
              <button
                type="button"
                onClick={onDownloadWav}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#D4D4D8] bg-[#1B1B22] border border-white/[0.08] rounded-lg hover:bg-[#23232C] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download WAV</span>
              </button>
              <button
                type="button"
                onClick={onClear}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#A1A1AA] hover:text-rose-300 bg-[#1B1B22] border border-white/[0.08] rounded-lg hover:bg-[#23232C] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </>
          )}
        </div>

        {synthesized && (
          <label className="inline-flex items-center gap-2 text-xs text-[#F4F4F0] cursor-pointer">
            <input
              type="checkbox"
              checked={voiceEnabled}
              onChange={(e) => onVoiceEnabledChange(e.target.checked)}
              className="accent-[#E5A93B] rounded cursor-pointer"
            />
            <Volume2 className="w-3.5 h-3.5 text-[#E5A93B]" />
            <span>Active in Playback & MP4 Export</span>
          </label>
        )}
      </div>

      {/* Live Progress / Error Feedback */}
      {(progress || error) && (
        <div className="space-y-2 pt-2 border-t border-white/[0.06]">
          {progress && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#F4F4F0]">{progress.message}</span>
                <span className="font-mono text-[#E5A93B]">{progress.percent}%</span>
              </div>
              <div className="w-full h-1.5 bg-white/[0.08] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#E5A93B] transition-all duration-150"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
            </div>
          )}
          {error && <p className="text-xs text-rose-400">{error}</p>}
        </div>
      )}

      {/* Rendered Cue Timeline Preview */}
      {synthesized && synthesized.spans.length > 0 && (
        <div className="space-y-2 pt-3 border-t border-white/[0.07]">
          <p className="text-xs text-[#A1A1AA]">
            Synced Narration Cues <span className="text-[#71717A]">(click any line to jump in timeline)</span>
          </p>
          <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
            {synthesized.spans.map((span) => (
              <button
                key={span.id}
                type="button"
                onClick={() => onSeekTo(span.start)}
                className="w-full text-left flex items-baseline gap-3 px-2.5 py-1.5 rounded-md hover:bg-white/[0.05] transition-colors cursor-pointer"
              >
                <span className="font-mono text-[11px] text-[#E5A93B] shrink-0">
                  {formatDuration(span.start)} – {formatDuration(span.end)}
                </span>
                <span className="text-xs text-[#D4D4D8] truncate">{span.text}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
