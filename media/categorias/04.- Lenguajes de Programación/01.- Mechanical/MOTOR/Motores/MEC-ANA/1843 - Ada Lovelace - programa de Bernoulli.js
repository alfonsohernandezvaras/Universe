(()=>{
'use strict';
const id=s=>document.getElementById(s),$=s=>document.querySelector(s),many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const parts=[
["Tarjetas", "La primera prepara el término inicial. Cada vuelta descuenta un producto y la última guarda la respuesta."], ["Almacén", "Los términos previos se calculan al preparar el ejercicio. B1 en la Nota G corresponde al B2 moderno."], ["Molino", "Multiplica un coeficiente por el valor que recupera del almacén. Los dientes ilustran el ciclo de cálculo."], ["Acumulador", "Comienza con (2n − 1) / (4n + 2). Resta cada producto manteniendo numerador y denominador enteros."], ["Registro", "La última tarjeta escribe el término obtenido. Usa la barra inferior para reconstruir cualquier paso."]];
id('parts').innerHTML=parts.map(([a,b],i)=>`<button data-p="${i}"><i>0${i+1}</i><span><b>${a}</b> · ${b}</span></button>`).join('');
function fit(){const a=$('aside');if(!a.clientHeight)return;for(let n=19;n>=10.5;n-=.5){a.style.fontSize=n+'px';if(a.querySelector('a').getBoundingClientRect().bottom<a.getBoundingClientRect().bottom-10)break}}
onresize=fit;fit();id('notes').onclick=()=>{$('aside').classList.add('open');fit()};id('closeNotes').onclick=()=>$('aside').classList.remove('open');
const modal=$('dialog'),song=id('song'),panel=id('machine'),g=panel.getContext('2d');
const key='Universe.MEC-0016.R22';const bank=[4,1,2,3,5,6,7,8,9,10].map(n=>({name:'n = '+n+'   ·   B'+(2*n-1)+' histórico',code:'N = '+n}));
let modern=false;
id('toggle').onclick=()=>{modern=!modern;id('toggle').textContent=modern?'Índices modernos':'Índices históricos'};
const B=n=>'B'+(2*n-(modern?0:1));
function rat(a,b=1n){
 let x=a<0n?-a:a,y=b;while(y)[x,y]=[y,x%y];return [a/x,b/x]
}
const show=([a,b])=>b===1n?String(a):a+' / '+b;
function binom(n,k){let z=1n;for(let i=1;i<=k;i++)z=z*BigInt(n+1-i)/BigInt(i);return z}
function parse(code){
let m=code.trim().match(/^N\s*=\s*(1[0-6]|[1-9])$/i);if(!m)throw Error('Usa N = 1 hasta N = 16.');
let previous=[],cards=[];
for(let n=1;n<=+m[1];n++){
 let acc=rat(BigInt(2*n-1),BigInt(4*n+2));
 cards=[{label:'Inicio',result:acc}];
 for(let k=1;k<n;k++){
 let c=rat(binom(2*n,2*k),BigInt(2*n-2*k+1)),b=previous[k-1],prod=rat(c[0]*b[0],c[1]*b[1]),prev=acc;
 acc=rat(prev[0]*prod[1]-prod[0]*prev[1],prev[1]*prod[1]);
 cards.push({label:'Ciclo '+k,k,c,b,prod,prev,result:acc})
 }
 cards.push({label:'Guardar',result:acc});previous.push(acc)
}
return cards.map(a=>({...a,n:+m[1],previous}))
}
try{for(let item of JSON.parse(localStorage.getItem(key)||'[]')){parse(item.code);bank.push(item)}}catch{}
let current,deck,t=0,last=0,run=false,slow=false,goal=Infinity,zone=-1,zoom=[0,0,1],creating;
function stop(){run=false;goal=Infinity;id('play').textContent='▶ Ejecutar'}
function reset(){stop();t=0}
function choose(i){reset();current=i;deck=parse(bank[i].code);song.replaceChildren(...bank.map((b,k)=>new Option(String(k+1).padStart(2,'0')+' · '+(k>=10?'(nuevo) ':'')+b.name,k)));song.value=i;
let bar=id('strip');bar.style.gridTemplateColumns='repeat('+deck.length+',1fr)';bar.innerHTML=many(deck.length,i=>'<button title="'+deck[i].label+'"></button>');Array.from(bar.children).forEach((b,i)=>b.onclick=()=>{stop();t=i})}
song.onchange=()=>choose(+song.value);
function start(unit){if(t>=deck.length)t=0;goal=unit?(Math.floor(t*unit)+1)/unit:Infinity;run=true;id('play').textContent='Pausar'}
id('play').onclick=()=>run?stop():start();id('step').onclick=()=>start(1);id('part').onclick=()=>start(4);id('reset').onclick=reset;
id('slow').onclick=()=>id('slow').classList.toggle('on',slow=!slow);
function edit(mode){stop();creating=mode!=='view';let locked=!creating&&current<10;
id('code').value=mode==='new'?'':bank[current].code;id('code').readOnly=locked;id('copy').hidden=creating;id('name').hidden=id('save').hidden=locked;id('name').value=creating?'':bank[current].name;id('msg').textContent=locked?'Crea una versión para editar.':'';if(!modal.open)modal.showModal()}
id('compose').onclick=()=>edit('new');id('matrix').onclick=()=>edit('view');id('copy').onclick=()=>edit('copy');id('exit').onclick=()=>modal.close();
document.onkeydown=e=>{if(e.key==='F8'){e.preventDefault();modal.open?modal.close():edit('view')}};
id('save').onclick=()=>{let name=id('name').value.trim(),code=id('code').value.trim(),i=creating?bank.length:current;if(!name)return id('msg').textContent='Escribe un nombre.';
try{parse(code);let next=bank.slice();next[i]={name,code};localStorage.setItem(key,JSON.stringify(next.slice(10)));bank[i]=next[i];choose(i);modal.close()}catch(e){id('msg').textContent=e.message}};
const points=[[0, 0, 1.7], [253, 0, 1.65], [490, 0, 1.7], [460, 150, 1.6], [190, 216, 1.6]];function focus(n){zone=n;id('closeNotes').click();document.querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('active',+b.dataset.p===n))}
document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>focus(+b.dataset.p));id('home').onclick=()=>focus(-1);panel.onclick=()=>focus(zone<0?3:-1);
function paint(ms){
let dt=Math.min(.09,(ms-last)/1000);last=ms;
if(run){t+=dt*id('flow').value/165*(slow?.25:1);if(t>=goal){t=goal;stop()}if(t>=deck.length){if(run&&id('loop').checked)t=0;else{t=deck.length;stop()}}}
let j=Math.min(Math.floor(t),deck.length-1),p=t-j,h=deck[j],step=Math.min(3,Math.floor(p*4)),mem=step===3?h.after:h.before;
let final=j===deck.length-1,done=step===3,acc=done?h.result:h.prev||(final?h.result:null);
id('phase').textContent=p===1?'Programa terminado':['Preparar','Leer','Calcular','Escribir'][step];
id('beat').textContent='Tarjeta '+(j+1)+' / '+deck.length;
id('status').textContent=final&&done?B(h.n)+' = '+show(h.result):h.label;
Array.from(id('strip').children).forEach((b,i)=>b.className=i===j?'now':i<j?'hit':'');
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
function plate(x,y,w,h){box(x,y,w,h,grad(x,y,0,h,'#81462c','#ffcf81','#8b4827'),13);box(x+3,y+3,w-6,h-6,grad(x,y,0,h,'#17434a','#081e28'),11);for(let a of [x+12,x+w-12])for(let b of [y+12,y+h-12])nut(a,b,4)}
function label(v,x,y,max=220,color=cyan,size=23){g.font='600 '+size+'px monospace';g.fillStyle=color;g.textAlign='center';g.fillText(String(v),x,y,max)}
function roll(v,x,y,w=168){box(x-w/2,y-23,w,46,grad(x,y-23,0,46,'#814320','#f0bd71','#fff0bc','#ad6033'),6);label(v,x,y+7,w-12,dark,21)}
function shaft(x,y,u,v){l(x,y,u,v,rim,13);l(x,y,u,v,light,8);l(x,y+2,u,v+2,brass,4)}
plate(18,22,270,383);plate(309,22,285,383);plate(617,22,522,383);
txt('01   TARJETAS · NOTA G',153,61);txt('02   ALMACÉN',451,61);txt('03   MOLINO ARITMÉTICO',878,61);
for(let i=0;i<5;i++){
 let k=i+Math.max(0,Math.min(j-2,deck.length-5)),y=85+i*60;if(!deck[k])continue;
 box(40,y,226,50,k===j?cyan:'#e4bd80',5);label((k+1)+'   '+deck[k].label,153,y+23,201,dark,17);
 for(let b=0;b<16;b++)if(((k+1)>>(b%5))&1)circle(57+b*13,y+37,3,dark)
}
let base=Math.max(1,Math.min((h.k||1)-2,h.n-5));if(final)base=Math.max(1,h.n-5);
for(let i=0;i<6&&i+base<=h.n;i++){
 let k=base+i,y=103+i*49,hot=k===h.k||final&&k===h.n;
 box(328,y-20,246,41,hot?'#22665e':dark,7);label(B(k),360,y+6,55,hot?cyan:light,19);
 label(k===h.n&&!(final&&done)?'…':show(h.previous[k-1]),477,y+6,178,hot?cyan:'#f2ebcf',19)
}
let a=h.k?show(h.c):final?B(h.n):2*h.n-1,b=h.k?show(h.b):final?'MEM':4*h.n+2;
for(let i=0;i<2;i++){let x=759+i*233;metal(x-7,115,14,114,true);roll(i?b:a,x,102,207)}
gear(810,215,68,26,t*pi);gear(944,215,68,26,-t*pi+.12);
circle(877,214,29,dark,light,2);txt(h.k?'×':final?'→':'÷',877,223,cyan,31);
txt('04   ACUMULADOR',878,321);roll(acc?show(acc):'—',878,361,370);
plate(18,421,1121,111);txt('05   REGISTRO',135,464);label('n = '+h.n,135,502,154);
label(h.k?show(h.c)+' × '+show(h.b)+' = '+(step>=2?show(h.prod):'…'):final?'Escribir en '+B(h.n):'Inicio   (2n − 1) / (4n + 2)',679,462,862,light,21);
label(h.k?show(h.prev)+' − ('+(step>=2?show(h.prod):'…')+') = '+(done?show(h.result):'…'):final?'B'+(2*h.n-1)+' histórico  ·  B'+(2*h.n)+' moderno  =  '+(done?show(h.result):'…'):a+' / '+b+' = '+(done?show(h.result):'…'),679,505,860)
 requestAnimationFrame(paint)
}
const pi2=Math.PI*2;
choose(0);requestAnimationFrame(paint)
})();
