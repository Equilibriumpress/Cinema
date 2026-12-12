import { useEffect,useMemo, useState } from 'react';
import { QualityLab } from './QualityLab';
import { GeographicQualityLab } from './GeographicQualityLab';
import { OriginalRuntimeReview } from './OriginalRuntimeReview';
import { OriginalStudies } from './OriginalStudies';
import { findOriginalFilm,originalFilmCounts,originalFilmCatalog } from './originalFilms';
import compatibility from '../../showcase/compatibility.json';

const auditById = new Map(compatibility.entries.map(e => [e.id, e]));
const techniqueFamilies = [...new Set(compatibility.entries.map(e => e.family))].sort();
const staticLabels: Record<string,string> = {'excluded':'Rights restricted','missing-entry':'Entry missing','known-assets-missing':'Known assets missing','known-paths-present':'Listed paths present','entry-only':'Entry present · dependencies unchecked'};
import { ExternalLink, Play, Search } from 'lucide-react';
import { studioRegistry } from '../registry/studioRegistry';
import { formatDuration, resolveAssetUrl } from '../renderer/math';
import type { ShowcaseExample } from '../renderer/types';
import type { StudioRoute } from './router';

type RecoveryReport={upstreamCommit:string;data:{status:string}[];credits:{status:string}[];fonts:{id:string;status:string;files:unknown[];errors:string[]}[];models:{id:string;status:string;error?:string}[];known:{id:string;missing:string[]}[]};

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
  'browser-adapted': 'Imported · Runtime unverified',
  'requires-future-adaptation': 'Cataloged · Future Adaptation',
  'reference-only': 'Python/FFmpeg Reference',
  'licensing-restricted': 'Excluded · Licensing Restriction',
};

