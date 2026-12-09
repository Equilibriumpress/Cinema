import {useEffect,useRef,useState} from 'react';
import {studioRegistry} from '../registry/studioRegistry';
import {resolveAssetUrl} from '../renderer/math';
import type {ProductionRenderer,RenderContext} from '../renderer/types';
import {exportProductionToMp4} from '../export/mp4Exporter';
import {inspectEncoded} from './runtimeEvidence';
import {getGeographicQuality,setGeographicQuality,type GeographicQuality} from '../../productions/_shared/geographic/fidelity-profile';
const pairs=[{id:'lisbon-geographic-city',title:'Lisbon'},{id:'dolomites-geographic-road',title:'The Dolomites'}];
const times=[9.5,12,19.8,22,33,44,56];
type Frame={time:number;url:string;ms:number;edge:number};
type MapEntry={id:string;status:string;textureSize?:number[];nativeSourcePixels?:number[];effectiveMetersPerPixel?:number;grid?:number;error?:string};
type AssetReport={maps:MapEntry[];patches?:MapEntry[];routeMatchesPreviousPublished?:boolean;buildings?:{status:string;features?:number};route?:{status:string;distanceMeters?:number}};
const btn='rounded-md border border-white/10 px-3 py-2 text-xs text-[#F4F4F0] disabled:opacity-40';
const target=(id:string)=>studioRegistry.productions.find(p=>p.manifest.id===id);
const abort=(s:AbortSignal)=>{if(s.aborted)throw new DOMException('Review cancelled','AbortError');};
function edge(canvas:HTMLCanvasElement){
 // Same central map-area crop for each version, no titles. Contrast/detail proxy,
 // not ground-truth resolution or a visual quality certificate.
 const g=canvas.getContext('2d',{willReadFrequently:true})!,w=canvas.width,h=canvas.height;
 const x=Math.floor(w*.12),y=Math.floor(h*.22),cw=Math.floor(w*.76),ch=Math.floor(h*.40),p=g.getImageData(x,y,cw,ch).data;
 let sum=0,n=0;const lum=(i:number)=>(p[i]*77+p[i+1]*150+p[i+2]*29)/256;
 for(let j=1;j<ch-1;j+=2)for(let k=1;k<cw-1;k+=2){const i=(j*cw+k)*4;sum+=Math.abs(lum(i+4)-lum(i-4))+Math.abs(lum(i+cw*4)-lum(i-cw*4));n++;}
 return sum/Math.max(1,n);
}
async function capture(id:string,signal:AbortSignal,progress:(s:string)=>void){
 const p=target(id);if(!p)throw Error('Missing production '+id);
 const host=document.createElement('div');Object.assign(host.style,{position:'fixed',left:'-99999px',top:'0',width:'1080px',height:'1920px',pointerEvents:'none'});document.body.appendChild(host);
 const cv=document.createElement('canvas'),out=document.createElement('canvas');cv.width=out.width=1080;cv.height=out.height=1920;host.appendChild(cv);
 let r:ProductionRenderer|null=null;const frames:Frame[]=[];const cleanup=()=>{try{r?.dispose();}catch{}};
 signal.addEventListener('abort',cleanup,{once:true});
 try{abort(signal);r=await p.loadRenderer();abort(signal);const c:RenderContext={canvas:cv,ctx2d:null,container:host,width:1080,height:1920,fps:30,duration:60,pixelRatio:1,isExporting:true};await r.initialize(c);abort(signal);
 for(const t of times){progress(id+' · '+t+' s');const start=performance.now();await r.renderFrame(t,c);abort(signal);if(r.captureCanvas)await r.captureCanvas(out);else out.getContext('2d')!.drawImage(cv,0,0);
 frames.push({time:t,ms:performance.now()-start,edge:edge(out),url:out.toDataURL('image/jpeg',.94)});await new Promise<void>(ok=>setTimeout(ok,0));}
 return {frames,diagnostics:r.getDiagnostics?.()||[]};
 }finally{signal.removeEventListener('abort',cleanup);cleanup();host.remove();}
}
export function GeographicQualityLab(){
 const [expanded,setExpanded]=useState(false),[id,setId]=useState(pairs[0].id),[profile,setProfile]=useState<GeographicQuality>(()=>getGeographicQuality(true)),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[a,setA]=useState<Awaited<ReturnType<typeof capture>>|null>(null),[b,setB]=useState<Awaited<ReturnType<typeof capture>>|null>(null),[report,setReport]=useState<AssetReport|null>(null),[blob,setBlob]=useState<Blob|null>(null),[videoUrl,setVideoUrl]=useState(''),[time,setTime]=useState(0);
 const run=useRef<AbortController|null>(null);
 useEffect(()=>()=>{run.current?.abort();run.current=null;},[]);
 useEffect(()=>{setReport(null);if(!expanded)return;const ctrl=new AbortController();fetch(resolveAssetUrl('geographic/'+id+'-r2/asset-status.json'),{signal:ctrl.signal}).then(r=>{if(!r.ok)throw Error('Not published');return r.json();}).then(r=>{if(!ctrl.signal.aborted&&Array.isArray(r.maps))setReport(r);}).catch(()=>{});return()=>ctrl.abort();},[id,expanded]);
 useEffect(()=>{if(!blob){setVideoUrl('');return;}const url=URL.createObjectURL(blob);setVideoUrl(url);return()=>URL.revokeObjectURL(url);},[blob]);
 async function execute(full:boolean){
  if(run.current)return;const ctrl=new AbortController();run.current=ctrl;setBusy(true);setStatus('Preparing…');setGeographicQuality(profile);
  const progress=(s:string)=>{if(run.current===ctrl&&!ctrl.signal.aborted)setStatus(s);};
  try{
   if(full){setBlob(null);const p=target(id+'-r2');if(!p)throw Error('R2 not registered');
    const result=await exportProductionToMp4({title:p.manifest.title,filename:id+'-r2.mp4',width:1080,height:1920,fps:30,duration:60,bitrate:p.manifest.export.bitrate,createRenderer:p.loadRenderer,loadAudio:p.loadAudio,signal:ctrl.signal,onProgress:p=>progress(p.message)});
    const decoded=await inspectEncoded(result.blob,{width:1080,height:1920,duration:60,fps:30},ctrl.signal);abort(ctrl.signal);
    if(run.current===ctrl){setBlob(result.blob);setStatus('Full MP4 decoded at start/middle/end · '+decoded.duration.toFixed(2)+'s · '+(result.audioIncluded?'AAC included':'video only')+' · '+(result.byteLength/1e6).toFixed(1)+' MB');}
   }else{setA(null);setB(null);const first=await capture(id,ctrl.signal,progress);abort(ctrl.signal);if(run.current===ctrl)setA(first);const second=await capture(id+'-r2',ctrl.signal,progress);abort(ctrl.signal);if(run.current===ctrl){setB(second);setStatus('Matched native frames captured. Inspect detail and transitions.');}}
  }catch(e){if(run.current===ctrl)setStatus(ctrl.signal.aborted?'Cancelled':String(e));}finally{if(run.current===ctrl){run.current=null;setBusy(false);}}
 }
 const fa=a?.frames[time],fb=b?.frames[time];
 return <section className="space-y-3 rounded-xl border border-white/10 bg-[#121216] p-4">
 <div className="flex items-start justify-between gap-3"><div><h2 className="font-display text-lg font-semibold">Geographic Quality Lab</h2><p className="text-xs text-[#A1A1AA]">Travel Cinema R1 versus R2 · identical camera timestamps · native 1080 × 1920 frames.</p></div><button className={btn} onClick={()=>setExpanded(v=>!v)}>{expanded?'Collapse':'Open'}</button></div>
 {expanded&&<>
 <div className="text-xs text-[#D4D4D8]">Pinned Hormuz source benchmark: local 4952 × 4700 imagery, 1238 × 1175 DEM grid, 16× anisotropy, 2× supersampling, baked shadows and water mask. R2 is bounded by the actual source and GPU; not a claim of pixel parity.</div>
 <a href="https://github.com/lemomo-ai/lemo-opuscar/tree/439b98af08b04400f8fd8a8dd19cd773c0c96532/styles/map-explainer/demo" target="_blank" rel="noreferrer" className="text-xs underline text-[#E5A93B]">Original Hormuz source</a>
 <div className="flex flex-wrap gap-2"><select disabled={busy} className={btn+' bg-[#09090B]'} value={id} onChange={e=>{setId(e.target.value);setA(null);setB(null);setBlob(null);setStatus('');}}>{pairs.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select>
 <select disabled={busy} value={profile} className={btn+' bg-[#09090B]'} onChange={e=>{const p=e.target.value as GeographicQuality;setProfile(p);setGeographicQuality(p);setA(null);setB(null);setBlob(null);}}><option value="performance">Performance 1×</option><option value="high">High 1.5×</option><option value="cinema">Cinema 2×</option></select>
 <button className={btn} disabled={busy} onClick={()=>void execute(false)}>Compare native frames</button><button className={btn} disabled={busy} onClick={()=>void execute(true)}>Full R2 MP4 + decode</button>{busy&&<button className={btn} onClick={()=>run.current?.abort()}>Cancel</button>}</div>
 <p className="text-xs text-[#A1A1AA]">Profile persists for subsequent R2 players and exports in this browser. Reopen a running player after changing it. GPU caps may reduce resolution. Nothing runs automatically.</p>
 {report&&<div className="overflow-x-auto"><table className="text-xs text-left w-full"><thead><tr>{['Map','Status','Source px','Output px','m/px','Grid'].map(x=><th key={x} className="p-2">{x}</th>)}</tr></thead><tbody>{[...report.maps,...(report.patches||[])].map(m=><tr key={m.id} className="border-t border-white/10">{[m.id,m.status,m.nativeSourcePixels?.join(' × ')||'—',m.textureSize?.join(' × ')||'—',m.effectiveMetersPerPixel??'—',m.grid??'—'].map((x,i)=><td key={i} className="p-2">{x}</td>)}</tr>)}</tbody></table><p className="text-xs text-[#A1A1AA]">Buildings: {report.buildings?.status||'not requested'} {report.buildings?.features||''} · Route: {report.route?.status||'not requested'} {report.routeMatchesPreviousPublished===true?'· matches previous published hash':report.routeMatchesPreviousPublished===false?'· previous hash differs':''}</p></div>}
 {status&&<p role="status" className="text-xs break-words">{status}</p>}
 {(a||b)&&<div className="space-y-2"><select className={btn+' bg-[#09090B]'} value={time} onChange={e=>setTime(+e.target.value)}>{times.map((t,i)=><option key={t} value={i}>{t}s</option>)}</select><div className="grid grid-cols-2 gap-3">{[[fa,'R1'],[fb,'R2']].map(([f,label],i)=>{const frame=f as Frame|undefined;return <figure key={i}><figcaption>{String(label)}</figcaption>{frame&&<><a href={frame.url} download={id+'-'+label+'-'+frame.time+'.jpg'}><img className="w-full rounded-md" src={frame.url} alt={String(label)+' frame'}/></a><p className="text-xs text-[#A1A1AA]">{frame.ms.toFixed(1)} ms · edge proxy {frame.edge.toFixed(2)}</p></>}</figure>;})}</div><p className="text-xs text-[#A1A1AA]">Edge proxy is sensitive to contrast and terrain, not proof of actual satellite detail. Download frames for full-size inspection.</p>{[...(a?.diagnostics||[]),...(b?.diagnostics||[])].map((s,i)=><p key={i} className="text-xs text-[#A1A1AA] break-words">{s}</p>)}</div>}
 {videoUrl&&<div><video controls playsInline src={videoUrl} className="w-full max-w-64"/><a className="text-xs underline text-[#E5A93B]" href={videoUrl} download={id+'-r2.mp4'}>Download full MP4</a></div>}
 </>}
 </section>;
}
