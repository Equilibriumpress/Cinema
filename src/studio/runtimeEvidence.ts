import type {QualityReport} from './qualityReview';
import {studioRegistry} from '../registry/studioRegistry';
import {createUpstreamIframeRenderer} from '../adapters/upstreamIframeAdapter';
import {exportProductionToMp4,probeMp4ExportCapabilities} from '../export/mp4Exporter';
import {prepareLicensedSoundtrack} from './licensedSoundtrack';
export const runtimeRevision='original-fidelity-4';
export const originalTargets=studioRegistry.upstream.showcaseExamples.filter(e=>e.status==='browser-adapted'&&e.demoEntryUrl);
export type ReviewMode='samples'|'probe'|'full';
export type Evidence={id:string;browser:string;revision:string;time:string;sampleStatus:'passed'|'review'|'failed';previewReady:boolean;frames:number;expected:number;seekMatch:boolean|null;varied:boolean|null;diagnostics:string[];error:string|null;probe:'not-run'|'encoded'|'failed';full:'not-run'|'decoded'|'failed';fullDetails?:{bytes:number;codec:string;width:number;height:number;duration:number;framesExpected:number;decodedTimes:number[];audioIncluded:boolean;soundtrack?:{kind:'user-supplied-licensed';name:string;sha256:string;sourceDuration:number}};fullError?:string;visual:'not-reviewed'|'matches'|'differs'};
export type EvidenceMap=Record<string,Evidence>;
const storageKey='cinema.original.runtime.evidence.'+runtimeRevision;
export function loadEvidence():EvidenceMap{
 try{const x=JSON.parse(localStorage.getItem(storageKey)||'{}') as EvidenceMap;return Object.fromEntries(Object.entries(x).filter(([id,e])=>originalTargets.some(t=>t.id===id)&&e.revision===runtimeRevision&&e.browser===navigator.userAgent));}catch{return {};}
}
export function storeEvidence(m:EvidenceMap){try{localStorage.setItem(storageKey,JSON.stringify(m));}catch{}}
export function fromReport(r:QualityReport,previous?:Evidence):Evidence{
 const sampleStatus=r.error||r.frames.length!==r.expectedSamples?'failed':r.seekMatch!==true||r.varied!==true||r.frames.some(f=>!f.nonUniform)||r.diagnostics.length?'review':'passed';
 // A fresh run invalidates older full/visual evidence if the sample result is not clean.
 const keep=sampleStatus==='passed'&&previous?.sampleStatus==='passed';
 return {id:r.target,browser:navigator.userAgent,revision:runtimeRevision,time:new Date().toISOString(),sampleStatus,previewReady:!!r.previewReady,frames:r.frames.length,expected:r.expectedSamples,seekMatch:r.seekMatch,varied:r.varied,diagnostics:r.diagnostics,error:r.error,probe:r.mp4.status==='passed'?'encoded':r.mp4.status==='failed'?'failed':keep?previous!.probe:'not-run',full:keep?previous!.full:'not-run',fullDetails:keep?previous!.fullDetails:undefined,fullError:keep?previous!.fullError:undefined,visual:'not-reviewed'};
}
function waitVideo(v:HTMLVideoElement,event:string,signal:AbortSignal,start:()=>void){
 return new Promise<void>((ok,no)=>{let timer:number;
 const clean=()=>{clearTimeout(timer);v.removeEventListener(event,done);v.removeEventListener('error',fail);signal.removeEventListener('abort',cancel);};
 const done=()=>{clean();ok();},fail=()=>{clean();no(Error('Encoded MP4 failed to decode: '+(v.error?.message||v.error?.code||'unknown error')));},cancel=()=>{clean();no(new DOMException('Review cancelled','AbortError'));};
 if(signal.aborted){cancel();return;}v.addEventListener(event,done,{once:true});v.addEventListener('error',fail,{once:true});signal.addEventListener('abort',cancel,{once:true});timer=window.setTimeout(()=>{clean();no(Error('MP4 decoder timed out at '+event));},20000);
 try{start();}catch(e){clean();no(e);}
 });
}
export async function inspectEncoded(blob:Blob,expected:{width:number;height:number;duration:number;fps:number},signal:AbortSignal){
 const url=URL.createObjectURL(blob),v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';
 const canvas=document.createElement('canvas');canvas.width=160;canvas.height=90;
 const ctx=canvas.getContext('2d',{willReadFrequently:true})!;
 try{
  await waitVideo(v,'loadeddata',signal,()=>{v.src=url;v.load();});
  if(v.videoWidth!==expected.width||v.videoHeight!==expected.height)throw Error('Encoded dimensions differ from requested native resolution');
  if(!Number.isFinite(v.duration)||Math.abs(v.duration-expected.duration)>Math.max(.15,2/expected.fps))throw Error('Encoded duration differs from timeline: '+v.duration);
  const end=Math.max(0,v.duration-2/expected.fps),times=[0,end*.5,end],decodedTimes:number[]=[];
  for(const time of times){
   if(Math.abs(v.currentTime-time)>.0001||v.readyState<2)await waitVideo(v,'seeked',signal,()=>{v.currentTime=time;});
   if(signal.aborted)throw new DOMException('Review cancelled','AbortError');
   ctx.drawImage(v,0,0,160,90);const data=ctx.getImageData(0,0,160,90).data;let min=255,max=0;
   for(let i=0;i<data.length;i+=4){const y=(data[i]*77+data[i+1]*150+data[i+2]*29)/256;min=Math.min(min,y);max=Math.max(max,y);}
   // A black opening/end fade may be legitimate. Midpoint must contain visible content;
   // visual fidelity still requires human review, never a pixel-range certificate.
   if(time===times[1]&&max-min<=3)throw Error('Decoded middle frame is uniform; inspect export');
   decodedTimes.push(v.currentTime);
  }
  return {width:v.videoWidth,height:v.videoHeight,duration:v.duration,decodedTimes};
 }finally{v.pause();v.removeAttribute('src');v.load();URL.revokeObjectURL(url);}
}
export async function fullOriginalExport(id:string,signal:AbortSignal,progress:(s:string)=>void,soundtrack?:File){
 const e=originalTargets.find(t=>t.id===id);if(!e||!e.demoEntryUrl)throw Error('No licensed live engine');
 const width=e.width-e.width%2,height=e.height-e.height%2;
 const prepared=soundtrack?await prepareLicensedSoundtrack(soundtrack,e.duration,signal):undefined;
 if(prepared&&!(await probeMp4ExportCapabilities(width,height,e.fps,7_000_000)).aacSupported)throw Error('AAC encoding is unavailable. Refusing a silent soundtrack export.');
 const r=await exportProductionToMp4({preRenderedAudioBuffer:prepared?.audio,title:e.title,filename:e.id+'-live.mp4',width,height,fps:e.fps,duration:e.duration,bitrate:7_000_000,signal,createRenderer:()=>createUpstreamIframeRenderer(e.demoEntryUrl!,e.width,e.height),onProgress:p=>progress(p.message)});
 if(prepared&&!r.audioIncluded)throw Error('Requested soundtrack was not included.');
 progress('Decoding the exported MP4 at start, middle and end…');
 const decoded=await inspectEncoded(r.blob,{width,height,duration:e.duration,fps:e.fps},signal);
 return {blob:r.blob,details:{...decoded,bytes:r.byteLength,codec:r.videoCodec,framesExpected:Math.max(1,Math.round(e.duration*e.fps)),audioIncluded:r.audioIncluded,soundtrack:prepared?.provenance}};
}
