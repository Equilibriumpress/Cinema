import {resolveAssetUrl} from '../../../src/renderer/math';
export type PhotoCredit={author:string;license:string;source:string;focus:number[]};
export type PhotoPlate={image:HTMLImageElement;credit:PhotoCredit};
export async function loadPhoto(root:string,entry:{id:string;status:string;file?:string;author?:string;license?:string;source?:string;focus?:number[];size?:number[]}):Promise<PhotoPlate|null>{
 if(entry.status!=='ready'||!entry.file||!entry.author||!entry.license||!entry.source)return null;
 const image=new Image();image.src=resolveAssetUrl(root+entry.file);
 try{await image.decode();if(entry.size&&(image.naturalWidth!==entry.size[0]||image.naturalHeight!==entry.size[1]))return null;}catch{return null;}
 return {image,credit:{author:entry.author,license:entry.license,source:entry.source,focus:entry.focus||[.5,.5]}};
}
const W=1080,H=1920;
export function makePhotoTransition(){
 const plate=document.createElement('canvas');plate.width=W;plate.height=H;
 const g=plate.getContext('2d')!;
 return (hud:CanvasRenderingContext2D,p:PhotoPlate,weight:number,anchor:[number,number],phase:number,mode:'iris'|'dissolve'|'sweep'='iris')=>{
  if(weight<=.001)return;
  // Only an authentic crop and gentle motion. No synthetic depth / invented foreground.
  const img=p.image,zoom=1.025+.055*Math.max(0,Math.min(1,phase));
  const scale=Math.max(W/img.naturalWidth,H/img.naturalHeight)*zoom,iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
  const [fx,fy]=p.credit.focus;
  const x=Math.max(W-iw,Math.min(0,W*.5-iw*fx+8*(phase-.5)));
  const y=Math.max(H-ih,Math.min(0,H*.48-ih*fy-12*(phase-.5)));
  if(weight>.999){hud.drawImage(img,x,y,iw,ih);return;}
  if(mode==='dissolve'){hud.save();hud.globalAlpha=weight;hud.drawImage(img,x,y,iw,ih);hud.restore();return;}
  g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,W,H);g.drawImage(img,x,y,iw,ih);
  const ax=Math.max(80,Math.min(W-80,anchor[0])),ay=Math.max(230,Math.min(H-300,anchor[1]));
  const max=Math.hypot(Math.max(ax,W-ax),Math.max(ay,H-ay));
  const radius=(max+150)*weight,inner=Math.max(0,radius-145);
  const grad=g.createRadialGradient(ax,ay,inner,ax,ay,Math.max(inner+.01,radius));grad.addColorStop(0,'rgba(0,0,0,1)');grad.addColorStop(1,'rgba(0,0,0,0)');
  g.globalCompositeOperation='destination-in';if(mode==='sweep'){const edge=(W+240)*weight-120;const wipe=g.createLinearGradient(edge-120,0,edge+120,0);wipe.addColorStop(0,'rgba(0,0,0,1)');wipe.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=wipe;}else g.fillStyle=grad;g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';
  hud.drawImage(plate,0,0);
 };
}
