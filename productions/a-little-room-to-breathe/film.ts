import type {ActionDef, SceneDoc, ToonDoc} from '@anime-studio/core';
import {anchorPosition,compileScene} from '@anime-studio/core';
import {cartoonCharacter,cartoonInfo,holdFit,type CartoonLook,type CartoonOptions} from '@anime-studio/kit';
import * as art from './art';

const W=720,H=1280;
const look:CartoonLook={name:'Nora',build:'woman',female:true,skin:'#e9bc9d',hair:'bun',hairColor:'#755b46',top:'blouse',topColor:'#bd806d',bottom:'pants',bottomColor:'#899b85',shoes:'canvas',shoeColor:'#8a7563',freckles:true,limbs:'normal',nose:'button',jaw:'round'};
const options:CartoonOptions={style:'anime',anime:'film'};
const friendLook:CartoonLook={...look,name:'Maya',skin:'#e4b491',hair:'long',hairColor:'#a56f54',top:'blouse',topColor:'#92a9ad',bottomColor:'#a49d83',freckles:false};
const actor='nora';
type Point=[number,number];
const pose=(at:number,id:string,control:string,value:string,duration=0):ActionDef=>({at,actor:id,action:'pose',control,value,duration} as ActionDef);
const play=(at:number,id:string,clip:string,duration?:number,loop=false,layer=0):ActionDef=>({at,actor:id,action:'play',clip,loop,layer,fadeIn:at===0?0:.22,fadeOut:.25,...(duration===undefined?{}:{duration})} as ActionDef);
const idle=(id:string)=>play(0,id,'idle',undefined,true,-1);
const reach=(at:number,chain:string,target:Point|null,duration=.32):ActionDef=>({at,actor,action:'reach',chain,target,duration} as ActionDef);
const gaze=(at:number,id:string,target:Point|string|null):ActionDef=>({at,actor:id,action:'lookAt',target});
const scene=(duration:number,extra:Partial<SceneDoc>):SceneDoc=>({format:'toon-scene',version:1,width:W,height:H,fps:30,duration,background:'#f3eddf',camera:{x:W/2,y:H/2,zoom:1},animation:{twos:2,holds:.14,arcs:.25,boil:.22},...extra} as SceneDoc);
const layer=(id:string,svg:string,z=-30)=>({id,art:svg,z});
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export function createFilm(){
 const nora=cartoonCharacter(look,options);
 const maya=cartoonCharacter(friendLook,options);
 const apronLook={...look,name:'Nora',topColor:'#b9bba1',apron:'#c77e69'};
 const kitchenNora=cartoonCharacter(apronLook,options);
 const info=cartoonInfo(nora,look,options),ki=cartoonInfo(kitchenNora,apronLook,options),mi=cartoonInfo(maya,friendLook,options);
 const scale=650/info.height,ks=690/ki.height,ms=650/mi.height;
 const actors=(x:number,y:number,s:number)=>[{id:actor,character:actor,x,y,scale:s,z:1}];
 const single={nora};
 const duo={nora,maya};
 const cook={nora:kitchenNora};
 const at=(x:number,y:number)=>[x,y] as Point;
 const make=(doc:SceneDoc,characters:Record<string,ToonDoc>)=>()=>({doc,characters});
 // Original kit clips and their view controls, no custom skeleton or limb paths.
 const bathroom=scene(6,{characters:{nora:'nora'},actors:actors(400,1135,scale),layers:[layer('bathroom',art.bathroom())],
 script:[idle(actor),pose(0,actor,'view','q64'),pose(0,actor,'emotion','sad'),gaze(0,actor,at(200,620)),play(.5,actor,'think',2.4),pose(3.1,actor,'emotion','calm',.5),pose(3.3,actor,'view','half',.5),gaze(3.7,actor,null),pose(4.2,actor,'emotion','happy',.7)]});
 const phone=scene(6,{characters:{nora:'nora',maya:'maya'},actors:[{id:actor,character:actor,x:272,y:1135,scale:scale*.83,z:1},{id:'maya',character:'maya',x:526,y:1136,scale:ms*.81,flip:true,z:2}],layers:[layer('courtyard',art.courtyard())],
 props:[{id:'phone',art:art.phone(),back:art.phoneBack,x:0,y:0,scale:scale*.49,opacity:1,z:4}],
 script:[idle(actor),idle('maya'),pose(0,actor,'view','half'),pose(0,'maya','view','q64'),pose(0,actor,'emotion','calm'),pose(0,'maya','emotion','happy'),{at:0,actor,action:'grab',prop:'phone',anchor:'hand',fit:holdFit('phone',[0,0],[0,-87])},play(0,actor,'texting',3.3,true,1),gaze(.1,'maya',actor),play(.7,'maya','present',2.1),pose(2.4,actor,'emotion','happy',.4),gaze(3.1,actor,'maya'),{at:3.3,actor,action:'release',prop:'phone',keep:true},pose(3.6,actor,'view','q64',.35),play(3.7,actor,'wave',1.7),pose(4.0,'maya','emotion','joy',.4)],
 tracks:{'props.phone.opacity':[[0,1],[3.3,1],[3.5,0]]}});
 // Measure the actual upstream shoulder joints for this body at this view before defining work targets.
 // All hand movements are scene reaches; the upstream IK, occlusion and grip renderer remain authoritative.
 const cookActors=actors(350,1145,ks);
 const cookBase=scene(8,{characters:{nora:'nora'},actors:cookActors,script:[idle(actor),pose(0,actor,'view','half'),pose(0,actor,'emotion','calm')]});
 const cs=compileScene(cookBase,{characters:cook});
 const shoulderF=anchorPosition(cs,actor,'elbow',0),shoulderB=anchorPosition(cs,actor,'elbowB',0);
 // Place the board at reachable elbow height plus a short forearm reach, not at an arbitrary screen point.
 const baseY=clamp((shoulderF[1]+shoulderB[1])*.5+55,780,920);
 const rightX=clamp(shoulderF[0]+37,236,395),leftX=clamp(shoulderB[0]+10,330,475);
 const workY=baseY-20;
 const cutTimes=[2.5,3.8,5.1,6.4];
 const kitchenScript:ActionDef[]=[idle(actor),pose(0,actor,'view','half'),pose(0,actor,'emotion','calm'),gaze(0,actor,at(rightX+55,workY+20)),reach(.3,'handF',at(rightX,workY),.55),reach(.3,'handB',at(leftX,workY+12),.55),{at:0.9,actor,action:'grab',prop:'knife',anchor:'hand',fit:[{point:[0,0],anchor:'hand'},{point:[60,0],angle:0,fixed:true}]} as ActionDef];
 for(let i=0;i<cutTimes.length;i++){const t=cutTimes[i],x=rightX+i*7;kitchenScript.push(reach(t-.55,'handF',at(x,workY-31),.35),reach(t-.16,'handF',at(x,workY),.16));}
 kitchenScript.push({at:7.05,actor,action:'release',prop:'knife',keep:true},reach(7.05,'handF',null,.45),reach(7.05,'handB',null,.45),gaze(7.2,actor,null),pose(7.3,actor,'emotion','happy',.4));
 const carrot=(i:number)=>'<path d="M0 0 Q40 -8 91 -3 L85 10 L0 14 Z" fill="#d79b59" stroke="#a57b4e" stroke-width="1.4"/><path d="M89 0 l15 -13 M89 1 l22 -4" stroke="#889b70" fill="none" stroke-width="2"/>';
 const kitchenProps:any[]=[{id:'knife',art:art.knife,x:rightX,y:workY+15,z:4,scale:.9},{id:'carrot',art:carrot(0),x:rightX+44,y:workY+20,z:3}];
 const tracks:Record<string,any>={};
 for(let i=0;i<4;i++){const id='slice'+i;kitchenProps.push({id,art:'<ellipse rx="7" ry="12" fill="#e1a56a" stroke="#a57b4e" stroke-width="1.3"/>',x:rightX+44+i*9,y:workY+38+i%2*4,opacity:0,z:4});tracks['props.'+id+'.opacity']=[[0,0],[cutTimes[i]-.033,0],[cutTimes[i],1]];}
 const kitchen=scene(8,{characters:{nora:'nora'},actors:cookActors,layers:[layer('kitchen',art.kitchen()),layer('worktop',art.counter(baseY+4),2),layer('bowl',art.vegetables(566,baseY+147),5)],props:kitchenProps,tracks,script:kitchenScript});
 // Sweeping uses two upstream hand targets and a fitted prop; the broom follows the two solved hands.
 const sweepActors=actors(350,1148,scale);
 const sweepBase=scene(8,{characters:{nora:'nora'},actors:sweepActors,script:[idle(actor),pose(0,actor,'view','half'),pose(0,actor,'emotion','calm')]});
 const ss=compileScene(sweepBase,{characters:single});
 const ef=anchorPosition(ss,actor,'elbow',0),eb=anchorPosition(ss,actor,'elbowB',0);
 const sy=clamp((ef[1]+eb[1])*.5,730,860),sx=clamp((ef[0]+eb[0])*.5+30,270,440);
 const sweepScript:ActionDef[]=[idle(actor),pose(0,actor,'view','half'),pose(0,actor,'emotion','calm'),reach(0,'handF',at(sx-28,sy+80),0),reach(0,'handB',at(sx+39,sy-20),0),{at:0,actor,action:'grab',prop:'broom',anchor:'hand',also:['handB'],fit:[{point:[0,75],anchor:'hand'},{point:[0,-40],anchor:'handB'}]} as ActionDef,gaze(0,actor,at(sx-100,1120))];
 for(let i=0;i<5;i++){const t=.55+i*1.12,dir=i%2?1:-1;sweepScript.push(reach(t,'handF',at(sx+dir*56,sy+83),.73),reach(t,'handB',at(sx+dir*33+34,sy-20),.73));}
 sweepScript.push(reach(6.4,'handF',at(sx-20,sy+80),.5),reach(6.4,'handB',at(sx+25,sy-20),.5),gaze(6.7,actor,null),pose(6.8,actor,'emotion','happy',.5));
 const sweep=scene(8,{characters:{nora:'nora'},actors:sweepActors,layers:[layer('living',art.living())],props:[{id:'broom',art:art.broom,x:0,y:0,z:3,scale:.95}],script:sweepScript});
 return [make(bathroom,single),make(phone,duo),make(kitchen,cook),make(sweep,single)];
}
