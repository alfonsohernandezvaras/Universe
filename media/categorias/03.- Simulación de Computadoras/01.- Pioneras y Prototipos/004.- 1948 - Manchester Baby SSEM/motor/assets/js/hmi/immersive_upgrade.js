// RESPONSABILIDAD DEL ARCHIVO: Vistas de detalle inmersivas; no compone el MAIN.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · ARCHIVO: public/assets/js/hmi/immersive_upgrade.js.
// Nota: este encabezado identifica la responsabilidad del archivo; conservar las secciones internas al modificarlo.
// MIT-SSEM LB01 · IMMERSIVE REALISM UPGRADE
// Capa híbrida estilo MIT - Baby Ssem: sala/racks realistas, switches clicables y secuencia eléctrica.
(function(){
  const $=id=>document.getElementById(id);
  window.USER_PROGRAMS=window.USER_PROGRAMS||{};
  window.SSEM_HW={
    breakers:[false,false,false,false,false,false],
    names:['MAIN ISOLATOR','FILAMENT LT','RECTIFIER HT','CLOCK SUPPLY','WILLIAMS CRT','CONTROL GATES'],
    rackHotspots:[], switchHotspots:[], hover:''
  };
  function allOn(){return SSEM_HW.breakers.every(Boolean)}
  const oldPower=SSEMUI.powerOn;
  SSEMUI.powerOn=function(){SSEM_HW.breakers=SSEM_HW.breakers.map(()=>true); oldPower(); log('POWER RACK: cierre completo de fuentes · MAIN/LT/HT/CLOCK/CRT/GATES');};
  SSEMUI.powerOff=function(){SSEM_HW.breakers=SSEM_HW.breakers.map(()=>false); SSEM.power=false; SSEM.running=false; SSEM.phase='COLD'; log('POWER RACK: máquina desenergizada');};
  const oldUpdate=window.updateUI;
  window.updateUI=function(){oldUpdate();
    if(!allOn() && SSEM.power){SSEM.power=false; SSEM.running=false; SSEM.phase='COLD'}
    if(allOn() && !SSEM.power){SSEM.powerOn(); log('Interlock OK: fuentes cerradas desde rack físico')}
    const list=['MAIN','LT','HT','CLOCK','CRT','GATES'].map((n,i)=>`<div class="powerRow real"><span>${n}</span><button onclick="SSEM_HW.toggle(${i})">${SSEM_HW.breakers[i]?'ON':'OFF'}</button><i class="lamp ${SSEM_HW.breakers[i]?'on':''}"></i></div>`).join('');
    const ps=$('powerStack'); if(!document.getElementById('powerStack')?.dataset.stable) if(ps) ps.innerHTML=list;
  };
  SSEM_HW.toggle=function(i){SSEM_HW.breakers[i]=!SSEM_HW.breakers[i]; log(`${SSEM_HW.names[i]} → ${SSEM_HW.breakers[i]?'ON':'OFF'}`); if(allOn())SSEM.powerOn(); if(!allOn()){SSEM.power=false;SSEM.running=false;SSEM.phase='COLD'}};
  function addCanvasInteraction(){const cv=$('scene'); if(!cv)return; cv.addEventListener('click',e=>{let r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top-30; for(const h of SSEM_HW.switchHotspots){if(x>=h.x&&x<=h.x+h.w&&y>=h.y&&y<=h.y+h.h){SSEM_HW.toggle(h.i);return}} for(const h of SSEM_HW.rackHotspots){if(x>=h.x&&x<=h.x+h.w&&y>=h.y&&y<=h.y+h.h){mode=h.mode;buildTabs&&buildTabs();log('Frente de rack: '+h.label);return}}}); cv.addEventListener('mousemove',e=>{let r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top-30,hit=false;[...SSEM_HW.rackHotspots,...SSEM_HW.switchHotspots].forEach(h=>{if(x>=h.x&&x<=h.x+h.w&&y>=h.y&&y<=h.y+h.h)hit=true});cv.style.cursor=hit?'pointer':'default'});}
  setTimeout(addCanvasInteraction,300);

  // Overwrite visual drawers from app.js
  window.drawLabGrid=function(g,w,h){
    const grd=g.createLinearGradient(0,0,0,h);grd.addColorStop(0,'#141717');grd.addColorStop(.45,'#070909');grd.addColorStop(.7,'#0b0c0a');grd.addColorStop(1,'#16110b');g.fillStyle=grd;g.fillRect(0,0,w,h);
    // ceiling beams
    for(let i=0;i<9;i++){g.fillStyle=i%2?'#0b0e0e':'#171b19';g.fillRect(i*w/9,0,w/18,h*.12)}
    // perspective floor
    g.strokeStyle='rgba(180,160,120,.13)';g.lineWidth=1;for(let i=0;i<18;i++){let x=w/2+(i-9)*w/18;g.beginPath();g.moveTo(x,h*.66);g.lineTo(w/2+(i-9)*w/4,h);g.stroke()}for(let y=h*.68;y<h;y+=34){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}
    // fluorescent light glow
    for(let i=0;i<5;i++){let x=w*(.14+i*.18);g.fillStyle='rgba(255,235,180,.12)';g.fillRect(x,18,w*.08,6);g.shadowColor='rgba(255,220,150,.28)';g.shadowBlur=25;g.fillRect(x,18,w*.08,6);g.shadowBlur=0;}
  };
  window.drawLab=function(g,w,h){
    SSEM_HW.rackHotspots=[]; const racks=[['power','POWER SUPPLY',.04,.19,.14,.43],['memory','WILLIAMS CRT MEMORY',.20,.13,.18,.54],['control','CONTROL UNIT',.405,.16,.14,.48],['acc','ACCUMULATOR',.57,.18,.13,.45],['relays','RELAY BANKS',.715,.15,.16,.50],['io','I/O SWITCH PANEL',.89,.22,.08,.36],['programs','PROGRAM LOADER',.33,.72,.14,.16],['scope','OSCILLOSCOPE',.52,.72,.14,.16]];
    g.fillStyle='#f2e2bc';g.font='bold 24px Consolas';g.fillText('LABBEING MIT-SSEM LB01 · RECONSTRUCTED MACHINE ROOM',w*.23,38);g.font='12px Consolas';g.fillStyle='#9eeaff';g.fillText('MIT - Baby Ssem: cada rack es un frente operativo conectado al mismo engine SSEM',w*.255,61);
    // back conduit bus
    g.strokeStyle='rgba(120,120,100,.55)';g.lineWidth=10;g.beginPath();g.moveTo(w*.05,h*.69);g.lineTo(w*.96,h*.69);g.stroke();g.lineWidth=1;
    racks.forEach((r,i)=>{let x=w*r[2],y=h*r[3],rw=w*r[4],rh=h*r[5];SSEM_HW.rackHotspots.push({mode:r[0],label:r[1],x,y,w:rw,h:rh});drawPhysicalRack(g,x,y,rw,rh,r[1],r[0],i)});
    // animated cable pulses
    if(SSEM.power){for(let i=0;i<24;i++){let px=(w*.07+((t*80+i*70)%(w*.86)));g.fillStyle=`rgba(80,255,140,${.18+.22*Math.sin(t*4+i)})`;g.fillRect(px,h*.685,26,5)}}
  };
  function drawPhysicalRack(g,x,y,w,h,label,type,i){
    const on=SSEM.power, active=on&&(Math.sin(t*2+i)>-.35); let metal=g.createLinearGradient(x,y,x+w,y+h);metal.addColorStop(0,'#25231d');metal.addColorStop(.28,'#111410');metal.addColorStop(.6,'#2b2a23');metal.addColorStop(1,'#090a08');
    g.fillStyle=metal;g.strokeStyle=on?'#6dffb0':'#726b5a';g.lineWidth=2;round(g,x,y,w,h,5,true,true);g.fillStyle='rgba(0,0,0,.5)';g.fillRect(x+8,y+34,w-16,h-46);
    g.fillStyle='#d9c69a';g.font='bold 12px Consolas';g.fillText(label,x+10,y+22);g.fillStyle=on?'#49ff77':'#4b1510';g.beginPath();g.arc(x+w-18,y+17,5,0,7);g.fill();
    if(type==='memory'){drawMiniCRT(g,x+18,y+50,w-36,h-90)}
    else if(type==='power'){for(let k=0;k<6;k++)drawKnife(g,x+22,y+50+k*(h-80)/6,w-44,(h-100)/7,SSEM_HW.breakers[k],k)}
    else if(type==='relays'){for(let r=0;r<7;r++)for(let c=0;c<4;c++){let lit=on&&((r+c+Math.floor(t*6))%4===0);g.fillStyle=lit?'#ffcf67':'#21170f';g.strokeStyle='#6d604c';round(g,x+18+c*(w-36)/4,y+48+r*(h-75)/7,24,18,2,true,true)}}
    else if(type==='control'){['CI','PI','DEC','GATE'].forEach((s,k)=>{g.fillStyle=active&&k===Math.floor(t*4)%4?'#1f7a43':'#071010';g.strokeStyle='#596b61';round(g,x+18,y+52+k*42,w-36,28,4,true,true);g.fillStyle='#dffff0';g.font='11px Consolas';g.fillText(s,x+30,y+70+k*42)})}
    else {for(let k=0;k<12;k++){g.fillStyle=on&&((k+i+Math.floor(t*5))%5===0)?'#78ff92':'#2a1c14';g.beginPath();g.arc(x+22+(k%3)*(w-44)/3,y+55+Math.floor(k/3)*(h-90)/4,5,0,7);g.fill()}}
    // handles/screws
    g.fillStyle='#080807';g.fillRect(x+w-14,y+42,5,h-60);for(const [sx,sy] of [[6,6],[w-10,6],[6,h-10],[w-10,h-10]]){g.fillStyle='#8d846d';g.beginPath();g.arc(x+sx,y+sy,2.2,0,7);g.fill()}
  }
  function drawMiniCRT(g,x,y,w,h){let grd=g.createRadialGradient(x+w/2,y+h/2,5,x+w/2,y+h/2,w*.7);grd.addColorStop(0,'#062b1b');grd.addColorStop(1,'#010403');g.fillStyle=grd;g.strokeStyle='#4c5b4f';round(g,x,y,w,h,12,true,true);for(let r=0;r<32;r+=2)for(let b=0;b<32;b+=2){let bit=(SSEM.mem[r]>>>b)&1;if(bit||Math.random()<.004){g.fillStyle=bit?'rgba(95,255,155,.85)':'rgba(95,255,155,.13)';g.fillRect(x+8+b*(w-16)/32,y+8+r*(h-16)/32,2,2)}}}
  function drawKnife(g,x,y,w,h,on,i){SSEM_HW.switchHotspots.push({x:x,y:y,w:w,h:h,i});g.fillStyle='#080908';g.strokeStyle=on?'#e1c074':'#5a5041';round(g,x,y,w,h,3,true,true);g.fillStyle='#c6b692';g.font='10px Consolas';g.fillText(SSEM_HW.names[i],x+8,y+h*.62);g.strokeStyle=on?'#fff1b5':'#7e745f';g.lineWidth=4;g.beginPath();g.moveTo(x+w-42,y+h-8);g.lineTo(x+w-14,y+(on?8:h-10));g.stroke();g.lineWidth=1;g.fillStyle=on?'#58ff7c':'#531';g.beginPath();g.arc(x+w-12,y+10,4,0,7);g.fill()}
  window.drawRack=function(g,w,h,m){
    SSEM_HW.switchHotspots=[];const title={power:'POWER SUPPLY RACK · SECUENCIA REAL DE ENERGIZACIÓN',memory:'WILLIAMS-KILBURN CRT MEMORY · 32 x 32',control:'CONTROL UNIT · CI / PI / FETCH-DECODE-EXECUTE',acc:'ACCUMULATOR · ARITHMETIC RACK',relays:'RELAY BANK / GATE MATRIX',io:'MANUAL SWITCH PANEL',programs:'PROGRAM LOADER BAY',scope:'OSCILLOSCOPE / SIGNAL INSPECTION'}[m];
    g.fillStyle='#f1dfb2';g.font='bold 22px Consolas';g.fillText(title,30,38);let x=w*.12,y=h*.10,rw=w*.76,rh=h*.78;drawPhysicalCabinet(g,x,y,rw,rh,m);
  };
  function drawPhysicalCabinet(g,x,y,w,h,m){let grad=g.createLinearGradient(x,y,x+w,y+h);grad.addColorStop(0,'#343025');grad.addColorStop(.16,'#141410');grad.addColorStop(.55,'#26251e');grad.addColorStop(1,'#070707');g.fillStyle=grad;g.strokeStyle=SSEM.power?'#9fe6c2':'#766a56';g.lineWidth=3;round(g,x,y,w,h,8,true,true);g.fillStyle='#0b0d0c';g.fillRect(x+25,y+45,w-50,h-75);
    if(m==='power')drawPowerImmersive(g,x,y,w,h); else if(m==='memory')drawWilliamsLarge(g,x+48,y+70,w-96,h-130); else if(m==='control')drawControlUnit(g,x,y,w,h); else if(m==='acc')drawAcc(g,x,y,w,h); else if(m==='relays')drawRelayReal(g,x,y,w,h); else if(m==='io'){const ioModule=window.BabySSEMModules&&window.BabySSEMModules.io_switch_panel;if(ioModule&&typeof ioModule.renderDetail==='function')ioModule.renderDetail(g,x,y,w,h);else window.drawIO(g,x,y,w,h);} else if(m==='programs')drawPrograms(g,x,y,w,h); else drawScope(g,x,y,w,h);
  }
  function drawPowerImmersive(g,x,y,w,h){SSEM_HW.switchHotspots=[];g.fillStyle='#d9c79b';g.font='bold 14px Consolas';g.fillText('POWER DISTRIBUTION · INTERLOCK BOARD',x+38,y+30);for(let i=0;i<6;i++){let sw=x+70, sy=y+80+i*((h-170)/6);drawKnife(g,sw,sy,w-140,38,SSEM_HW.breakers[i],i)}g.fillStyle='rgba(255,220,110,.08)';g.fillRect(x+w-190,y+78,110,h-180);for(let i=0;i<6;i++){g.fillStyle=SSEM_HW.breakers[i]?'#56ff79':'#42130d';g.beginPath();g.arc(x+w-135,y+96+i*((h-170)/6),10,0,7);g.fill()}g.fillStyle='#eeddb5';g.font='12px Consolas';g.fillText('Click en las cuchillas para energizar. Al cerrar las 6 fuentes, la CPU despierta.',x+58,y+h-42)}
  function drawRelayReal(g,x,y,w,h){for(let r=0;r<9;r++)for(let c=0;c<12;c++){let on=SSEM.power&&((r*3+c+Math.floor(t*8))%7===0);let xx=x+50+c*(w-100)/12,yy=y+65+r*(h-135)/9;g.fillStyle=on?'#ffc45d':'#21160f';g.strokeStyle='#73604b';round(g,xx,yy,34,22,2,true,true);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(xx+4,yy+3,9,3)}}
  const oldInit=window.init; // app.js already called init, so this is a post-load cosmetic boot note
  setTimeout(()=>log('IMMERSIVE UPGRADE cargado: rack físico, switches clicables, sala realista y identidad MIT - Baby Ssem'),600);
})();

