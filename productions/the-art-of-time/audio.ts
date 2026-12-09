import type { ProductionAudioTrack } from '../../src/renderer/types';
import { scheduleNoiseBurst, schedulePluckNote, scheduleWarmPad } from '../../src/audio/audioEngine';
export function createAudioTrack(): ProductionAudioTrack {
 return {description:'Original mechanical tick and restrained harmonic score',schedule(ctx,dest,duration){
  const bus=ctx.createGain();bus.gain.setValueAtTime(0,0);bus.gain.linearRampToValueAtTime(.8,.4);bus.gain.setValueAtTime(.8,duration-1.2);bus.gain.linearRampToValueAtTime(0,duration);bus.connect(dest);
  for(let t=.5;t<duration-.5;t+=.5){scheduleNoiseBurst(ctx,bus,t,.035,2200,3,.035,Math.round(t*91));}
  for(const [i,t] of [0,7,16,26,37].entries()){schedulePluckNote(ctx,bus,[196,220,246.94,293.66,196][i],t+.12,1.4,.09,'sine');scheduleWarmPad(ctx,bus,[98,146.83,196,246.94],t+.15,Math.min(6,duration-t-.3),.045);}
 }};
}
