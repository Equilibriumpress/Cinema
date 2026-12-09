import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {ProductionRenderer,RenderContext} from '../../../src/renderer/types';
import {seg,ss,track} from './upstream-core.js';
import {createFilmFinish,configureLighting,type Lens,type Finish} from './cinematic';
import {createSurfaceLibrary,type SurfaceLibrary} from './materials';
export const W=1920,H=1080;
export type Shot={id:string;title:string;start:number;end:number;summary:string};
export type Vec=[number,number,number];
export const smooth=(t:number,a:number,b:number)=>ss(seg(t,a,b));
export const windowAt=(t:number,a:number,b:number,c:number,d:number)=>smooth(t,a,b)*(1-smooth(t,c,d));
export const chapter=(shots:readonly Shot[],t:number)=>{const index=shots.findIndex(s=>t<s.end);return index<0?shots.length-1:index;};
export const cameraTrack=(keys:Array<[number,number[]]>)=>track(keys);
export interface Stage {
 renderer:THREE.WebGLRenderer;scene:THREE.Scene;camera:THREE.PerspectiveCamera;hud:CanvasRenderingContext2D;
 mesh:(parent:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x?:number,y?:number,z?:number)=>THREE.Mesh;
 geometry:(g:THREE.BufferGeometry)=>THREE.BufferGeometry;
 material:<T extends THREE.Material>(m:T)=>T;
 surfaces:SurfaceLibrary; draw:(lens?:Lens)=>void; snapshot:(target:HTMLCanvasElement)=>void; project:(v:THREE.Vector3)=>[number,number];
}
export function line(ctx:CanvasRenderingContext2D,points:readonly (readonly number[])[],color:string,width=2){
 if(points.length<2)return;ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';points.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1]));ctx.stroke();
}
export function label(ctx:CanvasRenderingContext2D,p:[number,number],x:number,y:number,text:string,color='#e3bd78'){
 if(p[0]<50||p[0]>1870||p[1]<100||p[1]>825)return;
 line(ctx,[p,[x,y],[x+110,y]],color,2);ctx.fillStyle=color;ctx.beginPath();ctx.arc(p[0],p[1],5,0,Math.PI*2);ctx.fill();
 ctx.font='25px monospace';ctx.fillText(text,x,y-12);
}
export function editorial(ctx:CanvasRenderingContext2D,section:string,shots:readonly Shot[],t:number,title:string,copy:string,accent='#d7ad64',foot='ILLUSTRATIVE MODEL'){
 const i=chapter(shots,t);
 ctx.save();ctx.globalAlpha=1;ctx.textAlign='left';ctx.textBaseline='alphabetic';
 ctx.fillStyle=accent;ctx.font='500 24px monospace';ctx.fillText('CINEMA MASTERS / '+section,90,72);
 ctx.textAlign='right';ctx.fillText('0'+(i+1)+' / 0'+shots.length,1830,72);ctx.textAlign='left';
 const grad=ctx.createLinearGradient(0,790,0,H);grad.addColorStop(0,'rgba(9,15,20,0)');grad.addColorStop(1,'#0a1119');ctx.fillStyle=grad;ctx.fillRect(0,790,W,290);
 ctx.fillStyle='#f6f1e8';ctx.font='600 62px Georgia, serif';ctx.fillText(title,90,931,1740);
 ctx.fillStyle='#d9e3eb';ctx.font='32px sans-serif';ctx.fillText(copy,90,989,1740);
 ctx.fillStyle='#8faab9';ctx.font='19px monospace';ctx.fillText(foot,90,1037);
 ctx.fillStyle='#52626e';ctx.fillRect(90,1054,1740,3);ctx.fillStyle=accent;ctx.fillRect(90,1054,1740*Math.max(0,Math.min(1,t/shots[shots.length-1].end)),3);ctx.restore();
}
export function makeStage(background:string,build:(stage:Stage)=>((t:number)=>void),options:{shadows?:boolean;logicalWidth?:number;logicalHeight?:number;supersampling?:number}={}):ProductionRenderer{
 const lw=options.logicalWidth||W,lh=options.logicalHeight||H;
 let r:THREE.WebGLRenderer|null=null,s:THREE.Scene|null=null,c:THREE.PerspectiveCamera|null=null,overlay:HTMLCanvasElement|null=null,env:THREE.WebGLRenderTarget|null=null;
 let tick:((t:number)=>void)|null=null,w=W,h=H,clock=0,finish:Finish|null=null,surfaces:SurfaceLibrary|null=null;const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>(),v=new THREE.Vector3();
 return {adapterId:'threejs',initialize(ctx:RenderContext){
  w=ctx.width;h=ctx.height;r=new THREE.WebGLRenderer({canvas:ctx.canvas,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});r.setPixelRatio(1);r.setSize(w,h,false);r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;
  s=new THREE.Scene();s.background=new THREE.Color(background);c=new THREE.PerspectiveCamera(36,w/h,.05,160);
  const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(r);env=pmrem.fromScene(room,.05);s.environment=env.texture;room.dispose();pmrem.dispose();
  s.add(new THREE.HemisphereLight('#d9eeff','#36414b',1.45));const key=new THREE.DirectionalLight('#fff0d6',3.3);key.position.set(-5,12,8);s.add(key);const rim=new THREE.DirectionalLight('#7fb6ea',2.2);rim.position.set(6,5,-8);s.add(rim);
  overlay=document.createElement('canvas');overlay.width=w;overlay.height=h;const hud=overlay.getContext('2d');if(!hud)throw Error('Cinema overlay unavailable');
  if(!ctx.isExporting){Object.assign(overlay.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});ctx.container.appendChild(overlay);}
  finish=createFilmFinish(r,w,h,options.supersampling||1);surfaces=createSurfaceLibrary();
  tick=build({renderer:r,scene:s,camera:c,hud,surfaces,geometry:g=>{gs.add(g);return g;},material:m=>{ms.add(m);return m;},
   mesh:(parent,g,m,x=0,y=0,z=0)=>{gs.add(g);ms.add(m);const o=new THREE.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;},
   draw:(lens)=>{finish!.draw(s!,c!,clock,lens);},snapshot:target=>{if(target.width!==w||target.height!==h){target.width=w;target.height=h;}const g=target.getContext('2d')!;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.drawImage(r!.domElement,0,0,w,h);g.drawImage(overlay!,0,0,w,h);},project:p=>{v.copy(p).project(c!);return [(v.x+1)*lw/2,(1-v.y)*lh/2];}});
  configureLighting(r,s,key,options.shadows??false);
 },getDiagnostics(){return finish?.diagnostics()||[];},renderFrame(t){if(!overlay||!tick)return;const ctx=overlay.getContext('2d')!;ctx.setTransform(w/lw,0,0,h/lh,0,0);ctx.clearRect(0,0,lw,lh);clock=t;tick(t);},
 resize(width,height){w=width;h=height;r?.setSize(w,h,false);finish?.resize(w,h);if(c){c.aspect=w/h;c.updateProjectionMatrix();}if(overlay){overlay.width=w;overlay.height=h;}},
 captureCanvas(target){const ctx=target.getContext('2d');if(!ctx||!r||!overlay)throw Error('Cinema frame capture unavailable');ctx.clearRect(0,0,target.width,target.height);ctx.drawImage(r.domElement,0,0,target.width,target.height);ctx.drawImage(overlay,0,0,target.width,target.height);},
 dispose(){tick=null;overlay?.remove();overlay=null;gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());gs.clear();ms.clear();surfaces?.dispose();surfaces=null;finish?.dispose();finish=null;env?.dispose();env=null;r?.dispose();r=null;s?.clear();s=null;c=null;}
 };
}
