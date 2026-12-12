import type {ProductionRenderer,RenderContext} from '../../../src/renderer/types';
import {FootageBank,type Asset} from './media';
import type {Shot} from './timeline';
const W=1920,H=1080,matte=21;
const ease=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
function cover(g:CanvasRenderingContext2D,img:CanvasImageSource,x:number,y:number,w:number,h:number,zoom=1,anchor=.5,contain=false){
 const v=img as HTMLVideoElement,im=img as HTMLImageElement;
 const iw=v.videoWidth||im.naturalWidth,ih=v.videoHeight||im.naturalHeight;
 if(!iw||!ih)throw Error('Media frame has no pixels');
 const scale=(contain?Math.min:Math.max)(w/iw,h/ih)*zoom;
 const dw=iw*scale,dh=ih*scale;
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.fillStyle='#080807';g.fillRect(x,y,w,h);
 g.drawImage(img,x+(w-dw)*anchor,y+(h-dh)*.5,dw,dh);g.restore();
}
export function createSymphonyRenderer(config:{folder:string;assets:Asset[];shots:Shot[];mosaic:string[];title:string}):ProductionRenderer{
 let bank:FootageBank|null=null,disposed=false,queue:Promise<void>=Promise.resolve();
 let grain:HTMLCanvasElement;
 const draw=async(t:number,c:RenderContext)=>{
  if(disposed||!bank)throw Error('City Symphony renderer disposed');
  const g=c.ctx2d||c.canvas.getContext('2d');if(!g)throw Error('Canvas unavailable');
  const s=config.shots.find(x=>t>=x.start&&t<x.end)||config.shots[config.shots.length-1],dt=Math.max(0,t-s.start),u=ease(dt/(s.end-s.start));
  // Do not touch the output canvas until all needed video seeks have resolved.
  const frames=new Map<string,CanvasImageSource>();
  if(s.mode==='grid'){
   const phase=Math.min(3,Math.floor(dt/2)),n=[2,2,3,4][phase],rows=phase===0?1:n,tick=Math.floor(dt*8+.0001);
   const ids=[...new Set(Array.from({length:n*rows},(_,i)=>config.mosaic[(i+(phase===3?tick:Math.floor(dt*2)))%config.mosaic.length]))];
   await Promise.all(ids.map(async(id)=>{const i=config.mosaic.indexOf(id),dur=bank!.duration(id);const tt=((dt*(.9+i*.10)+i*1.1)%Math.max(.5,dur-.1));frames.set(id,await bank!.frame(id,tt));}));
  }else if(s.mode==='split'){
   await Promise.all([['archive',s.offset+dt],['dam',18+dt]].map(async([id,time])=>{frames.set(String(id),await bank!.frame(String(id),Number(time)));}));
  }else if(s.mode!=='credits'){frames.set(s.asset,await bank.frame(s.asset,s.offset+dt*s.rate));}
  if(disposed)throw Error('City Symphony renderer disposed');
  g.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0);
  g.fillStyle='#000';g.fillRect(0,0,W,H);
  if(s.mode==='credits'){
   g.fillStyle='#ede8df';g.font='600 42px Arial';g.fillText('AMSTERDAM',168,410);
   g.font='24px Arial';g.fillText('A CITY IN MOTION',168,460);
   g.font='21px Arial';g.fillStyle='#b0aaa0';
   g.fillText('Footage: Quahadi · Jan Ainali · Drone Addicts',168,650);
   g.fillText('Archive: Willy Mullens / Haghefilm · Beeld & Geluid / Open Images',168,690);
   g.fillText('Night photograph: Mario Ortegon · Film adaptation: CC BY-SA 4.0',168,730);
   g.fillText('Full source credits accompany the film.',168,770);
   return;
  }
  g.save();g.beginPath();g.rect(0,matte,W,H-2*matte);g.clip();
  // Subtle warm print grade; archive remains monochrome.
  g.filter=s.asset==='archive'?'grayscale(1) contrast(1.04)':'saturate(.87) contrast(1.06)';
  if(s.mode==='grid'){
   const phase=Math.min(3,Math.floor(dt/2)),n=[2,2,3,4][phase],rows=phase===0?1:n,gap=6;
   const cw=(W-(n-1)*gap)/n,ch=(H-2*matte-(rows-1)*gap)/rows;
   const tick=Math.floor(dt*8+.0001);
   for(let i=0;i<n*rows;i++){
    const idx=(i+(phase===3?tick:Math.floor(dt*2)))%config.mosaic.length;
    const id=config.mosaic[idx];
    cover(g,frames.get(id)!,i%n*(cw+gap),matte+Math.floor(i/n)*(ch+gap),cw,ch,1+(i%3)*.035,(i%3)*.5);
   }
  }else if(s.mode==='split'){
   g.filter='grayscale(1)';cover(g,frames.get('archive')!,0,matte,957,H-2*matte,1,.5,true);
   g.filter='saturate(.87) contrast(1.06)';cover(g,frames.get('dam')!,963,matte,957,H-2*matte,1,.5);
  }else{
   const img=frames.get(s.asset)!;
   cover(g,img,0,matte,W,H-2*matte,1+((s.zoom||1)-1)*u,.5,s.asset==='archive');
  }
  g.filter='none';
  const vignette=g.createRadialGradient(W/2,H/2,360,W/2,H/2,1110);vignette.addColorStop(0,'rgba(0,0,0,0)');vignette.addColorStop(1,'rgba(0,0,0,.29)');g.fillStyle=vignette;g.fillRect(0,matte,W,H-2*matte);
  if(s.asset!=='archive'&&s.mode!=='split'){g.fillStyle='rgba(228,176,112,.025)';g.fillRect(0,matte,W,H-2*matte);}
  g.globalAlpha=.12;g.globalCompositeOperation='soft-light';g.drawImage(grain,0,0,W,H);g.globalCompositeOperation='source-over';g.globalAlpha=1;
  g.restore();
  if(s.title){const shade=g.createLinearGradient(0,0,1150,0);shade.addColorStop(0,'rgba(0,0,0,.65)');shade.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=shade;g.fillRect(0,matte,W,H-2*matte);g.fillStyle='#ede8df';g.font='600 76px Arial';g.fillText('AMSTERDAM',168,790);g.font='400 37px Arial';g.fillText('S Y M P H O N Y',172,845);g.fillStyle='#d9772f';g.fillRect(172,875,112,3);}
  if(s.asset==='harbor'&&s.start===2){g.fillStyle='#ede8df';g.font='23px Arial';g.fillText('SAIL AMSTERDAM · 2015',172,965);}
  if(s.asset==='archive'){g.fillStyle='#ede8df';g.font='26px Arial';g.fillText('1923 · OUD-AMSTERDAM',64,H-65);if(s.mode==='split')g.fillText('AMSTERDAM · 2024',1000,H-65);}
 };
 return {adapterId:'canvas2d',async initialize(){disposed=false;queue=Promise.resolve();bank=new FootageBank(config.folder);
  grain=document.createElement('canvas');grain.width=320;grain.height=180;const g=grain.getContext('2d')!,d=g.createImageData(320,180);let seed=741;for(let i=0;i<d.data.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)|0;const k=95+((seed>>>24)%66);d.data[i]=d.data[i+1]=d.data[i+2]=k;d.data[i+3]=255;}g.putImageData(d,0,0);
  try{await bank.load(config.assets);}catch(e){bank.dispose();throw e;}
 },renderFrame(t,c){const job=queue.catch(()=>{}).then(()=>draw(t,c));queue=job;return job;},resize(){},dispose(){disposed=true;bank?.dispose();bank=null;}};
}
