import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { ProductionRenderer, RenderContext } from '../../src/renderer/types';
import { involute, slab, circle, spiralStrip, clubWheel, windows } from './gears.js';
import { SHOTS, COPY, ramp } from './scenes';
import {createFilmFinish,configureLighting,rackFocus,type Finish} from '../_shared/cinema-masters/cinematic';
import {createSurfaceLibrary,type SurfaceLibrary} from '../_shared/cinema-masters/materials';

export function createRenderer(): ProductionRenderer {
 let renderer: THREE.WebGLRenderer | null=null, scene: THREE.Scene | null=null, camera: THREE.PerspectiveCamera | null=null;
 let overlay: HTMLCanvasElement | null=null, env: THREE.WebGLRenderTarget | null=null;
 let w=1920,h=1080;
 let hud:CanvasRenderingContext2D|null=null,finish:Finish|null=null,surfaces:SurfaceLibrary|null=null;
 const lensPoint=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3();
 const marker=new THREE.Vector3();
 const model=new THREE.Group(), spring=new THREE.Group(), lid=new THREE.Group(), balance=new THREE.Group(), escapement=new THREE.Group();
 const wheels: THREE.Group[]=[];
 const geometries=new Set<THREE.BufferGeometry>(), materials=new Set<THREE.Material>();
 const coords=[[-2.25,0],[.15,0],[2.15,0]]; // pitch distances: 2.4 and 2.0
 const teeth=[40,20,30], moduleSize=.08;
 const mat=(color:string,metalness=.88,roughness=.28)=>{const m=new THREE.MeshStandardMaterial({color,metalness,roughness});materials.add(m);return m;};
 const mesh=(parent:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{geometries.add(g);const o=new THREE.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;};
 const ring=(parent:THREE.Object3D,r:number,t:number,m:THREE.Material,x=0,y=0,z=0)=>{const o=mesh(parent,new THREE.TorusGeometry(r,t,12,100),m,x,y,z);o.rotation.x=Math.PI/2;return o;};
 const disc=(parent:THREE.Object3D,r:number,d:number,m:THREE.Material,x=0,y=0,z=0)=>mesh(parent,new THREE.CylinderGeometry(r,r,d,80),m,x,y,z);
 const focus=new THREE.Vector3();
 return {
  adapterId:'threejs',
  initialize(context:RenderContext){
   w=context.width;h=context.height;
   renderer=new THREE.WebGLRenderer({canvas:context.canvas,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
   renderer.setPixelRatio(1);renderer.setSize(w,h,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
   scene=new THREE.Scene();scene.background=new THREE.Color('#101820');
   const room=new RoomEnvironment();const pmrem=new THREE.PMREMGenerator(renderer);env=pmrem.fromScene(room,.05);scene.environment=env.texture;room.dispose();pmrem.dispose();
   camera=new THREE.PerspectiveCamera(33,w/h,.1,80);
   scene.add(new THREE.HemisphereLight('#d5e9ff','#35251b',1.25));
   const key=new THREE.DirectionalLight('#fff0d4',3.2);key.position.set(-5,9,6);scene.add(key);
   const rim=new THREE.DirectionalLight('#85bcff',2.2);rim.position.set(6,5,-7);scene.add(rim);
   const brass=mat('#d7a24f'),steel=mat('#aebfcc',.92,.23),dark=mat('#394a54',.65,.43),ruby=mat('#a11c42',.4,.2),blue=mat('#5f9ac2',.7,.3);
   surfaces=createSurfaceLibrary();surfaces.apply(brass,'brushed',.012);surfaces.apply(steel,'brushed',.009);surfaces.apply(dark,'brushed',.007);
   scene.add(model);model.add(spring,lid,balance,escapement);
   // Mainplate and decorated outer bezel; the movement is schematic.
   disc(model,4.35,.20,dark,0,-.24,0);ring(model,4.22,.065,steel,0,-.09,0);ring(model,3.98,.025,brass,0,-.10,0);
   for(let i=0;i<60;i++){const ang=i*Math.PI/30;const r=4.10;const mark=mesh(model,new THREE.BoxGeometry(i%5===0?.055:.025,.035,i%5===0?.20:.09),steel,Math.sin(ang)*r,-.08,Math.cos(ang)*r);mark.rotation.y=ang;}
   for(let i=0;i<8;i++){const ang=i*Math.PI/4;const x=3.55*Math.cos(ang),z=3.55*Math.sin(ang);disc(model,.12,.09,steel,x,-.06,z);mesh(model,new THREE.BoxGeometry(.15,.025,.025),dark,x,0,z);}
   // Genuine upstream involute profiles, extruded with spoke windows.
   teeth.forEach((n,i)=>{
    const g=new THREE.Group();model.add(g);wheels.push(g);
    const profile=involute(n,moduleSize,{steps:5});
    const holes=i===0?[circle(.22)]:[circle(.12),...windows(4,.25,profile.rf*.91,.085)];
    mesh(g,slab(profile.pts,holes,.18,.018),i===0?brass:steel);
    disc(g,i===0?.25:.20,.34,brass,0,.12,0);disc(g,.09,.38,ruby,0,.14,0);
    g.position.set(coords[i][0],0,coords[i][1]);
   });
   spring.position.set(-2.25,.25,0);lid.position.set(-2.25,.55,0);
   ring(spring,1.31,.08,brass);disc(spring,.15,.25,steel);
   mesh(spring,spiralStrip((theta:number)=>.22+theta*.033,4.8,.047,.12,90),blue,0,.04,0);
   disc(lid,1.30,.12,brass);ring(lid,1.10,.026,steel,0,.07,0);
   for(let i=0;i<12;i++){const q=i*Math.PI/6;disc(lid,.035,.025,dark,Math.cos(q)*1.17,.085,Math.sin(q)*1.17);}
   escapement.position.set(2.15,.42,0);mesh(escapement,slab(clubWheel(15,.88,.57),[circle(.10)],.12,.01),brass);
   balance.position.set(.9,.20,-2.36);ring(balance,.88,.10,brass);ring(balance,.70,.025,steel);
   for(let i=0;i<3;i++){const q=i*Math.PI/1.5;const beam=mesh(balance,new THREE.BoxGeometry(.72,.08,.08),brass,Math.cos(q)*.36,0,Math.sin(q)*.36);beam.rotation.y=-q;}
   disc(balance,.13,.18,ruby);mesh(balance,spiralStrip((theta:number)=>.12+theta*.023,3.5,.018,.035,65),blue,0,.13,0);
   // Jewel bearings and a restrained lower bridge.
   for(const [x,z] of [[-.85,1.65],[1.75,1.75],[-1.95,-2.4]]){disc(model,.23,.15,steel,x,-.01,z);disc(model,.12,.17,ruby,x,.02,z);}
   configureLighting(renderer,scene,key,true);finish=createFilmFinish(renderer,w,h);
   overlay=document.createElement('canvas');overlay.width=w;overlay.height=h;hud=overlay.getContext('2d');
   if(!context.isExporting){Object.assign(overlay.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});context.container.appendChild(overlay);}
  },
  renderFrame(time:number){
   if(!renderer||!scene||!camera||!overlay)return;
   const t=Math.max(0,Math.min(48,time));
   const phase=SHOTS.findIndex(s=>t<s.end);const i=phase<0?4:phase;
   const open=ramp(t,7,10)*(1-ramp(t,14,16));
   const spread=ramp(t,16,19)*(1-ramp(t,23,26));
   const detail=ramp(t,26,29)*(1-ramp(t,34,37));
   lid.position.y=.55+open*2.35;spring.position.y=.25+open*.40;
   const angle=t*.42;
   wheels.forEach((g,j)=>{g.position.y=.02+spread*(j+1)*.52;g.rotation.y=(j%2?-1:1)*angle*teeth[0]/teeth[j]+(j===1?Math.PI/teeth[j]:0);});
   escapement.position.y=.42+detail*.38;escapement.rotation.y=angle*teeth[0]/teeth[2];
   balance.position.y=.20+detail*.34;balance.rotation.y=Math.sin(t*Math.PI*3)*.65;
   // Continuous camera motion and feature framing, no frame-delta accumulation.
   const zoom=ramp(t,7,10)*(1-ramp(t,13,16));const close=detail;
   const cx=-2.0*zoom+1.25*close,cz=-1.05*close;
   const az=.34+.20*Math.sin(t*.12);
   const distance=16.2-4.1*zoom-3.1*close+1.7*spread;
   focus.set(cx,.15+.75*open+.35*spread,cz+.70);
   camera.position.set(cx+Math.sin(az)*distance,11.4-2.1*close+1.1*spread,cz+Math.cos(az)*distance);
   camera.lookAt(focus);a.set(cx,.25,cz);b.set(-2.25,.25,0);lensPoint.copy(a);if(i===1)rackFocus(lensPoint,a,b,t,7,10);if(i===3){a.set(2.15,.42,0);b.set(.9,.2,-2.36);rackFocus(lensPoint,a,b,t,28,33);}
   finish!.draw(scene,camera,t,{focus:lensPoint,aperture:(i===1||i===3)? .65:.12,bloom:.17,grain:.008,warmth:.32});
   const ctx=hud;if(!ctx)return;
   ctx.clearRect(0,0,w,h);ctx.save();ctx.scale(w/1920,h/1080);
   const grad=ctx.createLinearGradient(0,820,0,1080);grad.addColorStop(0,'rgba(9,15,20,0)');grad.addColorStop(1,'rgba(9,15,20,.96)');ctx.fillStyle=grad;ctx.fillRect(0,820,1920,260);
   ctx.fillStyle='#c9a35e';ctx.font='500 24px monospace';ctx.fillText('CINEMA MASTERS  /  HOROLOGY',90,72);
   ctx.textAlign='right';ctx.fillText('0'+(i+1)+' / 05',1830,72);ctx.textAlign='left';
   // Project real object anchors into the captured overlay. One or two labels only.
   const label=(obj:THREE.Object3D,text:string,x:number,y:number)=>{
    obj.getWorldPosition(marker);marker.project(camera!);
    const px=(marker.x+1)*960,py=(1-marker.y)*540;
    if(px<120||px>1800||py<110||py>805)return;
    ctx.strokeStyle='#e3bd78';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(x,y);ctx.lineTo(x+150,y);ctx.stroke();
    ctx.fillStyle='#e3bd78';ctx.beginPath();ctx.arc(px,py,5,0,Math.PI*2);ctx.fill();
    ctx.font='25px monospace';ctx.fillText(text,x,y-13);
   };
   if(open>.7)label(spring,'MAINSPRING',115,370);
   if(spread>.7)label(wheels[1],'GEAR TRAIN',120,350);
   if(detail>.7){label(balance,'BALANCE',105,315);label(escapement,'ESCAPE WHEEL',1450,450);}

   const local=t-SHOTS[i].start;ctx.globalAlpha=i===0?1:Math.max(.15,ramp(local,0,.65));
   ctx.fillStyle='#f6f1e8';ctx.font=i===0||i===4?'600 68px Georgia, serif':'600 48px Georgia, serif';ctx.fillText(COPY[i][0],90,932);
   ctx.fillStyle='#d9e3eb';ctx.font='32px sans-serif';ctx.fillText(COPY[i][1],90,986);ctx.globalAlpha=1;
   ctx.fillStyle='#8c9ca8';ctx.font='19px monospace';ctx.fillText('SCHEMATIC MOVEMENT  /  NOT TO SCALE',90,1037);
   ctx.fillStyle='#52626e';ctx.fillRect(90,1054,1740,3);ctx.fillStyle='#d7ad64';ctx.fillRect(90,1054,1740*t/48,3);ctx.restore();
  },
  resize(width:number,height:number){w=width;h=height;renderer?.setSize(w,h,false);finish?.resize(w,h);if(camera){camera.aspect=w/h;camera.updateProjectionMatrix();}if(overlay){overlay.width=w;overlay.height=h;}},
  getDiagnostics(){return finish?.diagnostics()||[];},
  captureCanvas(target:HTMLCanvasElement){const ctx=target.getContext('2d');if(!ctx||!renderer||!overlay)throw Error('Watch frame capture unavailable');ctx.drawImage(renderer.domElement,0,0,target.width,target.height);ctx.drawImage(overlay,0,0,target.width,target.height);},
  dispose(){overlay?.remove();overlay=null;hud=null;geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());geometries.clear();materials.clear();surfaces?.dispose();surfaces=null;finish?.dispose();finish=null;env?.dispose();env=null;renderer?.dispose();renderer=null;scene=null;camera=null;model.clear();spring.clear();lid.clear();balance.clear();escapement.clear();wheels.length=0;}
 };
}
