import * as THREE from 'three';
import type {Stage} from '../_shared/cinema-masters/stage';
export function geoLabel(s:Stage,p:THREE.Vector3,name:string,dx=0,dy=-24,size=24,alpha=1){
 if(alpha<=.001)return;const ndc=p.clone().project(s.camera);if(ndc.z<-1||ndc.z>1)return;
 const [x,y]=s.project(p),lx=x+dx,ly=y+dy;if(lx<90||lx>1830||ly<105||ly>805)return;
 const c=s.hud;c.save();c.globalAlpha=alpha;c.font='600 '+size+'px sans-serif';c.textAlign='center';c.textBaseline='middle';
 const w=c.measureText(name).width+26;c.fillStyle='rgba(7,18,28,.76)';c.fillRect(lx-w/2,ly-18,w,36);
 c.strokeStyle='#e8ba73';c.lineWidth=1.5;c.beginPath();c.moveTo(x,y);c.lineTo(lx,ly+18);c.stroke();c.fillStyle='#f8efd9';c.fillText(name,lx,ly);c.restore();
}
export function titles(c:CanvasRenderingContext2D,t:number,index:number,title:string,copy:string,foot:string,fade:number,copyAlpha=1){
 c.save();c.globalAlpha=1;
 const grad=c.createLinearGradient(0,720,0,1080);grad.addColorStop(0,'rgba(6,15,24,0)');grad.addColorStop(1,'#081521');c.fillStyle=grad;c.fillRect(0,720,1920,360);
 c.font='500 23px monospace';c.textAlign='left';c.fillStyle='#e8ba73';c.fillText('CINEMA GEOGRAPHIC  /  THE BOSPORUS',90,72);
 c.textAlign='right';c.fillText('0'+(index+1)+' / 07',1830,72);c.textAlign='left';
 c.globalAlpha=copyAlpha;
 c.font='600 '+(index===0||index===6?'82':'62')+'px Georgia, serif';c.fillStyle='#f4ecd8';c.fillText(title,90,926,1740);
 c.font='30px sans-serif';c.fillStyle='#d5e0e6';c.fillText(copy,92,982,1740);
 c.globalAlpha=1;
 c.font='18px sans-serif';c.fillStyle='#b9c9d1';c.fillText(foot,92,1036,1740);
 c.fillStyle='#314554';c.fillRect(90,1054,1740,3);c.fillStyle='#e8ba73';c.fillRect(90,1054,1740*t/58,3);
 if(fade>0){c.fillStyle='rgba(6,15,24,'+fade+')';c.fillRect(0,0,1920,1080);}c.restore();
}
