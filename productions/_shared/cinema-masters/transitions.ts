export function chapterReveal(ctx:CanvasRenderingContext2D,t:number,start:number,w:number,h:number,color:string,duration=.4){
 const u=Math.max(0,Math.min(1,(t-start)/duration));if(u>=1||start===0)return;const q=u*u*(3-2*u);
 ctx.save();ctx.fillStyle=color;ctx.fillRect(0,0,w*(1-q),h);ctx.restore();
}
