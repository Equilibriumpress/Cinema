import type {ProductionRenderer,RenderContext} from '../../src/renderer/types';
import {E,seg,snap} from './ease.js';
import {SHOTS} from './scenes';
import {chapterReveal} from '../_shared/cinema-masters/transitions';
import {resolveAssetUrl} from '../../src/renderer/math';
const W=1920,H=1080,cream='#eeeae2',ink='#17191b',red='#d52d2c';
export function createRenderer():ProductionRenderer{
 let cv:HTMLCanvasElement|null=null,g:CanvasRenderingContext2D|null=null,face:FontFace|null=null;
 const p=(t:number,a:number,b:number)=>E(seg(t,a,b));
 return {adapterId:'canvas2d',async initialize(c:RenderContext){cv=c.canvas;g=c.ctx2d||cv.getContext('2d');const url=resolveAssetUrl('upstream/demos/swiss-motion/fonts/Archivo-VF.ttf');face=new FontFace('CinemaSwissArchivo','url('+JSON.stringify(url)+')',{weight:'100 900'});await face.load();document.fonts.add(face);},
 renderFrame(t:number){if(!g||!cv)return;const c=g;c.setTransform(cv.width/W,0,0,cv.height/H,0,0);c.globalAlpha=1;c.fillStyle=cream;c.fillRect(0,0,W,H);
 const phase=SHOTS.findIndex(s=>t<s.end),i=phase<0?4:phase,u=t-SHOTS[i].start;
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const text=(s:string,x:number,y:number,size:number,color=ink,weight=700)=>{c.font=weight+' '+size+'px CinemaSwissArchivo, Arial, Helvetica, sans-serif';c.fillStyle=color;c.textAlign='left';c.fillText(s,x,y);};
 const line=(x:number,y:number,x2:number,y2:number,color='#b5b1aa',width=1)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();};
 const circ=(x:number,y:number,r:number,color:string)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();};
 text('CINEMA MASTERS / DESIGN',90,72,25,ink,600);text('0'+(i+1)+' / 05',1690,72,25,ink,600);line(90,95,1830,95,ink,2);
 // 12-column editorial grid, only visible where it explains structure.
 const col=145;
 if(i===0||i===1){c.globalAlpha=i===0?.75:.4;for(let k=0;k<=12;k++)line(90+k*col,120,90+k*col,845*p(u,0,1.3)+120);for(let k=0;k<6;k++)line(90,180+k*125,90+1740*p(u,0,1.3),180+k*125);c.globalAlpha=1;}
 if(i===0){
  const q=p(u,.1,1.1);rect(90,165,1740*q,110,red);
  c.save();c.beginPath();c.rect(90,300,1740,430);c.clip();text('SWISS',90-(1-p(u,.6,1.7))*850,570,290);text('DESIGN',90+(1-p(u,1.2,2.1))*1200,820,245);c.restore();
  c.globalAlpha=p(u,.7,1.2);text('ORDER / CLARITY / FORM',1050,250,42,cream,600);c.globalAlpha=1;
 }else if(i===1){
  for(const [j,label] of ['Light','Regular','Bold'].entries()){
   const q=p(u,j*.7,j*.7+.8),y=320+j*205;line(90,y+27,1830,y+27,'#92918d');c.globalAlpha=q;text('Aa',90+(1-q)*160,y,180,ink,[300,400,700][j]);text(label,760,y-20,78,ink,[300,400,700][j]);c.globalAlpha=1;
  }
  rect(1520,205,310,620*p(u,2,3),red);
 }else if(i===2){
  const q=p(u,0,1.6),a=snap(u,4,1);
  circ(1350-220*a,470,315*q,red);
  text('ASYM',90,390,220);text('METRY',90,630,220);
  rect(90,690,720*p(u,1,2),22,ink);text('A composition need not be centred.',90,805,44,ink,400);
 }else if(i===3){
  const q=p(u,.5,5);for(let r=0;r<4;r++)for(let k=0;k<9;k++){const a=(r*9+k)/36;if(a<1-q||k===1&&r===1){c.globalAlpha=k===1&&r===1?1:1-q;rect(90+k*193,155+r*165,150,122,k%3===0?red:ink);}}c.globalAlpha=1;
  c.globalAlpha=p(u,3.8,5.3);text('Space',90+500*q,530,210);text('makes the subject visible.',90+500*q,620,49,ink,400);c.globalAlpha=1;
 }else{
  const q=p(u,0,1.2);rect(90,145,1740,700,ink);circ(1420,495,310*q,red);text('SWISS',135,425,200,cream);text('DESIGN',135,645,200,cream);text('GRID / TYPE / CONTRAST / SPACE',145,790,34,cream,600);
 }
 line(90,885,1830,885,ink,2);text(['The grid establishes order.','Type sets the hierarchy.','Asymmetry creates balance.','Space directs attention.','Clarity is a design decision.'][i],90,963,50,ink,600);
 c.save();c.beginPath();c.rect(90,110,1740,760);c.clip();chapterReveal(c,t,SHOTS[i].start,W,870,i===2?red:cream,.36);c.restore();
 text('THE SWISS DESIGN STORY',90,1035,24,ink,600);rect(90,1054,1740,3,'#c7c2b9');rect(90,1054,1740*Math.max(0,Math.min(1,t/50)),3,red);
 },resize(w:number,h:number){if(cv){cv.width=w;cv.height=h;}},dispose(){if(face)document.fonts.delete(face);face=null;cv=null;g=null;}};
}
