import { useMemo, useState } from 'react';
import { ExternalLink, Play, Search, X } from 'lucide-react';
import { studioRegistry } from '../registry/studioRegistry';
import { resolveAssetUrl } from '../renderer/math';
import type { UpstreamStyleManifest } from '../renderer/types';
import type { StudioRoute } from './router';

interface StyleLibraryViewProps {
  onNavigate: (route: StudioRoute) => void;
}

export function StyleLibraryView({ onNavigate }: StyleLibraryViewProps) {
  const { styles, commitSha } = studioRegistry.upstream;
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [implFilter, setImplFilter] = useState<'all' | 'implemented' | 'cataloged' | 'restricted'>('all');
  const [selected, setSelected] = useState<UpstreamStyleManifest | null>(null);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(styles.map((s) => s.category))).sort()],
    [styles],
  );

  const implementedCount = styles.filter((s) => s.implementationStatus === 'implemented').length;
  const catalogedCount = styles.filter((s) => s.implementationStatus === 'cataloged').length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return styles.filter((s) => {
      if (category !== 'All' && s.category !== category) return false;
      if (implFilter !== 'all' && s.implementationStatus !== implFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.renderingTechnique.toLowerCase().includes(q) ||
        s.uses.some((u) => u.toLowerCase().includes(q))
      );
    });
  }, [styles, category, implFilter, query]);

  return (
    <div className="space-y-8 pb-16">
      <header className="space-y-3 border-b border-white/[0.08] pb-6">
        <p className="font-mono text-xs text-[#E5A93B]">
          Upstream Style Catalog · {styles.length} Styles · Commit {commitSha.slice(0, 8)}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F4F0]">
          Style Library
        </h1>
        <p className="text-sm text-[#A1A1AA] max-w-[70ch] leading-relaxed">
          Complete machine-readable index of all {styles.length} upstream Lemo-Opuscar styles across 15 categories. {implementedCount} representative styles include live browser-playable and WebCodecs MP4-exportable reference adapters, {catalogedCount} are cataloged as style specifications for lightweight GitHub sync, and 1 entry remains excluded due to upstream third-party licensing restrictions.
        </p>
      </header>

      {/* Filter Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#121216] border border-white/[0.08] rounded-lg w-fit">
          {(
            [
              ['all', `All (${styles.length})`, styles.length],
              ['implemented', `Playable & MP4 (${implementedCount})`, implementedCount],
              ['cataloged', `Cataloged Spec (${catalogedCount})`, catalogedCount],
              ['restricted', 'Restricted (1)', 1],
            ] as const
          )
            .filter(([val, , count]) => val === 'all' || val === 'implemented' || count > 0)
            .map(([val, label]) => (
            <button
              key={val}
              onClick={() => setImplFilter(val)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                implFilter === val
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
              placeholder="Search styles, techniques, uses…"
              className="pl-8 pr-3 py-1.5 text-xs bg-[#121216] border border-white/[0.09] rounded-lg text-[#F4F4F0] placeholder:text-[#71717A] focus:outline-none focus:border-[#E5A93B] w-64"
            />
          </div>
          <select
            aria-label="Filter styles by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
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

      {/* Style Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((style) => (
          <button
            key={style.id}
            type="button"
            onClick={() => setSelected(style)}
            className="group text-left rounded-xl overflow-hidden bg-[#121216] border border-white/[0.08] hover:border-white/[0.2] transition-colors cursor-pointer flex flex-col"
          >
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#09090B]">
              {style.poster ? (
                <img
                  src={resolveAssetUrl(style.poster)}
                  alt={`${style.name} visual reference`}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-4 text-center text-xs text-rose-400 bg-[#15151B]">
                  Restricted upstream media (excluded)
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/75 via-transparent to-transparent" />
              <span className="absolute bottom-2 left-3 font-mono text-[11px] text-[#E5A93B]">
                {String(style.number).padStart(2, '0')} · {style.id}
              </span>
            </div>

            <div className="p-4 space-y-1.5 flex-1 flex flex-col justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F4F4F0] group-hover:text-[#E5A93B] transition-colors">
                  {style.name}
                </h2>
                <p className="text-xs text-[#A1A1AA] mt-1 line-clamp-2 leading-relaxed">
                  {style.description}
                </p>
              </div>
              <div className="pt-3 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#A1A1AA]">
                <span>{style.category}</span>
                <span aria-hidden="true">·</span>
                <span>{style.renderingTechnique}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    style.implementationStatus === 'implemented'
                      ? 'text-[#E5A93B] font-medium'
                      : style.implementationStatus === 'restricted'
                        ? 'text-rose-400'
                        : 'text-[#A1A1AA]'
                  }
                >
                  {style.implementationStatus === 'implemented'
                    ? 'Playable'
                    : style.implementationStatus === 'restricted'
                      ? 'Restricted'
                      : 'Cataloged'}
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Style Manifest Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl bg-[#121216] border border-white/[0.12] p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-[#E5A93B]">
                  Style #{String(selected.number).padStart(2, '0')} · {selected.id}
                </p>
                <h2 className="font-display text-2xl font-semibold text-[#F4F4F0] mt-1">
                  {selected.name}
                </h2>
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  {selected.category} · Example: {selected.exampleFilmTitle}
                </p>
              </div>
              <button
                onClick={() => setSelected(null)}
                aria-label="Close style details"
                className="p-2 rounded-lg text-[#A1A1AA] hover:text-[#F4F4F0] hover:bg-white/[0.06] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selected.poster && (
              <div className="aspect-video w-full overflow-hidden rounded-xl bg-[#09090B]">
                <img
                  src={resolveAssetUrl(selected.poster)}
                  alt={selected.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <p className="text-sm text-[#D4D4D8] leading-relaxed">{selected.description}</p>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs border-t border-white/[0.08] pt-4">
              <div>
                <dt className="text-[#A1A1AA]">Rendering Technique</dt>
                <dd className="text-[#F4F4F0] font-medium mt-0.5">{selected.renderingTechnique}</dd>
              </div>
              <div>
                <dt className="text-[#A1A1AA]">Implementation Status</dt>
                <dd className="text-[#F4F4F0] font-medium mt-0.5 capitalize">
                  {selected.implementationStatus} ({selected.browserCompatibility})
                </dd>
              </div>
              <div>
                <dt className="text-[#A1A1AA]">MP4 Export Compatibility</dt>
                <dd className="text-[#F4F4F0] mt-0.5">{selected.exportCompatibility}</dd>
              </div>
              <div>
                <dt className="text-[#A1A1AA]">Associated Agent Skills</dt>
                <dd className="font-mono text-[#E5A93B] mt-0.5">{selected.associatedSkills.join(', ')}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[#A1A1AA]">Technical Requirements</dt>
                <dd className="text-[#D4D4D8] mt-0.5">{selected.technicalRequirements.join(' · ')}</dd>
              </div>
              {selected.uses.length > 0 && (
                <div className="sm:col-span-2">
                  <dt className="text-[#A1A1AA]">Recommended Uses</dt>
                  <dd className="text-[#D4D4D8] mt-0.5">{selected.uses.join(' · ')}</dd>
                </div>
              )}
              <div className="sm:col-span-2">
                <dt className="text-[#A1A1AA]">Attribution & License</dt>
                <dd className="text-[#A1A1AA] mt-0.5">
                  {selected.attribution} — {selected.license}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/[0.08]">
              {selected.implementationStatus === 'implemented' ? (
                <button
                  onClick={() => {
                    const id = selected.id;
                    setSelected(null);
                    onNavigate({ view: 'player', kind: 'showcase', id });
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#09090B] bg-[#E5A93B] rounded-lg hover:bg-[#EEB850] cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Play Original Example</span>
                </button>
              ) : (
                <span className="text-xs text-[#A1A1AA]">
                  Not yet adapted for live browser playback — use upstream source as reference.
                </span>
              )}

              <a
                href={selected.sourceReference}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-[#E5A93B] hover:underline"
              >
                <span>Inspect Upstream Style on GitHub</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
