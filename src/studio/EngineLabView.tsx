import {useEffect,useRef,useState} from 'react';
import {createUpstreamIframeRenderer} from '../adapters/upstreamIframeAdapter';
import {exportProductionToMp4} from '../export/mp4Exporter';
import type {ProductionRenderer,RenderContext} from '../renderer/types';
import type {StudioRoute} from './router';
import {engines,defaults,entryFor,makeRecipe,parseRecipe,upstreamCommit,type Engine,type Params,type Value} from './engineLabModel';
const btn='rounded-md border border-white/10 px-3 py-2 text-xs font-medium text-[#F4F4F0] hover:border-[#E5A93B] disabled:opacity-40 disabled:cursor-not-allowed';
const field='w-full rounded-md border border-white/10 bg-[#09090B] px-3 py-2 text-sm text-[#F4F4F0]';
const download=(blob:Blob,name:string)=>{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);};
type Applied={engine:Engine;params:Params;nonce:number;time:number};
export function EngineLabView({onNavigate}:{onNavigate:(r:StudioRoute)=>void}){
 const initial=engines[0];
 const [engine,setEngine]=useState(initial),[draft,setDraft]=useState<Params>(()=>defaults(initial)),[applied,setApplied]=useState<Applied>(()=>({engine:initial,params:defaults(initial),nonce:0,time:0}));
 const [clipStart,setClipStart]=useState(0),[clipLength,setClipLength]=useState(6);
 const [ready,setReady]=useState(false),[playing,setPlaying]=useState(false),[time,setTime]=useState(0),[speed,setSpeed]=useState(1),[status,setStatus]=useState(''),[diagnostics,setDiagnostics]=useState<string[]>([]),[busy,setBusy]=useState(false),[enabled,setEnabled]=useState(true);
 const stage=useRef<HTMLDivElement>(null),live=useRef<{r:ProductionRenderer;c:RenderContext}|null>(null),timeRef=useRef(0),speedRef=useRef(1),playRef=useRef(false),dirty=useRef(true),lock=useRef(false),pending=useRef<Promise<void>|null>(null),abort=useRef<AbortController|null>(null),mounted=useRef(true);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;abort.current?.abort();};},[]);
 const stop=()=>{playRef.current=false;setPlaying(false);};
 function seek(t:number){const end=applied.engine.duration-1/applied.engine.fps;timeRef.current=Math.max(0,Math.min(end,t));setTime(timeRef.current);dirty.current=true;}
 function changeSpeed(v:number){speedRef.current=v;setSpeed(v);}
 function apply(e=engine,p=draft,t=0){stop();setReady(false);setApplied(a=>({engine:e,params:{...p},nonce:a.nonce+1,time:t}));}
 function choose(id:string){const e=engines.find(x=>x.id===id);if(!e)return;setClipStart(0);setClipLength(Math.min(6,e.duration));const p=defaults(e);setEngine(e);setDraft(p);apply(e,p);}
 function edit(k:string,v:Value){setDraft(p=>({...p,[k]:v}));}
 useEffect(()=>{
  if(!enabled||!stage.current)return;
  const host=stage.current,e=applied.engine,r=createUpstreamIframeRenderer(entryFor(e,applied.params),e.width,e.height);
  const canvas=document.createElement('canvas');canvas.width=e.width;canvas.height=e.height;
  const c:RenderContext={canvas,ctx2d:null,container:host,width:e.width,height:e.height,fps:e.fps,duration:e.duration,pixelRatio:1,isExporting:false};
  let active=true,raf=0,last=0;
  setReady(false);setDiagnostics([]);setStatus('Loading original engine…');timeRef.current=applied.time;setTime(applied.time);dirty.current=true;
  const draw=async()=>{
   if(!active)return;
   try{await r.renderFrame(timeRef.current,c);if(active)setDiagnostics(r.getDiagnostics?.()||[]);}
   catch(error){if(active){playRef.current=false;setPlaying(false);setReady(false);setStatus(String(error));}throw error;}
  };
  const loop=(now:number)=>{
   if(!active)return;
   if(lock.current){last=0;raf=requestAnimationFrame(loop);return;}
   if(playRef.current){const dt=last?Math.min(.1,(now-last)/1000):0;const end=e.duration-1/e.fps;
    timeRef.current=(timeRef.current+dt*speedRef.current)%(end+1/e.fps);dirty.current=true;}
   last=now;
   if(!dirty.current){raf=requestAnimationFrame(loop);return;}
   dirty.current=false;const task=draw();pending.current=task;
   task.then(()=>{if(active)setTime(timeRef.current);}).catch(()=>{if(active){active=false;r.dispose();live.current=null;}}).finally(()=>{if(pending.current===task)pending.current=null;if(active)raf=requestAnimationFrame(loop);});
  };
  void (async()=>{try{await r.initialize(c);if(!active)return;await r.renderFrame(timeRef.current,c);if(!active)return;live.current={r,c};setDiagnostics(r.getDiagnostics?.()||[]);setReady(true);setStatus('Original engine ready.');raf=requestAnimationFrame(loop);}catch(error){if(active){setStatus(String(error));setReady(false);r.dispose();}}})();
  return()=>{active=false;cancelAnimationFrame(raf);playRef.current=false;if(live.current?.r===r)live.current=null;r.dispose();};
 },[applied,enabled]);
 const changed=JSON.stringify(draft)!==JSON.stringify(applied.params)||engine.id!==applied.engine.id;
 async function saveFrame(){
  const v=live.current;if(!v||lock.current)return;stop();lock.current=true;setBusy(true);
  try{await pending.current;await v.r.renderFrame(timeRef.current,v.c);const cv=document.createElement('canvas');cv.width=v.c.width;cv.height=v.c.height;await v.r.captureCanvas!(cv);const blob=await new Promise<Blob>((ok,no)=>cv.toBlob(b=>b?ok(b):no(Error('PNG encoding failed')),'image/png'));download(blob,applied.engine.id+'-study.png');if(mounted.current)setStatus('Frame PNG saved.');}
  catch(e){if(mounted.current)setStatus(String(e));}finally{lock.current=false;if(mounted.current)setBusy(false);}
 }
 function saveRecipe(){const recipe=makeRecipe(applied.engine,applied.params,timeRef.current,speedRef.current);download(new Blob([JSON.stringify(recipe,null,2)],{type:'application/json'}),applied.engine.id+'-engine-recipe.json');}
 async function importRecipe(file:File){try{if(file.size>65536)throw Error('Recipe too large.');const {engine:e,recipe:r}=parseRecipe(JSON.parse(await file.text()));if(!mounted.current)return;setEngine(e);setDraft(r.params);setClipStart(0);setClipLength(Math.min(6,e.duration));changeSpeed(r.speed);apply(e,r.params,r.time);}catch(e){if(mounted.current)setStatus(String(e));}}
 async function exportClip(){
  if(!ready||lock.current)return;stop();lock.current=true;setBusy(true);setReady(false);const snapshot=applied,e=snapshot.engine,url=entryFor(e,snapshot.params),ctrl=new AbortController();abort.current=ctrl;
  try{await pending.current;live.current?.r.dispose();live.current=null;setEnabled(false);setStatus('Preparing silent study export…');
   const offset=Math.min(Math.max(0,clipStart),Math.max(0,e.duration-1/e.fps));const length=Math.max(1/e.fps,Math.min(clipLength,e.duration-offset));
   const result=await exportProductionToMp4({title:e.title,filename:e.id+'-study.mp4',width:e.width,height:e.height,fps:e.fps,duration:length,bitrate:7000000,signal:ctrl.signal,createRenderer:()=>{const r=createUpstreamIframeRenderer(url,e.width,e.height);return {...r,renderFrame:(t,c)=>r.renderFrame(t+offset,c)};},onProgress:p=>{if(mounted.current)setStatus(p.message);}});
   if(mounted.current){download(result.blob,e.id+'-study.mp4');setStatus('Study MP4 saved.');}
  }catch(e){if(mounted.current)setStatus(ctrl.signal.aborted?'Export cancelled.':String(e));}
  finally{abort.current=null;lock.current=false;if(mounted.current){setBusy(false);setEnabled(true);}}
 }
 const p=applied.engine,end=p.duration-1/p.fps;
 return <div className="space-y-6 pb-12">
  <header className="border-b border-white/10 pb-5"><p className="font-mono text-xs text-[#E5A93B]">LEMO-OPUSCAR · {upstreamCommit.slice(0,8)}</p><h1 className="mt-2 text-3xl font-semibold text-[#F4F4F0]">Original Engine Lab</h1><p className="mt-2 max-w-3xl text-sm text-[#A1A1AA]">Explore actual upstream engine parameters. Select a study, adjust its supported controls and apply. The original renderer is loaded locally in an isolated iframe. No generated substitutes.</p></header>
  <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
   <div className="min-w-0 space-y-3"><div className="rounded-xl border border-white/10 bg-black overflow-hidden"><div ref={stage} className="aspect-video w-full flex items-center justify-center overflow-hidden"/></div>
   <div className="rounded-lg border border-white/10 bg-[#121216] p-3 space-y-3">
    <div className="flex flex-wrap gap-2 items-center"><button className={btn} disabled={!ready||busy} onClick={()=>{playRef.current=!playRef.current;setPlaying(playRef.current);}}>{playing?'Pause':'Play'}</button><button className={btn} disabled={!ready||busy} onClick={()=>{stop();seek(0);}}>Rewind</button><button className={btn} disabled={!ready||busy} onClick={()=>{stop();seek(timeRef.current-1/p.fps);}}>−1 frame</button><button className={btn} disabled={!ready||busy} onClick={()=>{stop();seek(timeRef.current+1/p.fps);}}>+1 frame</button><select aria-label="Preview speed" value={speed} disabled={busy} onChange={e=>changeSpeed(+e.target.value)} className="rounded-md bg-[#09090B] border border-white/10 p-2 text-xs">{[.25,.5,1,1.5,2].map(n=><option key={n} value={n}>{n}×</option>)}</select><span className="ml-auto font-mono text-xs text-[#D4D4D8]">{time.toFixed(2)} / {p.duration.toFixed(2)} s</span></div>
    <input type="range" min={0} max={Math.max(0,end)} step={1/p.fps} value={Math.min(end,time)} disabled={!ready||busy} onChange={e=>{stop();seek(+e.target.value);}} aria-label="Study time" className="w-full accent-[#E5A93B]"/>
    <div className="flex flex-wrap gap-2"><button className={btn} disabled={!ready||busy} onClick={()=>void saveFrame()}>Save PNG</button><button className={btn} disabled={!ready||busy} onClick={()=>void exportClip()}>Export silent MP4</button>{busy&&abort.current&&<button className={btn} onClick={()=>abort.current?.abort()}>Cancel export</button>}<button className={btn} disabled={busy} onClick={saveRecipe}>Save applied recipe</button><label className={btn+' cursor-pointer'}>Load recipe<input type="file" accept=".json,application/json" disabled={busy} className="sr-only" onChange={e=>{const f=e.target.files?.[0];if(f)void importRecipe(f);e.target.value='';}}/></label></div>
    <div className="flex flex-wrap items-center gap-2 text-xs"><label>Clip start (s) <input className="w-20 rounded border border-white/10 bg-[#09090B] p-1" type="number" disabled={busy} min={0} max={Math.max(0,end)} step={.1} value={clipStart} onChange={e=>setClipStart(Math.max(0,Math.min(end,Number(e.target.value)||0)))}/></label><label>Clip length (s) <input className="w-20 rounded border border-white/10 bg-[#09090B] p-1" type="number" disabled={busy} min={1/p.fps} max={p.duration} step={.1} value={clipLength} onChange={e=>setClipLength(Math.max(1/p.fps,Math.min(p.duration,Number(e.target.value)||1/p.fps)))}/></label><button className={btn} disabled={busy} onClick={()=>setClipStart(timeRef.current)}>Start at playhead</button></div>
    <p role="status" className="text-xs text-[#D4D4D8] break-words">{status}</p>{diagnostics.map((d,i)=><p key={i} className="text-xs text-[#E5A93B] break-words">{d}</p>)}
    <p className="text-[11px] text-[#A1A1AA]">Preview speed changes viewing only. MP4 uses the selected study window at its native frame rate. Some model sheets are intentionally still; capture support is not guaranteed.</p>
   </div>
   </div>
   <aside className="rounded-xl border border-white/10 bg-[#121216] p-4 space-y-4">
    <div><label className="block text-xs text-[#A1A1AA] mb-1" htmlFor="engine-choice">Original engine</label><select id="engine-choice" disabled={busy} className={field} value={engine.id} onChange={e=>choose(e.target.value)}>{engines.map(e=><option key={e.id} value={e.id}>{e.title}</option>)}</select></div>
    <p className="text-[11px] text-[#A1A1AA]">Controls map to the original source query parameters. Some apply only to the selected study mode. Apply reloads the engine once, not on each slider move.</p>
    {engine.controls.map(c=><div key={c.key} className="space-y-1"><label htmlFor={'param-'+c.key} className="block text-xs font-medium text-[#D4D4D8]">{c.label}{c.type==='number'?' · '+Number(draft[c.key]).toFixed(2):''}</label>
    {c.type==='select'?<select id={'param-'+c.key} className={field} disabled={busy} value={String(draft[c.key])} onChange={e=>edit(c.key,e.target.value)}>{c.options?.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>:c.type==='flag'?<input id={'param-'+c.key} disabled={busy} type="checkbox" checked={Boolean(draft[c.key])} onChange={e=>edit(c.key,e.target.checked)} className="accent-[#E5A93B]"/>:<input id={'param-'+c.key} disabled={busy} type="range" min={c.min} max={c.max} step={c.step} value={Number(draft[c.key])} onChange={e=>edit(c.key,+e.target.value)} className="w-full accent-[#E5A93B]"/>}</div>)}
    {!engine.controls.length&&<p className="text-xs text-[#A1A1AA]">Original engine exposes only a time-controlled drawing timeline.</p>}
    <div className="flex gap-2"><button className={btn+' bg-[#E5A93B] !text-[#09090B]'} disabled={busy} onClick={()=>apply()}>Apply parameters{changed?' •':''}</button><button className={btn} disabled={busy} onClick={()=>setDraft(defaults(engine))}>Reset</button></div>
    <div className="text-xs text-[#A1A1AA] space-y-2 border-t border-white/10 pt-3"><p>Applied: {p.title}</p><p className="break-all font-mono text-[10px]">{entryFor(p,applied.params)}</p><p>{engine.license}</p><a className="underline text-[#E5A93B]" href={engine.sourceUrl} target="_blank" rel="noreferrer">Inspect original source</a><button className="block underline" onClick={()=>onNavigate({view:'player',kind:'showcase',id:engine.parentId})}>Open parent film</button></div>
   </aside>
  </div>
 </div>;
}
