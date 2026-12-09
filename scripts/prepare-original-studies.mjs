import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const c=JSON.parse(await fs.readFile(path.join(root,'showcase/studies.json'),'utf8'));
const dest=path.join(root,process.argv.includes('--dist')?'dist':'public');
const results=new Array(c.stills.length);let next=0;
function valid(b,s){return b.length===s.bytes&&createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')===s.sha;}
async function worker(){for(;;){const i=next++;if(i>=c.stills.length)return;const s=c.stills[i],out=path.join(dest,s.path);
 await fs.mkdir(path.dirname(out),{recursive:true});let b,last;
 try{const local=await fs.readFile(out);if(valid(local,s))b=local;}catch{}
 if(!b){for(let j=0;j<2;j++){try{const url='https://raw.githubusercontent.com/lemomo-ai/lemo-opuscar/'+c.upstreamCommit+'/'+s.sourcePath;
 const r=await fetch(url,{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('HTTP '+r.status);const data=Buffer.from(await r.arrayBuffer());if(!valid(data,s))throw Error('Pinned Git blob identity mismatch');await fs.writeFile(out,data);b=data;break;}catch(e){last=String(e);}}}
 if(b){results[i]={id:s.id,status:'ready',sha:s.sha,bytes:b.length};console.log('STUDY READY '+s.id);}
 else{await fs.rm(out,{force:true});results[i]={id:s.id,status:'missing',error:last||'unavailable'};console.error('STUDY MISSING '+s.id+': '+last);}
}}
await Promise.all(Array.from({length:4},worker));
const dir=path.join(dest,'upstream/studies');await fs.mkdir(dir,{recursive:true});await fs.writeFile(path.join(dir,'asset-status.json'),JSON.stringify({commit:c.upstreamCommit,complete:results.every(r=>r.status==='ready'),files:results},null,2)+'\n');
console.log('Original study frames: '+results.filter(r=>r.status==='ready').length+'/'+results.length+' ready');
if(results.some(r=>r.status==='missing')&&!process.argv.includes('--allow-partial'))process.exitCode=2;
