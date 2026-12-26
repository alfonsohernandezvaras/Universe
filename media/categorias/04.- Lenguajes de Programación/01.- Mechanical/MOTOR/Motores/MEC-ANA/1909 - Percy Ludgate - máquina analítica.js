(()=>{
'use strict';
const id=s=>document.getElementById(s),$=s=>document.querySelector(s),many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const parts=[
["Lanzaderas", "Cada posición decimal tiene una varilla. El recorrido representa la cifra. Las dos seleccionadas se iluminan."], ["Índices", "La tabla asigna un recorrido a cada cifra. Dos desplazamientos sumados identifican el producto sin ambigüedad."], ["Lectura", "El mecanismo consulta la salida asociada a la suma. Por ejemplo, 3 y 4 dan índices 7 y 2. La posición 9 devuelve 12."], ["Peso decimal", "Una decena por otra decena equivale a cien unidades. El desplazamiento multiplica cada producto por su peso."], ["Acumulador", "Cada paso suma un producto desplazado. Al terminar, el registro muestra el resultado de la multiplicación."]];
id('parts').innerHTML=parts.map(([a,b],i)=>`<button data-p="${i}"><i>0${i+1}</i><span><b>${a}</b> · ${b}</span></button>`).join('');
function fit(){const a=$('aside');if(!a.clientHeight)return;for(let n=19;n>=10.5;n-=.5){a.style.fontSize=n+'px';if(a.querySelector('a').getBoundingClientRect().bottom<a.getBoundingClientRect().bottom-10)break}}
onresize=fit;fit();id('notes').onclick=()=>{$('aside').classList.add('open');fit()};id('closeNotes').onclick=()=>$('aside').classList.remove('open');
const modal=$('dialog'),song=id('song'),panel=id('machine'),g=panel.getContext('2d');
const key='Universe.MEC-0017.R22';let table=false;id('toggle').onclick=()=>{table=!table;id('toggle').classList.toggle('on',table)};
const idx=[50,0,1,7,2,23,8,33,3,14],lookup=new Map();
idx.forEach((x,a)=>idx.forEach((y,b)=>{if(lookup.has(x+y)&&lookup.get(x+y)!==a*b)throw Error('Índice ambiguo');lookup.set(x+y,a*b)}));
const bank=[[23,14],[3,4],[7,8],[99,99],[105,32],[1000,8],[1234,56],[2026,12],[9999,9999],[0,42]].map(([a,b])=>({name:a+' × '+b,code:'MUL '+a+' '+b}));
function parse(code){
let m=code.trim().match(/^MUL\s+(\d{1,4})\s+(\d{1,4})$/i);
if(!m)throw Error(code.includes('=')?'Tarjetas de Babbage incompatibles con Ludgate. Usa MUL 23 14.':'Usa MUL y dos enteros de hasta cuatro cifras.');
let [a,b]=m.slice(1).map(x=>[...String(+x)].reverse().map(Number)),acc=0,cards=[];
b.forEach((y,v)=>a.forEach((x,u)=>{
let sum=idx[x]+idx[y],prod=lookup.get(sum),weight=10**(u+v),prev=acc;acc+=prod*weight;
cards.push({a,b,x,y,u,v,sum,prod,weight,prev,result:acc,label:x+' × '+y+' · peso '+weight})
}));return cards}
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
const points=[[0, 0, 1.75], [320, 0, 1.65], [510, 0, 1.75], [420, 180, 1.55], [210, 190, 1.55]];function focus(n){zone=n;id('closeNotes').click();document.querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('active',+b.dataset.p===n))}
document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>focus(+b.dataset.p));id('home').onclick=()=>focus(-1);panel.onclick=()=>focus(zone<0?3:-1);
function paint(ms){
let dt=Math.min(.09,(ms-last)/1000);last=ms;
if(run){t+=dt*id('flow').value/165*(slow?.25:1);if(t>=goal){t=goal;stop()}if(t>=deck.length){if(run&&id('loop').checked)t=0;else{t=deck.length;stop()}}}
let j=Math.min(Math.floor(t),deck.length-1),p=t-j,h=deck[j],step=Math.min(3,Math.floor(p*4)),mem=step===3?h.after:h.before;
let done=step===3,acc=done?h.result:h.prev;
id('phase').textContent=p===1?'Producto terminado':['Seleccionar','Sumar índices','Desplazar','Acumular'][step];
id('beat').textContent='Producto '+(j+1)+' / '+deck.length;
id('status').textContent=p===1?bank[current].code.slice(4).replace(/\s+/,' × ')+' = '+acc:'Acumulado · '+acc;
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
plate(18,22,357,378);plate(391,22,747,378);txt('01   LANZADERAS DE MEMORIA',196,59);txt('02   SUMA DE ÍNDICES',584,59);txt('03   LECTOR',952,59);
for(let i=0;i<2;i++){let arr=i?h.b:h.a,y=96+i*154;txt((i?'B   ':'A   ')+[...arr].reverse().join(''),192,y,light,19);
for(let k=0;k<4;k++){let x=69+k*84,z=3-k,dig=arr[z],on=z===(i?h.v:h.u),r=dig??0;
metal(x-15,y+22,30,89,true);box(x-6,y+19,12,96,dark,4);let dy=y+101-r*8;
l(x,y+111,x,dy,on?cyan:brass,7);circle(x,dy,15,on?cyan:light,rim,2);txt(dig??'·',x,dy+6,dark,17)
}}
for(let i=0;i<2;i++){
 let y=112+i*77,num=i?h.y:h.x,q=idx[num],dx=4*q*Math.min(1,p*4);
 roll(num,449,y,59);metal(493,y-6,232,12);box(493,y-5,dx,10,cyan);
 nut(493+dx,y,11);label('índice '+q,605,y+35,210,cyan,17)
}
shaft(738,109,738,190);shaft(738,150,960,150);
gear(850,151,60,24,t*pi);gear(983,151,73,30,-t*pi*.8);
for(let [x,q] of [[850,h.sum],[983,h.prod]]){circle(x,151,27,dark,light);label(step>=(x===850?1:2)?q:'?',x,159,49)}
label(idx[h.x]+' + '+idx[h.y]+' = '+(step?h.sum:'…'),601,273,320);
label('posición '+h.sum+' → '+(step>=2?h.prod:'…'),944,273,300);
metal(417,294,686,9);txt('04   PESO DECIMAL',536,350);roll(step>=2?h.prod+' × '+h.weight+' = '+h.prod*h.weight:'× '+h.weight,871,345,400);
plate(18,418,1120,112);txt('05   ACUMULADOR',154,458);label(h.prev+' + '+(step>=2?h.prod*h.weight:'…'),154,500,244);
for(let k=0;k<8;k++){let x=341+94*k;roll(String(acc).padStart(8,'0')[k],x,475,82);if(k===7-h.u-h.v)l(x-28,507,x+28,507,cyan,4)}
if(table){plate(155,127,850,249);txt('TABLA DE DESPLAZAMIENTOS',580,169);for(let i=0;i<10;i++){let x=223+79*i;roll(i,x,218,60);label(idx[i],x,291,68,[h.x,h.y].includes(i)?cyan:light,27)}txt('Arriba · cifra      /      Abajo · índice      /      Pulsa Tabla para volver',580,343)}
 requestAnimationFrame(paint)
}
const pi2=Math.PI*2;
choose(0);requestAnimationFrame(paint)
})();
