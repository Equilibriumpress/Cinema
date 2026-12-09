
/* One-time local asset preparation; never called by Pages, never needed in the browser.
 * Only explicit source and license allowlists. No upstream shell scripts are executed automatically.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const root = fileURLToPath(new URL('../', import.meta.url));
const base = path.join(root,'public/upstream');
const plan = JSON.parse(await fs.readFile(path.join(root,'showcase/asset-plan.json'),'utf8'));
const args=process.argv.slice(2);
const prepare=args.includes('--prepare');
const sourceFlag=args.indexOf('--source');
const source=sourceFlag>=0 ? path.resolve(args[sourceFlag+1] || '.') : null;
const download=args.includes('--polyhaven');
const exists=async p=>{try{return (await fs.stat(p)).isFile();}catch{return false;}};
const sha=b=>createHash('sha256').update(b).digest('hex');
const core=path.join(base,'core/assets/polyhaven');
const demo=id=>path.join(base,'demos',id);
const report=[];
async function copy(src,dest,lic) {
  if(!await exists(src)) return false;
  const bytes=await fs.readFile(src);
  if(!bytes.length) throw Error('Empty asset: '+src);
  await fs.mkdir(path.dirname(dest),{recursive:true});
  await fs.writeFile(dest,bytes);
  report.push({path:path.relative(root,dest),sha256:sha(bytes),license:lic,source:src});
  return true;
}
async function downloadFile(url,dest) {
  const u=new URL(url);
  if(u.protocol!=='https:' || !['dl.polyhaven.org','cdn.polyhaven.com','polyhaven.com','api.polyhaven.com'].includes(u.hostname)) throw Error('Unexpected Poly Haven host: '+u.hostname);
  const r=await fetch(u,{redirect:'error',signal:AbortSignal.timeout(120000)});
  if(!r.ok)throw Error('HTTP '+r.status+' '+url);
  const bytes=Buffer.from(await r.arrayBuffer());
  if(!bytes.length || /text\/html/i.test(r.headers.get('content-type')||''))throw Error('Invalid asset: '+url);
  await fs.mkdir(path.dirname(dest),{recursive:true});await fs.writeFile(dest,bytes);
  report.push({path:path.relative(root,dest),sha256:sha(bytes),license:'CC0-1.0',source:url});
}
async function model(slug) {
  const r=await fetch('https://api.polyhaven.com/files/'+slug,{signal:AbortSignal.timeout(30000)});
  if(!r.ok)throw Error('Poly Haven metadata '+r.status+' '+slug);
  const g=(await r.json()).gltf?.['1k']?.gltf;
  if(!g?.url)throw Error('Missing 1k glTF '+slug);
  for(const [rel,asset] of [[slug+'.gltf',g],...Object.entries(g.include||{})]) {
    const dest=path.resolve(demo('paper-popup'),'assets',slug,rel);
    if(!dest.startsWith(path.resolve(demo('paper-popup'),'assets',slug)+path.sep))throw Error('Unsafe model path');
    if(!await exists(dest))await downloadFile(asset.url,dest);
  }
}
async function hdri(slug) {
  const dest=path.join(core,slug+'_2k.hdr');
  if(!await exists(dest)) {
    const r=await fetch('https://api.polyhaven.com/files/'+slug,{signal:AbortSignal.timeout(30000)});
    if(!r.ok)throw Error('Poly Haven metadata '+r.status+' '+slug);
    const url=(await r.json()).hdri?.['2k']?.hdr?.url;
    if(!url)throw Error('Missing 2k HDR '+slug);
    await downloadFile(url,dest);
  }
  if(slug==='lythwood_lounge')await copy(dest,path.join(demo('paper-popup'),'assets',slug+'_2k.hdr'),'CC0-1.0');
}
if(prepare && source){
  const revision=execFileSync('git',['-C',source,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
  if(revision!==plan.upstreamCommit)throw Error('Expected upstream '+plan.upstreamCommit+', received '+revision);
  for(const id of ['paper-popup','archive-lighttable','bauhaus-shapes','lowpoly-island']){
    for(const rel of plan.required[id]||[]){
      if(rel.startsWith('@core/')|| (id==='paper-popup' && !rel.startsWith('fonts/')))continue;
      if(id==='bauhaus-shapes'&&rel.endsWith('Jost-VF.ttf'))continue;
      await copy(path.join(source,'styles',id,'demo',rel),path.join(demo(id),rel),rel.startsWith('fonts/')?'OFL-1.1':'Public domain archive source / original prepared plate; see upstream CREDITS');
    }
    // Restore the upstream font declarations only once every explicitly required font exists.
    const fonts=(plan.required[id]||[]).filter(x=>x.startsWith('fonts/'));
    if(id!=='archive-lighttable' && fonts.length && (await Promise.all(fonts.map(f=>exists(path.join(demo(id),f))))).every(Boolean)){
      if(id==='paper-popup')await copy(path.join(source,'styles',id,'demo/fonts.css'),path.join(demo(id),'fonts.css'),'MIT; font declarations');
      if(id==='lowpoly-island')await copy(path.join(source,'styles',id,'demo/fonts/fonts.css'),path.join(demo(id),'fonts/fonts.css'),'MIT; font declarations');
      if(id==='bauhaus-shapes'){
        const file=path.join(demo(id),'index.html');
        let html=await fs.readFile(file,'utf8');
        if(!html.includes('NotoSansSC-VF-sub.woff2')){html=html.replace('<style>','<style>\n  @font-face{font-family:"BH Hei";src:url(fonts/NotoSansSC-VF-sub.woff2) format("woff2");font-weight:100 900}');await fs.writeFile(file,html);}
      }
    }
  }
  for(const id of ['photo_studio_loft_hall','lythwood_lounge']) {
    await copy(path.join(source,'core/assets/polyhaven',id+'_2k.hdr'),path.join(core,id+'_2k.hdr'),'CC0-1.0');
  }
  for(const slug of ['alarm_clock_01','potted_plant_04']){
    const dir=path.join(source,'styles/paper-popup/demo/assets',slug);
    const walk=async (d)=>{for(const entry of await fs.readdir(d,{withFileTypes:true}).catch(()=>[])){
      const p=path.join(d,entry.name);if(entry.isDirectory())await walk(p);
      else if(/\.(gltf|bin|jpg|jpeg|png|webp)$/i.test(entry.name))await copy(p,path.join(demo('paper-popup'),'assets',slug,path.relative(dir,p)),'CC0-1.0');
    }};await walk(dir);
  }
  await copy(path.join(core,'lythwood_lounge_2k.hdr'),path.join(demo('paper-popup'),'assets/lythwood_lounge_2k.hdr'),'CC0-1.0');
}
if(prepare && download){
  for(const slug of ['photo_studio_loft_hall','lythwood_lounge'])await hdri(slug);
  for(const slug of ['alarm_clock_01','potted_plant_04'])await model(slug);
}
const catalog=JSON.parse(await fs.readFile(path.join(root,'showcase/catalog.json'),'utf8'));
const results=[];
for(const e of catalog.examples.filter(x=>x.demoEntryUrl)){
  const entry=path.join(root,'public',e.demoEntryUrl);
  const missing=[];
  if(!await exists(entry))missing.push(e.demoEntryUrl);
  for(const item of plan.required[e.id]||[]){
    const p=item.startsWith('@core/')?path.join(core,item.slice(6)):path.join(demo(e.id),item);
    if(!await exists(p))missing.push(item);
  }
  results.push({id:e.id,entryPresent:await exists(entry),knownMissing:missing,staticAudit:plan.required[e.id]?'partial-known-paths':'entry-only',preview:'unverified',mp4:'unverified'});
}
if(report.length){
  const file=path.join(root,'showcase/prepared-assets.json');
  let previous=[];try{previous=JSON.parse(await fs.readFile(file,'utf8'));}catch{}
  const merged=new Map([...previous,...report].map(x=>[x.path,x]));
  await fs.writeFile(file,JSON.stringify([...merged.values()],null,2)+'\n');
}
console.log(JSON.stringify({upstream:plan.upstreamCommit,entries:results.length,prepared:report.length,results},null,2));
if(results.some(r=>r.knownMissing.length))process.exitCode=2;
