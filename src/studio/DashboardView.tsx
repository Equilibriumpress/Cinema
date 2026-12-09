import { ArrowRight, Play } from 'lucide-react';
import { studioRegistry } from '../registry/studioRegistry';
import { formatDuration, resolveAssetUrl } from '../renderer/math';
import { ProductionThumbnail } from '../components/ProductionThumbnail';
import type { StudioRoute } from './router';

interface DashboardViewProps {
  onNavigate: (route: StudioRoute) => void;
}

export function DashboardView({ onNavigate }: DashboardViewProps) {
  const { productions, series, customStyles, upstream } = studioRegistry;
  const heroFilm = productions[0];
  const playableShowcase = upstream.showcaseExamples.filter((e) => e.status === 'browser-adapted').slice(0, 6);

  return (
    <div className="space-y-14 pb-16">
      {/* Split-Screen Editorial Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch pt-2">
        <div className="lg:col-span-6 flex flex-col justify-between space-y-6 py-2">
          <div className="space-y-4">
            <p className="text-xs font-mono text-[#E5A93B]">
              Cinema Studio · Lemo-Opuscar Browser Architecture
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#F4F4F0] leading-[1.08] text-balance">
              Code-driven cinema, rendered and exported in the browser.
            </h1>
            <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed max-w-[54ch]">
              External filmmaking agents author self-contained Production Packages via GitHub using specialized Agent Skills. Cinema Studio discovers, screens, and exports every film deterministically—without cloud video APIs or backend render farms.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {heroFilm && (
              <button
                onClick={() => onNavigate({ view: 'player', kind: 'production', id: heroFilm.manifest.id })}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#09090B] bg-[#E5A93B] rounded-lg hover:bg-[#EEB850] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Screen {heroFilm.manifest.title}</span>
              </button>
            )}
            <button
              onClick={() => onNavigate({ view: 'showcase' })}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#F4F4F0] bg-[#16161C] border border-white/[0.09] rounded-lg hover:bg-[#1E1E26] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Browse Original Showcase</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Hero Visual Anchor: Live Deterministic Key Frame of CIN-01 */}
        {heroFilm && (
          <button
            type="button"
            onClick={() => onNavigate({ view: 'player', kind: 'production', id: heroFilm.manifest.id })}
            className="lg:col-span-6 group relative rounded-2xl overflow-hidden bg-[#121216] border border-white/[0.09] text-left cursor-pointer min-h-[280px] lg:h-full"
          >
            <ProductionThumbnail
              entry={heroFilm}
              maxWidth={960}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-[#09090B]/25 to-transparent" />
            <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-[#E5A93B]">
                  {heroFilm.manifest.code} · {heroFilm.manifest.styleName} · {heroFilm.manifest.aspectRatio}
                </p>
                <p className="font-editorial text-xl sm:text-2xl font-semibold text-[#F4F4F0] mt-1">
                  {heroFilm.manifest.title}
                </p>
              </div>
              <span className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#E5A93B] text-[#09090B] shrink-0">
                <Play className="w-4 h-4 fill-current ml-0.5" />
              </span>
            </div>
          </button>
        )}
      </section>

      {/* Full-Width 4-Column Studio Inventory Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-y border-white/[0.08] py-6">
        <button
          onClick={() => onNavigate({ view: 'styles' })}
          className="text-left group cursor-pointer"
        >
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#F4F4F0] tabular-nums group-hover:text-[#E5A93B] transition-colors">
            {upstream.styles.length}
          </p>
          <p className="text-xs text-[#A1A1AA] mt-1">
            Upstream styles cataloged ({upstream.showcaseCounts.browserAdapted} imported, unverified)
          </p>
        </button>

        <button
          onClick={() => onNavigate({ view: 'productions' })}
          className="text-left group cursor-pointer"
        >
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#F4F4F0] tabular-nums group-hover:text-[#E5A93B] transition-colors">
            {productions.length}
          </p>
          <p className="text-xs text-[#A1A1AA] mt-1">
            Original productions auto-discovered (16:9, 9:16, 4:5, 1:1)
          </p>
        </button>

        <button
          onClick={() => onNavigate({ view: 'series' })}
          className="text-left group cursor-pointer"
        >
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#F4F4F0] tabular-nums group-hover:text-[#E5A93B] transition-colors">
            {series.length}
          </p>
          <p className="text-xs text-[#A1A1AA] mt-1">
            Active film series ({series.map((s) => s.manifest.title).join(' · ') || 'Series'})
          </p>
        </button>

        <button
          onClick={() => onNavigate({ view: 'custom-styles' })}
          className="text-left group cursor-pointer"
        >
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#F4F4F0] tabular-nums group-hover:text-[#E5A93B] transition-colors">
            {studioRegistry.skills.length}
          </p>
          <p className="text-xs text-[#A1A1AA] mt-1">
            Agent Skills · {customStyles.length} custom Style Package
          </p>
        </button>
      </section>

      {/* Studio Original Productions Grid */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#F4F4F0]">
              Original Productions
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-1">
              {productions.length} complete films authored with the studio workflow across Three.js 3D and Canvas 2D.
            </p>
          </div>
          <button
            onClick={() => onNavigate({ view: 'productions' })}
            className="text-xs font-medium text-[#E5A93B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            View all productions
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {productions.map((entry) => {
            const m = entry.manifest;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onNavigate({ view: 'player', kind: 'production', id: m.id })}
                className="group text-left rounded-xl overflow-hidden bg-[#121216] border border-white/[0.08] hover:border-white/[0.2] transition-colors cursor-pointer flex flex-col"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-[#09090B]">
                  <ProductionThumbnail
                    entry={entry}
                    maxWidth={640}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/70 via-transparent to-transparent" />
                  <span className="absolute bottom-2.5 right-3 font-mono text-[11px] text-[#F4F4F0]">
                    {formatDuration(m.duration)}
                  </span>
                </div>
                <div className="p-4 space-y-1.5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-editorial text-lg font-semibold text-[#F4F4F0] group-hover:text-[#E5A93B] transition-colors">
                      {m.title}
                    </h3>
                    <p className="text-xs text-[#A1A1AA] mt-1 line-clamp-2 leading-relaxed">
                      {m.description}
                    </p>
                  </div>
                  <div className="pt-3 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-[#A1A1AA]">
                    <span className="text-[#E5A93B]">{m.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{m.aspectRatio}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-sans">{m.styleName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize font-sans">{m.status}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Playable Upstream Lemo-Opuscar Showcase Highlights */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#F4F4F0]">
              Imported Original Showcase
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-1">
              Genuine MIT-licensed Lemo-Opuscar examples running directly via our deterministic browser adapter (commit{' '}
              <span className="font-mono text-[#D4D4D8]">{upstream.commitSha.slice(0, 8)}</span>).
            </p>
          </div>
          <button
            onClick={() => onNavigate({ view: 'showcase' })}
            className="text-xs font-medium text-[#E5A93B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Explore all 99 examples
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {playableShowcase.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate({ view: 'player', kind: 'showcase', id: item.id })}
              className="group text-left rounded-xl overflow-hidden bg-[#121216] border border-white/[0.08] hover:border-white/[0.2] transition-colors cursor-pointer"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-[#09090B]">
                {item.poster ? (
                  <img
                    src={resolveAssetUrl(item.poster)}
                    alt={`${item.title} upstream showcase poster`}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-[#71717A]">
                    {item.styleName}
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#09090B]/75 via-transparent to-transparent" />
                <span className="absolute bottom-2.5 right-3 font-mono text-[11px] text-[#F4F4F0]">
                  {formatDuration(item.duration)}
                </span>
              </div>
              <div className="p-4 space-y-1.5">
                <h3 className="font-editorial text-base font-semibold text-[#F4F4F0] group-hover:text-[#E5A93B] transition-colors">
                  {item.title}
                </h3>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#A1A1AA]">
                  <span>{item.styleName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.renderingTechnique}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#E5A93B]">Runtime unverified</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
