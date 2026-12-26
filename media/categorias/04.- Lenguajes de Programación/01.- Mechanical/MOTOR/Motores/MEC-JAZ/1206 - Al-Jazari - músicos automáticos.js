(()=>{
"use strict";
const $=s=>document.querySelector(s),id=s=>document.getElementById(s),many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join(''),svg=$('svg');
const pieces=[
['Depósito','El agua entra por abajo. La línea indica el nivel del estanque. El borde está un poco más bajo para que el agua rebalse.',0,196],
['Cubeta','El rebalse llena la vasija. Al completarse, se cierra la toma y la vasija se inclina para dosificar el agua.',163,202],
['Rueda','El agua mueve las paletas y queda en la sentina. Al terminar, pulsa Achicar para vaciarla antes de repetir.',340,245],
['Eje con clavijas','Cada saliente levanta una varilla. La distancia angular entre dos clavijas fija el intervalo entre golpes.',470,210],
['Percusión','Las varillas levantan los brazos de dos figuras. Al caer las baquetas, cada tambor responde con un timbre diferente.',115,50],
['Arpa y flauta','Las cuerdas cortas dan notas agudas. Abrir orificios acorta la columna de aire. La digitación es didáctica. El barco usaba un silbato.',345,48]
];
id('parts').innerHTML=pieces.map(([a,b],i)=>`<button data-p="${i}"><i>0${i+1}</i><span><b>${a}</b> · ${b}</span></button>`).join('');
function fit(){const a=$('aside');if(!a.clientHeight)return;for(let n=19;n>=11;n-=.5){a.style.fontSize=n+'px';if(a.scrollHeight<=a.clientHeight+1)break}}
onresize=fit;fit();id('notes').onclick=()=>{$('aside').classList.add('open');fit()};id('closeNotes').onclick=()=>$('aside').classList.remove('open');
const gold='#ffd486',brass='#bc763c',ink='#281c25',aqua='#71f2ff';
const path=(d,c,s='none',w=1)=>`<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`,
line=(x,y,u,v,c,w)=>path(`M${x} ${y}L${u} ${v}`,'none',c,w),
dot=(x,y,r,c,s='none',w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${s}" stroke-width="${w}"/>`,
rect=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}"/>`,
grad=(k,...colors)=>`<linearGradient id="${k}" x2="0" y2="1">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
function person(x,y,c,k){
return `<g transform="translate(${x} ${y})">`+
dot(0,-69,29,'#df973c45',gold)+path('M-39 0 Q-49 -15 -27 -23 L-22 -48 Q-13 -60 14 -53 L31 -21 Q52 -9 37 0Z',c,ink,2)+
path('M-25 -24 Q0 -4 26 -24 M-12 -52 L0 -29 L12 -52 M-35 -6 H35','none',gold,3)+
dot(0,-68,16,'#e7a473',ink,2)+path('M-16 -66 Q-27 -88 0 -92 Q24 -90 17 -71 Q-4 -83 -16 -66','#f3dca6',ink,2)+path('M-17 -77 Q0 -76 11 -88','none','#a76233',3)+dot(0,-84,4,c,gold)+dot(5,-68,1.8,ink)+path('M1 -60 l7 -1','none',ink,1.4)+
(k<2?`<g transform="translate(37 -9)">${path('M-21 -10 H21 L14 10 H-14Z',brass,gold,2)}${many(4,i=>line(-17+i*9,-10,-10+i*7,9,ink,2))}<ellipse cy="-10" rx="22" ry="6" fill="#ffe3ac" stroke="${ink}"/></g>`:k===2?path('M13 -68 L58 -22 L58 -7 H13Z','#0d3032',gold,4)+many(15,i=>`<path id="wire${i}" fill="none"/>`)+`<path id="wrist" stroke="#edb57e" fill="none" stroke-width="7" stroke-linecap="round"/><circle id="pick" r="4" fill="#92fff7" stroke="#1f4451"/>`:k===3?`<g transform="translate(10 -63) rotate(26)">${rect(0,-5,85,10,'url(#metal)',3)}${many(7,i=>dot(19+9*i,0,2.8,ink)+`<g id="finger${i}">${line(19+9*i,-5,19+9*i,0,'#fac28e',5)}${dot(19+9*i,0,2.6,'#70eee1')}</g>`)}<path id="breath" d="M0 4H85" stroke="#71fff2" stroke-width="2" stroke-dasharray="5 3"/></g>`:dot(16,-32,6,gold))+
`<g id="arm${k}" opacity="${k===2?0:1}">`+line(-12,-40,12,-30,ink,15)+line(-12,-40,12,-30,c,11)+line(12,-30,25,k===3?-52:-31,'#efb782',8)+(k<2?line(24,-31,44,-18,gold,4):'')+'</g></g>'}
const hull='M48 230 Q124 254 187 252 H835 Q934 247 962 196 L875 376 Q846 438 786 440 H225 Q170 440 143 390Z';
svg.innerHTML=`<defs>${grad('sky','#0a1730','#21536b','#e99868')}${grad('lake','#217680','#0a273d','#081929')}${grad('metal','#fff4b9','#bf763a','#754025','#f9c76a')}${grad('wood','#a55136','#542236','#251827')}${grad('cut','#111e28','#13383e','#0a1926')}${grad('water','#75f2ff','#117baf')}</defs>`+
rect(0,0,1000,350,'url(#sky)')+many(85,i=>dot(i*337%1000,i*i*13%185,.5+i%3*.35,'#fff5cfaa'))+dot(96,79,46,'#fff0bc0a')+dot(96,79,35,'#ffdfa822')+dot(96,79,25,'#fff1cb')+
many(21,i=>`<g transform="translate(${i*51} ${194+i*43%74})">${rect(-23,0,55,140,'#19344b')}${path('M-23 0 Q-23 -19 4 -35 Q31 -19 31 0','#19344b')}${line(4,-35,4,-47,'#19344b',2)}${many(3,j=>rect(j*13-13,9,4,9,'#ffc56e99',2))}</g>`)+rect(0,277,1000,223,'url(#lake)')+
`<g id="waves">${many(160,i=>line(i*119%1050-30,280+i*33%220,i*119%1050+i%40,280+i*33%220,i%7?'#8cf8ff44':'#ffda8199',1.6))}</g><g id="boat">`+
path('M157 234H838V249H157Z','url(#metal)')+
many(3,i=>rect(161+i*275,85,9,151,'url(#metal)'))+
path('M140 93 Q215 20 301 52 Q411 9 509 52 Q619 20 740 93Z','#8a3342',gold,3)+
many(22,i=>path(`M${143+27*i} 93 q13 28 27 0`,'#137073',gold,2))+
many(3,i=>dot(291+i*149,64,8,gold,brass,3))+
rect(750,82,8,151,'url(#metal)')+rect(893,82,8,151,'url(#metal)')+
path('M730 85 Q763 77 773 58 Q779 38 826 25 Q871 38 880 58 Q889 77 922 85Z','url(#metal)',gold,2)+dot(826,22,6,gold)+rect(737,87,176,9,'#ab4a3a')+
rect(763,196,127,37,'#8b353e',5)+person(825,195,'#a82d42',4)+
['#bc493d','#136f7c','#845493','#288565'].map((c,i)=>person(230+i*134,232,c,i)).join('')+
path(hull,'url(#wood)',gold,5)+
many(26,i=>dot(208+i*24,270,5,gold,brass,2))+
many(10,i=>`<g transform="translate(${228+i*61} 353)">${dot(0,0,30,'#11606b',gold,2)}${many(8,j=>`<g transform="rotate(${j*45})">${path('M0 0L-6 -14L0 -25L6 -14Z',gold)}</g>`)}${dot(0,0,6,'#a63731')}</g>`)+
`<g id="mechanism">`+path('M118 263 H900 L842 390 Q827 421 781 421 H226 Q191 421 169 385Z','url(#cut)',brass,4)+
path('M184 275V348H326V284H358','none',gold,6)+rect(187,276,136,69,'#0a202c')+
`<rect id="tank" x="187" width="136" fill="url(#water)"/><path id="surface" fill="none" stroke="#b5fdff" stroke-width="2"/>`+
line(0,277,1000,277,'#acffff88',1.6)+
`<path d="M15 277H370" stroke="#adffff" stroke-dasharray="6 5" fill="none"/><text x="8" y="267" fill="#bcffff" font-size="14">Estanque</text>`+
line(95,336,199,336,brass,15)+line(95,336,199,336,'#0b4964',9)+
`<path id="inlet" d="M95 336H199" stroke="${aqua}" stroke-width="6" stroke-dasharray="9 3"/>`+dot(148,336,9,ink,gold,2)+
`<path id="valve" d="M141 336h14" stroke="${aqua}" stroke-width="5"/>`+
many(5,i=>line(300,291+i*11,318,291+i*11,'#cefaff',1.7))+
`
<defs><clipPath id="vessel"><rect id="cupClip" x="380" y="303" width="84" height="35"/></clipPath></defs>
<g id="cup"><path d="M380 303 V338 H464 V303" fill="#573621" stroke="${gold}" stroke-width="5"/></g>
<path id="drip" d="M321 282H358 Q387 282 395 337" fill="none" stroke="${aqua}" stroke-width="5" stroke-dasharray="8 3"/><g clip-path="url(#vessel)"><rect id="fill" x="350" width="130" fill="url(#water)"/></g>`+dot(464,303,5,gold)+
`<path id="jet" d="M464 303 Q506 303 527 339" stroke="${aqua}" stroke-width="7" stroke-dasharray="13 3" fill="none"/>
<path id="fall" d="M558 393 Q562 404 554 416" fill="none" stroke="${aqua}" stroke-width="5" stroke-dasharray="4 3"/>
<rect id="bilge" x="228" width="555" fill="url(#water)"/><text x="300" y="400" fill="#aae4ec" font-size="14" id="hold"></text>`+
rect(540,367,280,13,'url(#metal)',5)+
many(4,i=>`<g id="rod${i}">${line(634+i*52,357,634+i*52,332,gold,5)}${line(634+i*52,332,244+i*134,203,'#d9ab67',3)}${dot(634+i*52,357,5,gold)}</g><g id="cam${i}">${rect(618+i*52,361,32,25,'url(#metal)',5)}${many(16,j=>`<rect id="peg${i}_${j}" width="5" height="10" fill="#ffde85"/>`)}</g>`)+
`<g transform="translate(542 372) scale(.56)"><g id="wheel">${many(12,i=>`<g transform="rotate(${i*30})">${line(0,0,0,-58,brass,6)}${path('M0 -48 Q-21 -70 4 -61 L9 -48Z','#cb6237',gold,2)}</g>`)}${dot(0,0,43,'none',gold,3)}${dot(0,0,16,'url(#metal)',gold,3)}</g></g>`+
dot(542,372,7,gold)+
`<text id="level" x="259" y="320" text-anchor="middle" font-family="monospace" font-weight="bold" font-size="19" fill="white" stroke="#082031" stroke-width="4" paint-order="stroke"></text>`+
pieces.map((p,i)=>{const [x,y]=[[205,298],[365,355],[594,321],[809,318],[302,137],[565,137]][i];return `<g data-p="${i}" style="cursor:pointer">${dot(x,y,14,'#102531',gold,1.5)}<text x="${x}" y="${y+4}" text-anchor="middle" font-family="monospace" font-size="13" fill="${gold}">0${i+1}</text></g>`}).join('')+
'</g>'+path('M165 421 Q480 456 839 421 Q805 455 240 450Z','#79e6e766')+'</g>';
let target=[0,0,1000,500],view=[...target];
function focus(i=-1,inside=true){
 target=i<0?[0,0,1000,500]:[pieces[i][2],Math.min(270,pieces[i][3]),490,245];
 id('mechanism').style.display=inside?'':'none';
 id('inside').classList.toggle('on',inside);id('outside').classList.toggle('on',!inside);
 document.querySelectorAll('button[data-p]').forEach(b=>b.classList.toggle('active',+b.dataset.p===i));id('closeNotes').click()
}
document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>focus(+b.dataset.p));
const panel=id('machine'),g=panel.getContext('2d');
let zone=-1,slow=false,zoom=[0,0,1];
const points=[[0,44,1.7],[122,0,1.75],[280,170,1.55],[520,160,1.8],[535,0,1.9],[560,0,1.95]];
function mode14(i=-1){
 zone=i;panel.hidden=false;svg.style.display='none';
 id('inside').classList.add('on');id('outside').classList.remove('on');
 document.querySelectorAll('button[data-p]').forEach(b=>b.classList.toggle('active',+b.dataset.p===i));
 id('closeNotes').click()
}
id('slow').onclick=()=>{slow=!slow;id('slow').classList.toggle('on',slow)};
id('detail').onclick=()=>{id('duo').classList.toggle('off');id('detail').classList.toggle('on')};
id('duo').classList.add('off');
panel.onclick=e=>{
 const box=panel.getBoundingClientRect(),s=Math.min(box.width/1160,box.height/550);
 const x=((e.clientX-box.left-box.width/2)/s+580)/zoom[2]+zoom[0],y=((e.clientY-box.top-box.height/2)/s+275)/zoom[2]+zoom[1];
 mode14(zone>=0?-1:x<295?0:x<475?1:x<680?2:y>230?3:x<905?4:5)
};
function cutaway(pct,active,tilt,q,angle,a,frac){
 if(panel.hidden)return;
 const W=panel.clientWidth,H=panel.clientHeight,d=Math.min(devicePixelRatio,2);
 if(!W||!H)return;
 if(panel.width!==Math.round(W*d)||panel.height!==Math.round(H*d)){panel.width=Math.round(W*d);panel.height=Math.round(H*d)}
 const s=Math.min(W/1160,H/550);
 zoom=zoom.map((v,i)=>v+((points[zone]||[0,0,1])[i]-v)*.16);
 g.setTransform(d,0,0,d,0,0);g.fillStyle='#091f28';g.fillRect(0,0,W,H);
 g.translate((W-1160*s)/2,(H-550*s)/2);g.scale(s*zoom[2],s*zoom[2]);g.translate(-zoom[0],-zoom[1]);
 const light='#ffdda0',cyan='#7cfff2',rim='#8a492a',dark='#0a202b',pi=Math.PI;
 function grad(x,y,w,h,...c){let z=g.createLinearGradient(x,y,x+w,y+h);c.forEach((v,i)=>z.addColorStop(i/(c.length-1),v));return z}
 function box(x,y,w,h,c,r=0){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill()}
 function metal(x,y,w,h,vertical=false){box(x,y,w,h,grad(x,y,vertical?w:0,vertical?0:h,'#582d23','#cc7837','#fff0b3','#cb854a','#6b361f','#d89d60'),3)}
 function l(x,y,u,v,c,w=2){g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
 function circle(x,y,r,c,b=null,k=2){g.beginPath();g.arc(x,y,r,0,pi*2);g.fillStyle=c;g.fill();if(b){g.strokeStyle=b;g.lineWidth=k;g.stroke()}}
 function nut(x,y,r=8){circle(x,y,r,grad(x,y-r,0,2*r,light,'#c67c3b','#4d2920'),light,1);circle(x,y,r*.42,dark)}
 function txt(str,x,y,c=light,n=16){g.font='600 '+n+'px system-ui';g.textAlign='center';g.fillStyle=c;g.fillText(str,x,y)}
 function water14(x,y,w,h){if(h<=0)return;box(x,y,w,h,grad(x,y,0,h,'#46d8fb','#1983ae','#0e446b'));l(x,y,x+w,y,'#afffff',2);
 for(let i=0;i<22;i++)circle(x+4+(i*67%(w-8)),y+h*(1-((i*13+t*2+210)%21)/21),i%3*.55+.55,'#ceffff99')}
 function flow(x,y,u,v,w){g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+u)/2,y,u,v);g.strokeStyle='#148cbb';g.lineWidth=w;g.stroke();g.setLineDash([10,6]);g.lineDashOffset=-t*102;g.lineWidth=w*.5;g.strokeStyle='#b0faff';g.stroke();g.setLineDash([])}
 box(-80,-80,1320,720,grad(0,0,0,550,'#0c2732','#153843','#0a1e29'));
 for(let i=0;i<1160;i+=22)l(i,0,i,550,'#9fe1da0c',1);
 for(let i=0;i<550;i+=22)l(0,i,1160,i,'#9fe1da0c',1);
 g.lineCap='round';
 metal(33,501,1094,18);
 for(const x of [141,275,451,559,712,1107]){metal(x-6,x===451?178:337,12,x===451?323:164,true);metal(x-18,491,36,10)}
 txt('01   DEPÓSITO',172,45);txt('02   VASIJA',399,45);txt('03   RUEDA',566,153);txt('05   PERCUSIÓN',800,45);txt('06   ARPA Y FLAUTA',1013,45);
 water14(13,125,65,274);metal(77,83,12,323,true);
 g.setLineDash([6,6]);l(10,125,314,125,'#adeefe',1.5);g.setLineDash([]);
 txt('Nivel del estanque',163,111,'#9ce9ef',15);
 box(128,144,156,208,dark);water14(128,348-204*pct,156,204*pct);
 metal(120,132,10,225,true);metal(280,144,10,213,true);metal(115,348,181,13);metal(280,144,66,9);
 for(let i=0;i<10;i++)l(275,162+18*i,265-7*(i%3===0),162+18*i,'#fff4d2',1.7);
 txt(Math.floor(100*pct)+' %',201,251,'white',25);
 metal(30,310,112,23);l(33,321,140,321,dark,11);if(active)flow(33,321,140,321,9);
 circle(82,321,17,dark,light,3);l(82-(active?12:0),321-(active?0:12),82+(active?12:0),321+(active?0:12),active?cyan:'#ff9378',5);
 txt(active?'Toma abierta':'Toma cerrada',206,399,active?cyan:light);
 const fillY=180+45*(1-Math.max(0,Math.min(t/4,1)));
 g.save();g.translate(451,180);g.rotate(tilt*pi/180);
 box(-108,0,108,45,'#402624');metal(-113,0,8,50,true);metal(-110,44,115,9);metal(-3,0,8,53,true);
 g.beginPath();g.rect(-105,0,103,44);g.clip();g.rotate(-tilt*pi/180);water14(-140,fillY-180,160,70);g.restore();
 nut(451,180,10);
 if(t>=0&&active){l(282,142,346,142,cyan,5);flow(346,142,375,fillY,8)}
 const driving=t>=4&&q<1;
 if(driving){flow(454,180,543,237,10);flow(590,445,601,499-q*21,5)}
 metal(550,334,580,23);
 for(const x of [712,1107]){metal(x-13,319,26,55,true);nut(x,346)}
 g.save();g.translate(559,346);g.rotate(angle*pi/180);
 for(let i=0;i<12;i++){g.rotate(pi/6);metal(-5,-99,10,98,true);metal(-23,-111,46,13);metal(13,-109,8,22,true);nut(0,-91,5)}
 for(let r of [78,92]){circle(0,0,r,'transparent',rim,8);circle(0,0,r,'transparent',light,2)}
 nut(0,0,22);g.restore();
 txt('04   EJE CON CLAVIJAS',909,458);
 for(let i=0;i<4;i++){
 const x=750+i*97,b=1<<i,p=(4+t-4)%1;
 const hit=idx>=0&&(a[idx%16]&b)&&p<.27;
 const next=t>=3&&q<1&&idx+1<bank[current].a.length&&(bank[current].a[idx+1]&b);
 const rise=hit?Math.max(0,1-p/.27):next?Math.max(0,(p-.50)*2):0;
 const pos=235-22*rise,tip=191+22*rise;
 metal(x-29,286,58,120);metal(x-34,282,8,128,true);metal(x+26,282,8,128,true);
 for(let j=0;j<16;j++){
 const r=(j*22.5-angle)*pi/180;
 if(Math.cos(r)<0)continue;
 const y=346+53*Math.sin(r-.24);
 l(x-25,y,x+25,y,'#3e241b88',1);
 if((a[j]&b)&&!(j===idx%16&&hit)&&!(rise>0&&!hit&&j===(idx+1)%16)){circle(x,y,7,j===idx%16?cyan:'#f5bb6b','#743e21',2);circle(x-2,y-2,2,'white')}
 }
 const bottom=340-22*rise;
 metal(x-4,pos,8,bottom-pos,true);metal(x-11,251,22,15);
 if(hit||rise>0){l(x,bottom+6,x,bottom+19,'#733820',9);circle(x,bottom+6,6,hit?cyan:light,rim)}
 metal(x-11,bottom-5,22,6);
 const bright=hit?cyan:rise?'#fff1bb':'#d69960';
 l(x,pos,x+60,tip,'#4a281c',12);l(x,pos,x+60,tip,bright,6);
 nut(x,pos,6);nut(x+30,213,9);nut(x+60,tip,6);
 l(x+60,tip,x+60,tip-92,bright,5);nut(x+60,tip-92,6);
 const u=x+60;
 if(i<2){metal(u-31,133,62,27);metal(u-34,125,68,9);l(u-27,98,u,tip-92,light,5);circle(u,tip-92,7,bright)}
 if(i===2){for(let j=0;j<8;j++)l(u-28+8*j,75+j*4,u-28+8*j,153,bright,2);metal(u-34,151,68,7)}
 if(i===3){metal(u-34,102,68,17);for(let j=0;j<6;j++)circle(u-24+j*10,110,3,dark)}
 txt(labels[i],x+17,181,bright,15);
 if(hit){circle(x,bottom+6,11,'transparent',cyan,2);l(x,277,x,222,cyan,3)}
 }
 water14(290,499-q*21,394,q*21);
 txt('Sentina  '+Math.round(q*100)+' %',359,473,'#97e0ec',15);
 txt('CORTE DIDÁCTICO     ·     '+(idx<0?'Preparación':Math.floor(angle%360)+'° de giro')+'     ·     '+(slow?'¼ ×':'1 ×'),580,542,'#93c4c7',14)
}

document.querySelectorAll('button[data-p]').forEach(b=>b.onclick=()=>mode14(+b.dataset.p));
id('inside').onclick=id('home').onclick=()=>mode14();
id('outside').onclick=()=>{panel.hidden=true;svg.style.display='block';focus(-1,false)};

const key='Universe.MEC-0002.R11',fixed=10;
const scores=[
 ['Ciclo de la corte',92,'12345432 34567654 56543232 34532-1-','1451','1020120210241020'],
 ['Luna sobre el estanque',72,'5-6-875- 4-3-234- 5-8-7654 3-2-1---','1641','1000200010020020'],
 ['Danza de las clavijas',116,'13531353 24642464 35757532 5432121-','1251','1022012010201202'],
 ['El jardín de cobre',84,'3-543-21 4-654-32 56785-43 23432-1-','1451','1002102010021022'],
 ['Caravana del alba',104,'1-135-31 2-246-42 3-357-53 43231---','1251','1020100210200202'],
 ['Las fuentes de Amid',96,'5432345- 6543456- 8765678- 5432321-','1461','1200102012021020'],
 ['Seda y granadas',78,'8-765-3- 6-543-2- 5-432-32 3-2-1---','1641','1000022010002002'],
 ['Fiesta en el palacio',124,'13585853 24686864 57535753 4321321-','1451','1020122012021022'],
 ['Ecos del Tigris',88,'1-3-5-8- 765-3-2- 4-6-8-6- 54321---','1341','1000200210002020'],
 ['Regreso al puerto',100,'5-535-31 6-646-42 8-765432 34521---','1451','1020102010021022']
];
const scale=[0,2,3,5,7,8,10],midi=d=>62+scale[d%7]+12*Math.floor(d/7);
const bank=scores.map(([name,bpm,line,chords,rhythm],k)=>{
 const a=[],f=[],h=[];
 line.replaceAll(' ','').split('').forEach((note,m)=>{
  for(let q=0;q<2;q++){
   const j=m*2+q,bar=j>>4,b=j%16,root=+chords[bar]-1;
   const harp=b%4===0||b%8===(k%2?3:6)||b===14&&bar===2;
   const drum=+rhythm[b]&3;
   a.push((k===0?([5,0,2,0,9,2,0,2,5,0,2,4,9,0,2,0][b]&3):drum)|(harp?4:0)|(q===0&&note!=='-'?8:0)|(bar===2&&b===15?2:0));
   f.push(note==='-'?62:midi(+note-1));h.push(midi(root+[0,4,2,4,0,2,4,2][(b>>1)] )-12)
  }
 });
 return {name,bpm,a,f,h}
});
const valid=(a,n,min,max)=>Array.isArray(a)&&a.length===n&&a.every(v=>Number.isInteger(v)&&v>=min&&v<=max);
try{for(const x of JSON.parse(localStorage.getItem(key)||'[]')){
 if(typeof x?.name!=='string'||![16,64].includes(x.a?.length)||!valid(x.a,x.a.length,0,15))continue;
 const n=x.a.length;
 bank.push({name:x.name,a:x.a,bpm:Number.isInteger(x.bpm)&&x.bpm>=50&&x.bpm<=150?x.bpm:60,
 h:valid(x.h,n,36,84)?x.h:Array(n).fill(64),f:valid(x.f,n,48,96)?x.f:Array(n).fill(76)})
}}catch{}
const song=id('song'),modal=$('dialog'),labels=['Grave','Agudo','Arpa','Flauta'];
let current=0,draft,edit=false,creating=false,run=false,water=true,t=0,last=0,ac,preview,idx=-1,master,space,noise,bar=0,work;
const noteName=n=>['Do','Do♯','Re','Mi♭','Mi','Fa','Fa♯','Sol','La♭','La','Si♭','Si'][n%12]+(Math.floor(n/12)-1);
function audio(){
 if(!window.AudioContext)return;
 if(!ac){
 ac=new AudioContext();master=ac.createGain();
 const limiter=ac.createDynamicsCompressor();master.connect(limiter).connect(ac.destination);
 space=ac.createConvolver();const ir=ac.createBuffer(2,ac.sampleRate*.8,ac.sampleRate);
 for(let c=0;c<2;c++){const data=ir.getChannelData(c);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length)**4}
 space.buffer=ir;const wet=ac.createGain();wet.gain.value=.19;space.connect(wet).connect(master);
 noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 }
 master.gain.value=id('vol').value/70;ac.resume()
}
id('vol').oninput=()=>{if(master)master.gain.setTargetAtTime(id('vol').value/70,ac.currentTime,.015)};
function sound(mask,j,score,start){
 if(!mask||!ac)return;
 const now=start??ac.currentTime,step=15/score.bpm,accent=j%4===0?1:.79;
 function voice(freq,dur,amp,pan,type='sine',attack=.004,end=0,delay=0){
 const time=now+delay,g=ac.createGain(),stereo=ac.createStereoPanner();stereo.pan.value=pan;
 g.connect(stereo);stereo.connect(master);stereo.connect(space);
 let o;
 if(type==='noise'){
 o=ac.createBufferSource();o.buffer=noise;const filter=ac.createBiquadFilter();filter.type='bandpass';filter.frequency.value=freq;o.connect(filter).connect(g)
 }else{
 o=ac.createOscillator();o.type=type;o.frequency.value=freq;
 if(end)o.frequency.exponentialRampToValueAtTime(end,time+.074);
 o.connect(g)
 }
 g.gain.setValueAtTime(.00001,time);g.gain.linearRampToValueAtTime(amp*accent,time+attack);
 if(attack>.01)g.gain.linearRampToValueAtTime(amp*.71,time+dur*.72);
 g.gain.exponentialRampToValueAtTime(.00001,time+dur);o.start(time);o.stop(time+dur+.01)
 }
 if(mask&1){voice(177,.52,.48,-.37,'sine',.003,69);voice(126,.35,.13,-.35);voice(870,.09,.16,-.4,'noise')}
 if(mask&2){voice(355,.27,.24,-.12,'sine',.002,183);voice(439,.18,.1,-.08);voice(3250,.17,.29,-.12,'noise')}
 if(mask&4){
 const hz=440*2**((score.h[j]-69)/12);
 voice(hz,1.38,.2,.23,'triangle');voice(hz*2.003,.79,.09,.32);voice(hz*3,.38,.045,.24);
 if(j%8===0){voice(hz/2,1.6,.165,.12);voice(hz*1.5,.97,.087,.35,'sine',.004,0,.035)}
 }
 if(mask&8){
 const hz=440*2**((score.f[j]-69)/12),d=step*(score.a[(j+1)%score.a.length]&8?1.1:score.a[(j+2)%score.a.length]&8?2.15:3.65);
 voice(hz,d,.158,.39,'sine',.028);voice(hz*2.002,d,.022,.42,'sine',.02);voice(2800,Math.min(.42,d),.038,.4,'noise',.022)
 }
}
function play(v){if(t>=4+bank[current].a.length){run=false;id('play').textContent='Achicar';return}if(v)manual=null;run=v;id('play').textContent=v?'Pausar':'▶ Reproducir'}
function advance(dt){manual=null;
 if(t<4&&!water)return;
 t+=dt;
 if(t>=4+bank[current].a.length){t=4+bank[current].a.length;idx=-1;play(false);id('play').textContent='Achicar';return}
 const n=Math.floor(t)-4;
 if(n>=0&&n!==idx){idx=n;sound(bank[current].a[n],n,bank[current])}
}
function choose(i){current=i;song.replaceChildren(...bank.map((x,j)=>new Option(String(j+1).padStart(2,'0')+' · '+(j>=fixed?'(nuevo) ':'')+x.name,j)));song.value=i;id('mode').textContent=bank[i].bpm+' PPM · '+(i>=fixed?'EXPERIMENTAL':'UNIVERSE');id('reset').click()}
song.onchange=()=>choose(+song.value);
id('reset').onclick=()=>{manual=null;t=-4;play(false);idx=-1;water=true;id('tap').textContent='Cortar agua'};
id('play').onclick=()=>{if(t>=4+bank[current].a.length){t=0;play(false);return}audio();play(!run)};
id('tap').onclick=()=>{water=!water;id('tap').textContent=water?'Cortar agua':'Abrir agua'};
id('step').onclick=()=>{audio();play(false);advance(Math.floor(t)+1-t)};
id('strip').innerHTML=many(16,()=>'<span></span>');
const pitches=Array.from({length:15},(_,n)=>midi(n)-12);
function instrumentMarkup(){
 id('strings').innerHTML=many(15,i=>`<button aria-label="Arpa ${noteName(pitches[i])}" data-string="${i}" style="--len:${95-3.8*i}%"><span></span></button>`);
 id('pipe').innerHTML=many(7,i=>`<span id="hole${i}"></span>`);
 id('strings').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 play(false);audio();const n=pitches[+b.dataset.string];sound(4,1,{h:[0,n],bpm:96});manual={h:n,f:null}
 };
 id('pipe').onclick=()=>{
 play(false);audio();const n=manual?.f??+id('fn').dataset.pitch;
 const next=pitches[(pitches.indexOf(n-12)+1)%15]+12;
 sound(8,0,{a:[8],f:[next],bpm:68});manual={h:null,f:next}
 }
}
let manual=null;
instrumentMarkup();
function showNotes(score,ms){
 function recent(bit,track){
  if(idx<0)return null;
  for(let j=idx;j>=Math.max(0,idx-3);j--)if(score.a[j]&bit){
   const limit=bit===4?4:score.a[(j+1)%score.a.length]&8?1:score.a[(j+2)%score.a.length]&8?2:4;
   return idx-j<limit?track[j]:null
  }
  return null
 }
 const h=manual?manual.h:recent(4,score.h),f=manual?manual.f:recent(8,score.f);
 const si=pitches.indexOf(h),fi=pitches.indexOf(f-12),open=fi<0?0:fi%7;
 const label=(k,n)=>{const el=id(k);el.textContent=n==null?'—':noteName(n);el.dataset.pitch=n??''};
 label('hn',h);label('fn',f);
 id('length').textContent=si>=0?'Cuerda '+(si+1)+' de 15':'Pulsa una cuerda';
 id('register').textContent=fi>=0?'Registro '+(1+Math.floor(fi/7))+' · '+open+(open===1?' abierto':' abiertos'):'Pulsa para subir de nota';
 for(let i=0;i<15;i++){
 const active=i===si,x=17+i*2.6,y=-61+i*2.65;
 const s=id('wire'+i);s.setAttribute('stroke',active?'#88ffff':'#f7cf84');
 s.setAttribute('stroke-width',active?2.7:1);
 s.setAttribute('d','M'+x+' '+y+' Q'+(x+(active&&run?Math.sin(ms/24)*1.7:0))+' '+((y-8)/2)+' '+x+' -8');
 id('strings').children[i].classList.toggle('picked',active)
 }
 const x=si<0?22:17+si*2.6,y=si<0?-24:-32+si*1.23;
 id('wrist').setAttribute('d','M-12 -40 Q-6 -6 '+x+' '+y);
 id('pick').setAttribute('cx',x);id('pick').setAttribute('cy',y);
 for(let i=0;i<7;i++){
 const closed=fi>=0&&i<7-open;
 id('hole'+i).classList.toggle('covered',closed);
 id('finger'+i).setAttribute('transform','translate(0 '+(closed?0:-10)+')')
 }
 id('pipe').classList.toggle('playing',fi>=0);
 id('breath').setAttribute('opacity',fi<0?0:1);
 id('breath').setAttribute('stroke-dashoffset',run?-ms/45:0)
}

function paint(ms){
 const dt=Math.min(.1,(ms-last)/1000);last=ms;
 if(run)advance(dt*(slow?.25:1)*(t<4?1.65*id('flow').value/100:bank[current].bpm/15));
 view=view.map((v,i)=>v+(target[i]-v)*.13);svg.setAttribute('viewBox',view.join(' '));
 const tr=(k,s)=>id(k).setAttribute('transform',s),frac=t%1,angle=Math.max(0,t-4)*22.5,total=bank[current].a.length,off=16*Math.floor(Math.max(0,idx)/16),a=bank[current].a.slice(off,off+16);
 tr('waves','translate('+15*Math.sin(ms/1600)+' 0)');
 const q=Math.max(0,t-4)/total,ratio=Math.max(0,1-q),full=t>=0;
 const pct=full?1:1-((Math.sqrt(68)-(1+t/4)*(Math.sqrt(68)-Math.sqrt(7)))**2-7)/61;
 const y=345-61*pct;
 id('tank').setAttribute('y',y);id('tank').setAttribute('height',61*pct);
 id('surface').setAttribute('d',pct>0?'M187 '+y+'h136':'');
 id('level').textContent=Math.floor(100*pct)+' %';
 const active=water&&t<4;
 id('tap').disabled=t>=4&&q<1;
 id('tap').textContent=id('tap').disabled?'Toma cerrada':water?'Cortar agua':'Abrir agua';
 id('step').disabled=q>=1;
 tr('valve','rotate('+(active?0:90)+' 148 336)');
 id('valve').setAttribute('stroke',active?aqua:'#ff9772');
 const v=ratio*84*35;
 const tilt=t<4?0:Math.atan(v>1470?2*(2940-v)/(84*84):35*35/(2*v))*180/Math.PI;
 for(const k of ['cup','cupClip'])tr(k,'rotate('+tilt+' 464 303)');
 const bottom=t<0?338:t<4?338-35*t/4:303;
 id('fill').setAttribute('height',360-bottom);id('fill').setAttribute('y',bottom);
 id('drip').setAttribute('d','M321 282H358 Q383 282 395 '+bottom);
 tr('wheel','rotate('+angle+')');
 for(const k of ['drip','jet','inlet','fall']){
 const visible=k==='inlet'?active:k==='drip'?active&&full:t>=4&&q<1;
 id(k).style.opacity=visible?1:0;id(k).style.strokeDashoffset=-t*132
 }
 id('bilge').setAttribute('height',q*12);id('bilge').setAttribute('y',419-q*12);
 id('hold').textContent=q?'Sentina · '+Math.round(q*100)+' %':'';
 for(let i=0;i<4;i++){
 const lift=q>=1?0:idx>=0&&(bank[current].a[(idx+1)%total]>>i&1)?Math.sin(Math.PI*frac**3):t>=3&&t<4&&(a[0]>>i&1)?Math.sin(Math.PI*frac**3):0;
 if(i<2)tr('arm'+i,'rotate('+(-lift*33)+' -12 -40)');tr('rod'+i,'translate(0 '+(-lift*12)+')');
 for(let j=0;j<16;j++){
 const peg=id('peg'+i+'_'+j),p=(j*22.5-angle)*Math.PI/180;
 peg.style.display=(a[j]>>i&1)&&Math.cos(p)>0?'':'none';
 peg.setAttribute('x',632+i*52+13*Math.sin(p));peg.setAttribute('y',368-17*Math.cos(p))
 }}
 for(let i=0;i<16;i++)id('strip').children[i].className=i===idx%16?'now':a[i]?'hit':'';
 cutaway(pct,active,tilt,q,angle,a,frac);showNotes(bank[current],ms);id('phase').textContent=q>=1?'Fin · Achicar':t<0?(water?'01 · Llenado ':'01 · Pausa ')+Math.floor(pct*100)+' %':t<4?'02 · Cubeta '+Math.floor(t*25)+' %':'Vuelta '+(1+(idx>>4))+' / '+total/16;
 id('beat').textContent=idx<0?'Toma '+(active?'abierta':'cerrada'):'Paso '+(idx%16+1)+' / 16';id('status').textContent=idx<0?'En espera':labels.filter((_,i)=>a[idx%16]>>i&1).join(' + ')||'Silencio';
 requestAnimationFrame(paint)
}
function stopPreview(){clearInterval(preview);preview=null;id('listen').textContent='▶ Escuchar';document.querySelectorAll('.lit').forEach(b=>b.classList.remove('lit'))}
function grid(){
 const off=bar*16;
 id('bars').innerHTML=many(draft.length/16,i=>`<button data-bar="${i}" class="${i===bar?'on':''}">Vuelta ${i+1}</button>`);
 id('grid').innerHTML='<span></span>'+many(16,j=>'<span>'+(j+1)+'</span>')+labels.map((l,i)=>'<span>'+l+'</span>'+many(16,k=>{
 const j=k+off,on=!!(draft[j]>>i&1);
 return `<button aria-label="${l} ${k+1}" aria-pressed="${on}" data-j="${j}" data-i="${i}" class="${on?'on':''}" ${edit?'':'disabled'}>${on&&i>=2?noteName((i===2?work.h:work.f)[j]):''}</button>`
 })).join('');
}
id('bars').onclick=e=>{if(e.target.dataset.bar!=null){stopPreview();bar=+e.target.dataset.bar;grid()}};
id('grid').onclick=e=>{
 const b=e.target;if(!edit||!b.matches('button'))return;
 const j=+b.dataset.j,i=+b.dataset.i;
 draft[j]^=1<<i;
 if(i>=2&&draft[j]>>i&1)(i===2?work.h:work.f)[j]=+id(i===2?'harp':'flute').value;
 grid();audio();sound(draft[j]&1<<i,j,work)
};
for(const [k,low] of [['harp',48],['flute',60]])for(let i=0;i<15;i++){const n=midi(i)+low-60;id(k).add(new Option(noteName(n),n))}
function openEditor(kind){
 play(false);stopPreview();creating=kind!=='view';edit=creating||current>=fixed;
 work=kind==='new'?{a:Array(64).fill(0),h:Array(64).fill(50),f:Array(64).fill(62),bpm:96}:JSON.parse(JSON.stringify(bank[current]));
 bar=kind==='new'?0:Math.max(0,idx)>>4;draft=work.a;
 id('name').value=creating?'':bank[current].name;id('title').textContent=edit?'Taller experimental':bank[current].name;
 id('explain').textContent=edit?'Elige las notas y activa casillas. Para cambiar una nota, apágala y vuelve a marcarla.':'Arreglo original de Universe · '+work.bpm+' pulsos por minuto. Crea una versión para editarla.';
 id('tempo').value=work.bpm;id('tempo').onchange=()=>{work.bpm=Math.min(150,Math.max(50,Math.round(+id('tempo').value||96)));id('tempo').value=work.bpm;stopPreview()};
 id('tools').hidden=id('save').hidden=id('name').hidden=!edit;id('copy').hidden=creating;id('msg').textContent='';grid();if(kind==='view'&&idx>=0)document.querySelectorAll('[data-j="'+idx+'"]').forEach(b=>b.classList.add('lit'));if(!modal.open)modal.showModal()
}
id('matrix').onclick=()=>openEditor('view');id('compose').onclick=()=>openEditor('new');id('copy').onclick=()=>openEditor('copy');id('exit').onclick=()=>modal.close();modal.onclose=stopPreview;
document.addEventListener('keydown',e=>{if(e.key==='F8'){e.preventDefault();if(!e.repeat)modal.open?modal.close():openEditor('view')}});
id('listen').onclick=()=>{if(preview)return stopPreview();audio();let j=bar*16;id('listen').textContent='Detener';function pulse(){if(bar!==(j>>4)){bar=j>>4;grid()}document.querySelectorAll('[data-j]').forEach(b=>b.classList.toggle('lit',+b.dataset.j===j));sound(draft[j],j,work);j=(j+1)%draft.length}pulse();preview=setInterval(pulse,15000/work.bpm)};
id('save').onclick=()=>{
 const name=id('name').value.trim();if(!edit||!name)return id('msg').textContent='Escribe un nombre.';
 const i=creating?bank.length:current,next=bank.slice();next[i]={...work,name};
 try{localStorage.setItem(key,JSON.stringify(next.slice(fixed)))}catch{return id('msg').textContent='El navegador bloqueó el guardado local.'}
 bank[i]=next[i];modal.close();choose(i)
};
choose(0);requestAnimationFrame(paint)
})();
