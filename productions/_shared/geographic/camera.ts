import * as THREE from 'three';
import {cameraTrack,smooth} from '../cinema-masters/stage';
import {direction} from './globe';
// One geographic track: longitude, latitude, logarithmic distance, tilt from
// vertical, clockwise bearing. Both sphere and flat map consume the same pose.
type Key=[number,[number,number,number,number,number]];
export type GeoPose={lon:number;lat:number;distance:number;tilt:number;bearing:number};
export function geographicTrack(keys:Key[]){
 const track=cameraTrack(keys.map(([t,[lon,lat,d,tilt,bearing]])=>[t,[lon,lat,Math.log(d),tilt,bearing]]));
 return (t:number):GeoPose=>{const [lon,lat,d,tilt,bearing]=track(t);return {lon,lat,distance:Math.exp(d),tilt,bearing};};
}
const rad=Math.PI/180;
export function mapEye(p:GeoPose){
 const a=p.tilt*rad,b=p.bearing*rad;
 return new THREE.Vector3(Math.sin(b)*Math.sin(a),Math.cos(a),Math.cos(b)*Math.sin(a)).multiplyScalar(p.distance);
}
export function mapCamera(camera:THREE.PerspectiveCamera,p:GeoPose,target:THREE.Vector3){
 camera.position.copy(target).add(mapEye(p));camera.up.set(0,1,0);camera.lookAt(target);camera.updateMatrixWorld(true);
}
export function globeCamera(camera:THREE.PerspectiveCamera,p:GeoPose,radius:number,unitsPerDegree:number){
 const radial=direction(p.lon,p.lat),east=new THREE.Vector3(Math.cos(p.lon*rad),0,-Math.sin(p.lon*rad));
 const north=radial.clone().cross(east).normalize(),south=north.clone().negate();
 const eye=mapEye(p),scale=radius*rad*Math.cos(p.lat*rad)/unitsPerDegree;
 const target=radial.clone().multiplyScalar(radius);
 camera.position.copy(target).addScaledVector(east,eye.x*scale).addScaledVector(radial,eye.y*scale).addScaledVector(south,eye.z*scale);
 camera.up.copy(radial);camera.lookAt(target);camera.updateMatrixWorld(true);return target;
}
export function transition(t:number,start:number,end:number){return smooth(t,start,end);}
