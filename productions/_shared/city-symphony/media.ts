import {resolveAssetUrl} from '../../../src/renderer/math';
export type Asset={id:string;kind:string;seconds?:number;speed?:number};
type Entry={video?:HTMLVideoElement;image?:HTMLImageElement;last?:number};
function wait(v:HTMLVideoElement,event:string,start:()=>void,signal:AbortSignal){
 return new Promise<void>((ok,no)=>{
  let timer=0;
  const clean=()=>{clearTimeout(timer);v.removeEventListener(event,done);v.removeEventListener('error',fail);signal.removeEventListener('abort',cancel);};
  const done=()=>{clean();ok();};const fail=()=>{clean();no(Error('Video decode failed: '+v.src));};const cancel=()=>{clean();no(new DOMException('Disposed','AbortError'));};
  if(signal.aborted){cancel();return;}v.addEventListener(event,done,{once:true});v.addEventListener('error',fail,{once:true});signal.addEventListener('abort',cancel,{once:true});
  timer=window.setTimeout(()=>{clean();no(Error('Video '+event+' timed out: '+v.src));},20000);
  try{start();}catch(e){clean();no(e);}
 });
}
export class FootageBank{
 private entries=new Map<string,Entry>();
 private plans=new Map<string,Asset>();
 private pending=new Map<string,Promise<Entry>>();
 private abort=new AbortController();
 constructor(private folder:string){}
 async load(assets:Asset[]){
  for(const a of assets)this.plans.set(a.id,a);
  const response=await fetch(resolveAssetUrl(this.folder+'/asset-status.json'),{signal:this.abort.signal,cache:'no-cache'});
  if(!response.ok)throw Error('City Symphony source preparation report HTTP '+response.status);
  const receipt=await response.json() as {assets?:{id:string;status:string;error?:string}[]};
  const failures=assets.filter(a=>!receipt.assets?.some(x=>x.id===a.id&&x.status==='ready'));
  if(failures.length){const reasons=[...new Set(failures.map(a=>receipt.assets?.find(x=>x.id===a.id)?.error).filter(Boolean))];throw Error('Licensed footage not prepared: '+failures.map(a=>a.id).join(', ')+(reasons.length?' · '+reasons.join(' · '):'')+'. See '+this.folder+'/asset-status.json');}
 }
 private ensure(id:string):Promise<Entry>{
  const loaded=this.entries.get(id);if(loaded)return Promise.resolve(loaded);
  const pending=this.pending.get(id);if(pending)return pending;
  const a=this.plans.get(id);if(!a)return Promise.reject(Error('Unknown source '+id));
  const signal=this.abort.signal,url=resolveAssetUrl(this.folder+'/'+a.id+(a.kind==='image'?'.jpg':'.mp4'));
  const task=(async()=>{
   let e:Entry;
   if(a.kind==='image'){
    const im=new Image();im.src=url;await im.decode();e={image:im};
   }else{
    const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';
    try{await wait(v,'loadeddata',()=>{v.src=url;v.load();},signal);
    if(!v.videoWidth||!Number.isFinite(v.duration)||v.duration<=0)throw Error('Invalid video '+id);e={video:v};}
    catch(error){v.removeAttribute('src');v.load();throw error;}
   }
   if(signal.aborted){e.video?.removeAttribute('src');e.video?.load();throw new DOMException('Disposed','AbortError');}
   this.entries.set(id,e);return e;
  })().finally(()=>this.pending.delete(id));
  this.pending.set(id,task);return task;
 }
 async frame(id:string,t:number):Promise<CanvasImageSource>{
  const e=await this.ensure(id);if(e.image)return e.image;const v=e.video!;
  const target=Math.min(Math.max(0,v.duration-1/60),Math.max(0,(Math.floor(t*30+.00001)+.25)/30));
  if(e.last!==target||v.readyState<2){
   if(Math.abs(v.currentTime-target)>.0001||v.readyState<2)await wait(v,'seeked',()=>{v.currentTime=target;},this.abort.signal);
   if(v.readyState<2)throw Error('Decoded frame unavailable: '+id);
   e.last=target;
  }
  return v;
 }
 duration(id:string){const a=this.plans.get(id);return this.entries.get(id)?.video?.duration||((a?.seconds||1)/(a?.speed||1));}
 dispose(){this.abort.abort();for(const e of this.entries.values())if(e.video){e.video.pause();e.video.removeAttribute('src');e.video.load();}this.entries.clear();this.plans.clear();}
}
