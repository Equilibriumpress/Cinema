// Static publication media preparation; never executes an upstream shell script.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const plan=JSON.parse(await fs.readFile(path.join(root,'showcase/original-recovery-plan.json'),'utf8'));
const dest=path.join(root,process.argv.includes('--dist')?'dist':'public');
const upstream=path.join(dest,'upstream'),raw='https://raw.githubusercontent.com/lemomo-ai/lemo-opuscar/'+plan.upstreamCommit+'/',gf='https://raw.githubusercontent.com/google/fonts/'+plan.googleFontsCommit;
const report={upstreamCommit:plan.upstreamCommit,scope:'Static asset preparation only; preview and MP4 unverified.',data:[],credits:[],fonts:[],models:[],known:[]};
const sha=b=>createHash('sha256').update(b).digest('hex');
const exists=async p=>{try{return (await fs.stat(p)).size>0;}catch{return false;}};
const save=async(p,b)=>{if(!p.startsWith(upstream+path.sep))throw Error('Unsafe output path');await fs.mkdir(path.dirname(p),{recursive:true});await fs.writeFile(p,b);};
const allowed=new Set(['raw.githubusercontent.com','fonts.gstatic.com','fonts.googleapis.com','api.polyhaven.com','dl.polyhaven.org','cdn.polyhaven.com','polyhaven.com']);
const memo=new Map();
async function request(url,limit=25e6){
 const u=new URL(url);if(u.protocol!=='https:'||!allowed.has(u.hostname))throw Error('Unexpected asset host '+u.hostname);
 if(memo.has(url))return memo.get(url);
 const task=(async()=>{let err;for(let i=0;i<2;i++){try{
 const r=await fetch(u,{redirect:'follow',signal:AbortSignal.timeout(15000),headers:{'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'}});
 if(!allowed.has(new URL(r.url).hostname)||!r.ok)throw Error('HTTP '+r.status+' / '+r.url);
 const len=Number(r.headers.get('content-length'));if(len>limit)throw Error('Asset too large');
 const b=Buffer.from(await r.arrayBuffer());if(!b.length||b.length>limit||/text\/html/i.test(r.headers.get('content-type')||''))throw Error('Invalid asset bytes');return b;
 }catch(e){err=e;}}throw err;})();
 memo.set(url,task);try{return await task;}catch(e){memo.delete(url);throw e;}
}
async function pinned(ref){
 const b=await request(raw+ref.path,Math.max(1e6,ref.bytes+1024));
 if(b.length!==ref.bytes||createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')!==ref.sha)throw Error('Pinned Git blob identity mismatch '+ref.path);
 return b;
}
async function parallel(items,fn,workers=6){let i=0;await Promise.all(Array.from({length:Math.min(workers,items.length)},async()=>{for(;;){const n=i++;if(n>=items.length)return;await fn(items[n],n);}}));}
async function copyGroup(items,out,isJson){await parallel(items,async x=>{try{const b=await pinned(x);if(isJson)JSON.parse(b.toString('utf8'));await save(path.join(dest,x.dest),b);out.push({path:x.dest,status:'ready',sha256:sha(b)});}catch(e){out.push({path:x.dest,status:'missing',error:String(e)});}});}
await copyGroup(plan.data,report.data,true);await copyGroup(plan.credits,report.credits,false);
console.log('ORIGINAL DATA '+report.data.filter(x=>x.status==='ready').length+'/'+report.data.length+' ready');
console.log('ORIGINAL CREDITS '+report.credits.filter(x=>x.status==='ready').length+'/'+report.credits.length+' ready');
const demo=id=>path.join(upstream,'demos',id);
const fontOK=b=>b.length>1000&&['00010000','4f54544f','774f4646','774f4632','74746366'].includes(b.subarray(0,4).toString('hex'));
async function googleLicence(id,family){
 if(!/^[a-z0-9]+$/.test(family))throw Error('Invalid family');
 const b=await request(gf+'/ofl/'+family+'/OFL.txt',100000);
 if(!/SIL OPEN FONT LICENSE/i.test(b.toString('utf8')))throw Error('OFL notice missing '+family);
 await save(path.join(demo(id),'fonts','licenses',family+'-OFL.txt'),b);
}
async function putFont(id,rel,url,family){
 if(!/^[\w.\[\],-]+\.(?:ttf|woff2?|otf)$/i.test(rel))throw Error('Invalid font filename '+rel);
 const b=await request(url);if(!fontOK(b))throw Error('Invalid font '+rel);
 await googleLicence(id,family);
 await save(path.join(demo(id),'fonts',rel),b);
 return {file:'fonts/'+rel,source:url,sha256:sha(b)};
}
function urls(css){return [...css.matchAll(/url\(\s*['"]?([^)'"]+)['"]?\s*\)/g)].map(m=>m[1].trim());}
async function adjustFontPaths(css,dir){
 // Only restore original local font declarations. Preserve the Pages-relative mirror.
 let out=css;for(const u of urls(css)){
  if(/^data:/i.test(u))continue;
  if(/^(?:https?:|\/\/)/i.test(u))throw Error('Remote font in original declaration');
  const clean=u.split(/[?#]/)[0];let file;
  if(clean.startsWith('/core/')){file=path.join(upstream,clean.slice(1));out=out.split(u).join(path.relative(dir,file).split(path.sep).join('/'));}
  else file=path.resolve(dir,clean);
  if(!file.startsWith(upstream+path.sep)||!await exists(file))throw Error('Missing declared font '+path.relative(upstream,file));
 }
 return out;
}
async function restoreDeclarations(p,notes,override={}){
 for(const ref of p.css||[]){const where=path.join(dest,ref.dest);try{
  let css=(await pinned(ref)).toString('utf8');for(const [a,b] of Object.entries(override))css=css.split(a).join(b);
  css=await adjustFontPaths(css,path.dirname(where));await save(where,css);notes.push(ref.dest);
 }catch(e){throw Error('Font declarations '+ref.dest+': '+e.message);}}
 if(p.index){const html=(await pinned(p.index)).toString('utf8');const faces=[...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].flatMap(m=>[...m[1].matchAll(/@font-face\s*\{[^}]*\}/gi)].map(x=>x[0]));
 if(faces.length){const where=path.join(dest,p.index.dest);let css=faces.join('\n');for(const [a,b] of Object.entries(override))css=css.split(a).join(b);
 css=await adjustFontPaths(css,path.dirname(where));let current=await fs.readFile(where,'utf8');
 // Do not restore scripts, layout or original absolute URL imports.
 current=current.replace(/<style id="cinema-restored-font-faces">[\s\S]*?<\/style>/,'');
 if(!/<\/head>/i.test(current))throw Error('No head element for original fonts');
 current=current.replace(/<\/head>/i,'<style id="cinema-restored-font-faces">\n'+css+'\n</style></head>');await save(where,current);notes.push(p.index.dest+' (font faces only)');}}
}
const directExtra={
 'cel-anime-80s':[
 ['DelaGothicOne-Regular.ttf','delagothicone/DelaGothicOne-Regular.ttf'],['Kanit-BlackItalic.ttf','kanit/Kanit-BlackItalic.ttf'],['Kanit-ExtraBoldItalic.ttf','kanit/Kanit-ExtraBoldItalic.ttf'],['Kanit-SemiBoldItalic.ttf','kanit/Kanit-SemiBoldItalic.ttf'],['BarlowSemiCondensed-Medium.ttf','barlowsemicondensed/BarlowSemiCondensed-Medium.ttf'],['BarlowSemiCondensed-SemiBold.ttf','barlowsemicondensed/BarlowSemiCondensed-SemiBold.ttf'],['BarlowSemiCondensed-Bold.ttf','barlowsemicondensed/BarlowSemiCondensed-Bold.ttf']],
};
const fontCSSApi='https://fonts.googleapis.com/css2?';
async function cssApi(family,text){
 const q=new URLSearchParams({family,display:'block'});if(text)q.set('text',text);
 return (await request(fontCSSApi+q.toString(),2e6)).toString('utf8');
}
async function subset(id,rel,family,familySlug,text){
 const css=await cssApi(family,text),u=[...new Set(urls(css))];if(u.length!==1||!u[0].startsWith('https://fonts.gstatic.com/'))throw Error('Unexpected subset response '+family);
 return putFont(id,rel,u[0],familySlug);
}
async function cjk(id,paths){let s='';for(const p of paths){try{s+=await fs.readFile(path.join(demo(id),p),'utf8');}catch{}}return [...new Set([...s].filter(ch=>ch.codePointAt(0)>0x2e80))].join('')+'·—，。、：（）！？…“”0123456789%.,×÷:=+-→ ';}
async function regenerateCss(p,requests,filename,folder='fonts'){
 let css='',n=0;const actual=[];
 for(const req of requests){
  let s=await cssApi(req.family,req.text),links=[...new Set(urls(s))];
  for(const url of links){if(!url.startsWith('https://fonts.gstatic.com/'))throw Error('Unexpected font CSS resource');
   const name='recovery-'+(n++)+'.woff2';
   actual.push(await putFont(p.id,name,url,req.slug));
   s=s.split(url).join((folder==='fonts'?'':'fonts/')+name);
  }css+=s;
 }
 if(!actual.length)throw Error('No generated font slices');
 const where=path.join(demo(p.id),filename);await save(where,css);return {actual,where:path.relative(dest,where)};
}
await parallel(plan.fontPlans,async p=>{
 const r={id:p.id,status:'incomplete',files:[],declarations:[],errors:[]};
 try{
  if(p.id==='paper-popup'){
   const text=await cjk(p.id,['story.js','hud.js','main.js','art.js']);
   const v=await regenerateCss(p,[{family:'ZCOOL KuaiLe',slug:'zcoolkuaile',text},{family:'Fredoka:wght@500;600;700',slug:'fredoka'},{family:'Lilita One',slug:'lilitaone'},{family:'IM Fell English:ital@0;1',slug:'imfellenglish'}],'fonts.css','demo');
   r.files=v.actual;r.declarations=[v.where];r.status='prepared-current-font-slices';
  }else if(p.id==='hd-2d'){
   const v=await regenerateCss(p,[{family:'Cinzel:wght@500;700',slug:'cinzel'},{family:'Cormorant Garamond:ital,wght@0,500;0,600;1,500',slug:'cormorantgaramond'}],'fonts/fonts.css');
   r.files=v.actual;r.declarations=[v.where];r.status='prepared-current-font-slices';
  }else if(p.id==='bauhaus-shapes'){
   const text=await cjk(p.id,['index.html','film.js','voice/lines.json']);
   r.files.push(await subset(p.id,'NotoSansSC-VF-sub.woff2','Noto Sans SC:wght@100..900','notosanssc',text));
   await restoreDeclarations(p,r.declarations);r.status='prepared-current-font-slices';
  }else{
   const jobs=[];
   if(p.script){
    const sh=(await pinned(p.script)).toString('utf8');
    // Parse only the upstream literal get filename URL records. Never execute sh.
    const re=/^get\s+(?:"([^"]+)"|'([^']+)'|([^\s]+))\s+(?:"([^"]+)"|'([^']+)'|([^\s#]+))\s*(?:#.*)?$/gm;
    for(const m of sh.matchAll(re)){
     const name=m[1]||m[2]||m[3],source=(m[4]||m[5]||m[6]).replace(/^\$GF\//,gf+'/');
     const u=new URL(source);
     let family;
     if(u.hostname==='raw.githubusercontent.com'&&source.startsWith(gf+'/ofl/'))family=u.pathname.split('/')[5];
     else if(u.hostname==='fonts.gstatic.com')family=u.pathname.split('/')[2];
     else throw Error('Unsupported font source '+source);
     jobs.push([name,source,family]);
    }
   }
   for(const [name,rel] of directExtra[p.id]||[])jobs.push([name,gf+'/ofl/'+rel,rel.split('/')[0]]);
   if(!jobs.length)throw Error('Upstream font preparation needs a separate reviewed subset recipe');
   for(const [name,url,family] of jobs){try{r.files.push(await putFont(p.id,name,url,family));}catch(e){r.errors.push(name+': '+e.message);}}
   if(r.errors.length)throw Error('One or more original font sources unavailable');
   await restoreDeclarations(p,r.declarations);r.status='prepared-pinned-font-sources';
  }
 }catch(e){r.errors.push(String(e));}
 report.fonts.push(r);console.log('ORIGINAL FONTS '+p.id+': '+r.status+' ('+r.files.length+' files)'+(r.errors.length?' '+r.errors.join(' | ').slice(0,250):''));
},4);
// Restore the missing CC0 Poly Haven resources, using the official asset API.
// Only these reviewed asset IDs and their declared dependency files are permitted.
async function polyMeta(slug){return JSON.parse((await request('https://api.polyhaven.com/files/'+slug,2e6)).toString('utf8'));}
const core=path.join(upstream,'core','assets','polyhaven'),paper=path.join(demo('paper-popup'),'assets');
async function polyFile(url,where,meta){
 const u=new URL(url);if(!['dl.polyhaven.org','cdn.polyhaven.com','polyhaven.com'].includes(u.hostname))throw Error('Unexpected Poly Haven file host');
 const b=await request(url,40e6);
 if(meta?.size&&b.length!==meta.size)throw Error('Poly Haven size mismatch');
 if(meta?.md5&&createHash('md5').update(b).digest('hex')!==meta.md5)throw Error('Poly Haven checksum mismatch');
 if(where.endsWith('.hdr')&&!/^#\?(RADIANCE|RGBE)/.test(b.subarray(0,30).toString('ascii')))throw Error('Invalid HDR');
 if(where.endsWith('.gltf')){const g=JSON.parse(b.toString('utf8'));if(!g.asset?.version)throw Error('Invalid glTF');}
 await save(where,b);return {path:path.relative(dest,where),source:url,sha256:sha(b),license:'CC0-1.0'};
}
await parallel(['photo_studio_loft_hall','lythwood_lounge','alarm_clock_01','potted_plant_04'],async slug=>{
 const r={id:slug,status:'missing',files:[]};
 try{const m=await polyMeta(slug);
 if(slug==='photo_studio_loft_hall'||slug==='lythwood_lounge'){const a=m.hdri?.['2k']?.hdr;if(!a?.url)throw Error('Original 2k HDR unavailable');const where=path.join(slug==='lythwood_lounge'?paper:core,slug+'_2k.hdr');r.files.push(await polyFile(a.url,where,a));}
 else{const a=m.gltf?.['1k']?.gltf;if(!a?.url)throw Error('Original 1k glTF unavailable');const base=path.join(paper,slug);
 for(const [rel,asset] of [[slug+'.gltf',a],...Object.entries(a.include||{})]){const where=path.resolve(base,rel);if(!where.startsWith(base+path.sep))throw Error('Unsafe glTF dependency');if(!asset?.url)throw Error('Missing dependency URL');r.files.push(await polyFile(asset.url,where,asset));}
 const gltf=JSON.parse(await fs.readFile(path.join(base,slug+'.gltf'),'utf8'));for(const x of [...(gltf.buffers||[]),...(gltf.images||[])])if(x.uri&&!x.uri.startsWith('data:')){const where=path.resolve(base,decodeURIComponent(x.uri));if(!where.startsWith(base+path.sep)||!await exists(where))throw Error('Missing model dependency '+x.uri);}
 }r.status='ready';
 }catch(e){r.error=String(e);}
 report.models.push(r);console.log('ORIGINAL MODEL '+slug+': '+r.status+(r.error?' '+r.error:''));
},2);
// Reconcile the original explicit known-path audit against the prepared artifact.
for(const [id,required] of Object.entries(plan.knownRequired)){
 const missing=[];
 for(const rel of required){
  // The regenerated Paper Popup CSS uses a coherent current slice naming scheme,
  // not the old f0..f7 numbering. Only replace that check when regeneration succeeded.
  if(id==='paper-popup'&&/^fonts\/f\d+\.woff2$/.test(rel)&&report.fonts.some(r=>r.id===id&&r.status==='prepared-current-font-slices'))continue;
  const file=rel.startsWith('@core/')?path.join(core,rel.slice(6)):path.join(demo(id),rel);
  if(!await exists(file))missing.push(rel);
 }
 report.known.push({id,missing});}
await fs.mkdir(upstream,{recursive:true});await save(path.join(upstream,'recovery-status.json'),JSON.stringify(report,null,2)+'\n');
console.log('ORIGINAL RECOVERY SUMMARY '+JSON.stringify({data:report.data.filter(x=>x.status==='ready').length+'/'+report.data.length,credits:report.credits.filter(x=>x.status==='ready').length+'/'+report.credits.length,fonts:report.fonts.filter(x=>x.status.startsWith('prepared')).length+'/'+report.fonts.length,models:report.models.filter(x=>x.status==='ready').length+'/'+report.models.length,remainingKnown:report.known.reduce((n,r)=>n+r.missing.length,0)}));
