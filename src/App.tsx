import { useState } from 'react';
import {
  BookOpen,
  Clapperboard,
  Film,
  Layers,
  LayoutGrid,
  Menu,
  Palette,
  Sparkles,
  X,
} from 'lucide-react';
import { studioRegistry } from './registry/studioRegistry';
import { useStudioRoute, type StudioRoute } from './studio/router';
import { StudioHome } from './studio/StudioHome';
import { originalFilmCounts } from './studio/originalFilms';
import { ShowcaseView } from './studio/ShowcaseView';
import { EngineLabView } from './studio/EngineLabView';
import { TechniqueLibraryView } from './studio/TechniqueLibraryView';
import { engines } from './studio/engineLabModel';
import { StyleLibraryView } from './studio/StyleLibraryView';
import { CustomStylesView } from './studio/CustomStylesView';
import { SeriesView } from './studio/SeriesView';
import { ProductionsView } from './studio/ProductionsView';
import { SkillsDocsView } from './studio/SkillsDocsView';
import { ProductionPlayer } from './player/ProductionPlayer';
import { ProductionReadinessPlayer } from './studio/ProductionReadinessPlayer';
import { OriginalFilmPlayer } from './studio/OriginalFilmPlayer';
import { findOriginalFilm } from './studio/originalFilms';

interface NavItem {
  id: StudioRoute['view'];
  label: string;
  icon: typeof LayoutGrid;
  count?: number;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'showcase', label: 'Original Showcase', icon: Film, count: originalFilmCounts.total },
  { id: 'techniques', label: 'Technique Library', icon: Layers },
  { id: 'productions', label: 'My Productions', icon: Clapperboard, count: studioRegistry.productions.length },
  { id: 'series', label: 'Series', icon: Layers, count: studioRegistry.series.length },
  { id: 'engine-lab', label: 'Original Engine Lab', icon: Sparkles, count: engines.length },
  { id: 'styles', label: 'Style Library', icon: Palette, count: studioRegistry.upstream.styles.length },
  { id: 'custom-styles', label: 'Custom Styles', icon: Sparkles, count: studioRegistry.customStyles.length },
  { id: 'skills', label: 'Skills & Docs', icon: BookOpen },
];

