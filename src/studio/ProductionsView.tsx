import { useMemo, useState } from 'react';
import {preparationFolders,useProductionAssetReports} from './productionAssetReports';
import { Play } from 'lucide-react';
import { studioRegistry } from '../registry/studioRegistry';
import { formatDuration } from '../renderer/math';
import { ProductionThumbnail } from '../components/ProductionThumbnail';
import type { StudioRoute } from './router';

interface ProductionsViewProps {
  onNavigate: (route: StudioRoute) => void;
}

export function ProductionsView({ onNavigate }: ProductionsViewProps) {
  const { productions } = studioRegistry;
  const [aspectFilter, setAspectFilter] = useState<string>('All');
  const [adapterFilter, setAdapterFilter] = useState<string>('All');

  const reports=useProductionAssetReports(productions);
  const aspects = useMemo(
    () => ['All', ...Array.from(new Set(productions.map((p) => p.manifest.aspectRatio)))],
    [productions],
  );
  const adapters = useMemo(
    () => ['All', ...Array.from(new Set(productions.map((p) => p.manifest.rendererId)))],
    [productions],
  );

  const filtered = useMemo(
    () =>
      productions.filter((p) => {
        if (aspectFilter !== 'All' && p.manifest.aspectRatio !== aspectFilter) return false;
        if (adapterFilter !== 'All' && p.manifest.rendererId !== adapterFilter) return false;
        return true;
      }),
    [productions, aspectFilter, adapterFilter],
  );

  return (
    <div className="space-y-8 pb-16">
      <header className="space-y-3 border-b border-white/[0.08] pb-6">
        <p className="font-mono text-xs text-[#E5A93B]">
          Auto-Discovered Registry · productions/*/production.json
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F4F0]">
          My Productions
        </h1>
        <p className="text-sm text-[#A1A1AA] max-w-[70ch] leading-relaxed">
          All standalone films and series episodes discovered automatically from the repository. Supports landscape 16:9, vertical 9:16, portrait 4:5, square 1:1, and custom durations with shared preview and MP4 export renderers.
        </p>
      </header>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#121216] border border-white/[0.08] rounded-lg">
          {aspects.map((ar) => (
            <button
              key={ar}
              onClick={() => setAspectFilter(ar)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                aspectFilter === ar
                  ? 'bg-[#E5A93B] text-[#09090B]'
                  : 'text-[#A1A1AA] hover:text-[#F4F4F0]'
              }`}
            >
              {ar === 'All' ? `All Formats (${productions.length})` : ar}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#121216] border border-white/[0.08] rounded-lg">
          {adapters.map((ad) => (
            <button
              key={ad}
              onClick={() => setAdapterFilter(ad)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                adapterFilter === ad
                  ? 'bg-[#22222A] text-[#F4F4F0]'
                  : 'text-[#A1A1AA] hover:text-[#F4F4F0]'
              }`}
            >
              {ad === 'All' ? 'All Engines' : ad}
            </button>
          ))}
        </div>
      </div>

      {/* Productions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filtered.map((entry) => {
          const m = entry.manifest;
          const report=reports[m.id];
          const awaiting=!report&&preparationFolders(entry).length>0;
          return (
            <article
              key={m.id}
              className="group rounded-xl overflow-hidden bg-[#121216] border border-white/[0.08] hover:border-white/[0.2] transition-colors flex flex-col justify-between"
            >
              <div>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'player', kind: 'production', id: m.id })}
                  className="relative aspect-video w-full overflow-hidden bg-[#09090B] block cursor-pointer"
                >
                  {awaiting||report?.state==='blocked'||report?.state==='checking'?<div className="w-full h-full flex items-center justify-center p-4 text-xs text-[#A1A1AA]">{report?.state==='blocked'?'Awaiting source media':'Checking source media'}</div>:<ProductionThumbnail
                    entry={entry}
                    maxWidth={640}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/75 via-transparent to-transparent" />
                  <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between font-mono text-[11px] text-[#F4F4F0]">
                    <span className="text-[#E5A93B]">{m.code}</span>
                    <span>
                      {m.aspectRatio} · {formatDuration(m.duration)}
                    </span>
                  </div>
                </button>

                <div className="p-5 space-y-2">
                  <button
                    type="button"
                    onClick={() => onNavigate({ view: 'player', kind: 'production', id: m.id })}
                    className="text-left cursor-pointer"
                  >
                    <h2 className="font-editorial text-xl font-semibold text-[#F4F4F0] group-hover:text-[#E5A93B] transition-colors">
                      {m.title}
                    </h2>
                  </button>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#A1A1AA]">
                    <span>{m.styleName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">
                      {m.width}×{m.height}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{m.rendererId}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize text-[#D4D4D8]">{m.status}</span>
                  </div>
                  <p className="text-xs text-[#A1A1AA] leading-relaxed line-clamp-3">{m.description}</p>
                  <p className="text-xs text-[#D4D4D8]">{m.status==='released'?'Legacy release label · full export evidence not inferred':'Draft / review · full export not certified'}</p>
                  {report&&<div className="text-xs text-[#E5A93B] space-y-1"><p>{report.message}</p>{report.urls.map(url=><a key={url} className="block underline break-all" href={url} target="_blank" rel="noreferrer">Source preparation report</a>)}</div>}
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-white/[0.06] flex items-center justify-between">
                <button
                  onClick={() => onNavigate({ view: 'player', kind: 'production', id: m.id })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#09090B] bg-[#E5A93B] rounded-md hover:bg-[#EEB850] transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{report?.state==='blocked'?'Inspect draft':m.status==='released'?'Open player':'Review draft'}</span>
                </button>
                {m.seriesId ? (
                  <button
                    onClick={() => onNavigate({ view: 'series', seriesId: m.seriesId! })}
                    className="text-xs text-[#A1A1AA] hover:text-[#F4F4F0] cursor-pointer"
                  >
                    {studioRegistry.getSeriesById(m.seriesId!)?.manifest.title||'Series'} · Ep. {m.episodeNumber}
                  </button>
                ) : (
                  <span className="text-xs text-[#71717A]">Standalone Film</span>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
