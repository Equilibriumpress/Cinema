import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=async p=>JSON.parse(await fs.readFile(path.join(root,p),'utf8'));
const catalog=await read('showcase/catalog.json'), plan=await read('showcase/asset-plan.json'), previous=await read('showcase/compatibility.json');
const families=new Map(previous.entries.map(e=>[e.id,e.family]));
const present=async p=>{try{const s=await fs.stat(path.join(root,p));return s.isFile()&&s.size>0;}catch{return false;}};
const entries=[];
for(const e of catalog.examples){
 const knownMissing=[];
 for(const a of plan.required[e.id]||[]){
  const p=a.startsWith('@core/')?'public/upstream/core/assets/polyhaven/'+a.slice(6):'public/upstream/demos/'+e.id+'/'+a;
  if(!await present(p))knownMissing.push(a);
 }
 const entryPresent=Boolean(e.demoEntryUrl&&await present('public/'+e.demoEntryUrl));
 const staticAudit=e.status==='licensing-restricted'?'excluded':!entryPresent?'missing-entry':knownMissing.length?'known-assets-missing':plan.required[e.id]?.length?'known-paths-present':'entry-only';
 entries.push({id:e.id,family:families.get(e.id)||'Unclassified',entryPresent,knownMissing,staticAudit,preview:'unverified',seeking:'unverified',capture:'unverified',mp4:'unverified'});
}
const report={schemaVersion:'1.0',upstreamCommit:plan.upstreamCommit,inspectedCommit:null,scope:previous.scope,entries};
if(process.argv.includes('--write'))await fs.writeFile(path.join(root,'showcase/compatibility.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
if(entries.some(e=>['missing-entry','known-assets-missing'].includes(e.staticAudit)))process.exitCode=2;
