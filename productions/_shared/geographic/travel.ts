import * as THREE from 'three';
import type {ProductionRenderer,RenderContext} from '../../../src/renderer/types';
import {resolveAssetUrl} from '../../../src/renderer/math';
import {makeStage,smooth,windowAt,type Stage} from '../cinema-masters/stage';
import {buildNestedRelief,loadMap} from './terrain';
import {buildGlobe,loadWorld} from './globe';
import {geographicTrack,mapCamera,globeCamera} from './camera';
import {getGeographicQuality,geographicProfiles} from './fidelity-profile';
import {loadPhoto,makePhotoTransition,type PhotoPlate} from './travel-photo';
import {drawArchive,montageMix,type EditorialRecipe} from '../techniques/editorial';
import {directedTrack,shotAt,photoAt,followRoad,type TravelDirection} from './cinematography';
import {loadDetailGrid} from './terrain';
import {buildTravelRoute,buildCityBuildings,type PreparedRoute,type Building} from './travel-route';
const W=1080,H=1920;
type Stop={id:string;name:string;lon:number;lat:number;caption:string};
export type TravelConfig={mode:'city'|'road';country:string;title:string;subtitle:string;accent:string;stops:Stop[];routeMode:string};
type Key=[number,[number,number,number,number,number]];
const finite=(n:number)=>Number.isFinite(n);
async function getJSON(path:string){const r=await fetch(resolveAssetUrl(path));if(!r.ok||/text\/html/i.test(r.headers.get('content-type')||''))throw Error('Missing local travel asset '+path);return r.json();}
function validRoute(data:PreparedRoute,cfg:TravelConfig){return Array.isArray(data.segments)&&data.segments.length===cfg.stops.length-1&&finite(data.distanceMeters)&&data.distanceMeters>0&&data.segments.every((s,i)=>s.from===cfg.stops[i].id&&s.to===cfg.stops[i+1].id&&s.distanceMeters>0&&Array.isArray(s.coordinates)&&s.coordinates.length>1&&s.coordinates.every(p=>p.length===2&&p.every(finite)));}
function splitLine(c:CanvasRenderingContext2D,text:string,maxWidth:number){const out:string[]=[];let line='';for(const word of text.split(' ')){const v=line?line+' '+word:word;if(line&&c.measureText(v).width>maxWidth){out.push(line);line=word;}else line=v;}if(line)out.push(line);return out;}
function panel(c:CanvasRenderingContext2D,config:TravelConfig,t:number,title:string,copy:string,credit:string,photo:number,step:number,route:ReturnType<typeof buildTravelRoute>|null,duration=60,arrivalEnd=10,finaleStart=54,progress=1,directed=false,referenceCut=false){
 c.save();c.globalAlpha=1;c.textAlign='left';c.textBaseline='alphabetic';
 const top=c.createLinearGradient(0,0,0,290);top.addColorStop(0,'rgba(6,15,23,.84)');top.addColorStop(1,'rgba(6,15,23,0)');c.fillStyle=top;c.fillRect(0,0,W,290);
 const bottom=c.createLinearGradient(0,1190,0,H);bottom.addColorStop(0,'rgba(6,15,23,0)');bottom.addColorStop(.64,'rgba(6,15,23,.89)');bottom.addColorStop(1,'#081521');c.fillStyle=bottom;c.fillRect(0,1190,W,H-1190);
 c.fillStyle=config.accent;c.font='500 23px monospace';c.fillText('GEOGRAPHIC '+(config.mode==='city'?'CITY':'ROAD')+' CINEMA',72,110);
 c.font='500 27px sans-serif';c.fillStyle='#f6ead7';c.fillText(config.country,72,151);
 c.textAlign='right';c.font='500 23px monospace';c.fillStyle=config.accent;c.fillText(step<0?'ARRIVAL':step>=config.stops.length?'JOURNEY':(referenceCut&&config.mode==='city'?'CITY GUIDE':'0'+(step+1)+' / 04'),1005,110);c.textAlign='left';
 const textTop=t>=finaleStart&&route?(directed?1400:1440):1510;
 c.fillStyle=config.accent;c.font='500 25px monospace';c.fillText(t<arrivalEnd?config.subtitle.toUpperCase():t>=finaleStart?'THE JOURNEY':config.title.toUpperCase(),72,textTop-50,900);
 c.fillStyle='#fff5e3';c.font='600 '+(t<arrivalEnd||t>=finaleStart?'92':'72')+'px Georgia, serif';c.fillText(title,72,textTop+37,936);
 c.fillStyle='#dce7e9';c.font='34px sans-serif';splitLine(c,copy,905).slice(0,3).forEach((line,i)=>c.fillText(line,75,textTop+100+i*43));
 if(t>=finaleStart&&route){
  const profile=route.profile,lo=Math.min(...profile),hi=Math.max(...profile),span=Math.max(1,hi-lo);
  const gx=76,gy=1650,gw=928,gh=80;c.strokeStyle='#81959a';c.lineWidth=1;c.beginPath();c.moveTo(gx,gy+gh);c.lineTo(gx+gw,gy+gh);c.stroke();
  c.strokeStyle=config.accent;c.lineWidth=3;c.beginPath();profile.forEach((v,i)=>{const x=gx+gw*i/(profile.length-1),y=gy+gh-(v-lo)/span*gh;i?c.lineTo(x,y):c.moveTo(x,y);});c.stroke();
  c.fillStyle='#dce7e9';c.font='20px sans-serif';c.fillText(Math.round(route.total/1000)+(directed?' km · Approximate terrain profile':' km · DEM-derived terrain profile'),gx,gy+gh+28);
 }
 if(directed&&route&&t>=arrivalEnd&&t<finaleStart){const km=Math.round(route.total*progress/1000);c.fillStyle=config.accent;c.font='500 23px monospace';c.fillText(km+' / '+Math.round(route.total/1000)+' km',76,1420);const profile=route.profile,lo=Math.min(...profile),hi=Math.max(...profile),span=Math.max(1,hi-lo);c.strokeStyle='rgba(220,231,233,.55)';c.lineWidth=2;c.beginPath();profile.forEach((v,i)=>{const x=76+440*i/(profile.length-1),y=1392-53*(v-lo)/span;i?c.lineTo(x,y):c.moveTo(x,y);});c.stroke();const k=Math.max(0,Math.min(profile.length-1,Math.round(progress*(profile.length-1))));c.fillStyle=config.accent;c.beginPath();c.arc(76+440*k/(profile.length-1),1392-53*(profile[k]-lo)/span,5,0,Math.PI*2);c.fill();}
 c.fillStyle='#b7c8ce';c.font='19px sans-serif';splitLine(c,credit,920).slice(0,3).forEach((line,i)=>c.fillText(line,74,1773+i*25));
 c.fillStyle='#394e59';c.fillRect(74,1870,932,3);c.fillStyle=config.accent;c.fillRect(74,1870,932*t/duration,3);
 c.restore();
}
export function createTravelRenderer(id:string,config:TravelConfig,options:{fidelity?:boolean;director?:TravelDirection;editorial?:EditorialRecipe}={}):ProductionRenderer{
 let r:ProductionRenderer|null=null,disposed=false;const release:Array<()=>void>=[],notes:string[]=[];
 return {adapterId:'threejs',async initialize(ctx:RenderContext){
  disposed=false;const director=options.director,duration=director?.duration??60,arrivalEnd=director?.arrivalEnd??10,finaleStart=director?.finaleStart??54;const root='geographic/'+(director?.assetId??id)+'/';
  const [world,wideData,nearData,report]=await Promise.all([loadWorld(),loadMap(root,'regional'),loadMap(root,'local'),getJSON(root+'asset-status.json')]);
  const quality=options.fidelity?geographicProfiles[getGeographicQuality(Boolean(ctx.isExporting))]:undefined;
  const patchAssets:Awaited<ReturnType<typeof loadMap>>[]=[];
  if(quality?.patches){for(const p of report.patches||[]){if(p.status!=='ready'){notes.push('Detail zone missing: '+p.id);continue;}try{patchAssets.push(await loadMap(root,p.id));}catch(e){notes.push('Detail zone unavailable: '+String(e));}}}
  const details:Awaited<ReturnType<typeof loadDetailGrid>>[]=[];let supplement:any=null;
  const supplementId=director?.supplementId??id;
  if(director&&director.assetId!==supplementId){try{supplement=await getJSON('geographic/'+supplementId+'/asset-status.json');if(quality?.patches){for(const p of supplement.details||[]){if(p.status!=='ready'){notes.push('Detail DEM unavailable: '+p.id);continue;}try{details.push(await loadDetailGrid('geographic/'+supplementId+'/',p.id));}catch(e){notes.push(String(e));}}}}catch(e){notes.push('R3 supplements unavailable: '+String(e));}}
  const photos=await Promise.all(config.stops.map(async stop=>{const x=report.photos?.find((p:{id:string})=>p.id===stop.id);return x?loadPhoto(root,x):null;}));
  photos.forEach((p,i)=>{if(!p)notes.push('Missing authentic photo: '+config.stops[i].name);});
  const extraPhotos=new Map<string,PhotoPlate>();
  for(const key of new Set(Object.values(options.editorial?.montage??{}).map(v=>v.alternateId))){const entry=report.photos?.find((p:{id:string})=>p.id===key);const plate=entry?await loadPhoto(root,entry):null;if(plate)extraPhotos.set(key,plate);else notes.push('Editorial photo unavailable: '+key);}
  let routeData:PreparedRoute|null=null,buildingData:Building[]=[];
  if(config.routeMode==='driving'){
   try{if(report.route?.status!=='ready')throw Error('Road geometry not prepared');const d=await getJSON(root+'route.json');if(!validRoute(d,config))throw Error('Invalid road geometry');routeData=d;}catch(e){notes.push('Road route unavailable: '+String(e));}
  }
  if(config.mode==='city'){try{if(report.buildings?.status!=='ready')throw Error('OSM footprints not prepared');const d=await getJSON(root+'buildings.json');buildingData=d.features;if(!Array.isArray(buildingData))throw Error('Invalid OSM building data');}catch(e){notes.push('Buildings omitted: '+String(e));buildingData=[];}}
  if(director&&config.mode==='city'&&supplement?.buildings?.status==='ready'){try{const d=await getJSON('geographic/'+supplementId+'/buildings.json');if(Array.isArray(d.features)){const merged=new Map(buildingData.map(b=>[b.id,b]));for(const b of d.features as Building[])merged.set(b.id,b);buildingData=[...merged.values()];}}catch(e){notes.push('Supplemental buildings unavailable: '+String(e));}}
  if(disposed)throw Error('Travel renderer disposed');
  for(const a of [wideData,nearData])if(a.meta.imageSource==='terrain-only')notes.push(a.meta.id+': real terrain-only surface; satellite imagery unavailable.');
  r=makeStage('#081521',s=>{
   const map=buildNestedRelief(s,wideData,nearData,22,quality,patchAssets,details);
   if(quality)notes.push('Geographic fidelity: '+JSON.stringify(map.fidelityDiagnostics));
   const stops=config.stops,first=stops[0],last=stops[stops.length-1],anchor:[number,number]=[(first.lon+last.lon)/2,(first.lat+last.lat)/2];
   const globe=buildGlobe(s,world,6,{texture:map.regionalTexture,mercator:map.meta.mercator,zoom:map.meta.zoom},anchor);
   release.push(globe.dispose,map.dispose);
   const route=routeData?buildTravelRoute(s,map,routeData,config.accent):null;
   const buildings=buildingData.length?buildCityBuildings(s,map,buildingData,director?2400:1200):null;
   const drawPhoto=makePhotoTransition(),snap=document.createElement('canvas');
   const local=map.localWidth,close=local*(config.mode==='city'?.34:.53);
   const pins=stops.map(stop=>{const p=map.point(stop.lon,stop.lat,local*.0035);const material=s.material(new THREE.MeshBasicMaterial({color:config.accent,transparent:true,opacity:1,depthWrite:false}));return {p,mesh:s.mesh(map.group,new THREE.SphereGeometry(local*.0043,12,8),material,p.x,p.y,p.z),material};});
   s.camera.near=.0008;s.camera.far=180;s.camera.updateProjectionMatrix();
   const keys:Key[]=[[0,[anchor[0]-3,anchor[1]-2,2800,12,0]],[2.5,[anchor[0]-2,anchor[1]-1,2100,13,0]],[4.5,[anchor[0]-.2,anchor[1]-.1,110,15,0]],[6.8,[anchor[0],anchor[1],54,20,0]],[8.7,[anchor[0],anchor[1],local*3.1,25,0]]];
   stops.forEach((stop,i)=>{
    const at=10+11*i,az=config.mode==='city'?10:20,tilt=config.mode==='city'?37:42;
    keys.push([at+2.4,[stop.lon,stop.lat,close,tilt,i%2?az:-az]]);
    keys.push([at+7.5,[stop.lon,stop.lat,close*.91,tilt+3,i%2?az+5:-az+5]]);
    keys.push([at+9.2,[stop.lon,stop.lat,close*1.28,tilt-7,0]]);
    if(i<stops.length-1){const next=stops[i+1];keys.push([at+11,[ (stop.lon+next.lon)/2,(stop.lat+next.lat)/2,Math.max(close*1.75,local*.7),29,0]]);}
   });
   keys.push([55,[anchor[0],anchor[1],local*3.35,22,0]],[60,[anchor[0],anchor[1],local*3.6,20,0]]);
   const overviewPoints=director?.referenceCut?(routeData?routeData.segments.flatMap(seg=>seg.coordinates):stops.map(p=>[p.lon,p.lat] as [number,number])):[];
   let overviewAnchor=anchor,overviewDistance=director?.finalDistance??3.35;
   if(overviewPoints.length){
    let minLon=Infinity,maxLon=-Infinity,minLat=Infinity,maxLat=-Infinity;
    for(const [lon,lat] of overviewPoints){minLon=Math.min(minLon,lon);maxLon=Math.max(maxLon,lon);minLat=Math.min(minLat,lat);maxLat=Math.max(maxLat,lat);}
    overviewAnchor=[(minLon+maxLon)/2,(minLat+maxLat)/2];
    const center=map.point(...overviewAnchor);let radius=0;
    for(const p of overviewPoints)radius=Math.max(radius,map.point(...p).distanceTo(center));
    const halfV=s.camera.fov*Math.PI/360,halfH=Math.atan(Math.tan(halfV)*s.camera.aspect);
    overviewDistance=Math.max(.65,radius*1.16/Math.sin(Math.min(halfV,halfH))/local);
   }
   const track=director?directedTrack(director,stops,anchor,local):geographicTrack(keys);
   const creditMap=(map.meta.imageSource==='terrain-only'||map.detailMeta.imageSource==='terrain-only'?'AWS Terrain Tiles · Some satellite imagery unavailable':'EOxCloudless · EOX / modified Copernicus Sentinel data 2016 & 2017 · AWS Terrain Tiles')+' · Relief ×'+map.meta.verticalExaggeration;
   const screenLabels=(t:number,poseDistance:number,active:number)=>{
    const c=s.hud,seen:Array<[number,number,number,number]>=[];
    for(const [i,pin] of (director?.referenceCut?[...pins.entries()].sort((a,b)=>Number(b[0]===active)-Number(a[0]===active)):pins.entries())){
     const [x,y]=s.project(pin.p),stop=stops[i];
     if(x<85||x>995||y<245||y>1320)continue;
     const a=t>=finaleStart?1:i===active?1:.55;if(t<8&&poseDistance>local*4)continue;
     c.save();c.globalAlpha=a;c.font='600 25px sans-serif';const label=director?.referenceCut&&config.mode==='city'?stop.name:(i+1)+'  '+stop.name,ww=c.measureText(label).width+28;
     const lx=Math.max(76,Math.min(W-76-ww,x-ww/2)),ly=y-40;
     if(seen.some(q=>lx<q[2]&&lx+ww>q[0]&&ly<q[3]&&ly+40>q[1])){c.restore();continue;}seen.push([lx,ly,lx+ww,ly+40]);
     if(director){c.strokeStyle='rgba(6,15,23,.95)';c.lineWidth=5;c.lineJoin='round';c.strokeText(label,lx+14,ly+28);c.fillStyle=i===active?config.accent:'#f5efdf';c.fillText(label,lx+14,ly+28);}else{c.fillStyle='rgba(6,15,23,.83)';c.fillRect(lx,ly,ww,40);c.fillStyle=i===active?config.accent:'#f5efdf';c.fillText(label,lx+14,ly+28);}c.restore();
    }
   };
   return t=>{
    t=Math.max(0,Math.min(duration,t));const step=director?shotAt(director,t):t<10?-1:t>=54?4:Math.min(3,Math.floor((t-10)/11));const current=step<0?0:Math.min(step,3),start=director?director.shots[current].start:10+11*current,stop=stops[current],pose=track(t);let distanceDone=0;
    if(director?.referenceCut&&t>=finaleStart){const q=smooth(t,finaleStart,finaleStart+3.4);pose.lon+=(overviewAnchor[0]-pose.lon)*q;pose.lat+=(overviewAnchor[1]-pose.lat)*q;pose.distance=Math.exp(Math.log(pose.distance)*(1-q)+Math.log(local*overviewDistance)*q);}
    // During each move, steer on the actual road segment. Blend into/out of its
    // endpoints so a small OSRM snap does not create a visible jump.
    if(route){route.segments.forEach((seg,j)=>{
     const from=director?.shots[j],to=director?.shots[j+1];const a=from?from.start+from.photo[1]:10+11*j+9.2,b=to?to.start+(to.end-to.start)*.18:10+11*(j+1)+2.4,q=t>=finaleStart?1:smooth(t,a,b);seg.reveal(q);distanceDone+=seg.distance*q;
     if(t>=a&&t<=b){const w=windowAt(t,a,a+.55,b-.55,b);if(director)followRoad(pose,seg.locate,q,w);else{const [lon,lat]=seg.locate(q);pose.lon+=(lon-pose.lon)*w;pose.lat+=(lat-pose.lat)*w;}}
    });}
    if(director&&route){route.material.opacity=.95;route.setWidth(Math.max(.7,Math.min(2.4,pose.distance/(local*.55))));}
    if(buildings){buildings.mesh.visible=pose.distance<local*1.5;buildings.material.opacity=.82*(1-smooth(pose.distance,local*.75,local*1.5))*(options.editorial?.buildingReveal?smooth(t,...options.editorial.buildingReveal):1);}
    pins.forEach((p,i)=>{p.material.opacity=i===current||t>=finaleStart?1:.6;p.mesh.scale.setScalar(i===current?1.22:1);});
    function drawWorld(isGlobe:boolean){
     globe.group.visible=isGlobe;map.group.visible=!isGlobe;s.hud.clearRect(0,0,W,H);
     let focus:THREE.Vector3;
     if(isGlobe){focus=globeCamera(s.camera,pose,globe.radius,map.unitsPerDegree);globe.markerMesh.visible=pose.distance>120;globe.markerMesh.scale.setScalar(Math.min(1,pose.distance/1400));}
     else{focus=map.point(pose.lon,pose.lat);mapCamera(s.camera,pose,focus);if(director){const eye=s.camera.position,clearance=local*.006;let safe=eye.y;for(const f of [.18,.33,.5,.75,1]){const x=focus.x+(eye.x-focus.x)*f,z=focus.z+(eye.z-focus.z)*f;safe=Math.max(safe,focus.y+(map.groundAtWorld(x,z)+clearance-focus.y)/f);}eye.y=safe;s.camera.lookAt(focus);s.camera.updateMatrixWorld(true);}}
     s.draw({focus,aperture:0,bloom:options.fidelity?.012:.035,grain:options.fidelity?0:.003,vignette:.07,warmth:.08});
     if(!isGlobe)screenLabels(t,pose.distance,current);
    }
    const blend=smooth(t,director?.globeBlend[0]??5.1,director?.globeBlend[1]??6.8);
    if(blend<=.001)drawWorld(true);
    else if(blend>=.999)drawWorld(false);
    else{drawWorld(true);s.snapshot(snap);drawWorld(false);s.hud.save();s.hud.globalAlpha=1-blend;s.hud.drawImage(snap,0,0,W,H);s.hud.restore();}
    const photo=photos[current];let photoWeight=0,phase=0;
    if(director){const ph=photoAt(director,t,step);photoWeight=ph.weight;phase=ph.phase;}
    else if(t<10){photoWeight=1-smooth(t,2.1,3.8);phase=t/3.8;}
    else if(t<54){photoWeight=windowAt(t,start+2.3,start+3.9,start+7.8,start+9.4);phase=(t-start-2.3)/7.1;}
    const pos:[number,number]=t<arrivalEnd?[W*.5,H*.44]:s.project(pins[current].p);
    const archiveRecipe=step>=0&&step<stops.length?options.editorial?.archive?.[stop.id]:undefined;
    const montageRecipe=step>=0&&step<stops.length?options.editorial?.montage?.[stop.id]:undefined;
    const alternate=montageRecipe?extraPhotos.get(montageRecipe.alternateId):undefined;
    const mix=montageRecipe&&alternate?montageMix(phase,montageRecipe):0;
    if(photo){if(archiveRecipe)drawArchive(s.hud,photo,photoWeight,phase,archiveRecipe);else{drawPhoto(s.hud,photo,photoWeight,pos,phase,director?photoAt(director,t,step).mode:'iris');if(alternate&&mix>.001)drawPhoto(s.hud,alternate,photoWeight*mix,pos,phase,'dissolve');}}else if(alternate){drawPhoto(s.hud,alternate,photoWeight,pos,phase,'dissolve');}else photoWeight=0;
    const title=t<arrivalEnd||t>=finaleStart?config.title:stop.name;
    const copy=t<arrivalEnd?config.subtitle:t>=finaleStart?(director?.finalCopy??(config.mode==='road'?'Four stops through the mountains.':'Four views of a city shaped by the Tagus.')):(director?.shots[current].copy??stop.caption);
    let credit=t<(director?.globeBlend[1]??6.8)?'Natural Earth · '+creditMap:creditMap;
    if(route)credit+=' · © OpenStreetMap contributors / OSRM';
    if(buildings&&buildings.mesh.visible)credit+=' · © OSM · Heights partly estimated';
    if(photoWeight>.01&&(photo||alternate)){const p=(alternate&&(!photo||mix>=.999)?alternate:photo!) .credit;const other=alternate&&photo&&mix>.001&&mix<.999?alternate.credit:null;credit=p.author+' · '+p.license+(other&&(other.author!==p.author||other.license!==p.license)?' / '+other.author+' · '+other.license:'')+(photoWeight<.999?' · '+credit:'');}
    panel(s.hud,config,t,title,copy,credit,photoWeight,step,route,duration,arrivalEnd,finaleStart,route?Math.min(1,distanceDone/route.total):0,Boolean(director),Boolean(director?.referenceCut));
   };
  },{logicalWidth:W,logicalHeight:H,supersampling:quality?.supersampling||1});await r.initialize(ctx);
 },renderFrame(t,c){if(!r)throw Error('Travel renderer not initialized');return r.renderFrame(t,c);},resize(w,h){r?.resize(w,h);},captureCanvas(c){if(!r?.captureCanvas)throw Error('Travel capture unavailable');return r.captureCanvas(c);},getDiagnostics(){return [...notes,...(r?.getDiagnostics?.()||[])];},dispose(){disposed=true;r?.dispose();r=null;release.splice(0).forEach(f=>f());notes.length=0;}};
}
