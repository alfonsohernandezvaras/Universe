'use strict';
// 01. Geometría común a la representación y a la física.
function pillars(c){
    const result=[];let x=c.walls[0].x1;
    for(const a of [...c.gates].sort((a,b)=>a.x-b.x)){
        const end=a.x-a.width/2;if(end>x)result.push({x1:x,y1:c.gateY,x2:end,y2:c.gateY,r:1});x=a.x+a.width/2;
    }
    if(x<c.walls[1].x1)result.push({x1:x,y1:c.gateY,x2:c.walls[1].x1,y2:c.gateY,r:1});return result;
}
function bumpers(c,mode){return c.bumpers||[];}
// 02. Estado y objetos DOM; no se utiliza Canvas.
const $=id=>document.getElementById(id);let c=structuredClone(CONFIG),engine,angle=-Math.PI/2,active=false,bounced=false,elapsed=0,score=0,shots=0,last=0,won=false,editing=false,scale=1,used=new Set(),isChallenge=true;
const challenge=()=>isChallenge;
function record(){try{return Number(localStorage.getItem('delta7.complete.'+MODE+'.'+challenge()))||0;}catch{return 0;}}
function updateRecord(){try{localStorage.setItem('delta7.complete.'+MODE+'.'+challenge(),Math.max(score,record()));}catch{}}
function prepare(){engine=new Bagatelle({...c,ballCount:1,pins:[],pockets:[],walls:[...c.walls,...bumpers(c,MODE),...pillars(c)]});engine.dt=1/960;active=false;bounced=false;elapsed=0;}
function reset(){score=0;shots=0;won=false;used.clear();prepare();$('notice').textContent='';}
function map(){return {sx:c.art.w/(c.walls[1].x1-c.walls[0].x1),sy:c.art.h/(c.walls[0].y2-c.gateY)};}
function pos(x,y){let m=map();return {x:c.art.x+(x-c.walls[0].x1)*m.sx,y:c.art.y+(y-c.gateY)*m.sy};}
function point(e){let r=$('board').getBoundingClientRect(),m=map();return {x:c.walls[0].x1+((e.clientX-r.left)/scale-c.art.x)/m.sx,y:c.gateY+((e.clientY-r.top)/scale-c.art.y)/m.sy};}
function aim(e){if(!active){let p=point(e);angle=Math.atan2(p.y-c.spawn.y,p.x-c.spawn.x);}}
$('play').onpointermove=aim;$('play').onpointerdown=e=>{if(e.button||editing||active||won||shots>=c.ballCount)return;aim(e);if(Math.sin(angle)>=0)return;active=engine.launch(c.power/100,angle);if(active)shots++;};
function fit(){let v=$('viewport');scale=Math.min(v.clientWidth/1212,v.clientHeight/1280);Object.assign($('board').style,{left:(v.clientWidth-1212*scale)/2+'px',top:(v.clientHeight-1280*scale)/2+'px',transform:`scale(${scale})`});}window.addEventListener('resize',fit);
function rect(el,r){Object.assign(el.style,{left:r.x+'px',top:r.y+'px',width:r.w+'px',height:r.h+'px'});}
function tick(dt){
    if(!active)return;
    // Evaluar cada paso del motor para no perder rebotes entre cuadros.
    engine.acc+=dt;
    while(active && engine.acc>=engine.dt){
        const b=engine.balls[0], x=b.x,y=b.y,vx=b.vx,vy=b.vy;
        engine.acc-=engine.dt; engine.step(); elapsed+=engine.dt;
        if(MODE==='mississippi' && bumpers(c,MODE).some(w=>{
            const dx=w.x2-w.x1,dy=w.y2-w.y1,l=dx*dx+dy*dy;
            const u=Math.max(0,Math.min(1,((b.x-w.x1)*dx+(b.y-w.y1)*dy)/l));
            return Math.hypot(b.x-w.x1-u*dx,b.y-w.y1-u*dy)<=b.r+w.r+.1 && Math.hypot(b.vx-vx,b.vy-vy)>15;
        }))bounced=true;
        if(y>c.gateY && b.y<=c.gateY){
            const cross=x+(b.x-x)*(y-c.gateY)/(y-b.y);
            const gate=c.gates.find(g=>Math.abs(cross-g.x)<=g.width/2-b.r);
            if(gate){const valid=(MODE!=='mississippi'||bounced)&&(!used.has(gate)||challenge());const points=valid?gate.points:0;if(valid)used.add(gate);score+=points;updateRecord();finish(points?`Arco ${points}: +${points}`:'Arco repetido o tiro inválido');}
        }
        if(active&&(b.dead||elapsed>12||Math.hypot(b.vx,b.vy)<8))finish('Tiro terminado');
    }
}
function finish(msg){won=challenge()&&score>=c.target;prepare();$('notice').textContent=msg+(won?' · WIN':shots>=c.ballCount?' · '+(challenge()?'GAME OVER':'Fin de partida'):'');}

