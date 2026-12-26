(()=>{
'use strict';
const id=s=>document.getElementById(s),$=s=>document.querySelector(s),many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const parts=[
["Programa", "El relieve de las levas coordina los movimientos. Aquí se representa con una matriz de 32 posiciones."], ["Intérprete", "La figura acompaña la interpretación con pequeños movimientos de cabeza y torso."], ["Manos", "Los dedos articulados transmiten la fuerza. Las manos se desplazan para alcanzar las teclas extremas."], ["Teclado", "Una tecla hundida abre el paso de aire. Dos teclas simultáneas producen un intervalo."], ["Tubos", "El aire alimenta la columna sonora. El tubo más largo da la nota más grave."]];
id('parts').innerHTML=parts.map(([a,b],i)=>`<button data-p="${i}"><i>0${i+1}</i><span><b>${a}</b> · ${b}</span></button>`).join('');
function fit(){const a=$('aside');if(!a.clientHeight)return;for(let n=19;n>=10.5;n-=.5){a.style.fontSize=n+'px';if(a.querySelector('a').getBoundingClientRect().bottom<a.getBoundingClientRect().bottom-10)break}}
onresize=fit;fit();id('notes').onclick=()=>{$('aside').classList.add('open');fit()};id('closeNotes').onclick=()=>$('aside').classList.remove('open');
const names='Do3 Re3 Mi3 Fa3 Sol3 La3 Si3 Do4 Re4 Mi4 Fa4 Sol4'.split(' '),hz=[0,2,4,5,7,9,11,12,14,16,17,19].map(n=>130.8128*2**(n/12));
const pieces=[
['Himno a la alegría','aabccba9 889aa-99 aabccba9 889a9-88',100],
['Estrellita','1155665- 4433221- 5544332- 5544332-',86],
['Fray Santiago','12311231 345-345- 565431-- 565431--',110],
['Escala del jardín','12345678 9abcba98 76543212 3454321-',92],
['Danza de salón','56789876 5678985- 689a9865 6787655-',118],
['Respuesta del eco','8-a-c-a- 9-b-a-8- 7689ab98 7654321-',82],
['Pavana de invierno','6-8-7-6- 5-6-4-3- 45678654 3-5-6---',72],
['Ronda de los relojes','13585315 24696426 357a7537 468b8651',112],
['Agua entre las piedras','8-989-87 6-756-54 3-435-67 8-5-1---',90],
['Final de gala','13581358 24692469 357a9b7a 8-5-8---',104]
];
const key='Universe.MEC-0011.R20',bank=pieces.map(([name,line,bpm],k)=>{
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
function switches(){id('air').textContent=air?'Elevar manos':'Bajar manos';id('air').classList.toggle('off',!air);id('slow').classList.toggle('on',slow);playMask()}
id('air').onclick=()=>{air=!air;switches();if(air&&run&&11===11)soundAt(Math.floor(t))};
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
 id('title').textContent=edit?'Programar las levas':draft.name;
 id('info').textContent=edit?'Pulsa para añadir una nota. Si la nota anterior está activa, vuelve a pulsar para alargarla. Otra pulsación la borra.':'Cada columna equivale a 11,25° de giro. Crea una versión para modificar la pieza.';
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
const points=[[0, 200, 1.6], [0, 0, 1.7], [340, 144, 1.4], [390, 266, 1.55], [390, 0, 1.5]];function focus(i){zone=i;document.querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('active',+b.dataset.p===i));id('closeNotes').click()}
id('home').onclick=()=>focus(-1);document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>focus(+b.dataset.p));
panel.onclick=e=>{
 const r=panel.getBoundingClientRect(),z=Math.min(r.width/1160,r.height/550),x=(e.clientX-r.left-r.width/2)/z+580,y=(e.clientY-r.top-r.height/2)/z+275;
focus(zone>=0?-1:x<380?y<280?1:0:y<200?4:y<392?2:3)};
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
 id('status').textContent=!water?'Rueda detenida':!air?'Manos elevadas':names.filter((n,i)=>mask>>i&1).join(' · ')||'Silencio';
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
 box(-80,-80,1320,720,grad(0,0,0,550,'#0c2732','#153843','#0a1e29'));
 for(let i=0;i<1160;i+=22)l(i,0,i,550,'#9fe1da0c',1);
 for(let i=0;i<550;i+=22)l(0,i,1160,i,'#9fe1da0c',1);
 g.lineCap='round';
 function gear(a,b,r,n,rot){
 g.save();g.translate(a,b);g.rotate(rot);for(let k=0;k<n;k++){g.rotate(pi*2/n);metal(-4,-r-5,8,12,true)}
 for(let k=0;k<6;k++){g.rotate(pi/3);metal(-4,-r+6,8,r-6,true)}
 circle(0,0,r-6,'transparent',rim,14);circle(0,0,r-5,'transparent',light,6);nut(0,0,13);g.restore()}
let wave=Math.sin(angle*4),dy=wave*4;
box(41,290,300,210,'#492821',18);metal(50,295,282,14);metal(47,485,292,15);
for(let k=0;k<3;k++){let a=106+k*83;gear(a,409,42,20,angle*(k===1?-1:1));circle(a+13*Math.cos(angle+k),409+13*Math.sin(angle+k),26,brass,light);nut(a,409);metal(a-5,320,10,60+14*Math.sin(angle+k),true)}
txt('01    LEVAS DE PROGRAMA',195,527);
g.save();g.translate(186,154+dy);g.rotate(.06*wave);
box(-107,60,216,86,grad(-100,60,210,0,'#103e49','#397e83','#122932'),37);
for(let k=0;k<12;k++)circle(-73+k*13,66+Math.sin(k/11*pi)*31,14,'#eddbba',brass,1);
for(let k=0;k<18;k++)circle(84*Math.cos(k*.35),91*Math.sin(k*.35)-12,21,grad(0,-110,0,198,'#fff7dc','#a78564'),light,1);
circle(0,-6,76,grad(-55,-51,90,127,'#fff0d5','#c48561'),brass);
for(let k=-1;k<=1;k+=2){circle(k*30,0,8,'#fff3d5');circle(k*30+4,2+wave,5,dark);circle(k*42,25,12,'#bc563957')}
for(let k=-3;k<=3;k++)circle(k*19,-70+k*k*2,17,'#ecdcb8',light);
l(3,6,7,18,rim,2);l(-10,37,12,36,'#893832',4);nut(0,114);g.restore();
txt('02    INTÉRPRETE',190,29);
box(365,198,753,49,'#653322',8);metal(360,194,762,13);metal(360,239,762,10);
box(358,375,768,128,'#512d22',10);metal(354,493,775,12);
let fingers=[];
for(let i=0;i<12;i++){
 let u=407+i*61,on=!!(mask>>i&1),hit=on&&air,h=157*hz[0]/hz[i],y=383+(hit?12:0);
 box(u-18,194-h,36,h,grad(u-18,0,36,0,'#3f5058','#d4e5df','#839696','#283d47'),5);
 metal(u-21,190-h,42,8);box(u-11,175,22,7,hit?cyan:dark);circle(u,223,8,hit?cyan:dark,brass);
 if(hit){for(let k=0;k<3;k++)circle(u,182-h-((t*38+k*8)%24),3,cyan);l(u,244,u,y,cyan,2)}
 box(u-29,y,58,94,hit?'#69e5d2':grad(0,y,0,96,'#bc9d7a','#fff7dd','#d8c49e'),4);txt(names[i],u,y+82,dark);
 if(i<11&&![2,6,9].includes(i))box(u+20,379,20,50,'#10212b',3);
 fingers.push([u,y+53-(on?0:32)-(air?0:53),on])
}
txt('05    TUBOS DEL ÓRGANO',837,59);txt('04    TECLAS Y VÁLVULAS',740,529);
function rod(a,b,c,d,w){l(a,b,c,d,'#47291e',w+5);l(a,b,c,d,brass,w);l(a,b-3,c,d-3,light,3);nut(a,b,w*.68)}
for(let k=0;k<2;k++){
 let start=k*6,shift=Number(fingers[start+5][2]&&!fingers[start][2]),cx=407+(start+2+shift)*61,cy=310-(air?0:49);
 rod(265,253,cx-45,cy-32,24);rod(cx-45,cy-32,cx,cy,22);
 box(cx-112,cy-12,224,36,grad(0,cy-12,0,36,light,brass,rim),16);
 for(let j=0;j<6;j++){
 let [u,y,on]=fingers[start+j];if(!on&&(j<shift||j>shift+4))continue;
 let a=cx+(j-2-shift)*49,b=(a+u)/2;rod(a,cy+13,b,y-41,13);rod(b,y-41,u,y,11);circle(u,y,9,on&&air?cyan:light,rim)}
}
txt('03    MANOS',1019,287)
 requestAnimationFrame(paint)
}
const pi2=Math.PI*2;
choose(0);requestAnimationFrame(paint)
})();
