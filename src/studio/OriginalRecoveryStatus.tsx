import {useEffect,useState} from 'react';
import {resolveAssetUrl} from '../renderer/math';
type Item={id?:string;path?:string;status:string;error?:string;errors?:string[]};
type Status={upstreamCommit:string;scope:string;data:Item[];credits:Item[];fonts:Item[];models:Item[];archive:Item|null;known:{id:string;missing:string[]}[]};
export function OriginalRecoveryStatus(){
 const [status,setStatus]=useState<Status|null>(null),[error,setError]=useState(''),[expanded,setExpanded]=useState(false);
 useEffect(()=>{const abort=new AbortController();fetch(resolveAssetUrl('upstream/recovery-status.json'),{signal:abort.signal,cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Recovery report HTTP '+r.status);return r.json();}).then((r:Status)=>{if(!Array.isArray(r.known)||!Array.isArray(r.fonts)||!Array.isArray(r.models)||!Array.isArray(r.data)||!Array.isArray(r.credits))throw Error('Invalid recovery report');setStatus(r);}).catch(e=>{if(!abort.signal.aborted)setError(String(e));});return()=>abort.abort();},[]);
 const missing=status?.known.filter(x=>x.missing.length)||[];
 const problems=status?[...status.fonts,...status.models,...status.data,...status.credits,...(status.archive?[status.archive]:[])].filter(x=>x.status!=='ready'&&!x.status.startsWith('prepared')):[];
 return <section className="rounded-lg border border-white/10 p-3 space-y-2 text-xs">
 <h3 className="font-semibold text-sm">Published asset recovery</h3>
 {error?<p className="text-[#E5A93B]">No verified publication report: {error}</p>:!status?<p>Loading publication report…</p>:<>
 <p className="text-[#A1A1AA]">Source {status.upstreamCommit.slice(0,8)} · static preparation only, never playback certification.</p>
 <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">{[['Data',status.data],['Credits',status.credits],['Fonts',status.fonts],['Models',status.models]].map(([label,items])=>{const a=items as Item[];return <div key={String(label)} className="rounded bg-[#09090B] p-2"><p>{String(label)}</p><p className="font-mono text-lg">{a.filter(x=>x.status==='ready'||x.status.startsWith('prepared')).length}/{a.length}</p></div>;})}<div className="rounded bg-[#09090B] p-2"><p>Archive</p><p>{status.archive?.status||'not reported'}</p></div></div>
 <button className="underline text-[#E5A93B]" onClick={()=>setExpanded(v=>!v)}>{expanded?'Hide':'Show'} unresolved assets ({missing.reduce((n,x)=>n+x.missing.length,0)} known paths; {problems.length} incomplete preparations)</button>
 {expanded&&<div className="space-y-2">{missing.map(x=><div key={x.id}><p>{x.id}</p>{x.missing.map(p=><p key={p} className="text-[#A1A1AA] break-all">{p}</p>)}</div>)}{problems.map((x,i)=><p key={i} className="text-[#E5A93B] break-words">{x.id||x.path||'Archive'}: {x.status} {x.error||x.errors?.join(' · ')}</p>)}</div>}</>}
 </section>;
}
