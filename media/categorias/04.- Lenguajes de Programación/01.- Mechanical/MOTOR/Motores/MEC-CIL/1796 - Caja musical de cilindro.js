(()=>{
'use strict';
const id=s=>document.getElementById(s),$=s=>document.querySelector(s),many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const parts=[
["Muelle", "Al desenrollarse, la espiral entrega energía. El modelo supone cuerda suficiente para repetir la pieza."], ["Transmisión", "Los engranajes llevan el movimiento al eje. El control de rpm representa la velocidad regulada."], ["Cilindro", "Cada vuelta lee 32 columnas. Una pista por nota permite colocar varias clavijas en paralelo."], ["Contacto", "Una clavija flexiona el extremo de la lámina y lo suelta al pasar por la línea de lectura."], ["Peine", "Cada lámina vibra a su frecuencia. Las más cortas producen agudos y el sonido se extingue tras el ataque."]];
id('parts').innerHTML=parts.map(([a,b],i)=>`<button data-p="${i}"><i>0${i+1}</i><span><b>${a}</b> · ${b}</span></button>`).join('');
function fit(){const a=$('aside');if(!a.clientHeight)return;for(let n=19;n>=10.5;n-=.5){a.style.fontSize=n+'px';if(a.querySelector('a').getBoundingClientRect().bottom<a.getBoundingClientRect().bottom-10)break}}
onresize=fit;fit();id('notes').onclick=()=>{$('aside').classList.add('open');fit()};id('closeNotes').onclick=()=>$('aside').classList.remove('open');
const names='Do5 Re5 Mi5 Fa5 Sol5 La5 Si5 Do6 Re6 Mi6 Fa6 Sol6'.split(' '),hz=[0,2,4,5,7,9,11,12,14,16,17,19].map(n=>523.251*2**(n/12));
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
['Cuatro pulsos','13581358 24692469 357a9b7a 8-5-8---',104]
];
const key='Universe.MEC-0012.R20',bank=pieces.map(([name,line,bpm],k)=>{
 const a=Array(32).fill(0),tie=a.slice();let last=0;
 [...line.replaceAll(' ','')].slice(0,32).forEach((c,j)=>{
 if(c==='-'){a[j]=0}else{last=1<<(parseInt(c,16)-1);a[j]=last}
 if(j%4===0){const bass=[0,1,0,1,2,3,4,0,1,0,3,4][Math.log2(last)];a[j]|=1<<bass}
 });if(k===9)a.forEach((_,j)=>a[j]=j%8?0:1<<(j/8*2));return {name,a,tie,bpm}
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
function playMask(mask,hold){
 if(!ac)return;clearTimeout(timer);let now=ac.currentTime;
 if(mask===undefined){for(let o of voices.keys())o.stop();voices.clear();return}
 hz.forEach((f,i)=>{if(mask>>i&1)[1,2.01,4.16].forEach((n,k)=>{let o=ac.createOscillator(),a=ac.createGain();o.frequency.value=f*n;a.gain.setValueAtTime(.15/(1+k),now);a.gain.exponentialRampToValueAtTime(.0001,now+1.6/(k+1));o.connect(a).connect(bus);voices.set(o,true);o.onended=()=>voices.delete(o);o.start();o.stop(now+1.7)})})
}
function pause(){run=false;id('play').textContent='▶ Reproducir';playMask()}
function soundAt(j,hold=false){let x=bank[current];playMask(air&&water?x.a[j]:0,hold?x.tie[j]:0)}
function seek(j){pause();t=j;audio();soundAt(j);timer=setTimeout(()=>playMask(),420)}
function choose(i){pause();current=i;t=0;song.replaceChildren(...bank.map((x,n)=>new Option(String(n+1).padStart(2,'0')+' · '+(n>=10?'(nuevo) ':'')+x.name,n)));song.value=i;
 id('strip').innerHTML=many(32,j=>`<button title="Paso ${j+1}" aria-label="Paso ${j+1}"></button>`);Array.from(id('strip').children).forEach((b,j)=>b.onclick=()=>seek(j))}
song.onchange=()=>choose(+song.value);
id('play').onclick=()=>{if(run)return pause();audio();run=true;id('play').textContent='Pausar';soundAt(Math.floor(t))};
id('step').onclick=()=>{if(water)seek((Math.floor(t)+1)%32)};
function switches(){id('air').textContent=air?'Separar peine':'Acoplar peine';id('air').classList.toggle('off',!air);id('slow').classList.toggle('on',slow);playMask()}
id('air').onclick=()=>{air=!air;switches();if(air&&run&&12===11)soundAt(Math.floor(t))};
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
 else{draft.a[j]&=~bit;draft.tie[j]&=~bit;if(j<31)draft.tie[j+1]&=~bit}
 matrix();audio();playMask(draft.a[j]);timer=setTimeout(()=>playMask(),330)
};
function editor(kind){
 pause();stopPreview();creating=kind!=='view';edit=creating||current>=10;
 draft=kind==='new'?{a:Array(32).fill(0),tie:Array(32).fill(0),bpm:96}:JSON.parse(JSON.stringify(bank[current]));
 page=kind==='new'?0:Math.floor(t/16);
 id('title').textContent=edit?'Programar el cilindro':draft.name;
id('info').textContent=edit?'Pulsa para poner o quitar una clavija.':'Crea una versión para modificar la pieza.'; id('save').hidden=id('name').hidden=!edit;id('copy').hidden=creating;id('name').value=creating?'':draft.name;id('msg').textContent='';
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
 id('listen').textContent='Detener';pulse();preview=setInterval(pulse,60000/32/id('flow').value)
};
id('save').onclick=()=>{
 const name=id('name').value.trim();if(!edit||!name)return id('msg').textContent='Escribe un nombre.';
 const next=bank.slice(),i=creating?bank.length:current;next[i]={...draft,name};
 try{localStorage.setItem(key,JSON.stringify(next.slice(10)))}catch{return id('msg').textContent='El navegador bloqueó el guardado local.'}
 bank[i]=next[i];modal.close();choose(i)
};
let zone=-1,zoom=[0,0,1];
const points=[[0, 0, 1.85], [0, 145, 1.7], [325, 0, 1.36], [350, 125, 1.4], [340, 180, 1.4]];function focus(i){zone=i;document.querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('active',+b.dataset.p===i));id('closeNotes').click()}
id('home').onclick=()=>focus(-1);document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>focus(+b.dataset.p));
panel.onclick=e=>{
 const r=panel.getBoundingClientRect(),z=Math.min(r.width/1160,r.height/550),x=(e.clientX-r.left-r.width/2)/z+580,y=(e.clientY-r.top-r.height/2)/z+275;
focus(zone>=0?-1:x<335?y<265?0:1:y<220?2:y<315?3:4)};
function paint(ms){
 const dt=Math.min(.09,(ms-lastMs)/1000);lastMs=ms;
const speed=32*id('flow').value/60*(slow?.25:1),x=bank[current]; if(run&&water){
 const old=Math.floor(t);t+=dt*speed;
 if(t>=32){t-=32;if(!id('loop').checked){pause();t=0}}
 if(run&&old!==Math.floor(t))soundAt(Math.floor(t),true)
 }
 const j=Math.floor(t),mask=x.a[j],angle=t*pi2/32,wind=water&&air;
 id('phase').textContent=(t*11.25).toFixed(1)+'° · '+(water?60*speed/32:0)+' rpm';
 id('beat').textContent='Paso '+(j+1)+' / 32';
 id('status').textContent=!water?'Rueda detenida':!air?'Peine separado':names.filter((n,i)=>mask>>i&1).join(' · ')||'Silencio';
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
box(26,24,1108,503,grad(0,20,0,508,'#85442c','#442219','#8e5430'),25);
box(44,42,1072,467,grad(0,42,0,467,'#301d1a','#0c2029','#36201a'),15);
for(let a of [56,1103])for(let b of [54,494])nut(a,b);
metal(89,161,999,18);
circle(177,179,99,dark,brass,9);
g.beginPath();for(let a=0;a<51;a+=.05)g.lineTo(177+(8+a*1.64)*Math.cos(a+angle),179+(8+a*1.64)*Math.sin(a+angle));g.strokeStyle=light;g.lineWidth=3;g.stroke();nut(177,179,18);
txt('01    MUELLE',178,68);
gear(178,348,70,32,-angle);gear(272,288,42,20,angle*1.6);gear(301,188,62,30,-angle);
txt('02    TRANSMISIÓN',189,462);
box(356,77,706,186,grad(0,77,0,186,'#582d20','#bd7137','#ffdc8a','#ab5a2a','#572e23','#251619'),13);
for(let a of [350,365,1042,1057])metal(a,70,13,201);
txt('03    CILINDRO DE CLAVIJAS',705,64);
let offset=air?0:32;
for(let i=0;i<12;i++){
 let u=405+i*56;
 l(u,82,u,257,'#59391d88',1);
 for(let k=0;k<32;k++){
 let a=(t-k)*pi2/32+1.32;if(Math.cos(a)<0||!(x.a[k]>>i&1))continue;
 let y=170+93*Math.sin(a);l(u,y,u,y+15*Math.sin(a),light,6);circle(u,y+15*Math.sin(a),5,air&&k===j?cyan:brass,rim)}
 let age=t-j,on=air&&(mask>>i&1),q=air&&(x.a[(j+1)%32]>>i&1)?Math.max(0,age-.45)*15:0;
 let y=274+offset+q+(on&&run?Math.sin(ms*.12)*7*(1-age):0),end=439-8*i+offset;
 box(u-19,y,38,end-y,grad(u-19,0,38,0,'#405763',on?cyan:'#daebe4','#738792','#20323c'),3);
 box(u-23,end-4,46,448+offset-end,'#795333',4);nut(u,end+4);txt(names[i],u,466+offset,on?cyan:light,15)
}
metal(378,444+offset,658,7);txt('05    PEINE AFINADO',708,offset?535:494);
g.save();g.translate(1093,270);g.rotate(-pi/2);txt('04    CONTACTO',0,0,cyan);g.restore()
 requestAnimationFrame(paint)
}
const pi2=Math.PI*2;
choose(0);requestAnimationFrame(paint)
})();
