// Optional local audit; never part of deployment. Literal URLs only, not a JS parser.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),pub=path.join(root,'public');
const catalog=JSON.parse(await fs.readFile(path.join(root,'showcase/catalog.json'),'utf8'));
const patterns=[
 /<(?:script|img|link|source|video)\b[^>]*?\b(?:src|href)\s*=\s*["']([^"']+)["']/gi,
 /(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)["']([^"']+)["']/g,
 /\bfetch\(\s*["']([^"']+)["']/g,
 /url\(\s*["']?([^)"'\s]+)["']?\s*\)/g
];
const candidates=[];
for(const e of catalog.examples.filter(x=>x.demoEntryUrl)){
 const start=path.join(pub,e.demoEntryUrl),seen=new Set(),missing=new Set(),remote=new Set();
 async function scan(file){
  if(seen.has(file)||!file.startsWith(pub+path.sep))return;seen.add(file);
  let s;try{s=await fs.readFile(file,'utf8')}catch{missing.add(path.relative(pub,file));return;}
  if(!/\.(?:html?|js|mjs|css)$/i.test(file))return;
  for(const re of patterns){
   for(const match of s.matchAll(re)){
    const raw=match[1];
    if(/^(?:https?:)?\/\//i.test(raw)){remote.add(raw);continue;}
    if(/^(?:data:|blob:|#)/i.test(raw)||raw.includes('${'))continue;
    const rel=raw.split(/[?#]/)[0];
    if(!/\.(?:html?|js|mjs|css|json|gltf|glb|bin|hdr|png|jpe?g|webp|svg|woff2?|ttf|wav|mp3|mp4)$/i.test(rel))continue;
    // JS fetch relative URLs are resolved against the document, not the module.
    const from=re.source.includes('fetch')?path.dirname(start):path.dirname(file);
    const target=rel.startsWith('/')?path.join(pub,rel.slice(1)):path.resolve(from,rel);
    if(!target.startsWith(pub+path.sep))continue;
    if(/\.(?:html?|js|mjs|css)$/i.test(target))await scan(target);
    else try{const st=await fs.stat(target);if(!st.isFile()||!st.size)missing.add(path.relative(pub,target));}catch{missing.add(path.relative(pub,target));}
   }
  }
 }
 await scan(start);candidates.push({id:e.id,scanned:seen.size,missingCandidates:[...missing],remoteReferences:[...remote]});
}
console.log(JSON.stringify({scope:'Literal URL candidates only; dynamic loaders, import maps, template strings and runtime assets require manual review. False positives possible.',entries:candidates},null,2));
