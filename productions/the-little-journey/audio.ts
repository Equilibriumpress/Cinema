import type {ProductionAudioTrack} from '../../src/renderer/types';
import {schedulePluckNote,scheduleNoiseBurst,scheduleWarmPad} from '../../src/audio/audioEngine';
import {WALKS} from './scenes';
export function createAudioTrack():ProductionAudioTrack{return {description:'Original acoustic-style motif, light atmosphere and gesture/footstep cues',schedule(ctx,dest,duration){
 const master=ctx.createGain(),comp=ctx.createDynamicsCompressor();master.connect(comp);comp.connect(dest);
 master.gain.setValueAtTime(0,0);master.gain.linearRampToValueAtTime(.68,.4);master.gain.setValueAtTime(.68,duration-1.2);master.gain.linearRampToValueAtTime(0,duration);
 // Gentle original score, with a short question and answering motif.
 const phrases=[{t:.1,ch:[130.81,196,261.63]},{t:6,ch:[146.83,220,293.66]},{t:12,ch:[110,164.81,220]},{t:18.5,ch:[130.81,196,329.63]},{t:24,ch:[130.81,196,261.63]}];
 for(const p of phrases)scheduleWarmPad(ctx,master,p.ch,p.t,Math.min(5.5,duration-p.t-.1),.065);
 const motif=[{t:.4,n:392},{t:1.2,n:440},{t:2,n:523.25},{t:4.7,n:659.25},{t:7.45,n:523.25},{t:9.4,n:440},{t:10.15,n:392},{t:14.4,n:523.25},{t:15.15,n:659.25},{t:16.5,n:783.99},{t:18.7,n:659.25},{t:19.4,n:523.25},{t:21.8,n:392},{t:22.55,n:440},{t:23.3,n:523.25},{t:24.05,n:659.25},{t:26.8,n:523.25},{t:27.55,n:659.25},{t:28.3,n:523.25}];
 for(const p of motif)schedulePluckNote(ctx,master,p.n,p.t,.48,.12,'triangle');
 let seed=410;for(const w of WALKS)for(let t=w.start+.18;t<w.end-.05;t+=w.cadence)scheduleNoiseBurst(ctx,master,t,.065,250,1.2,.09,seed++);
 for(const t of [4.7,7.45,14.4,17.1,18.7,19.1])scheduleNoiseBurst(ctx,master,t,.085,1800,1.8,.025,seed++);
 for(let t=.5;t<duration-2;t+=3.8)scheduleNoiseBurst(ctx,master,t,2.4,850,.7,.009,seed++);
 }};}
