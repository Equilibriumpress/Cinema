import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const {photos,terrain}=JSON.parse(await fs.readFile(path.join(root,'productions/cinematic-alps/sources.json'),'utf8'));
const dest=path.join(root,process.argv.includes('--dist')?'dist':'public','landscapes/cinematic-alps');
const jobs=photos.map(p=>({file:p.id+'.jpg',url:p.url,sha1:p.sha1,type:'jpg'}));
for(let y=terrain.minY;y<=terrain.maxY;y++)for(let x=terrain.minX;x<=terrain.maxX;x++)jobs.push({file:'terrain/'+x+'-'+y+'.png',url:terrain.url+'/'+terrain.zoom+'/'+x+'/'+y+'.png',type:'png'});
function check(b,j){if(j.type==='jpg'){if(b.length<10000||b[0]!==255||b[1]!==216||b[b.length-2]!==255||b[b.length-1]!==217)throw Error('Invalid JPEG');}else if(b.length<100||b.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||b.readUInt32BE(16)!==256||b.readUInt32BE(20)!==256)throw Error('Invalid Terrarium PNG');if(j.sha1&&createHash('sha1').update(b).digest('hex')!==j.sha1)throw Error('Source SHA-1 mismatch');}
const report=[];
for(const j of jobs){const out=path.join(dest,j.file);await fs.mkdir(path.dirname(out),{recursive:true});let b,last;
 try{const local=await fs.readFile(out);check(local,j);b=local;}catch{}
 if(!b){for(let attempt=0;attempt<2;attempt++){try{const r=await fetch(j.url,{headers:{'User-Agent':'CinemaStudio/4.1 (https://github.com/Equilibriumpress/Cinema; licensed static media)'},signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('HTTP '+r.status);const data=Buffer.from(await r.arrayBuffer());check(data,j);b=data;await fs.writeFile(out,b);break;}catch(e){last=String(e);}}}
 if(b){report.push({file:j.file,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex'),status:'ready'});console.log('READY '+j.file);}
 else{await fs.rm(out,{force:true});report.push({file:j.file,status:'missing',error:last||'unavailable'});console.error('MISSING '+j.file+': '+last);}
}
await fs.mkdir(dest,{recursive:true});await fs.writeFile(path.join(dest,'asset-status.json'),JSON.stringify({complete:report.every(r=>r.status==='ready'),files:report},null,2)+'\n');
if(report.some(r=>r.status==='missing')&&!process.argv.includes('--allow-partial'))process.exitCode=2;
