import {resolveAssetUrl} from '../../../src/renderer/math';
export interface PhotoPlate {path:string;author:string;license:string;source:string;depth:number;opacity?:number;}
export interface PhotoLayers {draw(ctx:CanvasRenderingContext2D,width:number,height:number,travelX:number,travelY:number,zoom:number):void;dispose():void;}
/** Real separately prepared local plates, including transparent PNG foregrounds. Never substitutes missing media. */
export async function loadPhotoLayers(plates:readonly PhotoPlate[]):Promise<PhotoLayers>{
 if(plates.length<2)throw Error('At least two separately prepared photographic planes required.');
 const images=await Promise.all(plates.map(async p=>{
  if(!p.path||/^(?:[a-z]+:|\/)/i.test(p.path)||p.path.includes('..')||!p.author||!p.license||!p.source||!Number.isFinite(p.depth))throw Error('Local photo path, depth and license provenance required.');
  const img=new Image();img.src=resolveAssetUrl(p.path);await img.decode();if(!img.naturalWidth)throw Error('Photo plate missing: '+p.path);return {p,img};
 }));
 images.sort((a,b)=>a.p.depth-b.p.depth);
 return {draw(ctx,w,h,tx,ty,zoom){ctx.save();ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
  for(const {p,img} of images){const dx=tx*p.depth,dy=ty*p.depth;const scale=Math.max((w+2*Math.abs(dx))/img.naturalWidth,(h+2*Math.abs(dy))/img.naturalHeight)*Math.max(1,zoom);const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;ctx.globalAlpha=p.opacity??1;ctx.drawImage(img,(w-iw)/2+dx,(h-ih)/2+dy,iw,ih);}
  ctx.restore();
 },dispose(){images.length=0;}};
}
