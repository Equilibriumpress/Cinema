export const BPM=120;
export const BEAT=60/BPM;
export const FPS=30;
export const DURATION=60;
// Quantize musical subdivisions to output frames; same clock for picture and score.
export const beatTime=(beat:number)=>Math.round(beat*BEAT*FPS)/FPS;
export type Shot={start:number;end:number;asset:string;offset:number;rate:number;mode?:'split'|'grid'|'credits';zoom?:number;title?:string};
export function shot(start:number,end:number,asset:string,offset=0,rate=1,extra:Partial<Shot>={}):Shot{return {start:beatTime(start),end:beatTime(end),asset,offset,rate,...extra};}
