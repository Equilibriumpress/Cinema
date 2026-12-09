import catalog from '../../showcase/engine-lab.json';
export type Value=string|number|boolean;
export type Params=Record<string,Value>;
type Option={value:string;label:string};
export type Control={key:string;label:string;type:'select'|'number'|'flag';default:Value;options?:Option[];min?:number;max?:number;step?:number};
export type Engine={id:string;title:string;group:string;source:string;duration:number;controls:Control[];fixed?:Record<string,string>;width:number;height:number;fps:number;entry:string;sourceUrl:string;parentId:string;license:string};
export const engines=catalog.presets as Engine[];
export const upstreamCommit=catalog.upstreamCommit;
export function defaults(e:Engine):Params{return Object.fromEntries(e.controls.map(c=>[c.key,c.default]));}
export function normalize(e:Engine,raw:unknown):Params{
 const v=raw&&typeof raw==='object'?raw as Record<string,unknown>:{};
 return Object.fromEntries(e.controls.map(c=>{const x=v[c.key];let out=c.default;
 if(c.type==='select'&&typeof x==='string'&&c.options?.some(o=>o.value===x))out=x;
 if(c.type==='flag'&&typeof x==='boolean')out=x;
 if(c.type==='number'&&typeof x==='number'&&Number.isFinite(x))out=Math.max(c.min!,Math.min(c.max!,Math.round(x/c.step!)*c.step!));
 return [c.key,out];}));
}
export function entryFor(e:Engine,params:Params){
 const q=new URLSearchParams({...e.fixed,csStudy:'1'});
 const p=normalize(e,params);
 for(const c of e.controls){const v=p[c.key];if(c.type==='flag'){if(v)q.set(c.key,'1');}else q.set(c.key,String(v));}
 return e.entry+'?'+q.toString();
}
export interface Recipe {schemaVersion:1;upstreamCommit:string;engineId:string;params:Params;time:number;speed:number}
export function makeRecipe(e:Engine,params:Params,time:number,speed:number):Recipe{
 return {schemaVersion:1,upstreamCommit,engineId:e.id,params:normalize(e,params),time:Math.max(0,Math.min(e.duration-1/e.fps,time)),speed:[.25,.5,1,1.5,2].includes(speed)?speed:1};
}
export function parseRecipe(raw:unknown){
 if(!raw||typeof raw!=='object')throw Error('Invalid recipe.');
 const r=raw as Record<string,unknown>;
 if(r.schemaVersion!==1||r.upstreamCommit!==upstreamCommit)throw Error('Recipe version or upstream revision does not match.');
 const e=engines.find(e=>e.id===r.engineId);if(!e)throw Error('Unknown engine.');
 return {engine:e,recipe:makeRecipe(e,normalize(e,r.params),typeof r.time==='number'&&Number.isFinite(r.time)?r.time:0,typeof r.speed==='number'?r.speed:1)};
}
