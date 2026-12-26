(()=>{
'use strict';
const id=s=>document.getElementById(s),$=s=>document.querySelector(s),many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const parts=[
["Leva X", "El perfil de la primera leva determina la posición horizontal del lápiz."], ["Leva Y", "La segunda controla la altura del trazo en la hoja. Ambas se leen al mismo tiempo."], ["Elevación", "Una tercera orden separa la punta del papel al pasar de un trazo al siguiente."], ["Brazo", "El codo cambia de ángulo para que la mano siga la trayectoria. Aquí se simplifica el varillaje."], ["Papel", "La tinta registra solo el recorrido en contacto. Cada segmento de la barra inferior selecciona un trazo."]];
id('parts').innerHTML=parts.map(([a,b],i)=>`<button data-p="${i}"><i>0${i+1}</i><span><b>${a}</b> · ${b}</span></button>`).join('');
function fit(){const a=$('aside');if(!a.clientHeight)return;for(let n=19;n>=10.5;n-=.5){a.style.fontSize=n+'px';if(a.querySelector('a').getBoundingClientRect().bottom<a.getBoundingClientRect().bottom-10)break}}
onresize=fit;fit();id('notes').onclick=()=>{$('aside').classList.add('open');fit()};id('closeNotes').onclick=()=>$('aside').classList.remove('open');
const modal=$('dialog'),song=id('song'),panel=id('machine'),g=panel.getContext('2d');
const key='Universe.MEC-0010.R20',pad=id('pad'),ctx=pad.getContext('2d'),ring=(x,y,w,h=w,k=0)=>Array.from({length:181},(_,j)=>{let a=j*Math.PI/90,r=k?Math.cos(k*a):1;return [x+w*r*Math.cos(a),y+h*r*Math.sin(a)]}),bank=[
['Mariposa',[ring(200,117,97,87),ring(400,117,97,87),ring(233,246,65,75),ring(367,246,65,75),ring(300,180,12,103),[[240,30],[300,85],[360,30]]]],
['Rosa de ocho pétalos',[ring(300,180,211,165,4),ring(300,180,33)]],
['Velero',[[[85,252],[515,252],[437,310],[155,310],[85,252]],[[295,248],[295,32],[110,227],[295,227]],[[310,76],[470,226],[310,226],[310,76]]]],
['Órbitas',[ring(300,180,240,67),ring(300,180,70,162),ring(300,180,122),ring(300,180,18)]],
['Amanecer',[ring(400,83,54),[[10,300],[190,65],[333,250],[441,146],[590,300],[10,300]],[[145,125],[184,160],[203,125],[240,130]]]],
['Estrella',[Array.from({length:11},(_,i)=>[300+Math.sin(.628318*i)*(i%2?77:166),180-Math.cos(.628318*i)*(i%2?77:166)])]],
['Retrato lunar',[ring(300,180,155),ring(242,140,13,21),ring(358,140,13,21),ring(300,200,95,75).slice(12,79)]],
['Trébol',[ring(300,180,163,160,3),[[300,180],[310,235],[360,330]]]],
['Espiral',[Array.from({length:400},(_,i)=>[300+i*.52*Math.cos(i/12),180+i*.41*Math.sin(i/12)])]],
['Ondas',Array.from({length:5},(_,i)=>Array.from({length:201},(_,j)=>[50+j*2.5,78+i*50+33*Math.sin(j/10+i)]))]
].map(([name,paths])=>({name,paths}));
try{for(let a of JSON.parse(localStorage.getItem(key)||'[]'))if(a.paths?.length&&a.paths.every(p=>p.length&&p.every(b=>b.length===2&&b.every(Number.isFinite))))bank.push(a)}catch{}
let current,t,run,slow=false,lastMs=0,segments,starts,total,draft,edit,creating,line;
function pause(){run=false;id('play').textContent='▶ Reproducir'}
function choose(i){
 pause();current=i;t=0;total=0;segments=[];starts=[];let a=[0,0];
 song.replaceChildren(...bank.map((b,n)=>new Option(String(n+1).padStart(2,'0')+' · '+(n>=10?'(nuevo) ':'')+b.name,n)));song.value=i;
 bank[i].paths.forEach((p,k)=>{starts.push(total);p.forEach((b,j)=>{let from=total;total+=Math.max(1,Math.hypot(b[0]-a[0],b[1]-a[1]));segments.push({a,b,k,from,to:total,ink:j>0});a=b})});
 let strip=id('strip');strip.style.gridTemplateColumns='repeat('+starts.length+',1fr)';strip.innerHTML=many(starts.length,k=>'<button title="Trazo '+(k+1)+'"></button>');Array.from(strip.children).forEach((b,k)=>b.onclick=()=>{pause();t=starts[k]})
}
song.onchange=()=>choose(+song.value);
id('play').onclick=()=>{if(run)return pause();if(t>=total)t=0;run=true;id('play').textContent='Pausar'};
id('step').onclick=()=>{pause();t=t>=total?0:starts.find(a=>a>t)??total};
id('slow').onclick=()=>id('slow').classList.toggle('on',slow=!slow);
id('reset').onclick=()=>{choose(current);focus(-1);slow=false;id('slow').classList.remove('on')};
function redraw(){ctx.clearRect(0,0,600,360);ctx.lineWidth=2;ctx.strokeStyle='#193343';for(let p of draft){ctx.beginPath();for(let [x,y] of p)ctx.lineTo(x,y);ctx.stroke()}}
function point(e){let r=pad.getBoundingClientRect();return [Math.max(0,Math.min(600,(e.clientX-r.left)*600/r.width)),Math.max(0,Math.min(360,(e.clientY-r.top)*360/r.height))]}
pad.onpointerdown=e=>{if(!edit||!e.isPrimary||draft.length>=48)return;pad.setPointerCapture(e.pointerId);line=[point(e)];draft.push(line)};
pad.onpointermove=e=>{if(!line||!e.isPrimary)return;let b=point(e),a=line.at(-1);if(line.length<2000&&Math.hypot(a[0]-b[0],a[1]-b[1])>2){line.push(b);redraw()}};
pad.onlostpointercapture=()=>{if(line?.length===1)draft.pop();line=null;redraw()};
id('undo').onclick=()=>{draft.pop();redraw()};id('clear').onclick=()=>{draft=[];redraw()};
function editor(kind){pause();creating=kind!=='view';edit=creating||current>=10;draft=kind==='new'?[]:structuredClone(bank[current].paths);id('undo').hidden=id('clear').hidden=!edit;
id('info').textContent=edit?'Dibuja con el mouse o el dedo. Suelta para levantar el lápiz. Máximo 48 trazos.':'Modelo protegido. Crea una versión para editarlo.';
 id('save').hidden=id('name').hidden=!edit;id('copy').hidden=creating;id('name').value=creating?'':bank[current].name;id('msg').textContent='';
redraw();if(!modal.open)modal.showModal()}
id('matrix').onclick=()=>editor('view');id('compose').onclick=()=>editor('new');id('copy').onclick=()=>editor('copy');id('exit').onclick=()=>modal.close();
document.onkeydown=e=>{if(e.key==='F8'){e.preventDefault();modal.open?modal.close():editor('view')}};
document.onvisibilitychange=()=>{if(document.hidden)pause()};
id('save').onclick=()=>{
 if(!draft.length)return id('msg').textContent='Dibuja primero.';const name=id('name').value.trim();if(!edit||!name)return id('msg').textContent='Escribe un nombre.';
 const next=bank.slice(),i=creating?bank.length:current;next[i]={paths:draft,name};
 try{localStorage.setItem(key,JSON.stringify(next.slice(10)))}catch{return id('msg').textContent='El navegador bloqueó el guardado local.'}
 bank[i]=next[i];modal.close();choose(i)
};
let zone=-1,zoom=[0,0,1];
const points=[[0, 0, 2], [0, 120, 2], [0, 275, 2], [175, 0, 1.45], [370, 65, 1.48]];function focus(i){zone=i;document.querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('active',+b.dataset.p===i));id('closeNotes').click()}
id('home').onclick=()=>focus(-1);document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>focus(+b.dataset.p));
panel.onclick=e=>{
 const r=panel.getBoundingClientRect(),z=Math.min(r.width/1160,r.height/550),x=(e.clientX-r.left-r.width/2)/z+580,y=(e.clientY-r.top-r.height/2)/z+275;
focus(zone>=0?-1:x<330?Math.min(2,Math.floor(y/180)):x<460?3:4)};
function paint(ms){
 const dt=Math.min(.09,(ms-lastMs)/1000);lastMs=ms;
if(run){t+=dt*id('flow').value*1.65*(slow?.25:1);if(t>=total){if(id('loop').checked)t=0;else{t=total;pause()}}}
let m=segments.find(a=>a.to>t)||segments.at(-1),f=(t-m.from)/(m.to-m.from),X=m.a[0]+(m.b[0]-m.a[0])*f,Y=m.a[1]+(m.b[1]-m.a[1])*f;
id('phase').textContent=Math.round(t/total*100)+' %';id('beat').textContent='Trazo '+(m.k+1)+' / '+starts.length;id('status').textContent=m.ink?'En contacto':'Punta elevada';
Array.from(id('strip').children).forEach((b,i)=>b.className=i===m.k?'now':'hit');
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
box(427,53,704,448,'#4f2f23',18);box(437,62,684,428,grad(440,60,680,430,'#cfaa70','#fff6da','#edcc92'),9);
for(let i=0;i<4;i++)nut(451+(i%2)*652,77+(i>>1)*397);
g.beginPath();for(let a of segments){if(a.from>t)break;if(a.ink){g.moveTo(478+a.a[0],97+a.a[1]);g.lineTo(478+(a===m?X:a.b[0]),97+(a===m?Y:a.b[1]))}}g.strokeStyle='#173149';g.lineWidth=2.8;g.stroke();
let u=478+X,v=97+Y,rot=t/total*pi*2;
metal(51,38,16,467,true);
for(let i=0;i<3;i++){
 let y=103+i*171,q=[X/600,Y/360,+m.ink][i],r=59+q*42;
 metal(58,y-7,305,14);gear(145,y,72,32,rot);
 circle(145+q*42,y,53,grad(120,y-52,0,110,light,brass,rim),light);
 nut(145,y,14);l(145,y,145+39*Math.cos(rot),y+39*Math.sin(rot),rim,5);
 metal(145+r,y-6,338-r,12);nut(145+r,y,8);
 box(236,y-50,155,32,dark,8);txt(['01   X   '+Math.round(X),'02   Y   '+Math.round(Y),'03   '+(m.ink?'APOYO':'ALZADA')][i],314,y-28,cyan);
}
metal(398,43,19,457,true);
let ax=407,ay=265,bx=u-18,by=v-56-(m.ink?0:14),dist=Math.hypot(bx-ax,by-ay),a=Math.atan2(by-ay,bx-ax)-Math.acos(dist/760),ex=(ax+bx)*.5,ey=55+(by-41)*.65;
function arm(x,y,b,c){l(x,y,b,c,'#56311e',27);l(x,y,b,c,brass,22);l(x,y-6,b,c-6,light,4);l(x,y+4,b,c+4,rim,6);nut(x,y,18)}
arm(ax,ay,ex,ey);arm(ex,ey,bx,by);nut(bx,by,15);
let lift=m.ink?0:14;l(u,v-lift,u-44,v-128-lift,'#251a19',5);l(u-4,v-12-lift,u-44,v-128-lift,'#a4381f',12);l(u-6,v-14-lift,u-46,v-129-lift,light,2);
circle(u,v,6,m.ink?'#193648':'transparent',m.ink?light:'#158890');
txt('04    BRAZO TELESCÓPICO',573,528);txt('05    HOJA DE DIBUJO',961,528)
 requestAnimationFrame(paint)
}
const pi2=Math.PI*2;
choose(0);requestAnimationFrame(paint)
})();