// 03. Objetos independientes sobre las casillas originales.
function draw(){let b=engine.balls[0],p=pos(b.x,b.y),m=map(),r=b.r*Math.min(m.sx,m.sy),ready=!active&&!won&&shots<c.ballCount;rect($('ball'),{x:p.x-r,y:p.y-r,w:2*r,h:2*r});$('ball').hidden=!(active||ready);let a=Math.atan2(Math.sin(angle)*m.sy,Math.cos(angle)*m.sx),len=c.cueLength;rect($('cue'),{x:p.x-Math.cos(a)*(r+5)-len,y:p.y-Math.sin(a)*(r+5)-c.cueWidth/2,w:len,h:c.cueWidth});$('cue').style.transform=`rotate(${a}rad)`;$('cue').hidden=!ready;rect($('aim'),{x:p.x,y:p.y,w:130,h:2});$('aim').style.transform=`rotate(${a}rad)`;$('aim').hidden=!ready;for(let [k,v] of Object.entries({score, target:challenge()?c.target:'—',remaining:Math.max(0,c.ballCount-shots),record:record()}))$(k).textContent=String(v).padStart(k==='remaining'?2:4,'0');$('progress').firstChild.style.width=(challenge()?Math.min(100,100*score/c.target):0)+'%';let n=Math.max(0,Math.floor(c.ballCount-shots));if($('stock').childElementCount!==n){$('stock').replaceChildren();for(let i=0;i<n;i++){let el=document.createElement('i');el.className='ball';$('stock').append(el);}}}
function frame(t){tick(Math.max(0,Math.min(.05,(t-last)/1000)));last=t;draw();requestAnimationFrame(frame);}
function resize(w,h){let l=c.walls[0].x1,r=c.walls[1].x1,t=c.walls[0].y1,b=c.walls[0].y2,sx=w/(r-l),sy=h/(b-t),X=x=>l+(x-l)*sx,Y=y=>t+(y-t)*sy;for(let z of [...c.walls,...c.bumpers]){z.x1=X(z.x1);z.x2=X(z.x2);z.y1=Y(z.y1);z.y2=Y(z.y2);}for(let g of c.gates){g.x=X(g.x);g.width*=sx;}c.spawn.x=X(c.spawn.x);c.spawn.y=Y(c.spawn.y);c.gateY=Y(c.gateY);c.width=Math.max(600,l+w+20);c.height=Math.max(1000,t+h+20);}
function build(){let root=$('objects');root.replaceChildren();rect($('play'),c.art);let fields={width:[()=>c.walls[1].x1-c.walls[0].x1,v=>resize(v,c.walls[0].y2-c.walls[0].y1)],height:[()=>c.walls[0].y2-c.walls[0].y1,v=>resize(c.walls[1].x1-c.walls[0].x1,v)],radius:[()=>c.radius,v=>c.radius=v],drag:[()=>c.drag,v=>c.drag=v],restitution:[()=>c.restitution,v=>c.restitution=Math.min(1,v)],maxSpeed:[()=>c.maxSpeed,v=>c.maxSpeed=v],gateCount:[()=>c.gates.length,null],gateWidth:[()=>c.gates[0].width,v=>c.gates.forEach(g=>g.width=v)],gateY:[()=>c.gateY,v=>c.gateY=v],gap:[()=>c.gates[1].x-c.gates[0].x-c.gates[0].width,null]};for(let [k,r] of Object.entries(c.ui)){let el=document.createElement(fields[k]?'input':'div');el.id=k;el.className='obj';rect(el,r);root.append(el);if(fields[k]){el.classList.add('field');el.type='number';el.step='any';el.value=+fields[k][0]().toFixed(3);el.disabled=!editing||!fields[k][1];el.onchange=()=>{let v=el.valueAsNumber;if(Number.isFinite(v)&&v>=0&&v<=5000&&(v>0||k==='drag'||k==='restitution')){fields[k][1](v);reset();build();}};}else if(['score','target','remaining','record'].includes(k))el.classList.add('digit');else if(k==='progress'){el.classList.add('bar');el.append(document.createElement('i'));}else if(k==='stock')el.classList.add('stock');else{el.classList.add('hot');el.setAttribute('role','button');el.tabIndex=0;el.setAttribute('aria-label',k);el.onkeydown=e=>{if(e.key==='Enter')el.click();};}}
$('original').classList.toggle('selected',!challenge());$('challenge').classList.toggle('selected',challenge());$('original').onclick=()=>{isChallenge=false;reset();build();};$('challenge').onclick=()=>{isChallenge=true;reset();build();};$('reset').onclick=reset;$('edit').onclick=toggle;$('advanced').onclick=()=>{if(editing)fine();};$('save').onclick=async()=>{if(!editing)return;try{let r=await fetch('save.php?mode='+MODE,{method:'POST',headers:{'Content-Type':'application/json','X-Bagatelle-Editor':'1'},body:JSON.stringify(c)});if(!r.ok)throw Error(await r.text());$('notice').textContent='GUARDADO';}catch(e){$('notice').textContent=e.message;}};$('factory').onclick=async()=>{if(editing&&confirm('Restaurar valores de fábrica?')){let r=await fetch(MODE+'.default.json');if(r.ok){c=await r.json();reset();build();}}};}
// 04. F8 habilita los campos existentes; ajuste fino dentro del lateral.
function toggle(){if(active)return;editing=!editing;$('board').classList.toggle('editing',editing);$('fine').hidden=true;build();}
function fine(){let f=$('fine');f.hidden=!f.hidden;if(f.hidden)return;f.replaceChildren();let sel=document.createElement('select');let items={mesa:c.art,lanzamiento:c.spawn,config:c,...c.ui};c.gates.forEach((g,i)=>items['arco '+(i+1)]=g);c.bumpers.forEach((g,i)=>items['banda '+(i+1)]=g);c.walls.forEach((g,i)=>items['pared '+(i+1)]=g);for(let k of Object.keys(items))sel.add(new Option(k,k));f.append(sel);let body=document.createElement('div');f.append(body);function populate(){body.replaceChildren();let o=items[sel.value];for(let [k,v] of Object.entries(o)){if(typeof v!=='number'||['gx','gy','width','height'].includes(k))continue;let l=document.createElement('label');l.textContent=k;let input=document.createElement('input');input.type='number';input.step='any';input.value=v;input.onchange=()=>{if(Number.isFinite(input.valueAsNumber)&&Math.abs(input.valueAsNumber)<=10000){o[k]=input.valueAsNumber;reset();build();}};l.append(input);body.append(l);}}sel.onchange=populate;populate();}
window.addEventListener('keydown',e=>{if(e.key==='F8'||(e.key==='8'&&e.target.tagName!=='INPUT')){e.preventDefault();if(!e.repeat)toggle();}});fit();reset();build();requestAnimationFrame(frame);
