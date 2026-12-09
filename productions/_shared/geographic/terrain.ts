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


// Single Mercator frame with a higher-resolution patch replacing coarse cells.
export function buildNestedRelief(stage:Stage,wide:Awaited<ReturnType<typeof loadMap>>,detail:Awaited<ReturnType<typeof loadMap>>,width=22){
 const m=wide.meta,d=detail.meta,[x0,y0,x1,y1]=m.mercator;
 const depth=width*(y1-y0)/(x1-x0),centerLat=(m.bounds[1]+m.bounds[3])*.5;
 const meters=(x1-x0)*40075016.686/(256*2**m.zoom)*Math.cos(centerLat*rad);
 const vertical=width/meters*m.verticalExaggeration;
 const coords=(lon:number,lat:number)=>{const [x,y]=merc(lon,lat,m.zoom);return [(x-x0)/(x1-x0),(y-y0)/(y1-y0)] as const;};
 const [u0,v0]=coords(d.bounds[0],d.bounds[3]),[u1,v1]=coords(d.bounds[2],d.bounds[1]);
 if(!(u0>0&&v0>0&&u1<1&&v1<1&&u1>u0&&v1>v0))throw Error('Local relief must lie inside regional extent');
 const sample=(a:typeof wide,u:number,v:number)=>{const n=a.meta.grid,x=Math.max(0,Math.min(n-1,u*(n-1))),y=Math.max(0,Math.min(n-1,v*(n-1))),i=Math.min(n-2,Math.floor(x)),j=Math.min(n-2,Math.floor(y)),f=x-i,g=y-j;
 return (a.buf[j*n+i]*(1-f)+a.buf[j*n+i+1]*f)*(1-g)+(a.buf[(j+1)*n+i]*(1-f)+a.buf[(j+1)*n+i+1]*f)*g;};
 const ease=(v:number)=>{const t=Math.max(0,Math.min(1,v/.09));return t*t*(3-2*t);};
 const elevation=(u:number,v:number)=>{const coarse=sample(wide,u,v);if(u<u0||u>u1||v<v0||v>v1)return coarse;
 const a=(u-u0)/(u1-u0),b=(v-v0)/(v1-v0),q=ease(Math.min(a,b,1-a,1-b));return coarse+(sample(detail,a,b)-coarse)*q;};
 const point=(lon:number,lat:number,lift=0)=>{const [u,v]=coords(lon,lat);return new THREE.Vector3((u-.5)*width,Math.max(0,elevation(u,v))*vertical+lift,(v-.5)*depth);};
 const sea=(lon:number,lat:number,lift=0)=>{const [u,v]=coords(lon,lat);return new THREE.Vector3((u-.5)*width,lift,(v-.5)*depth);};
 const texture=(img:HTMLImageElement)=>{const t=new THREE.Texture(img);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;return t;};
 const regionalTexture=texture(wide.img),localTexture=texture(detail.img);
 const ordered=(a:number[])=>a.sort((x,y)=>x-y).filter((x,i,arr)=>i===0||x-arr[i-1]>1e-10);
 const axis=(n:number,a=0,b=1)=>Array.from({length:n},(_,i)=>a+(b-a)*i/(n-1));
 const xs=ordered([...axis(m.grid),u0,u1]),ys=ordered([...axis(m.grid),v0,v1]);
 const px=ordered([...axis(d.grid,u0,u1),...xs.filter(u=>u>=u0&&u<=u1)]),py=ordered([...axis(d.grid,v0,v1),...ys.filter(v=>v>=v0&&v<=v1)]);
 const geometry=(x:number[],y:number[],local:boolean)=>{
  const pos:number[]=[],uv:number[]=[],idx:number[]=[];
  for(const v of y)for(const u of x){pos.push((u-.5)*width,Math.max(0,elevation(u,v))*vertical,(v-.5)*depth);uv.push(local?(u-u0)/(u1-u0):u,local?1-(v-v0)/(v1-v0):1-v);}
  for(let j=0;j<y.length-1;j++)for(let i=0;i<x.length-1;i++){
   const u=(x[i]+x[i+1])/2,v=(y[j]+y[j+1])/2;if(!local&&u>u0&&u<u1&&v>v0&&v<v1)continue;
   const a=j*x.length+i,b=a+x.length;idx.push(a,b,a+1,b,b+1,a+1);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
 };
 const group=new THREE.Group();stage.scene.add(group);
 const regionalMaterial=stage.material(new THREE.MeshStandardMaterial({map:regionalTexture,roughness:.98}));
 const detailMaterial=stage.material(new THREE.MeshStandardMaterial({map:localTexture,roughness:.98}));
 detailMaterial.onBeforeCompile=shader=>{
  shader.uniforms.regionalMap={value:regionalTexture};shader.uniforms.regionalRect={value:new THREE.Vector4(u0,1-v1,u1-u0,v1-v0)};
  shader.fragmentShader='uniform sampler2D regionalMap; uniform vec4 regionalRect;\n'+shader.fragmentShader.replace('#include <map_fragment>',[
   'vec4 detailColor=texture2D(map,vMapUv);',
   'vec4 coarseColor=texture2D(regionalMap,regionalRect.xy+vMapUv*regionalRect.zw);',
   'vec2 edge=min(vMapUv,1.-vMapUv);',
   'float weight=smoothstep(0.,.09,min(edge.x,edge.y));',
   'diffuseColor*=mix(coarseColor,detailColor,weight);'
  ].join('\n'));
 };
 detailMaterial.customProgramCacheKey=()=> 'cinema-nested-relief-v1';
 stage.mesh(group,geometry(xs,ys,false),regionalMaterial);
 stage.mesh(group,geometry(px,py,true),detailMaterial);
 stage.mesh(group,new THREE.BoxGeometry(width,.12,depth),stage.material(new THREE.MeshStandardMaterial({color:'#162f3d',roughness:1})),0,-.07,0);
 return {group,point,sea,coords,width,depth,elevationMeters:(lon:number,lat:number)=>{const [u,v]=coords(lon,lat);return elevation(u,v);},verticalScale:vertical,localWidth:(u1-u0)*width,regionalTexture,meta:m,detailMeta:d,unitsPerDegree:width/(m.bounds[2]-m.bounds[0]),dispose(){regionalTexture.dispose();localTexture.dispose();}};
}
