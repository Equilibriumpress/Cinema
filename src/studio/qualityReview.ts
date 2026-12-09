import type {ProductionRenderer,RenderContext} from '../renderer/types';
import {exportProductionToMp4} from '../export/mp4Exporter';
export interface QualityTarget {
 id:string;title:string;width:number;height:number;fps:number;duration:number;kind:'production'|'original';sampleTimes?:number[];thumbnailTime?:number;
 createRenderer:()=>ProductionRenderer|Promise<ProductionRenderer>;
}
export interface QualityFrame {time:number;hash:string;nonUniform:boolean;image:string;renderMs:number;captureMs:number;}
export interface QualityReport {previewReady?:boolean;target:string;kind:string;browser:string;timestamp:string;resolution:string;expectedSamples:number;frames:QualityFrame[];repeatHash:string|null;seekMatch:boolean|null;varied:boolean|null;diagnostics:string[];error:string|null;mp4:{status:'not-requested'|'passed'|'failed';bytes?:number;codec?:string;error?:string;duration?:number};}
function abort(signal:AbortSignal){if(signal.aborted)throw new DOMException('Review cancelled','AbortError');}
function inspect(c:HTMLCanvasElement){
 const ctx=c.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Capture context unavailable');
 const bytes=ctx.getImageData(0,0,c.width,c.height).data;
 let hash=2166136261,lo=255,hi=0;
 for(let i=0;i<bytes.length;i++){hash=Math.imul(hash^bytes[i],16777619);if(i%4!==3){lo=Math.min(lo,bytes[i]);hi=Math.max(hi,bytes[i]);}}
 // Check variation between pixel colours, not merely different channels of a solid colour.
 let min=255,max=0;
 for(let i=0;i<bytes.length;i+=4){const y=(bytes[i]*77+bytes[i+1]*150+bytes[i+2]*29)/256;min=Math.min(min,y);max=Math.max(max,y);}
 return {hash:(hash>>>0).toString(16).padStart(8,'0'),nonUniform:max-min>3&&hi-lo>3};
}
export async function reviewTarget(target:QualityTarget,signal:AbortSignal,probe:boolean,progress:(s:string)=>void):Promise<{report:QualityReport;mp4:Blob|null}>{
 const scale=Math.min(1,640/target.width,640/target.height);
 const width=Math.max(2,Math.round(target.width*scale/2)*2),height=Math.max(2,Math.round(target.height*scale/2)*2);
 const report:QualityReport={target:target.id,kind:target.kind,browser:navigator.userAgent,timestamp:new Date().toISOString(),resolution:width+' × '+height,expectedSamples:5,frames:[],repeatHash:null,seekMatch:null,varied:null,diagnostics:[],error:null,mp4:{status:'not-requested'}};
 let mp4:Blob|null=null,renderer:ProductionRenderer|null=null;
 const host=document.createElement('div');Object.assign(host.style,{position:'fixed',left:'-99999px',top:'0',width:width+'px',height:height+'px',overflow:'hidden',pointerEvents:'none'});document.body.appendChild(host);
 const stage=document.createElement('canvas');stage.width=width;stage.height=height;host.appendChild(stage);
 const capture=document.createElement('canvas');capture.width=width;capture.height=height;
 const disposeOnAbort=()=>{try{renderer?.dispose();}catch{}};
 signal.addEventListener('abort',disposeOnAbort,{once:true});
 try {
  abort(signal);progress('Loading renderer and assets…');renderer=await target.createRenderer();abort(signal);
  const c:RenderContext={canvas:stage,ctx2d:renderer.adapterId==='canvas2d'?stage.getContext('2d'):null,container:host,width,height,fps:target.fps,duration:target.duration,pixelRatio:1,isExporting:true};
  await renderer.initialize(c);abort(signal);
  const last=Math.max(0,target.duration-1/target.fps),first=Math.min(.5,last);
  const clampTime=(t:number)=>Math.max(0,Math.min(last,t));
  const times=[...new Set([first,last*.25,last*.5,last*.75,last,...(target.sampleTimes||[]),...(target.thumbnailTime===undefined?[]:[target.thumbnailTime])].filter(Number.isFinite).map(t=>Number(clampTime(t).toFixed(4))))].sort((a,b)=>a-b);
  report.expectedSamples=times.length;
  const sample=async(time:number,save:boolean)=>{
   abort(signal);const started=performance.now();await renderer!.renderFrame(time,c);report.previewReady=true;const renderMs=performance.now()-started;abort(signal);const captureStart=performance.now();
   const ctx=capture.getContext('2d');if(!ctx)throw Error('Capture unavailable');ctx.clearRect(0,0,width,height);
   if(renderer!.captureCanvas)await renderer!.captureCanvas(capture);else ctx.drawImage(stage,0,0,width,height);
   const result=inspect(capture);const captureMs=performance.now()-captureStart;if(save)report.frames.push({time,...result,renderMs,captureMs,image:capture.toDataURL('image/png')});
   return result.hash;
  };
  for(const time of times){progress('Sampling '+time.toFixed(2)+' s…');await sample(time,true);await new Promise<void>(r=>setTimeout(r,0));}
  progress('Repeating opening seek…');report.repeatHash=await sample(Number(first.toFixed(4)),false);report.seekMatch=report.repeatHash===report.frames.find(f=>Math.abs(f.time-first)<.0002)?.hash;report.varied=new Set(report.frames.map(f=>f.hash)).size>1;
  report.diagnostics=renderer.getDiagnostics?.()||[];
 }catch(e){if(signal.aborted)throw e;report.error=e instanceof Error?e.message:String(e);report.diagnostics=renderer?.getDiagnostics?.()||[];}
 finally{signal.removeEventListener('abort',disposeOnAbort);try{renderer?.dispose();}catch{}host.remove();}
 if(probe&&!report.error){
  abort(signal);progress('Encoding one-second silent MP4 probe…');
  try {
   // Use real shared H.264 muxer. Offset the sample into the middle of the film, retaining full film duration for the renderer.
   const offset=Math.max(0,Math.min(target.duration*.5,target.duration-1)),duration=Math.min(1,target.duration);
   const encoded=await exportProductionToMp4({title:target.title+' probe',filename:target.id+'-probe.mp4',width,height,fps:target.fps,duration,bitrate:2500000,signal,createRenderer:async()=>{
    const r=await target.createRenderer();return {adapterId:r.adapterId,initialize(c){return r.initialize({...c,duration:target.duration});},renderFrame(t,c){return r.renderFrame(t+offset,{...c,duration:target.duration});},resize(w,h){r.resize(w,h);},dispose(){r.dispose();},...(r.captureCanvas?{captureCanvas(c:HTMLCanvasElement){return r.captureCanvas!(c);}}:{})};
   },onProgress:p=>progress('MP4 probe: '+p.message)});
   mp4=encoded.blob;report.mp4={status:'passed',bytes:encoded.byteLength,codec:encoded.videoCodec,duration};
  }catch(e){if(signal.aborted)throw e;report.mp4={status:'failed',error:e instanceof Error?e.message:String(e)};}
 }
 return {report,mp4};
}
