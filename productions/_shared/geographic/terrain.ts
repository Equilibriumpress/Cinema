import * as THREE from 'three';
import {resolveAssetUrl} from '../../../src/renderer/math';
import type {Stage} from '../cinema-masters/stage';
export type Bounds=[number,number,number,number];
export type GeoMeta={id:string;bounds:Bounds;zoom:number;mercator:Bounds;grid:number;textureSize:[number,number];verticalExaggeration:number;imageSource:string};
const rad=Math.PI/180;
export function merc(lon:number,lat:number,z:number):[number,number]{
 const n=256*2**z;return [(lon+180)/360*n,(1-Math.asinh(Math.tan(lat*rad))/Math.PI)/2*n];
}
async function response(path:string){const r=await fetch(resolveAssetUrl(path));if(!r.ok||/text\/html/i.test(r.headers.get('content-type')||''))throw Error('Missing geographic asset: '+path);return r;}
export async function loadMap(root:string,id:string){
 const prefix=root+id+'/';const meta=await (await response(prefix+'meta.json')).json() as GeoMeta;
 if(meta.id!==id||meta.grid<3||meta.grid>513||!Array.isArray(meta.mercator)||meta.mercator.length!==4||!meta.mercator.every(Number.isFinite))throw Error('Invalid geographic metadata '+id);
 const raw=await (await response(prefix+'height.bin')).arrayBuffer();
 if(raw.byteLength!==meta.grid*meta.grid*4)throw Error('Invalid geographic elevation grid '+id);
 const buf=new Float32Array(raw);for(const n of buf)if(!Number.isFinite(n))throw Error('Invalid elevation sample '+id);
 const img=new Image();img.src=resolveAssetUrl(prefix+'surface.jpg');await img.decode();
 if(img.naturalWidth!==meta.textureSize[0]||img.naturalHeight!==meta.textureSize[1])throw Error('Invalid geographic surface '+id);
 return {meta,buf,img};
}
export function buildRelief(stage:Stage,asset:Awaited<ReturnType<typeof loadMap>>,width=22){
 const {meta,buf,img}=asset,[x0,y0,x1,y1]=meta.mercator,n=meta.grid,depth=width*(y1-y0)/(x1-x0);
 const lat=(meta.bounds[1]+meta.bounds[3])*.5;
 const meters=(x1-x0)*40075016.686/(256*2**meta.zoom)*Math.cos(lat*rad);
 const vertical=width/meters*meta.verticalExaggeration;
 const elevation=(u:number,v:number)=>{const a=Math.max(0,Math.min(n-1,u*(n-1))),b=Math.max(0,Math.min(n-1,v*(n-1))),i=Math.min(n-2,Math.floor(a)),j=Math.min(n-2,Math.floor(b)),f=a-i,g=b-j;
 return (buf[j*n+i]*(1-f)+buf[j*n+i+1]*f)*(1-g)+(buf[(j+1)*n+i]*(1-f)+buf[(j+1)*n+i+1]*f)*g;};
 const coords=(lon:number,lat:number)=>{const [x,y]=merc(lon,lat,meta.zoom);return [(x-x0)/(x1-x0),(y-y0)/(y1-y0)] as const;};
 const point=(lon:number,lat:number,lift=0)=>{const [u,v]=coords(lon,lat);return new THREE.Vector3((u-.5)*width,Math.max(0,elevation(u,v))*vertical+lift,(v-.5)*depth);};
 const sea=(lon:number,lat:number,lift=.035)=>{const [u,v]=coords(lon,lat);return new THREE.Vector3((u-.5)*width,lift,(v-.5)*depth);};
 const texture=new THREE.Texture(img);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;texture.needsUpdate=true;
 const pos:number[]=[],uv:number[]=[],idx:number[]=[];
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=i/(n-1),v=j/(n-1);pos.push((u-.5)*width,Math.max(0,buf[j*n+i])*vertical,(v-.5)*depth);uv.push(u,1-v);}
 for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+n;idx.push(a,b,a+1,b,b+1,a+1);}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(idx);geometry.computeVertexNormals();
 const group=new THREE.Group();stage.scene.add(group);
 stage.mesh(group,geometry,stage.material(new THREE.MeshStandardMaterial({map:texture,roughness:.98,metalness:0})));
 // Slim dark base makes the relief an intentional geographic model.
 stage.mesh(group,new THREE.BoxGeometry(width,.18,depth),stage.material(new THREE.MeshStandardMaterial({color:'#162f3d',roughness:1})),0,-.10,0);
 return {group,point,sea,coords,width,depth,meta,dispose(){texture.dispose();}};
}
