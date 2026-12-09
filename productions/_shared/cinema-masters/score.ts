import type {ProductionAudioTrack} from '../../../src/renderer/types';
import {schedulePluckNote,scheduleNoiseBurst,scheduleWarmPad} from '../../../src/audio/audioEngine';
export function makeScore(description:string,beats:readonly number[],notes:readonly number[],pulse:number,frequency:number):ProductionAudioTrack{
 return {description,schedule(ctx,dest,duration){
 const gain=ctx.createGain(),comp=ctx.createDynamicsCompressor();gain.connect(comp);comp.connect(dest);gain.gain.setValueAtTime(0,0);gain.gain.linearRampToValueAtTime(.72,.5);gain.gain.setValueAtTime(.72,duration-1.3);gain.gain.linearRampToValueAtTime(0,duration);
 beats.forEach((t,i)=>{const n=notes[i%notes.length];scheduleWarmPad(ctx,gain,[n/2,n*.75,n],t+.05,Math.min(6,duration-t-.2),.045);schedulePluckNote(ctx,gain,n,t+.10,.85,.10,'sine');});
 for(let i=0;i<duration/pulse;i++){const t=i*pulse+.17;if(t>=duration-.4)break;scheduleNoiseBurst(ctx,gain,t,.045,frequency,3,.018,i+197);}
 }};
}
