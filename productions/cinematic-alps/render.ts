import type {ProductionRenderer,RenderContext} from '../../src/renderer/types';
import {resolveAssetUrl} from '../../src/renderer/math';
import {makeTerrain} from './terrain';
import sources from './sources.json';
import {SHOTS} from './scenes';
const W=1920,H=1080,P='landscapes/cinematic-alps/';
const ease=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
// Broad soft boundary traced from the actual Mont Blanc preview.
const ridge=[[0,.46],[.07,.51],[.17,.54],[.25,.58],[.34,.63],[.42,.65],[.46,.54],[.50,.65],[.58,.57],[.63,.65],[.69,.55],[.74,.65],[.81,.78],[.88,.70],[.94,.76],[1,.77]];
async function load(id:string){const src=sources.photos.find(p=>p.id===id)!;const img=new Image();img.src=resolveAssetUrl(P+id+'.jpg');
 try{await img.decode();}catch{throw Error('Missing licensed photo '+id+'. See landscape asset-status.json.');}
 if(![src,...(src.alternatives||[])].some(p=>img.naturalWidth===p.width&&img.naturalHeight===p.height))throw Error('Unexpected licensed photo dimensions: '+id+' ('+img.naturalWidth+'×'+img.naturalHeight+')');
 const canvas=document.createElement('canvas'),scale=Math.min(1,2560/img.naturalWidth);canvas.width=Math.round(img.naturalWidth*scale);canvas.height=Math.round(img.naturalHeight*scale);canvas.getContext('2d')!.drawImage(img,0,0,canvas.width,canvas.height);return canvas;}
function split(source:HTMLCanvasElement){const fg=document.createElement('canvas');fg.width=source.width;fg.height=source.height;const g=fg.getContext('2d')!;g.drawImage(source,0,0);
 const image=g.getImageData(0,0,fg.width,fg.height),pixels=image.data;let j=0;
 for(let x=0;x<fg.width;x++){const u=x/(fg.width-1);while(j<ridge.length-2&&u>ridge[j+1][0])j++;const a=ridge[j],b=ridge[j+1],q=Math.max(0,Math.min(1,(u-a[0])/(b[0]-a[0]))),edge=(a[1]+(b[1]-a[1])*q)*fg.height;
 for(let y=0;y<fg.height;y++){const z=ease((y-edge+12)/24);pixels[(y*fg.width+x)*4+3]=Math.round(z*255);}}g.putImageData(image,0,0);return fg;}
function cover(c:CanvasRenderingContext2D,img:HTMLCanvasElement,zoom:number,dx=0,dy=0){const s=Math.max((W+2*Math.abs(dx))/img.width,(H+2*Math.abs(dy))/img.height)*zoom,iw=img.width*s,ih=img.height*s;c.drawImage(img,(W-iw)/2+dx,(H-ih)/2+dy,iw,ih);}
export function createRenderer():ProductionRenderer{
 let cv:HTMLCanvasElement|null=null,g:CanvasRenderingContext2D|null=null,terrain:ProductionRenderer|null=null,tc:RenderContext|null=null,relief:HTMLCanvasElement|null=null,host:HTMLDivElement|null=null,foreground:HTMLCanvasElement|null=null;const photos=new Map<string,HTMLCanvasElement>();let dead=false;
 return {adapterId:'canvas2d',async initialize(ctx){dead=false;cv=ctx.canvas;g=ctx.ctx2d||cv.getContext('2d');if(!g)throw Error('Photo canvas unavailable');
  for(const p of sources.photos){const image=await load(p.id);if(dead)throw Error('Film disposed');photos.set(p.id,image);}
  foreground=split(photos.get('mont-blanc')!);const r=await makeTerrain();if(dead){r.dispose();throw Error('Film disposed');}terrain=r;
  host=document.createElement('div');const stage=document.createElement('canvas');stage.width=ctx.width;stage.height=ctx.height;host.appendChild(stage);relief=document.createElement('canvas');relief.width=ctx.width;relief.height=ctx.height;
  tc={...ctx,canvas:stage,ctx2d:null,container:host,isExporting:true};await r.initialize(tc);
 },async renderFrame(time){
  if(!g||!cv||!terrain||!tc||!relief||!foreground)return;
  const t=Math.max(0,Math.min(60,time)),n=t>=60?4:Math.max(0,SHOTS.findIndex(s=>t<s.end));const c=g;c.setTransform(cv.width/W,0,0,cv.height/H,0,0);c.globalAlpha=1;c.fillStyle='#10212c';c.fillRect(0,0,W,H);
  const drawScene=async(index:number,at:number)=>{const s=SHOTS[index],u=ease((at-s.start)/(s.end-s.start));
   if(index===1||index===4){await terrain!.renderFrame(at,tc!);await terrain!.captureCanvas!(relief!);c.drawImage(relief!,0,0,W,H);return;}
   if(index===0){cover(c,photos.get('mont-blanc')!,1.035+.035*u,-4*u,0);cover(c,foreground!,1.035+.035*u,4*u,2*u);return;}
   if(index===2){cover(c,photos.get('matterhorn')!,1.025+.055*u,-35*u,-15*u);return;}cover(c,photos.get('aletsch')!,1.025+.035*u,32*u,0);
  };
  await drawScene(n,t);
  const local=t-SHOTS[n].start;if(n>0&&local<.6){c.save();c.globalAlpha=1-ease(local/.6);await drawScene(n-1,SHOTS[n].start-1/30);c.restore();}
  c.globalAlpha=1;const grad=c.createLinearGradient(0,670,0,H);grad.addColorStop(0,'rgba(9,17,25,0)');grad.addColorStop(1,'rgba(9,17,25,.86)');c.fillStyle=grad;c.fillRect(0,670,W,410);
  c.fillStyle='#f7f3e8';c.font='500 23px monospace';c.textAlign='left';c.fillText('CINEMA LANDSCAPES / THE ALPS',90,75);c.textAlign='right';c.fillText('0'+(n+1)+' / 05',1830,75);c.textAlign='left';
  const subtitles=['Mont Blanc · From the Croix de l’Alpe','Mont Blanc · Matterhorn · Aletsch Glacier','From Gornergrat, Switzerland','Valais, Switzerland','France · Switzerland · Italy'];
  c.font=n===4?'600 56px Georgia, serif':'600 78px Georgia, serif';c.fillText(SHOTS[n].title,90,925,1740);c.font='30px sans-serif';c.fillText(subtitles[n],92,982,1740);
  c.fillStyle='#d8c49b';c.font='20px sans-serif';const credits=['Photo: LiseFaron · CC0 · Wikimedia Commons','Elevation: Mapzen / AWS Terrain Tiles','Photo: Alarris2 · CC BY 4.0 · Wikimedia Commons','Photo: Ka23 13 · CC BY 4.0 · Wikimedia Commons','Photos: LiseFaron, Alarris2, Ka23 13 · See publication credits'];c.fillText(credits[n],92,1031,1740);
  c.fillStyle='rgba(255,255,255,.25)';c.fillRect(90,1054,1740,3);c.fillStyle='#d8c49b';c.fillRect(90,1054,1740*t/60,3);
 },resize(w,h){if(cv){cv.width=w;cv.height=h;}if(tc){tc.width=w;tc.height=h;tc.canvas.width=w;tc.canvas.height=h;}if(relief){relief.width=w;relief.height=h;}terrain?.resize(w,h);},getDiagnostics(){return terrain?.getDiagnostics?.()||[];},dispose(){dead=true;terrain?.dispose();terrain=null;tc=null;host?.remove();host=null;relief=null;foreground=null;photos.clear();cv=null;g=null;}};
}
