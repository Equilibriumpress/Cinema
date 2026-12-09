import {useEffect,useRef,useState} from 'react';
import {createUpstreamIframeRenderer} from '../adapters/upstreamIframeAdapter';
import {reviewTarget,type QualityReport} from './qualityReview';
import {findOriginalFilm} from './originalFilms';
import {originalTargets,loadEvidence,storeEvidence,fromReport,fullOriginalExport,runtimeRevision,type Evidence,type EvidenceMap,type ReviewMode} from './runtimeEvidence';
const btn='rounded-md border border-white/10 px-3 py-2 text-xs text-[#F4F4F0] hover:border-[#E5A93B] disabled:opacity-40';
const field='rounded-md border border-white/10 bg-[#09090B] p-2 text-xs text-[#F4F4F0] max-w-full';
function download(b:Blob,name:string){const url=URL.createObjectURL(b),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);}
export function OriginalRuntimeReview(){
 const [expanded,setExpanded]=useState(false),[selected,setSelected]=useState(originalTargets[0]?.id||''),[mode,setMode]=useState<ReviewMode>('samples'),[evidence,setEvidence]=useState<EvidenceMap>(loadEvidence),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[active,setActive]=useState(''),[report,setReport]=useState<QualityReport|null>(null),[output,setOutput]=useState<Blob|null>(null),[outputUrl,setOutputUrl]=useState('');
 const run=useRef<AbortController|null>(null),originalVideo=useRef<HTMLVideoElement>(null),latest=useRef(evidence);
 useEffect(()=>()=>{run.current?.abort();run.current=null;},[]);
 useEffect(()=>{if(!output){setOutputUrl('');return;}const url=URL.createObjectURL(output);setOutputUrl(url);return()=>URL.revokeObjectURL(url);},[output]);
 function put(e:Evidence){const m={...latest.current,[e.id]:e};latest.current=m;storeEvidence(m);setEvidence(m);}
 async function execute(ids:string[]){
  if(run.current||!ids.length)return;const controller=new AbortController();run.current=controller;setBusy(true);setOutput(null);setReport(null);
  const alive=()=>run.current===controller&&!controller.signal.aborted;
  try{
   for(let i=0;i<ids.length;i++){
    if(!alive())break;const e=originalTargets.find(t=>t.id===ids[i]);if(!e||!e.demoEntryUrl)continue;
    setActive(e.id);setSelected(e.id);setReport(null);setOutput(null);
    const progress=(s:string)=>{if(alive())setStatus((i+1)+'/'+ids.length+' · '+e.title+' · '+s);};
    try{
     const r=await reviewTarget({id:e.id,title:e.title,width:e.width,height:e.height,fps:e.fps,duration:e.duration,kind:'original',createRenderer:()=>createUpstreamIframeRenderer(e.demoEntryUrl!,e.width,e.height)},controller.signal,mode==='probe',progress);
     if(!alive())break;
     let item=fromReport(r.report,latest.current[e.id]);put(item);setReport(r.report);
     if(r.mp4)setOutput(r.mp4);
     if(mode==='full'&&item.sampleStatus!=='failed'){
      try{const result=await fullOriginalExport(e.id,controller.signal,progress);if(!alive())break;item={...item,full:'decoded',fullDetails:result.details,fullError:undefined,time:new Date().toISOString()};put(item);setOutput(result.blob);}
      catch(err){if(!alive())break;put({...item,full:'failed',fullDetails:undefined,fullError:String(err)});}
     }
    }catch(err){if(!alive())break;put({id:e.id,browser:navigator.userAgent,revision:runtimeRevision,time:new Date().toISOString(),sampleStatus:'failed',previewReady:false,frames:0,expected:5,seekMatch:null,varied:null,diagnostics:[],error:String(err),probe:'not-run',full:'not-run',visual:'not-reviewed'});}
    // Yield and release each renderer before loading the next; only last result retained.
    await new Promise<void>(r=>setTimeout(r,0));
   }
   if(run.current===controller)setStatus(controller.signal.aborted?'Review stopped. Completed evidence retained.':'Review completed. Inspect per-film evidence and compare with original.');
  }finally{if(run.current===controller){run.current=null;setBusy(false);}}
 }
 const values=Object.values(evidence),current=evidence[selected],source=findOriginalFilm(report?.target||selected);
 const remaining=originalTargets.filter(t=>{const e=evidence[t.id];return mode==='full'?e?.full!=='decoded':mode==='probe'?e?.probe!=='encoded':!e||e.sampleStatus!=='passed';}).map(t=>t.id);
 return <section className="space-y-4 rounded-xl border border-white/10 bg-[#121216] p-4">
  <div className="flex items-start justify-between gap-3"><div><h2 className="font-display text-lg font-semibold text-[#F4F4F0]">Original Runtime Completion</h2><p className="text-xs text-[#A1A1AA] mt-1">Browser-local evidence for all {originalTargets.length} live original engines. No checks run automatically. Full MP4 uses native resolution, native frame rate and every timeline frame, then decodes three positions.</p></div><button className={btn} aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?'Collapse':'Open review'}</button></div>
  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">{[['Sampled',values.length],['Clean samples',values.filter(e=>e.sampleStatus==='passed').length],['MP4 probe encoded',values.filter(e=>e.probe==='encoded').length],['Full MP4 decoded',values.filter(e=>e.full==='decoded').length]].map(([label,n])=><div key={label} className="rounded-md bg-[#09090B] p-3"><p className="text-[#A1A1AA]">{label}</p><p className="text-xl text-[#F4F4F0] font-mono">{n}/{originalTargets.length}</p></div>)}</div>
  {expanded&&<>
   <div className="flex flex-wrap gap-2 items-center">
    <select className={field} aria-label="Original film to review" value={selected} disabled={busy} onChange={e=>{setSelected(e.target.value);setReport(null);setOutput(null);}}>{originalTargets.map(e=><option key={e.id} value={e.id}>{e.styleName} · {e.title}</option>)}</select>
    <select className={field} aria-label="Review depth" value={mode} disabled={busy} onChange={e=>setMode(e.target.value as ReviewMode)}><option value="samples">5 samples + repeat seek</option><option value="probe">Samples + 1-second MP4</option><option value="full">Samples + full native MP4</option></select>
    <button className={btn+' bg-[#E5A93B] !text-[#09090B]'} disabled={busy||!selected} onClick={()=>void execute([selected])}>Review selected</button>
    <button className={btn} disabled={busy||!remaining.length} onClick={()=>void execute(remaining)}>Review remaining ({remaining.length})</button>
    {busy&&<button className={btn} onClick={()=>run.current?.abort()}>Stop</button>}
    <button className={btn} onClick={()=>download(new Blob([JSON.stringify({revision:runtimeRevision,browser:navigator.userAgent,total:originalTargets.length,evidence:latest.current},null,2)],{type:'application/json'}),'cinema-original-runtime-evidence.json')}>Download evidence</button>
    <button className={btn} disabled={busy} onClick={()=>{latest.current={};setEvidence({});storeEvidence({});setReport(null);setOutput(null);}}>Clear local evidence</button>
   </div>
   <p className="text-[11px] text-[#A1A1AA]">Full exports are silent live-engine renders, not copies of the original soundtrack. A decoded export is technical evidence, not proof of original visual or audio fidelity. A batch retains only the latest clip, and completed reports stay in this browser.</p>
   {status&&<p role="status" className="text-xs text-[#D4D4D8] break-words">{status}</p>}
   {current&&<div className="rounded-md border border-white/10 p-3 text-xs space-y-1 text-[#D4D4D8]"><p>Live render: {current.previewReady?'render returned':'not established'} · Frame capture: {current.frames}/{current.expected} · Samples: {current.sampleStatus} · MP4 probe: {current.probe} · Full MP4: {current.full}</p>{current.fullDetails&&<p>{current.fullDetails.width}×{current.fullDetails.height} · {current.fullDetails.duration.toFixed(2)} s · {current.fullDetails.framesExpected} requested frames · {current.fullDetails.bytes.toLocaleString()} bytes</p>}{current.error&&<p className="text-rose-300">{current.error}</p>}{current.fullError&&<p className="text-rose-300">{current.fullError}</p>}{current.diagnostics.map((d,i)=><p key={i} className="text-[#E5A93B] break-words">{d}</p>)}</div>}
   {report&&<div className="space-y-3"><h3 className="text-sm font-semibold">Compare original picture</h3>{source?.mode==='inline'?<video ref={originalVideo} key={source.id} src={source.previewUrl} controls playsInline preload="metadata" className="w-full max-w-xl rounded-md bg-black"/>:source&&<a href={source.previewUrl} target="_blank" rel="noreferrer" className="text-xs underline text-[#E5A93B]">Watch publisher reference separately (rights limitation)</a>}
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">{report.frames.map(f=><figure key={f.time}><img src={f.image} alt={'Live frame at '+f.time.toFixed(2)+'s'} className="w-full rounded-md bg-black"/><figcaption className="text-[11px] text-[#A1A1AA]">{f.time.toFixed(2)} s · {f.nonUniform?'varied pixels':'uniform frame'}</figcaption>{source?.mode==='inline'&&<button className="text-xs underline text-[#E5A93B]" onClick={()=>{const v=originalVideo.current;if(v&&Number.isFinite(v.duration)){v.pause();v.currentTime=Math.min(f.time,v.duration);}}}>Seek original here</button>}</figure>)}</div>
    {outputUrl&&<div className="space-y-2"><video src={outputUrl} controls playsInline className="w-full max-w-xl rounded-md"/><button className={btn} onClick={()=>{if(output)download(output,report.target+(current?.full==='decoded'&&mode==='full'?'-full-live.mp4':'-probe.mp4'));}}>Download latest MP4</button></div>}
    {!busy&&current&&current.sampleStatus!=='failed'&&<div className="flex flex-wrap gap-2"><button className={btn} onClick={()=>put({...current,visual:'matches'})}>Mark visually matches</button><button className={btn} onClick={()=>put({...current,visual:'differs'})}>Mark visual differences</button></div>}
   </div>}
   <div className="overflow-x-auto max-h-[460px] overflow-y-auto"><table className="w-full text-left text-xs text-[#D4D4D8]"><thead className="sticky top-0 bg-[#121216] text-[#A1A1AA]"><tr>{['Original','Render','Capture / seek','Probe','Full MP4','Visual review'].map(x=><th key={x} className="p-2 whitespace-nowrap">{x}</th>)}</tr></thead><tbody>{originalTargets.map(t=>{const e=evidence[t.id];return <tr key={t.id} className={'border-t border-white/10 '+(active===t.id&&busy?'bg-white/5':'')}><td className="p-2"><button disabled={busy} className="text-[#E5A93B] text-left underline" onClick={()=>{setSelected(t.id);setReport(null);setOutput(null);}}>{t.styleName}</button></td><td className="p-2">{e?e.previewReady?'returned':'failed':'unverified'}</td><td className="p-2">{e?e.sampleStatus+' '+e.frames+'/'+e.expected:'unverified'}</td><td className="p-2">{e?.probe||'not-run'}</td><td className="p-2">{e?.full||'not-run'}</td><td className="p-2">{e?.visual||'not-reviewed'}</td></tr>;})}</tbody></table></div>
  </>}
 </section>;
}
