import type {ProductionAudioTrack} from '../../../src/renderer/types';
import {beatTime} from './timeline';
const hz=(n:number)=>440*Math.pow(2,(n-69)/12);
export function createSymphonyScore():ProductionAudioTrack{
 return {description:'Original minimalist chamber score, 120 BPM',schedule(ctx,dest,duration){
  const bus=ctx.createGain(),comp=ctx.createDynamicsCompressor();bus.gain.value=.58;comp.threshold.value=-16;comp.knee.value=16;comp.ratio.value=3;bus.connect(comp);comp.connect(dest);
  const note=(m:number,t:number,len:number,amp:number,kind:OscillatorType,cut=2400)=>{
   if(t>=duration||len<=0)return;const o=ctx.createOscillator(),f=ctx.createBiquadFilter(),g=ctx.createGain();o.type=kind;o.frequency.value=hz(m);f.type='lowpass';f.frequency.value=cut;f.Q.value=.4;o.connect(f);f.connect(g);g.connect(bus);
   const end=Math.min(duration,t+len),a=Math.min(.025,(end-t)*.25);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,amp),t+a);g.gain.exponentialRampToValueAtTime(.0001,end);o.start(t);o.stop(end);
  };
  const chords=[[50,57,62,65],[46,53,58,62],[53,60,65,69],[48,55,60,64]];
  for(let bar=0;bar<28;bar++){
   const start=bar*4,ch=chords[Math.floor(bar/2)%4],quiet=bar>=16&&bar<19,level=bar<3?.65:bar<7?.85:bar<12?1:bar<16?1.12:quiet?.32:bar<23?.72:1.12;
   note(ch[0]-12,beatTime(start),1.9,.13*level,'sine',500);
   ch.forEach((m,i)=>note(m,beatTime(start)+i*.014,1.9,.026*level,'triangle',1400));
   if(quiet)continue;
   const subdiv=bar<7?2:bar<12?3:bar<16?4:bar<23?2:4;
   for(let i=0;i<4*subdiv;i++){
    const b=start+i/subdiv,t=beatTime(b);const m=ch[(i+Math.floor(i/4))%4]+(i%5===4?12:0);
    note(m+12,t,Math.min(.27,.75/subdiv),.043*level,'triangle',3500);
    if(i%subdiv===0)note(ch[0],t,.22,.07*level,'sine',850);
    if(bar>=12&&i%2===0)note(m+24,t,.13,.017*level,'sine',5500);
   }
  }
  // Score stops at bar 28 (56s). No music bed behind the credit coda.
 }};
}
