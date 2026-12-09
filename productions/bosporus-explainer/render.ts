import * as THREE from 'three';
import type {ProductionRenderer,RenderContext} from '../../src/renderer/types';
import {makeStage,cameraTrack,smooth} from '../_shared/cinema-masters/stage';
import {buildRelief,loadMap} from '../_shared/geographic/terrain';
import {buildGlobe,loadWorld,direction} from '../_shared/geographic/globe';
import {geoLabel,titles} from './labels';
import {SHOTS,DURATION} from './scenes';
const ROOT='geographic/bosporus-explainer/',amber='#f1c47b',teal='#8fddd9';
const shorePath:[[number,number],...[number,number][]]=[[29.13,41.235],[29.10,41.195],[29.075,41.165],[29.085,41.14],[29.075,41.115],[29.055,41.095],[29.055,41.08],[29.045,41.065],[29.025,41.045],[29.02,41.022],[29.005,41.005]];
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const cut=(t:number)=>Math.max(...[6,13,20,28,39,49,53].map(b=>.87*(1-smooth(Math.abs(t-b),0,.38))));
export function createRenderer():ProductionRenderer{
 let r:ProductionRenderer|null=null,disposed=false;const release:Array<()=>void>=[],notes:string[]=[];
 return {adapterId:'threejs',async initialize(c:RenderContext){
  disposed=false;
  const [world,wideData,nearData]=await Promise.all([loadWorld(),loadMap(ROOT,'regional'),loadMap(ROOT,'local')]);
  if(disposed)throw Error('Production disposed');
  for(const a of [wideData,nearData])if(a.meta.imageSource==='terrain-only')notes.push(a.meta.id+': real elevation-only surface; satellite imagery unavailable.');
  r=makeStage('#081521',s=>{
   const globe=buildGlobe(s,world),wide=buildRelief(s,wideData),near=buildRelief(s,nearData,20);release.push(globe.dispose,wide.dispose,near.dispose);
   const section=new THREE.Group();s.scene.add(section);
   const rock=s.material(new THREE.MeshStandardMaterial({color:'#6e8072',roughness:.93})),base=s.material(new THREE.MeshStandardMaterial({color:'#354b4a',roughness:1}));
   const water=s.material(new THREE.MeshStandardMaterial({color:'#286a86',transparent:true,opacity:.65,roughness:.25,metalness:.1,depthWrite:false,side:THREE.DoubleSide}));
   const shape=new THREE.Shape();const profile=[[-9,1.1],[-6,1.5],[-4.8,.65],[-3.4,0],[-2.8,-.7],[-1.7,-1.7],[.6,-2],[2,-1.6],[3.1,-.6],[3.8,0],[5.3,.8],[7,1.35],[9,1.0],[9,-2.8],[-9,-2.8]];
   profile.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
   s.mesh(section,new THREE.ExtrudeGeometry(shape,{depth:3.6,bevelEnabled:false}),rock,0,0,-1.8);
   s.mesh(section,new THREE.BoxGeometry(18,.22,3.8),base,0,-2.91,0);
   const waterTop=s.mesh(section,new THREE.PlaneGeometry(7.2,3.6),water,.2,.012,0);waterTop.rotation.x=-Math.PI/2;
   const waterFace=new THREE.Shape();waterFace.moveTo(-3.4,0);waterFace.lineTo(3.8,0);waterFace.lineTo(3.1,-.6);waterFace.lineTo(2,-1.6);waterFace.lineTo(.6,-2);waterFace.lineTo(-1.7,-1.7);waterFace.lineTo(-2.8,-.7);waterFace.closePath();
   s.mesh(section,new THREE.ShapeGeometry(waterFace),water,0,0,1.82);
   const boat=new THREE.Group();section.add(boat);const hull=s.material(new THREE.MeshStandardMaterial({color:'#e4c28d',roughness:.5})),deck=s.material(new THREE.MeshStandardMaterial({color:'#eff2e8',roughness:.6}));
   s.mesh(boat,new THREE.BoxGeometry(.83,.16,.28),hull,0,.09,0);s.mesh(boat,new THREE.BoxGeometry(.39,.17,.22),deck,-.08,.24,0);
   const routeMat=s.material(new THREE.MeshBasicMaterial({color:amber,transparent:true,opacity:.72}));
   const routeCurve=new THREE.CatmullRomCurve3(shorePath.map(([lon,lat])=>near.point(lon,lat,.10)));
   const route=s.mesh(near.group,new THREE.TubeGeometry(routeCurve,100,.024,6,false),routeMat);
   const dots=Array.from({length:10},(_,i)=>s.mesh(near.group,new THREE.SphereGeometry(.065,12,8),s.material(new THREE.MeshBasicMaterial({color:i%2?teal:amber}))));
   const cityLink=new THREE.CatmullRomCurve3([near.point(28.985,41.022,.18),near.point(29.012,41.017,.25),near.point(29.035,41.025,.18)]);
   const link=s.mesh(near.group,new THREE.TubeGeometry(cityLink,32,.027,6,false),s.material(new THREE.MeshBasicMaterial({color:teal,transparent:true,opacity:.8})));
   const ferry=s.mesh(near.group,new THREE.SphereGeometry(.09,14,10),s.material(new THREE.MeshBasicMaterial({color:'#e9ffff'})));
   const pinMat=s.material(new THREE.MeshBasicMaterial({color:amber}));
   const pins=[[28.9784,41.0082],[29.075,41.115]].map(([lon,lat])=>{const p=near.point(lon,lat,.12);return s.mesh(near.group,new THREE.SphereGeometry(.055,10,8),pinMat,p.x,p.y,p.z);});
   const widePin=wide.point(29.05,41.10,.10);s.mesh(wide.group,new THREE.SphereGeometry(.11,12,8),pinMat,widePin.x,widePin.y,widePin.z);
   // Original monotone time tracks; each scene uses its own geographic scale.
   const globalCam=cameraTrack([[0,[17,11,15]],[3,[13,12,16]],[6,[8.6,10.6,14]],[53,[9,10,14]],[58,[14,12,19]]]);
   const wideCam=cameraTrack([[6,[4,30,26,0,0]],[9,[2,23,20,0,-.8]],[13,[1.5,17,16,0,-.5]],[49,[2,19,17,0,-.5]],[53,[4,32,28,0,0]]]);
   const localCam=cameraTrack([[13,[6,21,24,0,-.3]],[16,[3,18,19,0,-.6]],[20,[1.7,14,15,0,-.5]],[28,[1,24,22,0,-.8]],[33,[-3,22,21,0,0]],[39,[-5,17,19,0,1.5]],[44,[3,13,16,-1.3,3]],[49,[6,18,21,-.5,1.8]]]);
   const sectionCam=cameraTrack([[20,[4,8,27]],[24,[2,6,24]],[28,[-2,7,26]]]);
   const look=(v:number[],target:THREE.Vector3)=>{s.camera.position.set(v[0]+target.x,v[1]+target.y,v[2]+target.z);s.camera.up.set(0,1,0);s.camera.lookAt(target);};
   return t=>{
    t=Math.max(0,Math.min(DURATION,t));const i=SHOTS.findIndex(x=>t<x.end),n=i<0?6:i,shot=SHOTS[n];
    const isGlobe=n===0||t>=53,isWide=n===1||(n===6&&t<53),isSection=n===3,isLocal=!isGlobe&&!isWide&&!isSection;
    globe.group.visible=isGlobe;wide.group.visible=isWide;near.group.visible=isLocal;section.visible=isSection;
    route.visible=n===4;dots.forEach((d,j)=>{d.visible=n===4;if(d.visible)d.position.copy(routeCurve.getPointAt(j%2?(1-((t-28)*.06+j*.093)%1):((t-28)*.06+j*.093)%1));});
    link.visible=n===5;ferry.visible=n===5;if(ferry.visible)ferry.position.copy(cityLink.getPointAt(.5+.5*Math.sin((t-39)*.48)));
    pins.forEach(pin=>pin.visible=n===2||n===5);boat.position.x=.15+.85*Math.sin((t-20)*.4);
    let focus=new THREE.Vector3();
    if(isGlobe){const v=globalCam(t),dir=direction(29.08,41.12);s.camera.position.set(v[0],v[1],v[2]);s.camera.up.set(0,1,0);s.camera.lookAt(dir.multiplyScalar(t<6?1.8+1.6*smooth(t,0,6):1.6));focus=globe.marker;}
    else if(isWide){const v=wideCam(t);focus=new THREE.Vector3(v[3],0,v[4]);look(v,focus);}
    else if(isSection){look(sectionCam(t),new THREE.Vector3(0,-.2,0));focus.set(0,-.2,0);}
    else{const v=localCam(t);focus=new THREE.Vector3(v[3],0,v[4]);look(v,focus);}
    s.draw({focus,aperture:isSection?.14:.015,bloom:.065,grain:.004,vignette:.11,warmth:.08});
    const label=(p:THREE.Vector3,name:string,dx=0,dy=-24,size=25)=>geoLabel(s,p,name,dx,dy,size);
    if(isGlobe)label(globe.marker,'ISTANBUL',0,-44,27);
    if(isWide){label(wide.point(29.9,41.89,.06),'BLACK SEA',0,-10,28);label(wide.point(27.9,40.75,.06),'SEA OF MARMARA',0,10,28);label(widePin,'BOSPORUS',65,-34,24);}
    if(isLocal){
     label(near.point(28.94,41.145,.05),'EUROPE',-60,-28,28);label(near.point(29.18,41.105,.05),'ASIA',45,-24,28);
     if(n===2)label(near.point(29.062,41.09,.12),'BOSPORUS',80,-35,26);
     if(n===4){label(near.point(29.13,41.235,.06),'BLACK SEA',0,10);label(near.point(29.005,41.005,.06),'MARMARA SEA',-80,-20);}
     if(n===5){label(near.point(28.9784,41.0082,.12),'ISTANBUL',-65,-34,26);label(near.point(29.012,41.017,.25),'ACROSS THE WATER',110,-40,24);}
    }
    if(isSection){label(new THREE.Vector3(-6,1.5,1.9),'EUROPE',-10,-30);label(new THREE.Vector3(7,1.35,1.9),'ASIA',0,-30);label(new THREE.Vector3(0,0,1.85),'SEA LEVEL',0,-58,22);label(new THREE.Vector3(.6,-2,1.86),'CHANNEL',0,45,22);}
    let foot='Natural Earth · World land geometry';
    if(isWide||isLocal){const m=isWide?wide.meta:near.meta;foot=m.imageSource==='terrain-only'?'Mapzen / AWS Terrain Tiles · Elevation-only surface · Relief ×5':'EOxCloudless · EOX IT Services GmbH · Modified Copernicus Sentinel data 2016 & 2017 · AWS Terrain Tiles · Relief ×5';if(n===4||n===5)foot+=' · Connections schematic';}
    if(isSection)foot='CONCEPTUAL CROSS-SECTION · NOT TO SCALE · NO SURVEYED DEPTHS';
    titles(s.hud,t,n,shot.title,shot.copy,foot,cut(t));
   };
  });await r.initialize(c);
 },renderFrame(t,c){if(!r)throw Error('Geographic renderer not initialized');return r.renderFrame(t,c);},resize(w,h){r?.resize(w,h);},captureCanvas(target){if(!r?.captureCanvas)throw Error('Geographic capture unavailable');return r.captureCanvas(target);},getDiagnostics(){return [...notes,...(r?.getDiagnostics?.()||[])];},dispose(){disposed=true;r?.dispose();r=null;release.splice(0).forEach(f=>f());notes.length=0;}};
}
