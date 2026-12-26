(()=>{
'use strict';
const id=s=>document.getElementById(s),$=s=>document.querySelector(s),many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const parts=[
['Rueda','El chorro empuja las paletas. Al aumentar el caudal, la rueda gira más deprisa y la música se acelera.'],
['Fuelles','Una manivela alterna los fuelles. Mientras uno aspira, el otro envía aire al secreto, la caja que lo reparte entre los tubos.'],
['Engranajes','El piñón mueve una rueda mayor. En este modelo, cuatro giros de la rueda de agua completan una vuelta del cilindro.'],
['Cilindro','Cada pista corresponde a un tubo. Una clavija corta da un ataque. Una barra larga sostiene la tecla durante varios pasos.'],
['Válvulas y tubos','Al levantarse la tecla, se abre una válvula. El aire hace vibrar la columna del tubo. Los tubos largos producen notas graves.'],
['Pan y Apolo','Pan alza su flauta y Apolo mueve el arco sobre la lira. El cilindro les da turnos de ocho pasos en esta adaptación.']
];
id('parts').innerHTML=parts.map(([a,b],i)=>`<button data-p="${i}"><i>0${i+1}</i><span><b>${a}</b> · ${b}</span></button>`).join('');
function fit(){const a=$('aside');if(!a.clientHeight)return;for(let n=19;n>=10.5;n-=.5){a.style.fontSize=n+'px';if(a.querySelector('a').getBoundingClientRect().bottom<a.getBoundingClientRect().bottom-10)break}}
onresize=fit;fit();id('notes').onclick=()=>{$('aside').classList.add('open');fit()};id('closeNotes').onclick=()=>$('aside').classList.remove('open');
const names='Do3 Re3 Mi3 Fa3 Sol3 La3 Si3 Do4 Re4 Mi4 Fa4 Sol4'.split(' '),hz=[0,2,4,5,7,9,11,12,14,16,17,19].map(n=>130.8128*2**(n/12));
const pieces=[
['Himno a la alegría','aabccba9 889aa-99 aabccba9 889a9-88',100],
['Estrellita','1155665- 4433221- 5544332- 5544332-',86],
['Fray Santiago','12311231 345-345- 565431-- 565431--',110],
['Escala del jardín','12345678 9abcba98 76543212 3454321-',92],
['Danza de Pan','56789876 5678985- 689a9865 6787655-',118],
['Respuesta de Apolo','8-a-c-a- 9-b-a-8- 7689ab98 7654321-',82],
['Pavana de la gruta','6-8-7-6- 5-6-4-3- 45678654 3-5-6---',72],
['Ronda de los fuelles','13585315 24696426 357a7537 468b8651',112],
['Agua entre las piedras','8-989-87 6-756-54 3-435-67 8-5-1---',90],
['Final de Tmolo','13581358 24692469 357a9b7a 8-5-8---',104]
];
const key='Universe.MEC-0003.R15',bank=pieces.map(([name,line,bpm],k)=>{
 const a=Array(32).fill(0),tie=a.slice();let last=0;
 [...line.replaceAll(' ','')].slice(0,32).forEach((c,j)=>{
 if(c==='-'){a[j]=tie[j]=last}else{last=1<<(parseInt(c,16)-1);a[j]=last}
 if(j%4===0){const bass=[0,1,0,1,2,3,4,0,1,0,3,4][Math.log2(last)];a[j]|=1<<bass}
 });return {name,a,tie,bpm}
});
try{for(const x of JSON.parse(localStorage.getItem(key)||'[]'))if(typeof x?.name==='string'&&[x.a,x.tie].every(a=>Array.isArray(a)&&a.length===32&&a.every(n=>Number.isInteger(n)&&n>=0&&n<=4095)))bank.push({...x,bpm:Number.isInteger(x.bpm)&&x.bpm>=60&&x.bpm<=130?x.bpm:96})}catch{}
let current=0,t=0,run=false,water=true,air=true,slow=false,lastMs=0,ac,bus,voices=new Map(),timer,preview,edit,creating,draft,page=0;
const modal=$('dialog'),song=id('song'),panel=id('machine'),g=panel.getContext('2d');
function audio(){
 if(!window.AudioContext)return;
 if(!ac){ac=new AudioContext();bus=ac.createGain();const limiter=ac.createDynamicsCompressor();bus.connect(limiter).connect(ac.destination)}
 ac.resume();bus.gain.value=id('vol').value/100
}
id('vol').oninput=()=>{if(bus)bus.gain.setTargetAtTime(id('vol').value/100,ac.currentTime,.015)};
function playMask(mask=0,hold=0){
 if(!ac)return;
 clearTimeout(timer);const now=ac.currentTime;
 for(const [i,v] of voices)if(!(mask&hold&(1<<i))){
 v.gain.gain.cancelScheduledValues(now);v.gain.gain.setTargetAtTime(0,now,.027);v.os.forEach(o=>o.stop(now+.16));voices.delete(i)}
 hz.forEach((f,i)=>{
 if(!(mask>>i&1)||voices.has(i))return;
 const gain=ac.createGain(),os=[];gain.connect(bus);gain.gain.value=0;gain.gain.linearRampToValueAtTime(.21,now+.036);
 [1,.41,.16,.08,.037].forEach((amp,j)=>{const o=ac.createOscillator(),v=ac.createGain();v.gain.value=amp;o.frequency.value=f*(j+1);o.connect(v).connect(gain);o.start();os.push(o)});
 voices.set(i,{gain,os})
 })
}
function pause(){run=false;id('play').textContent='▶ Reproducir';playMask()}
function soundAt(j,hold=false){let x=bank[current];playMask(air&&water?x.a[j]:0,hold?x.tie[j]:0)}
function seek(j){pause();t=j;audio();soundAt(j);timer=setTimeout(()=>playMask(),420)}
function choose(i){pause();current=i;t=0;song.replaceChildren(...bank.map((x,n)=>new Option(String(n+1).padStart(2,'0')+' · '+(n>=10?'(nuevo) ':'')+x.name,n)));song.value=i;
 id('strip').innerHTML=many(32,j=>`<button title="Paso ${j+1}" aria-label="Paso ${j+1}"></button>`);Array.from(id('strip').children).forEach((b,j)=>b.onclick=()=>seek(j))}
song.onchange=()=>choose(+song.value);
id('play').onclick=()=>{if(run)return pause();audio();run=true;id('play').textContent='Pausar';soundAt(Math.floor(t))};
id('step').onclick=()=>{if(water)seek((Math.floor(t)+1)%32)};
function switches(){
 for(const [k,v,n] of [['water',water,'agua'],['air',air,'aire']]){id(k).textContent=(v?'Cortar ':'Abrir ')+n;id(k).classList.toggle('off',!v)}
 id('slow').classList.toggle('on',slow);id('step').disabled=!water;
 if(run)soundAt(Math.floor(t),true);else playMask()
}
id('water').onclick=()=>{water=!water;switches()};id('air').onclick=()=>{air=!air;switches()};
id('slow').onclick=()=>{slow=!slow;id('slow').classList.toggle('on',slow)};
id('reset').onclick=()=>{pause();t=0;water=air=true;slow=false;switches();focus(-1)};
function stopPreview(){clearInterval(preview);preview=null;playMask();id('listen').textContent='▶ Escuchar';document.querySelectorAll('.lit').forEach(b=>b.classList.remove('lit'))}
function matrix(){
 id('first').classList.toggle('on',!page);id('second').classList.toggle('on',!!page);
 id('grid').innerHTML='<span></span>'+many(16,j=>'<span>'+(page*16+j+1)+'</span>')+many(12,k=>{
 const i=11-k;return '<span>'+names[i]+'</span>'+many(16,c=>{
 const j=page*16+c,hit=draft.a[j]>>i&1,tie=draft.tie[j]>>i&1;
 return `<button data-j="${j}" data-i="${i}" aria-label="${names[i]} paso ${j+1}" class="${tie?'tie':hit?'on':''} ${!preview&&Math.floor(t)===j?'lit':''}" ${edit?'':'disabled'}>${tie?'━':hit?'●':''}</button>`
 })})
}
id('grid').onclick=e=>{
 const b=e.target;if(!edit||!b.matches('button'))return;stopPreview();
 const j=+b.dataset.j,bit=1<<b.dataset.i;
 if(!(draft.a[j]&bit))draft.a[j]|=bit;
 else if(j>0&&(draft.a[j-1]&bit)&&!(draft.tie[j]&bit))draft.tie[j]|=bit;
 else{draft.a[j]&=~bit;draft.tie[j]&=~bit;if(j<31)draft.tie[j+1]&=~bit}
 matrix();audio();playMask(draft.a[j]);timer=setTimeout(()=>playMask(),330)
};
function editor(kind){
 pause();stopPreview();creating=kind!=='view';edit=creating||current>=10;
 draft=kind==='new'?{a:Array(32).fill(0),tie:Array(32).fill(0),bpm:96}:JSON.parse(JSON.stringify(bank[current]));
 page=kind==='new'?0:Math.floor(t/16);
 id('title').textContent=edit?'Programar el cilindro':draft.name;
 id('info').textContent=edit?'Pulsa para añadir una clavija. Si la nota anterior está activa, vuelve a pulsar para alargarla. Otra pulsación la borra.':'Cada columna equivale a 11,25° de giro. Crea una versión para modificar la pieza.';
 id('save').hidden=id('name').hidden=!edit;id('copy').hidden=creating;id('name').value=creating?'':draft.name;id('msg').textContent='';
 matrix();if(!modal.open)modal.showModal()
}
id('first').onclick=()=>{stopPreview();page=0;matrix()};id('second').onclick=()=>{stopPreview();page=1;matrix()};
id('matrix').onclick=()=>editor('view');id('compose').onclick=()=>editor('new');id('copy').onclick=()=>editor('copy');
id('exit').onclick=()=>modal.close();modal.onclose=stopPreview;
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();stopPreview()}});
document.addEventListener('keydown',e=>{if(e.key==='F8'){e.preventDefault();if(!e.repeat)modal.open?modal.close():editor('view')}});
id('listen').onclick=()=>{
 if(preview)return stopPreview();audio();let j=page*16;
 function pulse(){if(page!==(j>>4)){page=j>>4;matrix()}
 document.querySelectorAll('[data-j]').forEach(b=>b.classList.toggle('lit',+b.dataset.j===j));playMask(draft.a[j],draft.tie[j]);j=(j+1)%32}
 id('listen').textContent='Detener';pulse();preview=setInterval(pulse,30000/draft.bpm)
};
id('save').onclick=()=>{
 const name=id('name').value.trim();if(!edit||!name)return id('msg').textContent='Escribe un nombre.';
 const next=bank.slice(),i=creating?bank.length:current;next[i]={...draft,name};
 try{localStorage.setItem(key,JSON.stringify(next.slice(10)))}catch{return id('msg').textContent='El navegador bloqueó el guardado local.'}
 bank[i]=next[i];modal.close();choose(i)
};
let zone=-1,zoom=[0,0,1];
const points=[[0,165,1.55],[0,0,1.8],[175,210,1.8],[325,207,1.8],[355,0,1.75],[580,80,2]];
function focus(i){zone=i;document.querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('active',+b.dataset.p===i));id('closeNotes').click()}
id('home').onclick=()=>focus(-1);document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>focus(+b.dataset.p));
panel.onclick=e=>{
 const r=panel.getBoundingClientRect(),z=Math.min(r.width/1160,r.height/550),x=(e.clientX-r.left-r.width/2)/z+580,y=(e.clientY-r.top-r.height/2)/z+275;
 focus(zone>=0?-1:x>935?5:x<405?(y<235?1:x<260?0:2):y<275?4:3)
};
function paint(ms){
 const dt=Math.min(.09,(ms-lastMs)/1000);lastMs=ms;
 const x=bank[current],speed=x.bpm/30*id('flow').value/100*(slow?.25:1);
 if(run&&water){
 const old=Math.floor(t);t+=dt*speed;
 if(t>=32){t-=32;if(!id('loop').checked){pause();t=0}}
 if(run&&old!==Math.floor(t))soundAt(Math.floor(t),true)
 }
 const j=Math.floor(t),mask=x.a[j],angle=t*pi2/32,wind=water&&air;
 id('phase').textContent=(t*11.25).toFixed(1)+'° · '+(water?Math.round(60*speed/2):0)+' PPM';
 id('beat').textContent='Paso '+(j+1)+' / 32';
 id('status').textContent=!water?'Rueda detenida':!air?'Aire cerrado':names.filter((n,i)=>mask>>i&1).join(' · ')||'Silencio';
 Array.from(id('strip').children).forEach((b,i)=>b.className=(x.a[i]?'hit ':'')+(j===i?'now':''));
 const W=panel.clientWidth,H=panel.clientHeight,d=Math.min(devicePixelRatio,2),s=Math.min(W/1160,H/550);
 if(panel.width!==Math.round(W*d)||panel.height!==Math.round(H*d)){panel.width=Math.round(W*d);panel.height=Math.round(H*d)}
 zoom=zoom.map((v,i)=>v+((points[zone]||[0,0,1])[i]-v)*.14);
 g.setTransform(d,0,0,d,0,0);g.fillStyle='#091f28';g.fillRect(0,0,W,H);
 g.translate((W-1160*s)/2,(H-550*s)/2);g.scale(s*zoom[2],s*zoom[2]);g.translate(-zoom[0],-zoom[1]);
 const brass='#c8914f',light='#ffdda0',cyan='#7cfff2',rim='#8a492a',dark='#0a202b',pi=Math.PI;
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
 function pipe(a,b,c,d,on=true){
 l(a,b,c,d,'#663724',15);l(a,b,c,d,'#d3a261',12);l(a,b,c,d,'#12353a',8);
 if(on){g.setLineDash([3,12]);g.lineDashOffset=-t*40;l(a,b,c,d,cyan,5);g.setLineDash([])}}
 function gear(a,b,r,n,rot){
 g.save();g.translate(a,b);g.rotate(rot);for(let k=0;k<n;k++){g.rotate(pi*2/n);metal(-4,-r-5,8,12,true)}
 for(let k=0;k<6;k++){g.rotate(pi/3);metal(-4,-r+6,8,r-6,true)}
 circle(0,0,r-6,'transparent',rim,14);circle(0,0,r-5,'transparent',light,6);nut(0,0,13);g.restore()}
 const theta=angle*4,stroke=Math.cos(theta);
 metal(28,499,1100,21);water14(30,521,1094,12);
 for(const u of [125,350,439,901,973,1096]){metal(u-6,386,12,113,true);metal(u-19,490,38,10)}
 txt('01   RUEDA',93,40);txt('02   FUELLES',295,40);txt('05   TUBOS Y VÁLVULAS',670,32);txt('06   FIGURAS',1036,42);
 metal(28,72,115,9);water14(34,87,102,73);metal(28,69,8,100,true);metal(134,69,8,100,true);metal(26,159,120,11);
 metal(45,168,22,31,true);nut(56,179,7);
 if(water){flow(55,198,47,306,12);flow(107,475,105,520,7);
 for(let n=0;n<30;n++)circle(46+Math.sin(7*n)*((n+t*17)%28),302+(n+t*17)%28,1.8,'#9beafa')}
 metal(120,378,143,18);metal(348,378,742,18);
 g.save();g.translate(125,387);g.rotate(-theta);
 for(let i=0;i<12;i++){g.rotate(pi/6);metal(-5,-99,10,98,true);metal(-23,-111,46,13);metal(13,-109,8,22,true);nut(0,-91,5)}
 for(let r of [78,92]){circle(0,0,r,'transparent',rim,8);circle(0,0,r,'transparent',light,2)}
 nut(0,0,22);g.restore();
 gear(243,387,21,8,-theta);gear(348,387,84,32,angle+pi/32);
 txt('03   REDUCCIÓN 4 : 1',309,275);
 for(let k=0;k<2;k++){
 const u=175+k*113,v=(k?1:-1)*stroke,top=123+v*29;
 pipe(u+85,181,u+85,72,water);pipe(u+85,72,399,72,water);
 for(let r=0;r<8;r++){
 const y=top+(186-top)*r/8;
 box(u+(r%2?6:0),y,88-(r%2?12:0),(186-top)/8+2,grad(u,y,0,(186-top)/8,'#512225','#de8758','#70312c'),3)}
 metal(u-5,top-5,98,10);metal(u-5,182,98,10);
 const cx=u+44,cy=227;
 l(cx,top,cx-21*Math.sin(theta+k*pi),cy-21*Math.cos(theta+k*pi),light,5);
 circle(cx,cy,23,'#193943',brass,4);l(cx,cy,cx-21*Math.sin(theta+k*pi),cy-21*Math.cos(theta+k*pi),light,5);
 nut(cx,cy,6);nut(cx-21*Math.sin(theta+k*pi),cy-21*Math.cos(theta+k*pi),5);nut(cx,top,6)
 }
 const ax=125-21*Math.sin(theta),ay=387-21*Math.cos(theta);
 l(ax,ay,219-21*Math.sin(theta),227-21*Math.cos(theta),light,6);nut(ax,ay,6);
 l(219,227,332,227,light,5);nut(125,387,11);nut(219,227);nut(332,227);
 pipe(399,72,399,214,water);pipe(399,214,442,214,wind);
 circle(399,148,13,dark,light);l(399-(air?0:9),148-(air?9:0),399+(air?0:9),148+(air?9:0),air?cyan:'#ff8672',5);
 metal(428,201,484,28);box(436,208,468,12,wind?'#256d69':dark);
 if(wind)pipe(440,214,900,214);
 box(437,307,465,161,grad(0,307,0,161,'#673821','#efaa57','#ffe3a0','#bb7039','#573023','#28191c','#b86834'),10);
 for(const u of [431,445,895,909])metal(u-5,302,11,171,true);
 for(let n=0;n<32;n++){
 const r=(n-t)*pi/16;if(Math.cos(r)<0)continue;
 const y=387+74*Math.sin(r);l(454,y,887,y,'#45221555',1);
 for(let i=0;i<12;i++)if(x.a[n]>>i&1){
 const u=466+i*37;
 if(x.tie[n]>>i&1)l(u,387+74*Math.sin(r-pi/16),u,y,'#ffdb87',8);
 circle(u,y,5.4,n===j?cyan:light,'#733b20',1.8)}
 }
 for(let i=0;i<12;i++){
 const u=466+37*i,active=mask>>i&1,top=198-143*hz[0]/hz[i],col=active?cyan:light;
 metal(u-12,top,24,198-top,true);metal(u-15,top-3,30,6);metal(u-6,194,12,11,true);
 box(u-8,180,16,6,dark,1);if(active&&wind){
 l(u,198,u,top,cyan,3);for(let p=0;p<3;p++)circle(u,top-7-((t*13+p*5)%15),1.9,cyan)}
 const h=active?232:247;
 const reader=active?387-74*Math.sin((t-j)*pi/16)-10:381;
 l(u,h,u+8,278,col,5);nut(u+8,278,5);
 l(u+8,278,u,reader,col,4);circle(u,reader,5,col,rim);
 box(u-9,h-5,18,8,active?cyan:'#783a21',3);
 if(active)l(u,235,u,202,wind?cyan:light,3);
 box(u-15,286,30,18,dark,4);txt(names[i],u,300,col,13);
 }
 txt('04   CILINDRO MUSICAL',672,493);
 const turn=Math.floor(t/8)%2;
 for(let i=0;i<2;i++){
 const u=978+i*112,live=turn===i,c=i?'#be5942':'#238b85',lift=live?1:0;
 metal(u-30,315,60,18);metal(u-11,332,22,141,true);
 circle(u,387,28,dark,light,2);const cy=387+19*Math.sin(angle*2+i*pi),cx=u+19*Math.cos(angle*2+i*pi);
 l(u,387,cx,cy,light,5);l(cx,cy,u+26,246+19*Math.sin(angle*2+i*pi),light,3);nut(cx,cy,6);nut(u,387);
 txt(i?'Apolo':'Pan',u,106,live?cyan:light,19);
 g.save();g.translate(u,212);if(i)g.scale(-1,1);
 circle(0,-42,30,'#e9b75533',live?cyan:light);
 l(-11,56,-15,98,light,11);l(10,56,15,98,light,11);
 box(-22,-16,44,80,c,13);metal(-24,44,48,8);
 circle(0,-43,19,'#ebb278','#7c4224');circle(7,-45,2,dark);
 for(let p=0;p<7;p++)circle(-17+p*5,-54-7*Math.sin(p/6*pi),6,i?light:'#76432b');
 if(!i){
 const yy=12-lift*47;
 for(let k=0;k<6;k++)metal(11+k*5,yy+k*2,5,44-k*5,true);
 l(-13,-4,22,yy+16,'#efa970',9);l(19,-6,33,yy+22,'#efa970',8)
 }else{
 for(let k=0;k<5;k++)l(14+k*6,-24,14+k*6,30,light,2);
 metal(11,-27,32,6);metal(10,26,35,9);const b=live?Math.sin(t*pi)*14:22;
 l(-15,-4,10,b+5,'#efa970',9);l(8,b+5,45,b-15,light,4)
 }
 g.restore();box(u-45,446,90,27,dark,6);txt(live?'ACTIVO':'EN ESPERA',u,464,live?cyan:'#a6bdbe',13);
 }
 requestAnimationFrame(paint)
}
const pi2=Math.PI*2;
choose(0);requestAnimationFrame(paint)
})();
