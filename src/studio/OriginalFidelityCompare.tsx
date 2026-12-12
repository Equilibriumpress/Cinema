import {useEffect,useRef,useState} from 'react';
import type {QualityReport} from './qualityReview';
import {findOriginalFilm} from './originalFilms';
type Verdict='matches'|'differs';
export function OriginalFidelityCompare({report,onVerdict,busy}:{report:QualityReport;onVerdict:(v:Verdict)=>void;busy:boolean}){
 const source=findOriginalFilm(report.target);
 const video=useRef<HTMLVideoElement>(null);
 const [index,setIndex]=useState(0),[ready,setReady]=useState(false),[error,setError]=useState(''),[verdicts,setVerdicts]=useState<Record<number,Verdict>>({});
 const frame=report.frames[index];
 useEffect(()=>{
  const v=video.current;
  if(!v||!frame||v.readyState<1)return;
  setReady(false);v.pause();
  const t=Math.min(frame.time,Math.max(0,v.duration-.001));
  if(!Number.isFinite(t)){setError('Reference duration unavailable.');return;}
  if(Math.abs(v.currentTime-t)<.015&&v.readyState>=2&&!v.seeking){setReady(true);return;}
  try{v.currentTime=t;}catch(e){setError(String(e));}
 },[index,frame]);
 const mark=(v:Verdict)=>{
  if(!ready||busy)return;
  const next={...verdicts,[index]:v};setVerdicts(next);
  if(Object.keys(next).length===report.frames.length)onVerdict(Object.values(next).includes('differs')?'differs':'matches');
 };
 if(!frame||!source)return null;
 return <section className="space-y-3 rounded-lg border border-white/10 p-3">
 <h3 className="text-sm font-semibold">Fidelity 4.0 · synchronized frame comparison</h3>
 <p className="text-xs text-[#A1A1AA]">Human visual review, not pixel equality. Compare composition, pose, camera, lettering, texture and missing layers. The original film is never copied into the export.</p>
 {source.mode==='inline'?<div className="grid gap-3 md:grid-cols-2">
 <figure><video ref={video} src={source.previewUrl} preload="auto" playsInline muted className="aspect-video w-full rounded bg-black object-contain" onLoadedData={()=>{const v=video.current;if(v&&frame){v.pause();const t=Math.min(frame.time,Math.max(0,v.duration-.001));if(Math.abs(v.currentTime-t)<.015&&!v.seeking)setReady(true);else v.currentTime=t;}}} onSeeking={()=>setReady(false)} onSeeked={()=>{const v=video.current;if(v&&Math.abs(v.currentTime-Math.min(frame.time,Math.max(0,v.duration-.001)))<.08)setReady(true);}} onError={()=>{setReady(false);setError('Publisher reference did not load.');}}/><figcaption className="text-xs text-[#A1A1AA]">Publisher original · {ready?'seek ready':'waiting for reference'}</figcaption></figure>
 <figure><img src={frame.image} className="aspect-video w-full rounded bg-black object-contain" alt={'Captured live frame at '+frame.time.toFixed(2)+' seconds'}/><figcaption className="text-xs text-[#A1A1AA]">Live capture · {frame.time.toFixed(2)} s</figcaption></figure></div>:<><a className="text-xs underline text-[#E5A93B]" href={source.previewUrl} target="_blank" rel="noreferrer">Open rights-restricted reference separately</a><img src={frame.image} alt="Live capture" className="w-full max-w-xl rounded"/></>}
 <div className="flex flex-wrap gap-2">{report.frames.map((f,i)=><button key={i} className={'rounded border px-2 py-1 text-xs '+(i===index?'border-[#E5A93B]':'border-white/10')} onClick={()=>{setReady(false);if(i===index){const v=video.current;if(v&&v.readyState>=2&&!v.seeking)setReady(true);}else setIndex(i);}}>{f.time.toFixed(2)}s {verdicts[i]==='matches'?'✓':verdicts[i]==='differs'?'Δ':''}</button>)}</div>
 {error&&<p role="status" className="text-xs text-rose-300">{error}</p>}
 <div className="flex flex-wrap gap-2 items-center"><button disabled={!ready||busy||!!error||!!report.error} className="rounded border border-white/15 px-3 py-2 text-xs disabled:opacity-40" onClick={()=>mark('matches')}>Frame visually matches</button><button disabled={!ready||busy||!!error||!!report.error} className="rounded border border-white/15 px-3 py-2 text-xs disabled:opacity-40" onClick={()=>mark('differs')}>Frame differs</button><span className="text-xs text-[#A1A1AA]">{Object.keys(verdicts).length}/{report.frames.length} manually compared</span></div>
 </section>;
}
