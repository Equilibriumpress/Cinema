import {useMemo} from 'react';
import {ProductionPlayer} from '../player/ProductionPlayer';
import {preparationFolders,useProductionAssetReports} from './productionAssetReports';
import type {ProductionEntry} from '../renderer/types';
import type {StudioRoute} from './router';

export function ProductionReadinessPlayer({entry,onNavigate}:{entry:ProductionEntry;onNavigate:(r:StudioRoute)=>void}){
 const entries=useMemo(()=>[entry],[entry]);
 const reports=useProductionAssetReports(entries);
 const report=reports[entry.manifest.id];
 const awaiting=preparationFolders(entry).length>0&&!report;
 if(awaiting||report?.state==='checking'||report?.state==='blocked'){
  return <section className="space-y-4 rounded-xl border border-white/10 bg-[#121216] p-6">
   <button className="text-sm text-[#E5A93B]" onClick={()=>onNavigate({view:'productions'})}>← My Productions</button>
   <h1 className="text-2xl font-semibold">{entry.manifest.title}</h1>
   <h2 className="text-base text-[#E5A93B]">{report?.state==='blocked'?'Draft awaiting source media':'Checking source preparation'}</h2>
   <p className="text-sm text-[#D4D4D8]">{report?.message||'Reading published source receipts…'}</p>
   {report?.urls.map(url=><a key={url} className="block text-xs text-[#E5A93B] underline" href={url} target="_blank" rel="noreferrer">Source preparation report</a>)}
   {report?.state==='blocked'&&<p className="text-xs text-[#A1A1AA]">Preview and export require the missing source files. Other films remain accessible.</p>}
  </section>;
 }
 return <><div className="mb-3 text-xs text-[#A1A1AA]">{report?.message||'Full browser export evidence is not inferred from the manifest.'}</div><ProductionPlayer kind="production" production={entry} onBack={()=>onNavigate({view:'productions'})} onOpenSeries={seriesId=>onNavigate({view:'series',seriesId})}/></>;
}
