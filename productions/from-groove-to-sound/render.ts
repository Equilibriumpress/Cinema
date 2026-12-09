import * as THREE from 'three';
import {makeStage,chapter,editorial,label,cameraTrack,line,windowAt} from '../_shared/cinema-masters/stage';
import {createPhosphor} from '../_shared/cinema-masters/phosphor.js';
import {SHOTS,COPY} from './scenes';
import {cutFade,rackFocus} from '../_shared/cinema-masters/cinematic';
const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
const wave=(x:number)=>.22*Math.sin(x*3.2)+.07*Math.sin(x*6.4+.5)+.035*Math.sin(x*9.6);
export function createRenderer(){
 return makeStage('#101a20',({scene,camera,hud,mesh,material,geometry,draw,project,surfaces})=>{
 const deck=new THREE.Group(),record=new THREE.Group(),macro=new THREE.Group(),cartridge=new THREE.Group();scene.add(deck,macro,cartridge);deck.add(record);
 const mat=(color:string,metalness=0,roughness=.45)=>material(new THREE.MeshStandardMaterial({color,metalness,roughness}));
 const vinyl=mat('#111417',.15,.27),silver=mat('#c5d0d5',.9,.22),gold=mat('#d7ad64',.75,.28),wood=mat('#785843',.05,.65),dark=mat('#27383e',.25,.4),white=mat('#e2e4d9',.2,.3);
 surfaces.apply(silver,'brushed',.012);surfaces.apply(wood,'wood',.028);surfaces.apply(vinyl,'vinyl',.004);
 const box=(p:THREE.Object3D,a:number,b:number,c:number,m:THREE.Material,x=0,y=0,z=0)=>mesh(p,new THREE.BoxGeometry(a,b,c),m,x,y,z);
 const disk=(p:THREE.Object3D,r:number,d:number,m:THREE.Material,x=0,y=0,z=0)=>mesh(p,new THREE.CylinderGeometry(r,r,d,100),m,x,y,z);
 const tube=(p:THREE.Object3D,pts:THREE.Vector3[],r:number,m:THREE.Material)=>mesh(p,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),48,r,8,false),m);
 box(deck,10,.65,7,wood,0,-.4,0);box(deck,9.85,.13,6.85,dark,0,-.02,0);
 disk(deck,3.1,.22,silver,-1,.16,0);record.position.set(-1,.29,0);disk(record,3.02,.08,vinyl);disk(record,.95,.012,gold,0,.045,0);disk(record,.09,.18,silver,0,.08,0);
 // One continuous spiral, simplified visible pitch, not true groove spacing.
 const pts:number[]=[];for(let i=0;i<=3200;i++){const u=i/3200,a=u*Math.PI*2*32,r=1.02+u*1.95;pts.push(Math.cos(a)*r,.047,Math.sin(a)*r);}
 const gg=geometry(new THREE.BufferGeometry());gg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));const grooveLine=new THREE.Line(gg,material(new THREE.LineBasicMaterial({color:'#6c7278',transparent:true,opacity:.38})));record.add(grooveLine);
 disk(deck,.46,.40,silver,3.2,.25,-2.3);tube(deck,[V(3.2,.55,-2.3),V(2.1,.65,-1.55),V(1.65,.65,-.50),V(1.12,.55,.72)],.105,silver);box(deck,.51,.28,.67,dark,1.1,.45,.82);tube(deck,[V(1.08,.32,.82),V(1.03,.22,.85)],.04,gold);
 // Macro: two solid groove walls generated from one mono lateral signal; move the block under the fixed stylus.
 const groove=new THREE.Group();macro.add(groove);
 const length=23,steps=280;
 for(const side of [-1,1]){
  const xyz:number[]=[],indices:number[]=[];
  for(let i=0;i<=steps;i++){const z=-length/2+i*length/steps,x=wave(z);xyz.push(x+side*.16,-.15,z,x+side*.62,.38,z,x+side*2.4,.38,z,x+side*2.4,-.6,z);}
  for(let i=0;i<steps;i++)for(let j=0;j<3;j++){const a=i*4+j,b=a+4;indices.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));g.setIndex(indices);g.computeVertexNormals();
  const wall=mat('#4b5155',.52,.36);wall.side=THREE.DoubleSide;mesh(groove,g,wall);
 }
 const stylus=new THREE.Group();macro.add(stylus);
 const diamond=mesh(stylus,new THREE.ConeGeometry(.20,.66,32),white,0,.45,0);diamond.rotation.z=Math.PI;
 tube(stylus,[V(0,.78,0),V(.0,1.45,-1.15),V(0,1.8,-1.7)],.075,silver);box(stylus,1.2,.55,1.2,dark,0,1.85,-1.9);
 const parts=[new THREE.Group(),new THREE.Group(),new THREE.Group()];parts.forEach(p=>cartridge.add(p));
 box(parts[0],2.65,.30,1.5,dark);box(parts[0],2.65,.3,1.5,dark,0,.68,0);
 for(const x of [-1,1])box(parts[0],.27,.65,1.5,dark,x*1.2,.33,0);
 for(const x of [-.6,.6]){const core=disk(parts[1],.25,1.1,silver,x,0,0);core.rotation.x=Math.PI/2;for(let i=0;i<14;i++){const ring=mesh(parts[1],new THREE.TorusGeometry(.3,.045,8,20),gold,x,0,-.48+i*.075);}}
 box(parts[2],.42,.34,.54,gold);tube(parts[2],[V(0,-.05,0),V(0,-.5,.9),V(0,-.8,1.25)],.065,silver);mesh(parts[2],new THREE.ConeGeometry(.13,.25,20),white,0,-.93,1.25).rotation.z=Math.PI;
 const lensPoint=V(0,0,0),focusA=V(-1,.35,0),focusB=V(1.1,.4,.82);
 const phosphor=createPhosphor(hud);const pose=cameraTrack([[0,[7,6,14,-.6,.3,0]],[8,[5,6.8,13,-.7,.3,0]],[9,[4.3,4.5,8,0,.45,0]],[19,[3.2,3.5,6.8,0,.55,0]],[31,[3.4,2.7,6.2,0,.6,0]],[32,[4.8,3.8,9,0,.4,0]],[43,[3.9,3.4,8,0,.4,0]],[44,[5,6,14,-.7,.3,0]],[54,[4,7,14,-.7,.3,0]]]);
 return t=>{
 t=Math.max(0,Math.min(54,t));const i=chapter(SHOTS,t);deck.visible=i===0||i===4;macro.visible=i===1||i===2;cartridge.visible=i===3;
 record.rotation.y=-t*Math.PI*2*33.333333/60;
 const travel=Math.max(0,Math.min(23,t-9))*.30;groove.position.z=travel;stylus.position.x=wave(-travel);
 const explode=windowAt(t,32,34,41,44);parts[0].position.y=.8+explode*1.25;parts[1].position.y=.25;parts[2].position.y=-.55-explode*.9;parts[2].position.x=wave(-t*.30)*.45;
 const p=pose(t);camera.position.set(p[0],p[1],p[2]);camera.lookAt(p[3],p[4],p[5]);lensPoint.set(0,.35,0);if(i===0||i===4)rackFocus(lensPoint,focusA,focusB,t,i===0?2:46,i===0?7:51);if(i===1||i===2)lensPoint.set(stylus.position.x,.18,0);if(i===3)lensPoint.set(0,.25,0);draw({focus:lensPoint,aperture:(i===1||i===2)? .56:.19,bloom:.17,grain:.008,warmth:.35,fade:cutFade(t,[9,32,44])});
 if(i===1||i===2)label(hud,project(V(stylus.position.x,.18,0)),1350,340,'STYLUS TIP');
 if(i===3){label(hud,project(V(.6,.25,0)),1350,290,'COILS');label(hud,project(V(0,parts[2].position.y,0)),120,390,'MOVING MAGNET');}
 if(i===2||i===3||i===4){
  const x=1150,y=585,bw=590,bh=175;hud.fillStyle='rgba(3,14,12,.87)';hud.fillRect(x,y,bw,bh);hud.strokeStyle='#4b7773';hud.strokeRect(x,y,bw,bh);
  for(let j=1;j<6;j++)line(hud,[[x+j*bw/6,y],[x+j*bw/6,y+bh]],'#183e3c',1);for(let j=1;j<4;j++)line(hud,[[x,y+j*bh/4],[x+bw,y+j*bh/4]],'#183e3c',1);
  const phase=i===2?-travel:-t*.30;const values:number[][]=[];for(let j=0;j<=200;j++){const a=j/200;values.push([x+18+a*(bw-36),y+bh/2-wave(phase+a*6)*180]);}
  phosphor(values,'#69e7bb','rgba(32,232,132,.15)',2.8);hud.font='20px monospace';hud.fillStyle='#9ee5d0';hud.fillText('ILLUSTRATIVE MONO SIGNAL',x+14,y-12);
 }
 editorial(hud,'ANALOG AUDIO',SHOTS,t,SHOTS[i].title,COPY[i],'#d7ad64','SCHEMATIC GROOVE / NOT TO SCALE');
 };
 },{shadows:true});
}
