import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {ProductionRenderer,RenderContext} from '../../src/renderer/types';
import {SHOTS,ramp} from './scenes';
import {trunc} from './drafting.js';
import {createFilmFinish,configureLighting,type Finish} from '../_shared/cinema-masters/cinematic';
import {createSurfaceLibrary,type SurfaceLibrary} from '../_shared/cinema-masters/materials';
export function createRenderer():ProductionRenderer{
 let renderer:THREE.WebGLRenderer|null=null,scene:THREE.Scene|null=null,camera:THREE.PerspectiveCamera|null=null,overlay:HTMLCanvasElement|null=null,hud:CanvasRenderingContext2D|null=null,env:THREE.WebGLRenderTarget|null=null;
 let w=1920,h=1080,finish:Finish|null=null,surfaces:SurfaceLibrary|null=null;const lensPoint=new THREE.Vector3();
 const model=new THREE.Group(),roof=new THREE.Group(),walls=new THREE.Group(),structure=new THREE.Group(),services=new THREE.Group(),interior=new THREE.Group();
 const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>(),panels:THREE.Mesh[]=[];const panelOrigins:THREE.Vector3[]=[];
 const vec=new THREE.Vector3();const mat=(color:string,roughness=.65,metalness=0)=>{const m=new THREE.MeshStandardMaterial({color,roughness,metalness});ms.add(m);return m;};
 const box=(parent:THREE.Object3D,x:number,y:number,z:number,a:number,b:number,c:number,m:THREE.Material)=>{const g=new THREE.BoxGeometry(a,b,c);gs.add(g);const o=new THREE.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;};
 const pipe=(a:THREE.Vector3,b:THREE.Vector3,m:THREE.Material)=>{const d=b.clone().sub(a);const g=new THREE.CylinderGeometry(.065,.065,d.length(),12);gs.add(g);const o=new THREE.Mesh(g,m);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());services.add(o);};
 return {adapterId:'threejs',initialize(ctx:RenderContext){
 w=ctx.width;h=ctx.height;renderer=new THREE.WebGLRenderer({canvas:ctx.canvas,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(1);renderer.setSize(w,h,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
 scene=new THREE.Scene();scene.background=new THREE.Color('#102435');const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer);env=pmrem.fromScene(room,.05);scene.environment=env.texture;room.dispose();pmrem.dispose();
 camera=new THREE.PerspectiveCamera(35,w/h,.1,100);scene.add(new THREE.HemisphereLight('#e2efff','#3b444a',1.8));const key=new THREE.DirectionalLight('#fff0db',3.3);key.position.set(6,12,8);scene.add(key);const rim=new THREE.DirectionalLight('#8db9dc',2);rim.position.set(-6,5,-8);scene.add(rim);
 const concrete=mat('#d3cdc1'),steel=mat('#70889a',.35,.55),wood=mat('#ba8c58'),dark=mat('#354d5e'),copper=mat('#d7ad64',.35,.55),white=mat('#eee8da');
 surfaces=createSurfaceLibrary();surfaces.apply(concrete,'stone',.026);surfaces.apply(wood,'wood',.018);surfaces.apply(steel,'brushed',.008);surfaces.apply(white,'paper',.008);
 model.add(roof,walls,structure,services,interior);scene.add(model);
 box(model,0,-.25,0,9,.5,6.6,concrete);box(model,0,.03,0,8.5,.12,6.1,wood);
 for(const x of [-3.8,0,3.8])for(const z of [-2.7,2.7])box(structure,x,1.7,z,.20,3.4,.20,steel);
 for(const z of [-2.7,2.7])box(structure,0,3.42,z,8,.27,.25,steel);
 for(const x of [-3.8,-1.9,0,1.9,3.8])box(structure,x,3.42,0,.18,.22,5.6,steel);
 box(roof,0,3.72,0,8.6,.24,6.1,concrete);box(roof,0,3.89,0,8.7,.1,6.2,dark);
 for(const x of [-3,-1.5,0,1.5,3]){const p=box(walls,x,1.65,-2.83,1.45,3.1,.14,white);panels.push(p);panelOrigins.push(p.position.clone());}
 for(const z of [-1.8,0,1.8])for(const x of [-3.93,3.93]){const p=box(walls,x,1.65,z,.14,3.1,1.74,z===0?wood:white);panels.push(p);panelOrigins.push(p.position.clone());}
 // Open front is intentional: reveal furniture, circulation and service zone.
 box(interior,-2.1,.45,.2,2.8,.12,1.0,wood);for(const x of [-3.25,-.95])box(interior,x,.23,.2,.1,.45,.85,steel);
 box(interior,2.4,.4,-.9,1.3,.75,1.8,white);box(interior,2.4,.81,-.9,1.4,.09,1.9,wood);
 box(interior,.4,.7,-2.1,1.5,1.4,.45,dark);
 const pts=[[-3.4,3.08,-1.8],[0,3.08,-1.8],[0,3.08,1.9],[3.3,3.08,1.9]].map(p=>new THREE.Vector3(...p as [number,number,number]));
 for(let i=1;i<pts.length;i++)pipe(pts[i-1],pts[i],copper);
 for(const x of [-2.5,0,2.5]){pipe(new THREE.Vector3(x,3.08,-1.8),new THREE.Vector3(x,2.75,-1.8),copper);}
 configureLighting(renderer,scene,key,true);finish=createFilmFinish(renderer,w,h);
 overlay=document.createElement('canvas');overlay.width=w;overlay.height=h;hud=overlay.getContext('2d');if(!ctx.isExporting){Object.assign(overlay.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});ctx.container.appendChild(overlay);}
 },renderFrame(time:number){
 if(!renderer||!scene||!camera||!overlay||!hud)return;const t=Math.max(0,Math.min(50,time)),phase=SHOTS.findIndex(s=>t<s.end),i=phase<0?4:phase,u=t-SHOTS[i].start;
 const open=ramp(t,8,11)*(1-ramp(t,16,19)),wall=ramp(t,19,23)*(1-ramp(t,27,30)),service=ramp(t,30,33)*(1-ramp(t,37,40));
 roof.position.y=open*2.35+service*1.35;panels.forEach((p,j)=>{const o=panelOrigins[j];p.position.copy(o);if(j<5)p.position.z-=wall*(1.0+j*.08);else p.position.x+=Math.sign(o.x)*wall*(1.25+(j%3)*.10);});
 services.visible=i===3||service>0;services.position.y=.12*service;
 const az=.43+.19*Math.sin(t*.105);const d=15.8+open*2.6+wall*1.5-service*1.4;camera.position.set(Math.sin(az)*d,10.6+open*3.1,Math.cos(az)*d);camera.lookAt(0,1.65+open*.75,0);lensPoint.set(0,i===3?3.08:1.6,0);finish!.draw(scene,camera,t,{focus:lensPoint,aperture:i===3?.35:.10,bloom:.07,grain:.006,warmth:.15});
 const c=hud;c.setTransform(w/1920,0,0,h/1080,0,0);c.clearRect(0,0,1920,1080);
 c.fillStyle='#d7ad64';c.font='500 24px monospace';c.fillText('CINEMA MASTERS / ARCHITECTURE',90,72);c.textAlign='right';c.fillText('0'+(i+1)+' / 05',1830,72);c.textAlign='left';
 const project=(x:number,y:number,z:number)=>{vec.set(x,y,z).project(camera!);return [(vec.x+1)*960,(1-vec.y)*540];};
 const stroke=(pts:number[][],q:number)=>{const [p]=trunc(pts,q);if(p.length<2)return;c.beginPath();p.forEach((v:number[],j:number)=>j?c.lineTo(v[0],v[1]):c.moveTo(v[0],v[1]));c.stroke();};
 c.strokeStyle='rgba(190,221,238,.65)';c.lineWidth=2;c.setLineDash([12,9]);stroke([project(-4.5,-.05,-3.3),project(-4.5,-.05,3.3),project(4.5,-.05,3.3),project(4.5,-.05,-3.3),project(-4.5,-.05,-3.3)],ramp(u,0,1.4));c.setLineDash([]);
 const label=(anchor:number[],x:number,y:number,s:string)=>{const p=project(anchor[0],anchor[1],anchor[2]);c.strokeStyle='#d7ad64';stroke([p,[x,y],[x+145,y]],ramp(u,.4,1.6));if(u>1.3){c.fillStyle='#d7ad64';c.font='25px monospace';c.fillText(s,x,y-12);}};
 if(i===1)label([-3.8,2,2.7],100,355,'STEEL FRAME');if(i===2)label([3.93+wall*1.25,1.65,0],1430,410,'WALL PANEL');if(i===3)label([0,3.08,-1.8],100,350,'SERVICE ROUTE');
 const grad=c.createLinearGradient(0,790,0,1080);grad.addColorStop(0,'rgba(9,18,26,0)');grad.addColorStop(1,'#0b1722');c.fillStyle=grad;c.fillRect(0,790,1920,290);
 c.fillStyle='#f6f1e8';c.font='600 58px Georgia, serif';c.fillText(['Inside Architecture','01 / Structure','02 / Envelope','03 / Services','A building is a system'][i],90,930);
 c.fillStyle='#c9dce8';c.font='32px sans-serif';c.fillText(['A sectional study of a small pavilion.','Columns and beams carry the roof loads.','The envelope separates inside from outside.','Services distribute air, water and power.','Structure, enclosure and services work together.'][i],90,989);
 c.fillStyle='#8faab9';c.font='19px monospace';c.fillText('ILLUSTRATIVE MODEL / NOT AN ENGINEERING DRAWING',90,1037);c.fillStyle='#52626e';c.fillRect(90,1054,1740,3);c.fillStyle='#d7ad64';c.fillRect(90,1054,1740*t/50,3);
 },resize(width:number,height:number){w=width;h=height;renderer?.setSize(w,h,false);finish?.resize(w,h);if(camera){camera.aspect=w/h;camera.updateProjectionMatrix();}if(overlay){overlay.width=w;overlay.height=h;}},getDiagnostics(){return finish?.diagnostics()||[];},captureCanvas(target:HTMLCanvasElement){const c=target.getContext('2d');if(!c||!renderer||!overlay)throw Error('Architecture capture unavailable');c.drawImage(renderer.domElement,0,0,target.width,target.height);c.drawImage(overlay,0,0,target.width,target.height);},dispose(){overlay?.remove();overlay=null;hud=null;gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());gs.clear();ms.clear();surfaces?.dispose();surfaces=null;finish?.dispose();finish=null;env?.dispose();env=null;renderer?.dispose();renderer=null;scene=null;camera=null;for(const g of [model,roof,walls,structure,services,interior])g.clear();panels.length=0;panelOrigins.length=0;}
 };
}
