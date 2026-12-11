import {type Ctx, line,shape,oval,ink,skin} from '../storybook/engine';
import {project} from './rig.js';
type P=[number,number];
const fmt=(p:P)=>p.map(x=>x.toFixed(2)).join(' ');
const dist=(a:P,b:P)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const lerpP=(a:P,b:P,t:number):P=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function normal(a:P,b:P):P{const l=dist(a,b)||1;return [-(b[1]-a[1])/l,(b[0]-a[0])/l]}
const offset=(p:P,n:P,r:number):P=>[p[0]+n[0]*r,p[1]+n[1]*r];
// Closed tapered contour, rounded elbow, narrow wrist. No constant-width skeleton stroke.
export function contour(c:Ctx,a:P,b:P,d:P,r0:number,r1:number,r2:number,color:string,shadow:string){
 const n0=normal(a,b),n1=normal(b,d),n: P=[n0[0]+n1[0],n0[1]+n1[1]],l=Math.hypot(...n)||1;
 const m:P=[n[0]/l,n[1]/l],bl=offset(b,m,r1),br=offset(b,m,-r1),al=offset(a,n0,r0),ar=offset(a,n0,-r0),dl=offset(d,n1,r2),dr=offset(d,n1,-r2);
 const path='M '+fmt(al)+' Q '+fmt(offset(lerpP(a,b,.55),n0,r0*.87))+' '+fmt(bl)+' Q '+fmt(offset(lerpP(b,d,.48),n1,(r1+r2)*.52))+' '+fmt(dl)+' Q '+fmt(d)+' '+fmt(dr)+' Q '+fmt(offset(lerpP(b,d,.5),n1,-(r1+r2)*.5))+' '+fmt(br)+' Q '+fmt(offset(lerpP(a,b,.46),n0,-r0*.90))+' '+fmt(ar)+' Q '+fmt(a)+' '+fmt(al)+' Z';
 shape(c,path,color,1.45);
 c.save();c.globalAlpha=.22;shape(c,'M '+fmt(ar)+' Q '+fmt(br)+' '+fmt(dr)+' L '+fmt(lerpP(dr,dl,.30))+' Q '+fmt(lerpP(br,bl,.28))+' '+fmt(lerpP(ar,al,.26))+' Z',shadow,0,shadow);c.restore();
}
export function arm(c:Ctx,a:{s:number[];e:number[];w:number[]},near:boolean){
 const s=project(a.s).slice(0,2) as P,e=project(a.e).slice(0,2) as P,w=project(a.w).slice(0,2) as P;
 const sleeve=lerpP(s,e,.76),cuff=lerpP(s,e,.84);
 contour(c,s,sleeve,cuff,19,15,12,near?'#b8bca0':'#a3aa92','#6d796a');
 contour(c,cuff,e,w,11,11,7,near?'#edbda2':'#d7a58d','#9f6b59');
 const n=normal(s,e),a1=offset(cuff,n,11),a2=offset(cuff,n,-11);
 line(c,'M '+fmt(a1)+' Q '+fmt(sleeve)+' '+fmt(a2),'#707761',1.2);
 const v=lerpP(e,w,.20);line(c,'M '+fmt(offset(v,normal(e,w),5))+' l 5 2','rgba(122,83,66,.48)',1);
}
export function hand(c:Ctx,x:number,y:number,kind:'grip'|'claw'|'relaxed',amount=1){
 c.save();c.translate(x,y);
 if(kind==='grip'){
  shape(c,'M -9 -12 Q -2 -17 7 -10 L 15 -2 Q 19 3 14 8 L 10 13 Q 5 17 1 11 L -3 13 Q -9 14 -12 7 L -15 0 Z','#edbda2',1.25);
  shape(c,'M -9 -3 Q -3 -9 4 -7 L 11 -3 Q 13 0 9 3 L 1 1 Q -5 5 -9 2 Z','#f2c5a9',1.05);
  for(let i=0;i<3;i++)line(c,'M '+(-2+i*4)+' 6 q 2 3 2 6','#9c6a55',.8);
 }else if(kind==='claw'){
  shape(c,'M -14 -12 Q -5 -17 6 -12 Q 13 -10 17 -2 L 20 9 Q 18 15 13 12 L 10 6 L 8 15 Q 5 19 2 15 L 0 8 L -3 15 Q -7 18 -9 12 L -10 4 Q -18 9 -20 3 Z','#e6b497',1.2);
  for(let i=0;i<3;i++)line(c,'M '+(-8+i*7)+' -3 q 4 5 3 10','#9c6a55',.85);
 }else{
  shape(c,'M -9 -12 Q -1 -16 8 -9 L 15 6 Q 16 11 12 13 L 8 8 L 8 16 Q 4 20 1 15 L -2 9 L -2 16 Q -6 19 -8 13 L -12 3 Q -17 7 -18 2 Z','#edbda2',1.2);
  line(c,'M -4 1 L 1 13 M 3 0 L 8 9','#9c6a55',.85);
 }
 c.restore();
}
// Distinct authored head silhouettes; the pilot uses the three-quarter/front blend.
export function head(c:Ctx,x:number,y:number,turn:number,glance:number,smile:number,blink:number,view:'front'|'quarter'|'profile'|'back'='quarter'){
 c.save();c.translate(x,y);const q=view==='front'?0:view==='profile'?1:turn;const n=q*21;
 c.rotate(.09*glance-.025*smile);
 shape(c,'M -52 -20 Q -67 -64 -28 -83 Q 7 -98 42 -71 Q 68 -49 57 -4 Q 54 33 30 48 L -38 39 Q -58 12 -52 -20 Z','#795a42',1.7);
 shape(c,'M -22 -74 Q -48 -95 -28 -116 Q -7 -138 21 -119 Q 41 -101 19 -81 Z','#795a42',1.6);
 for(let i=0;i<6;i++)line(c,'M '+(-25+i*7)+' -114 Q '+(4+i*3)+' -122 '+(19+i*.4)+' -91','#a58563',1.2);
 if(view==='back'){for(let i=0;i<7;i++)line(c,'M '+(-35+i*10)+' -65 Q '+(-25+i*7)+' -12 '+(-25+i*7)+' 31','#a58563',1.15);c.restore();return;}
 if(view==='profile'){
  shape(c,'M -22 -51 Q 12 -70 36 -39 Q 46 -20 48 -8 L 61 4 L 47 12 Q 46 37 24 48 Q -3 52 -21 27 Q -32 2 -22 -51 Z','#edbda2',1.45);
 }else{
  shape(c,'M -43 -36 Q -27 -64 '+(12+n)+' -61 Q 50 -53 54 -25 Q 55 8 40 29 Q 22 49 '+(n*.4)+' 47 Q -28 42 -43 13 Q -50 -6 -43 -36 Z','#edbda2',1.45);
 }
 oval(c,-43+q*7,1,7,11,'#e4ad91');shape(c,'M -49 -18 Q -63 -63 -27 -80 Q 10 -97 42 -67 Q 58 -49 54 -24 Q 31 -34 15 -55 Q -5 -31 -49 -18 Z','#795a42',1.5);
 for(let i=0;i<7;i++)line(c,'M '+(-43+i*7)+' '+(-46-i*2)+' Q '+(-28+i*8)+' -79 '+(8+i*5)+' '+(-69+i*3),'#a58563',1.1);
 const eyes=view==='profile'?[33]:[-18+n*.65,23+n*.65];
 for(const ex of eyes){line(c,'M '+(ex-9)+' -14 q 8 -5 16 0','#755342',1.4);if(blink>.5)line(c,'M '+(ex-6)+' -3 q 6 3 12 0',ink,1.45);else{oval(c,ex,-3,5,3.8,'#f9e6d3',ink,.8);oval(c,ex+q*1.1,-3+glance*1.6,2.1,2.7,'#4e4038',ink,0)}}
 if(view!=='profile')line(c,'M '+(3+n)+' 0 q -3 8 3 10','#9c6a55',1.15);
 oval(c,-25+n,12,10,5,'rgba(188,94,79,.20)',ink,0);oval(c,35+n*.3,12,8,4,'rgba(188,94,79,.18)',ink,0);
 line(c,'M '+(-8+n*.5)+' 25 Q '+(5+n*.5)+' '+(26+smile*9)+' '+(18+n*.5)+' 24',ink,1.7);
 c.restore();
}
