import type {ProductionRenderer,RenderContext} from '../../src/renderer/types';
import {hash3} from '../_shared/cinema-masters/flow-seeds.js';
import {SCENARIOS,MODEL_END,THRESHOLD,voltage,crossing,peak} from '../_shared/science/synaptic-model';
import {SHOTS,DURATION} from './scenes';
const W=1920,H=1080,ink='#081821',teal='#75d9ce',gold='#efbd72',blue='#89ade8',paper='#e9efea',muted='#a5bbc4';
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(x:number)=>{x=clamp(x);return x*x*(3-2*x);};
type Pt=[number,number];
const starts:Pt[]=[[150,320],[150,500],[150,680]],ends:Pt[]=[[540,455],[540,510],[540,565]];
const crossings=SCENARIOS.map(crossing),peaks=SCENARIOS.map(peak);
export function createRenderer():ProductionRenderer{
 let canvas:HTMLCanvasElement|null=null,g:CanvasRenderingContext2D|null=null;
 return {adapterId:'canvas2d',initialize(c:RenderContext){canvas=c.canvas;g=c.ctx2d||canvas.getContext('2d');if(!g)throw Error('Canvas unavailable');},
 renderFrame(t:number){
  if(!canvas||!g)return;const c=g;c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);c.globalAlpha=1;c.setLineDash([]);c.lineCap='round';c.lineJoin='round';
  const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const text=(s:string,x:number,y:number,size:number,color=paper,weight=500)=>{c.fillStyle=color;c.font=weight+' '+size+'px Arial, sans-serif';c.textAlign='left';c.fillText(s,x,y);};
  const line=(a:Pt,b:Pt,color:string,width=2)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();};
  const dot=(x:number,y:number,r:number,color:string)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
  const glow=(x:number,y:number,r:number,color:string)=>{const a=c.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,color);a.addColorStop(1,'#08182100');c.fillStyle=a;c.fillRect(x-r,y-r,r*2,r*2);};
  const idx=Math.min(4,Math.max(0,Math.floor(t/8))),local=t-idx*8,mt=MODEL_END*clamp((local-.5)/6.7);
  const bg=c.createRadialGradient(550,500,40,550,500,1300);bg.addColorStop(0,'#12313a');bg.addColorStop(1,ink);c.fillStyle=bg;c.fillRect(0,0,W,H);
  // Seeded sparse background only, not a purported neural recording.
  for(let i=0;i<70;i++){const x=hash3(i,3,7)*W,y=hash3(i,5,8)*H;dot(x,y,1+hash3(i,9,2)*1.5,'rgba(138,190,192,.12)');}
  text('THE HUMAN MIND / NEURAL SIGNALS',90,77,26,teal,600);text('0'+(idx+1)+' / 05',1715,77,26,muted,600);line([90,106],[1830,106],'#36515a');
  text(SHOTS[idx].title,90,201,62,paper,700);
  if(idx<4){
   const s=SCENARIOS[idx],fire=crossings[idx],active=fire!==null&&mt>=fire;
   // Simplified neuron: two excitatory branches and one inhibitory contact.
   for(let j=0;j<3;j++){
    const a=starts[j],b=ends[j],color=j===2?blue:teal;
    c.strokeStyle='#456b75';c.lineWidth=7;c.beginPath();c.moveTo(...a);c.bezierCurveTo(300,a[1],385,b[1],...b);c.stroke();
    dot(a[0],a[1],18,'#274b54');text(j===2?'INHIBITORY':j===0?'EXCITATORY A':'EXCITATORY B',a[0]+34,a[1]-27,21,muted,600);
    for(const ev of s.events.filter(e=>e.input===j)){
     // Input arrives at model event time; light travels during preceding .32 units.
     const q=clamp((mt-ev.at+.32)/.32);
     if(mt>=ev.at-.32&&mt<=ev.at+.08){const u=smooth(q),v=1-u,x=v*v*v*a[0]+3*v*v*u*300+3*v*u*u*385+u*u*u*b[0],y=v*v*v*a[1]+3*v*v*u*a[1]+3*v*u*u*b[1]+u*u*u*b[1];glow(x,y,38,color);dot(x,y,10,color);}
    }
    const contact=s.events.some(e=>e.input===j&&Math.abs(mt-e.at)<.12);dot(b[0],b[1],contact?13:7,contact?color:'#456b75');
   }
   const cell=c.createRadialGradient(630,465,12,630,510,111);cell.addColorStop(0,'#497b7e');cell.addColorStop(1,'#21404b');c.fillStyle=cell;c.beginPath();c.ellipse(630,510,104,121,0,0,Math.PI*2);c.fill();c.strokeStyle=teal;c.lineWidth=3;c.stroke();dot(615,495,31,'#83a9a4');
   line([731,510],[890,510],'#456b75',12);text('AXON',753,465,24,muted,600);
   if(active&&fire!==null){const u=clamp((mt-fire)/.55);if(u<1){const x=735+u*150;glow(x,510,52,gold);dot(x,510,13,gold);}}
   text(active?'OUTPUT: SPIKE':'OUTPUT: '+(mt>3.7?'NO SPIKE':'WAITING'),100,816,32,active?gold:muted,700);
   // Normalized summed postsynaptic input, not a literal voltage trace after firing.
   const gx=1040,gy=760,gw=755,gh=490,lo=-.35,hi=1.55;
   const X=(x:number)=>gx+x/MODEL_END*gw,Y=(v:number)=>gy-(v-lo)/(hi-lo)*gh;
   text('SUMMED INPUT',gx,248,27,teal,700);
   rect(gx,gy-gh,gw,gh,'#0c222c');
   for(const v of [0,.5,1,1.5]){line([gx,Y(v)],[gx+gw,Y(v)],'#294650');text(String(v),gx-65,Y(v)+8,22,muted);}
   c.setLineDash([12,10]);line([gx,Y(THRESHOLD)],[gx+gw,Y(THRESHOLD)],gold,2.5);c.setLineDash([]);text('THRESHOLD',gx+gw-176,Y(THRESHOLD)-14,20,gold,600);
   c.beginPath();for(let i=0;i<=Math.floor(mt*100);i++){const x=i/100,y=voltage(s,x);i?c.lineTo(X(x),Y(y)):c.moveTo(X(x),Y(y));}c.lineTo(X(mt),Y(voltage(s,mt)));c.strokeStyle=teal;c.lineWidth=4;c.stroke();
   dot(X(mt),Y(voltage(s,mt)),7,teal);if(active&&fire!==null){dot(X(fire),Y(THRESHOLD),10,gold);text('Spike triggered',gx,811,26,gold,600);}
   text('Normalized input · illustrative time',gx,851,23,muted);
  }else{
   const labels=['Single input','Combined inputs','With inhibition','Repeated input'];
   for(let i=0;i<4;i++){const x=90+i*442,y=330,w=405,h=390,top=y+125,base=y+310,limit=base-145;
    rect(x,y,w,h,'#112b36');text(labels[i],x+24,y+55,29,paper,700);
    line([x+30,limit],[x+w-30,limit],gold,2);
    const q=smooth((local-.15-i*.25)/1.1),v=peaks[i];rect(x+152,base-145*v*q,105,145*v*q,teal);
    text(crossings[i]!==null?'SPIKE':'NO SPIKE',x+24,y+365,25,crossings[i]!==null?gold:muted,700);
    text('Threshold',x+26,limit-10,18,gold);
   }
   text('Excitation, inhibition and timing all matter.',90,805,40,teal,600);
  }
  line([90,900],[1830,900],'#36515a');text(SHOTS[idx].summary,90,963,34,paper);text('CONCEPTUAL MODEL / NOT MEASURED DATA',90,1030,21,muted,600);rect(90,1054,1740,3,'#36515a');rect(90,1054,1740*clamp(t/DURATION),3,teal);
 },resize(w,h){if(canvas){canvas.width=w;canvas.height=h;}},dispose(){canvas=null;g=null;},getDiagnostics(){return ['Normalized illustrative summation model; original seeded background; no measured neural data'];}};
}
