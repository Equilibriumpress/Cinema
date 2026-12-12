import {useState} from 'react';
import {ArrowLeft,ExternalLink,Film,Play,Code2} from 'lucide-react';
import {originalFilms,originalFilmCatalog,type OriginalFilm} from './originalFilms';
import {resolveAssetUrl,formatDuration} from '../renderer/math';
import type {StudioRoute} from './router';

const button='inline-flex items-center gap-2 rounded-md border border-white/10 px-3 py-2 text-sm text-[#F4F4F0] hover:border-[#E5A93B]';
const external='inline-flex items-center gap-1 text-sm text-[#E5A93B] underline underline-offset-4';
const mb=(n:number)=>(n/1e6).toFixed(1)+' MB';
export function OriginalFilmPlayer({film,onNavigate}:{film:OriginalFilm;onNavigate:(r:StudioRoute)=>void}){
 const [error,setError]=useState(false),[meta,setMeta]=useState<{width:number;height:number;duration:number}|null>(null);
 const index=originalFilms.findIndex(f=>f.id===film.id);
 const inline=film.mode==='inline';
 return <div className="space-y-5 pb-12">
  <button className={button} onClick={()=>onNavigate({view:'showcase'})}><ArrowLeft size={16}/> Original Showcase</button>
  <header className="space-y-2"><p className="font-mono text-xs text-[#E5A93B]">ORIGINAL FILM · {String(film.number).padStart(2,'0')} · {film.styleName}</p><h1 className="text-3xl font-semibold text-[#F4F4F0]">{film.title}</h1><p className="text-sm text-[#A1A1AA]">{film.category} · {formatDuration(film.duration)} · Publisher's original finished film</p></header>
  <div className="rounded-xl border border-white/10 bg-[#121216] p-3 flex flex-wrap gap-2 items-center">
   <span className="inline-flex items-center gap-2 rounded-md bg-[#E5A93B] text-[#09090B] px-3 py-2 text-sm font-medium"><Film size={16}/> Original Film</span>
   {film.hasLiveEngine&&<button className={button} onClick={()=>onNavigate({view:'player',kind:'showcase',id:film.id,mode:'live'})}><Code2 size={16}/> Experimental live engine</button>}
   <span className="text-xs text-[#A1A1AA]">Finished picture and original soundtrack versus interactive source renderer.</span>
  </div>
  {inline&&!error?<div className="rounded-xl overflow-hidden border border-white/10 bg-black">
   <video key={film.id} src={film.previewUrl} poster={film.poster?resolveAssetUrl(film.poster):undefined} controls playsInline preload="metadata" className="block w-full max-h-[75vh] aspect-video object-contain" onLoadedMetadata={e=>{const v=e.currentTarget;setMeta({width:v.videoWidth,height:v.videoHeight,duration:v.duration});}} onError={()=>setError(true)} aria-label={film.title+' — original film'}/>
   <div className="flex flex-wrap gap-3 justify-between px-3 py-2 text-xs text-[#D4D4D8] bg-[#121216]"><span>{meta&&meta.width?meta.width+' × '+meta.height+' · '+formatDuration(meta.duration):'Official 720p stream · '+mb(film.previewBytes)}</span><span>Unmodified · source-hosted</span></div>
  </div>:<section className="rounded-xl border border-white/10 bg-[#121216] p-6 space-y-3">
    <h2 className="text-lg font-semibold text-[#F4F4F0]">{inline?'Original stream unavailable':'Publisher-hosted reference'}</h2>
    <p className="text-sm text-[#A1A1AA]">{inline?'The publisher’s media server or the browser did not load the stream. Open the official source directly.':film.restriction}</p>
    <a className={button} href={film.previewUrl} target="_blank" rel="noopener noreferrer"><Play size={16}/> Watch at original source <ExternalLink size={14}/></a>
  </section>}
  <section className="rounded-xl border border-white/10 bg-[#121216] p-4 space-y-3">
   <h2 className="text-lg font-semibold text-[#F4F4F0]">Original media and credits</h2>
   <div className="flex flex-wrap gap-3"><a className={external} href={film.previewUrl} target="_blank" rel="noopener noreferrer">Official 720p file <ExternalLink size={12}/></a><a className={external} href={film.fullQualityUrl} target="_blank" rel="noopener noreferrer">Full-quality release ({mb(film.fullQualityBytes)}) <ExternalLink size={12}/></a><a className={external} href={film.creditsUrl} target="_blank" rel="noopener noreferrer">Demo source &amp; credits <ExternalLink size={12}/></a></div>
   <p className="text-sm text-[#D4D4D8]">{film.credit}. No changes made to the original film. <a className="underline" href={originalFilmCatalog.upstreamRepository} target="_blank" rel="noopener noreferrer">Project</a> · <a className="underline" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> for the project's licensable contributions. Third-party media, narration and marks retain their own terms. <a className="underline" href={originalFilmCatalog.licence} target="_blank" rel="noopener noreferrer">Full licence</a>.</p>
   <p className="text-xs text-[#A1A1AA]">This is the publisher's finished reference, not a Cinema render. Cinema does not re-encode or mirror the film. Use Live Engine for reproducible time-based rendering and browser MP4 capture.</p>
   {film.renderKind==='browser-port'&&<p className="text-xs text-[#E5A93B]">The live version is a browser port of an upstream Python engine; the original video is the fidelity reference.</p>}
  </section>
  <div className="flex flex-wrap justify-between gap-2">
   <button className={button} disabled={index<=0} onClick={()=>{if(index>0)onNavigate({view:'player',kind:'showcase',id:originalFilms[index-1].id});}}>← Previous original</button>
   <button className={button} disabled={index>=originalFilms.length-1} onClick={()=>{if(index<originalFilms.length-1)onNavigate({view:'player',kind:'showcase',id:originalFilms[index+1].id});}}>Next original →</button>
  </div>
 </div>;
}
