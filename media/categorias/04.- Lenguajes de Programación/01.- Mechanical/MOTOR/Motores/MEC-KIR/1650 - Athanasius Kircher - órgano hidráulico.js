(()=>{
'use strict';
const id=s=>document.getElementById(s),$=s=>document.querySelector(s),many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const parts=[
['Entrada de agua','El agua desciende por una tubería y arrastra aire. Las burbujas llegan al fondo de la cámara.'],
['Cámara eólica','El aire se separa del agua y asciende por tabiques perforados que retienen gotas. Sale por el conducto superior.'],
['Rueda','El agua de la cámara sale por abajo e impulsa las paletas. Un desvío experimental permite detener solo la rueda.'],
['Transmisión','El piñón mueve una rueda dentada mayor. Cuatro giros del eje motor hacen avanzar una vuelta del cilindro en este modelo.'],
['Cilindro','Las clavijas mueven palancas conectadas a las válvulas. Una barra mantiene la apertura durante varios pasos.'],
['Tubos','El aire entra en la caja de viento. Solo suenan los tubos con válvula abierta. Los más largos producen las notas graves.']
];
id('parts').innerHTML=parts.map(([a,b],i)=>`<button data-p="${i}"><i>0${i+1}</i><span><b>${a}</b> · ${b}</span></button>`).join('');
function fit(){const a=$('aside');if(!a.clientHeight)return;for(let n=19;n>=10.5;n-=.5){a.style.fontSize=n+'px';if(a.querySelector('a').getBoundingClientRect().bottom<a.getBoundingClientRect().bottom-10)break}}
onresize=fit;fit();id('notes').onclick=()=>{$('aside').classList.add('open');fit()};id('closeNotes').onclick=()=>$('aside').classList.remove('open');
const names='Do3 Re3 Mi3 Fa3 Sol3 La3 Si3 Do4 Re4 Mi4 Fa4 Sol4'.split(' '),hz=[0,2,4,5,7,9,11,12,14,16,17,19].map(n=>130.8128*2**(n/12));
const pieces=[
['Preludio de la fuente','13585313 24696424 357a7535 8-5-1---',96],
['Campanas de Roma','858a858a 969b969b a757a757 8-5-8---',106],
['Danza del Quirinal','56898653 45787542 34676543 21231---',116],
['Coral del jardín','8-a-c-a- 9-b-a-8- 6-8-5-7- 8-------',76],
['Aire entre columnas','678a9865 56798754 45687653 3456543-',100],
['Ecos de la gruta','a-98a-98 9-879-87 8-768-76 5-3-1---',84],
['Ronda hidráulica','13586531 24697642 357a8753 468b9864',112],
['La rueda de bronce','15153535 26264646 37375757 8-5-8---',108],
['Toccata del agua','12345678 9abcba98 76543212 3454321-',120],
['Círculo sin fin','8---5678 9-876-54 3456789a 9876588-',90]
];
const key='Universe.MEC-0004.R16',bank=pieces.map(([name,line,bpm],k)=>{
 const a=Array(32).fill(0),tie=a.slice();let last=0;
 [...line.replaceAll(' ','')].slice(0,32).forEach((c,j)=>{
 if(c==='-'){a[j]=tie[j]=last}else{last=1<<(parseInt(c,16)-1);a[j]=last}
 if(j%4===0){const bass=[0,1,0,1,2,3,4,0,1,0,3,4][Math.log2(last)];a[j]|=1<<bass}
 });if(k===9)tie[0]|=1<<7;return {name,a,tie,bpm}
});
try{for(const x of JSON.parse(localStorage.getItem(key)||'[]'))if(typeof x?.name==='string'&&[x.a,x.tie].every(a=>Array.isArray(a)&&a.length===32&&a.every(n=>Number.isInteger(n)&&n>=0&&n<=4095)))bank.push({...x,bpm:Number.isInteger(x.bpm)&&x.bpm>=60&&x.bpm<=130?x.bpm:96})}catch{}
let diverted=false,pressure=1,clock=0;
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
id('step').onclick=()=>{if(water&&!diverted)seek((Math.floor(t)+1)%32)};
function switches(){
 for(const [k,v,n] of [['water',water,'agua'],['air',air,'aire']]){id(k).textContent=(v?'Cortar ':'Abrir ')+n;id(k).classList.toggle('off',!v)}
 id('slow').classList.toggle('on',slow);id('step').disabled=!water||diverted;id('divert').textContent=diverted?'Acoplar rueda':'Desviar chorro';id('divert').classList.toggle('off',diverted);
 if(run)playMask(water&&air?bank[current].a[Math.floor(t)]:0,4095);else playMask()
}
id('divert').onclick=()=>{diverted=!diverted;switches()};id('water').onclick=()=>{water=!water;switches()};id('air').onclick=()=>{air=!air;switches()};
id('slow').onclick=()=>{slow=!slow;id('slow').classList.toggle('on',slow)};
id('reset').onclick=()=>{pause();t=0;water=air=true;slow=diverted=false;pressure=1;clock=0;switches();focus(-1)};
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
 else if((draft.a[(j+31)%32]&bit)&&!(draft.tie[j]&bit))draft.tie[j]|=bit;
 else{draft.a[j]&=~bit;draft.tie[j]&=~bit;draft.tie[(j+1)%32]&=~bit}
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
const points=[[0,0,1.85],[0,0,2.35],[0,240,1.75],[155,241,1.75],[468,225,1.65],[450,0,1.62]];
function focus(i){zone=i;document.querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('active',+b.dataset.p===i));id('closeNotes').click()}
id('home').onclick=()=>focus(-1);document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>focus(+b.dataset.p));
panel.onclick=e=>{
 const r=panel.getBoundingClientRect(),z=Math.min(r.width/1160,r.height/550),x=(e.clientX-r.left-r.width/2)/z+580,y=(e.clientY-r.top-r.height/2)/z+275;
 focus(zone>=0?-1:x<110?0:x<525?(y<285?1:x<360?2:3):y<280?5:4)
};
function paint(ms){
 const dt=Math.min(.09,(ms-lastMs)/1000);lastMs=ms;
 const x=bank[current],speed=x.bpm/30*id('flow').value/100*(slow?.25:1);
 const rate=+id('flow').value/100;
 const demand=x.a[Math.floor(t)].toString(2).split('1').length-1;
 const target=water&&air?Math.min(1,Math.sqrt(rate)/(1+.055*Math.max(0,demand-1))):0;
 pressure+=(target-pressure)*(1-Math.exp(-dt*6));
 if(run&&bus)bus.gain.setTargetAtTime(pressure*id('vol').value/100,ac.currentTime,.04);
 if(run&&water)clock+=dt*rate*(slow?.25:1);
 if(run&&water&&!diverted){
 const old=Math.floor(t);t+=dt*speed;
 if(t>=32){t-=32;if(!id('loop').checked){pause();t=0}}
 if(run&&old!==Math.floor(t))soundAt(Math.floor(t),true)
 }
 const j=Math.floor(t),mask=x.a[j],angle=t*pi2/32,wind=water&&air;
 id('phase').textContent=(t*11.25).toFixed(1)+'° · '+(water&&!diverted?Math.round(60*speed/2):0)+' PPM';
 id('beat').textContent='Paso '+(j+1)+' · Viento '+Math.round(pressure*100)+' %';
 id('status').textContent=!water?'Rueda detenida':!air?'Aire cerrado':diverted?'Rueda desacoplada':names.filter((n,i)=>mask>>i&1).join(' · ')||'Silencio';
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
 function flow(x,y,u,v,w){g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+u)/2,y,u,v);g.strokeStyle='#148cbb';g.lineWidth=w;g.stroke();g.setLineDash([10,6]);g.lineDashOffset=-clock*175;g.lineWidth=w*.5;g.strokeStyle='#b0faff';g.stroke();g.setLineDash([])}
 box(-80,-80,1320,720,grad(0,0,0,550,'#0c2732','#153843','#0a1e29'));
 for(let i=0;i<1160;i+=22)l(i,0,i,550,'#9fe1da0c',1);
 for(let i=0;i<550;i+=22)l(0,i,1160,i,'#9fe1da0c',1);
 g.lineCap='round';
 function pipe(a,b,c,d,on=true){
 l(a,b,c,d,'#663724',15);l(a,b,c,d,'#d3a261',12);l(a,b,c,d,'#12353a',8);
 if(on){g.setLineDash([3,12]);g.lineDashOffset=-clock*92;l(a,b,c,d,cyan,5);g.setLineDash([])}}
 function gear(a,b,r,n,rot){
 g.save();g.translate(a,b);g.rotate(rot);for(let k=0;k<n;k++){g.rotate(pi*2/n);metal(-4,-r-5,8,12,true)}
 for(let k=0;k<6;k++){g.rotate(pi/3);metal(-4,-r+6,8,r-6,true)}
 circle(0,0,r-6,'transparent',rim,14);circle(0,0,r-5,'transparent',light,6);nut(0,0,13);g.restore()}
 const theta=angle*4;
 metal(24,501,1110,18);water14(26,522,1106,13);
 for(const u of [256,483,602,1066]){metal(u-6,386,12,115,true);metal(u-19,491,38,10)}
 txt('01   AGUA',78,30);txt('02   CÁMARA EÓLICA',302,30);txt('06   TUBOS Y VÁLVULAS',833,27);
 const blue='#74dfff';
 function sluice(a,b,c,d){
 l(a,b,c,d,rim,22);l(a,b,c,d,light,17);l(a,b,c,d,dark,13);
 if(water)flow(a,b,c,d,11)}
 water14(28,57,103,54);metal(22,45,9,75,true);metal(131,45,9,75,true);metal(19,110,124,10);
 sluice(79,120,79,225);sluice(79,225,200,225);
 circle(79,166,16,dark,light,3);l(79-(water?0:10),166-(water?10:0),79+(water?0:10),166+(water?10:0),water?blue:'#f29366',5);
 metal(170,74,207,188);box(177,82,193,172,grad(0,82,0,172,'#12313a','#26555b','#12242b'),10);
 water14(177,183,193,71);
 l(165,225,206,225,blue,9);
 for(const y of [121,154]){
 metal(177,y,193,9);
 for(let k=0;k<10;k++)box(183+k*19,y,6,9,dark,2)}
 if(water)for(let n=0;n<55;n++){
 const h=(n*31+clock*64)%158,y=245-h,u=189+(n*41)%163+Math.sin(n+h/18)*6;
 circle(u,y,1+n%4*.69,'#76ffe946',y>184?'#b1faff':cyan,1)}
 pipe(306,79,306,57,water);pipe(306,57,549,57,water);pipe(549,57,549,214,wind);pipe(549,214,604,214,wind);
 circle(549,145,15,dark,light,3);l(549-(air?0:10),145-(air?10:0),549+(air?0:10),145+(air?10:0),air?cyan:'#ff8672',5);
 txt('AIRE',464,42,cyan,14);
 circle(460,151,52,dark,'#b87742',6);circle(460,151,47,'#133541',light,2);
 for(let n=0;n<11;n++){const r=pi*(1+n/10);l(460+35*Math.cos(r),151+35*Math.sin(r),460+41*Math.cos(r),151+41*Math.sin(r),cyan,2)}
 l(460,151,460-32*Math.cos(pi*pressure),151-32*Math.sin(pi*pressure),light,4);nut(460,151,6);txt(Math.round(pressure*100)+' %',460,180,cyan,16);txt('VIENTO RELATIVO',460,229,cyan,13);
 metal(181,252,21,24,true);nut(191,265,8);
 if(water){
 if(diverted){flow(190,275,98,316,11);flow(98,316,98,520,10)}
 else{flow(190,275,174,314,12);flow(231,481,236,520,7);
 for(let n=0;n<23;n++)circle(174+Math.sin(7*n)*((n+clock*30)%23),310+(n+clock*30)%23,1.6,blue)}}
 txt('03   RUEDA',69,427);txt(diverted?'Desvío':'motriz',69,450,diverted?cyan:light,15);
 metal(256,378,123,18);metal(484,378,615,18);
 g.save();g.translate(256,387);g.rotate(-theta);
 for(let i=0;i<12;i++){g.rotate(pi/6);metal(-5,-99,10,98,true);metal(-23,-111,46,13);metal(13,-109,8,22,true);nut(0,-91,5)}
 for(let r of [78,92]){circle(0,0,r,'transparent',rim,8);circle(0,0,r,'transparent',light,2)}
 nut(0,0,22);g.restore();

 gear(379,387,21,8,-theta);gear(484,387,84,32,angle+pi/32);
 txt('04   REDUCCIÓN 4 : 1',466,274);
 g.save();g.translate(164,0);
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
 l(u,198,u,top,cyan,3);for(let p=0;p<3;p++)circle(u,top-7-((clock*32+p*5)%15),1.9,cyan)}
 const h=active?232:247;
 const reader=active?387-74*Math.sin((t-j)*pi/16)-10:381;
 l(u,h,u+8,278,col,5);nut(u+8,278,5);
 l(u+8,278,u,reader,col,4);circle(u,reader,5,col,rim);
 box(u-9,h-5,18,8,active?cyan:'#783a21',3);
 if(active)l(u,235,u,202,wind?cyan:light,3);
 box(u-15,286,30,18,dark,4);txt(names[i],u,300,col,13);
 }
 txt('05   CILINDRO MUSICAL',672,493);

 g.restore();
 requestAnimationFrame(paint)
}
const pi2=Math.PI*2;
choose(0);requestAnimationFrame(paint)
})();
