import type {PhotoPlate} from '../geographic/travel-photo';
export type ArchiveRecipe={date:string;label:string;catalog:string;margin:number};
export type MontageRecipe={alternateId:string;split:number;blend:number};
export type EditorialRecipe={archive?:Record<string,ArchiveRecipe>;montage?:Record<string,MontageRecipe>;buildingReveal?:[number,number]};
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
export function montageMix(phase:number,r:MontageRecipe){const width=Math.max(.02,Math.min(.4,r.blend)),x=clamp((phase-r.split)/width+.5);return x*x*(3-2*x);}
/** An intact archival plate, not a fabricated photograph or synthetic depth. All geometry is in logical 1080×1920 coordinates. */
export function drawArchive(c:CanvasRenderingContext2D,p:PhotoPlate,weight:number,phase:number,r:ArchiveRecipe){
 if(weight<=.001)return;
 const w=1080,h=1920,m=Math.max(65,Math.min(150,r.margin)),img=p.image;
 const scale=Math.min((w-2*m-44)/img.naturalWidth,850/img.naturalHeight)*(.94+.06*clamp(phase));
 const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale,x=(w-iw)/2,y=800-ih/2;
 c.save();c.globalAlpha=clamp(weight);c.fillStyle='#182328';c.fillRect(0,0,w,h);
 const glow=c.createRadialGradient(w/2,800,60,w/2,800,800);glow.addColorStop(0,'#54605b');glow.addColorStop(1,'#182328');c.fillStyle=glow;c.fillRect(0,0,w,h);
 c.fillStyle='#e7dcc1';c.shadowColor='rgba(0,0,0,.7)';c.shadowBlur=34;c.shadowOffsetY=18;c.fillRect(x-22,y-22,iw+44,ih+44);c.shadowBlur=0;c.shadowOffsetY=0;c.drawImage(img,x,y,iw,ih);
 c.fillStyle='#e7dcc1';c.font='500 23px monospace';c.textAlign='left';c.fillText(r.catalog,m,340,w-2*m);c.fillStyle='#f0bc78';c.font='600 44px Georgia, serif';c.fillText(r.date,m,y+ih+96,w-2*m);c.fillStyle='#e7dcc1';c.font='500 25px sans-serif';c.fillText(r.label,m,y+ih+141,w-2*m);c.restore();
}
