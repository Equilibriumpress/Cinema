import * as THREE from 'three';
import {resolveAssetUrl} from '../../../src/renderer/math';
import type {Stage} from '../cinema-masters/stage';
// Geographic sphere construction based on the original MIT map-explainer's gdir mesh.
export const direction=(lon:number,lat:number)=>{const a=lat*Math.PI/180,b=lon*Math.PI/180;return new THREE.Vector3(Math.cos(a)*Math.sin(b),Math.sin(a),Math.cos(a)*Math.cos(b));};
export async function loadWorld(){
 const r=await fetch(resolveAssetUrl('geographic/world-land.geojson'));if(!r.ok)throw Error('Natural Earth world geometry unavailable');
 const world=await r.json();if(!Array.isArray(world.features))throw Error('Invalid Natural Earth world geometry');
 const cv=document.createElement('canvas');cv.width=2048;cv.height=1024;const c=cv.getContext('2d')!;
 c.fillStyle='#15394b';c.fillRect(0,0,cv.width,cv.height);c.fillStyle='#758875';c.strokeStyle='#99aa8a';c.lineWidth=.9;
 const xy=(p:number[])=>[(p[0]+180)/360*cv.width,(90-p[1])/180*cv.height] as const;
 for(const f of world.features){const g=f.geometry;if(!g)continue;const polys=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
 for(const poly of polys){c.beginPath();for(const ring of poly){ring.forEach((v:number[],i:number)=>{const [x,y]=xy(v);if(i)c.lineTo(x,y);else c.moveTo(x,y);});c.closePath();}c.fill('evenodd');c.stroke();}}
 c.strokeStyle='rgba(190,211,217,.12)';c.lineWidth=.65;for(let x=0;x<=cv.width;x+=cv.width/12){c.beginPath();c.moveTo(x,0);c.lineTo(x,cv.height);c.stroke();}
 for(let y=cv.height/6;y<cv.height;y+=cv.height/6){c.beginPath();c.moveTo(0,y);c.lineTo(cv.width,y);c.stroke();}
 return cv;
}
export function buildGlobe(stage:Stage,world:HTMLCanvasElement,radius=6){
 const group=new THREE.Group();stage.scene.add(group);
 const map=new THREE.CanvasTexture(world);map.colorSpace=THREE.SRGBColorSpace;
 const pos:number[]=[],uv:number[]=[],indices:number[]=[],nu=120,nv=60;
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const p=direction(-180+i*360/nu,90-j*180/nv).multiplyScalar(radius);pos.push(p.x,p.y,p.z);uv.push(i/nu,1-j/nv);}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;indices.push(a,b,a+1,b,b+1,a+1);}
 const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geom.setIndex(indices);geom.computeVertexNormals();
 stage.mesh(group,geom,stage.material(new THREE.MeshStandardMaterial({map,roughness:1})));
 const atmosphere=stage.material(new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.FrontSide,blending:THREE.AdditiveBlending,vertexShader:'varying vec3 n,p;void main(){n=normalize(mat3(modelMatrix)*normal);p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'varying vec3 n,p;void main(){float r=pow(1.-clamp(dot(normalize(n),normalize(cameraPosition-p)),0.,1.),3.);gl_FragColor=vec4(.20,.49,.70,r*.55);}'}));
 stage.mesh(group,new THREE.SphereGeometry(radius*1.012,80,40),atmosphere);
 const marker=direction(29.08,41.12).multiplyScalar(radius+.035);stage.mesh(group,new THREE.SphereGeometry(.055,12,8),stage.material(new THREE.MeshBasicMaterial({color:'#f9ce87'})),marker.x,marker.y,marker.z);
 return {group,marker,radius,dispose(){map.dispose();}};
}
