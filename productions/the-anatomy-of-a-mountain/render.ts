import * as THREE from 'three';
import {makeStage,chapter,editorial,label,cameraTrack,smooth,line} from '../_shared/cinema-masters/stage';
import {hex2w} from '../_shared/cinema-masters/hex-grid.js';
import {hash} from '../_shared/cinema-masters/upstream-core.js';
import {SHOTS,COPY} from './scenes';
import {cutFade} from '../_shared/cinema-masters/cinematic';
const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
const N=54,S=5.1,Z=3.9;
const peaks=[[-2,-1],[0,-2],[2,-1],[-1,1],[1,1]].map(([q,r],i)=>{const [x,z]=hex2w(q,r);return {x:x*.8,z:z*.8,h:2.0+hash(i+8)*1.65};});
function valley(z:number){return .28+.48*Math.sin(z*.7);}
function height(x:number,z:number){let y=.50;for(const p of peaks){const d=(x-p.x)**2*.36+(z-p.z)**2*.38;y+=p.h*Math.exp(-d)*.65;}return y+.19*Math.sin(x*2.5+z*.8)*Math.cos(z*2.1)+.12*Math.sin(x*5.7-z*3.4);}
function cut(x:number,z:number){return Math.exp(-((x-valley(z))**2)*2.1)*.92;}
export function createRenderer(){
 return makeStage('#132332',({scene,camera,hud,mesh,material,geometry,draw,project})=>{
 const model=new THREE.Group();scene.add(model);
 const terrain=new THREE.BufferGeometry(),pos:number[]=[],col:number[]=[],base:number[]=[],erosion:number[]=[];
 const c=new THREE.Color();const add=(x:number,z:number)=>{
  const y=height(x,z);pos.push(x,y,z);base.push(x,.23+(y-.23)*.23,z);erosion.push(x,Math.max(.18,y-cut(x,z)),z);
  const h=y-cut(x,z);c.set(h>2.65?'#dce4e1':h>1.8?'#939f9e':h>1.05?'#778e73':'#506b59');c.multiplyScalar(.90+hash(x*123+z*19)*.16);col.push(c.r,c.g,c.b);
 };
 // Non-indexed faceted triangles, vertex colors and two explicit absolute morph shapes.
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=-S+2*S*i/N,z=-Z+2*Z*j/N,xx=x+2*S/N,zz=z+2*Z/N;add(x,z);add(x,zz);add(xx,z);add(xx,z);add(x,zz);add(xx,zz);}
 terrain.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));terrain.setAttribute('color',new THREE.Float32BufferAttribute(col,3));terrain.morphAttributes.position=[new THREE.Float32BufferAttribute(base,3),new THREE.Float32BufferAttribute(erosion,3)];terrain.computeVertexNormals();
 const rock=material(new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.88,side:THREE.DoubleSide}));
 const surface=mesh(model,terrain,rock);const morph=surface.morphTargetInfluences!;
 const bandColors=['#394b56','#a77c5c','#d5b08c','#7c8f82'];
 const sides:THREE.Mesh[]=[];
 const edge=(fn:(u:number)=>[number,number])=>{
  for(let band=0;band<4;band++){
   const p:number[]=[],a:number[]=[],b:number[]=[];
   const push=(u:number,upper:boolean)=>{
    const [x,z]=fn(u),y=height(x,z),lo=-1.25+(band)*.35,hi=lo+.35;
    const top=band===3&&upper;const folded=.11*Math.sin(x*.85+z*.53);
    const v=top?y:(upper?hi:lo)+folded;
    p.push(x,v,z);a.push(x,top?.23+(y-.23)*.23:v,z);b.push(x,top?Math.max(.18,y-cut(x,z)):v,z);
   };
   for(let j=0;j<N;j++){const u=j/N,v=(j+1)/N;push(u,false);push(u,true);push(v,true);push(u,false);push(v,true);push(v,false);}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.morphAttributes.position=[new THREE.Float32BufferAttribute(a,3),new THREE.Float32BufferAttribute(b,3)];g.computeVertexNormals();
   const m=material(new THREE.MeshStandardMaterial({color:bandColors[band],roughness:.95,side:THREE.DoubleSide,flatShading:true}));sides.push(mesh(model,g,m));
  }
 };
 edge(u=>[-S+2*S*u,Z]);edge(u=>[-S+2*S*u,-Z]);edge(u=>[-S,-Z+2*Z*u]);edge(u=>[S,-Z+2*Z*u]);
 const bottom=mesh(model,new THREE.BoxGeometry(2*S,.12,2*Z),material(new THREE.MeshStandardMaterial({color:'#273844',roughness:.9})),0,-1.32,0);
 const river=new THREE.Group();model.add(river);const waterMat=material(new THREE.MeshStandardMaterial({color:'#4aa8bc',metalness:.1,roughness:.30,emissive:'#123a43',emissiveIntensity:.35}));
 const rpts:THREE.Vector3[]=[];for(let j=0;j<=90;j++){const z=-Z+j*2*Z/90,x=valley(z);rpts.push(V(x,Math.max(.18,height(x,z)-cut(x,z))+.035,z));}
 const curve=new THREE.CatmullRomCurve3(rpts);mesh(river,new THREE.TubeGeometry(curve,160,.064,8,false),waterMat);
 const dots:THREE.Mesh[]=[];const dotGeo=geometry(new THREE.SphereGeometry(.065,10,8));const dm=material(new THREE.MeshBasicMaterial({color:'#c6eef0'}));for(let j=0;j<14;j++)dots.push(mesh(river,dotGeo,dm));
 const arrows=new THREE.Group();model.add(arrows);const am=material(new THREE.MeshBasicMaterial({color:'#d7ad64'}));
 for(const x of [-3.6,-1.8,1.8,3.6]){const arrow=new THREE.Group();arrow.position.set(x,-.25,Z+.3);arrows.add(arrow);mesh(arrow,new THREE.CylinderGeometry(.035,.035,.68,8),am,0,.3,0);mesh(arrow,new THREE.ConeGeometry(.12,.28,10),am,0,.78,0);}
 const lensPoint=V(0,.65,0);
 const pose=cameraTrack([[0,[8,7.8,15,0,.65,0]],[8,[6,8.5,15,0,.75,0]],[9,[7,7,16,0,.65,0]],[21,[6.8,8,15,0,.8,0]],[33,[3,9.3,15,0,.8,0]],[45,[1.2,6.3,17,0,.45,0]],[54,[7,8.4,15,0,.7,0]]]);
 return t=>{
 t=Math.max(0,Math.min(54,t));const i=chapter(SHOTS,t);
 const uplift=i===0?0:1-smooth(t,9,20);
 const erode=i===0?1:i===1?0:smooth(t,21,32);
 // Opening is a resolved landform; cut to a lower relief at the start of uplift.
 morph[0]=uplift;morph[1]=erode;
 for(const o of sides){o.morphTargetInfluences![0]=uplift;o.morphTargetInfluences![1]=erode;}
 river.visible=erode>.95;arrows.visible=i===1;
 arrows.position.y=.12*Math.sin(t*2.3);
 for(let j=0;j<dots.length;j++)dots[j].position.copy(curve.getPointAt((t*.12+j/dots.length)%1));
 const p=pose(t);camera.position.set(p[0],p[1],p[2]);camera.lookAt(p[3],p[4],p[5]);lensPoint.set(0,i===3?-.15:.85,i===3?Z:0);draw({focus:lensPoint,aperture:i===3?.28:.06,bloom:.06,grain:.007,warmth:.25,fade:cutFade(t,[9])});
 if(i===1)label(hud,project(V(-1.8,.2,Z+.3)),100,350,'UPLIFT');
 if(i===2||i===4)label(hud,project(rpts[58]),1370,340,'RIVER VALLEY','#96dce5');
 if(i===3){label(hud,project(V(2.8,-.4,Z)),1390,380,'ROCK LAYERS');label(hud,project(V(-2.9,height(-2.9,Z),Z)),100,275,'SURFACE RELIEF');}
 editorial(hud,'GEOLOGY',SHOTS,t,SHOTS[i].title,COPY[i],'#d7ad64','FICTIONAL TERRAIN / COMPRESSED GEOLOGICAL TIME');
 };
 },{shadows:true});
}
