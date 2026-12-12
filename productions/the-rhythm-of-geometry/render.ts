import type {ProductionRenderer,RenderContext} from '../../src/renderer/types';
import {E,seg} from '../the-swiss-design-story/ease.js';
import {chapterReveal} from '../_shared/cinema-masters/transitions';
const W=1920,H=1080,cream='#eeeae2',ink='#17191b',red='#d52d2c';
const ease=(t:number,a:number,b:number)=>E(seg(t,a,b));
export function createRenderer():ProductionRenderer{
 let canvas:HTMLCanvasElement|null=null,g:CanvasRenderingContext2D|null=null;
 return {adapterId:'canvas2d',initialize(c:RenderContext){canvas=c.canvas;g=c.ctx2d||canvas.getContext('2d');if(!g)throw Error('Canvas unavailable');},
 renderFrame(t:number){
  if(!canvas||!g)return;const c=g;c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);c.globalAlpha=1;
  const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const circle=(x:number,y:number,r:number,color:string)=>{if(r<=0)return;c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
  const text=(s:string,x:number,y:number,size:number,color=ink)=>{c.fillStyle=color;c.font='700 '+size+'px Arial, Helvetica, sans-serif';c.textAlign='left';c.fillText(s,x,y);};
  const i=Math.min(3,Math.max(0,Math.floor(t/6))),u=t-i*6;
  rect(0,0,W,H,cream);rect(92,100,1736,3,ink);text('CINEMA / MOTION STUDY',92,76,27);text('0'+(i+1)+' / 04',1650,76,27);
  c.save();c.beginPath();c.rect(92,125,1736,755);c.clip();
  if(i===0){for(let k=0;k<8;k++)rect(92+k*248,125,1,755,'#c7c2b9');const beat=u%0.5;circle(1140,490,(252+48*(1-ease(beat,0,.32)))*ease(u,0,.5),red);text('PULSE',108,540,200);rect(110,585,620*ease(u,.5,1.5),12,ink);}
  else if(i===1){for(let k=0;k<12;k++){const q=ease(u,k*.25,k*.25+.25);const height=(110+(k%4)*120)*q;rect(100+k*145,740-height,110,height,k%3===0?red:ink);}text('SEQUENCE',108,330,160);}
  else if(i===2){text('COUNTER',108,330,150);text('POINT',108,490,150);for(let k=0;k<4;k++){const q=ease(u,k*.5,k*.5+.5);circle(1240+(k%2)*320,310+Math.floor(k/2)*320,140*q,k%2===0?red:ink);}rect(110,565,660*ease(u,2,2.5),26,red);}
  else{rect(92,145,1736,690,ink);circle(1410,490,280*ease(u,0,.5),red);text('THE RHYTHM',145,385,142,cream);text('OF GEOMETRY',145,565,142,cream);text('FORM / TIME / SOUND',150,750,36,cream);}
  chapterReveal(c,t,i*6,W,880,cream,.36);c.restore();text(['A beat establishes a visual rhythm.','Repetition creates structure.','Contrasting shapes share the beat.','The elements resolve into one composition.'][i],92,956,44);
  rect(92,1010,1736,5,'#c7c2b9');rect(92,1010,1736*Math.max(0,Math.min(1,t/24)),5,red);
 },resize(w,h){if(canvas){canvas.width=w;canvas.height=h;}},dispose(){canvas=null;g=null;}};
}
