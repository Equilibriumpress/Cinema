import type {ProductionRenderer,RenderContext} from '../../src/renderer/types';
import {createAnimeRenderer} from '../_shared/animestudio/adapter';
import {paperTexture} from '../_shared/storybook/engine';
import {createFilm} from './film';
import {shots} from './scenes';
export function createRenderer():ProductionRenderer{
 let renderers:ProductionRenderer[]=[],ready:Promise<void>[]=[];
 let grain:HTMLCanvasElement|null=null,disposed=false,request=0;
 const ensure=(i:number,ctx:RenderContext)=>ready[i]??(ready[i]=Promise.resolve(renderers[i].initialize(ctx)));
 return {adapterId:'canvas2d',async initialize(ctx){disposed=false;renderers=createFilm().map(createAnimeRenderer);ready=[];grain=paperTexture();await ensure(0,ctx)},
 async renderFrame(time,ctx){const token=++request;if(disposed)return;const t=Math.max(0,Math.min(27.999,time));let i=shots.findIndex(s=>t>=s.start&&t<s.end);if(i<0)i=shots.length-1;await ensure(i,ctx);if(disposed||token!==request)return;await renderers[i].renderFrame(t-shots[i].start,ctx);if(disposed||token!==request)return;
 const c=ctx.ctx2d||ctx.canvas.getContext('2d');if(!c)return;
 c.save();c.setTransform(1,0,0,1,0,0);const s=Math.min(ctx.width/720,ctx.height/1280);c.translate((ctx.width-720*s)/2,(ctx.height-1280*s)/2);c.scale(s,s);
 // Quiet editorial field above the acting, fading into the drawn environment.
 const fade=c.createLinearGradient(0,315,0,406);fade.addColorStop(0,'#f3eddf');fade.addColorStop(1,'rgba(243,237,223,0)');c.fillStyle='#f3eddf';c.fillRect(0,0,720,315);c.fillStyle=fade;c.fillRect(0,315,720,91);
 c.fillStyle='#554a40';c.font='30px Georgia';c.textAlign='center';c.textBaseline='middle';shots[i].caption.forEach((v,j)=>c.fillText(v,360,196+j*42,620));
 if(grain){c.globalAlpha=.72;c.drawImage(grain,0,0,720,1280);}
 c.restore();},
 resize(w,h){for(const r of renderers)r.resize(w,h)},dispose(){disposed=true;request++;for(const r of renderers)r.dispose();renderers=[];ready=[];grain=null},getDiagnostics(){return ['animeStudio v0.6.2 film register · four native SVG scenes · original illustrated sets'];}};
}
