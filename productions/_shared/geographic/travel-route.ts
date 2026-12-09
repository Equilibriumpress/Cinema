import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type {Stage} from '../cinema-masters/stage';
import type {buildNestedRelief} from './terrain';
type MapModel=ReturnType<typeof buildNestedRelief>;
type LL=[number,number];
export type RouteSegment={from:string;to:string;coordinates:LL[];distanceMeters:number};
export type PreparedRoute={segments:RouteSegment[];distanceMeters:number};
export type Building={id:number;ring:LL[];height:number;estimated:boolean;center:LL};
export function routeKm(a:LL,b:LL){const r=Math.PI/180,dlat=(b[1]-a[1])*r,dlon=(b[0]-a[0])*r,q=Math.sin(dlat/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin(dlon/2)**2;return 12742*Math.asin(Math.sqrt(Math.min(1,q)));}
export function buildTravelRoute(stage:Stage,map:MapModel,data:PreparedRoute,accent:string){
 const material=stage.material(new THREE.MeshBasicMaterial({color:accent,side:THREE.DoubleSide,depthTest:true,depthWrite:false,transparent:true,opacity:.93}));
 const lift=map.localWidth*.0028,half=map.localWidth*.0014;
 const segments=data.segments.map(seg=>{
  // Retain original road vertices (no smoothing or straight-line fallback).
  const coords=seg.coordinates.filter((p,i)=>!i||routeKm(p,seg.coordinates[i-1])>.0001);
  const dist=[0];for(let i=1;i<coords.length;i++)dist.push(dist[i-1]+routeKm(coords[i-1],coords[i]));
  const pts=coords.map(p=>map.point(p[0],p[1],lift)),pos:number[]=[],ix:number[]=[];
  for(let i=0;i<pts.length;i++){
   const p=pts[i],a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)||1;
   const ox=-dz/len*half,oz=dx/len*half;pos.push(p.x+ox,p.y,p.z+oz,p.x-ox,p.y,p.z-oz);
   if(i){const k=i*2;ix.push(k-2,k-1,k,k-1,k+1,k);}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setIndex(ix);geo.setDrawRange(0,0);
  const mesh=stage.mesh(map.group,geo,material);mesh.frustumCulled=false;mesh.renderOrder=3;
  const locate=(f:number):LL=>{const target=dist[dist.length-1]*Math.max(0,Math.min(1,f));let lo=0,hi=dist.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(dist[mid]<=target)lo=mid;else hi=mid;}const q=(target-dist[lo])/Math.max(1e-8,dist[hi]-dist[lo]);return [coords[lo][0]+(coords[hi][0]-coords[lo][0])*q,coords[lo][1]+(coords[hi][1]-coords[lo][1])*q];};
  const reveal=(f:number)=>{const target=dist[dist.length-1]*Math.max(0,Math.min(1,f));let lo=0,hi=dist.length;while(lo<hi){const mid=(lo+hi)>>1;if(dist[mid]<=target)lo=mid+1;else hi=mid;}geo.setDrawRange(0,Math.max(0,Math.min(ix.length,(lo-1)*6)));};
  return {locate,reveal,coordinates:coords,distance:seg.distanceMeters,mesh};
 });
 const total=data.distanceMeters;
 const profile=Array.from({length:160},(_,i)=>{let d=total*i/159;let j=0;while(j<segments.length-1&&d>segments[j].distance){d-=segments[j].distance;j++;}const p=segments[j].locate(d/segments[j].distance);return map.elevationMeters(p[0],p[1]);});
 const bases=segments.map(seg=>new Float32Array(seg.mesh.geometry.getAttribute('position').array));const setWidth=(factor:number)=>{for(const [j,seg] of segments.entries()){const a=seg.mesh.geometry.getAttribute('position'),base=bases[j];for(let i=0;i<a.count;i+=2){const k=i*3,x=(base[k]+base[k+3])/2,z=(base[k+2]+base[k+5])/2,dx=(base[k]-base[k+3])/2,dz=(base[k+2]-base[k+5])/2,len=Math.hypot(dx,dz)||1;const w=half*factor;a.setX(i,x+dx/len*w);a.setZ(i,z+dz/len*w);a.setX(i+1,x-dx/len*w);a.setZ(i+1,z-dz/len*w);}a.needsUpdate=true;}};
 return {segments,total,profile,material,setWidth};
}
export function buildCityBuildings(stage:Stage,map:MapModel,data:Building[],limit=1200){
 const geometries:THREE.BufferGeometry[]=[];
 for(const b of data.slice(0,limit)){
  if(b.ring.length<4||!Number.isFinite(b.height)||b.height<=0)continue;
  const center=map.point(...b.center);const shape=new THREE.Shape();
  b.ring.slice(0,-1).forEach((ll,i)=>{const p=map.point(...ll);if(i)shape.lineTo(p.x,-p.z);else shape.moveTo(p.x,-p.z);});shape.closePath();
  const g=new THREE.ExtrudeGeometry(shape,{depth:b.height*map.verticalScale,bevelEnabled:false});g.rotateX(-Math.PI/2);g.translate(0,center.y+.0005,0);geometries.push(g);
 }
 if(!geometries.length)return null;
 const geometry=mergeGeometries(geometries,false);geometries.forEach(g=>g.dispose());if(!geometry)return null;
 const material=stage.material(new THREE.MeshStandardMaterial({color:'#b8b2a1',roughness:.92,transparent:true,opacity:.68,depthWrite:true}));
 const mesh=stage.mesh(map.group,geometry,material);
 return {mesh,material,count:geometries.length};
}
