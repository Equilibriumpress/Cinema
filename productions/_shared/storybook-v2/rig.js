// Original 3D pose math; screen units, +y downward, +z toward viewer. MIT.
function clamp(x){return Math.max(0,Math.min(1,x))}

function smooth(x){x=clamp(x);return x*x*(3-2*x)}

function mix(a,b,u){return a+(b-a)*u}

function add(a,b){return a.map((v,i)=>v+b[i])}

function sub(a,b){return a.map((v,i)=>v-b[i])}

function mul(a,s){return a.map(v=>v*s)}

function dot(a,b){return a.reduce((s,v,i)=>s+v*b[i],0)}

function norm(a){return Math.hypot(...a)}

function unit(a){return mul(a,1/(norm(a)||1))}

function solveArm(a,target,pole,L1=112,L2=108){
 const raw=sub(target,a),u=unit(raw),d=Math.max(32,Math.min(L1+L2-1,norm(raw))),v0=sub(pole,mul(u,dot(pole,u))),v=unit(norm(v0)<.001?sub([1,0,0],mul(u,u[0])):v0);
 const along=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-along*along));
 return {s:a,e:add(a,add(mul(u,along),mul(v,h))),w:add(a,mul(u,d))};
}

function project(a){return [a[0],a[1]+a[2]*.12,a[2]]}

function unproject(x,y,z){return [x,y-z*.12,z]}

function keys(t,ks){if(t<=ks[0][0])return ks[0][1];for(let i=1;i<ks.length;i++){if(t<=ks[i][0])return mix(ks[i-1][1],ks[i][1],smooth((t-ks[i-1][0])/(ks[i][0]-ks[i-1][0])))}return ks[ks.length-1][1]}

function performance(time){
 const t=Math.min(14.999,Math.max(0,Math.floor(time*15+1e-6)/15));
 const grip=keys(t,[[0,0],[.5,0],[1.6,1],[11.3,1],[12,0],[15,0]]);
 const turn=keys(t,[[0,.20],[2,.29],[10,.25],[12,.12],[14,-.05]]);
 const lean=keys(t,[[0,0],[1.7,9],[3,12],[10,12],[12,2],[15,0]]);
 const smile=keys(t,[[0,.2],[3,.05],[10,.05],[12,.35],[14,.85]]);
 const glance=keys(t,[[0,.3],[1.5,1],[10.5,1],[12.5,0],[15,0]]);
 const cuts=[4.2,5.7,7.2,8.7];let count=0;for(const x of cuts)if(t>=x)count++;
 let lift=0,shift=0;
 for(let i=0;i<cuts.length;i++){const c=cuts[i];lift=Math.max(lift,keys(t,[[c-0.65,0],[c-.27,1],[c,0],[c+.25,0]] )*(t>=c-.65&&t<=c+.25?1:0));shift+=14*smooth((t-c-.35)/.48)}
 const reach=keys(t,[[0,0],[.5,0],[1.6,1],[11.3,1],[12.4,0],[15,0]]);
 const work=keys(t,[[0,0],[2.5,0],[3.3,1],[9.6,1],[11.3,0]]);
 const kx=mix(314,329+shift,work),ky=mix(779,779-39*lift,work);
 const knife=[kx,ky];const supportX=491+shift*.15,supportY=802;
 const hx=mix(267,kx,reach),hy=mix(758,ky,reach);
 const fx=mix(442,supportX,keys(t,[[0,0],[1.8,1],[11.3,1],[12.6,0]])),fy=mix(757,supportY,keys(t,[[0,0],[1.8,1],[11.3,1],[12.6,0]]));
 const shoulderY=594+lean*.42,center=340+lean*.35;
 const near=solveArm([center-60*Math.cos(turn),shoulderY,18+Math.sin(turn)*40],unproject(hx,hy,45),[-.65,1,-.9]);
 const far=solveArm([center+60*Math.cos(turn),shoulderY-3,-18-Math.sin(turn)*40],unproject(fx,fy,35),[.55,1,-.8],119,116);
 const n=project(near.w),f=project(far.w);
 return {t,near,far,knife:[grip>.99?n[0]:knife[0],grip>.99?n[1]:knife[1]],hand:[n[0],n[1]],support:[f[0],f[1]],grip,turn,lean,smile,glance,count,lift,shift,center,shoulderY};
}
export { solveArm, project, performance, smooth, mix, clamp, keys };
