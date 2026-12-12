import {useEffect,useState} from 'react';
import {resolveAssetUrl} from '../renderer/math';
import type {ProductionEntry} from '../renderer/types';

type Report={state:'checking'|'blocked'|'review'|'prepared';message:string;urls:string[]};
type Row={status?:string;id?:string;file?:string};
type Receipt={complete?:boolean;assets?:Row[];files?:Row[];maps?:Row[];photos?:Row[];patches?:Row[];details?:Row[];route?:Row;buildings?:Row};
export function preparationFolders(entry:ProductionEntry):string[]{
 const folders=new Set<string>();
 for(const a of entry.manifest.assets||[]){
  const match=a.path.match(/^(city-symphony|landscapes|geographic)\/([^/]+)\//);
  if(match)folders.add(match[1]+'/'+match[2]);
 }
 return [...folders];
}
export function useProductionAssetReports(entries:ProductionEntry[]){
 const [reports,setReports]=useState<Record<string,Report>>({});
 useEffect(()=>{
  const ctrl=new AbortController();
  const jobs=entries.map(e=>({id:e.manifest.id,folders:preparationFolders(e)})).filter(e=>e.folders.length);
  const initial:Record<string,Report>={};
  for(const j of jobs)initial[j.id]={state:'checking',message:'Checking published source preparation…',urls:j.folders.map(f=>resolveAssetUrl(f+'/asset-status.json'))};
  setReports(initial);
  const shared=new Map<string,Promise<Receipt>>();
  const read=(folder:string)=>{
   let job=shared.get(folder);
   if(!job){job=fetch(resolveAssetUrl(folder+'/asset-status.json'),{signal:ctrl.signal,cache:'no-cache'}).then(async r=>{if(!r.ok||/text\/html/i.test(r.headers.get('content-type')||''))throw Error('Report unavailable');return await r.json() as Receipt;});shared.set(folder,job);}
   return job;
  };
  void Promise.all(jobs.map(async j=>{
   let blocked=false,review=false;const messages:string[]=[];
   await Promise.all(j.folders.map(async f=>{
    const strict=f.startsWith('city-symphony/')||f.startsWith('landscapes/');
    try{
     const r=await read(f);
     const required=strict?(r.assets||r.files||[]):[...(r.maps||[]),...(r.photos||[])];
     const missing=required.filter(x=>x.status!=='ready');
     const optional=[...(r.patches||[]),...(r.details||[]),...(r.route?[r.route]:[]),...(r.buildings?[r.buildings]:[])].filter(x=>x.status==='missing');
     if((strict&&!required.length)||missing.length||r.complete===false){if(strict)blocked=true;else review=true;messages.push(f+': '+(missing.map(x=>x.id||x.file||'unknown').join(', ')||'incomplete preparation'));}
     if(optional.length){review=true;messages.push(f+': supplemental sources missing');}
    }catch{if(strict)blocked=true;else review=true;messages.push(f+': preparation report unavailable');}
   }));
   if(!ctrl.signal.aborted)setReports(old=>({...old,[j.id]:{state:blocked?'blocked':review?'review':'prepared',message:messages.length?(blocked?'Draft · ':'Source review · ')+messages.join(' | '):'Sources reported prepared · playback and export unverified',urls:initial[j.id].urls}}));
  }));
  return()=>ctrl.abort();
 },[entries]);
 return reports;
}
