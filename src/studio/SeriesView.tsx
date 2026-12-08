import { Play } from 'lucide-react';
import { studioRegistry } from '../registry/studioRegistry';
import { formatDuration } from '../renderer/math';
import { ProductionThumbnail } from '../components/ProductionThumbnail';
import { MarkdownView } from '../components/MarkdownView';
import type { StudioRoute } from './router';

interface SeriesViewProps {
  seriesId?: string;
  onNavigate: (route: StudioRoute) => void;
}

export function SeriesView({ seriesId, onNavigate }: SeriesViewProps) {
  const { series } = studioRegistry;
  const activeSeries = seriesId ? studioRegistry.getSeriesById(seriesId) ?? series[0] : series[0];

  if (!activeSeries) {
    return (
      <div className="p-10 text-center text-sm text-[#A1A1AA]">
        No film series discovered in <code className="font-mono">series/*/series.json</code>.
      </div>
    );
  }

  const m = activeSeries.manifest;

  return (
    <div className="space-y-10 pb-16">
      <header className="space-y-3 border-b border-white/[0.08] pb-6">
        <p className="font-mono text-xs text-[#E5A93B]">
          Series Bible · {m.styleName} · {m.aspectRatio}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F4F0]">
          {m.title}
        </h1>
        <p className="font-editorial text-lg text-[#D4D4D8]">{m.tagline}</p>
        <p className="text-sm text-[#A1A1AA] max-w-[70ch] leading-relaxed">{m.description}</p>
      </header>

      {/* Series Selector Tabs if multiple series exist */}
      {series.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {series.map((s) => (
            <button
              key={s.manifest.id}
              onClick={() => onNavigate({ view: 'series', seriesId: s.manifest.id })}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                s.manifest.id === m.id
                  ? 'bg-[#E5A93B] text-[#09090B]'
                  : 'bg-[#121216] text-[#A1A1AA] border border-white/[0.08]'
              }`}
            >
              {s.manifest.title}
            </button>
          ))}
        </div>
      )}

      {/* Episodes Shelf */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-[#F4F4F0]">
            Episodes ({activeSeries.episodes.length})
          </h2>
          <span className="font-mono text-xs text-[#A1A1AA]">
            Auto-linked via seriesId: &quot;{m.id}&quot;
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {activeSeries.episodes.map((ep) => (
            <button
              key={ep.manifest.id}
              type="button"
              onClick={() => onNavigate({ view: 'player', kind: 'production', id: ep.manifest.id })}
              className="group text-left rounded-xl overflow-hidden bg-[#121216] border border-white/[0.08] hover:border-white/[0.2] transition-colors cursor-pointer"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-[#09090B]">
                <ProductionThumbnail
                  entry={ep}
                  maxWidth={720}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/80 via-transparent to-transparent" />
                <div className="absolute bottom-3 inset-x-4 flex items-center justify-between">
                  <span className="font-mono text-xs text-[#E5A93B]">
                    Episode {String(ep.manifest.episodeNumber ?? 1).padStart(2, '0')} · {formatDuration(ep.manifest.duration)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#E5A93B] text-[#09090B] text-xs font-semibold">
                    <Play className="w-3 h-3 fill-current" />
                    Watch
                  </span>
                </div>
              </div>
              <div className="p-5 space-y-1.5">
                <h3 className="font-editorial text-xl font-semibold text-[#F4F4F0] group-hover:text-[#E5A93B] transition-colors">
                  {ep.manifest.title}
                </h3>
                <p className="text-xs text-[#A1A1AA] leading-relaxed">{ep.manifest.description}</p>
                <p className="font-mono text-[11px] text-[#71717A] pt-1">
                  {ep.manifest.code} · {ep.manifest.width}×{ep.manifest.height} · {ep.manifest.rendererId}
                </p>
              </div>
            </button>
          ))}

          {/* Episodic Extension Guide Card */}
          <div className="rounded-xl bg-[#111115] border border-dashed border-white/[0.14] p-6 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <p className="font-mono text-xs text-[#E5A93B]">Next Episode · Automatic Discovery</p>
              <h3 className="font-display text-lg font-semibold text-[#F4F4F0]">
                Adding Episode {String(activeSeries.episodes.length + 1).padStart(2, '0')} via ChatGPT + GitHub
              </h3>
              <p className="text-xs text-[#A1A1AA] leading-relaxed">
                Commit a new self-contained folder under <code className="font-mono text-[#D4D4D8]">productions/&lt;city&gt;-in-paper/</code> with{' '}
                <code className="font-mono text-[#E5A93B]">&quot;seriesId&quot;: &quot;{m.id}&quot;</code> and{' '}
                <code className="font-mono text-[#E5A93B]">&quot;episodeNumber&quot;: {activeSeries.episodes.length + 1}</code>. No application code edits are required.
              </p>
            </div>
            <button
              onClick={() => onNavigate({ view: 'skills', docId: 'agents' })}
              className="text-xs font-medium text-[#E5A93B] hover:underline self-start cursor-pointer"
            >
              Read AGENTS.md episodic workflow
            </button>
          </div>
        </div>
      </section>

      {/* Series Identity & Director Bible */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2">
        <div className="lg:col-span-7 rounded-xl bg-[#121216] border border-white/[0.08] p-6">
          <MarkdownView content={activeSeries.directorNotes} />
        </div>

        <aside className="lg:col-span-5 space-y-5">
          <div className="rounded-xl bg-[#121216] border border-white/[0.08] p-6 space-y-4">
            <h3 className="font-display text-sm font-semibold text-[#F4F4F0]">Series Identity Tokens</h3>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Accent', hex: m.identity.accentColor },
                { label: 'Paper', hex: m.identity.paperTone },
                { label: 'Ink', hex: m.identity.inkTone },
              ].map((t) => (
                <div key={t.label} className="space-y-1.5">
                  <div
                    className="h-9 rounded-md border border-white/[0.1]"
                    style={{ backgroundColor: t.hex }}
                  />
                  <p className="text-xs text-[#F4F4F0]">{t.label}</p>
                  <p className="font-mono text-[11px] text-[#A1A1AA]">{t.hex}</p>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-white/[0.08] space-y-2 text-xs">
              <p className="text-[#A1A1AA]">
                Thumbnail Rule: <span className="text-[#D4D4D8]">{m.thumbnailGuidelines.composition}</span>
              </p>
              <p className="text-[#A1A1AA]">
                Title Pattern: <code className="font-mono text-[#E5A93B]">{m.publicationTemplate.titlePattern}</code>
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#121216] border border-white/[0.08] p-6 space-y-3">
            <h3 className="font-display text-sm font-semibold text-[#F4F4F0]">Standard Narrative Format</h3>
            <ol className="list-decimal pl-5 space-y-2 text-xs text-[#D4D4D8] leading-relaxed">
              {m.narrativeFormat.map((beat, idx) => (
                <li key={idx}>{beat}</li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}
