import type {ProductionRenderer,RenderContext} from '../../src/renderer/types';
import {type Ctx,paper,ink,line,shape,oval,rect,wash,plant,paperTexture,rng} from '../_shared/storybook/engine';
import {performance,project,smooth} from '../_shared/storybook-v2/rig.js';
import {arm,hand,head} from '../_shared/storybook-v2/cel';
const W=720,H=1280;
function room(c:Ctx){
 c.fillStyle=paper;c.fillRect(0,0,W,H);wash(c,350,630,470,410,'#d7bc93',57);
 rect(c,0,373,720,399,'#e4ded0','#c5b9a7');
 for(let i=0;i<9;i++)line(c,'M '+(i*87)+' 374 v 400','#b3ac9d',1.15);
 for(let i=0;i<6;i++)line(c,'M 0 '+(373+i*69)+' Q 360 '+(375+i*69)+' 720 '+(373+i*69),'#b3ac9d',1.15);
 rect(c,26,382,183,15,'#a38b73');for(let i=0;i<3;i++){const x=42+i*53;rect(c,x,326+(i%2)*10,43,55-(i%2)*10,['#b1aa91','#c9aa8a','#a7b3a5'][i]);line(c,'M '+x+' '+(330+(i%2)*10)+' h 42',ink,1)}
 rect(c,535,350,171,13,'#b19b7c');oval(c,590,339,48,13,'#c7c8b7');shape(c,'M 542 339 Q 549 363 590 362 Q 631 363 638 339 Z','#b3b7a4');
 rect(c,0,725,720,37,'#a18d76');rect(c,0,760,720,520,'#b3b6a2');
 for(let i=0;i<5;i++){rect(c,i*145+5,784,136,380,'#c0c2ae');line(c,'M '+(i*145+55)+' 811 h 32','#776c5e',3)}
 // stove and pot
 rect(c,8,685,180,51,'#8e938a');for(let i=0;i<4;i++)oval(c,29+i*41,710,10,10,'#c4c0af');
 shape(c,'M 18 631 Q 80 616 151 631 L 138 681 Q 82 706 33 680 Z','#b7bdb5');oval(c,85,630,67,13,'#d4d7cb');oval(c,85,620,10,5,'#746c60');
 line(c,'M 19 642 q -22 -14 -17 9 q 4 10 24 5 M 151 642 q 25 -14 22 7 q -2 8 -27 8',ink,2.4);
 for(let i=0;i<3;i++){const x=574+i*42,h=54+i*9;shape(c,'M '+(x-12)+' 720 L '+(x-10)+' '+(720-h)+' L '+(x-5)+' '+(704-h)+' L '+(x+6)+' '+(704-h)+' L '+(x+11)+' '+(720-h)+' L '+(x+12)+' 720 Z',['#b5a16b','#81917a','#b79a71'][i]);rect(c,x-6,699-h,12,9,'#817464');rect(c,x-8,690-h*.24,16,24,'#e3d8b8')}
 plant(c,680,719,.65,22);
}
function counter(c:Ctx){
 shape(c,'M 0 816 Q 350 797 720 814 L 720 1034 Q 360 1050 0 1034 Z','#c3a78a',1.8);
 const r=rng(413);for(let i=0;i<39;i++){const y=837+r()*177,x=r()*650;line(c,'M '+x+' '+y+' q 25 -3 '+(30+r()*70)+' 1','rgba(119,85,60,.19)',.8)}
 shape(c,'M 209 819 L 571 813 L 604 903 L 181 910 Z','#d8b78b',1.5);line(c,'M 194 901 L 590 895','#a98b63',1);
}
function carrot(c:Ctx,count:number){
 const start=397+count*14;
 shape(c,'M '+start+' 816 Q 449 809 513 810 Q 526 818 514 826 L '+start+' 831 Q '+(start-4)+' 824 '+start+' 816 Z','#d99853',1.3,'#9b7146');
 for(let i=0;i<count;i++){const x=394+i*14;oval(c,x-4-count*1.5,839+(i%2)*4,8,11,'#e1a15e','#9b7146',1.1);oval(c,x-4-count*1.5,839+(i%2)*4,4,6,'#edb779','#b0834c',.7)}
 for(let i=0;i<3;i++)line(c,'M 516 815 q '+(12+i*7)+' '+(-17+i*8)+' '+(24+i*8)+' '+(-20+i*8),'#84926e',2.2);
}
function knife(c:Ctx,x:number,y:number){
 c.save();c.translate(x,y);
 shape(c,'M -22 -2 L 16 -1 Q 21 5 15 10 L -22 10 Q -29 5 -22 -2 Z','#796653',1.2);
 shape(c,'M 16 -1 L 111 19 Q 98 32 78 35 L 18 36 Z','#c7cbc5',1.35);
 line(c,'M 19 32 Q 73 32 105 20','#f1f0e2',1.8);oval(c,-18,4,2,2,'#d4c8ad',ink,.5);c.restore();
}
function torso(c:Ctx,p:ReturnType<typeof performance>){
 const x=p.center,y=p.shoulderY;
 c.save();c.translate(x,y);
 shape(c,'M -19 -44 L -20 -10 Q 0 7 20 -10 L 18 -44 Z','#e9b69b');
 shape(c,'M -20 -13 Q -44 -12 -65 0 Q -77 11 -71 41 L -49 58 L -40 157 Q 0 175 51 157 L 49 53 L 69 37 Q 71 8 54 -3 L 20 -13 Q 0 9 -20 -13 Z','#b9bda3',1.6);
 shape(c,'M -36 32 Q 2 47 39 30 L 47 89 Q 66 138 63 178 L -56 178 Q -60 130 -41 89 Z','#c77e69',1.6);
 line(c,'M -43 31 L -50 -5 M 38 31 L 45 -7','#a45f51',6);
 shape(c,'M -28 113 Q 1 110 28 113 L 25 147 Q 0 155 -26 147 Z','#d29077',1.1,'#aa6c59');
 const r=rng(18);for(let i=0;i<43;i++){const px=-35+r()*74,py=50+r()*108;oval(c,px,py,1.3,1.1,'rgba(247,220,184,.46)',ink,0)}
 line(c,'M -44 90 q 9 12 8 36 M 46 90 q -11 17 -8 43','#a45f51',1);
 c.restore();
}
function foreground(c:Ctx){
 shape(c,'M 43 950 Q 112 922 182 949 Q 175 1008 115 1020 Q 55 1010 43 950 Z','#aeb6a1',1.6);oval(c,113,951,69,18,'#87997b');
 const r=rng(561);for(let i=0;i<22;i++){let x=63+r()*102,y=932+r()*22;c.save();c.translate(x,y);c.rotate((r()-.5)*2);shape(c,'M -12 0 Q -6 -20 10 -13 Q 18 0 0 8 Z',i%2?'#8b9b70':'#b0b98b',.8,'#718262');line(c,'M -8 3 L 8 -9','#748668',.75);c.restore()}
 oval(c,618,982,67,28,'#d9d4bc');for(let i=0;i<4;i++){const x=582+i*23,y=971+(i%2)*10;oval(c,x,y,17,14,'#bd7160','#975c4e',1);line(c,'M '+(x-5)+' '+(y-10)+' l 5 -5 5 5','#788664',1.8)}
}
export function createRenderer():ProductionRenderer{
 let bg:HTMLCanvasElement|null=null,grain:HTMLCanvasElement|null=null;
 function prepare(){bg=document.createElement('canvas');bg.width=1080;bg.height=1920;const g=bg.getContext('2d')!;g.scale(1.5,1.5);room(g);grain=paperTexture()}
 return {adapterId:'canvas2d',initialize(){prepare()},resize(){},dispose(){bg=null;grain=null},renderFrame(time,context:RenderContext){
  const c=context.ctx2d||context.canvas.getContext('2d');if(!c)return;if(!bg)prepare();
  const p=performance(time),z=1+.025*smooth((time-11)/4);
  c.save();c.setTransform(1,0,0,1,0,0);c.fillStyle=paper;c.fillRect(0,0,context.width,context.height);
  const s=Math.min(context.width/W,context.height/H);c.translate((context.width-W*s)/2,(context.height-H*s)/2);c.scale(s,s);
  c.save();c.translate(360,650);c.scale(z,z);c.translate(-360,-650);c.drawImage(bg!,0,0,W,H);
  // Paint counter before foreground arms so wrists and fingertips never disappear underneath the surface.
  torso(c,p);
  const bl=[1.6,4.7,8.2,11.8,13.4].some(t=>Math.abs(p.t-t)<.09)?1:0;
  head(c,p.center+10+p.turn*10,p.shoulderY-104+p.lean*.18,p.turn,p.glance,p.smile,bl,p.turn<.08?'front':'quarter');
  counter(c);carrot(c,p.count);
  // The farther arm is painted first; the nearer arm overlaps naturally.
  arm(c,p.far,false);hand(c,p.support[0],p.support[1],p.t<1||p.t>12.2?'relaxed':'claw');
  arm(c,p.near,true);knife(c,p.knife[0],p.knife[1]);
  hand(c,p.hand[0],p.hand[1],p.grip>.55?'grip':'relaxed');
  foreground(c);c.restore();
  // Quiet paper above the kitchen, no subtitle over the performance.
  const g=c.createLinearGradient(0,270,0,380);g.addColorStop(0,paper);g.addColorStop(1,'rgba(244,237,223,0)');c.fillStyle=paper;c.fillRect(0,0,W,270);c.fillStyle=g;c.fillRect(0,270,W,110);
  c.fillStyle='#66584c';c.font='italic 29px Georgia';c.textAlign='center';c.fillText('A quiet moment in the kitchen',360,195,625);
  if(grain){c.save();c.globalAlpha=.8;c.drawImage(grain,0,0,W,H);c.restore()}
  c.restore();
 }};
}
