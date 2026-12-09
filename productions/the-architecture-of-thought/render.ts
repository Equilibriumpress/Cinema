import * as THREE from 'three';
import {makeStage,chapter,editorial,smooth,windowAt,label,cameraTrack} from '../_shared/cinema-masters/stage';
import {hash3} from '../_shared/cinema-masters/flow-seeds.js';
import {SHOTS,COPY} from './scenes';
import {cutFade,rackFocus} from '../_shared/cinema-masters/cinematic';
const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
export function createRenderer(){
 return makeStage('#071823',({scene,camera,hud,mesh,material,geometry,draw,project})=>{
  const net=new THREE.Group(),cell=new THREE.Group(),macro=new THREE.Group();scene.add(net,cell,macro);
  const membrane=material(new THREE.MeshStandardMaterial({color:'#3c9f9e',roughness:.43,metalness:.1,emissive:'#123f48',emissiveIntensity:.3}));
  const branch=material(new THREE.MeshStandardMaterial({color:'#398e9a',roughness:.58,emissive:'#123e48',emissiveIntensity:.4}));
  const nucleus=material(new THREE.MeshStandardMaterial({color:'#b8e4d7',roughness:.45,emissive:'#326269',emissiveIntensity:.6}));
  const gold=material(new THREE.MeshStandardMaterial({color:'#f4ba61',emissive:'#d88b27',emissiveIntensity:1.6,roughness:.4}));
  const sphere=geometry(new THREE.SphereGeometry(1,24,16));
  const small=geometry(new THREE.IcosahedronGeometry(1,1));
  const tube=(parent:THREE.Object3D,pts:THREE.Vector3[],r:number,m:THREE.Material)=>{const curve=new THREE.CatmullRomCurve3(pts);mesh(parent,new THREE.TubeGeometry(curve,Math.max(14,pts.length*8),r,6,false),m);return curve;};
  const centers:THREE.Vector3[]=[];
  for(let i=0;i<19;i++){const a=i*2.39996323,r=2.2+hash3(i,2,7)*4.1;centers.push(V(Math.cos(a)*r,(hash3(i,3,7)-.5)*3.7,Math.sin(a)*r*.66));}
  const curves:THREE.CatmullRomCurve3[]=[];
  centers.forEach((p,i)=>{
   const o=mesh(net,small,membrane,p.x,p.y,p.z);o.scale.setScalar(.23+hash3(i,0,2)*.12);
   for(let j=0;j<4;j++){const a=j*Math.PI/2+i;const end=p.clone().add(V(Math.cos(a)*.95,(hash3(i,j,5)-.5)*.8,Math.sin(a)*.8));tube(net,[p,p.clone().lerp(end,.55).add(V(0,.15,0)),end],.025,branch);}
   for(const offset of [1,4]){const dest=centers[(i+offset)%centers.length];curves.push(tube(net,[p,p.clone().lerp(dest,.38).add(V(0,.45,0)),p.clone().lerp(dest,.75).add(V(.2,-.25,0)),dest],.016,branch));}
  });
  const pointCount=curves.length*3,positions=new Float32Array(pointCount*3),phases=new Float32Array(pointCount);
  for(let i=0;i<pointCount;i++)phases[i]=hash3(i,4,8);
  const pg=geometry(new THREE.BufferGeometry());pg.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));pg.setAttribute('phase',new THREE.BufferAttribute(phases,1));
  const pulse=material(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{clock:{value:0}},vertexShader:`
   attribute float phase; uniform float clock; varying float intensity;
   void main(){vec4 mv=modelViewMatrix*vec4(position,1.);intensity=.55+.45*sin(clock*2.+phase*6.283);gl_PointSize=clamp(125./max(1.,-mv.z),3.,22.);gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`varying float intensity;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*5.)*(1.-smoothstep(.72,1.,r));gl_FragColor=vec4(mix(vec3(.12,.75,.9),vec3(1.,.72,.24),intensity),a*.95);}`}));
  const points=new THREE.Points(pg,pulse);points.frustumCulled=false;net.add(points);
  const soma=mesh(cell,sphere,membrane,-2.8,0,0);soma.scale.set(1.0,.83,.88);const nuc=mesh(cell,sphere,nucleus,-2.8,.33,.32);nuc.scale.setScalar(.37);
  for(let j=0;j<7;j++){const a=j*6.283/7;const p=V(-2.8,0,0),mid=V(-3.7-Math.abs(Math.cos(a))*.5,Math.sin(a)*1.0,Math.cos(a)*.8),end=mid.clone().add(V(-.7,Math.sin(a)*.8,Math.cos(a)*.6));tube(cell,[p,mid,end],.095,branch);for(const q of [-1,1])tube(cell,[mid,end,end.clone().add(V(-.5,q*.5,.35*q))],.041,branch);}
  const axon=tube(cell,[V(-2,0,0),V(-.7,-.12,.15),V(.7,.19,-.12),V(2.4,-.14,.2),V(4,0,0)],.115,branch);
  const sheath=material(new THREE.MeshStandardMaterial({color:'#729dba',roughness:.45,metalness:.12}));
  for(let i=0;i<5;i++){const u=.16+i*.14,p=axon.getPointAt(u),d=axon.getTangentAt(u);const o=mesh(cell,new THREE.CapsuleGeometry(.20,.51,5,12),sheath,p.x,p.y,p.z);o.quaternion.setFromUnitVectors(V(0,1,0),d);}
  for(let i=0;i<5;i++){const a=i*6.283/5;tube(cell,[V(4,0,0),V(4.4,Math.sin(a)*.42,Math.cos(a)*.42),V(4.9,Math.sin(a)*.7,Math.cos(a)*.7)],.062,branch);}
  const impulse=mesh(cell,sphere,gold);impulse.scale.setScalar(.18);
  const term=mesh(macro,sphere,membrane,-2.0,0,0);term.scale.set(1.65,1.23,1.25);
  const receiver=mesh(macro,sphere,branch,2.1,0,0);receiver.scale.set(1.55,1.25,1.25);
  const vesicles:THREE.Mesh[]=[],molecules:THREE.Mesh[]=[];
  for(let i=0;i<12;i++){const a=i*2.39996;const o=mesh(macro,small,nucleus,-1.62+Math.cos(a)*.63,Math.sin(a)*.66,(hash3(i,5,2)-.5)*.75);o.scale.setScalar(.13);vesicles.push(o);}
  for(let i=0;i<22;i++){const o=mesh(macro,small,gold);o.scale.setScalar(.065+hash3(i,9,7)*.035);molecules.push(o);}
  for(let i=0;i<5;i++){const a=(i-2)*.21;mesh(macro,new THREE.TorusGeometry(.14,.045,8,18),nucleus,.71,a,0).rotation.y=Math.PI/2;}
  const lensPoint=V(0,0,0),focusA=V(-2.8,0,0),focusB=V(2.1,0,0);
  const pose=cameraTrack([[0,[0,4.7,16,0,0,0]],[8,[0,4.0,15,0,0,0]],[12,[0,3.8,16,-.15,0,0]],[19,[0,3.0,14,.2,0,0]],[29,[2,2.8,13,1.1,0,0]],[30,[0,3.1,11,0,0,0]],[42,[1,2.5,10,0,0,0]],[43,[0,4,17,0,0,0]],[54,[1.5,5,16,0,0,0]]]);
  return t=>{
   t=Math.max(0,Math.min(54,t));const i=chapter(SHOTS,t);
   net.visible=i===0||i===4;cell.visible=i===1||i===2;macro.visible=i===3;
   pulse.uniforms.clock.value=t;
   if(net.visible){for(let j=0;j<pointCount;j++){const curve=curves[Math.floor(j/3)],u=(t*.19+phases[j])%1,p=curve.getPointAt(u);positions[j*3]=p.x;positions[j*3+1]=p.y;positions[j*3+2]=p.z;}pg.attributes.position.needsUpdate=true;net.rotation.y=.07*Math.sin(t*.2);}
   impulse.visible=i===2;if(impulse.visible){const u=((t-19)*.36)%1;impulse.position.copy(axon.getPointAt(u));impulse.scale.setScalar(.17+.05*Math.sin(t*7)**2);}
   if(macro.visible){for(let j=0;j<molecules.length;j++){const a=((t-30)*.42+hash3(j,7,3))%1;const o=molecules[j];o.position.set(-.6+1.3*a,(hash3(j,3,6)-.5)*1.45,.35+(hash3(j,2,4)-.5)*.55);o.scale.setScalar((.06+.03*hash3(j,8,1))*(.5+.5*Math.sin(Math.PI*a)));}}
   const p=pose(t);camera.position.set(p[0],p[1],p[2]);camera.lookAt(p[3],p[4],p[5]);lensPoint.set(0,0,0);if(i===1)rackFocus(lensPoint,focusA,focusB,t,12,18);if(i===2)lensPoint.copy(impulse.position);if(i===3)rackFocus(lensPoint,focusA,focusB,t,33,40);draw({focus:lensPoint,aperture:i===3?.50:i===2?.35:.12,bloom:.28,grain:.006,warmth:-.25,fade:cutFade(t,[8,30,43])});
   if(i===1){label(hud,project(V(-3.9,.8,0)),100,320,'DENDRITES','#9de1dd');label(hud,project(V(1,0,0)),1440,390,'AXON','#9de1dd');}
   if(i===2)label(hud,project(impulse.position),1320,320,'ACTION POTENTIAL','#e3bd78');
   if(i===3){label(hud,project(V(0,0,.4)),780,215,'SYNAPTIC GAP','#e3bd78');label(hud,project(V(1.2,.3,.2)),1420,440,'RECEPTORS','#9de1dd');}
   editorial(hud,'NEUROSCIENCE',SHOTS,t,SHOTS[i].title,COPY[i],'#8bd6d0','CONCEPTUAL MODEL / NOT TO SCALE');
  };
 });
}