// === LABBEING PATCH 2026-07-06: layout limpio, racks uniformes, sin navegación por clicks y editor Williams ===
(function(){
  const $=id=>document.getElementById(id);
  window.SSEM_EDITOR={active:false,name:'custom_program',lastCell:null};

  // Reemplaza navegación loca: el canvas ya no cambia pestañas; solo toolbar.
  // Los hotspots de racks se limpian en LAB. En POWER se mantienen las cuchillas.


  setTimeout(()=>{const cv=$('scene'); if(!cv)return; cv.addEventListener('click',e=>{const r=cv.getBoundingClientRect();const x=e.clientX-r.left,y=e.clientY-r.top-30;if((mode==='memory')&&SSEM_EDITOR.active){const hit=memoryCellFromScene(x,y,cv.clientWidth,cv.clientHeight-30);if(hit){toggleMemBit(hit.word,hit.bit);log(`Williams manual: W${String(hit.word).padStart(2,'0')} bit ${hit.bit}`);}}});},800);

  window.drawLab=function(g,w,h){
    SSEM_HW.rackHotspots=[]; SSEM_HW.switchHotspots=[];
    const rw=w*.145, rh=h*.36;
    const topY=h*.16, botY=h*.57;
    const xs=[w*.055,w*.285,w*.515,w*.745];
    const racks=[
      ['power','POWER SUPPLY',xs[0],topY,rw,rh],
      ['memory','WILLIAMS CRT MEMORY',xs[1],topY,rw,rh],
      ['control','CONTROL UNIT',xs[2],topY,rw,rh],
      ['relays','RELAY BANKS',xs[3],topY,rw,rh],
      ['io','I/O SWITCH PANEL',xs[0],botY,rw,rh],
      ['acc','ACCUMULATOR',xs[1],botY,rw,rh],
      ['programs','PROGRAM LOADER',xs[2],botY,rw,rh],
      ['scope','OSCILLOSCOPE',xs[3],botY,rw,rh]
    ];
    // back bus and floor reference only; no title text over scene.
    g.strokeStyle='rgba(120,110,90,.46)';g.lineWidth=9;g.beginPath();g.moveTo(w*.04,h*.54);g.lineTo(w*.92,h*.54);g.stroke();g.lineWidth=1;
    racks.forEach((r,i)=>window.drawPhysicalRack(g,r[2],r[3],r[4],r[5],r[1],r[0],i));
    SSEM_HW.rackHotspots=[]; SSEM_HW.switchHotspots=[]; // LAB es visual: no navega ni activa switches por accidente
    if(SSEM.power){for(let i=0;i<32;i++){let px=(w*.055+((t*80+i*55)%(w*.835)));g.fillStyle=`rgba(80,255,140,${.12+.18*Math.sin(t*4+i)})`;g.fillRect(px,h*.535,20,4)}}
  };

  // Racks más parejos y más físicos.
  const oldPhysical=window.drawPhysicalRack;
  window.drawPhysicalRack=function(g,x,y,w,h,label,type,i){
    const on=SSEM.power, pulse=on&&(Math.sin(t*2+i)>-.25);
    let metal=g.createLinearGradient(x,y,x+w,y+h);metal.addColorStop(0,'#363228');metal.addColorStop(.22,'#151611');metal.addColorStop(.55,'#2a2921');metal.addColorStop(1,'#070806');
    g.fillStyle=metal;g.strokeStyle=on?'#8dffbf':'#7d735d';g.lineWidth=2;round(g,x,y,w,h,5,true,true);
    // glass door
    g.fillStyle='rgba(4,7,6,.72)';g.strokeStyle='rgba(220,200,150,.35)';round(g,x+9,y+34,w-18,h-45,4,true,true);
    g.fillStyle='#ead6aa';g.font='bold 11px Consolas';g.fillText(label,x+10,y+21);
    g.fillStyle=on?'#4cff82':'#41120e';g.beginPath();g.arc(x+w-15,y+16,4.5,0,7);g.fill();
    if(type==='memory'){drawMiniCRT2(g,x+18,y+48,w-36,h-74)}
    else if(type==='power'){for(let k=0;k<6;k++)drawKnife2(g,x+20,y+47+k*(h-76)/6,w-40,Math.max(18,(h-88)/8),SSEM_HW.breakers[k],k)}
    else if(type==='relays'){for(let r=0;r<6;r++)for(let c=0;c<4;c++){let lit=on&&((r+c+Math.floor(t*6))%4===0);g.fillStyle=lit?'#ffce69':'#1d140d';g.strokeStyle='#746550';round(g,x+18+c*(w-42)/4,y+48+r*(h-80)/6,22,17,2,true,true)}}
    else if(type==='control'){['CI','PI','DEC','GATE'].forEach((s,k)=>{g.fillStyle=pulse&&k===Math.floor(t*4)%4?'#1f7444':'#07100f';g.strokeStyle='#5b6c62';round(g,x+18,y+50+k*(h-78)/4,w-36,24,4,true,true);g.fillStyle='#dffff0';g.font='10px Consolas';g.fillText(s,x+28,y+66+k*(h-78)/4)})}
    else if(type==='acc'){for(let k=0;k<16;k++){let lit=on&&(((SSEM.acc>>>k)&1)||((k+Math.floor(t*7))%9===0));g.fillStyle=lit?'#72ff92':'#241912';g.beginPath();g.arc(x+24+(k%4)*(w-50)/4,y+54+Math.floor(k/4)*(h-90)/4,4.5,0,7);g.fill()}}
    else if(type==='io'){for(let k=0;k<16;k++){let xx=x+20+(k%4)*(w-42)/4,yy=y+50+Math.floor(k/4)*(h-84)/4;g.strokeStyle='#7e7058';g.beginPath();g.moveTo(xx,yy+14);g.lineTo(xx+16,yy+(k%2?6:20));g.stroke();g.fillStyle='#3a2718';g.beginPath();g.arc(xx,yy+14,3,0,7);g.arc(xx+16,yy+(k%2?6:20),3,0,7);g.fill()}}
    else {for(let k=0;k<12;k++){g.fillStyle=on&&((k+i+Math.floor(t*5))%5===0)?'#78ff92':'#2a1c14';g.beginPath();g.arc(x+22+(k%3)*(w-48)/3,y+54+Math.floor(k/3)*(h-88)/4,4.5,0,7);g.fill()}}
    g.fillStyle='#070706';g.fillRect(x+w-12,y+40,4,h-54);for(const [sx,sy] of [[6,6],[w-9,6],[6,h-9],[w-9,h-9]]){g.fillStyle='#8d846d';g.beginPath();g.arc(x+sx,y+sy,2,0,7);g.fill()}
  };

  function drawMiniCRT2(g,x,y,w,h){let grd=g.createRadialGradient(x+w/2,y+h/2,5,x+w/2,y+h/2,w*.7);grd.addColorStop(0,'#062b1b');grd.addColorStop(1,'#010403');g.fillStyle=grd;g.strokeStyle='#4c5b4f';round(g,x,y,w,h,12,true,true);for(let r=0;r<32;r+=2)for(let b=0;b<32;b+=2){let bit=(SSEM.mem[r]>>>b)&1;if(bit||Math.random()<.004){g.fillStyle=bit?'rgba(95,255,155,.85)':'rgba(95,255,155,.13)';g.fillRect(x+8+b*(w-16)/32,y+8+r*(h-16)/32,2,2)}}}
  function drawKnife2(g,x,y,w,h,on,i){SSEM_HW.switchHotspots.push({x:x,y:y,w:w,h:h,i});g.fillStyle='#080908';g.strokeStyle=on?'#e1c074':'#5a5041';round(g,x,y,w,h,3,true,true);g.fillStyle='#c6b692';g.font='9px Consolas';g.fillText((SSEM_HW.names[i]||'SW').slice(0,18),x+7,y+h*.62);g.strokeStyle=on?'#fff1b5':'#7e745f';g.lineWidth=3;g.beginPath();g.moveTo(x+w-34,y+h-7);g.lineTo(x+w-12,y+(on?7:h-9));g.stroke();g.lineWidth=1;g.fillStyle=on?'#58ff7c':'#531';g.beginPath();g.arc(x+w-10,y+9,3.5,0,7);g.fill()}

  function memoryCellFromScene(x,y,w,h){
    // Compatible con drawRack(memory): x=w*.12,y=h*.10,rw=w*.76,rh=h*.78, CRT = x+48,y+70,w-96,h-130
    const cx=w*.12+48, cy=h*.10+70, cw=w*.76-96, ch=h*.78-130;
    if(x<cx||x>cx+cw||y<cy||y>cy+ch)return null;
    const bit=Math.max(0,Math.min(31,Math.floor((x-cx)/(cw/32))));
    const word=Math.max(0,Math.min(31,Math.floor((y-cy)/(ch/32))));
    return {word,bit};
  }
  function toggleMemBit(word,bit){SSEM.mem[word]=(SSEM.mem[word] ^ (1<<bit))|0; broadcastSSEM();}
  function safeName(n){return (n||'custom_program').toLowerCase().replace(/[^a-z0-9_\-]+/g,'_').replace(/^_+|_+$/g,'')||'custom_program'}
  function downloadText(filename,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain'}));a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800)}
  SSEMUI.newMemoryProgram=function(){
    SSEM.running=false; SSEM.halted=false; SSEM.mem.fill(0); SSEM.acc=0; SSEM.ci=0; SSEM.pi=0; SSEM.phase=SSEM.power?'MANUAL LOAD':'COLD';
    SSEM_EDITOR.active=true; SSEM_EDITOR.name=prompt('Nombre del nuevo programa Williams:',SSEM_EDITOR.name)||SSEM_EDITOR.name;
    currentProgram=safeName(SSEM_EDITOR.name)+'.asm'; SSEM.programName=currentProgram;
    if(mode!=='memory'){mode='memory';buildTabs();}
    log('MODO EDICIÓN WILLIAMS: pinta bits con mouse sobre el CRT de memoria.'); broadcastSSEM();
  };
  SSEMUI.saveMemoryProgram=function(){
    const name=safeName(SSEM_EDITOR.name||currentProgram||'custom_program');
    const asm=['32']; for(let i=0;i<32;i++) asm.push(String(i).padStart(4,'0')+' NUM '+(SSEM.mem[i]|0));
    const decoder=`// ${name}_decoder.js\n// Decoder generado por LABBEING MIT-SSEM.\n// Entrada: mem[32] Int32 / salida: bitmap 32x32 para Williams inverso.\nfunction decode_${name}(mem){\n  const px=[];\n  for(let y=0;y<32;y++){\n    for(let x=0;x<32;x++){\n      px.push(((mem[y]>>>0)>>>x)&1);\n    }\n  }\n  return {width:32,height:32,pixels:px,mode:'${name}'};\n}\n`;
    downloadText(name+'.asm',asm.join('\n'));
    downloadText(name+'_decoder.js',decoder);
    log('Guardado generado: '+name+'.asm + '+name+'_decoder.js');
  };

  // Dibujo Williams con guía de edición cuando está activo.
  const oldWilliams=window.drawWilliamsLarge;
  window.drawWilliamsLarge=function(g,x,y,w,h){
    oldWilliams(g,x,y,w,h);
    if(SSEM_EDITOR.active){g.save();g.strokeStyle='rgba(255,224,120,.45)';g.setLineDash([4,4]);g.strokeRect(x-4,y-4,w+8,h+8);g.setLineDash([]);g.fillStyle='rgba(255,232,150,.86)';g.font='bold 12px Consolas';g.fillText('MODO MANUAL LOAD · click para escribir/borrar bits · guardar ASM+DECODER',x,y+h+20);g.restore();}
  };
})();

// LABBEING PORTABLE PROJECT STORE
// Guarda proyectos y codificadores en carpetas locales del mismo kiosk cuando se lanza con PHP.
(function(){
  function $(id){return document.getElementById(id)}
  const portableProjectNames = new Set();
  function safeName(n){return (n||'custom_program').toLowerCase().replace(/[^a-z0-9_\-]+/g,'_').replace(/^_+|_+$/g,'')||'custom_program'}
  function asmFromMemory(name){
    const out=['32'];
    for(let i=0;i<32;i++) out.push(String(i).padStart(4,'0')+' NUM '+(SSEM.mem[i]|0));
    return out.join('\n');
  }
  function decoderFor(name){
    return `// ${name}.decoder.js\n// LABBEING MIT-SSEM LB01 · Williams Inverse CRT Decoder\n// Generado automáticamente por el editor Williams.\n// Portable: queda guardado en /decoders junto al kiosk.\n(function(){\n  window.MIT_SSEM_DECODERS = window.MIT_SSEM_DECODERS || {};\n  window.MIT_SSEM_DECODERS['${name}.asm'] = {\n    name: '${name}',\n    type: 'williams-raw-32x32',\n    render: function(mem, ctx, w, h){\n      const pad = 14;\n      const cell = Math.min((w-pad*2)/32,(h-pad*2)/32);\n      const ox=(w-cell*32)/2, oy=(h-cell*32)/2;\n      ctx.clearRect(0,0,w,h);\n      ctx.fillStyle='rgba(0,8,3,.92)'; ctx.fillRect(0,0,w,h);\n      ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.shadowBlur=7; ctx.shadowColor='#63ff9a';\n      for(let y=0;y<32;y++) for(let x=0;x<32;x++){\n        const bit=((mem[y]>>>0)>>>x)&1;\n        if(bit){ ctx.fillStyle='rgba(92,255,150,.75)'; ctx.fillRect(ox+x*cell,oy+y*cell,Math.max(1,cell*.65),Math.max(1,cell*.65)); }\n      }\n      ctx.restore();\n    }\n  };\n})();\n`;
  }
  function decoderJson(name){
    return {name, type:'williams-raw-32x32', version:'1.0', source:'MIT-SSEM LB01 Williams editor', mapping:{width:32,height:32,word:'row',bit:'column'}, notes:'Decoder inicial generado automáticamente. Se puede editar para interpretar sprites, números, barras o video.'};
  }
  function sortProgramDirectory(){
    const sel=$('programSelect');
    if(!sel)return;
    const selected=sel.value;
    const options=[...sel.options];
    const official=options.filter(o=>o.dataset.portable!=='1' && !/^★/.test(o.textContent) && !/\*$/.test(o.textContent.trim()));
    const editable=options.filter(o=>!official.includes(o));
    sel.replaceChildren(...official,...editable);
    if([...sel.options].some(o=>o.value===selected))sel.value=selected;
  }
  function updateDeleteButton(){
    const sel=$('programSelect');
    const btn=$('deleteProgramButton');
    if(!btn)return;
    const isPortable=!!(sel && portableProjectNames.has(sel.value));
    btn.disabled=!isPortable;
    btn.title=isPortable ? 'Borra el programa creado, su proyecto y su decoder.' : 'La biblioteca fija está protegida.';
  }
  async function refreshPortableProjects(){
    try{
      const res=await fetch('api/list_projects.php?ts='+Date.now(), {cache:'no-store'});
      const data=await res.json(); if(!data.ok)return;
      const sel=$('programSelect'); if(!sel)return;
      const selected=sel.value;
      portableProjectNames.clear();
      for(const p of data.projects) portableProjectNames.add(p.name);
      [...sel.options].filter(o=>o.dataset.portable==='1' && !portableProjectNames.has(o.value)).forEach(o=>o.remove());
      for(const p of data.projects){
        let o=[...sel.options].find(option=>option.value===p.name);
        if(!o){ o=document.createElement('option'); o.value=p.name; sel.appendChild(o); }
        o.dataset.portable='1'; o.textContent='★ '+p.name; o.title='Programa abierto editable';
      }
      sortProgramDirectory();
      if([...sel.options].some(o=>o.value===selected)) sel.value=selected;
      updateDeleteButton();
    }catch(e){ updateDeleteButton(); /* file:// o PHP no disponible */ }
  }
  SSEMUI.storeBaby=async function(name,asm){
    const res=await fetch('api/save_project.php',{method:'POST',body:JSON.stringify({name,asm})});
    const data=await res.json();if(!data.ok)throw Error(data.error);
    await refreshPortableProjects();
    const sel=$('programSelect');sel.value=name+'.asm';
    sel.dispatchEvent(new Event('change'));updateDeleteButton()
  };
  const oldLoad=SSEMUI.loadSelected;
  SSEMUI.loadSelected=async function(){
    const sel=$('programSelect'); const k=sel?sel.value:'';
    if(BUILTIN_PROGRAMS[k]) return oldLoad();
    if(!portableProjectNames.has(k)&&USER_PROGRAMS[k]){
      if(!SSEM.power){ log('CARGA BLOQUEADA · encienda primero la máquina'); return; }
      SSEM.loadASM(USER_PROGRAMS[k]);
      if(globalThis.BabySSEMMachine) BabySSEMMachine.afterLoad(); else { SSEM_HW.machineLoaded=true; monitor2On=true; }
      currentProgram=k; SSEM.programName=k; broadcastSSEM(); return;
    }
    if(!SSEM.power){ log('CARGA BLOQUEADA · encienda primero la máquina'); return; }
    const loader=globalThis.BabySSEMModules&&globalThis.BabySSEMModules.program_loader;
    if(loader&&typeof loader.startLoadSpin==='function') loader.startLoadSpin(2800);
    try{
      const response=await fetch('programs/'+encodeURIComponent(k)+'?ts='+Date.now(), {cache:'no-store'});
      if(!response.ok) throw new Error('HTTP '+response.status);
      const txt=await response.text();
      SSEM.loadASM(txt);
      if(globalThis.BabySSEMMachine) BabySSEMMachine.afterLoad();
      else { SSEM_HW.machineLoaded=true; monitor2On=true; }
      currentProgram=k; SSEM.programName=k;
      log('Williams Tube cargado · relays, osciloscopio y Monitor 2 activos: '+k);
      broadcastSSEM();
    }catch(e){ log('No se pudo cargar proyecto portable: '+k); }
  };
  SSEMUI.deleteSelectedProgram=async function(){
    const sel=$('programSelect');
    const program=sel?sel.value:'';
    if(!portableProjectNames.has(program)){
      log('Biblioteca fija protegida: solo se pueden borrar programas creados.');
      updateDeleteButton();
      return;
    }
    const name=safeName(program);
    if(!confirm('¿Eliminar "'+name+'"?\n\nSe borrarán el programa, el proyecto y su decoder.')) return;
    try{
      const res=await fetch('api/delete_project.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name})});
      const data=await res.json();
      if(!res.ok || !data.ok) throw new Error(data.error||'delete failed');
      delete USER_PROGRAMS[name+'.asm'];
      if(window.MIT_SSEM_DECODERS){ delete window.MIT_SSEM_DECODERS[name+'.asm']; }
      portableProjectNames.delete(name+'.asm');
      const option=[...sel.options].find(o=>o.value===name+'.asm'); if(option) option.remove();
      if(currentProgram===name+'.asm'){
        SSEM.running=false; SSEM.halted=false;
        currentProgram=''; SSEM.programName='';
        if(window.SSEM_HW) SSEM_HW.machineLoaded=false;
      }
      if(sel.options.length){ sel.selectedIndex=0; }
      if(typeof updateProgramHelp==='function') updateProgramHelp();
      updateDeleteButton();
      log('Programa creado eliminado: '+name+'.asm · decoder eliminado.');
    }catch(err){
      log('No se pudo eliminar el programa creado: '+(err.message||err));
    }
  };

  SSEMUI.saveMemoryProgram=async function(){
    const name=safeName((window.SSEM_EDITOR&&SSEM_EDITOR.name)||currentProgram||prompt('Nombre del proyecto:', 'custom_program')||'custom_program');
    if(window.SSEM_EDITOR) SSEM_EDITOR.name=name;
    const asm=asmFromMemory(name);
    const decoder_js=decoderFor(name);
    const decoder_json=decoderJson(name);
    try{
      const res=await fetch('api/save_project.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,asm,decoder_js,decoder_json})});
      const data=await res.json();
      if(!data.ok) throw new Error(data.error||'save failed');
      USER_PROGRAMS[name+'.asm']=asm;
      currentProgram=name+'.asm'; SSEM.programName=currentProgram;
      portableProjectNames.add(name+'.asm');
      await refreshPortableProjects();
      const sel=$('programSelect'); if(sel){ let opt=[...sel.options].find(o=>o.value===name+'.asm'); if(!opt){opt=document.createElement('option');opt.value=name+'.asm';sel.appendChild(opt)} opt.dataset.portable='1';opt.textContent='★ '+name+'.asm';sel.value=name+'.asm'; sortProgramDirectory(); sel.value=name+'.asm'; }
      updateDeleteButton();
      log('Programa guardado en la Baby');
    }catch(err){
      log('Error al guardar · '+err.message);
    }
  };
  setTimeout(()=>{ refreshPortableProjects(); const sel=$('programSelect'); if(sel) sel.addEventListener('change',updateDeleteButton); },700);
})();

// === LABBEING PATCH 2026-07-06: toolbar simplificada, sala realista y editor Williams estable ===
(function(){
  const $=id=>document.getElementById(id);

  // Toolbar oficial: la navegación queda SOLO en estos botones.
  window.buildTabs=function(){
    const n=$('tabs'); if(!n)return;
    const cleanTabs=[['lab','SSEM SIMULATOR'],['power','POWER RACK'],['memory','WILLIAMS'],['relays','RELAYS'],['io','I/O PANEL']];
    n.innerHTML='';
    cleanTabs.forEach(([k,l])=>{
      const b=document.createElement('button');
      b.textContent=l;
      b.className=k===mode?'active':'';
      b.onclick=()=>{mode=k; buildTabs(); log('VISTA: '+l)};
      n.appendChild(b);
    });
  };
  setTimeout(()=>buildTabs(),50);

  // Los racks de la sala ya NO cambian de pestaña al hacer click. Solo POWER acepta switches cuando estás frente al rack.
  function noRackJump(){ if(window.SSEM_HW) SSEM_HW.rackHotspots=[]; }

  window.drawLab=function(g,w,h){
    if(window.SSEM_HW){SSEM_HW.rackHotspots=[]; SSEM_HW.switchHotspots=[];}
    const racks=[
      ['power','POWER SUPPLY',.07,.20,.145,.48],
      ['memory','WILLIAMS CRT MEMORY',.245,.20,.145,.48],
      ['control','CONTROL UNIT',.420,.20,.145,.48],
      ['relays','RELAY BANKS',.595,.20,.145,.48],
      ['io','I/O SWITCH PANEL',.245,.72,.145,.19],
      ['acc','ACCUMULATOR',.420,.72,.145,.19],
      ['programs','PROGRAM LOADER',.595,.72,.145,.19],
      ['scope','OSCILLOSCOPE',.770,.72,.145,.19]
    ];
    g.fillStyle='#f2e2bc';
    g.font='bold 22px Consolas';
    g.textAlign='center';
    g.fillText('MIT - SSEM',w*.50,38);
    g.textAlign='left';
    g.strokeStyle='rgba(120,120,100,.55)';g.lineWidth=9;g.beginPath();g.moveTo(w*.055,h*.69);g.lineTo(w*.945,h*.69);g.stroke();g.lineWidth=1;
    racks.forEach((r,i)=>{let x=w*r[2],y=h*r[3],rw=w*r[4],rh=h*r[5];drawUniformRack(g,x,y,rw,rh,r[1],r[0],i)});
    if(SSEM.power){for(let i=0;i<28;i++){let px=(w*.08+((t*85+i*64)%(w*.84)));g.fillStyle=`rgba(80,255,140,${.12+.20*Math.sin(t*4+i)})`;g.fillRect(px,h*.685,22,4)}}
    noRackJump();
  };

  function drawUniformRack(g,x,y,w,h,label,type,i){
    const on=SSEM.power;
    const grad=g.createLinearGradient(x,y,x+w,y+h);grad.addColorStop(0,'#302b22');grad.addColorStop(.18,'#10120f');grad.addColorStop(.55,'#25231d');grad.addColorStop(1,'#050605');
    g.fillStyle=grad;g.strokeStyle=on?'#67ffab':'#776b59';g.lineWidth=2;round(g,x,y,w,h,5,true,true);
    g.fillStyle='rgba(0,0,0,.58)';g.fillRect(x+8,y+34,w-16,h-46);
    g.fillStyle='#d9c69a';g.font='bold 10px Consolas';g.fillText(label,x+10,y+22);
    g.fillStyle=on?'#49ff77':'#4b1510';g.beginPath();g.arc(x+w-17,y+17,4.5,0,7);g.fill();
    if(type==='memory')drawTinyWilliams(g,x+16,y+48,w-32,h-76);
    else if(type==='power')drawTinyPower(g,x,y,w,h);
    else if(type==='control')drawTinyControl(g,x,y,w,h);
    else if(type==='relays')drawTinyRelays(g,x,y,w,h,i);
    else if(type==='io')drawTinyIO(g,x,y,w,h);
    else if(type==='acc')drawTinyAccumulator(g,x,y,w,h);
    else if(type==='scope')drawTinyScope(g,x,y,w,h);
    else drawTinyLoader(g,x,y,w,h);
    g.fillStyle='#070706';g.fillRect(x+w-12,y+40,4,h-54);
    [[6,6],[w-9,6],[6,h-9],[w-9,h-9]].forEach(([sx,sy])=>{g.fillStyle='#8d846d';g.beginPath();g.arc(x+sx,y+sy,2,0,7);g.fill()});
  }
  function drawTinyWilliams(g,x,y,w,h){let grd=g.createRadialGradient(x+w/2,y+h/2,5,x+w/2,y+h/2,w*.7);grd.addColorStop(0,'#06301d');grd.addColorStop(1,'#010403');g.fillStyle=grd;g.strokeStyle='#4c5b4f';round(g,x,y,w,h,10,true,true);for(let r=0;r<32;r+=2)for(let b=0;b<32;b+=2){let bit=(SSEM.mem[r]>>>b)&1;if(bit||Math.random()<.003){g.fillStyle=bit?'rgba(95,255,155,.85)':'rgba(95,255,155,.10)';g.fillRect(x+7+b*(w-14)/32,y+7+r*(h-14)/32,2,2)}}}
  function drawTinyPower(g,x,y,w,h){for(let k=0;k<6;k++){let sy=y+48+k*(h-78)/6;g.fillStyle='#080908';g.strokeStyle=SSEM_HW.breakers[k]?'#e1c074':'#5a5041';round(g,x+16,sy,w-32,Math.max(15,(h-92)/7),3,true,true);g.strokeStyle=SSEM_HW.breakers[k]?'#fff1b5':'#7e745f';g.lineWidth=3;g.beginPath();g.moveTo(x+w-48,sy+Math.max(15,(h-92)/7)-5);g.lineTo(x+w-22,sy+(SSEM_HW.breakers[k]?6:Math.max(15,(h-92)/7)-7));g.stroke();g.lineWidth=1;}}
  function drawTinyControl(g,x,y,w,h){['CI','PI','DEC','GATE'].forEach((s,k)=>{let yy=y+50+k*(h-82)/4;g.fillStyle=SSEM.power&&k===Math.floor(t*4)%4?'#1f7444':'#07100f';g.strokeStyle='#5b6c62';round(g,x+18,yy,w-36,22,4,true,true);g.fillStyle='#dffff0';g.font='10px Consolas';g.fillText(s,x+28,yy+15)})}
  function drawTinyRelays(g,x,y,w,h,i){for(let r=0;r<6;r++)for(let c=0;c<4;c++){let lit=SSEM.power&&((r+c+Math.floor(t*6))%4===0);g.fillStyle=lit?'#ffce69':'#1d140d';g.strokeStyle='#746550';round(g,x+18+c*(w-44)/4,y+48+r*(h-82)/6,22,16,2,true,true)}}
  function drawTinyIO(g,x,y,w,h){for(let r=0;r<4;r++)for(let c=0;c<8;c++){let k=r*8+c,xx=x+16+c*(w-34)/8,yy=y+46+r*(h-72)/4;g.strokeStyle='#7e7058';g.lineWidth=2;g.beginPath();g.moveTo(xx,yy+12);g.lineTo(xx+10,yy+((k+Math.floor(t))%2?4:18));g.stroke();g.lineWidth=1;g.fillStyle='#2d1d13';g.beginPath();g.arc(xx,yy+12,2.8,0,7);g.arc(xx+10,yy+((k+Math.floor(t))%2?4:18),2.8,0,7);g.fill()}}
  function drawTinyAccumulator(g,x,y,w,h){for(let k=0;k<16;k++){let lit=SSEM.power&&(((SSEM.acc>>>k)&1)||((k+Math.floor(t*7))%9===0));g.fillStyle=lit?'#72ff92':'#241912';g.beginPath();g.arc(x+22+(k%8)*(w-45)/8,y+56+Math.floor(k/8)*(h-78)/2,4,0,7);g.fill()}g.fillStyle='rgba(143,255,210,.75)';g.font='10px Consolas';g.fillText('ACC '+String(SSEM.acc).slice(0,8),x+18,y+h-12)}
  function drawTinyLoader(g,x,y,w,h){for(let k=0;k<12;k++){g.fillStyle=SSEM.power&&((k+Math.floor(t*5))%5===0)?'#78ff92':'#2a1c14';g.beginPath();g.arc(x+24+(k%6)*(w-50)/6,y+54+Math.floor(k/6)*(h-80)/2,4.5,0,7);g.fill()}g.fillStyle='#d9c69a';g.font='9px Consolas';g.fillText('TAPE / ASM',x+18,y+h-12)}
  function drawTinyScope(g,x,y,w,h){g.strokeStyle='rgba(80,255,135,.75)';g.shadowBlur=7;g.shadowColor='#53ff8b';g.beginPath();for(let i=0;i<w-34;i++){let bit=(SSEM.mem[SSEM.ci&31]>>>(i%32))&1;let yy=y+h*.55+Math.sin(i*.18+t*5)*h*.10+(bit? -h*.13:h*.10);if(i===0)g.moveTo(x+17+i,yy);else g.lineTo(x+17+i,yy)}g.stroke();g.shadowBlur=0;g.strokeStyle='rgba(120,255,230,.10)';for(let k=0;k<5;k++){g.beginPath();g.moveTo(x+16,y+45+k*(h-70)/4);g.lineTo(x+w-16,y+45+k*(h-70)/4);g.stroke()}}

  // Vista grande I/O ordenada, tipo panel real y no costura suelta.
  window.drawIO=function(g,x,y,w,h){
    g.fillStyle='#d9c69a';g.font='bold 14px Consolas';g.fillText('MANUAL ADDRESS / DATA SWITCH PANEL',x+45,y+34);
    const left=x+70, top=y+78, cols=8, rows=4, cw=(w-140)/cols, rh=(h-170)/rows;
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
      const bit=r*cols+c, xx=left+c*cw+cw*.20, yy=top+r*rh+rh*.15;
      g.fillStyle='#080908';g.strokeStyle='#5a5041';round(g,xx-8,yy-8,cw*.62,rh*.54,4,true,true);
      const on=((SSEM.mem[SSEM.ci&31]>>>bit)&1)!==0;
      g.strokeStyle=on?'#fff1b5':'#7e745f';g.lineWidth=4;g.beginPath();g.moveTo(xx+cw*.16,yy+rh*.35);g.lineTo(xx+cw*.44,yy+(on?rh*.10:rh*.45));g.stroke();g.lineWidth=1;
      g.fillStyle=on?'#58ff7c':'#531';g.beginPath();g.arc(xx+cw*.47,yy+(on?rh*.10:rh*.45),4,0,7);g.fill();
      g.fillStyle='#d9c69a';g.font='10px Consolas';g.fillText(String(bit).padStart(2,'0'),xx+cw*.12,yy+rh*.66);
    }
    g.fillStyle='rgba(143,255,210,.75)';g.font='12px Consolas';g.fillText('Lectura actual desde palabra CI='+String(SSEM.ci&31).padStart(2,'0')+' · switches alineados en banco 4×8',x+70,y+h-42);
  };

  // Osciloscopio real en rack/mini card: nada de LEDs, solo señal.
  window.drawScope=function(g,x,y,w,h){
    g.fillStyle='#d9c69a';g.font='bold 14px Consolas';g.fillText('OSCILLOSCOPE · MEMORY / BUS SIGNAL',x+45,y+34);
    g.fillStyle='#020504';g.strokeStyle='rgba(105,255,160,.35)';round(g,x+60,y+65,w-120,h-130,8,true,true);
    g.strokeStyle='rgba(80,255,135,.78)';g.shadowBlur=12;g.shadowColor='#53ff8b';g.beginPath();
    for(let i=0;i<w-150;i++){let bit=(SSEM.mem[(SSEM.ci+i)&31]>>>(i%32))&1;let yy=y+h*.50+Math.sin(i*.025+t*5)*h*.08+(bit?-h*.16:h*.10);if(i===0)g.moveTo(x+75+i,yy);else g.lineTo(x+75+i,yy)}
    g.stroke();g.shadowBlur=0;g.strokeStyle='rgba(120,255,230,.11)';for(let i=0;i<10;i++){g.beginPath();g.moveTo(x+75+i*(w-150)/10,y+75);g.lineTo(x+75+i*(w-150)/10,y+h-75);g.stroke()}
  };

  // Títulos laterales coherentes.
  setTimeout(()=>{
    document.querySelectorAll('.sectionTitle').forEach(e=>{if(e.textContent.trim()==='PROGRAMAS DE PRUEBA')e.textContent='DIRECTORIO DE PROGRAMAS';});
  },100);
})();
