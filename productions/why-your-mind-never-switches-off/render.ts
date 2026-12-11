import type {ProductionRenderer,RenderContext} from '../../src/renderer/types';
import { scenes, sceneAt } from './scenes';
import { type Ctx, type Pose, ink,paper,skin,shirt,sage,slate,clamp,smooth,mix,rng,line,shape,oval,rect,wash,paperTexture,hatch,plant,character,steam } from '../_shared/storybook/engine';
const W=720,H=1280;
function floor(c:Ctx,y:number,col:string){shape(c,'M 0 '+y+' L 720 '+(y-5)+' L 720 1280 L 0 1280 Z',col,1.1,'#9b9180');for(let i=0;i<7;i++)line(c,'M '+(i*132-40)+' 1280 L '+(210+i*48)+' '+y,'#ad9f89',1);for(let i=0;i<5;i++)line(c,'M 0 '+(y+(i+1)*(i+1)*13)+' L 720 '+(y+(i+1)*(i+1)*13-3),'#b2a18c',.85)}
function windowFrame(c:Ctx,x:number,y:number,w:number,h:number,night=false){
 rect(c,x-9,y-9,w+18,h+18,'#c7b49b');rect(c,x,y,w,h,night?'#6c8196':'#c6d6cc');
 if(night){oval(c,x+w*.68,y+h*.24,29,29,'#efe0b3',ink,0);const r=rng(120);for(let i=0;i<22;i++)oval(c,x+8+r()*(w-16),y+8+r()*(h*.55),1.1,1.1,'#f3ead4',ink,0)}
 else {wash(c,x+w*.5,y+h*.28,w*.48,h*.27,'#f2df99',71);shape(c,'M '+x+' '+(y+h*.78)+' Q '+(x+w*.24)+' '+(y+h*.5)+' '+(x+w*.58)+' '+(y+h*.77)+' Q '+(x+w*.83)+' '+(y+h*.55)+' '+(x+w)+' '+(y+h*.74)+' L '+(x+w)+' '+(y+h)+' L '+x+' '+(y+h)+' Z','#a6b89a',.9,'#869a84')}
 line(c,'M '+(x+w*.5)+' '+y+' v '+h,'#a3917c',6);line(c,'M '+x+' '+(y+h*.51)+' h '+w,'#a3917c',5);
 rect(c,x-19,y+h,w+38,12,'#d7c6ab');
}
function clock(c:Ctx,x:number,y:number,t:number){oval(c,x,y,40,40,'#d8c6a9');oval(c,x,y,33,33,'#f7efdf');for(let i=0;i<12;i++){let a=i*Math.PI/6;line(c,'M '+(x+26*Math.sin(a))+' '+(y-26*Math.cos(a))+' l '+(-4*Math.sin(a))+' '+(4*Math.cos(a)),ink,1.3)}line(c,'M '+x+' '+y+' l -13 -16',ink,2.7);let a=1.3+t*.035;line(c,'M '+x+' '+y+' l '+(24*Math.sin(a))+' '+(-24*Math.cos(a)),ink,1.8);oval(c,x,y,2,2,ink)}
function cup(c:Ctx,x:number,y:number){oval(c,x+22,y-18,13,14,'#efe4ce');oval(c,x+22,y-18,7,8,'#b3a28c');shape(c,'M '+(x-21)+' '+(y-34)+' Q '+x+' '+(y-39)+' '+(x+22)+' '+(y-34)+' L '+(x+16)+' '+y+' Q '+x+' '+(y+6)+' '+(x-16)+' '+y+' Z','#c3cdb8');oval(c,x,y-34,20,5,'#86644c')}
function tree(c:Ctx,x:number,y:number,s:number,seed:number){c.save();c.translate(x,y);c.scale(s,s);shape(c,'M -18 0 Q -9 -125 -15 -240 L 2 -245 Q 13 -145 25 0 Z','#ad9275',1,'#86715d');for(let i=0;i<5;i++)line(c,'M '+(-9+i*5)+' -7 q -4 -85 -6 -144','#8c765f',.9);const r=rng(seed);for(let i=0;i<24;i++){let xx=(r()-.5)*205,yy=-190-r()*120;wash(c,xx,yy,40+r()*43,36+r()*27,i%3===0?'#d1a96e':'#8fa28a',seed+i);oval(c,xx,yy,20+r()*17,14+r()*18,i%3===0?'rgba(204,166,107,.46)':'rgba(143,162,138,.42)', '#899681',.55)}c.restore()}
function background(c:Ctx,id:string){
 c.fillStyle=paper;c.fillRect(0,0,W,H);wash(c,350,770,485,505,id==='night'?'#9ca8b3':'#d7ba8d',27);
 if(id==='night'){
  floor(c,1040,'#c6b8a7');windowFrame(c,420,408,210,310,true);
  rect(c,30,475,190,115,'#d5c6ae');rect(c,42,486,166,91,'#eadfca');line(c,'M 57 560 Q 106 492 150 548 T 200 528','#8b9b8a',2);
  shape(c,'M 36 837 L 36 678 Q 78 646 159 676 L 159 990 L 36 990 Z','#b6a48b');hatch(c,48,691,90,120,51);
  rect(c,44,999,598,30,'#a28b72');rect(c,70,1026,24,76,'#a28b72');rect(c,590,1026,24,76,'#a28b72');
  shape(c,'M 57 814 Q 172 781 316 836 L 638 907 L 638 1006 L 57 1006 Z','#c1ccca');oval(c,165,844,103,42,'#e3ddd2');rect(c,546,740,130,45,'#ad967c');rect(c,560,780,16,203,'#ad967c');rect(c,650,780,16,203,'#ad967c');
  shape(c,'M 593 737 L 627 737 L 612 671 Z','#c2aa80');shape(c,'M 565 664 L 584 604 L 636 604 L 653 664 Z','#dcc69b');
 }else if(id==='kitchen'){
  floor(c,1010,'#d1c2a8');rect(c,0,421,720,331,'#e7e2d4','#c4b8a5');
  for(let i=1;i<12;i++)line(c,'M '+i*65+' 422 v 331','#b9b1a2',1);for(let i=0;i<6;i++)line(c,'M 0 '+(438+i*59)+' H 720','#b9b1a2',1);
  windowFrame(c,455,443,204,205);rect(c,0,751,720,23,'#b8a58d');rect(c,0,773,720,176,'#b1bcae');for(let i=0;i<6;i++){rect(c,i*120+5,787,108,149,'#bdc6b8');line(c,'M '+(i*120+46)+' 806 h 25',ink,3)}
  rect(c,37,493,235,12,'#a28b72');for(let i=0;i<4;i++){rect(c,50+i*50,452+(i%2)*12,35,39-(i%2)*12,['#d5b68f','#a8b5a1','#c4a99b','#b8a48b'][i]);line(c,'M '+(50+i*50)+' 456 h 34',ink,1.1)}
  plant(c,620,740,.7);shape(c,'M 223 790 L 398 790 L 419 1065 L 204 1065 Z','#b39b82');hatch(c,231,805,160,50,5);
 }else if(id==='street'){
  floor(c,990,'#cfc7b8');
  for(let i=0;i<4;i++){const x=i*191-22,y=408+(i%2)*33;rect(c,x,y,190,570,['#ddd1bd','#e4c8b4','#d6d4c2','#c6d2c8'][i]);for(let k=0;k<2;k++){rect(c,x+21+k*79,y+39,56,108,'#b5c3c0');line(c,'M '+(x+49+k*79)+' '+(y+39)+' v 108','#e9e2d0',3);rect(c,x+17+k*79,y+142,64,7,'#a59785')}
    rect(c,x+18,y+215,155,37,'#a28e77');c.fillStyle='#f8eedb';c.font='15px Georgia';c.textAlign='center';c.fillText(['BOOKS','BAKERY','FLOWERS','CAFE'][i],x+95,y+238);
    shape(c,'M '+(x+8)+' '+(y+256)+' L '+(x+180)+' '+(y+256)+' L '+(x+166)+' '+(y+296)+' L '+(x+19)+' '+(y+296)+' Z',i%2?'#b99080':'#a6b39a');for(let k=0;k<5;k++)line(c,'M '+(x+24+k*29)+' '+(y+258)+' l 4 35','#eee2cf',7);
    rect(c,x+25,y+307,93,164,'#b7c3bb');rect(c,x+126,y+308,44,212,'#a3917f');line(c,'M '+(x+70)+' '+(y+310)+' v 159','#e4dcc9',3);plant(c,x+18,978,.58,i+8)
  }
  line(c,'M 0 414 Q 350 505 720 398','#8c7968',1.4);for(let i=0;i<13;i++)oval(c,i*57,414+Math.sin(i/12*Math.PI)*42-i*1.1,5,8,['#c29673','#a5b28a','#d2ad71'][i%3]);
 }else if(id==='park'){
  wash(c,365,670,440,350,'#bbc7a2',8);shape(c,'M 0 815 Q 270 739 720 790 L 720 1280 L 0 1280 Z','#c6c7a6',1,'#a1a78c');shape(c,'M 0 1080 Q 340 940 720 1048 L 720 1280 L 0 1280 Z','#dfceb0',1,'#c3af92');
  tree(c,120,1005,1.75,8);tree(c,655,936,1.38,34);tree(c,465,801,.8,49);
  for(let i=0;i<25;i++){const r=rng(i+45),x=r()*720,y=960+r()*280;line(c,'M '+x+' '+y+' l 2 -8 m -2 8 l -5 -5','#9a9d77',1)}
  rect(c,158,831,405,43,'#a98c6d');rect(c,158,880,405,42,'#b59976');rect(c,180,923,19,156,'#7c7568');rect(c,525,923,19,156,'#7c7568');rect(c,149,955,425,29,'#b69b78');
 }else{
  floor(c,1040,'#d5c3a9');windowFrame(c,244,394,397,480);rect(c,35,444,118,145,'#bba58c');rect(c,44,453,100,127,'#e7ddc6');wash(c,95,512,48,58,'#b4bda1',7);
  rect(c,46,850,147,32,'#b59a79');rect(c,63,879,15,211,'#a28a70');rect(c,161,879,15,211,'#a28a70');plant(c,118,842,1.1);plant(c,663,1019,1.4);
 }
}
function drawBed(c:Ctx,t:number){
 c.save();c.translate(265,861);c.rotate(-Math.PI/2+.1);character(c,{x:0,y:0,scale:.82,tilt:.1,look:Math.sin(t*.8)*.7,smile:-.2,top:'#9baeb7',left:[-58,-60],right:[67,-18]},t);c.restore();
 shape(c,'M 290 830 Q 335 '+(809+Math.sin(t*1.6)*2)+' 420 856 L 640 905 L 640 1008 L 69 1008 Q 83 964 285 918 Z','#a6b8b7',1.6);
 for(let i=0;i<8;i++)line(c,'M '+(296+i*43)+' '+(852+i*8)+' q -20 76 8 126','#879e9d',1.1);
 clock(c,606,726,t);
}
function drawKitchen(c:Ctx,t:number){
 const u=smooth((t-3)/2.5),v=smooth((t-7)/2);
 character(c,{x:325,y:874,scale:1.04,seated:true,tilt:mix(-.13,.09,u),look:mix(-.6,.7,u),smile:-.12,left:[-104,-34],right:[mix(91,42,v),mix(-56,-16,v)]},t);
 shape(c,'M 41 889 Q 332 875 679 889 L 695 965 Q 367 993 25 963 Z','#c2a78b');rect(c,49,965,20,180,'#a28b72');rect(c,645,965,20,180,'#a28b72');hatch(c,87,967,530,15,2);
 shape(c,'M 139 908 L 283 896 L 307 947 L 154 953 Z','#f2e7d4');
 for(let i=0;i<4;i++){line(c,'M '+(159+i*2)+' '+(916+i*8)+' l 81 -6','#a18e78',1);if(i<2)line(c,'M 146 '+(917+i*8)+' l 5 3 8 -8','#869b83',1.3)}
 c.save();c.translate(mix(436,463,v),mix(879,923,v));c.rotate(mix(-.18,.08,v));rect(c,-20,-35,40,70,'#58636b');rect(c,-16,-29,32,55,'#acbac0');for(let i=0;i<3;i++)line(c,'M -10 '+(-18+i*11)+' h 20','#e3e1d7',2);c.restore();
 cup(c,544,932);steam(c,543,892,t);
}
function drawStreet(c:Ctx,t:number){
 const u=smooth(t/10),stop=smooth((t-9)/3);
 for(let i=0;i<5;i++){const x=((i*163+(i%2?1:-1)*t*38+850)%850+850)%850-65;const y=870+(i%3)*36;character(c,{x,y,scale:.48+(i%3)*.10,walk:Math.sin(t*4.8+i),turn:i%2?-1:1,top:['#a6b2b1','#bca78d','#acb499','#a992a0','#b8a48b'][i],hair:i%2?'#554840':'#a07e5e',skin:i%2?'#c38f75':'#e0b59b',smile:.1},t+i)}
 const x=mix(210,366,u),arm=mix(-98,-12,stop);
 character(c,{x,y:930,scale:1.07,walk:Math.sin(t*5.2)*(1-stop),tilt:mix(-.08,.04,stop),look:mix(-.5,.4,stop),right:[62,arm],left:[-65,-15],smile:mix(-.2,.1,stop)},t);
 c.save();c.translate(x+67,930+arm*1.07);c.rotate(-.16);rect(c,-12,-23,25,42,'#66747a');rect(c,-9,-18,19,31,'#afbec1');c.restore();
}
function drawPark(c:Ctx,t:number){
 const u=smooth(t/6);character(c,{x:357,y:958,scale:1.06,seated:true,tilt:mix(-.10,.10,u),look:mix(-.5,.45,u),smile:mix(0,.8,u),left:[-62,5],right:[66,7],bodyLean:mix(-.035,.035,u)},t);
 for(let i=0;i<13;i++){const q=(t*.09+i*.137)%1,x=((i*111+t*19)%800)-40,y=650+q*540;c.save();c.translate(x+Math.sin(t+i)*17,y);c.rotate(t*.7+i);shape(c,'M -8 0 Q 0 -9 12 0 Q 0 9 -8 0 Z',i%2?'#c8a06a':'#a9b08a',.75,'#9a8665');line(c,'M -6 0 L 9 0','#907e62',.65);c.restore()}
}
function drawWindow(c:Ctx,t:number){
 const u=smooth(t/4);const curtain=mix(520,645,u);
 shape(c,'M 639 379 Q '+curtain+' 490 '+(curtain-20)+' 681 Q '+(curtain+7)+' 797 '+(curtain-8)+' 873 L 654 875 L 654 379 Z','#d7c3a8',1.3,'#ac967d');
 for(let i=0;i<4;i++)line(c,'M '+(645-i*3)+' 391 Q '+(curtain+i*3)+' 626 '+(curtain+i*3-5)+' 855','#b29d82',1);
 character(c,{x:358,y:894,scale:1.16,tilt:mix(.04,.12,u),look:.75,smile:.85,left:[-66,-7],right:[mix(125,75,u),mix(-140,-28,u)]},t);
 const glow=c.createLinearGradient(650,520,260,1020);glow.addColorStop(0,'rgba(255,224,153,.22)');glow.addColorStop(1,'rgba(255,224,153,0)');c.fillStyle=glow;c.beginPath();c.moveTo(642,450);c.lineTo(642,841);c.lineTo(214,1240);c.lineTo(30,1240);c.closePath();c.fill();
}
export function createRenderer():ProductionRenderer{
 let texture:HTMLCanvasElement|null=null;const cache=new Map<string,HTMLCanvasElement>();
 function prepare(){texture=paperTexture();for(const s of scenes){const cv=document.createElement('canvas');cv.width=1080;cv.height=1920;const c=cv.getContext('2d')!;c.scale(1.5,1.5);background(c,s.id);cache.set(s.id,cv)}}
 return {adapterId:'canvas2d',initialize(){prepare()},resize(){},dispose(){cache.clear();texture=null},renderFrame(time:number,context:RenderContext){
  const c=context.ctx2d||context.canvas.getContext('2d');if(!c)return;if(!texture)prepare();
  const t=Math.max(0,Math.min(59.999,time)),s=sceneAt(t),local=t-s.start,u=local/(s.end-s.start);
  c.save();c.setTransform(1,0,0,1,0,0);c.fillStyle=paper;c.fillRect(0,0,context.width,context.height);
  const scale=Math.min(context.width/W,context.height/H);c.translate((context.width-W*scale)/2,(context.height-H*scale)/2);c.scale(scale,scale);
  c.save();c.beginPath();c.rect(0,0,W,H);c.clip();const zoom=1+.025*smooth(u);c.translate(360,780);c.scale(zoom,zoom);c.translate(-360,-780);
  c.drawImage(cache.get(s.id)!,0,0,W,H);
  if(s.id==='night')drawBed(c,local);else if(s.id==='kitchen')drawKitchen(c,local);else if(s.id==='street')drawStreet(c,local);else if(s.id==='park')drawPark(c,local);else drawWindow(c,local);
  c.restore();
  // A soft paper-colored veil keeps the upper text field separate from the illustrated stage.
  const g=c.createLinearGradient(0,300,0,438);g.addColorStop(0,paper);g.addColorStop(1,'rgba(244,237,223,0)');c.fillStyle=paper;c.fillRect(0,0,W,300);c.fillStyle=g;c.fillRect(0,300,W,138);
  if(texture){c.save();c.globalAlpha=.75;c.drawImage(texture,0,0,W,H);c.restore()}
  c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';
  c.font='600 17px Georgia';c.fillStyle='#6c655b';c.fillText('S T O R Y B O O K   C I N E M A',360,92);
  c.font='30px Georgia';c.fillStyle='#413b35';s.caption.split('\n').forEach((txt,i)=>c.fillText(txt,360,196+i*43,590));
  line(c,'M 326 293 Q 360 295 394 293','#a99a85',1.1);
  if(t>57){c.globalAlpha=smooth((t-57)/1.1);c.fillStyle='#51443c';c.font='italic 22px Georgia';c.fillText('One thing at a time.',360,1160)}
  c.restore();
 }};
}
