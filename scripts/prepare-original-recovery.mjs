// Static publication media preparation; never executes an upstream shell script.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import os from 'node:os';
const exec=promisify(execFile);
const root=fileURLToPath(new URL('../',import.meta.url));
const plan=JSON.parse(await fs.readFile(path.join(root,'showcase/original-recovery-plan.json'),'utf8'));
const dest=path.join(root,process.argv.includes('--dist')?'dist':'public');
const upstream=path.join(dest,'upstream'),raw='https://raw.githubusercontent.com/lemomo-ai/lemo-opuscar/'+plan.upstreamCommit+'/',gf='https://raw.githubusercontent.com/google/fonts/'+plan.googleFontsCommit;
const report={upstreamCommit:plan.upstreamCommit,scope:'Static asset preparation only; preview and MP4 unverified.',data:[],credits:[],fonts:[],models:[],archive:null,known:[]};
const sha=b=>createHash('sha256').update(b).digest('hex');
const exists=async p=>{try{return (await fs.stat(p)).size>0;}catch{return false;}};
const save=async(p,b)=>{if(!p.startsWith(upstream+path.sep))throw Error('Unsafe output path');await fs.mkdir(path.dirname(p),{recursive:true});await fs.writeFile(p,b);};
const allowed=new Set(['raw.githubusercontent.com','fonts.gstatic.com','fonts.googleapis.com','api.polyhaven.com','dl.polyhaven.org','cdn.polyhaven.com','polyhaven.com','tile.loc.gov','upload.wikimedia.org']);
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
 const notice=family==='jetbrainsmono'?'https://raw.githubusercontent.com/JetBrains/JetBrainsMono/19371302b95d218af43299bce79ddbddd0bc364d/OFL.txt':family==='lxgwwenkai'?'https://raw.githubusercontent.com/lxgw/LxgwWenKai/v1.245.1/OFL.txt':gf+'/ofl/'+family+'/OFL.txt';
 const b=await request(notice,100000);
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

