import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const {photos,terrain}=JSON.parse(await fs.readFile(path.join(root,'productions/cinematic-alps/sources.json'),'utf8'));
const dest=path.join(root,process.argv.includes('--dist')?'dist':'public','landscapes/cinematic-alps');
const jobs=photos.map(p=>({file:p.id+'.jpg',type:'jpg',candidates:[{url:p.url,width:p.width,height:p.height,sha1:p.sha1},...(p.alternatives||[])]}));
for(let y=terrain.minY;y<=terrain.maxY;y++)for(let x=terrain.minX;x<=terrain.maxX;x++)jobs.push({file:'terrain/'+x+'-'+y+'.png',type:'png',candidates:[{url:terrain.url+'/'+terrain.zoom+'/'+x+'/'+y+'.png'}]});
// JPEG EOI is permitted to precede trailing metadata/padding. Validate the frame
// header, expected dimensions, scan marker and EOI; do not require EOI at EOF.
function jpegDimensions(b){
 if(b.length<10000||b[0]!==255||b[1]!==216)throw Error('JPEG SOI missing or file too small ('+b.length+' bytes)');
 const frames=new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
 let i=2,dim=null;
 while(i+3<b.length){
  if(b[i++]!==255)throw Error('Invalid JPEG marker before scan');
  while(i<b.length&&b[i]===255)i++;
  const marker=b[i++];
  if(marker===0xd9)break;
  if(marker===0x01||(marker>=0xd0&&marker<=0xd7))continue;
  if(i+2>b.length)throw Error('Truncated JPEG segment');
  const len=b.readUInt16BE(i);
  if(len<2||i+len>b.length)throw Error('Invalid JPEG segment length');
  if(frames.has(marker)){if(len<8)throw Error('Invalid JPEG frame header');dim=[b.readUInt16BE(i+5),b.readUInt16BE(i+3)];}
  if(marker===0xda){const end=b.lastIndexOf(Buffer.from([0xff,0xd9]));if(end<i+len)throw Error('JPEG EOI missing after scan');if(!dim)throw Error('JPEG frame dimensions missing');return dim;}
  i+=len;
 }
 throw Error('JPEG scan missing');
}
function check(b,j,c){
 if(j.type==='jpg'){const [w,h]=jpegDimensions(b);if(w!==c.width||h!==c.height)throw Error('JPEG dimensions '+w+'x'+h+'; expected '+c.width+'x'+c.height);}
 else if(b.length<100||b.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||b.readUInt32BE(16)!==256||b.readUInt32BE(20)!==256)throw Error('Invalid Terrarium PNG');
 if(c.sha1&&createHash('sha1').update(b).digest('hex')!==c.sha1)throw Error('Source SHA-1 mismatch');
}
const report=[];
for(const j of jobs){
 const out=path.join(dest,j.file);await fs.mkdir(path.dirname(out),{recursive:true});let b,selected,last;const errors=[];
 try{const local=await fs.readFile(out);for(const candidate of j.candidates){try{check(local,j,candidate);b=local;selected=candidate;break;}catch{}}}catch{}
 if(!b){for(const candidate of j.candidates){for(let attempt=0;attempt<2;attempt++){try{
   const r=await fetch(candidate.url,{headers:{'User-Agent':'CinemaStudio/4.1 (https://github.com/Equilibriumpress/Cinema; licensed static media)'},signal:AbortSignal.timeout(15000)});
   if(!r.ok)throw Error('HTTP '+r.status);const data=Buffer.from(await r.arrayBuffer());check(data,j,candidate);b=data;selected=candidate;await fs.writeFile(out,b);break;
  }catch(e){last=String(e);errors.push(candidate.url+': '+last);console.warn('Asset candidate rejected '+j.file+': '+last);}}
  if(b)break;
 }}
 if(b){report.push({file:j.file,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex'),status:'ready',source:selected.url,...(j.type==='jpg'?{width:selected.width,height:selected.height}:{}),errors});console.log('READY '+j.file+' ('+b.length+' bytes; '+selected.url+')');}
 else{await fs.rm(out,{force:true});report.push({file:j.file,status:'missing',error:last||'unavailable',errors});console.error('MISSING '+j.file+': '+last);}
}
await fs.mkdir(dest,{recursive:true});await fs.writeFile(path.join(dest,'asset-status.json'),JSON.stringify({complete:report.every(r=>r.status==='ready'),files:report},null,2)+'\n');
console.log('Landscape media: '+report.filter(r=>r.status==='ready').length+'/'+report.length+' ready');
if(report.some(r=>r.status==='missing')&&!process.argv.includes('--allow-partial'))process.exitCode=2;
