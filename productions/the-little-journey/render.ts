import {createAnimeRenderer} from '../_shared/animestudio/adapter';
import {cast,sceneDoc,FLOOR} from '../_shared/animestudio/sheet';
import {ACTIONS,DURATION} from './scenes';

// Original drawn background in the scene's native coordinates. Character
// silhouettes and movement come exclusively from animeStudio's own rig/kit.
const sky='<rect x="-500" y="-400" width="2700" height="1600" fill="#dcebe5"/><circle cx="1420" cy="128" r="52" fill="#f3d9a1"/><path d="M-500 420 Q120 180 480 380 T1200 360 T2200 390 V850 H-500Z" fill="#aec9b4"/><path d="M-500 510 Q60 300 500 450 T1240 460 T2200 410 V900 H-500Z" fill="#8fb49b"/>';
const ground='<rect x="-500" y="540" width="2700" height="600" fill="#b5c8a4"/><path d="M-500 595 Q530 570 2200 588 V800 H-500Z" fill="#e1cfaa"/><path d="M-500 595 Q530 570 2200 588" fill="none" stroke="#ac9874" stroke-width="2"/>';
const tree=(x:number,y:number,s:number)=>'<g transform="translate('+x+' '+y+') scale('+s+')"><path d="M-13 0 L-8 -185 L8 -185 L13 0Z" fill="#806b50"/><ellipse cx="-24" cy="-206" rx="70" ry="91" fill="#6d9b80"/><ellipse cx="35" cy="-202" rx="66" ry="84" fill="#83af8b"/><ellipse cx="1" cy="-249" rx="62" ry="68" fill="#96bd99"/></g>';
const scenery=tree(75,560,1.05)+tree(1510,556,1.2)+tree(-220,550,.85)+'<g fill="#e9e2b9"><circle cx="280" cy="563" r="5"/><circle cx="298" cy="555" r="4"/><circle cx="1180" cy="552" r="6"/><circle cx="1200" cy="560" r="4"/></g>';
const sign='<g transform="translate(1080 590)"><rect x="-8" y="-290" width="16" height="290" rx="4" fill="#806b50"/><path d="M-120 -265 H65 L105 -241 L65 -217 H-120Z" fill="#356d62" stroke="#294d47" stroke-width="3"/><text x="-93" y="-234" fill="#fff5df" font-family="sans-serif" font-size="24" font-weight="700">LAKE</text><path d="M120 -205 H-65 L-105 -181 L-65 -157 H120Z" fill="#f4ead3" stroke="#806b50" stroke-width="3"/><text x="-55" y="-173" fill="#524739" font-family="sans-serif" font-size="22" font-weight="700">STATION</text></g>';
function buildJourney(){
 const characters=cast('ana','ben');
 for(const a of ACTIONS){if(a.action==='play'&&!characters[a.actor]?.clips?.[a.clip])throw Error('Missing stock animeStudio clip '+a.clip);}
 const doc=sceneDoc(DURATION,{
  characters:{ana:'ana',ben:'ben'},
  actors:[{id:'ana',character:'ana',x:105,y:FLOOR,scale:.9,z:2},{id:'ben',character:'ben',x:955,y:FLOOR,scale:.9,z:3}],
  layers:[{id:'sky',art:sky,z:-100},{id:'scenery',art:scenery,z:-80},{id:'ground',art:ground,z:-60},{id:'sign',art:sign,z:-50}],
  camera:{x:640,y:360,zoom:1},
  script:ACTIONS
 });
 return {doc,characters};
}
export const createRenderer=()=>createAnimeRenderer(buildJourney);
