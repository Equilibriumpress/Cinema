import type {ProductionAudioTrack} from '../../src/renderer/types';
import {schedulePluckNote,scheduleNoiseBurst,scheduleWarmPad} from '../../src/audio/audioEngine';
export function createAudioTrack():ProductionAudioTrack{return {description:'Original editorial score',schedule(ctx,dest,duration){
 const bus=ctx.createGain();bus.gain.setValueAtTime(0,0);bus.gain.linearRampToValueAtTime(.8,.4);bus.gain.setValueAtTime(.8,duration-1.3);bus.gain.linearRampToValueAtTime(0,duration);bus.connect(dest);
 const beats=[
  0,
  8,
  19,
  30,
  40
];
 for(let i=0;i<beats.length;i++){const t=beats[i];scheduleWarmPad(ctx,bus,[110,164.81,220,329.63],t+.05,Math.min(6,duration-t-.2),.04);schedulePluckNote(ctx,bus,[220,261.63,293.66,329.63,220][i],t+.1,.75,.10,'sine');}
 for(let i=0;i<duration*2;i++){const t=i*.5+.15;if(t>duration-.3)break;scheduleNoiseBurst(ctx,bus,t,.035,1700,3,.018,i+100);}
}};}
