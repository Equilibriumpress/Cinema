import {schedulePluckNote,scheduleNoiseBurst} from '../../src/audio/audioEngine';
import type {ProductionAudioTrack} from '../../src/renderer/types';
export function createAudioTrack():ProductionAudioTrack{return {description:'Original 120 BPM geometric score',schedule(ctx,dest,duration){
 const gain=ctx.createGain();gain.connect(dest);gain.gain.setValueAtTime(.65,0);gain.gain.setValueAtTime(.65,duration-.5);gain.gain.linearRampToValueAtTime(0,duration);
 const notes=[220,261.63,293.66,329.63];
 for(let i=0;i<duration*2;i++){const t=i*.5;if(t>=duration-.2)break;const phrase=Math.min(3,Math.floor(t/6));schedulePluckNote(ctx,gain,notes[(i+phrase)%4],t,.22,i%4===0?.17:.09,'sine');scheduleNoiseBurst(ctx,gain,t,.035,3500,3,.035,100+i);if(phrase===1&&t+.25<duration-.2)schedulePluckNote(ctx,gain,440,t+.25,.13,.06,'sine');}
 }};}
