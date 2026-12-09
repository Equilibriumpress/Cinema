import * as THREE from 'three';
import {resolveAssetUrl} from '../../src/renderer/math';
import {makeStage,label} from '../_shared/cinema-masters/stage';
import type {ProductionRenderer} from '../../src/renderer/types';
import sources from './sources.json';
const T=sources.terrain,P='landscapes/cinematic-alps/',N=104;
const [x0,y0,x1,y1]=T.bounds,spanX=11,spanZ=spanX*(y1-y0)/(x1-x0);
const merc=(lon:number,lat:number)=>[512*(lon+180)/360,256*(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)];
export async function makeTerrain():Promise<ProductionRenderer>{
 const mosaic=document.createElement('canvas');mosaic.width=(T.maxX-T.minX+1)*256;mosaic.height=(T.maxY-T.minY+1)*256;
 const c=mosaic.getContext('2d',{willReadFrequently:true})!;
 for(let y=T.minY;y<=T.maxY;y++)for(let x=T.minX;x<=T.maxX;x++){
  const img=new Image();img.src=resolveAssetUrl(P+'terrain/'+x+'-'+y+'.png');try{await img.decode();}catch{throw Error('Missing Alpine DEM tile '+x+'-'+y);}
  if(img.naturalWidth!==256||img.naturalHeight!==256)throw Error('Invalid DEM tile dimensions');c.drawImage(img,(x-T.minX)*256,(y-T.minY)*256);
 }
 const pixels=c.getImageData(0,0,mosaic.width,mosaic.height).data;
 const h=(x:number,y:number)=>{const a=(x-T.minX)*256-.5,b=(y-T.minY)*256-.5,i=Math.max(0,Math.min(mosaic.width-2,Math.floor(a))),j=Math.max(0,Math.min(mosaic.height-2,Math.floor(b)));
 const get=(i:number,j:number)=>{const k=(j*mosaic.width+i)*4;return pixels[k]*256+pixels[k+1]+pixels[k+2]/256-32768;};const u=a-i,v=b-j;
 return (get(i,j)*(1-u)+get(i+1,j)*u)*(1-v)+(get(i,j+1)*(1-u)+get(i+1,j+1)*u)*v;};
 const scale=spanX/((x1-x0)*40075016.686/512*Math.cos(46*Math.PI/180))*T.verticalExaggeration;
 const world=(x:number,y:number)=>new THREE.Vector3(((x-x0)/(x1-x0)-.5)*spanX,h(x,y)*scale,((y-y0)/(y1-y0)-.5)*spanZ);
 const anchors=[{name:'MONT BLANC',p:merc(6.8652,45.8326),x:115,y:510},{name:'MATTERHORN',p:merc(7.6586,45.9766),x:1350,y:500},{name:'ALETSCH GLACIER',p:merc(8.06,46.45),x:1270,y:230}];
 return makeStage('#172c3c',({scene,camera,hud,mesh,material,draw,project})=>{
  const group=new THREE.Group();scene.add(group);const pos:number[]=[],colors:number[]=[],indices:number[]=[],color=new THREE.Color();
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=x0+(x1-x0)*i/N,y=y0+(y1-y0)*j/N,p=world(x,y),height=h(x,y);pos.push(p.x,p.y,p.z);color.set(height>2900?'#dce4e4':height>2000?'#9ca8a3':height>1100?'#738776':'#405e55');colors.push(color.r,color.g,color.b);}
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+N+1;indices.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
  mesh(group,g,material(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92})));
  mesh(group,new THREE.BoxGeometry(spanX,.12,spanZ),material(new THREE.MeshStandardMaterial({color:'#273d48',roughness:.9})),0,-.08,0);
  const marker=material(new THREE.MeshBasicMaterial({color:'#f5d69c'}));
  const points=anchors.map(a=>{const p=world(a.p[0],a.p[1]);mesh(group,new THREE.SphereGeometry(.065,12,8),marker,p.x,p.y+.13,p.z);return {...a,world:p.add(new THREE.Vector3(0,.15,0))};});
  const focus=new THREE.Vector3(0,.45,0);
  return t=>{const final=t>=51,u=final?Math.max(0,Math.min(1,(t-51)/9)):Math.max(0,Math.min(1,(t-11)/14));const az=final?.15-.24*u:.52-.42*u;
   const distance=final?20:19.2;camera.position.set(Math.sin(az)*distance,final?18:12.0+2.5*u,Math.cos(az)*distance);camera.lookAt(focus);
   draw({focus,aperture:.04,bloom:.035,grain:.004,warmth:.05,vignette:.07});
   for(const a of points)label(hud,project(a.world),a.x,a.y,a.name,'#f5d69c');
   hud.fillStyle='#d9e3eb';hud.font='22px monospace';hud.fillText('MAPZEN / AWS TERRAIN TILES  ·  4.5× VERTICAL EXAGGERATION',95,785);
  };
 },{shadows:false});
}
