const c=JSON.parse(document.querySelector('#config').textContent);
if(c.perfil!=='flauta-8')throw Error('Perfil no disponible');
const cfg=c.actual,$=s=>document.querySelector(s),key='universe.melodia.v1.'+c.id;
const names=['Do','Re','Mi','Fa','Sol','La','Si','Do⁺','Re⁺','–'];
// Frases tradicionales y temas de dominio público adaptados a nueve alturas.
const tunes=[
['Himno a la alegría','Beethoven',112,'3345 5432 1123 322- 3345 5432 1123 211-'],
['Estrellita','Tradicional francesa',100,'1155 665- 4433 221- 5544 332- 5544 332- 1155 665- 4433 221-'],
['Fray Santiago','Canon tradicional',112,'1231 1231 345- 345- 565431 565431 151- 151-'],
['Mary tenía un corderito','Tradicional',110,'3212 333- 222- 355- 3212 3333 2232 1---'],
['El puente de Londres','Tradicional inglesa',104,'5565 4345- 234- 345- 5565 4345- 2-5- 31--'],
['Au clair de la lune','Tradicional francesa',90,'1112 3-2- 1312 1--- 1112 3-2- 1312 1---'],
['El viejo MacDonald','Tradicional',116,'5552 33 2- 7766 5--- 5552 332- 7766 5---'],
['Jingle Bells','J. L. Pierpont',118,'333- 333- 3512 3--- 4444 4333 3223 2-5- 333- 333- 3512 3--- 4444 4333 3554 2-1-'],
['Noche de paz','F. X. Gruber',86,'5-65 3--- 5-65 3--- 9-9- 7-- 8-8- 5-- 6-68 765 6-68 765'],
['New Britain','Melodía de Amazing Grace',84,'1 4--6 46 5--4 2-1 1 4--6 46 5--8--- 6-8 6864 2--1 1 4--6 46 5--4---']
];
// Un guion prolonga la nota anterior. 0 es silencio.
const bank=tunes.map(([title,author,bpm,score])=>{
 const notes=[];
 for(const t of score.replaceAll(' ','')){
  if(t==='-')notes.at(-1).dur++;
  else notes.push({n:t==='0'?9:Number(t)-1,dur:1});
 }
 return {title,author,bpm,notes};
});
const source='https://muslimheritage.com/hydraulic-organ-of-banu-musa/';
document.querySelector('link[rel=stylesheet]')?.remove();
$('main').innerHTML=`<style>
*{box-sizing:border-box}body{margin:0;background:#07171c;color:#e8efeb;font:clamp(13px,1vw,17px)/1.45 system-ui,sans-serif}main{height:100dvh;padding:clamp(8px,1.6vh,22px) 2vw;display:grid;grid-template-rows:auto minmax(0,1fr);gap:1.5vh}header,nav,.line,.tools,.stats{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}h1,h2,h3,p{margin:0}h1,h3{font-family:Georgia,serif;font-weight:400;color:#ffdda0}h1{font-size:clamp(23px,4vh,44px)}h3{font-size:1.55em;line-height:1.12}h2,.eyebrow{font:600 .85em/1.3 system-ui;letter-spacing:1.5px;text-transform:uppercase;color:#8ddcc9}header div{display:flex;align-items:baseline;gap:16px}small,.hint{font-size:.91em;color:#b3c9c9}button,select,input,textarea{font:inherit;color:inherit;background:#15353d;border:1px solid #3b5961;border-radius:7px;padding:7px 11px;min-width:0}button,select{cursor:pointer}button:disabled{cursor:default}button:not(:disabled):hover,:focus-visible{outline:2px solid #77dbcb;outline-offset:1px}.gold{background:#f3cc8b;color:#132429;font-weight:650}input[type=range]{padding:0;accent-color:#efc284;width:clamp(54px,7vw,135px)}input[type=checkbox]{accent-color:#80dac8}label{display:flex;align-items:center;gap:4px}
aside,.panel{background:#10262d;border:1px solid #29484f;border-radius:14px;padding:clamp(9px,1.2vw,22px);min-height:0;min-width:0}
a{color:#87dece;text-underline-offset:3px}
.center{display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;gap:1.3vh;min-width:0;min-height:0}
#song{flex:1}#screen{min-height:0;display:grid;position:relative;background:linear-gradient(#132d33,#0b1d22);border:1px solid #335158;border-radius:14px;overflow:hidden}
#stage{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center}
canvas{width:100%;min-height:0;object-fit:contain;flex:1}.stats{padding:10px;font:1em monospace;color:#81d5c1;border-top:1px solid #27434b}
#author{padding:10px 14px;color:#d9bd8d;display:flex;justify-content:space-between}
#transport{justify-content:center;flex-wrap:wrap}#settings{justify-content:space-evenly;flex-wrap:wrap;color:#bdd0d0;font-size:.9em}
.work{position:absolute;inset:0;padding:1.1vw;display:flex;flex-direction:column;gap:1.2vh}#grid{display:grid;gap:3px;min-height:0;flex:1;grid-template-rows:repeat(10,1fr);font:12px monospace;text-align:center;align-items:center}
#grid button{height:100%;padding:0;border-radius:4px;background:#1b3c43}
#grid .open{background:#70cebc;border-color:#8cede1}#grid .now,#score .now{box-shadow:inset 0 0 0 2px #ffce75}#grid .rest{background:#5d4949}
#grid .tone{background:#10262d;border:0}
#score{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;min-height:0}
#score button,#keys button{padding:5px 2px}#score .chosen{background:#e8bd78;color:#0c1d23}#keys{display:grid;grid-template-columns:repeat(10,1fr);gap:3px}
#title{flex:1;width:0}#text{width:100%;resize:none;flex:1;min-height:36px}#notice{color:#ffda95;min-height:1.3em;font-size:.93em}
.mobile,[hidden]{display:none!important}
@media(max-width:1150px),(max-height:620px){#about{font-size:12px;gap:9px}button,select,input{padding:6px 7px}.layout{grid-template-columns:16% minmax(0,1fr) 23%}#settings{gap:4px}.work{gap:6px}.stats{font-size:12px}}
@media(max-width:980px),(max-height:550px){.layout{grid-template-columns:1fr}aside{display:none!important}aside.show{display:flex!important;position:fixed;inset:7% 5%;z-index:2;box-shadow:0 0 0 100vw #06141df5;overflow:auto}#plans.show{display:grid!important}.mobile{display:inline-block!important}header small{display:none}#about{font-size:14px}#plans{grid-template-columns:repeat(3,1fr);grid-template-rows:auto minmax(0,1fr) auto}#plans .line,#plans a{grid-column:1/-1}}
@media(max-width:610px){body{font-size:12px}header div{gap:0}header .eyebrow,#holes{display:none}button,select,input{padding:6px 5px}.work{padding:7px}.work .line{flex-wrap:wrap}#title{min-width:105px}#keys{grid-template-columns:repeat(5,1fr)}#score{grid-template-columns:repeat(4,1fr)}#grid{font-size:10px;gap:1px}#plans.show{grid-template-columns:1fr;grid-template-rows:auto repeat(3,minmax(0,1fr)) auto}nav,.line{gap:4px}h1{font-size:20px}}
@media(max-height:480px){main{padding:4px;gap:3px}.center{gap:3px}button,input,select{padding:3px 6px}.work{inset:0;padding:5px;gap:3px}#composer,#matrix{position:fixed;inset:1%;background:#10262d;z-index:3}#about{font-size:12px}#about.show{inset:1%}}
.layout{display:grid;min-height:0;gap:1.3vw;grid-template-columns:clamp(290px,26vw,480px) minmax(0,1fr)}
#notes{display:flex;flex-direction:column;justify-content:space-between;gap:.45em;line-height:1.35;padding:clamp(12px,1.2vw,22px)}
#notes h3{font-size:1.5em}
#notes .part{display:grid;grid-template-columns:auto 1fr;gap:0 .65em;align-items:start;text-align:left;background:transparent;color:#d5e3e3;border:0;border-top:1px solid #30505a;border-radius:0;padding:.45em 0 0;line-height:inherit}
#notes .part strong{color:#ffdda0;font-weight:600}
#notes .part b{font:600 .87em monospace;color:#83e1cf;border-radius:5px;background:#1a4148;padding:4px}
#notes .part[aria-pressed=true] b{color:#0b2024;background:#ffda95}
#notes .part:hover strong{color:#fff}
#notes .part:hover{outline:none;background:#17333c}
#notes .tip{color:#f5ddb0;border-left:2px solid #e8be7e;padding-left:9px}
#notes a{font-size:.85em}
#notes.compact .extra{display:none!important}
#notes.mini .tip{display:none}
#board{position:relative;min-height:0;flex:1;overflow:hidden}
canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:none}
canvas:active{cursor:grabbing}
#atlasTools{display:flex;align-items:center;gap:6px;background:#102831;border-bottom:1px solid #2d4951;padding:5px 9px}
#atlasTools button,#atlasTools select{font-size:.94em;padding:4px 9px}
#point{margin-right:auto}
#airBtn{color:#9edfc0}#waterBtn{color:#89d9ff}
.stats{padding:7px 12px;font-size:.92em}#credit{max-width:28%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#f4ce93}
#notice:empty{display:none}
#settings{justify-content:center;gap:2vw}
#transport{gap:12px}
.center{gap:1vh}
#notes .part .extra{display:inline}
@media(max-width:980px),(max-height:550px){
.layout{grid-template-columns:minmax(0,1fr)}.mobile{display:inline-block!important}
#notes{display:none!important}#notes.show{display:flex!important;position:fixed;inset:2%;z-index:6;max-width:580px;margin:auto;box-shadow:0 0 0 100vw #04141ced}
header small{display:none}
}
@media(max-height:470px) and (min-width:580px){#notes.show{max-width:none;display:grid!important;grid-template-columns:1fr 1fr}#notes.show .extra,#notes.show .tip{display:none}}
@media(max-width:610px){#atlasTools{gap:3px;padding:5px}#atlasTools button,#atlasTools select{font-size:11px;padding:5px}#transport{gap:5px}#credit{display:none}.eyebrow{display:none}}
</style>
<header><div><h1>Banū Mūsā</h1><small>Flauta automática · Bagdad, siglo IX</small></div>

<div><button class="mobile" id="showNotes">Notas</button><span class="eyebrow">Mechanical / R10</span></div></header>
<div class="layout">
<aside id="notes"><div class="line"><h2>Acerca de esta simulación</h2><button class="mobile" id="hideNotes">Cerrar</button></div>
<h3>Dos circuitos, una melodía</h3>
<p>En el siglo IX, los hermanos Banū Mūsā describieron en Bagdad una flauta automática. El agua le proporciona el soplo y mueve su programa.</p>
${[
 ['Distribuidor','La rueda D hace girar un selector que envía agua por turnos a las dos cámaras.',' Un semianillo abre una válvula cada media vuelta.'],
 ['Bomba doble','Al llenarse una cámara, el agua empuja el aire hacia arriba. La otra se vacía.',' Un contrapeso levanta la cubeta y abre el desagüe mediante una cadena.'],
 ['Reserva de aire','La esfera B recibe el aire de ambas cámaras y suaviza las pulsaciones del soplo.',' Las válvulas de retención impiden que el aire regrese.'],
 ['Rueda motriz','Un segundo chorro mueve la rueda D′. Los engranajes transmiten el giro al cilindro.',' Al aumentar el caudal se acelera la lectura.'],
 ['Cilindro de pines','La posición de las púas indica qué palanca mover y cuándo. Su longitud determina la duración.',' Cada pista controla una palanca.'],
 ['Flauta','Ocho palancas abren y cierran orificios. El noveno permanece abierto.',' La combinación de orificios cambia la nota. En F8 puedes ver cada digitación.']
].map(([name,body,extra],i)=>`<button class="part" data-zone="${i+1}"><b>0${i+1}</b><span><strong>${name}</strong> · ${body}<span class="extra">${extra}</span></span></button>`).join('')}
<p class="tip">Pulsa un componente para acercarte. Prueba a cortar el aire mientras suena la flauta y observa qué sigue girando.</p>
<a href="${source}" target="_blank" rel="noopener">Fuente · M. Sanjakdar Chaarani, Muslim Heritage</a></aside>
<div class="center">
<div class="line"><select id="song" aria-label="Repertorio"></select><button id="compose">Componer</button><button id="edit">Matriz · F8</button></div>

<div id="screen"><div id="stage">
<div id="atlasTools"><select id="point" aria-label="Enfoque"></select>
<button id="waterBtn" aria-pressed="true">● Agua</button><button id="airBtn" aria-pressed="true">● Aire</button>
<button id="minus" aria-label="Alejar">−</button><button id="fit" title="Vista general">100 %</button><button id="plus" aria-label="Acercar">+</button></div>
<div id="board"><canvas aria-label="Plano vivo de la flauta hidráulica"></canvas></div>
<div class="stats"><span id="credit"></span><span id="pos"></span><span id="holes"></span><span id="wind"></span></div></div>
<div class="work" id="matrix" hidden>
<div class="line"><h2>Digitación</h2><span id="access"></span><button id="exitM">Volver</button></div>
<div id="grid"></div>
<div class="line"><small>Turquesa = abierto · Última fila = pulsos</small><button id="prev">‹</button><span id="page"></span><button id="more">›</button></div>
<div class="line"><button id="copy">Copiar para componer</button><button id="save" class="gold">Guardar matriz</button></div>
</div>
<div class="work" id="composer" hidden>
<div class="line"><input maxlength="48" id="title" placeholder="Nombre de la melodía" aria-label="Nombre de la melodía"><button class="gold" id="store">Guardar melodía</button><button id="exitC">Volver</button></div>
<div class="line"><select id="length" aria-label="Duración"><option value="1">1 pulso</option><option value="2">2 pulsos</option><option value="3">3 pulsos</option><option value="4">4 pulsos</option></select><button id="del">Borrar nota</button><button id="end">Al final</button><button id="txt">Escribir</button></div>
<div id="keys">${names.map((x,i)=>`<button data-n="${i}">${i===9?'Sil.':x}</button>`).join('')}</div>
<div id="score"></div>
<div id="textBox" hidden><textarea rows="2" id="text" aria-label="Texto musical"></textarea><div class="line"><small>Do Mi*2 sil Sol Do5</small><button id="apply">Aplicar</button></div></div>
<div class="line"><span id="count"></span><button id="back">‹</button><span id="part"></span><button id="forward">›</button></div>
<small>Selecciona una ficha para cambiarla. Sil. añade un silencio.</small>
</div></div>
<nav id="transport"><button class="gold" id="play">▶ Reproducir</button><button id="next">Paso →</button><button id="reset">Reiniciar</button><button id="mute">Cortar aire</button><label><input id="loop" type="checkbox" checked>Repetir</label></nav>
<div><div class="tools" id="settings"><label>Tempo<input id="tempo" type="range" min="40" max="240"><output></output></label><label>Aire<input id="aire" type="range" min="0" max="100"></label><label>Volumen<input id="volumen" type="range" min="0" max="100"></label></div>
<div id="notice" role="status"></div></div></div>

</div>`;
const notesPanel=$('#notes');
function fitNotes(){
 if(!notesPanel.clientHeight)return;
 const h=notesPanel.clientHeight;
 notesPanel.classList.remove('compact','mini');
 for(const style of ['full','compact','mini']){
  if(style!=='full')notesPanel.classList.add(style);
  for(let f=Math.min(19,Math.round(h/42)+2);f>=12;f-=.5){
   notesPanel.style.fontSize=f+'px';
   if(notesPanel.scrollHeight<=h+1)return;
  }
 }
}
$('#showNotes').onclick=()=>{notesPanel.classList.add('show');fitNotes()};
$('#hideNotes').onclick=()=>notesPanel.classList.remove('show');
window.addEventListener('resize',fitNotes);fitNotes();
const TAU=2*Math.PI;
let mode=-1,playing=false,air=true,selected=-1,at=0,anchor=0,start=0,index=0,seq=[],total=0,bpm=96,ac,master,breath,scheduled=0,voices=[],cycle=0;
const masks=[0,1,3,7,15,31,63,127,255,0];
function audio(){
 if(!ac){
  ac=new AudioContext();master=ac.createGain();master.connect(ac.destination);
  breath=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);let data=breath.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 }
 ac.resume();volume();
}
function volume(){if(ac)master.gain.setTargetAtTime(air?cfg.aire*cfg.volumen/10000:0,ac.currentTime,.01)}
function note(n,time,dur){
 if(n===9||dur<.01)return;
 const hz=261.626*2**([0,2,4,5,7,9,11,12,14][n]/12);
 const env=ac.createGain(),t=Math.max(time,ac.currentTime),end=t+dur;
 env.connect(master);
 env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(.48,t+Math.min(.034,dur*.24));env.gain.linearRampToValueAtTime(.33,t+dur*.68);env.gain.exponentialRampToValueAtTime(.0001,end);
 const sources=[];
 for(const [ratio,level] of [[1,1],[2,.135],[3,.042],[0,.072]]){
  const g=ac.createGain();g.gain.value=level;g.connect(env);
  let o;
  if(ratio){o=ac.createOscillator();o.frequency.setValueAtTime(hz*ratio*.994,t);o.frequency.linearRampToValueAtTime(hz*ratio,t+.04);o.connect(g)}
  else{o=ac.createBufferSource();o.buffer=breath;o.loop=true;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=hz*2;f.Q.value=1.8;o.connect(f).connect(g)}
  o.start(t);o.stop(end);sources.push(o);
 }
 voices.push({end,sources,env});
}
function silence(){
 if(!ac)return;
 for(const v of voices){v.env.gain.cancelScheduledValues(ac.currentTime);v.env.gain.setTargetAtTime(0,ac.currentTime,.005);for(const o of v.sources)o.stop(ac.currentTime+.025)}
 voices=[];
}
function stop(){
 playing=false;silence();$('#play').textContent='▶ Reproducir';
}
function schedule(){
 if(!playing)return;
 const now=ac.currentTime,beat=60/bpm;
 voices=voices.filter(v=>v.end>now);
 while(scheduled<seq.length){
  const s=seq[scheduled],when=start+(cycle*total+s.time-anchor)*beat;
  if(when>now+.12)break;
  note(s.n,when,s.dur*beat*.96-Math.max(0,now-when));
  if(++scheduled===seq.length&&$('#loop').checked){scheduled=0;cycle++}
 }
}
function play(){
 if(!total)return;
 audio();silence();playing=true;anchor=at;start=ac.currentTime+.035;cycle=0;scheduled=index;
 $('#play').textContent='Pausa';schedule();
}
const libraryKey=key+'.library',clone=structuredClone;
const legacy={title:'Cilindro F8 · R06',bpm:cfg.rpm*16,notes:cfg.pasos.map(mask=>({mask,n:bits(mask),dur:1}))};
function bits(mask){return mask.toString(2).replaceAll('0','').length}
function valid(t){return t&&Number.isInteger(t.bpm)&&t.bpm>=16&&t.bpm<=240&&Array.isArray(t.notes)&&t.notes.length<=128&&t.notes.every(o=>Number.isInteger(o.n)&&o.n>=0&&o.n<=9&&Number.isInteger(o.dur)&&o.dur>=1&&o.dur<=4&&(o.mask===undefined||Number.isInteger(o.mask)&&o.mask>=0&&o.mask<=255))}
let library=[],oldDraft,snapshot,fault='',song,dirty=false,view='stage',page=0,part=0,redraw=true;
try{
 snapshot=localStorage.getItem(libraryKey);
 library=JSON.parse(snapshot||'[]');
 if(!Array.isArray(library)||!library.every(t=>valid(t)&&typeof t.title==='string'&&t.notes.length))throw Error();
 const old=JSON.parse(localStorage.getItem(key)||'null');
 if(valid(old)&&old.notes.length)oldDraft={...old,title:'Mi melodía R07'};
}catch{library=[];fault='Biblioteca inaccesible. Guardado bloqueado para proteger tus datos.'}
const msg=t=>$('#notice').textContent=t||fault;
function menu(){
 const el=$('#song');el.replaceChildren();
 [...bank,...library].forEach((s,i)=>el.add(new Option(String(i+1).padStart(2,'0')+' · '+(i>=10?'(nuevo) ':'')+s.title,i)));
 el.add(new Option(legacy.title,-1));
 if(oldDraft)el.add(new Option('Recuperar composición R07',-3));
 if(mode===-2)el.add(new Option('Nueva composición',-2));
 el.value=String(mode)
}
function update(){
 total=0;
 seq=song.notes.map(o=>{const e={...o,mask:o.mask??masks[o.n],time:total};total+=o.dur;return e});
 bpm=song.bpm;$('#tempo').value=bpm;$('output').textContent=bpm;
 $('#credit').textContent=song.author||song.title||'Borrador';
 $('#play').disabled=$('#next').disabled=$('#edit').disabled=!total;
}
function reset(){rotation=0;stop();at=index=0;update();status()}
function show(v){
 view=v;
 for(const id of ['stage','matrix','composer'])$('#'+id).hidden=id!==v;
 $('#edit').textContent=v==='matrix'?'Cerrar · F8':'Matriz · F8';
 if(v==='matrix'){page=Math.floor(index/width());matrix()}
 if(v==='composer'){score();$('#title').value=song.title}
 msg('')
}
function choose(i,obj){
 mode=i;song=clone(obj||(i===-1?legacy:i===-3?oldDraft:i<10?bank[i]:library[i-10]));
 dirty=false;part=page=0;selected=-1;menu();show('stage');reset();
}
function leave(){return !dirty||confirm('¿Descartar los cambios sin guardar?')}
function draft(copy){
 if(!copy&&!leave())return;
 const obj={title:'',bpm:song.bpm,notes:copy?clone(song.notes):[]};
 choose(-2,obj);dirty=copy;show('composer');$('#title').focus()
}
$('#song').onchange=e=>{
 const next=+e.target.value,was=view;
 if(!leave()){$('#song').value=mode;return}
 choose(next);
 if(was==='matrix'&&seq.length)show('matrix')
};
$('#compose').onclick=()=>{if(mode===-2||mode>=10)show('composer');else draft(false)};
$('#compose').insertAdjacentHTML('afterend','<button id="new" hidden>+ Nueva</button>');
$('#new').onclick=()=>draft(false);
function toolbar(){
 const existing=mode>=10||mode===-2;
 $('#new').hidden=!existing;$('#compose').textContent=existing?'Editar':'Componer';
}
new MutationObserver(toolbar).observe($('#song'),{childList:true});
$('#copy').onclick=()=>draft(true);
$('#exitC').onclick=$('#exitM').onclick=()=>show('stage');
function toggle(){
 notesPanel.classList.remove('show');
 if(!total){msg('Añade notas antes de abrir la matriz.');return}
 show(view==='matrix'?'stage':'matrix')
}
$('#edit').onclick=toggle;
function keydown(e){if(e.key==='F8'){e.preventDefault();if(!e.repeat)toggle()}}
document.addEventListener('keydown',keydown);
if(parent!==window)try{parent.document.addEventListener('keydown',keydown);window.addEventListener('pagehide',()=>parent.document.removeEventListener('keydown',keydown))}catch{}
function save(){
 if(fault){msg(fault);return}
 if(mode<10&&mode!==-2)return;
 const title=song.title.trim();
 if(!title){msg('Escribe un nombre para tu melodía.');$('#title').focus();return}
 if(!total){msg('Añade al menos una nota.');return}
 if(library.some((s,i)=>i+10!==mode&&s.title.toLowerCase()===title.toLowerCase())){msg('Ya existe ese nombre. Elige otro.');return}
 const i=mode===-2?library.length:mode-10;
 const next=library.slice();next[i]=clone({...song,title});
 try{
  if(localStorage.getItem(libraryKey)!==snapshot){msg('Otra pestaña modificó la biblioteca. Recarga antes de guardar.');return}
  const data=JSON.stringify(next);localStorage.setItem(libraryKey,data);snapshot=data;
 }catch{msg('No se pudo guardar. Comprueba el espacio del navegador.');return}
 library=next;mode=i+10;song.title=title;dirty=false;menu();update();
 if(view==='composer')show('stage');else matrix();
 msg('Guardada en este navegador · '+title)
}
$('#save').onclick=$('#store').onclick=save;
$('#title').oninput=e=>{song.title=e.target.value;dirty=true};
$('#play').onclick=()=>playing?stop():play();
$('#reset').onclick=()=>{reset();if(view==='matrix'){page=0;matrix()}};
$('#mute').onclick=()=>{air=!air;volume();status()};
$('#next').onclick=()=>{stop();audio();index=(index+1)%seq.length;at=seq[index].time;rotation=at*TAU/16;note(seq[index].n,ac.currentTime,.35);status()};
$('#tempo').min=16;$('#tempo').oninput=e=>{let p=playing;stop();song.bpm=+e.target.value;update();if(mode>=10||mode===-2)dirty=true;if(p)play()};
for(const k of ['aire','volumen']){$('#'+k).value=cfg[k];$('#'+k).oninput=e=>{cfg[k]=+e.target.value;volume();status()}}
$('#loop').onchange=()=>{if(playing){stop();play()}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
function width(){return innerWidth<610?8:16}
function matrix(){
 const w=width(),limit=Math.ceil(seq.length/w),edit=mode>=10;
 page=Math.min(Math.max(0,page),limit-1);
 $('#prev').disabled=page===0;$('#more').disabled=page===limit-1;
 $('#page').textContent=(page+1)+' / '+limit;
 $('#access').textContent=edit?'Editable':'Solo lectura';
 $('#save').hidden=!edit;
 $('#copy').hidden=mode===-2;
 $('#copy').textContent=mode>=10?'Guardar como nueva':'Copiar para componer';
 const grid=$('#grid');grid.style.gridTemplateColumns='26px repeat('+w+',minmax(0,1fr))';
 let html='';
 for(let row=-1;row<9;row++){
  html+='<span>'+(row===-1?'Nº':row===8?'×':row+1)+'</span>';
  for(let j=page*w;j<(page+1)*w;j++){
   const s=seq[j];
   if(!s){html+='<span></span>';continue}
   const title='Nota '+(j+1)+' · '+names[s.n]+' · '+(row<0?'alternar silencio':row===8?'duración':'orificio '+(row+1));
   html+='<button title="'+title+'" aria-label="'+title+'" data-j="'+j+'" data-r="'+row+'" '+(edit?'':'disabled')+' class="'+(row===-1?'tone':row===8?'dur':s.n===9?'rest':s.mask&(1<<row)?'open':'')+'">'+(row===-1?(s.n===9?'Sil':names[s.n]):row===8?s.dur:'')+'</button>';
  }
 }
 grid.innerHTML=html;marked();
}
function marked(){
 $('#grid').querySelectorAll('[data-j]').forEach(b=>b.classList.toggle('now',+b.dataset.j===index))
}
$('#grid').onclick=e=>{
 if(mode<10||!e.target.hasAttribute('data-j'))return;
 const i=+e.target.dataset.j,r=+e.target.dataset.r,o=song.notes[i];
 stop();o.mask=seq[i].mask;
 if(r===8)o.dur=o.dur%4+1;
 else if(r<0)o.n=o.n===9?bits(o.mask):9;
 else{o.mask^=1<<r;o.n=bits(o.mask)}
 dirty=true;update();index=i;at=seq[i].time;matrix();status();audio();note(o.n,ac.currentTime,.25);msg('Cambio sin guardar · pulsa Guardar matriz')
};
$('#prev').onclick=()=>{stop();page--;matrix()};$('#more').onclick=()=>{stop();page++;matrix()};
window.addEventListener('resize',()=>{if(view==='matrix'){page=Math.floor(index/width());matrix()}});
const size=12;
function score(){
 const n=song.notes.length;
 part=Math.min(Math.max(0,part),Math.max(0,Math.ceil(n/size)-1));
 $('#score').innerHTML=song.notes.slice(part*size,part*size+size).map((o,k)=>{
 const i=k+part*size;return '<button data-i="'+i+'" class="'+(i===selected?'chosen':'')+(i===index?' now':'')+'">'+names[o.n]+' · '+o.dur+'</button>'}).join('');
 $('#part').textContent=part+1+' / '+Math.max(1,Math.ceil(n/size));$('#count').textContent=n+' / 128 notas';
 $('#back').disabled=!part;$('#forward').disabled=(part+1)*size>=n;
 $('#textBox').hidden=true;$('#score').hidden=false;
}
$('#score').onclick=e=>{if(e.target.hasAttribute('data-i')){selected=+e.target.dataset.i;score()}};
$('#back').onclick=()=>{part--;selected=-1;score()};$('#forward').onclick=()=>{part++;selected=-1;score()};
$('#end').onclick=()=>{part=99;selected=-1;score()};
function edited(){selected=-1;dirty=true;reset();score();msg('Cambios sin guardar')}
$('#keys').onclick=e=>{
 if(!e.target.hasAttribute('data-n'))return;
 const a=song.notes,i=selected<0?a.length:selected,n=+e.target.dataset.n;
 if(i>=128){msg('Límite de 128 notas');return}
 a[i]={n,dur:+$('#length').value};part=Math.floor(i/size);edited();audio();note(n,ac.currentTime,.35);
};
$('#del').onclick=()=>{song.notes.splice(selected,1);edited()};
$('#txt').onclick=()=>{
 if(!$('#textBox').hidden){score();return}
 $('#score').hidden=true;$('#textBox').hidden=false;
 $('#text').value=song.notes.map(o=>(o.n===9?'sil':names[o.n].replace('⁺','5'))+(o.dur>1?'*'+o.dur:'')).join(' ');
 $('#text').focus();
};
$('#apply').onclick=()=>{
 const a=[];
 for(const word of $('#text').value.trim().split(/[\s,|]+/)){
  const m=/^(do5|re5|do|re|mi|fa|sol|la|si|sil)(?:\*([1-4]))?$/i.exec(word);
  if(!m||a.length===128){msg('Revisa las notas y el límite de 128.');return}
  const n=['do','re','mi','fa','sol','la','si','do5','re5','sil'].indexOf(m[1].toLowerCase());
  a.push({...(song.notes[a.length]?.n===n?song.notes[a.length]:{}),n,dur:Number(m[2]||1)})
 }
 song.notes=a;part=0;edited()
};
function status(){
 redraw=true;
 const s=seq[index];
 $('#pos').textContent=s?'Nota '+(index+1)+' / '+seq.length+' · '+(s.n===9?'Silencio':names[s.n]):'Sin notas';
 $('#holes').textContent=Array.from({length:8},(_,i)=>((s?.mask||0)>>i)&1).join(' ')+' | 1';
 $('#wind').textContent='Aire '+(air?cfg.aire:0)+' %';$('#mute').textContent=air?'Cortar aire':'Dar aire';
 if(view==='matrix'&&total){if(page!==Math.floor(index/width())){page=Math.floor(index/width());matrix()}else marked()}
 if(view==='composer')$('#score').querySelectorAll('[data-i]').forEach(b=>b.classList.toggle('now',+b.dataset.i===index))
}
let water=0,prev=0,rotation=0;
function tick(t){
 if(playing){
  water+=Math.max(0,t-prev)/1000; rotation+=Math.max(0,t-prev)*bpm*TAU/960000;
  const elapsed=anchor+Math.max(0,ac.currentTime-start)*bpm/60;
  if(elapsed>=total&&!$('#loop').checked)reset();
  else{
   at=elapsed%total;
   const i=seq.findLastIndex(s=>s.time<=at);
   if(i!==index){index=i;status()}
   schedule();
  }
 }
 redraw=false;prev=t;requestAnimationFrame(tick);
}
choose(0);requestAnimationFrame(tick);

function buildAtlas(){
 const el=$,cv=$('canvas'),g=cv.getContext('2d'),board=$('#board');
 const zones=[
 ['Vista general',550,304,1,'El agua alimenta dos circuitos. A la izquierda, la bomba mantiene el soplo. A la derecha, otra rueda lee la melodía. Selecciona una pieza o usa la rueda del ratón.'],
 ['Distribuidor',195,222,1.8,'El chorro impulsa la rueda D. El eje gira un selector que envía agua alternativamente a una de las dos cámaras.'],
 ['Bomba doble',292,443,2.1,'El agua ascendente expulsa el aire de una cámara. Mientras tanto, la otra se vacía y toma aire nuevo. Las válvulas inferiores se abren por turnos.'],
 ['Reserva de aire',426,170,2.35,'Dos válvulas de retención conducen aire hacia la esfera B. La reserva suaviza las pulsaciones antes de alimentar el silbato.'],
 ['Rueda motriz',963,292,1.72,'El segundo chorro incide sobre las paletas de la rueda D′. La transmisión lleva el giro al cilindro que guarda el programa.'],
 ['Cilindro de pines',698,373,2.1,'Las ocho pistas codifican posiciones de palanca. Al pasar por la línea de lectura, la combinación de relieves cambia la digitación.'],
 ['Flauta',688,215,2.36,'Las palancas gobiernan ocho orificios. El noveno permanece abierto. El aire y la digitación producen juntos la nota. La afinación es ilustrativa.']
 ];
 const marks=[[0,0],[134,121],[52,406],[415,86],[1020,209],[590,477],[785,106]];
 zones.forEach(([s],i)=>el('#point').add(new Option((i?'0'+i+' · ':'')+s,i)));
 let focus=0,z=1,x=550,y=304,goal=[550,304,1],flow=true,wind=true,frozen=false,original=false,time=0,then=0,drag=null,s=1,W,H,raf,following=false,travel=0;
 const aqua='#58d6ff',mint='#85f5bf',honey='#edbe77',ink='#091d26',light='#f2e1b8';
 const metal=['#54311c','#ce904a','#ffe3a0','#b97e40','#653b21','#e5b669'];
 function grd(a,b,c,d,colors){const v=g.createLinearGradient(a,b,c,d);colors.forEach((k,i)=>v.addColorStop(i/(colors.length-1),k));return v}
 function box(a,b,w,h,col,r=2){g.beginPath();g.roundRect(a,b,w,h,r);g.fillStyle=col;g.fill()}
 function bar(a,b,w,h){box(a,b,w,h,h>w?grd(a,b,a+w,b,metal):grd(a,b,a,b+h,metal),Math.min(w,h,6)/2)}
 function oval(a,b,r,h,col,edge,w=1){g.beginPath();g.ellipse(a,b,r,h,0,0,TAU);if(col){g.fillStyle=col;g.fill()}if(edge){g.lineWidth=w;g.strokeStyle=edge;g.stroke()}}
 const dot=(a,b,r,col,edge,w)=>oval(a,b,r,r,col,edge,w);
 function path(points,col,w=1){g.beginPath();points.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));g.strokeStyle=col;g.lineWidth=w;g.stroke()}
 function text(t,a,b,col=light,size=13,align='center'){g.textAlign=align;g.fillStyle=col;g.font='600 '+size+'px system-ui';g.fillText(t,a,b)}
 function pipe(points,col,on=true,w=9){
  path(points,'#07151b',w+5);path(points,'#956941',w+3);path(points,'#253d41',w);
  if(on&&(col===aqua?flow:wind)){
   path(points,col+'60',w-1);g.setLineDash([3,16]);g.lineDashOffset=-time*47;path(points,col,w*.5);g.setLineDash([]);g.lineDashOffset=0
  }
 }
 function tank(a,b,w,h,f){
  box(a,b,w,h,grd(a,b,a+w,b,['#2c505c','#0c242e','#17404b','#102934','#40616a']),9);
  let top=b+h-(h-10)*f-5;
  g.save();g.beginPath();g.roundRect(a+4,b+4,w-8,h-8,6);g.clip();
  box(a,top,w,b+h-top,grd(a,top,a,b+h,['#4bc2dfcc','#116590cc','#10465b']),0);
  for(let i=0;i<3;i++){
   const p=[];for(let j=0;j<=w;j+=2)p.push([a+j,top+2*Math.sin(j/10+time*3+i)+i*2]);path(p,i?'#459fc6':aqua,1.5)
  }
  for(let j=0;j<11;j++)dot(a+10+(j*47)%(w-20),b+h-6-((time*23+j*13)%(b+h-top-1)),1.3,'#d6ffff80');
  box(a+11,b+6,5,h-12,'#c5f3ff24');g.restore();
  bar(a,b,5,h);bar(a+w-5,b,5,h);bar(a-3,b,w+6,7);bar(a-3,b+h-7,w+6,7);
  for(let j=15;j<h-10;j+=10)path([[a+w-7,b+j],[a+w-(j%20===5?19:13),b+j]],'#defaff96')
 }
 function wheel(a,b,r,angle){
  g.save();g.translate(a,b);g.rotate(angle);
  dot(0,0,r,'#08161cb0','#734627',12);dot(0,0,r+4,null,honey,2);
  for(let k=0;k<16;k++){
   g.rotate(TAU/16);if(k%2===0)bar(-4,-r,8,r);
   g.save();g.translate(0,-r);g.rotate(.3);bar(-r*.15,-13,r*.3,13);g.restore();
   dot(0,-r,2.4,light);
  }
  dot(0,0,r*.72,null,'#d99f61',3);dot(0,0,15,grd(-11,-12,12,10,metal),'#4b3021',2);dot(0,0,6,ink);bar(-4,-3,8,6);
  g.restore();
 }
 function jet(a,b,h){
  bar(a-9,b-18,18,18);bar(a-14,b-4,28,5);
  if(!flow)return;
  for(let i=0;i<8;i++){
   const points=[];for(let j=0;j<=h;j+=3)points.push([a+(i-4)*(2-j/h)+Math.sin(j/8-time*8+i)*.9,b+j]);
   path(points,['#2180a7','#71cdea','#ddfcff8a'][i%3],2.3)
  }
  for(let j=0;j<35;j++){const u=(j*.731+time*1.5)%1;dot(a+((j%9)-5)*8*u,b+h+86*u*u-(j%6)*13*u,1+j%3*.55,'#a2eaffba')}
 }
 function paint(){
  const f=(1-Math.cos(time*1.55))/2;
  const frame=at;
  const ev=seq.find(o=>o.time<=frame&&o.time+o.dur>frame);
  const mask=ev?.mask||0;
  g.lineJoin='round';g.lineCap='round';
  // Base and drive frame
  for(const a of [43,174,525,842,916,1044]){bar(a,318,10,219);bar(a-7,530,24,8)}
  box(26,538,1040,20,grd(0,538,0,558,['#99643b','#492817','#241815','#755032']),5);
  box(26,559,1040,10,'#19617a',3);
  if(flow)for(let j=0;j<91;j++){const u=(j*149+time*32)%1012;path([[31+u,561+j%7],[42+u,561+j%7]],'#77def594',1)}
  bar(81,250,234,10);bar(269,213,12,110);
  wheel(108,254,60,-time*1.55);
  tank(27,47,143,77,.76);jet(47,139,103);
  tank(907,47,151,92,.79);
  text('R',99,91);text('R′′',991,99);
  // Alternating distributor and two transparent chambers
  pipe([[160,124],[160,164],[235,164],[235,179]],aqua,true,7);tank(207,179,139,47,.76);
  pipe([[250,226],[250,292],[237,292],[237,353]],aqua,Math.sin(time*1.55)>=0);
  pipe([[304,226],[304,292],[352,292],[352,353]],aqua,Math.sin(time*1.55)<0);
  bar(224,255,103,7);
  oval(275,259,25,11,ink,honey,2);path([[275,259],[275+22*Math.cos(time*1.55),259+9*Math.sin(time*1.55)]],light,4);
  for(let j=0;j<2;j++){
   const a=194+j*115,fill=j?1-f:f,up=j?Math.sin(time*1.55)<0:Math.sin(time*1.55)>=0;
   pipe([[a+70,353],[a+70,315],[j?447:390,315],[j?447:390,180],[415,180]],mint,up);
   tank(a,352,93,148,.12+fill*.77);
   text(j?'C′':'C',a+46,380);
   text(up?'COMPRESIÓN':'DESCARGA',a+46,484,'#edfcff',10);
   bar(a+39,498,14,16);bar(a+33,up?510:518,26,5);
   if(!up&&flow)for(let k=0;k<9;k++)dot(a+44+k%5,522+(k*7+time*94)%38,1.8,aqua)
   dot(a+70,332,6,up?mint:'#876943',light)
  }
  // Air accumulator and supply
  const glow=g.createRadialGradient(397,136,4,415,159,51);
  ['#cfefe5','#589a86','#193f41','#071d21'].forEach((v,i)=>glow.addColorStop(i/3,v));
  dot(415,159,48,glow,honey,3);oval(415,160,47,10,null,'#ffdf99ac',2);
  if(wind)dot(415,159,34+3*Math.sin(time*3.1),null,'#a6ffdd8a',1.5);
  text('B',415,165,'#fff8ce',17);
  pipe([[464,159],[488,159],[488,181],[552,181]],mint,air&&cfg.aire>0&&ev?.n!==9,11);
  // Axle and cylinder
  bar(492,350,533,15);
  wheel(970,318,83,-frame*TAU/8);
  jet(886,179,118);bar(879,147,12,31);bar(879,143,58,9);bar(926,136,12,14);
  function gear(a,b,r,ang){
   g.save();g.translate(a,b);g.rotate(ang);
   for(let i=0;i<r/2;i++){g.rotate(TAU/(r/2));bar(-4,-r-3,8,10)}
   dot(0,0,r-2,'#785231',honey,2);dot(0,0,r*.65,ink,honey,2);
   for(let i=0;i<5;i++){g.rotate(TAU/5);bar(-2,-r*.7,4,r*.7)}
   dot(0,0,7,honey);g.restore()
  }
  bar(855,313,115,10);gear(855,318,20,-frame*TAU/8);gear(810,358,40,frame*TAU/16);
  const ang=frame*TAU/16;
  box(529,289,271,138,grd(0,289,0,427,['#593719','#d99e55','#ffe3a4','#ce8843','#7d4526','#412414','#a26e38']),14);
  for(let j=0;j<16;j++){
   const angle=ang-j*TAU/16;if(Math.cos(angle)<=0)continue;
   const y=358+65*Math.sin(angle);
   path([[542,y],[787,y]],'#4a270e73',.8);
   const pulse=16*Math.floor(frame/16)+j;
   const event=seq.find(o=>o.time<=pulse&&pulse<o.time+o.dur);
   for(let i=0;i<8;i++)if(event?.mask&(1<<i)){
    const a=557+30*i;dot(a+1,y+2,4.5,'#492917');dot(a,y,3.5,'#ffde97');dot(a-1,y-1,1.5,'white')
   }
  }
  for(const a of [526,539,781,794])bar(a,285,8,146);
  bar(535,162,320,38);bar(520,170,28,22);
  for(const a of [542,551,830,839])bar(a,157,6,48);
  bar(535,244,285,8);
  for(let j=0;j<9;j++){
   const a=577+j*30,on=j===8||!!(mask&(1<<j));
   dot(a,181,8,ink,on?mint:'#905523',2);
   if(j===8)continue;
   const top=on?204:181;
   path([[a,top],[a-5,248],[a-20,353]],'#39261b',8);
   path([[a-1,top],[a-6,248],[a-21,353]],'#e4c185',4);
   dot(a-5,248,6,'#5b351e',honey,2);dot(a,top,7,on?mint:'#835528',light,1);
   dot(a-20,353,3.6,'#402819',honey)
  }
  if(wind&&air&&cfg.aire&&ev?.n!==9)for(let i=0;i<4;i++){
   const u=(time*1.85+i*.25)%1;
   g.globalAlpha=1-u;g.beginPath();g.arc(853,181,6+u*36,-.67,.67);g.strokeStyle=mint;g.lineWidth=2;g.stroke();g.globalAlpha=1
  }
  text('D',109,350,honey,16);text('D′',969,433,honey,16);
  text('Y',663,450,honey,15);
  for(let j=1;j<marks.length;j++){
   let [a,b]=marks[j];if(j===1){a=193;b=145;marks[j]=[a,b]}
   const hi=j===focus;if(z>1.3&&!hi)continue;
   dot(a,b,17,hi?honey:'#0b2831',honey,1.5);text('0'+j,a,b+4,hi?ink:light,12);
   const label=zones[j][0].toUpperCase();
   if(W>570)text(label,a+(j===4?-25:25),b+5,hi?'#fff7ce':light,13,j===4?'right':'left');
  }
 }

 function target(i){
  focus=i;goal=zones[i].slice(1,4);el('#point').value=i;
  document.querySelectorAll('.part').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.zone===i)));
 }
 document.querySelectorAll('.part').forEach(b=>b.onclick=()=>{
  notesPanel.classList.remove('show');show('stage');target(+b.dataset.zone===focus?0:+b.dataset.zone)
 });
 function drawFrame(t){
  const dt=then?Math.min(.07,(t-then)/1000):0;then=t;

  if(view!=='stage'){requestAnimationFrame(drawFrame);return}
  if(playing)time+=dt;
  following=true;
  const ease=1-Math.exp(-dt*12);
  x+=(goal[0]-x)*ease;y+=(goal[1]-y)*ease;z+=(goal[2]-z)*ease;
  {
   W=board.clientWidth;H=board.clientHeight;const dpr=Math.min(2,devicePixelRatio);
   if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
   g.setTransform(dpr,0,0,dpr,0,0);
   const bg=g.createRadialGradient(W*.5,H*.45,10,W*.5,H*.5,Math.max(W,H)*.65);
   bg.addColorStop(0,'#183c46');bg.addColorStop(1,'#07151d');box(0,0,W,H,bg,0);
   s=Math.min(W/1100,H/608)*z;
   g.save();g.translate(W/2,H/2);g.scale(s,s);g.translate(-x,-y);
   for(let i=-1000;i<=2000;i+=25){
    path([[i,-700],[i,1400]],i%100?'#92c8dc09':'#92c8dc18',.9);
    path([[-1000,i],[2000,i]],i%100?'#92c8dc09':'#92c8dc18',.9);
   }
   paint();g.restore();
   el('#fit').textContent=Math.round(z*100)+' %'
  }
  raf=requestAnimationFrame(drawFrame)
 }
 function zoom(k,u=W/2,v=H/2){
  const nz=Math.min(5,Math.max(1,z*k));if(nz===1){target(0);return}
  goal=[x+(u-W/2)/s*(1-z/nz),y+(v-H/2)/s*(1-z/nz),nz];
 }
 cv.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.3:.77,e.offsetX,e.offsetY)};
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag=[e.offsetX,e.offsetY,x,y]};
 cv.onpointermove=e=>{
  if(!drag)return;
  x=Math.max(0,Math.min(1100,drag[2]-(e.offsetX-drag[0])/s));
  y=Math.max(0,Math.min(608,drag[3]-(e.offsetY-drag[1])/s));
  goal=[x,y,z]
 };
 cv.onpointerup=e=>{
  if(drag&&Math.hypot(e.offsetX-drag[0],e.offsetY-drag[1])<5){
   const a=x+(e.offsetX-W/2)/s,b=y+(e.offsetY-H/2)/s;
   const i=marks.findIndex(([u,v],j)=>j&&Math.hypot(a-u,b-v)<Math.max(25,18/s));
   if(i>0)target(i)
  }
  drag=null
 };
 cv.onpointercancel=()=>drag=null;
 el('#plus').onclick=()=>zoom(1.4);el('#minus').onclick=()=>zoom(1/1.4);el('#fit').onclick=()=>target(0);

 el('#point').onchange=e=>target(+e.target.value);
 function layer(e,on){e.setAttribute('aria-pressed',String(on));e.style.opacity=on?'1':'.47'}
 el('#waterBtn').onclick=e=>layer(e.currentTarget,flow=!flow);
 el('#airBtn').onclick=e=>layer(e.currentTarget,wind=!wind);

 target(0);requestAnimationFrame(drawFrame)
}
buildAtlas();
