import { useMemo, useState } from 'react';
import { ExternalLink, Play, Search } from 'lucide-react';
import { studioRegistry } from '../registry/studioRegistry';
import { formatDuration, resolveAssetUrl } from '../renderer/math';
import type { ShowcaseExample } from '../renderer/types';
import type { StudioRoute } from './router';

interface ShowcaseViewProps {
  onNavigate: (route: StudioRoute) => void;
}

type StatusFilter =
  | 'all'
  | 'browser-adapted'
  | 'requires-future-adaptation'
  | 'reference-only'
  | 'licensing-restricted';

const STATUS_LABELS: Record<ShowcaseExample['status'], string> = {
  'browser-adapted': 'Browser-Adapted (Playable)',
  'requires-future-adaptation': 'Cataloged · Future Adaptation',
  'reference-only': 'Python/FFmpeg Reference',
  'licensing-restricted': 'Excluded · Licensing Restriction',
};

export function ShowcaseView({ onNavigate }: ShowcaseViewProps) {
  const { showcaseExamples, showcaseCounts, commitSha, repository } = studioRegistry.upstream;
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('browser-adapted');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [query, setQuery] = useState('');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(showcaseExamples.map((e) => e.category))).sort();
    return ['All', ...unique];
  }, [showcaseExamples]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return showcaseExamples.filter((ex) => {
      if (statusFilter !== 'all' && ex.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && ex.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        ex.title.toLowerCase().includes(q) ||
        ex.styleName.toLowerCase().includes(q) ||
        ex.category.toLowerCase().includes(q) ||
        ex.renderingTechnique.toLowerCase().includes(q) ||
        ex.description.toLowerCase().includes(q)
      );
    });
  }, [showcaseExamples, statusFilter, categoryFilter, query]);

  return (
    <div className="space-y-8 pb-16">
      <header className="space-y-3 border-b border-white/[0.08] pb-6">
        <p className="font-mono text-xs text-[#E5A93B]">
          Upstream Provenance · lemomo-ai/lemo-opuscar @ {commitSha.slice(0, 8)}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F4F0]">
          Original Lemo-Opuscar Showcase
        </h1>
        <p className="text-sm text-[#A1A1AA] max-w-[70ch] leading-relaxed">
          All {showcaseCounts.total} upstream example productions are cataloged honestly by runtime status. {showcaseCounts.browserAdapted} curated MIT-licensed examples spanning Canvas 2D, SVG, WebGL/GLSL, and Three.js 3D are bundled locally for instant playback and WebCodecs H.264 MP4 export; {showcaseCounts.requiresFutureAdaptation} additional MIT examples remain cataloged with upstream provenance and posters for compact GitHub sync, and {showcaseCounts.licensingRestricted} entry remains excluded due to upstream third-party licensing restrictions.
        </p>
      </header>

      {/* Interactive Status Filter Bar & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#121216] border border-white/[0.08] rounded-lg w-fit">
          {(
            [
              ['browser-adapted', `Playable & MP4 (${showcaseCounts.browserAdapted})`, showcaseCounts.browserAdapted],
              ['all', `All (${showcaseCounts.total})`, showcaseCounts.total],
              ['requires-future-adaptation', `Future Adaptation (${showcaseCounts.requiresFutureAdaptation})`, showcaseCounts.requiresFutureAdaptation],
              ['reference-only', `Python Ref (${showcaseCounts.referenceOnly})`, showcaseCounts.referenceOnly],
              ['licensing-restricted', `Restricted (${showcaseCounts.licensingRestricted})`, showcaseCounts.licensingRestricted],
            ] as Array<[StatusFilter, string, number]>
          )
            .filter(([val, , count]) => val === 'all' || val === 'browser-adapted' || count > 0)
            .map(([val, label]) => (
            <button
              key={val}
              onClick={() => setStatusFilter(val)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === val
                  ? 'bg-[#E5A93B] text-[#09090B]'
                  : 'text-[#A1A1AA] hover:text-[#F4F4F0]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter examples or techniques…"
              className="pl-8 pr-3 py-1.5 text-xs bg-[#121216] border border-white/[0.09] rounded-lg text-[#F4F4F0] placeholder:text-[#71717A] focus:outline-none focus:border-[#E5A93B] w-60"
            />
          </div>
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-[#121216] border border-white/[0.09] rounded-lg text-[#F4F4F0] focus:outline-none focus:border-[#E5A93B]"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat} className="bg-[#121216]">
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl bg-[#121216] border border-white/[0.08] p-12 text-center">
          <p className="text-sm text-[#D4D4D8]">No showcase examples match the current filter.</p>
          <button
            onClick={() => {
              setStatusFilter('all');
              setCategoryFilter('All');
              setQuery('');
            }}
            className="mt-3 text-xs font-medium text-[#E5A93B] hover:underline cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtered.map((item) => {
            const isPlayable = item.status === 'browser-adapted' && Boolean(item.demoEntryUrl);
            const isRestricted = item.status === 'licensing-restricted';

            return (
              <article
                key={item.id}
                className="rounded-xl overflow-hidden bg-[#121216] border border-white/[0.08] flex flex-col justify-between"
              >
                <div>
                  {/* Poster / Restricted Notice */}
                  <div className="relative aspect-video w-full overflow-hidden bg-[#09090B]">
                    {item.poster && !isRestricted ? (
                      <img
                        src={resolveAssetUrl(item.poster)}
                        alt={`${item.title} (${item.styleName})`}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#14141A]">
                        <p className="font-mono text-xs text-rose-400">Media Excluded per Upstream License</p>
                        <p className="text-xs text-[#A1A1AA] mt-1.5 max-w-xs">
                          Contains third-party character or trademark rights (LicenseRef-Clawd / ThirdPartyMarks).
                        </p>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/80 via-transparent to-transparent pointer-events-none" />
                    <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between text-[11px] font-mono text-[#F4F4F0]">
                      <span>#{String(item.number).padStart(2, '0')}</span>
                      <span>
                        {item.aspectRatio} · {formatDuration(item.duration)}
                      </span>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-4 space-y-2">
                    <h2 className="font-editorial text-lg font-semibold text-[#F4F4F0] leading-snug">
                      {item.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#A1A1AA]">
                      <span className="text-[#D4D4D8] font-medium">{item.styleName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.renderingTechnique}</span>
                    </div>
                    <p className="text-xs text-[#A1A1AA] leading-relaxed line-clamp-3">
                      {item.description}
                    </p>
                    <p className="text-[11px] text-[#71717A] pt-1">
                      Status:{' '}
                      <span className={isPlayable ? 'text-[#E5A93B] font-medium' : 'text-[#A1A1AA]'}>
                        {STATUS_LABELS[item.status]}
                      </span>
                      {' · '}Skill: <span className="font-mono">{item.relevantSkill}</span>
                    </p>
                    <p className="text-[11px] text-[#71717A] line-clamp-2">{item.license}</p>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="px-4 py-3 border-t border-white/[0.06] flex items-center justify-between gap-3">
                  {isPlayable ? (
                    <button
                      onClick={() => onNavigate({ view: 'player', kind: 'showcase', id: item.id })}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#09090B] bg-[#E5A93B] rounded-md hover:bg-[#EEB850] transition-colors cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Play in Browser</span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-[#71717A]">
                      {isRestricted ? 'Excluded from browser mirror' : 'Reference catalog entry'}
                    </span>
                  )}
                  <a
                    href={item.sourceReference || repository}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[#A1A1AA] hover:text-[#F4F4F0] transition-colors"
                  >
                    <span>Source</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
