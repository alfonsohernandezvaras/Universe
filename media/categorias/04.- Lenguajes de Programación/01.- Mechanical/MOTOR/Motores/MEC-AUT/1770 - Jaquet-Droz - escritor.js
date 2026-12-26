(()=>{
'use strict';
const id=s=>document.getElementById(s),$=s=>document.querySelector(s),many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const parts=[
['Selector','Cada posición guarda un carácter. La marca turquesa señala el que se está leyendo.'],
['Levas','Los perfiles coordinan el desplazamiento horizontal, vertical y la elevación de la punta. Se muestran de forma esquemática.'],
['Tintero','La pluma se moja al comenzar y cada ocho posiciones en esta versión. El movimiento de viaje no deja tinta.'],
['Brazo','Dos barras articuladas siguen las coordenadas de cada trazo. El carro se desplaza sobre una guía para alcanzar el papel.'],
['Pluma','La punta baja para dibujar y sube entre trazos. Una letra puede requerir varios movimientos separados.'],
['Avance','Al terminar una letra se desplaza el origen de escritura. Tras veinte posiciones se pasa a la línea siguiente.']
];
id('parts').innerHTML=parts.map(([a,b],i)=>`<button data-p="${i}"><i>0${i+1}</i><span><b>${a}</b> · ${b}</span></button>`).join('');
function fit(){const a=$('aside');if(!a.clientHeight)return;for(let n=19;n>=10.5;n-=.5){a.style.fontSize=n+'px';if(a.querySelector('a').getBoundingClientRect().bottom<a.getBoundingClientRect().bottom-10)break}}
onresize=fit;fit();id('notes').onclick=()=>{$('aside').classList.add('open');fit()};id('closeNotes').onclick=()=>$('aside').classList.remove('open');
const panel=id('machine'),g=panel.getContext('2d'),modal=$('dialog'),song=id('song'),key='Universe.MEC-0009.R19';
const glyph={
 A:'062046 1434',B:'06003041423303 033344453606',C:'4130100105163645',D:'06002041452606',E:'40000646 0333',F:'060040 0333',G:'41301001051636454323',H:'0006 4046 0343',I:'0040 2026 0646',J:'004045361605',K:'0006 400346',L:'000646',M:'0600234046',N:'06004640',O:'100105163645413010',P:'06003041423303',Q:'100105163645413010 2446',R:'06003041423303 2346',S:'413010010213334445361605',T:'0040 2026',U:'000516364540',V:'002640',W:'0006234640',X:'0046 4006',Y:'002340 2326',Z:'00400646',
 0:'100105163645413010 0541',1:'022026 0646',2:'01103041420646',3:'004023334445361605',4:'343600 30400444',5:'400003334445361605',6:'40300105163645433303',7:'004016',8:'100102133342413010 1304051636454433',9:'43330301103041453616',
 '.':'2526',',':'2517','-':'0343','!':'2023 2526','?':'011030414223 2526',':':'2122 2526',' ':''
};
glyph[4]='3036 300444';
const patterns=['UNIVERSE 1770','HOLA MUNDO','LA PLUMA ESCRIBE','ARTE Y MECANICA','ABC ABC','EL RELOJ','NEUCHATEL','A B C 123','LETRA A LETRA','VIVA LA CIENCIA'];
const bank=patterns.map(text=>({name:text,text}));
function clean(s){return s.toUpperCase().replace(/\s/g,' ').slice(0,40)}
function pathFor(ch){
 const base=ch.normalize('NFD')[0],code=glyph[base]||'';
 const paths=code?code.split(' ').map(s=>s.match(/../g).map(v=>[+v[0],+v[1]])):[];
 if(ch==='Ñ')paths.push([[0,-1],[1,-2],[3,-1],[4,-2]]);
 if('ÁÉÍÓÚ'.includes(ch))paths.push([[2,-1],[3,-2]]);
 if(ch==='Ü')paths.push([[1,-1],[1,-1.4]],[[3,-1],[3,-1.4]]);
 return paths
}
const valid=s=>typeof s==='string'&&s.length<=40&&s.trim()&&/^[A-ZÁÉÍÓÚÜÑ0-9 .,!:?\-]+$/.test(s);
try{for(const x of JSON.parse(localStorage.getItem(key)||'[]'))if(typeof x?.name==='string'&&valid(x.text))bank.push(x)}catch{}
let current=0,t=0,run=false,slow=false,zone=-1,zoom=[0,0,1],last=0,segments=[],ends=[],limit=Infinity,edit,creating;
const ink=['#183754','#862d2d','#136255'];
function plan(text){
 segments=[];ends=[];let pos=[451,172],clock=0;
 function go(to,down,kind,index,duration){
 const d=duration||Math.hypot(to[0]-pos[0],to[1]-pos[1])/(down?115:950);
 segments.push({from:pos,to,down,kind,index,start:clock,end:clock+Math.max(d,.025)});clock+=Math.max(d,.025);pos=to
 }
 Array.from(text).forEach((ch,i)=>{
 const origin=[492+i%20*30,288+Math.floor(i/20)*108];
 if(i%8===0){go([451,172],false,'Entintar',i,.35);go([451,172],false,'Entintar',i,.25)}
 go(origin,false,'Seleccionar',i,.27);
 for(const stroke of pathFor(ch)){
 stroke.forEach(([a,b],k)=>go([origin[0]+a*5+(6-b)*.6,origin[1]+b*7],k>0,k?'Trazar':'Posicionar',i));
 go(pos,false,'Levantar',i,.08)
 }
 go([origin[0]+27,origin[1]],false,'Avanzar',i,.14);ends.push(clock)
 })
}
function pause(){run=false;id('play').textContent='▶ Escribir';limit=Infinity}
function reset(){pause();t=0}
function choose(i){current=i;reset();song.replaceChildren(...bank.map((x,k)=>new Option(String(k+1).padStart(2,'0')+' · '+(k>=10?'(nuevo) ':'')+x.name,k)));song.value=i;plan(bank[i].text);
 id('strip').innerHTML=Array.from(bank[i].text,(c,j)=>`<button aria-label="Posición ${j+1}">${c===' '?'·':c}</button>`).join('');
 Array.from(id('strip').children).forEach((b,j)=>b.onclick=()=>{pause();t=ends[j-1]||0})}
song.onchange=()=>choose(+song.value);
id('play').onclick=()=>{if(run)return pause();if(t>=ends.at(-1))reset();run=true;id('play').textContent='Pausa'};
id('step').onclick=()=>{if(t>=ends.at(-1))reset();limit=ends.find(v=>v>t+.0001)||ends.at(-1);run=true;id('play').textContent='Pausa'};
id('reset').onclick=reset;id('slow').onclick=()=>{slow=!slow;id('slow').classList.toggle('on',slow)};
function editor(kind){
 pause();creating=kind!=='view';edit=creating||current>=10;
 id('title').textContent=edit?'Programar la rueda':'Programa del escritor';
 id('name').value=creating?'':bank[current].name;id('text').value=kind==='new'?'':bank[current].text;id('text').readOnly=!edit;
 id('save').hidden=id('name').hidden=!edit;id('copy').hidden=creating;id('msg').textContent='';id('text').oninput();if(!modal.open)modal.showModal();id('text').focus()
}
id('text').oninput=()=>id('count').textContent=clean(id('text').value).length+' / 40';
id('compose').onclick=()=>editor('new');id('matrix').onclick=()=>editor('view');id('copy').onclick=()=>editor('copy');id('exit').onclick=()=>modal.close();
document.addEventListener('keydown',e=>{if(e.key==='F8'){e.preventDefault();if(!e.repeat)modal.open?modal.close():editor('view')}});
id('save').onclick=()=>{
 const text=clean(id('text').value),name=id('name').value.trim()||text;
 if(!edit||!valid(text))return id('msg').textContent='Escribe letras, números, espacios o signos admitidos.';
 const next=bank.slice(),i=creating?bank.length:current;next[i]={text,name};
 try{localStorage.setItem(key,JSON.stringify(next.slice(10)))}catch{return id('msg').textContent='Guardado local bloqueado.'}
 bank[i]=next[i];modal.close();choose(i)
};
const points=[[0,0,1.5],[0,242,1.72],[330,0,1.65],[355,0,1.8],[490,155,1.72],[497,223,1.74]];
function focus(i){zone=i;document.querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('active',+b.dataset.p===i));id('closeNotes').click()}
id('home').onclick=()=>focus(-1);document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>focus(+b.dataset.p));
panel.onclick=e=>{const r=panel.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;focus(zone>=0?-1:x<.35?y<.62?0:1:y<.4?2:4)};
function paint(ms){
 const dt=Math.min(.09,(ms-last)/1000);last=ms;
 if(run){t=Math.min(t+dt*id('flow').value/100*(slow?.25:1),limit,ends.at(-1));if(t>=limit||t>=ends.at(-1))pause()}
 const s0=segments.find(s=>s.end>t)||segments.at(-1),{index:i,kind}=s0,text=bank[current].text;
 const progress=(t-s0.start)/(s0.end-s0.start),tip=s0.from.map((a,k)=>a+(s0.to[k]-a)*progress);
 const active=t>=ends.at(-1)?-1:i;
 id('phase').textContent=active<0?'Texto completo':kind;id('beat').textContent='Posición '+(i+1)+' / '+text.length;id('status').textContent=s0.down?'Pluma apoyada':'Pluma levantada';
 Array.from(id('strip').children).forEach((b,k)=>b.className=k===active?'now':k<i||active<0?'hit':'');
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
 metal(25,503,1110,16);metal(49,183,1090,11);
 txt('01   RUEDA SELECTORA',193,29);
 circle(197,191,148,'#482825',light,4);circle(197,191,114,dark,brass,6);
 for(let n=0;n<40;n++){
 const a=(n-i)*pi/20,u=197+130*Math.cos(a),v=191+130*Math.sin(a);
 circle(u,v,9,n===i?cyan:'#7e492b');txt(text[n]||'·',u,v+5,n===i?dark:light,13)
 }
 gear(197,191,90,36,-i*pi/20);circle(197,191,47,dark,brass,5);txt(text[i]===' '?'␣':text[i],197,206,cyan,45);
 l(341,191,373,191,cyan,5);txt('02   LEVAS DE ESCRITURA',198,371);
 for(let k=0;k<3;k++){
 const u=80+118*k,v=444;
 metal(u-7,384,14,116,true);
 const a=k===0?(tip[0]-492-(i%20)*30)*.14:k===1?(tip[1]-288-Math.floor(i/20)*108)*.09:s0.down?0:Math.PI;circle(u,v,46,'#123039',brass,3);circle(u+9*Math.sin(a),v+9*Math.cos(a),32,grad(u,v-35,0,70,light,brass,rim),light);
 nut(u,v);txt(['X','Y','Z'][k],u,489,cyan,15);
 }
 txt('03   TINTERO',456,47);txt('04   BRAZO ARTICULADO',809,47);
 box(414,152,75,65,'#214459',12);metal(419,153,65,11);box(428,165,46,19,ink[+id('color').value],7);
 box(435,236,698,250,'#693824',10);box(448,246,672,226,grad(448,250,0,220,'#f4daaa','#fff1ce','#e0b982'),6);
 for(let r=0;r<2;r++)l(472,332+r*108,1097,332+r*108,'#bea27e',1);
 for(const a of segments){if(a.start>t)break;if(a.down)l(...a.from,...(a===s0?tip:a.to),ink[+id('color').value],2.6)}
 const [px,py]=tip,hx=px+23,hy=py-(s0.down?72:88);
 function rod(x,y,u,v){l(x,y,u,v,'#46271f',26);l(x,y,u,v,'#ce8648',20);l(x,y-4,u,v-4,light,4)}
 const rail=Math.max(510,Math.min(1050,hx+50)),joint=rail-30;
 metal(494,90,590,16);box(rail-28,79,56,40,rim,5);
 rod(rail,99,joint,hy*.55+50);rod(joint,hy*.55+50,hx,hy);nut(rail,99,18);nut(joint,hy*.55+50,12);
 g.save();g.translate(px,py-(s0.down||kind==='Entintar'?0:12));g.rotate(.31);
 g.beginPath();g.moveTo(0,-46);g.quadraticCurveTo(-38,-112,0,-151);g.quadraticCurveTo(27,-96,0,-46);g.fillStyle='#f6f0cc';g.fill();
 l(0,-139,0,-10,'#b9874d',3);l(0,-24,0,0,ink[+id('color').value],3);g.restore();nut(hx,hy,14);
 txt('05   PLUMA Y PAPEL',614,544);txt('06   AVANCE DE LÍNEA',954,544);
 requestAnimationFrame(paint)
}
choose(0);requestAnimationFrame(paint)
})();
