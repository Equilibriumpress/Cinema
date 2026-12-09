import * as THREE from 'three';
const smooth=(t:number,a:number,b:number)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u);};
export interface Lens {focus?:THREE.Vector3;aperture?:number;bloom?:number;grain?:number;vignette?:number;warmth?:number;fade?:number}
export interface Finish {draw(scene:THREE.Scene,camera:THREE.PerspectiveCamera,time:number,lens?:Lens):void;resize(w:number,h:number):void;dispose():void;diagnostics():string[];}
const vertex=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const fragment=`
uniform sampler2D colorTex,depthTex;
uniform vec2 pixel;
uniform float supersampling;
uniform float zNear,zFar,focusDistance,aperture,bloom,grain,vignette,warmth,fade,frame;
varying vec2 vUv;
float viewDepth(float z){return zNear*zFar/(zFar-z*(zFar-zNear));}
float noise(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+frame*0.733)*43758.5453);}
vec3 sampleAt(vec2 uv){return texture2D(colorTex,clamp(uv,vec2(0.),vec2(1.))).rgb;}
void main(){
 vec3 center=sampleAt(vUv);
 if(supersampling>1.01){vec2 o=pixel*supersampling*.25;center=(sampleAt(vUv+vec2(-o.x,-o.y))+sampleAt(vUv+vec2(o.x,-o.y))+sampleAt(vUv+vec2(-o.x,o.y))+sampleAt(vUv+o))*.25;}
 float d=viewDepth(texture2D(depthTex,vUv).r);
 float coc=clamp(abs(d-focusDistance)/max(focusDistance,.1)*aperture*12.,0.,6.);
 vec2 dx=vec2(pixel.x*coc,0.),dy=vec2(0.,pixel.y*coc);
 vec3 a=sampleAt(vUv+dx),b=sampleAt(vUv-dx),c=sampleAt(vUv+dy),e=sampleAt(vUv-dy);
 vec3 soft=(center*4.+a+b+c+e)/8.;
 vec3 image=mix(center,soft,smoothstep(.35,2.0,coc));
 vec2 bx=vec2(pixel.x*5.,0.),by=vec2(0.,pixel.y*5.);
 vec3 glow=(max(sampleAt(vUv+bx)-vec3(.72),vec3(0.))+max(sampleAt(vUv-bx)-vec3(.72),vec3(0.))+max(sampleAt(vUv+by)-vec3(.72),vec3(0.))+max(sampleAt(vUv-by)-vec3(.72),vec3(0.)))*.25;
 image+=glow*bloom;
 image*=vec3(1.+warmth*.035,1.,1.-warmth*.045);
 image*=1.-smoothstep(.25,.78,length(vUv-.5))*vignette;
 image=max(vec3(0.),image+vec3((noise(gl_FragCoord.xy)-.5)*grain));
 image*=fade;
 gl_FragColor=vec4(image,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
/** One native-resolution HDR scene target and a bounded nine-tap color pass. */
export function createFilmFinish(renderer:THREE.WebGLRenderer,w:number,h:number,requested=1):Finish{
 const notes:string[]=[];let enabled=true;const gl=renderer.getContext();
 const hdr=!!gl.getExtension('EXT_color_buffer_float');
 if(!hdr){enabled=false;notes.push('Cinematic finish: HDR color buffer unavailable; direct native renderer retained.');}
 const cap=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
 const choose=(width:number,height:number)=>[2,1.5,1].find(s=>s<=requested&&width*s<=cap&&height*s<=cap&&width*height*s*s<=8_500_000)||1;
 let scale=choose(w,h);const dims=(v:number)=>Math.max(1,Math.round(v*scale));
 const depth=new THREE.DepthTexture(dims(w),dims(h),THREE.UnsignedIntType);
 const target=new THREE.WebGLRenderTarget(dims(w),dims(h),{type:hdr?THREE.HalfFloatType:THREE.UnsignedByteType,depthTexture:depth,depthBuffer:true,stencilBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
 const screen=new THREE.Scene(),ortho=new THREE.OrthographicCamera(-1,1,1,-1,0,1),geom=new THREE.PlaneGeometry(2,2);
 const u={colorTex:{value:target.texture},depthTex:{value:depth},pixel:{value:new THREE.Vector2(1/dims(w),1/dims(h))},supersampling:{value:scale},zNear:{value:.1},zFar:{value:100},focusDistance:{value:12},aperture:{value:0},bloom:{value:0},grain:{value:0},vignette:{value:.08},warmth:{value:0},fade:{value:1},frame:{value:0}};
 const mat=new THREE.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:fragment,depthTest:false,depthWrite:false,toneMapped:true});
 const quad=new THREE.Mesh(geom,mat);quad.frustumCulled=false;screen.add(quad);
 const forward=new THREE.Vector3(),delta=new THREE.Vector3();
 if(enabled){try{renderer.setRenderTarget(target);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){enabled=false;notes.push('Cinematic finish: framebuffer incomplete; direct renderer retained.');}}finally{renderer.setRenderTarget(null);}}
 return {draw(scene,camera,time,lens={}){
  if(!enabled){renderer.render(scene,camera);return;}
  camera.updateMatrixWorld();camera.getWorldDirection(forward);
  const focus=lens.focus?delta.copy(lens.focus).sub(camera.position).dot(forward):12;
  u.focusDistance.value=Math.max(camera.near,focus);u.zNear.value=camera.near;u.zFar.value=camera.far;
  u.aperture.value=Math.max(0,Math.min(.85,lens.aperture??.15));u.bloom.value=lens.bloom??.13;u.grain.value=lens.grain??.009;
  u.vignette.value=lens.vignette??.10;u.warmth.value=lens.warmth??.12;u.fade.value=lens.fade??1;u.frame.value=Math.round(time*30);
  renderer.setRenderTarget(target);try{renderer.render(scene,camera);}finally{renderer.setRenderTarget(null);}
  renderer.render(screen,ortho);
 },resize(width,height){scale=choose(width,height);target.setSize(dims(width),dims(height));u.pixel.value.set(1/dims(width),1/dims(height));u.supersampling.value=scale;},dispose(){target.dispose();depth.dispose();geom.dispose();mat.dispose();screen.clear();},diagnostics(){return requested>1?[...notes,'Geographic supersampling: '+(enabled?scale:1)+'x (requested '+requested+'x; bounded target budget).']:notes.slice();}};
}
export function cutFade(t:number,cuts:readonly number[],half=.16){let value=1;for(const cut of cuts){const d=Math.abs(t-cut);if(d<half)value=Math.min(value,.25+.75*smooth(d,0,half));}return value;}
export function rackFocus(out:THREE.Vector3,a:THREE.Vector3,b:THREE.Vector3,t:number,start:number,end:number){return out.copy(a).lerp(b,smooth(t,start,end));}
export function configureLighting(renderer:THREE.WebGLRenderer,scene:THREE.Scene,key:THREE.DirectionalLight,shadows:boolean){
 if(!shadows)return;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
 key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0002;key.shadow.normalBias=.018;
 Object.assign(key.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.2,far:45});key.shadow.camera.updateProjectionMatrix();
 scene.traverse(o=>{if(o instanceof THREE.Mesh){const mats=Array.isArray(o.material)?o.material:[o.material];if(mats.every(m=>!m.transparent&&m instanceof THREE.MeshStandardMaterial)){o.castShadow=true;o.receiveShadow=true;}}});
}
