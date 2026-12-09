import {geographicTrack,type GeoPose} from './camera';
import {smooth,windowAt} from '../cinema-masters/stage';
export type PhotoTransition='iris'|'dissolve'|'sweep';
export type DirectorShot={start:number;end:number;distance:number;tilt:number;bearings:[number,number];photo:[number,number];transition:PhotoTransition;copy:string};
export type TravelDirection={duration:number;arrivalEnd:number;finaleStart:number;shots:DirectorShot[];openingHold:number;globeBlend:[number,number];finalDistance:number;finalCopy:string;assetId:string};
type Stop={lon:number;lat:number};
type Key=[number,[number,number,number,number,number]];
export function directedTrack(d:TravelDirection,stops:Stop[],anchor:[number,number],local:number){
 const a=d.arrivalEnd;
 const keys:Key[]=[[0,[anchor[0]-3,anchor[1]-2,2800,12,0]],[d.openingHold,[anchor[0]-2,anchor[1]-1,2100,13,0]],[d.globeBlend[0]-.6,[anchor[0]-.2,anchor[1]-.1,110,15,0]],[d.globeBlend[1],[anchor[0],anchor[1],54,20,0]],[a-1,[anchor[0],anchor[1],local*2.7,25,0]]];
 d.shots.forEach((s,i)=>{
  const p=stops[i],next=stops[i+1],len=s.end-s.start;
  keys.push([s.start+len*.18,[p.lon,p.lat,local*s.distance,s.tilt,s.bearings[0]]],[s.start+len*.66,[p.lon,p.lat,local*s.distance*.88,s.tilt+3,s.bearings[1]]],[s.start+len*.84,[p.lon,p.lat,local*s.distance*1.18,s.tilt-5,s.bearings[1]*.65]]);
  if(next)keys.push([s.end,[(p.lon+next.lon)/2,(p.lat+next.lat)/2,local*Math.max(.5,s.distance*1.7),30,0]]);
 });
 keys.push([d.finaleStart+2,[anchor[0],anchor[1],local*d.finalDistance,21,0]],[d.duration,[anchor[0],anchor[1],local*d.finalDistance*1.05,18,0]]);
 return geographicTrack(keys);
}
export function shotAt(d:TravelDirection,t:number){return t<d.arrivalEnd?-1:t>=d.finaleStart?d.shots.length:Math.max(0,d.shots.findIndex(s=>t<s.end));}
export function photoAt(d:TravelDirection,t:number,i:number){
 if(i<0)return {weight:1-smooth(t,d.openingHold,d.openingHold+1.4),phase:t/(d.openingHold+1.4),mode:'dissolve' as const};
 if(i>=d.shots.length)return {weight:0,phase:0,mode:'dissolve' as const};
 const s=d.shots[i],a=s.start+s.photo[0],b=s.start+s.photo[1];
 return {weight:windowAt(t,a,a+.85,b-.75,b),phase:Math.max(0,Math.min(1,(t-a)/(b-a))),mode:s.transition};
}
export function followRoad(pose:GeoPose,locate:(f:number)=>[number,number],q:number,w:number){
 const a=locate(Math.max(0,q-.045)),b=locate(Math.min(1,q+.045)),p=locate(q);
 pose.lon+=(p[0]-pose.lon)*w;pose.lat+=(p[1]-pose.lat)*w;
 const dx=(b[0]-a[0])*Math.cos(p[1]*Math.PI/180),dy=b[1]-a[1];
 if(Math.hypot(dx,dy)>1e-8){
  const bearing=-Math.atan2(dx,dy)*180/Math.PI;
  const delta=((bearing-pose.bearing+540)%360)-180;
  pose.bearing+=Math.max(-55,Math.min(55,delta))*w*.8;
 }
}
