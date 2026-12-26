(()=>{
'use strict';
const id=s=>document.getElementById(s),$=s=>document.querySelector(s),many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const parts=[
["Horizontal", "El primer seguidor lee el relieve del disco y desplaza la pluma de izquierda a derecha."], ["Vertical", "El segundo recorre otro perfil del mismo ciclo. Juntos describen curvas en el papel."], ["Contacto", "La tercera leva retira la pluma entre letras. El mando superior permite levantarla a voluntad."], ["Brazo", "El varillaje amplifica los desplazamientos. La escala y los perfiles de este modelo son ilustrativos."], ["Firma", "Abre Crear y escribe tu nombre. También puedes añadir un dibujo a mano antes de guardar."]];
id('parts').innerHTML=parts.map(([a,b],i)=>`<button data-p="${i}"><i>0${i+1}</i><span><b>${a}</b> · ${b}</span></button>`).join('');
function fit(){const a=$('aside');if(!a.clientHeight)return;for(let n=19;n>=10.5;n-=.5){a.style.fontSize=n+'px';if(a.querySelector('a').getBoundingClientRect().bottom<a.getBoundingClientRect().bottom-10)break}}
onresize=fit;fit();id('notes').onclick=()=>{$('aside').classList.add('open');fit()};id('closeNotes').onclick=()=>$('aside').classList.remove('open');
const modal=$('dialog'),song=id('song'),panel=id('machine'),g=panel.getContext('2d');
const key='Universe.MEC-0013.R21',pad=id('pad'),ctx=pad.getContext('2d'),ring=(x,y,w,h=w,k=0)=>Array.from({length:181},(_,j)=>{let a=j*Math.PI/90,r=k?Math.cos(k*a):1;return [x+w*r*Math.cos(a),y+h*r*Math.sin(a)]});
const glyph={
 A:'062046 1434',B:'06003041423303 033344453606',C:'4130100105163645',D:'06002041452606',E:'40000646 0333',F:'060040 0333',G:'41301001051636454323',H:'0006 4046 0343',I:'0040 2026 0646',J:'004045361605',K:'0006 400346',L:'000646',M:'0600234046',N:'06004640',O:'100105163645413010',P:'06003041423303',Q:'100105163645413010 2446',R:'06003041423303 2346',S:'413010010213334445361605',T:'0040 2026',U:'000516364540',V:'002640',W:'0006234640',X:'0046 4006',Y:'002340 2326',Z:'00400646',
 0:'100105163645413010 0541',1:'022026 0646',2:'01103041420646',3:'004023334445361605',4:'343600 30400444',5:'400003334445361605',6:'40300105163645433303',7:'004016',8:'100102133342413010 1304051636454433',9:'43330301103041453616',
 '.':'2526',',':'2517','-':'0343','!':'2023 2526','?':'011030414223 2526',':':'2122 2526',' ':''
};
glyph[4]='3036 300444';
function pathFor(ch){
 const base=ch.normalize('NFD')[0],code=glyph[base]||'';
 const paths=code?code.split(' ').map(s=>s.match(/../g).map(v=>[+v[0],+v[1]])):[];
 if(ch==='Ñ')paths.push([[0,-1],[1,-2],[3,-1],[4,-2]]);
 if('ÁÉÍÓÚ'.includes(ch))paths.push([[2,-1],[3,-2]]);
 if(ch==='Ü')paths.push([[1,-1],[1,-1.4]],[[3,-1],[3,-1.4]]);
 return paths
}
const valid=s=>typeof s==='string'&&s.length<=40&&s.trim()&&/^[A-ZÁÉÍÓÚÜÑ0-9 .,!:?\-]+$/.test(s);
function lettering(text){
 let out=[],lines=text.toUpperCase().match(/.{1,12}/g)||[];
 lines.forEach((row,n)=>[...row].forEach((c,i)=>pathFor(c).forEach(p=>out.push(p.map(([x,y])=>[300+(i-row.length/2)*46+7+x*8,lines.length===1?132+y*16:55+n*160+y*16])))));
 return out
}
let raised=false,gaps=[],profiles;
function sync(){id('lift').textContent=raised?'Bajar pluma':'Elevar pluma';id('lift').classList.toggle('on',raised)}
id('lift').onclick=()=>{raised=!raised;sync()};
id('type').onclick=()=>{let val=id('phrase').value.toUpperCase();if(!valid(val))return id('msg').textContent='Usa letras, números o puntuación básica.';draft=lettering(val);redraw();id('msg').textContent=''};
const bank=['UNIVERSE','MAILLARDET','ARTE Y LÓGICA','HOLA MUNDO','AÑO 1800'].map(t=>[t,lettering(t)]).concat([
['Mariposa',[ring(200,117,97,87),ring(400,117,97,87),ring(233,246,65,75),ring(367,246,65,75),ring(300,180,12,103),[[240,30],[300,85],[360,30]]]],
['Rosa de ocho pétalos',[ring(300,180,211,165,4),ring(300,180,33)]],
['Velero',[[[85,252],[515,252],[437,310],[155,310],[85,252]],[[295,248],[295,32],[110,227],[295,227]],[[310,76],[470,226],[310,226],[310,76]]]],
['Amanecer',[ring(400,83,54),[[10,300],[190,65],[333,250],[441,146],[590,300],[10,300]],[[145,125],[184,160],[203,125],[240,130]]]],
['Estrella',[Array.from({length:11},(_,i)=>[300+Math.sin(.628318*i)*(i%2?77:166),180-Math.cos(.628318*i)*(i%2?77:166)])]],
]).map(([name,paths])=>({name,paths}));
try{for(let a of JSON.parse(localStorage.getItem(key)||'[]'))if(a.paths?.length&&a.paths.every(p=>p.length&&p.every(b=>b.length===2&&b.every(Number.isFinite))))bank.push(a)}catch{}
let current,t,run,slow=false,lastMs=0,segments,starts,total,draft,edit,creating,line;
function pause(){run=false;id('play').textContent='▶ Reproducir'}
function choose(i){
 pause();raised=false;sync();current=i;t=0;total=0;segments=[];starts=[];let a=[0,0];
 song.replaceChildren(...bank.map((b,n)=>new Option(String(n+1).padStart(2,'0')+' · '+(n>=10?'(nuevo) ':'')+b.name,n)));song.value=i;
 bank[i].paths.forEach((p,k)=>{starts.push(total);p.forEach((b,j)=>{let from=total;total+=Math.max(1,Math.hypot(b[0]-a[0],b[1]-a[1]));segments.push({a,b,k,from,to:total,ink:j>0});a=b})});
 gaps=[];let idx=0;profiles=Array.from({length:360},(_,k)=>{let w=k/360*total;while(segments[idx].to<w)idx++;let a=segments[idx],p=(w-a.from)/(a.to-a.from);return [...a.a.map((v,i)=>(v+(a.b[i]-v)*p)/(i?360:600)),+a.ink]});
let strip=id('strip');strip.style.overflow='hidden';strip.style.gridTemplateColumns='repeat('+starts.length+',1fr)';strip.innerHTML=many(starts.length,k=>'<button style="min-width:0;padding:0" title="Trazo '+(k+1)+'"></button>');Array.from(strip.children).forEach((b,k)=>b.onclick=()=>{pause();t=starts[k]})
}
song.onchange=()=>choose(+song.value);
id('play').onclick=()=>{if(run)return pause();if(t>=total)t=0;run=true;id('play').textContent='Pausar'};
id('step').onclick=()=>{pause();t=t>=total?0:starts.find(a=>a>t)??total};
id('slow').onclick=()=>id('slow').classList.toggle('on',slow=!slow);
id('reset').onclick=()=>{choose(current);focus(-1);slow=false;id('slow').classList.remove('on')};
function redraw(){ctx.clearRect(0,0,600,360);ctx.lineWidth=2;ctx.strokeStyle='#193343';for(let p of draft){ctx.beginPath();for(let [x,y] of p)ctx.lineTo(x,y);ctx.stroke()}}
function point(e){let r=pad.getBoundingClientRect();return [Math.max(0,Math.min(600,(e.clientX-r.left)*600/r.width)),Math.max(0,Math.min(360,(e.clientY-r.top)*360/r.height))]}
pad.onpointerdown=e=>{if(!edit||!e.isPrimary||draft.length>=96)return;pad.setPointerCapture(e.pointerId);line=[point(e)];draft.push(line)};
pad.onpointermove=e=>{if(!line||!e.isPrimary)return;let b=point(e),a=line.at(-1);if(line.length<2000&&Math.hypot(a[0]-b[0],a[1]-b[1])>2){line.push(b);redraw()}};
pad.onlostpointercapture=()=>{if(line?.length===1)draft.pop();line=null;redraw()};
id('undo').onclick=()=>{draft.pop();redraw()};id('clear').onclick=()=>{draft=[];redraw()};
function editor(kind){id('phrase').value='';pause();creating=kind!=='view';edit=creating||current>=10;draft=kind==='new'?[]:structuredClone(bank[current].paths);id('typing').style.display=edit?'flex':'none';id('undo').hidden=id('clear').hidden=!edit;
id('info').textContent=edit?'Dibuja con el mouse o el dedo. Trazar texto reemplaza el boceto. Máximo 96 trazos.':'Modelo protegido. Crea una versión para editarlo.';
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
if(run){let old=t;t+=dt*id('flow').value*1.65*(slow?.25:1);if(raised)gaps.push([old,t]);if(t>=total){if(id('loop').checked){t=0;gaps=[]}else{t=total;pause()}}}
let m=segments.find(a=>a.to>t)||segments.at(-1),f=(t-m.from)/(m.to-m.from),X=m.a[0]+(m.b[0]-m.a[0])*f,Y=m.a[1]+(m.b[1]-m.a[1])*f;
let contact=m.ink&&!raised;id('phase').textContent=Math.round(t/total*100)+' %';id('beat').textContent='Trazo '+(m.k+1)+' / '+starts.length;id('status').textContent=contact?'En contacto':'Punta elevada';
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
g.beginPath();let z=0;
for(let a of segments){if(a.from>=t)break;if(!a.ink)continue;
let lo=a.from,hi=Math.min(t,a.to);
function mark(c,d){if(d<=c)return;for(let w of [c,d]){let p=(w-a.from)/(a.to-a.from);g[w===c?'moveTo':'lineTo'](478+a.a[0]+(a.b[0]-a.a[0])*p,97+a.a[1]+(a.b[1]-a.a[1])*p)}}
while(z<gaps.length&&gaps[z][1]<=lo)z++;
for(let n=z;n<gaps.length&&gaps[n][0]<hi;n++){mark(lo,gaps[n][0]);lo=Math.max(lo,gaps[n][1])}mark(lo,hi)}
g.strokeStyle='#173149';g.lineWidth=2.8;g.stroke();
txt('MEMORIA DE LEVAS    ·    '+bank[current].name.slice(0,35),780,34,light,17);let u=478+X,v=97+Y,rot=t/total*pi*2;
metal(51,38,16,467,true);
for(let i=0;i<3;i++){
 let y=103+i*171,q=[X/600,Y/360,+contact][i],r=39+q*32;
metal(58,y-7,305,14);gear(145,y,78,36,rot);
g.beginPath();profiles.forEach((p,k)=>{let a=rot-k*pi/180,b=39+p[i]*32;g.lineTo(145+b*Math.cos(a),y+b*Math.sin(a))});g.closePath();g.fillStyle=grad(145,y-67,0,134,light,brass,rim);g.fill();g.strokeStyle=light;g.lineWidth=2;g.stroke();
 nut(145,y,14);l(145,y,145+39*Math.cos(rot),y+39*Math.sin(rot),rim,5);
 metal(145+r,y-6,260-r,12);nut(145+r,y,8);
 box(236,y-50,155,32,dark,8);txt(['01   X   '+Math.round(X),'02   Y   '+Math.round(Y),'03   '+(contact?'APOYO':'ALZADA')][i],314,y-28,cyan);
}
metal(398,43,19,457,true);
let ax=407,ay=265,bx=u-18,by=v-56-(contact?0:14),dist=Math.hypot(bx-ax,by-ay),a=Math.atan2(by-ay,bx-ax)-Math.acos(dist/760),ex=(ax+bx)*.5,ey=55+(by-41)*.65;
function arm(x,y,b,c){l(x,y,b,c,'#56311e',27);l(x,y,b,c,brass,22);l(x,y-6,b,c-6,light,4);l(x,y+4,b,c+4,rim,6);nut(x,y,18)}
arm(ax,ay,ex,ey);arm(ex,ey,bx,by);nut(bx,by,15);
let lift=contact?0:14;l(u,v-lift,u-44,v-128-lift,'#251a19',5);l(u-4,v-12-lift,u-44,v-128-lift,'#a4381f',12);l(u-6,v-14-lift,u-46,v-129-lift,light,2);
circle(u,v,6,contact?'#193648':'transparent',contact?light:'#158890');
txt('04    BRAZO TELESCÓPICO',573,528);txt('05    HOJA DE DIBUJO',961,528)
 requestAnimationFrame(paint)
}
const pi2=Math.PI*2;
choose(0);requestAnimationFrame(paint)
})();