export function ShowcaseView({ onNavigate }: ShowcaseViewProps) {
  const { showcaseExamples, showcaseCounts, commitSha, repository } = studioRegistry.upstream;
  const [technicalOpen,setTechnicalOpen]=useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [filmFilter,setFilmFilter]=useState('all');
  const [techniqueFilter, setTechniqueFilter] = useState('All');
  const [auditFilter, setAuditFilter] = useState('All');
  const [recovery,setRecovery]=useState<RecoveryReport|null>(null);
  useEffect(()=>{const ctrl=new AbortController();void fetch(resolveAssetUrl('upstream/recovery-status.json'),{signal:ctrl.signal,cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Recovery report unavailable');return r.json();}).then(r=>{if(!ctrl.signal.aborted&&r.upstreamCommit===commitSha&&Array.isArray(r.known)&&Array.isArray(r.fonts)&&Array.isArray(r.data)&&Array.isArray(r.credits)&&Array.isArray(r.models))setRecovery(r);}).catch(()=>{});return()=>ctrl.abort();},[commitSha]);
  const knownById=useMemo(()=>new Map((recovery?.known||[]).map(r=>[r.id,r.missing])),[recovery]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(showcaseExamples.map((e) => e.category))).sort();
    return ['All', ...unique];
  }, [showcaseExamples]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return showcaseExamples.filter((ex) => {
      const film=findOriginalFilm(ex.id);
      if(filmFilter!=='all'&&film?.mode!==filmFilter)return false;
      if (statusFilter !== 'all' && ex.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && ex.category !== categoryFilter) return false;
      const audit = auditById.get(ex.id);
      if (techniqueFilter !== 'All' && audit?.family !== techniqueFilter) return false;
      const publishedMissing=knownById.get(ex.id);
      const effectiveAudit=publishedMissing?(publishedMissing.length?'known-assets-missing':'known-paths-present'):audit?.staticAudit;
      if (auditFilter !== 'All' && effectiveAudit !== auditFilter) return false;
      if (!q) return true;
      return (
        ex.title.toLowerCase().includes(q) ||
        ex.styleName.toLowerCase().includes(q) ||
        ex.category.toLowerCase().includes(q) ||
        ex.renderingTechnique.toLowerCase().includes(q) ||
        ex.description.toLowerCase().includes(q)
      );
    });
  }, [showcaseExamples, statusFilter, categoryFilter, query, techniqueFilter, auditFilter,filmFilter,knownById]);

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
          {originalFilmCounts.total} official finished films are cataloged: {originalFilmCounts.inline} publisher-hosted video players and {originalFilmCounts.sourceOnly} source-only references due to rights limitations. {showcaseCounts.browserAdapted} interactive engine entries remain separate and unverified. Watch the original picture and soundtrack first, then inspect the engine.
        </p>
      </header>

      <section className="rounded-xl border border-white/10 bg-[#121216] p-4 space-y-3"><h2 className="font-display text-lg font-semibold text-[#F4F4F0]">Original Films · complete published catalog</h2><p className="text-xs text-[#A1A1AA]">Unmodified source-hosted videos. No local duplication of the film library. Live Engine opens the separate interactive renderer.</p><div className="flex flex-wrap gap-2">{[['all','All originals ('+originalFilmCounts.total+')'],['inline','In-studio video ('+originalFilmCounts.inline+')'],['source-only','Source reference ('+originalFilmCounts.sourceOnly+')']].map(([id,label])=><button key={id} aria-pressed={filmFilter===id} onClick={()=>{setFilmFilter(id);setStatusFilter('all');}} className={'rounded-md border px-3 py-2 text-xs '+(filmFilter===id?'border-[#E5A93B] text-[#E5A93B]':'border-white/10 text-[#D4D4D8]')}>{label}</button>)}</div><details className="text-xs text-[#A1A1AA]"><summary className="cursor-pointer text-[#D4D4D8]">Additional official releases</summary>{originalFilmCatalog.extras.map(e=><div key={e.id} className="mt-2"><a className="underline text-[#E5A93B]" href={e.url} target="_blank" rel="noopener noreferrer">{e.title}</a><p>{e.note}</p></div>)}</details></section>
      <button aria-expanded={technicalOpen} className="rounded-md border border-white/15 px-4 py-2 text-sm" onClick={()=>{setTechnicalOpen(v=>!v);if(technicalOpen){setTechniqueFilter('All');setAuditFilter('All');setStatusFilter('all');}}}>{technicalOpen?'Hide':'Show'} technical studies &amp; quality controls</button>
      {technicalOpen&&<>
      <section className="space-y-3 rounded-xl border border-white/[0.08] bg-[#121216] p-4">
        <h2 className="font-display text-lg font-semibold text-[#F4F4F0]">Cinema Technique Lab</h2>
        <p className="text-xs leading-relaxed text-[#A1A1AA]">Explore reusable original techniques. Static audit covers entry files and explicitly listed assets only. Live playback, seeking and MP4 remain unverified.</p>
        {recovery?<div className="rounded-lg border border-white/10 bg-[#09090B] p-3 text-xs space-y-2"><p className="font-medium text-[#F4F4F0]">Published live-engine asset recovery</p><p className="text-[#D4D4D8]">{recovery.data.filter(r=>r.status==='ready').length}/{recovery.data.length} data files · {recovery.fonts.filter(r=>r.status.startsWith('prepared')).length}/{recovery.fonts.length} font plans · {recovery.models.filter(r=>r.status==='ready').length}/{recovery.models.length} model/HDR plans · {recovery.known.reduce((n,r)=>n+r.missing.length,0)} known paths missing</p><a className="text-[#E5A93B] underline" href={resolveAssetUrl('upstream/recovery-status.json')} target="_blank" rel="noreferrer">Full published asset report</a></div>:<p className="text-[11px] text-[#A1A1AA]">Published recovery report not available; showing the repository snapshot.</p>}
        <div className="flex flex-wrap gap-2">
          {['All', ...techniqueFamilies].map(f => <button key={f} onClick={() => setTechniqueFilter(f)} aria-pressed={techniqueFilter===f} className={`rounded-md px-3 py-2 text-xs border ${techniqueFilter===f?'border-[#E5A93B] text-[#E5A93B]':'border-white/10 text-[#D4D4D8]'}`}>{f} ({compatibility.entries.filter(e=>f==='All'||e.family===f).length})</button>)}
        </div>
        <select aria-label="Filter static compatibility" value={auditFilter} onChange={e=>setAuditFilter(e.target.value)} className="bg-[#09090B] text-[#F4F4F0] border border-white/10 rounded-md px-3 py-2 text-xs">
          <option value="All">All static audit results</option>
          {Object.entries(staticLabels).map(([id,label])=><option key={id} value={id}>{label}</option>)}
        </select>
      </section>
      <section className="rounded-xl border border-white/10 bg-[#121216] p-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-display text-lg font-semibold text-[#F4F4F0]">Original Engine Lab</h2><p className="text-xs text-[#A1A1AA]">Adjust real original engine parameters, scrub time, and save reproducible study recipes.</p></div><button onClick={()=>onNavigate({view:'engine-lab'})} className="rounded-md bg-[#E5A93B] px-4 py-2 text-xs font-semibold text-[#09090B]">Open Engine Lab</button></section>
      <OriginalStudies onNavigate={onNavigate}/>
      <OriginalRuntimeReview />
      <GeographicQualityLab />
      <QualityLab />
      </>}
      {/* Interactive Status Filter Bar & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {technicalOpen&&<div className="flex flex-wrap items-center gap-1 p-1 bg-[#121216] border border-white/[0.08] rounded-lg w-fit">
          {(
            [
              ['browser-adapted', `Live engine (${showcaseCounts.browserAdapted})`, showcaseCounts.browserAdapted],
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
        </div>}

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
              setTechniqueFilter('All');
              setAuditFilter('All');
              setQuery('');
              setFilmFilter('all');
            }}
            className="mt-3 text-xs font-medium text-[#E5A93B] hover:underline cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtered.map((item) => {
            const hasEngine = item.status === 'browser-adapted' && Boolean(item.demoEntryUrl);
            const isRestricted = item.status === 'licensing-restricted';
            const audit = auditById.get(item.id);
            const film=findOriginalFilm(item.id);
            const missing=knownById.get(item.id)??audit?.knownMissing??[];
            const auditState=knownById.has(item.id)?(missing.length?'known-assets-missing':'known-paths-present'):audit?.staticAudit;
            const isPlayable=hasEngine && !missing.length && auditState!=='missing-entry';
            const fontRecovery=recovery?.fonts.find(r=>r.id===item.id);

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
                        {film?(film.mode==='inline'?'Original film':'Original reference'):STATUS_LABELS[item.status]}
                      </span>
                      {' · '}Skill: <span className="font-mono">{item.relevantSkill}</span>
                    </p>
                    {technicalOpen&&film&&<p className="text-[11px] text-[#D4D4D8]">{film.mode==='inline'?'Official finished film · 720p + full-quality source':'Official source reference · separate rights terms'}{film.renderKind==='browser-port'?' · Live engine is a browser port':''}</p>}
                    {technicalOpen && audit && <div className="text-[11px] text-[#A1A1AA] space-y-1">
                      <p className="text-[#D4D4D8]">{audit.family} · {staticLabels[auditState||audit.staticAudit]}</p>
                      {missing.length > 0 && <details><summary className="cursor-pointer text-[#E5A93B]">{missing.length} missing listed assets</summary><ul className="break-all pl-3">{missing.map(a=><li key={a}>{a}</li>)}</ul></details>}
                      {fontRecovery&&<p>Font recovery: {fontRecovery.status.replace(/-/g,' ')} ({fontRecovery.files.length} files)</p>}
                      {!isRestricted && <p>Preview / seek / capture / MP4: unverified</p>}
                    </div>}
                    <p className="text-[11px] text-[#71717A] line-clamp-2">{item.license}</p>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="px-4 py-3 border-t border-white/[0.06] flex items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                  {film&&<button onClick={()=>onNavigate({view:'player',kind:'showcase',id:item.id})} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md bg-[#E5A93B] text-[#09090B] hover:bg-[#EEB850]"><Play className="w-3.5 h-3.5 fill-current"/>{film.mode==='inline'?'Watch original':'Original source'}</button>}
                  {technicalOpen&&isPlayable&&<button onClick={()=>onNavigate({view:'player',kind:'showcase',id:item.id,mode:'live'})} className="rounded-md border border-white/10 px-3 py-1.5 text-xs text-[#D4D4D8] hover:border-[#E5A93B]">Experimental live engine</button>}
                  {technicalOpen&&hasEngine&&!isPlayable&&<span className="text-xs text-[#A1A1AA]">Live engine · listed assets missing</span>}
                  </div>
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
