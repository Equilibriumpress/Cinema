import * as THREE from 'three';
import type {ProductionRenderer,RenderContext} from '../../src/renderer/types';
import {makeStage,smooth,windowAt} from '../_shared/cinema-masters/stage';
import {buildNestedRelief,loadMap} from '../_shared/geographic/terrain';
import {buildGlobe,loadWorld} from '../_shared/geographic/globe';
import {geographicTrack,mapCamera,globeCamera} from '../_shared/geographic/camera';
import {geoLabel,titles} from './labels';
import {SHOTS,DURATION} from './scenes';
const ROOT='geographic/bosporus-explainer/',amber='#f1c47b',teal='#8fddd9';
const shorePath:[[number,number],...[number,number][]]=[[29.13,41.235],[29.10,41.195],[29.075,41.165],[29.085,41.14],[29.075,41.115],[29.055,41.095],[29.055,41.08],[29.045,41.065],[29.025,41.045],[29.02,41.022],[29.005,41.005]];
const frac=(x:number)=>((x%1)+1)%1;
export function createRenderer():ProductionRenderer{
 let r:ProductionRenderer|null=null,disposed=false;const release:Array<()=>void>=[],notes:string[]=[];
 return {adapterId:'threejs',async initialize(c:RenderContext){
  disposed=false;
  const [world,wideData,nearData]=await Promise.all([loadWorld(),loadMap(ROOT,'regional'),loadMap(ROOT,'local')]);
  if(disposed)throw Error('Production disposed');
  for(const a of [wideData,nearData])if(a.meta.imageSource==='terrain-only')notes.push(a.meta.id+': real elevation-only surface; satellite imagery unavailable.');
  r=makeStage('#081521',s=>{
   const map=buildNestedRelief(s,wideData,nearData);
   const globe=buildGlobe(s,world,6,{texture:map.regionalTexture,mercator:map.meta.mercator,zoom:map.meta.zoom});
   release.push(globe.dispose,map.dispose);
   const scale=map.localWidth/20,anchor=map.sea(29.062,41.085),snap=document.createElement('canvas');
   s.camera.near=.002;s.camera.far=180;s.camera.updateProjectionMatrix();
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
   section.position.copy(anchor);
   const routeMat=s.material(new THREE.MeshBasicMaterial({color:amber,transparent:true,opacity:0,depthWrite:false}));
   const routeCurve=new THREE.CatmullRomCurve3(shorePath.map(([lon,lat])=>map.point(lon,lat,.10*scale)));
   const route=s.mesh(map.group,new THREE.TubeGeometry(routeCurve,100,.024*scale,6,false),routeMat);
   const dots=Array.from({length:10},(_,i)=>s.mesh(map.group,new THREE.SphereGeometry(.065*scale,12,8),s.material(new THREE.MeshBasicMaterial({color:i%2?teal:amber,transparent:true,opacity:0,depthWrite:false}))));
   const cityLink=new THREE.CatmullRomCurve3([map.point(28.985,41.022,.18*scale),map.point(29.012,41.017,.25*scale),map.point(29.035,41.025,.18*scale)]);
   const linkMat=s.material(new THREE.MeshBasicMaterial({color:teal,transparent:true,opacity:0,depthWrite:false}));
   const link=s.mesh(map.group,new THREE.TubeGeometry(cityLink,32,.027*scale,6,false),linkMat);
   const ferryMat=s.material(new THREE.MeshBasicMaterial({color:'#e9ffff',transparent:true,opacity:0,depthWrite:false}));
   const ferry=s.mesh(map.group,new THREE.SphereGeometry(.09*scale,14,10),ferryMat);
   const lineMat=s.material(new THREE.MeshBasicMaterial({color:amber,transparent:true,opacity:0,depthWrite:false}));
   const crossing=new THREE.CatmullRomCurve3([map.point(29.035,41.085,.025),map.sea(29.062,41.085,.025),map.point(29.089,41.085,.025)]);
   const guide=s.mesh(map.group,new THREE.TubeGeometry(crossing,32,.003,6,false),lineMat);
   const track=geographicTrack([
    [0,[24.8,39.4,950,12,0]],
    [3,[27.3,40.5,300,14,0]],
    [5.1,[29.02,41.06,50,19,0]],
    [6.9,[29.08,41.10,23,23,0]],
    [10,[29.07,41.11,9,25,0]],
    [13,[29.065,41.11,2.7,30,7]],
    [16,[29.062,41.09,1.55,36,12]],
    [18.8,[29.062,41.085,1.37,48,8]],
    [21.4,[29.062,41.085,1.48,73,0]],
    [24,[29.062,41.085,1.55,77,-5]],
    [26.6,[29.062,41.085,1.62,65,-3]],
    [29.2,[29.065,41.11,2.4,36,-8]],
    [34,[29.061,41.12,2.65,33,-12]],
    [39,[29.037,41.063,1.86,39,-10]],
    [44,[29.015,41.026,1.32,44,10]],
    [48,[29.045,41.067,2.5,34,8]],
    [50,[29.06,41.1,10,26,0]],
    [52,[29.08,41.10,25,23,0]],
    [54,[29.08,41.10,62,18,0]],
    [58,[26.7,40.2,850,12,0]]
   ]);
   type World='globe'|'map'|'section';
   const sectionScale=scale*.72;
   const mapCredits=map.meta.imageSource==='terrain-only'||map.detailMeta.imageSource==='terrain-only'
    ?'Mapzen / AWS Terrain Tiles · Relief ×5 · Some imagery unavailable'
    :'EOxCloudless · EOX IT Services GmbH · Modified Copernicus Sentinel data 2016 & 2017 · AWS Terrain Tiles · Relief ×5';
   const label=(p:THREE.Vector3,name:string,dx=0,dy=-24,size=25,alpha=1)=>geoLabel(s,p,name,dx,dy,size,alpha);
   return t=>{
    t=Math.max(0,Math.min(DURATION,t));const i=SHOTS.findIndex(x=>t<x.end),n=i<0?6:i,shot=SHOTS[n],pose=track(t);
    const sectionIn=smooth(t,18.8,21.4),sectionOut=smooth(t,26.6,29.2),sectionVisibility=sectionIn*(1-sectionOut);
    const routeAlpha=windowAt(t,27.7,30.4,38,41.4),cityAlpha=windowAt(t,37.7,40.6,47.2,50.2);
    route.visible=routeAlpha>.001;routeMat.opacity=.82*routeAlpha;
    dots.forEach((d,j)=>{d.visible=route.visible;(d.material as THREE.MeshBasicMaterial).opacity=routeAlpha;const f=frac((t-28)*.06+j*.093);if(d.visible)d.position.copy(routeCurve.getPointAt(j%2?1-f:f));});
    link.visible=cityAlpha>.001;ferry.visible=link.visible;linkMat.opacity=.86*cityAlpha;ferryMat.opacity=cityAlpha;
    if(ferry.visible)ferry.position.copy(cityLink.getPointAt(.5+.5*Math.sin((t-39)*.48)));
    const lineAlpha=windowAt(t,17.4,19.5,20,21.4)+windowAt(t,26.6,28,28.2,29.6);
    guide.visible=lineAlpha>.001;lineMat.opacity=Math.min(1,lineAlpha);
    section.scale.set(sectionScale,sectionScale*(.40+.60*sectionVisibility),sectionScale);
    boat.position.x=.15+.85*Math.sin((t-20)*.4);
    // Render each world with the same geographic target and eye orientation.
    // The section is an explicitly schematic 3D model at the same anchor.
    function drawWorld(world:World){
     globe.group.visible=world==='globe';map.group.visible=world==='map';section.visible=world==='section';
     s.hud.clearRect(0,0,1920,1080);
     let focus:THREE.Vector3;
     if(world==='globe'){
      focus=globeCamera(s.camera,pose,globe.radius,map.unitsPerDegree);
      globe.markerMesh.scale.setScalar(Math.min(1,Math.max(.055,pose.distance/800)));
      globe.markerMesh.visible=pose.distance>55;
     }else{
      focus=world==='section'?anchor:map.point(pose.lon,pose.lat);
      mapCamera(s.camera,pose,focus);
     }
     s.draw({focus,aperture:world==='section'?.045:0,bloom:.045,grain:.003,vignette:.07,warmth:.08});
     if(world==='globe'){
      label(globe.marker,'ISTANBUL',0,-44,27,1-smooth(85-pose.distance,0,45));
     }else if(world==='section'){
      const point=(x:number,y:number,z:number)=>section.localToWorld(new THREE.Vector3(x,y,z));
      label(point(-6,1.5,1.9),'EUROPE',-10,-30,24,sectionVisibility);
      label(point(7,1.35,1.9),'ASIA',0,-30,24,sectionVisibility);
      label(point(0,0,1.85),'SEA LEVEL',0,-50,21,sectionVisibility);
      label(point(.6,-2,1.86),'CHANNEL',0,36,21,sectionVisibility);
     }else{
      const regionAlpha=smooth(pose.distance,3,7);
      label(map.sea(29.9,41.89,.006),'BLACK SEA',0,-10,28,regionAlpha);
      label(map.sea(27.9,40.75,.006),'SEA OF MARMARA',0,10,28,regionAlpha);
      label(map.point(29.08,41.12,.012),'BOSPORUS',65,-34,24,regionAlpha);
      const localAlpha=(1-regionAlpha)*(1-.85*sectionVisibility);
      label(map.point(28.94,41.145,.006),'EUROPE',-60,-28,28,localAlpha);
      label(map.point(29.18,41.105,.006),'ASIA',45,-24,28,localAlpha);
      label(map.point(29.062,41.09,.012),'BOSPORUS',80,-35,26,windowAt(t,12.2,14.4,17.4,19.3));
      label(map.sea(29.13,41.235,.006),'BLACK SEA',0,10,25,routeAlpha);
      label(map.sea(29.005,41.005,.006),'MARMARA SEA',-80,-20,25,routeAlpha);
      label(map.point(28.9784,41.0082,.012),'ISTANBUL',-65,-34,26,cityAlpha);
      label(map.point(29.012,41.017,.018),'ACROSS THE WATER',110,-40,24,cityAlpha);
     }
    }
    function dissolve(from:World,to:World,a:number){
     if(a<=.001){drawWorld(from);return;}if(a>=.999){drawWorld(to);return;}
     drawWorld(from);s.snapshot(snap);drawWorld(to);
     // Native frame composition, never a CSS effect or fade to black.
     s.hud.save();s.hud.globalAlpha=1-a;s.hud.drawImage(snap,0,0,1920,1080);s.hud.restore();
    }
    let foot=mapCredits;
    if(t<5.1){drawWorld('globe');foot='Natural Earth · World land geometry · Regional imagery: EOX / AWS';}
    else if(t<6.9){dissolve('globe','map',smooth(t,5.1,6.9));foot='Natural Earth · EOX Cloudless · Modified Copernicus Sentinel data 2016 & 2017 · AWS Terrain Tiles';}
    else if(t<18.8)drawWorld('map');
    else if(t<21.4){dissolve('map','section',sectionIn);foot='CONCEPTUAL CROSS-SECTION · NOT TO SCALE · NO SURVEYED DEPTHS';}
    else if(t<26.6){drawWorld('section');foot='CONCEPTUAL CROSS-SECTION · NOT TO SCALE · NO SURVEYED DEPTHS';}
    else if(t<29.2){dissolve('section','map',sectionOut);foot='CONCEPTUAL SECTION / GEOGRAPHIC RELIEF · NOT A SURVEYED PROFILE';}
    else if(t<52){drawWorld('map');if(routeAlpha>.01||cityAlpha>.01)foot+=' · Connections schematic';}
    else if(t<54){dissolve('map','globe',smooth(t,52,54));foot='Natural Earth · EOX Cloudless · Modified Copernicus Sentinel data 2016 & 2017 · AWS Terrain Tiles';}
    else{drawWorld('globe');foot='Natural Earth · World land geometry · Regional imagery: EOX / AWS';}
    // Text transitions independently of the picture. The background and
    // continuous time indicator never flash or darken.
    const copyAlpha=n===0?1-smooth(t,5.6,6):n===6?smooth(t,49,49.5):smooth(t,shot.start,shot.start+.5)*(1-smooth(t,shot.end-.4,shot.end));
    titles(s.hud,t,n,shot.title,shot.copy,foot,0,copyAlpha);
   };
  });await r.initialize(c);
 },renderFrame(t,c){if(!r)throw Error('Geographic renderer not initialized');return r.renderFrame(t,c);},resize(w,h){r?.resize(w,h);},captureCanvas(target){if(!r?.captureCanvas)throw Error('Geographic capture unavailable');return r.captureCanvas(target);},getDiagnostics(){return [...notes,...(r?.getDiagnostics?.()||[])];},dispose(){disposed=true;r?.dispose();r=null;release.splice(0).forEach(f=>f());notes.length=0;}};
}
