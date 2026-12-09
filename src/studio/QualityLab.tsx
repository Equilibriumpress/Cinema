import {useEffect,useRef,useState} from 'react';
import {studioRegistry} from '../registry/studioRegistry';
import {createUpstreamIframeRenderer} from '../adapters/upstreamIframeAdapter';
import {reviewTarget,type QualityTarget,type QualityReport} from './qualityReview';
const targets:QualityTarget[]=[
 ...[...studioRegistry.upstream.showcaseExamples,...studioRegistry.upstream.originalStudies].filter(e=>e.status==='browser-adapted'&&e.demoEntryUrl).map(e=>({id:e.id,title:e.title,width:e.width,height:e.height,fps:e.fps,duration:e.duration,kind:'original' as const,createRenderer:()=>createUpstreamIframeRenderer(e.demoEntryUrl!,e.width,e.height)})),
 ...studioRegistry.productions.map(p=>({id:p.manifest.id,title:p.manifest.title,width:p.manifest.width,height:p.manifest.height,fps:p.manifest.fps,duration:p.manifest.duration,kind:'production' as const,thumbnailTime:p.manifest.thumbnailTime,sampleTimes:p.manifest.scenes.slice(1).flatMap(s=>[s.start-1/p.manifest.fps,s.start+.15]),createRenderer:p.loadRenderer}))
];
const key=(t:QualityTarget)=>t.kind+':'+t.id;
function download(blob:Blob,name:string){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
export function QualityLab(){
 const [selected,setSelected]=useState('original:swiss-motion'),[probe,setProbe]=useState(false),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[report,setReport]=useState<QualityReport|null>(null),[mp4,setMp4]=useState<Blob|null>(null),[mp4Url,setMp4Url]=useState('');
 const runRef=useRef<AbortController|null>(null);
 useEffect(()=>()=>{runRef.current?.abort();runRef.current=null;},[]);
 useEffect(()=>{if(!mp4){setMp4Url('');return;}const url=URL.createObjectURL(mp4);setMp4Url(url);return()=>URL.revokeObjectURL(url);},[mp4]);
 async function run(){
  if(runRef.current)return;const t=targets.find(t=>key(t)===selected);if(!t)return;
  const ctrl=new AbortController();runRef.current=ctrl;setBusy(true);setReport(null);setMp4(null);
  try{const r=await reviewTarget(t,ctrl.signal,probe,s=>{if(runRef.current===ctrl)setStatus(s);});if(runRef.current===ctrl){setReport(r.report);setMp4(r.mp4);setStatus('Review finished. Inspect the evidence below.');}}
  catch(e){if(runRef.current===ctrl)setStatus(ctrl.signal.aborted?'Review cancelled.':String(e));}
  finally{if(runRef.current===ctrl){runRef.current=null;setBusy(false);}}
 }
 const button='rounded-md border border-white/10 px-3 py-2 text-xs font-medium text-[#F4F4F0] disabled:opacity-40';
 return <section className="space-y-4 rounded-xl border border-white/10 bg-[#121216] p-4">
 <h2 className="font-display text-lg font-semibold text-[#F4F4F0]">Cinema Quality Lab</h2>
 <p className="text-xs leading-relaxed text-[#A1A1AA]">Run five baseline frames, plus chapter-boundary and thumbnail samples for own films, and a repeated opening seek in this browser. Optional one-second silent MP4 probe uses the production exporter. These are sample checks, not full playback, audio or release certification. Nothing runs automatically.</p>
 <div className="flex flex-wrap items-center gap-3">
 <select aria-label="Quality review film" disabled={busy} value={selected} onChange={e=>{setSelected(e.target.value);setReport(null);setMp4(null);setStatus('');}} className="max-w-full rounded-md border border-white/10 bg-[#09090B] px-3 py-2 text-xs text-[#F4F4F0]">
 {(['original','production'] as const).map(kind=><optgroup key={kind} label={kind==='original'?'Original examples':'Own productions'}>{targets.filter(t=>t.kind===kind).map(t=><option key={key(t)} value={key(t)}>{t.title}</option>)}</optgroup>)}</select>
 <label className="text-xs text-[#D4D4D8] flex items-center gap-2"><input type="checkbox" checked={probe} disabled={busy} onChange={e=>setProbe(e.target.checked)}/>Include MP4 probe</label>
 <button disabled={busy} onClick={()=>void run()} className={button+' bg-[#E5A93B] !text-[#09090B]'}>Run review</button>
 {busy&&<button className={button} onClick={()=>runRef.current?.abort()}>Cancel</button>}
 </div>
 {status&&<p role="status" className="text-xs text-[#D4D4D8]">{status}</p>}
 {report&&<div className="space-y-3">
 <div className="text-xs text-[#D4D4D8] space-y-1">
 <p>Captured: {report.frames.length}/{report.expectedSamples} · {report.resolution} · repeated seek: {report.seekMatch===null?'not tested':report.seekMatch?'exact pixel hash match':'different pixels'} · varied frames: {report.varied===null?'not tested':report.varied?'yes':'no'}</p>
 <p>MP4 probe: {report.mp4.status}{report.mp4.bytes?' · '+report.mp4.bytes.toLocaleString()+' bytes':''}</p>
 {report.error&&<p className="text-rose-300">{report.error}</p>}{report.mp4.error&&<p className="text-rose-300">{report.mp4.error}</p>}
 {report.diagnostics.map((d,i)=><p key={i} className="text-[#E5A93B] break-words">{d}</p>)}
 </div>
 <div className="grid grid-cols-2 md:grid-cols-3 gap-3">{report.frames.map((f,i)=><figure key={i}><img src={f.image} alt={'Sample at '+f.time.toFixed(2)+' seconds'} className="w-full rounded-md bg-black"/><figcaption className="text-[11px] text-[#A1A1AA]">{f.time.toFixed(2)} s · {f.nonUniform?'varied pixels':'uniform / inspect'} · {f.renderMs.toFixed(1)} ms render</figcaption></figure>)}</div>
 {mp4Url&&<video controls playsInline src={mp4Url} className="max-w-full w-96 rounded-md"/>}
 <div className="flex gap-2 flex-wrap"><button className={button} onClick={()=>{const payload={...report,frames:report.frames.map(({image,...f})=>f)};download(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),report.target+'-quality-review.json');}}>Download review JSON</button>
 {mp4&&<button className={button} onClick={()=>download(mp4,report.target+'-probe.mp4')}>Download MP4 probe</button>}</div>
 </div>}
 </section>;
}
