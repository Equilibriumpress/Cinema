import type {ProductionAudioTrack} from '../../src/renderer/types';
import {schedulePluckNote,scheduleWarmPad} from '../../src/audio/audioEngine';
import {SCENARIOS,MODEL_END,crossing} from '../_shared/science/synaptic-model';
export function createAudioTrack():ProductionAudioTrack{return {description:'Original restrained score and input/threshold accents',schedule(ctx,dest,duration){
 const gain=ctx.createGain(),comp=ctx.createDynamicsCompressor();gain.connect(comp);comp.connect(dest);
 gain.gain.setValueAtTime(0,0);gain.gain.linearRampToValueAtTime(.62,.4);gain.gain.setValueAtTime(.62,duration-1.2);gain.gain.linearRampToValueAtTime(0,duration);
 for(let i=0;i<5;i++)scheduleWarmPad(ctx,gain,[110,164.81,220,293.66],i*8+.1,6.6,.045);
 SCENARIOS.forEach((s,i)=>{const at=(t:number)=>i*8+.5+t/MODEL_END*6.7;for(const e of s.events)schedulePluckNote(ctx,gain,e.input===2?220:440+e.input*110,at(e.at),.4,.09,'sine');const fire=crossing(s);if(fire!==null)schedulePluckNote(ctx,gain,783.99,at(fire),.65,.13,'triangle');});
 [32.5,34.5,36.5,38].forEach((t,i)=>schedulePluckNote(ctx,gain,[392,440,523.25,392][i],t,.6,.07,'sine'));
 }};}