export default function App() {
  const [route, navigate] = useStudioRoute();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const handleNav = (next: StudioRoute) => {
    navigate(next);
    setMobileNavOpen(false);
  };

  const originalFilm = route.view==='player'&&route.kind==='showcase'&&route.mode!=='live'?findOriginalFilm(route.id):undefined;

  const liveOriginal=route.view==='player'&&route.kind==='showcase'&&route.mode==='live'?findOriginalFilm(route.id):undefined;

  const activeNavView =
    route.view === 'player' ? (route.kind === 'production' ? 'productions' : 'showcase') : route.view;

  return (
    <div className="min-h-screen bg-[#09090B] text-[#F4F4F0] flex flex-col lg:flex-row">
      {/* Compact Mobile & iPad Top Bar */}
      <header className="lg:hidden sticky top-0 z-40 flex items-center justify-between gap-4 px-4 h-14 bg-[#0D0D11] border-b border-white/[0.08]">
        <button
          onClick={() => handleNav({ view: 'dashboard' })}
          className="font-display text-base font-bold tracking-tight text-[#F4F4F0] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Cinema Studio
        </button>
        <button
          onClick={() => setMobileNavOpen((o) => !o)}
          aria-label="Toggle studio navigation"
          className="inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#D4D4D8] hover:bg-white/[0.06] cursor-pointer"
        >
          {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Drawer Overlay */}
      {mobileNavOpen && (
        <div className="lg:hidden fixed inset-0 top-14 z-30 bg-[#09090B]/95 p-4 overflow-y-auto">
          <nav className="space-y-1">
            {NAV_ITEMS.map((item, index) => {
              const Icon = item.icon;
              const isActive = activeNavView === item.id;
              return (
                <div key={item.id}>
                {index===3 && <p className="px-3 pt-5 pb-2 text-[10px] uppercase tracking-widest text-[#71717A]">Tools &amp; reference</p>}
                <button
                  onClick={() => handleNav({ view: item.id } as StudioRoute)}
                  className={`w-full flex items-center justify-between px-3.5 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#1B1915] text-[#E5A93B]'
                      : 'text-[#D4D4D8] hover:bg-white/[0.05]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span className="font-mono text-xs text-[#71717A] tabular-nums">{item.count}</span>
                  )}
                </button>
                </div>
              );
            })}
          </nav>
        </div>
      )}

      {/* Desktop Studio Sidebar Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto bg-[#0D0D11] border-r border-white/[0.08] px-4 py-6 justify-between">
        <div className="space-y-8">
          <div className="px-2">
            <button
              onClick={() => handleNav({ view: 'dashboard' })}
              className="font-display text-lg font-bold tracking-tight text-[#F4F4F0] hover:text-[#E5A93B] transition-colors whitespace-nowrap cursor-pointer"
            >
              Cinema Studio
            </button>
          </div>

          <nav className="space-y-1" aria-label="Studio navigation">
            {NAV_ITEMS.map((item, index) => {
              const Icon = item.icon;
              const isActive = activeNavView === item.id;
              return (
                <div key={item.id}>
                {index===3 && <p className="px-3 pt-5 pb-2 text-[10px] uppercase tracking-widest text-[#71717A]">Tools &amp; reference</p>}
                <button
                  onClick={() => handleNav({ view: item.id } as StudioRoute)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[#191713] text-[#E5A93B]'
                      : 'text-[#A1A1AA] hover:text-[#F4F4F0] hover:bg-white/[0.04]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span className="font-mono text-[11px] text-[#71717A] tabular-nums">{item.count}</span>
                  )}
                </button>
                </div>
              );
            })}
          </nav>
        </div>

        <footer className="px-2 pt-5 border-t border-white/[0.07] space-y-1.5 text-[11px] text-[#71717A]">
          <p className="text-[#A1A1AA] font-medium">Lemo-Opuscar Architecture</p>
          <p>Browser rendering · WebCodecs MP4</p>
          <button
            onClick={() => handleNav({ view: 'skills', docId: 'licenses' })}
            className="text-[#E5A93B] hover:underline cursor-pointer"
          >
            Attribution &amp; Licenses
          </button>
        </footer>
      </aside>

      {/* Main Content Stage */}
      <main className="flex-1 min-w-0">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-8 lg:px-10 py-6 sm:py-8">
          {route.view === 'dashboard' && <StudioHome onNavigate={handleNav} />}
          {route.view === 'productions' && <ProductionsView onNavigate={handleNav} />}
          {route.view === 'series' && <SeriesView seriesId={route.seriesId} onNavigate={handleNav} />}
          {route.view === 'showcase' && <ShowcaseView onNavigate={handleNav} />}
          {route.view === 'engine-lab' && <EngineLabView onNavigate={handleNav} />}
          {route.view === 'techniques' && <TechniqueLibraryView onNavigate={handleNav} />}
          {route.view === 'styles' && <StyleLibraryView onNavigate={handleNav} />}
          {route.view === 'custom-styles' && <CustomStylesView onNavigate={handleNav} />}
          {route.view === 'skills' && <SkillsDocsView initialDocId={route.docId} />}
          {route.view === 'player' && originalFilm && <OriginalFilmPlayer key={originalFilm.id} film={originalFilm} onNavigate={handleNav}/>}
          {liveOriginal&&<div className="mb-4 rounded-lg border border-white/10 bg-[#121216] p-3 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-[#D4D4D8]">Live Engine · interactive source render, not the finished original film.</p><button className="rounded-md bg-[#E5A93B] px-3 py-2 text-xs font-semibold text-[#09090B]" onClick={()=>handleNav({view:'player',kind:'showcase',id:liveOriginal.id})}>Watch original film</button></div>}
          {route.view === 'player' && route.kind==='production' && studioRegistry.getProductionById(route.id) && <ProductionReadinessPlayer key={route.id} entry={studioRegistry.getProductionById(route.id)!} onNavigate={handleNav}/>}
          {route.view === 'player' && !originalFilm && (route.kind!=='production'||!studioRegistry.getProductionById(route.id)) && (
            <ProductionPlayer key={route.kind+':'+route.id+':'+(route.mode||'default')}
              kind={route.kind}
              production={
                route.kind === 'production' ? studioRegistry.getProductionById(route.id) : undefined
              }
              showcase={route.kind === 'showcase' ? studioRegistry.getShowcaseById(route.id) : undefined}
              onBack={() => handleNav({ view: route.kind === 'production' ? 'productions' : 'showcase' })}
              onOpenSeries={(sid) => handleNav({ view: 'series', seriesId: sid })}
            />
          )}
        </div>
      </main>
    </div>
  );
}
