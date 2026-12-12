import {useState} from 'react';
import {Film,Layers,Clapperboard} from 'lucide-react';
import {DashboardView} from './DashboardView';
import {originalFilmCounts} from './originalFilms';
import {studioRegistry} from '../registry/studioRegistry';
import catalog from '../../showcase/technique-library.json';
import type {StudioRoute} from './router';

export function StudioHome({onNavigate}:{onNavigate:(r:StudioRoute)=>void}){
 const [advanced,setAdvanced]=useState(false);
 const sections=[
 {view:'showcase' as const,Icon:Film,title:'Original Showcase',count:originalFilmCounts.total,description:'Watch the publisher’s finished films. Study direction, source and credits. Live engines are optional technical studies.'},
 {view:'techniques' as const,Icon:Layers,title:'Technique Library',count:catalog.techniques.length,description:'Choose reusable native modules or upstream references. Source availability is not export certification.'},
 {view:'productions' as const,Icon:Clapperboard,title:'My Productions',count:studioRegistry.productions.length,description:'Open your own films, review asset preparation and render or export through the existing browser player.'}];
 return <div className="space-y-8 pb-16">
 <header className="border-b border-white/10 pb-6 space-y-3"><p className="font-mono text-xs text-[#E5A93B]">CINEMA STUDIO 6.0 · FOUNDATION</p><h1 className="font-display text-4xl font-semibold">Direct. Study. Produce.</h1><p className="text-sm text-[#A1A1AA] max-w-2xl">Three separate libraries, one deterministic browser workflow. Original films are references, not promises of live reproduction.</p></header>
 <div className="grid gap-4 md:grid-cols-3">{sections.map(({view,Icon,title,count,description})=><button key={view} onClick={()=>onNavigate({view})} className="text-left rounded-xl border border-white/10 bg-[#121216] p-6 space-y-4 hover:border-[#E5A93B]"><Icon className="w-7 h-7 text-[#E5A93B]"/><p className="font-mono text-xs text-[#A1A1AA]">{count} entries</p><h2 className="text-xl font-semibold">{title}</h2><p className="text-sm text-[#A1A1AA]">{description}</p><p className="text-xs text-[#E5A93B]">Open library →</p></button>)}</div>
 <section className="rounded-xl border border-white/10 p-4 flex flex-wrap gap-3 items-center"><span className="text-sm text-[#A1A1AA]">Technical tools</span>{([{view:'engine-lab',label:'Engine Lab'},{view:'series',label:'Series'},{view:'skills',label:'Skills & Docs'}] as const).map(x=><button key={x.view} className="rounded-md border border-white/15 px-3 py-2 text-xs" onClick={()=>onNavigate({view:x.view})}>{x.label}</button>)}<button aria-expanded={advanced} className="rounded-md border border-white/15 px-3 py-2 text-xs" onClick={()=>setAdvanced(v=>!v)}>{advanced?'Hide':'Show'} detailed legacy dashboard</button></section>
 {advanced&&<DashboardView onNavigate={onNavigate}/>}
 </div>;
}