const latin=Array.from({length:95},(_,i)=>String.fromCharCode(i+32)).join('')+'·—–−≈×→’“”…';
async function sourceChars(id){
 let result=latin;
 const walk=async dir=>{for(const entry of await fs.readdir(dir,{withFileTypes:true}).catch(()=>[])){
  if(entry.isDirectory()){if(!['assets','fonts','vendor','node_modules','stills','music','out'].includes(entry.name))await walk(path.join(dir,entry.name));}
  else if(/\.(?:js|json|html)$/.test(entry.name)){const p=path.join(dir,entry.name);if((await fs.stat(p)).size<1000000)result+=await fs.readFile(p,'utf8');}
 }};
 await walk(demo(id));return [...new Set([...result].filter(ch=>ch.codePointAt(0)>=32&&ch.codePointAt(0)!==127))].sort().join('');
}
const subsetSpecs={
 'assembly-line-diagram':[
 ...[900,700,500].map(w=>['sanssc'+w+'.woff2','Noto Sans SC:wght@'+w,'notosanssc','cjk']),
 ...[900,800,700].map(w=>['bsd'+w+'.woff2','Big Shoulders Display:wght@'+w,'bigshouldersdisplay','latin']),
 ...[800,600].map(w=>['arc'+w+'.woff2','Archivo:wght@'+w,'archivo','latin'])],
 'caption-news':[['sc900.woff2','Noto Sans SC:wght@900','notosanssc','all'],['sc500.woff2','Noto Sans SC:wght@500','notosanssc','all'],['it800.woff2','Inter Tight:wght@800','intertight','latin'],['it500.woff2','Inter Tight:wght@500','intertight','latin'],['it600i.woff2','Inter Tight:ital,wght@1,600','intertight','latin']],
 'instruction-manual':[['NotoSansSC-500.woff2','Noto Sans SC:wght@500','notosanssc','cjk']],
 'manga-panels':[['sanssc900.woff2','Noto Sans SC:wght@900','notosanssc','all'],['serifsc900.woff2','Noto Serif SC:wght@900','notoserifsc','all'],['dela.woff2','Dela Gothic One','delagothicone','all'],['barlow.woff2','Barlow Condensed:ital,wght@1,800','barlowcondensed','latin'],['barlow600.woff2','Barlow Condensed:wght@600','barlowcondensed','latin']],
 'news-package':[['sanssc900.woff2','Noto Sans SC:wght@900','notosanssc','all'],['sanssc700.woff2','Noto Sans SC:wght@700','notosanssc','all'],['barlow800.woff2','Barlow Condensed:wght@800','barlowcondensed','latin'],['barlow600.woff2','Barlow Condensed:wght@600','barlowcondensed','latin'],['barlow600i.woff2','Barlow Condensed:ital,wght@1,600','barlowcondensed','latin'],['plexmono500.woff2','IBM Plex Mono:wght@500','ibmplexmono','latin']],
 'text-flash-cuts':[['serifsc900.woff2','Noto Serif SC:wght@900','notoserifsc','all'],['sanssc900.woff2','Noto Sans SC:wght@900','notosanssc','all'],['corm600i.woff2','Cormorant Garamond:ital,wght@1,600','cormorantgaramond','latin']],
 'archive-lighttable':[
 ...[400,500,600].map(w=>['NotoSansSC-'+w+'.woff2','Noto Sans SC:wght@'+w,'notosanssc','all']),
 ['NotoSerifSC-600.woff2','Noto Serif SC:wght@600','notoserifsc','all'],
 ...[400,500].flatMap(w=>[['IBMPlexSans-'+w+'.woff2','IBM Plex Sans:wght@'+w,'ibmplexsans','latin'],['IBMPlexMono-'+w+'.woff2','IBM Plex Mono:wght@'+w,'ibmplexmono','latin']])]
};
async function explicitFonts(p,r){
 const id=p.id;
 if(subsetSpecs[id]){
  if(id==='instruction-manual')r.files.push(await putFont(id,'Inter-VF.ttf',gf+'/ofl/inter/Inter[opsz,wght].ttf','inter'));
  const all=await sourceChars(id),zh=[...all].filter(c=>c.codePointAt(0)>0x2e80).join('')+'，。：、？！（）0123456789';
  for(const [name,family,slug,scope] of subsetSpecs[id]){
   const chars=scope==='latin'?latin:scope==='cjk'?zh:all;
   r.files.push(await subset(id,name,family,slug,chars));
  }
  await restoreDeclarations(p,r.declarations);return true;
 }
 if(id==='ipad-sketch'){
  // Full original OFL font families retain the glyphs; unlike upstream's subset
  // these files are not byte-identical static instances. Weight is chosen by CSS.
  for(const [name,rel] of [['Caveat-Bold.ttf','caveat/Caveat[wght].ttf'],['Caveat-Medium.ttf','caveat/Caveat[wght].ttf'],['LongCang-subset.ttf','longcang/LongCang-Regular.ttf']])r.files.push(await putFont(id,name,gf+'/ofl/'+rel,rel.split('/')[0]));
  r.files.push(await putFont(id,'LXGWWenKai-subset.ttf','https://raw.githubusercontent.com/lxgw/LxgwWenKai/v1.245.1/fonts/TTF/LXGWWenKai-Regular.ttf','lxgwwenkai'));
  await restoreDeclarations(p,r.declarations);return true;
 }
 if(id==='sketchnote'){
  for(const [name,rel] of [['Kalam-Bold.ttf','kalam/Kalam-Bold.ttf'],['PatrickHand-Regular.ttf','patrickhand/PatrickHand-Regular.ttf'],['ZCOOLKuaiLe-subset.ttf','zcoolkuaile/ZCOOLKuaiLe-Regular.ttf']])r.files.push(await putFont(id,name,gf+'/ofl/'+rel,rel.split('/')[0]));
  await restoreDeclarations(p,r.declarations);return true;
 }
 return false;
}

