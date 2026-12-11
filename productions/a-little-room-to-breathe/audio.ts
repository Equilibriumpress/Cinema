import type {ProductionAudioTrack} from '../../src/renderer/types';
import {schedulePluckNote,scheduleNoiseBurst,scheduleWarmPad} from '../../src/audio/audioEngine';
export function createAudioTrack():ProductionAudioTrack{return {description:'Original soft piano-like notes, room tone and gentle board taps.',schedule(ctx,dest,duration){
 const g=ctx.createGain();g.gain.setValueAtTime(0,0);g.gain.linearRampToValueAtTime(.65,.5);g.gain.setValueAtTime(.65,duration-1.2);g.gain.linearRampToValueAtTime(0,duration);g.connect(dest);
 scheduleWarmPad(ctx,g,[130.81,196,261.63],0,11.8,.025);scheduleWarmPad(ctx,g,[146.83,220,293.66],12,15.5,.025);
 [1,3.4,6.4,8.7,11,13,16,19,22,25].forEach((t,i)=>schedulePluckNote(ctx,g,[261.63,329.63,392,293.66,349.23][i%5],t,1.2,.06,'sine'));
 [14.5,15.8,17.1,18.4].forEach((t,i)=>scheduleNoiseBurst(ctx,g,t,.10,1150,1.8,.046,541+i));
 [20.9,22.0,23.1,24.2,25.3].forEach((t,i)=>scheduleNoiseBurst(ctx,g,t,.42,620,1.1,.023,651+i));
}}}
