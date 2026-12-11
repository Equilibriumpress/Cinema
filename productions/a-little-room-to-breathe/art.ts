// Original SVG set illustrations. No imported or generated images.
// The paper and line colours are deliberately warm rather than digital black.
const ink='#73665a';
function path(d:string,fill:string='none',stroke=ink,w=1.6){return '<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>'}
function rect(x:number,y:number,w:number,h:number,fill:string,rx=0){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'" stroke="'+ink+'" stroke-width="1.5"/>'}
function oval(x:number,y:number,rx:number,ry:number,fill:string,stroke=ink){return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.3"/>'}
function seed(n:number){return()=>{n=(Math.imul(n,1664525)+1013904223)|0;return(n>>>0)/4294967296}}
function hatch(x:number,y:number,w:number,h:number,n:number){const r=seed(n);return '<g opacity=".18">'+Array.from({length:Math.floor(w/9)},(_,i)=>path('M '+(x+i*9)+' '+(y+r()*10)+' l -8 '+(h*(.4+r()*.6)),'none',ink,.8)).join('')+'</g>'}
function foliage(x:number,y:number,scale=1){let s=path('M 0 0 Q -10 -40 -5 -84','none','#78836a',2);for(let i=0;i<8;i++){const a=i%2?1:-1,dy=-12-i*9;s+=path('M -4 '+dy+' q '+(a*36)+' -27 '+(a*38)+' -4 q '+(-a*19)+' 11 '+(-a*38-4)+' 4 Z',i%2?'#aab49a':'#879875','#6d8267',.9)}return '<g transform="translate('+x+' '+y+') scale('+scale+')">'+s+'</g>'}
const paper='<rect width="720" height="1280" fill="#f3eddf"/>';
function floor(y:number,color='#d0c3aa'){let s=path('M 0 '+y+' L 720 '+(y-3)+' L 720 1280 L 0 1280 Z',color);for(let i=0;i<8;i++)s+=path('M '+(i*132-90)+' 1280 L '+(210+i*48)+' '+y,'none','#a99c87',1);for(let i=0;i<4;i++)s+=path('M 0 '+(y+22+i*i*28)+' Q 360 '+(y+18+i*i*28)+' 720 '+(y+22+i*i*28),'none','#ab9f89',.9);return s}
function tiles(y:number,h:number){let s=rect(0,y,720,h,'#e7e2d6');for(let i=1;i<10;i++)s+=path('M '+i*76+' '+y+' v '+h,'none','#b8b2a7',1);for(let i=1;i<h/65;i++)s+=path('M 0 '+(y+i*65)+' Q 360 '+(y+i*65+2)+' 720 '+(y+i*65),'none','#b8b2a7',1);return s}
function jar(x:number,y:number,h:number,fill:string){return path('M '+(x-12)+' '+y+' l 2 '+(-h+13)+' 7 -6 0 -7 8 0 0 7 6 6 2 '+(h-13)+' Z',fill)+rect(x-6,y-h-2,12,8,'#918270',2)+rect(x-8,y-h*.5,16,h*.23,'#e9dfc6',2)}
export function bathroom(){return paper+tiles(390,530)+floor(920,'#c7c7b5')+
rect(61,414,264,314,'#b7a18a',9)+rect(72,425,242,292,'#c2d0c9',5)+path('M 82 600 L 278 438 M 82 651 L 310 460','none','#e5ece0',12)+path('M 185 430 v 284','none','#a2afa5',2)+
rect(476,422,210,356,'#c0c6b6',4)+rect(491,438,180,326,'#d7dfcd',3)+path('M 581 440 v 320 M 492 590 h 178','none','#98a38f',4)+
rect(38,810,290,243,'#b9bca7',5)+rect(56,828,122,207,'#c9cbb9',3)+rect(188,828,122,207,'#c9cbb9',3)+path('M 132 850 h 27 M 205 850 h 27','none','#7d776b',3)+
path('M 22 792 Q 180 781 340 793 L 329 830 Q 183 851 38 830 Z','#f2eee3')+oval(186,798,101,17,'#d1d8ce')+path('M 178 795 v -44 q 0 -18 15 -18 q 14 0 15 13','none','#928d82',7)+
jar(55,788,70,'#d5a77c')+jar(306,789,48,'#a9b9ae')+rect(663,780,16,130,'#9b8f79',4)+path('M 615 798 Q 644 794 675 799 L 671 904 Q 644 915 615 905 Z','#c98b78')+hatch(625,820,43,70,25)}
export function courtyard(){let s=paper+path('M 0 460 Q 350 420 720 470 L 720 960 L 0 960 Z','#dfd8c8');for(let i=0;i<5;i++){const x=i*150-25,y=486+(i%2)*18;s+=path('M '+x+' '+y+' h 142 v 361 h -142 Z',i%2?'#e7d8c2':'#e0dfd0')+path('M '+(x+10)+' '+(y-10)+' l 62 -32 70 32 Z','#b78e78');for(let j=0;j<2;j++){const a=x+18+j*61;s+=rect(a,y+45,42,76,'#b3c2b9',3)+path('M '+(a+21)+' '+(y+46)+' v 74 M '+a+' '+(y+83)+' h 42','none','#8d9f94',1.8)}s+=path('M '+(x+49)+' '+(y+230)+' Q '+(x+70)+' '+(y+208)+' '+(x+91)+' '+(y+230)+' v 126 h -42 Z','#bdb3a0')}
s+=floor(929,'#d5c8b3')+path('M 0 430 Q 350 530 720 438','none','#9b8876',1.5);for(let i=0;i<16;i++){const x=20+i*45,y=430+85*Math.sin(x/720*Math.PI);s+=path('M '+x+' '+y+' l 9 23 10 -19 Z',['#c27d69','#9fae93','#c2ad75'][i%3],'none',0)}
for(let i=0;i<5;i++){let x=i*160-15;s+=oval(x+20,908,43,13,'#b9a78e')+rect(x,849,44,55,'#b99779',4)+foliage(x+21,855,.85)}return s}
export function kitchen(){return paper+tiles(390,485)+floor(952,'#c6c7b0')+
rect(19,404,251,13,'#b5a28a')+jar(51,402,63,'#b6bca5')+jar(92,402,54,'#cfb37e')+jar(132,402,69,'#b3c0b1')+oval(207,396,47,10,'#c5c6b2')+
rect(530,409,163,12,'#b5a28a')+oval(590,397,49,10,'#c0c6b6')+path('M 541 397 Q 549 420 590 421 Q 631 419 639 397 Z','#b4c0af')+
rect(2,764,190,85,'#a4a99e')+oval(94,761,77,12,'#696e68')+path('M 29 699 Q 95 688 157 699 L 144 752 Q 92 772 41 752 Z','#b6bdb5')+oval(94,699,66,14,'#d5d8ce')+path('M 27 709 q -29 -14 -24 9 q 4 9 27 5 M 159 709 q 27 -14 22 8 q -2 9 -25 6','none',ink,2.4)+
rect(511,787,209,171,'#bec1aa')+jar(538,785,96,'#adb47f')+jar(580,785,72,'#bca579')+jar(622,785,85,'#9caaa0')+foliage(678,780,.84)}
export function counter(y:number){return path('M 0 '+y+' Q 360 '+(y-13)+' 720 '+y+' L 720 '+(y+245)+' Q 360 '+(y+255)+' 0 '+(y+245)+' Z','#c3a78a')+path('M 0 '+(y+245)+' H720 V1280 H0 Z','#b1b5a0')+hatch(10,y+19,700,17,29)+path('M 202 '+(y+24)+' L 567 '+(y+18)+' L 590 '+(y+119)+' L 180 '+(y+126)+' Z','#ddc095')+path('M 187 '+(y+118)+' L 583 '+(y+111),'none','#9f896a',1.3)}
export function vegetables(x:number,y:number){let s=oval(x,y,61,17,'#c7c6ae')+path('M '+(x-61)+' '+y+' Q '+x+' '+(y+75)+' '+(x+61)+' '+y+' Z','#aeb9a3');for(let i=0;i<9;i++){const a=x-42+i*10,b=y-8+(i%3)*4;s+=path('M '+a+' '+b+' q -13 -25 2 -29 q 19 6 13 27 Z',i%2?'#849a6c':'#a7b383','#728568',.9)}return s}
export function living(){return paper+path('M 0 403 Q 350 388 720 404 L720 940 L0 940 Z','#e6e1d3','none')+floor(940,'#d1bda3')+
rect(445,422,228,320,'#ae9983',5)+rect(455,432,208,300,'#c2d3cb',2)+path('M 559 432 v300 M 455 579 h208','none','#9bafa3',6)+path('M 455 432 Q 495 550 470 750 L 440 750 L 440 425 Z','#cbb9a0')+path('M 663 432 Q 623 550 650 750 L 679 750 L 679 425 Z','#cbb9a0')+
rect(27,504,128,168,'#b8a78d',4)+rect(36,513,110,150,'#f1e7d5')+path('M 46 634 Q 93 568 136 634 L136 653 H46 Z','#9ea991','none')+
oval(609,936,55,14,'#ad9b83')+path('M 562 857 Q 609 848 656 857 L 644 933 Q 609 953 575 933 Z','#b48d75')+foliage(609,863,1.3)+
oval(345,1139,280,54,'#c9ba9e')+oval(345,1139,248,40,'#d9cdb6','#aa9b83')+hatch(126,1124,410,19,51)}
export function phone(){return '<rect x="-21" y="-87" width="42" height="95" rx="8" fill="#596c73" stroke="#514b43" stroke-width="2"/><rect x="-16" y="-78" width="32" height="75" rx="3" fill="#d2dfd8"/>'}
export const phoneBack='<rect x="-21" y="-87" width="42" height="95" rx="8" fill="#738d98" stroke="#514b43" stroke-width="2"/><circle cx="-11" cy="-74" r="4" fill="#4a5558"/>';
export const knife='<g stroke="#675f56" stroke-width="1.8" stroke-linejoin="round"><path d="M-21 -6 H15 Q22 0 15 7 H-21 Q-28 0 -21 -6Z" fill="#8a6e54"/><path d="M15 -6 L85 -1 Q76 19 45 24 L15 24Z" fill="#d3d5ca"/><path d="M19 21 Q63 19 77 5" fill="none" stroke="#f6f1e6"/></g>';
export const broom='<g stroke="#826c4f" stroke-linecap="round"><path d="M0 -155 L0 210" stroke-width="10"/><path d="M-12 202 Q0 193 12 202 L34 273 Q0 288 -34 273 Z" fill="#c6a36d" stroke-width="2"/>'+Array.from({length:11},(_,i)=>'<path d="M'+(-12+i*2.4)+' 211 Q'+(-19+i*3.8)+' 241 '+(-30+i*6)+' 275" fill="none" stroke="#9e845b" stroke-width="1.3"/>').join('')+'<path d="M-19 218 Q0 221 19 218" stroke="#ac7c60" stroke-width="6"/></g>';