await parallel(plan.fontPlans,async p=>{
 const r={id:p.id,status:'incomplete',files:[],declarations:[],errors:[]};
 try{
  if(await explicitFonts(p,r)){r.status='prepared-current-font-slices';}
  else if(p.id==='paper-popup'){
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
     else if(u.hostname==='fonts.gstatic.com')family=p.id==='ukiyoe'&&name==='shippori-kanji.woff2'?'shipporiminchob1':p.id==='ukiyoe'&&name==='yuji-kanji.woff2'?'yujisyuku':u.pathname.split('/')[2];
     else if(source.startsWith('https://raw.githubusercontent.com/JetBrains/JetBrainsMono/19371302b95d218af43299bce79ddbddd0bc364d/'))family='jetbrainsmono';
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

const archiveFiles=['p1.jpg','p1_mask.png','p1_bg.jpg','p1_fly.png','p1_wil.png','p2.jpg','p2_mask.png','p3.jpg','p3_mask.png','tg.jpg','news.jpg','layers.json'];
const archiveSources=[
 ['loc_ppprs00626u.tif','https://tile.loc.gov/storage-services/master/pnp/ppprs/00600/00626u.tif'],
 ['loc_ppprs00629u.tif','https://tile.loc.gov/storage-services/master/pnp/ppprs/00600/00629u.tif'],
 ['loc_ppprs00610u.tif','https://tile.loc.gov/storage-services/master/pnp/ppprs/00600/00610u.tif'],
 ['loc_cph3b18080u.tif','https://tile.loc.gov/storage-services/master/pnp/cph/3b10000/3b18000/3b18000/3b18080u.tif'],
 ['telegram_mcc061.jpg','https://upload.wikimedia.org/wikipedia/commons/7/72/Telegram_Orville_Wright_17_dec_1903.jpg']
];
const tex=path.join(demo('archive-lighttable'),'assets','tex');
report.archive={status:'missing',files:[],source:'Original LOC scans and pinned Lemo-Opuscar prep.py; see original CREDITS.'};
async function validArchive(dir){
 for(const f of archiveFiles){
  const b=await fs.readFile(path.join(dir,f));
  if(f.endsWith('.jpg')&&(b[0]!==255||b[1]!==216))throw Error('Invalid archive JPEG '+f);
  if(f.endsWith('.png')&&b.subarray(0,8).toString('hex')!=='89504e470d0a1a0a')throw Error('Invalid archive PNG '+f);
  if(f.endsWith('.json')){const v=JSON.parse(b);if(!Array.isArray(v.fly)||!Array.isArray(v.wil))throw Error('Invalid layer metadata');}
  if(!b.length)throw Error('Empty archive asset');
 }
}
let temp;
try{
 let cached=false;
 try{await validArchive(tex);const provenance=JSON.parse(await fs.readFile(path.join(tex,'cinema-provenance.json'),'utf8'));
  cached=provenance.upstreamCommit===plan.upstreamCommit&&provenance.prepBlob==='778323d96e6576ecf79928f37e62ce85b3148a31'&&provenance.outputs.length===archiveFiles.length;
  if(cached)for(const f of archiveFiles){const b=await fs.readFile(path.join(tex,f));if(provenance.outputs.find(x=>x.file===f)?.sha256!==sha(b)){cached=false;break;}}
 }catch{}
 if(!cached){
  temp=await fs.mkdtemp(path.join(os.tmpdir(),'cinema-archive-'));
  const rdir=path.join(temp,'assets','raw');await fs.mkdir(rdir,{recursive:true});
  const originals=[];
  // Download sequentially so the large master TIFFs do not accumulate in the request memo.
  for(const [file,url] of archiveSources){
   const b=await request(url,150e6);memo.delete(url);
   if(file.endsWith('.tif')&&!['49492a00','4d4d002a','49492b00','4d4d002b'].includes(b.subarray(0,4).toString('hex')))throw Error('Invalid TIFF '+file);
   if(file.endsWith('.jpg')&&(b[0]!==255||b[1]!==216))throw Error('Invalid telegram JPEG');
   await fs.writeFile(path.join(rdir,file),b);originals.push({file,url,sha256:sha(b),bytes:b.length});
  }
  const prep=path.join(root,'scripts','original-archive-prep.py'),code=await fs.readFile(prep);
  if(createHash('sha1').update('blob '+code.length+'\0').update(code).digest('hex')!=='778323d96e6576ecf79928f37e62ce85b3148a31')throw Error('Archive prep source differs from pinned upstream');
  // Python is exclusively for static publication assets, not a browser/backend dependency.
  const venv=path.join(temp,'venv');
  await exec('python3',['-m','venv',venv],{timeout:60000});
  const py=path.join(venv,'bin','python');
  await exec(py,['-m','pip','install','--disable-pip-version-check','--only-binary=:all:','numpy==2.2.6','Pillow==11.3.0','scipy==1.15.3'],{timeout:180000,maxBuffer:2e6});
  const result=await exec(py,['-I',prep,temp],{timeout:240000,maxBuffer:2e6});console.log(result.stdout);
  const out=path.join(temp,'assets','tex');await validArchive(out);const outputs=[];
  for(const f of archiveFiles){const b=await fs.readFile(path.join(out,f));await save(path.join(tex,f),b);outputs.push({file:f,sha256:sha(b),bytes:b.length});}
  await save(path.join(tex,'cinema-provenance.json'),JSON.stringify({upstreamCommit:plan.upstreamCommit,prepBlob:'778323d96e6576ecf79928f37e62ce85b3148a31',originals,outputs},null,2)+'\n');
 }
 await validArchive(tex);report.archive={status:'ready',files:archiveFiles,cached,source:report.archive.source};console.log('ORIGINAL ARCHIVE 12/12 ready'+(cached?' (verified cache)':''));
}catch(e){report.archive.error=String(e);console.error('ORIGINAL ARCHIVE incomplete '+String(e));}
finally{if(temp)await fs.rm(temp,{recursive:true,force:true});}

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
console.log('ORIGINAL RECOVERY SUMMARY '+JSON.stringify({data:report.data.filter(x=>x.status==='ready').length+'/'+report.data.length,credits:report.credits.filter(x=>x.status==='ready').length+'/'+report.credits.length,fonts:report.fonts.filter(x=>x.status.startsWith('prepared')).length+'/'+report.fonts.length,models:report.models.filter(x=>x.status==='ready').length+'/'+report.models.length,archive:report.archive?.status,remainingKnown:report.known.reduce((n,r)=>n+r.missing.length,0)}));
