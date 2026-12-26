(()=>{
'use strict';
const id=s=>document.getElementById(s),$=s=>document.querySelector(s),many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const parts=[
["Tarjetas", "Una línea reúne las funciones de las tarjetas de número, operación y variable. Las perforaciones son simbólicas."], ["Almacén", "Cada columna conserva un entero. Las ruedas decimales representan unidades abajo y decenas encima."], ["Lectura", "Las columnas de origen entregan sus valores al molino. Los colores indican qué datos participan."], ["Molino", "Esta unidad suma, resta, multiplica o divide. Aquí las operaciones son lógicas y los engranajes ilustran el ciclo."], ["Escritura", "El resultado vuelve a la columna indicada. La traza inferior registra los operandos y el destino."]];
id('parts').innerHTML=parts.map(([a,b],i)=>`<button data-p="${i}"><i>0${i+1}</i><span><b>${a}</b> · ${b}</span></button>`).join('');
function fit(){const a=$('aside');if(!a.clientHeight)return;for(let n=19;n>=10.5;n-=.5){a.style.fontSize=n+'px';if(a.querySelector('a').getBoundingClientRect().bottom<a.getBoundingClientRect().bottom-10)break}}
onresize=fit;fit();id('notes').onclick=()=>{$('aside').classList.add('open');fit()};id('closeNotes').onclick=()=>$('aside').classList.remove('open');
const modal=$('dialog'),song=id('song'),panel=id('machine'),g=panel.getContext('2d');
const key='Universe.MEC-0015.R21',bank=[
['Primera suma','A=12;B=7;C=A+B'],
['El acarreo','A=999;B=1;C=A+B'],
['Área del telar','A=16;B=32;C=A*B'],
['Diferencia negativa','A=18;B=45;C=A-B'],
['Cociente y resto','A=37;B=5;C=A/B;D=C*B;E=A-D'],
['Cuadrado de una suma','A=8;B=5;C=A+B;D=C*C'],
['Serie de Fibonacci','A=1;B=1;C=A+B;D=B+C;E=C+D;F=D+E;A=E+F;B=F+A'],
['Volumen de un cubo','A=12;B=A*A;C=B*A'],
['Media entera','A=12;B=16;C=20;D=A+B;D=D+C;E=3;F=D/E'],
['Factorial de cinco','A=2;B=3;C=A*B;D=4;C=C*D;E=5;F=C*E']
].map(([name,c])=>({name,code:c.split(';').join('\n')}));
function parse(code){
 let lines=code.trim().toUpperCase().replaceAll('−','-').split(/\n/),mem={};
 if(lines.length>16)throw Error('Máximo 16 tarjetas.');
 return lines.map((line,i)=>{
 let m=line.replace(/\s/g,'').match(/^([A-F])=(?:(-?\d{1,5})|([A-F])([+*/-])([A-F]))$/);
 function fail(msg){throw Error('Tarjeta '+(i+1)+' · '+msg)}
 if(!m)fail('Usa A = 12 o C = A + B.');
 let [label,d,v,a,op,b]=m,x=mem[a],y=mem[b];
 if(op&&(x===undefined||y===undefined))fail('Carga las dos columnas primero.');
 if(op==='/'&&!y)fail('División por cero.');
 let result=op==='+'?x+y:op==='-'?x-y:op==='*'?x*y:op==='/'?Math.trunc(x/y):+v;
 if(Math.abs(result)>99999)fail('El resultado supera cinco cifras.');
 let before={...mem};mem[d]=result;
 return {label,d,a,b,x,y,op,result,before,after:{...mem},trace:(op?a+'('+x+') '+op+' '+b+'('+y+')':'Carga')+' → '+d+' = '+result}
 })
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
const points=[[0,0,1.6],[235,0,1.65],[440,0,1.6],[500,91,1.65],[335,237,1.65]];
function focus(n){zone=n;id('closeNotes').click();document.querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('active',+b.dataset.p===n))}
document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>focus(+b.dataset.p));id('home').onclick=()=>focus(-1);panel.onclick=()=>focus(zone<0?3:-1);
function paint(ms){
let dt=Math.min(.09,(ms-last)/1000);last=ms;
if(run){t+=dt*id('flow').value/215*(slow?.25:1);if(t>=goal){t=goal;stop()}if(t>=deck.length){if(run&&id('loop').checked)t=0;else{t=deck.length;stop()}}}
let j=Math.min(Math.floor(t),deck.length-1),p=t-j,h=deck[j],step=Math.min(3,Math.floor(p*4)),mem=step===3?h.after:h.before;
id('phase').textContent=p===1?'Programa terminado':['Control','Leer','Calcular','Escribir'][step];id('beat').textContent='Tarjeta '+(j+1)+' / '+deck.length;id('status').textContent=step===3?h.trace:h.label;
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
txt('01    CONTROL',141,37);txt('02    ALMACÉN DECIMAL',499,37);txt('03    EJES DE ENTRADA',942,37);
metal(31,57,216,12);metal(31,403,216,12);
for(let k=0;k<5;k++){let i=Math.min(Math.max(0,j-2),Math.max(0,deck.length-5))+k,y=79+k*65;
if(!deck[i])continue;box(37,y,204,56,i===j?cyan:'#dfbc84',6);txt((i+1)+'   '+deck[i].label,139,y+24,dark,18);
for(let a=0;a<17;a++)if((deck[i].label.charCodeAt(a%deck[i].label.length)>>(a%6))&1)circle(51+a*11,y+41,3,dark)}
for(let i=0;i<6;i++){
let letter='ABCDEF'[i],x=293+i*74,v=mem[letter],active=step===3?letter===h.d:step===1&&(letter===h.a||letter===h.b);
metal(x+21,65,12,325,true);box(x-3,76,60,277,active?cyan:'#734327',7);
txt(letter,x+27,68,active?cyan:light,21);
for(let k=0;k<5;k++){let y=88+k*52;box(x,y,54,47,grad(x,y,0,47,'#663a25','#d7a35f','#f9dfa2','#854525'),5);
txt(v===undefined?'·':String(Math.abs(v)).padStart(5,'0')[k],x+27,y+32,dark,26);for(let u of [5,49])for(let b=7;b<44;b+=8)l(x+u,y+b,x+u+2,y+b,rim,1)}
txt(v??'—',x+27,414,active?cyan:light,16);nut(x+27,376)}
metal(279,373,510,9);
for(let i=0;i<2;i++){let x=847+i*190;box(x-78,63,156,67,dark,10);txt(step&&h.op?([h.a,h.b][i]+'   '+[h.x,h.y][i]):step&&!i?'Nº   '+h.result:'—',x,104,cyan,21);metal(x-6,130,12,106,true)}
gear(855,237,90,36,t*pi*2);gear(1030,237,85,34,-t*pi*2*36/34);
circle(942,237,36,dark,light,3);txt(h.op||'←',942,248,cyan,34);
box(782,346,325,65,dark,8);txt('04   MOLINO',862,384);txt(step>=2?h.result:'—',1020,388,cyan,27);
if(step===3||step===1){let x=320+74*'ABCDEF'.indexOf(step===3?h.d:h.a||h.d);g.setLineDash([8,11]);g.lineDashOffset=t*(step===3?180:-180);l(x,377,783,377,cyan,4);g.setLineDash([])}
box(32,438,1086,95,'#071b23',10);txt('05    REGISTRO',135,486);let end=j+(step===3?1:0);
if(!end)txt('Esperando la primera escritura',630,492,cyan,20);
for(let k=0;k<Math.min(3,end);k++){let i=end-1-k;txt((i+1)+'    '+deck[i].trace,638,513-k*27,k?light:cyan,19)}
 requestAnimationFrame(paint)
}
const pi2=Math.PI*2;
choose(0);requestAnimationFrame(paint)
})();
