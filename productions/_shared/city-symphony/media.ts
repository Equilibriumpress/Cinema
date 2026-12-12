import {resolveAssetUrl} from '../../../src/renderer/math';
export type Asset={id:string;kind:string};
type Entry={video?:HTMLVideoElement;image?:HTMLImageElement;last?:number};
function wait(v:HTMLVideoElement,event:string,start:()=>void,signal:AbortSignal){
 return new Promise<void>((ok,no)=>{
  let timer=0;
  const clean=()=>{clearTimeout(timer);v.removeEventListener(event,done);v.removeEventListener('error',fail);signal.removeEventListener('abort',cancel);};
  const done=()=>{clean();ok();};const fail=()=>{clean();no(Error('Video decode failed: '+v.src));};const cancel=()=>{clean();no(new DOMException('Disposed','AbortError'));};
  if(signal.aborted){cancel();return;}v.addEventListener(event,done,{once:true});v.addEventListener('error',fail,{once:true});signal.addEventListener('abort',cancel,{once:true});
  timer=window.setTimeout(()=>{clean();no(Error('Video '+event+' timed out: '+v.src));},15000);
  try{start();}catch(e){clean();no(e);}
 });
}
export class FootageBank{
 private entries=new Map<string,Entry>();
 private abort=new AbortController();
 constructor(private folder:string){}
 async load(assets:Asset[]){
  const signal=this.abort.signal;
  await Promise.all(assets.map(async a=>{
   const url=resolveAssetUrl(this.folder+'/'+a.id+(a.kind==='image'?'.jpg':'.mp4'));
   if(a.kind==='image'){
    const im=new Image();this.entries.set(a.id,{image:im});im.src=url;await im.decode();if(signal.aborted)throw new DOMException('Disposed','AbortError');
   }else{
    const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';this.entries.set(a.id,{video:v});
    await wait(v,'loadeddata',()=>{v.src=url;v.load();},signal);
    if(!v.videoWidth||!Number.isFinite(v.duration)||v.duration<=0)throw Error('Invalid video '+a.id);
   }
  }));
 }
 async frame(id:string,t:number):Promise<CanvasImageSource>{
  const e=this.entries.get(id);if(!e)throw Error('Missing media '+id);
  if(e.image)return e.image;
  const v=e.video!;
  // Prepared source clips use constant 30fps. Seek inside the selected frame.
  const target=Math.min(Math.max(0,v.duration-1/60),Math.max(0,(Math.floor(t*30+.00001)+.25)/30));
  if(e.last!==target||v.readyState<2){
   if(Math.abs(v.currentTime-target)>.0001||v.readyState<2)await wait(v,'seeked',()=>{v.currentTime=target;},this.abort.signal);
   if(v.readyState<2)throw Error('Decoded frame unavailable: '+id);
   e.last=target;
  }
  return v;
 }
 duration(id:string){return this.entries.get(id)?.video?.duration||1;}
 dispose(){this.abort.abort();for(const e of this.entries.values())if(e.video){e.video.pause();e.video.removeAttribute('src');e.video.load();}this.entries.clear();}
}
