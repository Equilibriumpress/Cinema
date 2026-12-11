import type { ProductionRenderer, RenderContext } from '../../../src/renderer/types';
import type { SceneDoc, ToonDoc } from '@anime-studio/core';
import { evaluateScene, frameToSVG } from '@anime-studio/core';
import { prepareScene } from '@anime-studio/rigid';

export type AnimeSceneFactory=()=>{doc:SceneDoc;characters:Record<string,ToonDoc>};
type Prepared=Awaited<ReturnType<typeof prepareScene>>;
// The original SVG renderer supplies every frame. Decode it into Cinema's actual export canvas.
// No DOM screenshots, remote runtime, Node tools, ffmpeg, or server in preview/export.
async function imageFromSvg(svg:string):Promise<HTMLImageElement>{
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));
 try{
  const img=new Image();
  await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(new Error('animeStudio SVG frame could not be decoded'));img.src=url;});
  return img;
 }finally{URL.revokeObjectURL(url);}
}
export function createAnimeRenderer(build:AnimeSceneFactory):ProductionRenderer{
 let scene:Prepared|null=null;
 let preparing:Promise<Prepared>|null=null;
 let generation=0,frameRequest=0;
 const ensure=async()=>{
  if(scene)return scene;
  if(!preparing){
   const {doc,characters}=build();
   const token=generation;
   preparing=prepareScene(doc,{characters}).then(s=>{
    if(token!==generation)throw Error('animeStudio renderer disposed during initialization');
    scene=s;return s;
   }).catch(e=>{if(token===generation)preparing=null;throw e;});
  }
  return preparing;
 };
 return {
  adapterId:'canvas2d',
  async initialize(){await ensure();},
  async renderFrame(time:number,context:RenderContext){
   const request=++frameRequest,token=generation;
   const sc=await ensure();
   const t=Math.max(0,Math.min(sc.duration-1/sc.doc.fps,Number.isFinite(time)?time:0));
   const svg=frameToSVG(evaluateScene(sc,t));
   const img=await imageFromSvg(svg);
   if(token!==generation||request!==frameRequest)return;
   const c=context.ctx2d||context.canvas.getContext('2d');
   if(!c)throw Error('Canvas2D unavailable for animeStudio');
   c.save();c.setTransform(1,0,0,1,0,0);
   c.fillStyle=sc.doc.background||'#f3ead8';c.fillRect(0,0,context.width,context.height);
   const scale=Math.min(context.width/sc.width,context.height/sc.height);
   c.drawImage(img,(context.width-sc.width*scale)/2,(context.height-sc.height*scale)/2,sc.width*scale,sc.height*scale);
   c.restore();
  },
  resize(){},
  dispose(){generation++;frameRequest++;scene=null;preparing=null;},
  getDiagnostics(){return ['animeStudio v0.6.2 · original core/kit/rigid · deterministic SVG → Canvas2D'];}
 };
}
