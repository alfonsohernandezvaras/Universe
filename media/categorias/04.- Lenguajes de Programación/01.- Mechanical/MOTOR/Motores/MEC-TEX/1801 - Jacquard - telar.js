(()=>{
'use strict';
const id=s=>document.getElementById(s),$=s=>document.querySelector(s),many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const parts=[
["Cartones", "El prisma presenta una tarjeta a las agujas. Los cordones laterales enlazan cada cartón con el siguiente."], ["Agujas", "La aguja atraviesa el hueco. El cartón sólido desplaza las demás y aparta sus ganchos de la cuchilla."], ["Ganchos", "La cuchilla ascendente recoge los ganchos alineados. En esta muestra cada uno eleva dos hilos juntos."], ["Lanzadera", "La trama cruza la abertura entre los hilos levantados y los que permanecen abajo."], ["Peine", "Sus dientes compactan cada pasada. El prisma avanza cuando se retiran las agujas."], ["Tejido", "El recuadro muestra los pares ya tejidos en color y anticipa las siguientes filas con menor intensidad."]];
id('parts').innerHTML=parts.map(([a,b],i)=>`<button data-p="${i}"><i>0${i+1}</i><span><b>${a}</b> · ${b}</span></button>`).join('');
function fit(){const a=$('aside');if(!a.clientHeight)return;for(let n=19;n>=10.5;n-=.5){a.style.fontSize=n+'px';if(a.querySelector('a').getBoundingClientRect().bottom<a.getBoundingClientRect().bottom-10)break}}
onresize=fit;fit();id('notes').onclick=()=>{$('aside').classList.add('open');fit()};id('closeNotes').onclick=()=>$('aside').classList.remove('open');
const panel=id('machine'),g=panel.getContext('2d'),modal=$('dialog'),song=id('song'),key='Universe.MEC-0014.R21';
const palettes=[['Jade y oro','#32c3b1','#f1b650'],['Índigo y lino','#577adc','#f9dfab'],['Granate y marfil','#ca4563','#ffebbd'],['Oliva y cobre','#93c36a','#e17742']];
palettes.forEach(([n],i)=>id('palette').add(new Option(n,i)));
const motifs=[
['Diamante de Lyon',(i,j,x,y)=>x+y===6||x+y===7||x+y<3||(x+y>9&&(i+j)%2)],
['Rosetón',(i,j,x,y)=>x*y%7<3],
 ['Tafetán · alternancia',(i,j)=>(i+j)%2===0],
 ['Sarga diagonal',(i,j)=>(i+16-j)%4<2],
 ['Espiga',(i,j,x)=>(x+j)%4<2],
 ['Damero',(i,j)=>((i>>2)+(j>>2))%2],
 ['Estrella de Lyon',(i,j,x,y)=>x+y<9&&(x<2||y<2||x===y)||x+y===11],
 ['Ondas',(i,j)=>(j+16+Math.round(2*Math.sin(i*Math.PI/8)))%6<3],
 ['Cestería',(i,j)=>((i>>1)+(j>>1))%2===0],
 ['Cruces',(i,j)=>i%8===j%8||(i+j)%8===7],

];
const bank=motifs.map(([name,f])=>({name,rows:Array.from({length:16},(_,j)=>Array.from({length:16},(_,i)=>f(i,j,Math.min(i,15-i),Math.min(j,15-j))?1<<i:0).reduce((m,v)=>m|v,0))}));
try{for(const x of JSON.parse(localStorage.getItem(key)||'[]'))if(typeof x?.name==='string'&&Array.isArray(x.rows)&&x.rows.length===16&&x.rows.every(n=>Number.isInteger(n)&&n>=0&&n<65536))bank.push(x)}catch{}
let locked=false,history=[],cursor=0;id("lock").onclick=()=>{locked=!locked;id("lock").textContent=locked?"Liberar tarjeta":"Fijar tarjeta";id("lock").classList.toggle("on",locked)};
let current=0,pass=0,phase=0,run=false,goal=Infinity,slow=false,reverse=false,last=0,tracked=7,zone=-1,zoom=[0,0,1],draft,edit,creating;
const bit=(m,i)=>(m>>i)&1,decode=m=>reverse?m^65535:m,rows=()=>bank[current].rows;
function stop(){run=false;goal=Infinity;id('play').textContent='▶ Tejer'}
function reset(){stop();pass=phase=cursor=0;history=[];locked=false;id("lock").textContent="Fijar tarjeta";id("lock").classList.remove("on")}
function choose(i){current=i;reset();song.replaceChildren(...bank.map((x,k)=>new Option(String(k+1).padStart(2,'0')+' · '+(k>=10?'(nuevo) ':'')+x.name,k)));song.value=i}
song.onchange=()=>choose(+song.value);
function start(limit=Infinity){
 if(pass>0&&pass%16===0&&phase===0&&!id('loop').checked)reset();
 goal=limit===Infinity?Infinity:Math.min(limit,1);run=true;id('play').textContent='Ⅱ Pausa'
}
id('play').onclick=()=>run?stop():start();
id('step').onclick=()=>start(1);
const ends=[.19,.39,.72,.88,1];
id('part').onclick=()=>start(ends.find(n=>n>phase+.0001)||1);
id('reset').onclick=reset;
id('slow').onclick=()=>{slow=!slow;id('slow').classList.toggle('on',slow)};
id('invert').onclick=()=>{reverse=!reverse;id('invert').classList.toggle('on',reverse);id('invert').textContent=reverse?'Lectura inversa':'Invertir lectura';reset()};
id('strip').innerHTML=many(16,i=>`<button aria-label="Fila ${i+1}" title="Preparar fila ${i+1}"></button>`);
Array.from(id('strip').children).forEach((b,i)=>b.onclick=()=>{reset();cursor=current===1?i%4:i;pass=i;history=rows().slice(0,i)});
function tile(c,x,y,w,h,raised){
 const [,warp,weft]=palettes[+id('palette').value];
 c.fillStyle=raised?weft:warp;c.fillRect(x,y,w+.3,h+.3);
 const z=c.createLinearGradient(x,y,x+(raised?w:0),y+(raised?0:h));
 const color=raised?warp:weft;
 for(const [p,shade] of [[0,'77'],[.19,'dc'],[.5,'ff'],[.86,'de'],[1,'77']])z.addColorStop(p,color+shade);
 c.fillStyle='#0c1d22';c.fillRect(x,y,w,h);c.fillStyle=z;c.fillRect(x,y,w+.1,h+.1);
 c.fillStyle='#ffffff40';c.fillRect(x+w*.25,y+h*.25,raised?w*.1:w*.65,raised?h*.65:h*.1)
}
function matrix(){
 id('grid').innerHTML='<span></span>'+many(16,i=>'<span>'+(i+1)+'</span>')+many(16,j=>'<span>'+(j+1)+'</span>'+many(16,i=>`<button data-j="${j}" data-i="${i}" aria-label="Fila ${j+1}, hilo ${i+1}" ${edit?'':'disabled'}></button>`));preview()
}
function preview(){
 const c=id('swatch').getContext('2d');
 document.querySelectorAll('[data-j]').forEach(b=>{
 const j=+b.dataset.j,i=+b.dataset.i,h=bit(draft[j],i);
 b.classList.toggle('on',!!h);b.setAttribute('aria-pressed',!!h);
 tile(c,i*24,j*24,24,24,bit(decode(draft[j]),i))
 });
 id('legend').textContent=(reverse?'Cartón intacto':'Agujero')+' = urdimbre arriba. '+draft.reduce((n,m)=>n+m.toString(2).split('1').length-1,0)+' agujeros.'
}
id('grid').onclick=e=>{if(!edit||!e.target.matches('button'))return;const {j,i}=e.target.dataset;draft[j]^=1<<i;preview()};
function editor(kind){
 stop();creating=kind!=='view';edit=creating||current>=10;
 draft=kind==='new'?Array(16).fill(0):rows().slice();
 id('title').textContent=edit?'Programar la cadena':bank[current].name;
 id('info').textContent=edit?'Pulsa una casilla para perforar o tapar. Cada fila se lee de izquierda a derecha.':'Los círculos oscuros son perforaciones. Crea una versión para modificar este diseño.';
 id('copy').hidden=creating;for(const k of ['save','clear','inverse','name'])id(k).hidden=!edit;
 id('name').value=creating?'':bank[current].name;id('msg').textContent='';matrix();if(!modal.open)modal.showModal()
}
id('inverse').onclick=()=>{draft=draft.map(m=>m^65535);preview()};
id('clear').onclick=()=>{draft.fill(0);preview()};
id('matrix').onclick=()=>editor('view');id('compose').onclick=()=>editor('new');id('copy').onclick=()=>editor('copy');id('exit').onclick=()=>modal.close();
document.addEventListener('keydown',e=>{if(e.key==='F8'){e.preventDefault();if(!e.repeat)modal.open?modal.close():editor('view')}});
id('save').onclick=()=>{
 const name=id('name').value.trim();if(!edit||!name)return id('msg').textContent='Escribe un nombre.';
 const next=bank.slice(),i=creating?bank.length:current;next[i]={name,rows:draft.slice()};
 try{localStorage.setItem(key,JSON.stringify(next.slice(10)))}catch{return id('msg').textContent='El navegador bloqueó el guardado local.'}
 bank[i]=next[i];modal.close();choose(i)
};
const points=[[70,0,1.85],[80,60,1.8],[70,125,1.85],[70,240,1.75],[70,250,1.8],[486,84,1.72]];
function focus(i){zone=i;document.querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('active',+b.dataset.p===i));id('closeNotes').click()}
id('home').onclick=()=>focus(-1);document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>focus(+b.dataset.p));
panel.onclick=e=>{
 const r=panel.getBoundingClientRect(),z=Math.min(r.width/1160,r.height/550),x=((e.clientX-r.left-r.width/2)/z+580)/zoom[2]+zoom[0],y=((e.clientY-r.top-r.height/2)/z+275)/zoom[2]+zoom[1];
 if(x>=142&&x<702&&zone<0&&y>40&&y<425)tracked=Math.floor((x-142)/35);
 else focus(zone>=0?-1:x>765?5:y<150?0:y<250?1:y<330?2:y<410?3:4)
};
function paint(ms){
 const dt=Math.min(.08,(ms-last)/1000);last=ms;
 if(run){
 phase+=dt*id('flow').value/100*(slow?.25:1);
 if(phase>=goal){phase=goal;stop()}
 if(phase>=1){phase=0;history.push(rows()[cursor]);if(history.length>16)history.shift();if(!locked)cursor=(cursor+1)%(16);pass++;if(!id('loop').checked&&pass%16===0)stop()}
 }
 const period=16,j=cursor,m=rows()[j],up=decode(m),finished=!run&&phase===0&&pass>0&&pass%16===0&&!id('loop').checked;
 const clamp=a=>Math.max(0,Math.min(1,a)),ramp=(a,b)=>{const v=clamp((phase-a)/(b-a));return v*v*(3-2*v)};
 const read=ramp(0,.18)-ramp(.81,.92),lift=ramp(.19,.38)-ramp(.87,.99),slide=ramp(.39,.72),beat=ramp(.72,.86)-ramp(.88,.99),feed=ramp(.88,1);
 const stage=ends.findIndex(n=>phase<=n);
 id('phase').textContent=finished?'Vuelta completa':['Leer tarjeta','Abrir calada','Pasar trama','Batir trama','Avanzar cadena'][stage<0?4:stage];
 id('trace').textContent='Par '+(tracked+1)+' · '+(bit(m,tracked)?'agujero':'cartón')+' → '+(bit(up,tracked)?'sube':'queda abajo');
 id('status').textContent=pass+(pass===1?' pasada':' pasadas')+(finished?' · Fin':' · Fila '+(j+1));
 Array.from(id('strip').children).forEach((b,i)=>b.className=finished?'done':i===j?'now':i<j?'done':'');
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
 const [,warp,weft]=palettes[+id('palette').value];
 const wood=(x,y,w,h,v=false)=>box(x,y,w,h,grad(x,y,v?w:0,v?0:h,'#49241a','#be7039','#91502a','#5e2b20','#2a171b'),4);
 const silk=(x,y,u,v,c,w)=>{l(x+2,y+2,u+2,v+2,'#071b23',w+1);l(x,y,u,v,c,w);l(x-1,y-1,u-1,v-1,'#ffffff64',1)};
 const label=(i,n,y)=>{circle(33,y,16,dark,light,1.5);txt('0'+i,33,y+5,light,14);txt(n,65,y+35,light,14)};
 label(1,'TARJETAS',45);label(2,'AGUJAS',165);label(3,'GANCHOS',263);label(4,'LANZADERA',357);label(5,'PEINE',449);
 for(const x of [117,725]){wood(x-13,35,26,471,true);metal(x-16,83,32,12);metal(x-16,458,32,12);nut(x,55);nut(x,440)}
 wood(92,501,661,26);metal(109,30,630,15);
 const roll=locked?0:feed;
g.save();g.beginPath();g.rect(128,31,588,145);g.clip();
for(let k=-2;k<=1;k++){let y=105+(k+roll)*52,mask=rows()[(j-k+16)%16];
box(136,y-22,572,44,grad(0,y-22,0,44,'#986036','#f6d899','#c89354'),5);
for(let u of [144,699]){l(u,y-30,u,y-14,dark,5);l(u,y-30,u,y-14,light,2)}
for(let i=0;i<16;i++){let u=159.5+i*35;circle(u,y,8,bit(mask,i)?dark:'#c49559',i===tracked?cyan:rim,1.5)}
}g.restore();metal(132,129,580,7);
 for(const u of [101,740]){
 g.save();g.translate(u,105);g.rotate((j+roll)*2*Math.PI/period);
 for(let n=0;n<16;n++){g.rotate(Math.PI/8);metal(-4,-36,8,15,true)}
 circle(0,0,26,dark,light,4);metal(-25,-4,50,8);nut(0,0,9);g.restore()
 }
 const spin=(pass+phase)*Math.PI*2;
 l(740,105,740,443,light,4);circle(740,443,25,dark,light,4);
 l(740,443,740+19*Math.sin(spin),443+19*Math.cos(spin),light,7);nut(740+19*Math.sin(spin),443+19*Math.cos(spin),6);
 wood(131,205,580,15);metal(130,294,580,10);
 box(142,433,560,59,dark);
 for(let k=0;k<Math.min(pass,6);k++)for(let i=0;i<16;i++)tile(g,142+i*35,434+k*10,35,10,bit(decode(history[history.length-1-k]),i));
 const x0=pass%2?720:124,x1=x0+(pass%2?-596:596)*slide;
 const thread=(i,high)=>{
 const u=159.5+i*35,dy=high?lift*29:0;
for(let dx of [-6,6]){l(u,308-dy,u+dx,321-dy,light,1);silk(u+dx,321-dy,u+dx,433,warp,4)}
 };
 for(let i=0;i<16;i++){
 const u=159.5+i*35,punched=bit(m,i),selected=bit(up,i),c=i===tracked?cyan:selected?light:'#9e9083';
 const y=176-read*(punched?71:49),dy=selected?lift*29:0;
 if(i===tracked){box(u-14,56,28,376,'#54ffde22',5);l(u-12,133,u+12,133,cyan,2)}
 l(u,y,u,223,c,4);circle(u,y,3,c);metal(u-7,196,14,12);nut(u,215,5);
const off=selected?0:10*read;
l(u,218,u+off,245-dy,c,3);l(u+off,245-dy,u+off,267-dy,c,4);l(u+off,245-dy,u+off-7,245-dy,c,4);metal(u-11,249-lift*29,7,7);l(u+off,267-dy,u,279-dy,c,2);
 box(u-8,276-dy,16,51,dark,8);l(u-7,282-dy,u-7,320-dy,c,3);l(u+7,282-dy,u+7,320-dy,c,3);
 circle(u,309-dy,7,dark,c,3);circle(u,309-dy,3,warp);
 if(!selected)thread(i,false);
 }
 const yTrama=365+beat*65;
 if(phase>=.39&&phase<.98)silk(x0,yTrama,x1,yTrama,weft,6);
 if(phase>=.39&&phase<=.72){
 g.save();g.translate(x1,366);g.beginPath();g.moveTo(-58,0);g.quadraticCurveTo(0,-33,58,0);g.quadraticCurveTo(0,33,-58,0);g.fillStyle=grad(0,-15,0,30,light,'#bd692e','#491f18');g.fill();box(-28,-8,56,16,dark,7);box(-21,-5,42,10,weft,4);for(let p=-17;p<20;p+=4)l(p,-4,p,4,'#ffffff88',1);g.restore()
 }
 for(let i=0;i<16;i++)if(bit(up,i))thread(i,true);
 const reed=332+beat*85;
 for(let i=0;i<=16;i++)l(142+35*i,reed-15,142+35*i,reed+10,'#ccbf9a',2);
 metal(132,reed-12,578,9);
 for(const x of [119,725]){l(x,440,x+(x<400?14:-14),reed-8,light,4);nut(x,440);nut(x+(x<400?14:-14),reed-8,5)}
 wood(133,489,578,25);for(const x of [122,722])nut(x,501,11);
 txt('06   TEJIDO',951,42);
 const cols=16,cell=20,ox=791,oy=86;
 box(ox-9,oy-9,338,338,'#06171e',6);
 for(let r=0;r<16;r++)for(let i=0;i<cols;i++){
 const done=r<history.length;
 g.globalAlpha=done?1:.28;
 tile(g,ox+i*cell,oy+r*cell,cell,cell,bit(decode(done?history[r]:rows()[locked?j:(j+r-history.length)%16]),i))
 }
 g.globalAlpha=1;
 if(!finished&&history.length<16){
 g.strokeStyle=cyan;g.lineWidth=2;g.strokeRect(ox-2,oy+Math.min(15,history.length)*20,324,20);
 txt('▸',775,oy+15+history.length*20,cyan,23);
 }
 g.strokeStyle='#fff2bd99';g.lineWidth=1;g.strokeRect(ox+tracked*20,oy,20,320);
txt('Tarjeta '+(j+1)+' / 16 · '+(locked?'Fija':'En cadena'),950,437,light,16);
 for(let i=0;i<2;i++){box(795+i*181,458,17,17,i?weft:warp,4);txt(i?'Trama':'Urdimbre',875+165*i,473,'#ecf5ee',17)}
 txt(m.toString(2).padStart(16,'0').split('').reverse().join(' '),950,513,cyan,16);
 requestAnimationFrame(paint)
}
choose(0);requestAnimationFrame(paint)
})();
