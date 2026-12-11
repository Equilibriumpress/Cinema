// Original deterministic pen-and-wash character kit. Logical canvas: 720 × 1280.
export type Ctx = CanvasRenderingContext2D;
export type Point = [number, number];
export const ink = '#51443c', paper = '#f4eddf', skin = '#e9b69b', hair = '#755744', shirt = '#c77e69', sage = '#91a48b', slate = '#7e929f';
export const clamp = (x:number) => Math.max(0,Math.min(1,x));
export const smooth = (x:number) => {const u=clamp(x);return u*u*(3-2*u)};
export const mix = (a:number,b:number,u:number) => a+(b-a)*u;
export function rng(seed:number){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296}}
export function line(c:Ctx,d:string,color=ink,w=1.6){c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.lineJoin='round';c.stroke(new Path2D(d))}
export function shape(c:Ctx,d:string,color:string,w=1.5,edge=ink,boil=0){
  const p=new Path2D(d);
  c.fillStyle=color;c.fill(p);
  c.save();c.globalAlpha=.13;c.translate(-1.3,1.8);c.fillStyle=edge;c.fill(p);c.restore();
  c.strokeStyle=edge;c.lineWidth=w;c.lineJoin='round';c.lineCap='round';c.stroke(p);
  if(w>0){c.save();c.globalAlpha=.22;c.translate(boil*.8+.8,-.7);c.lineWidth=.65;c.stroke(p);c.restore()}
}
export function oval(c:Ctx,x:number,y:number,rx:number,ry:number,color:string,edge=ink,w=1.3){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();if(w>0){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
}
export function rect(c:Ctx,x:number,y:number,w:number,h:number,color:string,edge=ink){
  shape(c,'M '+x+' '+y+' L '+(x+w)+' '+(y+1)+' L '+(x+w-1)+' '+(y+h)+' L '+(x+1)+' '+(y+h-2)+' Z',color,1.2,edge);
}
export function wash(c:Ctx,x:number,y:number,rx:number,ry:number,color:string,seed:number){
  const r=rng(seed);
  c.save();c.translate(x,y);c.scale(rx,ry);
  for(let n=0;n<9;n++){c.beginPath();for(let i=0;i<32;i++){const a=i/32*Math.PI*2,rad=.68+r()*.26;const px=Math.cos(a)*rad+(r()-.5)*.11,py=Math.sin(a)*rad+(r()-.5)*.11;if(i===0)c.moveTo(px,py);else c.lineTo(px,py)}c.closePath();c.globalAlpha=.045;c.fillStyle=color;c.fill()}
  c.restore();
}
export function paperTexture():HTMLCanvasElement{
  const cv=document.createElement('canvas');cv.width=720;cv.height=1280;const c=cv.getContext('2d')!;const r=rng(391);
  for(let i=0;i<27000;i++){c.fillStyle=r()<.5?'rgba(75,57,38,.10)':'rgba(255,255,255,.25)';c.fillRect(r()*720,r()*1280,.35+r()*1.7,.35+r()*1.25)}
  for(let i=0;i<2000;i++){const x=r()*720,y=r()*1280;c.strokeStyle='rgba(95,74,54,.055)';c.lineWidth=.5;c.beginPath();c.moveTo(x,y);c.lineTo(x+2+r()*4,y+r()*2);c.stroke()}
  return cv;
}
export function hatch(c:Ctx,x:number,y:number,w:number,h:number,seed:number){const r=rng(seed);c.save();c.globalAlpha=.20;for(let i=0;i<Math.floor(w/6);i++){const a=x+i*6;line(c,'M '+a+' '+(y+r()*6)+' l '+(-3-r()*6)+' '+(h*(.5+r()*.5)),ink,.8)}c.restore()}
export function plant(c:Ctx,x:number,y:number,scale:number,seed=20){c.save();c.translate(x,y);c.scale(scale,scale);const r=rng(seed);
  shape(c,'M -26 -4 L 27 -3 L 20 44 Q 0 51 -20 44 Z','#b88973');
  for(let i=0;i<8;i++){const a=(r()-.5)*85,b=-45-r()*65;line(c,'M 0 0 Q '+(a*.3)+' -25 '+a+' '+b,'#697c66',1.8);c.save();c.translate(a,b);c.rotate(a/60);shape(c,'M 0 0 Q -23 -12 -10 -32 Q 9 -26 0 0 Z',i%2?'#a6b28b':'#839b83',.9,'#667968');c.restore()}
  c.restore();
}
// Two-bone inverse kinematics: exact segment lengths, reachable target and chosen bend side.
export function solveJoint(a:Point,target:Point,l1:number,l2:number,side:number):{joint:Point;end:Point}{
 const dx=target[0]-a[0],dy=target[1]-a[1],raw=Math.hypot(dx,dy),ux=raw>1e-6?dx/raw:0,uy=raw>1e-6?dy/raw:1;
 const d=Math.max(Math.abs(l1-l2)+.01,Math.min(l1+l2-.01,raw));
 const along=(l1*l1-l2*l2+d*d)/(2*d),height=Math.sqrt(Math.max(0,l1*l1-along*along));
 return {joint:[a[0]+ux*along-uy*height*side,a[1]+uy*along+ux*height*side],end:[a[0]+ux*d,a[1]+uy*d]};
}
export function limb(c:Ctx,a:Point,b:Point,d:Point,width:number,color:string){
 const p='M '+a[0]+' '+a[1]+' L '+b[0]+' '+b[1]+' L '+d[0]+' '+d[1];
 line(c,p,ink,width+2);line(c,p,color,width);line(c,p,'rgba(255,255,255,.18)',Math.max(1,width*.14));
 // A short graphite crease describes a joint instead of a rubber bend.
 const ang=Math.atan2(d[1]-b[1],d[0]-b[0]);
 c.save();c.translate(b[0],b[1]);c.rotate(ang);line(c,'M -2 -5 Q 1 -3 2 0','rgba(81,68,60,.35)',.85);c.restore();
}
export interface Gait {phase:number;speed:number;frequency:number;weight?:number}
export interface Pose {x:number;y:number;scale:number;turn?:number;tilt?:number;look?:number;smile?:number;blink?:number;seated?:boolean;seatBlend?:number;walk?:number;gait?:Gait;left?:Point;right?:Point;top?:string;bottom?:string;hair?:string;skin?:string;bodyLean?:number;breath?:number;shoulderDrop?:number;lookY?:number;hairSway?:number}
const mod1=(x:number)=>((x%1)+1)%1;
export function gaitFoot(g:Gait,offset:number):Point{
 const phase=mod1(g.phase+offset),stance=.62,k=clamp(g.weight??1);
 // During stance the foot moves opposite root translation at constant velocity.
 const span=Math.abs(g.speed)/Math.max(.15,g.frequency)*stance;
 if(phase<stance)return [(span/2-span*phase/stance)*k,178];
 const u=(phase-stance)/(1-stance);
 return [(-span/2+span*smooth(u))*k,178-Math.sin(Math.PI*u)*20*k];
}
export function poseRoot(p:Pose,t:number){
 const g=p.gait,k=clamp(g?.weight??1),s=g?Math.sin(g.phase*2*Math.PI)*k:(p.walk||0);
 const breath=Math.sin(t*1.65)*(p.breath??1.8);
 return {x:p.x,y:p.y+(g?Math.cos(g.phase*4*Math.PI)*3.2*k:Math.abs(s)*3)+breath,lean:(p.bodyLean||0)+(g?.weight===0?0:s*.018),s};
}
function armTargets(p:Pose,t:number){
 const root=poseRoot(p,t),drop=p.shoulderDrop||0;
 const la:Point=[-47,-115+drop],ra:Point=[48,-112+drop];
 const lh:Point=p.left||[-64-root.s*24,-12],rh:Point=p.right||[64+root.s*24,-8];
 return {la,ra,l:solveJoint(la,lh,66,65,1),r:solveJoint(ra,rh,66,65,-1)};
}
export function handWorld(p:Pose,t:number,side:'left'|'right'):Point{
 const a=armTargets(p,t),v=side==='left'?a.l.end:a.r.end,r=poseRoot(p,t),cos=Math.cos(r.lean),sin=Math.sin(r.lean);
 return [r.x+(v[0]*cos-v[1]*sin)*p.scale*(p.turn===-1?-1:1),r.y+(v[0]*sin+v[1]*cos)*p.scale];
}
export function gesture(t:number,start:number,peak:number,end:number){return t<peak?smooth((t-start)/Math.max(.001,peak-start)):1-smooth((t-peak)/Math.max(.001,end-peak))}
export function blinkAt(t:number,seed=0){
 const centers=[1.36,4.21,7.88,11.04,13.71,17.92,21.13,24.49,28.02,31.61,35.42,39.77,43.53,47.26,51.03,54.89,58.17];
 const q=((t+seed)%60+60)%60;let b=0;
 for(const x of centers){const d=Math.abs(q-x);if(d<.13)b=Math.max(b,Math.cos(d/.13*Math.PI/2)**2)}
 return b;
}
export function character(c:Ctx,p:Pose,t:number){
 const b=Math.sin(Math.floor(t*12)*2.399)*.55,skinC=p.skin||skin,hairC=p.hair||hair,top=p.top||shirt,bottom=p.bottom||'#80938c',root=poseRoot(p,t),walk=root.s;
 const seat=clamp(p.seatBlend??(p.seated?1:0)),g=p.gait;
 c.save();c.translate(root.x,root.y);c.scale(p.scale*(p.turn===-1?-1:1),p.scale);c.rotate(root.lean);
 const lf=g?gaitFoot(g,0):[walk*42,178-Math.max(0,walk)*17] as Point;
 const rf=g?gaitFoot(g,.5):[-walk*42,178+Math.min(0,walk)*17] as Point;
 const leftFoot:Point=[mix(-31+lf[0],-48,seat),mix(lf[1],136,seat)];
 const rightFoot:Point=[mix(30+rf[0],52,seat),mix(rf[1],136,seat)];
 const lLeg=solveJoint([-24,-2],leftFoot,94,91,-1),rightLeg=solveJoint([24,-2],rightFoot,94,91,-1);
 oval(c,0,Math.max(leftFoot[1],rightFoot[1])+6,68,10,'rgba(81,68,60,.13)',ink,0);
 limb(c,[-24,-2],lLeg.joint,lLeg.end,28,bottom);limb(c,[24,-2],rightLeg.joint,rightLeg.end,28,bottom);
 for(const [i,foot] of [lLeg.end,rightLeg.end].entries()){c.save();c.translate(foot[0],foot[1]);const lift=178-(i===0?lf[1]:rf[1]);c.rotate(seat>.5?0:lift*.012*(i===0?1:-1));shape(c,'M -13 -9 Q -5 -12 7 -6 L 24 2 Q 30 12 13 13 L -14 12 Z','#74695e',1.3);c.restore()}
 const arms=armTargets(p,t),lh=arms.l.end,rh=arms.r.end;
 limb(c,arms.la,arms.l.joint,lh,19,skinC);
 shape(c,'M -22 -157 Q -56 -153 -67 -116 L -59 -91 L -37 -92 L -34 -64 L -46 -4 Q 0 14 46 -4 L 36 -82 L 59 -92 L 64 -114 Q 52 -146 22 -157 Z',top,1.6,ink,b);
 shape(c,'M -17 -164 L -17 -143 Q 0 -129 17 -143 L 17 -164 Z',skinC);
 line(c,'M -27 -150 Q 0 -126 27 -150',ink,1.2);
 for(let i=0;i<5;i++)line(c,'M '+(-36+i*9)+' -7 q 4 -14 2 -25','rgba(81,68,60,.32)',.85);
 limb(c,arms.ra,arms.r.joint,rh,19,skinC);
 for(const h of [lh,rh]){oval(c,h[0],h[1],11,13,skinC);line(c,'M '+(h[0]-3)+' '+(h[1]+4)+' l 6 -1',ink,.8)}
 c.save();c.translate(0,-195);c.rotate((p.tilt||0)+Math.sin(t*1.13)*.009);
 shape(c,'M -59 -16 Q -65 -67 -29 -83 Q 14 -103 48 -68 Q 72 -44 58 17 L 45 45 L -49 40 Q -70 15 -59 -16 Z',hairC,1.7,ink,b);
 c.save();c.translate(-39,-69);c.rotate(p.hairSway??Math.sin(t*1.8)*.04);oval(c,0,0,25,24,hairC);oval(c,-6,2,17,17,hairC);c.restore();
 shape(c,'M -43 -34 Q -35 -63 1 -66 Q 36 -65 48 -32 L 47 -1 Q 40 33 8 45 Q -26 44 -42 18 Q -53 5 -43 -34 Z',skinC,1.4,ink,b);
 oval(c,-47,-2,8,11,skinC);oval(c,48,-2,7,10,skinC);
 shape(c,'M -50 -17 Q -60 -65 -30 -80 Q 6 -97 39 -71 Q 53 -58 50 -30 Q 19 -44 6 -61 Q -14 -31 -50 -17 Z',hairC,1.6,ink,b);
 for(let i=0;i<6;i++)line(c,'M '+(-40+i*7)+' '+(-56-i*3)+' Q '+(-23+i*10)+' -80 '+(3+i*6)+' '+(-70+i*2),'rgba(241,215,179,.43)',1.15);
 line(c,'M -47 -20 Q -53 15 -42 35',ink,1.2);line(c,'M 48 -27 Q 55 6 46 28',ink,1.2);
 const blink=clamp(p.blink??blinkAt(t));
 const gaze=p.look||0;
 for(const x of [-19,20]){
   line(c,'M '+(x-10)+' -17 q 9 -5 19 0',ink,1.3);
   if(blink>.94)line(c,'M '+(x-6)+' -6 q 6 2 12 0',ink,1.4);
   else {const eyeH=Math.max(.35,4.7*(1-blink));oval(c,x,-6,7,eyeH,'#f8e6d3',ink,.9);oval(c,x+gaze*3,-6+(p.lookY||0)*eyeH*.25,2.7,Math.min(3.8,eyeH),ink,ink,0)}
   oval(c,x+(x<0?-5:5),11,9,5,'rgba(190,104,89,.25)',ink,0);
 }
 line(c,'M 1 -3 q -6 11 2 11',ink,1.1);
 const smile=p.smile||0;
 line(c,'M -10 23 Q 2 '+(23+smile*9)+' 13 22',ink,1.6);
 c.restore();c.restore();
}
export function steam(c:Ctx,x:number,y:number,t:number){for(let i=0;i<3;i++){const q=(t*.35+i/3)%1;c.save();c.globalAlpha=.4*Math.sin(q*Math.PI);line(c,'M '+(x+i*7)+' '+(y-q*65)+' q '+(Math.sin(t*2+i)*13)+' -15 2 -32','#f5eee4',2.4);c.restore()}}
