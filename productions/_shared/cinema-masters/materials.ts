import * as THREE from 'three';
export type SurfaceKind='brushed'|'wood'|'stone'|'vinyl'|'paper';
export interface SurfaceLibrary {apply<T extends THREE.MeshStandardMaterial>(m:T,kind:SurfaceKind,strength?:number):T;dispose():void;}
function hash(x:number,y:number){let n=Math.imul(x+17,374761393)+Math.imul(y+71,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;}
export function createSurfaceLibrary():SurfaceLibrary{
 const maps=new Map<SurfaceKind,THREE.DataTexture>();
 function map(kind:SurfaceKind){const found=maps.get(kind);if(found)return found;const n=128,data=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const h=hash(x,y),u=x/n,v=y/n;let f=.5;
   if(kind==='brushed')f=.45+.21*Math.sin(v*Math.PI*2*28)+.15*hash(0,y)+.08*h;
   if(kind==='wood')f=.48+.15*Math.sin(v*60+2*Math.sin(u*9))+.08*Math.sin(v*147+Math.sin(u*13))+.10*h;
   if(kind==='stone')f=.48+.18*hash(x>>2,y>>2)+.12*h+.09*Math.sin(x*.31)*Math.sin(y*.27);
   if(kind==='vinyl')f=.48+.16*Math.sin(v*120)+.08*h;
   if(kind==='paper')f=.48+.10*h+.07*hash(x>>1,y>>1);
   const p=(y*n+x)*4,val=Math.round(Math.max(0,Math.min(1,f))*255);data[p]=data[p+1]=data[p+2]=val;data[p+3]=255;
  }
  const tex=new THREE.DataTexture(data,n,n);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;maps.set(kind,tex);return tex;
 }
 return {apply(m,kind,strength=.018){m.bumpMap=map(kind);m.bumpScale=strength;m.needsUpdate=true;return m;},dispose(){for(const t of maps.values())t.dispose();maps.clear();}};
}
