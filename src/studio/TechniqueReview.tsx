import {useEffect,useRef,useState} from 'react';
import {studioRegistry} from '../registry/studioRegistry';
import {reviewTarget,type QualityReport} from './qualityReview';
import {inspectEncoded} from './runtimeEvidence';
import {exportProductionToMp4,probeMp4ExportCapabilities,triggerFileDownload} from '../export/mp4Exporter';

type Evidence={production:string;revision:string;browser:string;timestamp:string;sample:{frames:number;expected:number;seekMatch:boolean|null;varied:boolean|null;diagnostics:string[];error:string|null};full?:{width:number;height:number;duration:number;decodedTimes:number[];bytes:number;codec:string;audioIncluded:boolean};error?:string;humanReviewed:boolean};
const revision='technique-library-6.0';
export function TechniqueReview({productionId}:{productionId:string}){
 const entry=studioRegistry.getProductionById(productionId);
 const [busy,setBusy]=useState(false),[status,setStatus]=useState(''),[evidence,setEvidence]=useState<Evidence|null>(null),[report,setReport]=useState<QualityReport|null>(null),[blob,setBlob]=useState<Blob|null>(null),[url,setUrl]=useState('');
 const runRef=useRef<AbortController|null>(null);
 useEffect(()=>()=>{const c=runRef.current;runRef.current=null;c?.abort();},[]);
 useEffect(()=>{if(!blob){setUrl('');return;}const u=URL.createObjectURL(blob);setUrl(u);return()=>URL.revokeObjectURL(u);},[blob]);
 if(!entry)return <p className="text-xs">No production available.</p>;
 const m=entry.manifest;
 async function run(full:boolean){
  if(runRef.current||!entry)return;
  const ctrl=new AbortController();runRef.current=ctrl;setBusy(true);setEvidence(null);setReport(null);setBlob(null);
  const progress=(s:string)=>{if(runRef.current===ctrl)setStatus(s);};
  let e:Evidence={production:m.id,revision,browser:navigator.userAgent,timestamp:new Date().toISOString(),sample:{frames:0,expected:0,seekMatch:null,varied:null,diagnostics:[],error:null},humanReviewed:false};
  try{
   const r=await reviewTarget({id:m.id,title:m.title,width:m.width,height:m.height,fps:m.fps,duration:m.duration,kind:'production',thumbnailTime:m.thumbnailTime,sampleTimes:m.scenes.slice(1).flatMap(s=>[s.start-1/m.fps,s.start+.15]),createRenderer:entry.loadRenderer},ctrl.signal,false,progress);
   if(runRef.current!==ctrl)return;setReport(r.report);
   e.sample={frames:r.report.frames.length,expected:r.report.expectedSamples,seekMatch:r.report.seekMatch,varied:r.report.varied,diagnostics:r.report.diagnostics,error:r.report.error};
   if(full){
    if(r.report.error||r.report.frames.length!==r.report.expectedSamples||r.report.seekMatch!==true||r.report.varied!==true)throw Error('Sample checks need review before full encoding');
    const caps=await probeMp4ExportCapabilities(m.width,m.height,m.fps,m.export.bitrate);
    if(!caps.h264Supported)throw Error(caps.reason||'H.264 unavailable');
    if(m.audio.enabled&&(!entry.loadAudio||!caps.aacSupported))throw Error('Expected AAC soundtrack unavailable; refusing silent export');
    const out=await exportProductionToMp4({title:m.title,filename:m.id+'.mp4',width:m.width,height:m.height,fps:m.fps,duration:m.duration,bitrate:m.export.bitrate,createRenderer:entry.loadRenderer,loadAudio:m.audio.enabled?entry.loadAudio:null,signal:ctrl.signal,onProgress:p=>progress(p.message)});
    if(m.audio.enabled&&!out.audioIncluded)throw Error('Soundtrack missing from encoded MP4');
    progress('Decoding native MP4 at start, middle and end…');
    const decoded=await inspectEncoded(out.blob,m,ctrl.signal);e.full={...decoded,bytes:out.byteLength,codec:out.videoCodec,audioIncluded:out.audioIncluded};
    if(runRef.current===ctrl)setBlob(out.blob);
   }
   progress(full?'Native encoding and sampled decoding complete. View and listen to the entire MP4.':'Sample review complete; not a full export.');
  }catch(err){e.error=ctrl.signal.aborted?'Cancelled':String(err);progress(e.error);}
  finally{if(runRef.current===ctrl){setEvidence(e);setBusy(false);runRef.current=null;}}
 }
 const button='rounded-md border border-white/15 px-3 py-2 text-xs disabled:opacity-40';
 return <section className="space-y-3 rounded-lg border border-white/10 p-4">
 <p className="text-sm font-medium">{m.title} · browser validation</p><p className="text-xs text-[#A1A1AA]">{m.width} × {m.height} · {m.fps} fps · {m.duration}s · {m.audio.enabled?'AAC required':'silent benchmark only'}. Results are local to this review, never a global release certificate.</p>
 <div className="flex flex-wrap gap-2"><button className={button} disabled={busy} onClick={()=>void run(false)}>Sample frames</button><button className={button} disabled={busy} onClick={()=>void run(true)}>Full MP4 validation</button>{busy&&<button className={button} onClick={()=>runRef.current?.abort()}>Cancel</button>}</div>
 {status&&<p role="status" className="text-xs break-words">{status}</p>}
 {report&&<div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{report.frames.map(f=><figure key={f.time}><img src={f.image} alt={'Frame at '+f.time+'s'}/><figcaption className="text-[11px]">{f.time.toFixed(2)}s · {f.nonUniform?'varied':'inspect'}</figcaption></figure>)}</div>}
 {evidence&&<div className="text-xs space-y-2"><p>Samples: {evidence.sample.frames}/{evidence.sample.expected} · repeat seek: {String(evidence.sample.seekMatch)}</p>{evidence.sample.diagnostics.map((d,i)=><p key={i}>{d}</p>)}{evidence.full&&<p>MP4 decoded at {evidence.full.decodedTimes.map(t=>t.toFixed(2)).join(', ')} s · {evidence.full.codec} · audio muxed: {String(evidence.full.audioIncluded)}</p>}
 {url&&<video controls playsInline src={url} className="w-full max-w-xl"/>}
 {evidence.full&&<label className="flex gap-2 items-start"><input type="checkbox" checked={evidence.humanReviewed} onChange={x=>setEvidence({...evidence,humanReviewed:x.target.checked})}/>I watched the whole export, checked the soundtrack (if expected) and inspected visual quality.</label>}
 <div className="flex flex-wrap gap-2"><button className={button} onClick={()=>triggerFileDownload(new Blob([JSON.stringify(evidence,null,2)],{type:'application/json'}),m.id+'-technique-review.json')}>Save evidence JSON</button>{blob&&<button className={button} onClick={()=>triggerFileDownload(blob,m.id+'.mp4')}>Save MP4</button>}</div></div>}
 </section>;
}
