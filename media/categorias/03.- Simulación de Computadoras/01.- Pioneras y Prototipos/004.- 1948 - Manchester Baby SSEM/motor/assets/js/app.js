// RESPONSABILIDAD DEL ARCHIVO: Aplicación principal, estado UI general y vistas de detalle. No dibuja CRT2 en el MAIN.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · ARCHIVO: public/assets/js/app.js.
// Nota: este encabezado identifica la responsabilidad del archivo; conservar las secciones internas al modificarlo.
const BUILTIN_PROGRAMS = globalThis.BUILTIN_PROGRAMS || {};

const $=id=>document.getElementById(id);const scene=$('scene'),ctx=scene.getContext('2d');const memC=$('memoryCanvas').getContext('2d'),cycC=$('cycleCanvas').getContext('2d');
let mode='lab',t=0,events=[],last=performance.now(),timer=0,currentProgram='--';
// var expone el estado al módulo propietario Monitor 2 sin duplicar una segunda fuente de verdad.
var monitor2On=false;
// Reloj histórico simulado: parte el 21-06-1948 y avanza a velocidad real desde que se abre el kiosk.
const SSEM_RUN_EPOCH_MS = Date.UTC(1948,5,21,12,0,0);
const SSEM_SESSION_START_MS = Date.now();
const LAB_BG=new Image(); LAB_BG.src='assets/img/museum_background.png';
const REEL_IMG=new Image(); REEL_IMG.src='assets/img/tape_reel.png';
const tabs=[['lab','SSEM SIMULATOR'],['memory','WILLIAMS'],['crt','CRT 2'],['relays','RELAYS'],['io','I/O PANEL']];
const units=[['POWER','power'],['WILLIAMS TUBE','memory'],['CONTROL UNIT','control'],['ACCUMULATOR','acc'],['RELAY BANK','relays'],['I/O SWITCHES','io'],['PROGRAM LOADER','programs'],['OSCILLOSCOPE','scope']];
function updateMainOverlayVisibility(){
  // Delega la visibilidad al controlador central para que ningún módulo histórico filtre objetos.
  const controller=globalThis.BabySSEMModules&&globalThis.BabySSEMModules.scene_controller;
  globalThis.BabySSEMActiveView=mode;
  if(controller&&typeof controller.sync==='function'){
    controller.sync();
    return;
  }
  // Respaldo de arranque mientras scene_controller.js todavía no está instalado.
  const layer=$('mainOverlayLayer');
  const visible=mode==='lab';
  if(layer){
    layer.hidden=!visible;
    layer.style.setProperty('display',visible?'block':'none','important');
    layer.style.setProperty('visibility',visible?'visible':'hidden','important');
    layer.setAttribute('aria-hidden',visible?'false':'true');
  }
}
function buildTabs(){let n=$('tabs');n.innerHTML='';tabs.forEach(([k,l])=>{let b=document.createElement('button');b.textContent=l;b.className=k===mode?'active':'';b.onclick=()=>{mode=k;updateMainOverlayVisibility();updateSceneHeading();buildTabs();log('VISTA: '+l)};n.appendChild(b)})}
function updateSceneHeading(){
  const titles={lab:['SSEM SIMULATOR · VISTA GENERAL','máquina completa · operación y diagnóstico'],memory:['WILLIAMS-KILBURN CRT MEMORY · 32 × 32','memoria electrostática de la Manchester Baby'],crt:['MONITOR CRT 2 · DECODER DE PROGRAMA','salida local directa del decodificador Williams'],relays:['RELAY BANKS · LOGIC GATES','bancos de relés y actividad de control'],io:['I/O SWITCH PANEL · 32 BITS','panel manual de entrada y estado de palabras']};
  const item=titles[mode]||titles.lab;
  const title=$('sceneTitle'),sub=$('sceneSub');
  if(title)title.textContent=item[0];
  if(sub)sub.textContent=item[1];
}
function log(s){events.unshift(new Date().toLocaleTimeString()+' · '+s);events=events.slice(0,12);$('events').innerHTML=events.map(e=>`<div>${e}</div>`).join('')}
function init(){updateMainOverlayVisibility();updateSceneHeading();buildTabs();$('hz').oninput=e=>$('hzVal').textContent=e.target.value;let sel=$('programSelect');const catalog=globalThis.SSEM_PROGRAM_CATALOG||{};Object.keys(BUILTIN_PROGRAMS).forEach(k=>{let o=document.createElement('option');o.value=k;o.textContent=(catalog[k]&&catalog[k].label)||k;o.title=(catalog[k]&&catalog[k].help)||k;sel.appendChild(o)});sel.onchange=updateProgramHelp;updateProgramHelp();buildGauges();const test=globalThis.BabySSEMSelfTest;log(test&&test.ok?'Motor Baby verificado · 7 instrucciones OK':'MIT - BABY SSEM listo en modo kiosk');requestAnimationFrame(loop)}
function updateProgramHelp(){const sel=$('programSelect'),hint=document.querySelector('.hint');if(!sel||!hint)return;const catalog=globalThis.SSEM_PROGRAM_CATALOG||{};const entry=catalog[sel.value];hint.textContent=entry?entry.help:'Programa Baby de 32 palabras. Cárgalo en el Williams Tube y pulsa RUN.';}
window.SSEM_HW=window.SSEM_HW||{breakers:[false,false,false,false,false,false],io:new Array(32).fill(false)};
// Los racks de cálculo permanecen apagados hasta que un programa se carga físicamente en el Williams Tube.
SSEM_HW.machineLoaded=!!SSEM_HW.machineLoaded;
function setMachinePowerFromBreakers(){
  const all=lbAllPower();
  const any=lbAnyPower();
  if(all && !SSEM.power){ SSEM_HW.machineLoaded=false; monitor2On=false; SSEM.powerOn(); log('POWER ON · máquina energizada, racks de cálculo en espera'); }
  if(!all && SSEM.power){ if(globalThis.BabySSEMMachine) BabySSEMMachine.powerOff(); else { SSEM.power=false; SSEM.running=false; SSEM_HW.machineLoaded=false; monitor2On=false; SSEM.phase='COLD'; } log('POWER OFF · todas las pantallas y racks apagados'); }
}
function toggleBreaker(i){
  SSEM_HW.breakers[i]=!SSEM_HW.breakers[i];
  const names=['MAIN ISOLATOR','FILAMENT LT','RECTIFIER HT','CLOCK SUPPLY','WILLIAMS CRT','CONTROL GATES'];
  log(names[i]+' → '+(SSEM_HW.breakers[i]?'ON':'OFF'));
  setMachinePowerFromBreakers();
}
function setAllBreakers(on){
  SSEM_HW.breakers=[on,on,on,on,on,on];
  if(on){ SSEM_HW.machineLoaded=false; monitor2On=false; SSEM.powerOn(); log('POWER ON · máquina READY, racks de cálculo en espera'); }
  else { if(globalThis.BabySSEMMachine) BabySSEMMachine.powerOff(); else { SSEM.power=false; SSEM.running=false; SSEM.halted=false; SSEM_HW.machineLoaded=false; monitor2On=false; SSEM.phase='COLD'; } log('POWER OFF · todas las pantallas y racks apagados'); }
}
window.SSEMUI={
 powerOn(){setAllBreakers(!lbAllPower())},
 reset(){SSEM.reset();log('RESET general de máquina')},
 step(){if(!SSEM_HW.machineLoaded){log('STEP bloqueado · cargue primero el Williams Tube');return;}SSEM.step();log('STEP '+SSEM.lastOp)},
 runPause(){if(!SSEM.power||!SSEM_HW.machineLoaded){log('RUN bloqueado · POWER ON y carga Williams requerida');return;}SSEM.running=!SSEM.running;log(SSEM.running?'RUN CLOCK ACTIVADO':'CLOCK EN PAUSA')},
 loadSelected(){
   if(!SSEM.power){log('CARGA BLOQUEADA · encienda primero la máquina');return;}
   let k=$('programSelect').value;
   let loader=globalThis.BabySSEMModules&&globalThis.BabySSEMModules.program_loader;
   if(loader&&typeof loader.startLoadSpin==='function')loader.startLoadSpin(2800);
   SSEM.loadASM(BUILTIN_PROGRAMS[k]||'');
   if(globalThis.BabySSEMMachine) BabySSEMMachine.afterLoad();
   else { SSEM_HW.machineLoaded=true; monitor2On=true; }
   currentProgram=k;SSEM.programName=k;
   log('Williams Tube cargado · relays, osciloscopio y Monitor 2 activos: '+k);
   broadcastSSEM();
 },
 openInverseCRT(){
   if(!SSEM.power||!SSEM_HW.machineLoaded){monitor2On=false;log('MONITOR 2 requiere programa cargado en Williams');return;}
   monitor2On=!monitor2On;log(monitor2On?'MONITOR 2 conectado · Williams inverso activo integrado':'MONITOR 2 desconectado');
 }
};
function loop(now){let dt=(now-last)/1000;last=now;t+=dt;if(SSEM.running&&!SSEM.halted&&SSEM.power){timer+=dt;let hz=+$('hz').value;const beatPeriod=1/(hz*4);while(timer>=beatPeriod){timer-=beatPeriod;SSEM.stepBeat();if(SSEM.halted)break;}}updateUI();drawAll();broadcastSSEM();requestAnimationFrame(loop)}
function updateUI(){
  const all=lbAllPower(), any=lbAnyPower();
  // Estado superior estable: no muestra beats ni fases internas; ese ciclo ya vive en FETCH/DECODE/EXECUTE.
  // COLD = sin energía, READY = energizada/detenida, RUNNING = CPU ejecutando.
  const st = globalThis.BabySSEMMachine ? BabySSEMMachine.operatorState() : (!all ? 'COLD' : (SSEM.running && !SSEM.halted ? 'RUNNING' : 'READY'));
  $('sysState').textContent=st;
  document.querySelector('.stateBlock').className='stateBlock '+(all?'on':'');
  const pbtn=document.querySelector('.manuals button.green');
  if(pbtn){pbtn.textContent=all?'POWER OFF':'POWER ON';pbtn.classList.toggle('powerOff',all);}
  // Actualiza la hora real y la línea temporal simulada de la primera ejecución del Baby.
  const nowDate = new Date();
  const formatClock = date => String(date.getDate()).padStart(2,'0')+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+date.getFullYear()+' '+String(date.getHours()).padStart(2,'0')+':'+String(date.getMinutes()).padStart(2,'0')+':'+String(date.getSeconds()).padStart(2,'0');
  const clockNode = $('clock');
  if(clockNode) clockNode.textContent = formatClock(nowDate);
  const runClockNode = $('runClock');
  if(runClockNode) runClockNode.textContent = formatClock(new Date(SSEM_RUN_EPOCH_MS + (Date.now()-SSEM_SESSION_START_MS)));
  $('registers').innerHTML=[['CI',SSEM.ci&31],['PI',SSEM.piValid?hex(SSEM.pi):'—'],['ACC',SSEM.acc],['STATIC F',SSEM.staticisor?SSEM.staticisor.f:0],['STATIC S',SSEM.staticisor?SSEM.staticisor.s:0],['BEAT',SSEM.beat],['CYCLES',SSEM.cycles],['PHASE',SSEM.phase]].map(r=>`<div class="reg"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('');
  let d=SSEM.decode(SSEM.pi);
  $('instructionBox').innerHTML=`<b>${SSEM.lastOp}</b><br>OPCODE ${d.op} · ADDR ${d.addr}<br>${explain(d.name)}`;
  const labels=['MAIN','LT','HT','CLOCK','CRT','GATES'];
  if(!document.getElementById('powerStack')?.dataset.stable) $('powerStack').innerHTML=labels.map((x,i)=>`<div class="powerRow real"><span>${x}</span><button onclick="toggleBreaker(${i})">${lbBreaker(i)?'ON':'OFF'}</button><i class="lamp ${lbBreaker(i)?'on':''}"></i></div>`).join('');
  const componentState=globalThis.BabySSEMMachine?BabySSEMMachine.components():null;
  units.forEach(u=>{let e=$('u_'+u[1]);if(!e)return;let online=all;if(componentState){const map={power:'powerSupply',memory:'williams',control:'cpuLogic',acc:'cpuLogic',relays:'relayBanks',io:'ioPanel',programs:'programLoader',scope:'oscilloscope'};online=!!componentState[map[u[1]]];}e.textContent=online?'ONLINE':(all?'STANDBY':(any?'PARTIAL':'COLD'));});

  updateGauges();
}
function explain(n){return {JMP:'salto absoluto desde memoria',JRP:'salto relativo',LDN:'carga negativa al ACC',STO:'almacena ACC',SUB:'resta memoria al ACC',CMP:'skip si ACC negativo',STP:'detiene reloj'}[n]||'dato / NUM'}function hex(v){return '0x'+((v>>>0).toString(16).padStart(8,'0')).toUpperCase()}
function drawAll(){
  // 1) Actualiza primero el canvas maestro Williams.
  // El CRT del MAIN copia este bitmap en el mismo frame, por eso debe existir antes de dibujar la escena.
  resize($('memoryCanvas'));
  drawMemory(memC,$('memoryCanvas'));

  // 2) Dibuja la escena MAIN después de actualizar Williams.
  resize(scene);
  drawScene(ctx,scene);

  // 3) Actualiza los canvas auxiliares inferiores.
  resize($('cycleCanvas'));
  drawCycle(cycC,$('cycleCanvas'));
  drawMonitor2();
}
function resize(c){let r=c.getBoundingClientRect(),d=devicePixelRatio||1;if(c.width!==Math.floor(r.width*d)||c.height!==Math.floor(r.height*d)){c.width=Math.floor(r.width*d);c.height=Math.floor(r.height*d);let x=c.getContext('2d');x.setTransform(d,0,0,d,0,0)}}function clear(g,c){g.fillStyle='#020505';g.fillRect(0,0,c.getBoundingClientRect().width,c.getBoundingClientRect().height)}
function drawScene(g,c){
  let w=c.clientWidth,h=c.clientHeight;
  clear(g,c);
  g.save();
  g.translate(0,30);
  h-=30;
  if(mode==='lab'){
    drawPhotoLab(g,w,h);
  }else if(mode==='crt'){
    drawLabGrid(g,w,h);
  }else{
    drawLabGrid(g,w,h);
    drawRack(g,w,h,mode);
  }
  g.restore();
}
function drawLabGrid(g,w,h){
  g.strokeStyle='rgba(80,255,230,.08)';
  for(let x=0;x<w;x+=40){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}
  for(let y=0;y<h;y+=40){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}
  g.fillStyle='rgba(0,255,240,.05)';g.fillRect(0,h*.72,w,h*.28)
}
function drawPhotoLab(g,w,h){
  // Fondo únicamente en la pestaña SSEM SIMULATOR. Las demás pestañas siguen siendo canvas puro.
  if(LAB_BG.complete && LAB_BG.naturalWidth){
    g.drawImage(LAB_BG,0,0,w,h);
  }else{
    g.fillStyle='#010303';g.fillRect(0,0,w,h);drawLabGrid(g,w,h);
  }
  // leve viñeta para integrar overlays sin tapar la imagen
  let vg=g.createRadialGradient(w*.5,h*.5,Math.min(w,h)*.15,w*.5,h*.5,Math.max(w,h)*.72);
  vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(.72,'rgba(0,0,0,.10)');vg.addColorStop(1,'rgba(0,0,0,.35)');
  g.fillStyle=vg;g.fillRect(0,0,w,h);
  drawPhotoAnimations(g,w,h);
}
function drawPhotoAnimations(g,w,h){
  // Coordenadas normalizadas sobre la imagen base. Ajustables sin tocar motor SSEM.
  const on=SSEM.power;
  // Williams CRT principal
  // Williams CRT del MAIN no se dibuja en el canvas de escena; #memoryCanvas es el único contenido visible.
  // Código anterior desactivado: drawGlassMask(g,w*.515,h*.145,w*.205,h*.195,on?0.25:0.09);
  // Williams CRT del MAIN no se dibuja en el canvas de escena; #memoryCanvas es el único contenido visible.
  // Williams CRT del MAIN omitido aquí: lo dibuja exclusivamente su módulo propietario en js/hmi/.
  // Relay bank limpio
  drawRelayOverlay(g,w*.755,h*.120,w*.215,h*.235);
  // Program loader LEDs + carrete
  drawLoaderOverlay(g,w*.165,h*.610,w*.255,h*.270);
  // Oscilloscope señal limpia
  // Oscilloscope del MAIN omitido aquí: lo dibuja exclusivamente su módulo propietario en js/hmi/.
  // Monitor 2 en imagen, siempre embebido
  // DESACTIVADO: CRT2 se dibuja exclusivamente en monitor2_crt.js y se posiciona desde screen_calibration.js.
  // Glow de power + IO switches
  drawPowerPhoto(g,w*.030,h*.078,w*.235,h*.310);
  drawIOPhoto(g,w*.285,h*.085,w*.205,h*.300);
}
function drawGlassMask(g,x,y,w,h,a){
  g.save();
  g.beginPath();g.roundRect(x,y,w,h,18);g.clip();
  let grd=g.createRadialGradient(x+w*.5,y+h*.48,5,x+w*.5,y+h*.48,Math.max(w,h)*.68);
  grd.addColorStop(0,`rgba(40,255,120,${a})`);grd.addColorStop(.48,`rgba(10,70,35,${a*.45})`);grd.addColorStop(1,'rgba(0,0,0,.12)');
  g.fillStyle=grd;g.fillRect(x,y,w,h);
  g.strokeStyle='rgba(70,255,135,.22)';g.lineWidth=1;
  for(let i=1;i<8;i++){g.beginPath();g.moveTo(x+i*w/8,y+8);g.lineTo(x+i*w/8,y+h-8);g.stroke();g.beginPath();g.moveTo(x+8,y+i*h/8);g.lineTo(x+w-8,y+i*h/8);g.stroke();}
  g.restore();
}
function drawWilliamsOverlay(g,x,y,w,h){
  g.save();g.beginPath();g.roundRect(x,y,w,h,18);g.clip();
  let cw=w/32,ch=h/32;
  g.globalCompositeOperation='lighter';
  for(let r=0;r<32;r++)for(let b=0;b<32;b++){
    let bit=(SSEM.mem[r]>>>b)&1;
    if(bit || Math.random()<.002){
      let a=bit?(.40+.25*Math.sin(t*7+r+b)):.05;
      g.fillStyle=`rgba(85,255,145,${a})`;
      g.shadowBlur=bit?7:2;g.shadowColor='#6dff9a';
      g.fillRect(x+b*cw+cw*.25,y+r*ch+ch*.25,Math.max(1,cw*.55),Math.max(1,ch*.55));
    }
  }
  g.globalCompositeOperation='source-over';
  g.shadowBlur=0;
  // línea de barrido Williams
  g.strokeStyle='rgba(90,255,160,.34)';g.beginPath();let sy=y+((t*28)%h);g.moveTo(x+8,sy);g.lineTo(x+w-8,sy);g.stroke();
  g.restore();
}
function drawRelayOverlay(g,x,y,w,h){
  g.save();g.beginPath();g.roundRect(x,y,w,h,10);g.clip();
  // panel limpio: solo contactos animados encima
  for(let r=0;r<6;r++)for(let c=0;c<4;c++){
    let xx=x+w*(.13+c*.22), yy=y+h*(.13+r*.145), ww=w*.10, hh=h*.065;
    let active=SSEM.power && ((r+c+Math.floor(t*6)+SSEM.cycles)%5===0 || (SSEM.phase==='EXECUTE'&&c===2));
    g.fillStyle=active?'rgba(255,220,110,.78)':'rgba(0,0,0,.05)';
    g.strokeStyle=active?'rgba(255,230,130,.9)':'rgba(120,95,65,.35)';
    g.shadowBlur=active?12:0;g.shadowColor='#ffd96a';
    g.beginPath();g.roundRect(xx,yy,ww,hh,3);g.fill();g.stroke();
  }
  g.restore();g.shadowBlur=0;
}
function drawLoaderOverlay(g,x,y,w,h){
  g.save();
  // LEDs del program loader
  for(let i=0;i<18;i++){
    let xx=x+w*(.12+(i%9)*.09), yy=y+h*(.15+Math.floor(i/9)*.11);
    let active=SSEM.power && ((i+Math.floor(t*8)+SSEM.cycles)%7===0);
    g.fillStyle=active?'rgba(255,80,55,.92)':'rgba(35,8,4,.32)';
    g.shadowBlur=active?10:0;g.shadowColor='#ff5434';
    g.beginPath();g.arc(xx,yy,Math.max(2,w*.007),0,7);g.fill();
  }
  // carrete de cinta giratorio aproximado
  let cx=x+w*.25, cy=y+h*.67, r=Math.min(w,h)*.145;
  g.translate(cx,cy);g.rotate((SSEM.running?3.8:0.35)*t);
  g.strokeStyle='rgba(240,210,160,.95)';g.fillStyle='rgba(110,90,62,.28)';g.lineWidth=3;
  g.beginPath();g.arc(0,0,r,0,7);g.fill();g.stroke();
  for(let k=0;k<5;k++){g.rotate(Math.PI*2/5);g.beginPath();g.moveTo(r*.18,0);g.lineTo(r*.82,0);g.stroke();}
  g.beginPath();g.arc(0,0,r*.18,0,7);g.stroke();
  g.restore();g.shadowBlur=0;
}
function drawScopeOverlay(g,x,y,w,h){
  g.save();g.beginPath();g.roundRect(x,y,w,h,20);g.clip();
  // Williams CRT del MAIN no se dibuja en el canvas de escena; #memoryCanvas es el único contenido visible.
  // Código anterior desactivado: drawGlassMask(g,x,y,w,h,SSEM.power?0.18:0.06);
  g.globalCompositeOperation='lighter';g.strokeStyle='rgba(95,255,140,.86)';g.shadowBlur=12;g.shadowColor='#63ff83';g.lineWidth=2;
  g.beginPath();
  for(let i=0;i<w;i++){
    let v=Math.sin(i*.065+t*5)+(((SSEM.acc>>((i/18)&31))&1)?0.25:-0.08);
    let yy=y+h*.52+v*h*.22;
    if(i===0)g.moveTo(x+i,yy);else g.lineTo(x+i,yy);
  }
  g.stroke();g.restore();g.shadowBlur=0;
}
function drawMonitor2Photo(){
  // LEGACY DESACTIVADO: CRT2 se dibuja únicamente en hmi/monitor2_crt.js.
  // Esta firma se conserva para no romper llamadas antiguas de versiones archivadas.
}
function drawPowerPhoto(g,x,y,w,h){
  const labels=['MAIN','LT','HT','CLOCK','CRT','GATES'];
  for(let i=0;i<labels.length;i++){
    let yy=y+h*(.09+i*.145), ledx=x+w*.92;
    let active=SSEM.power || (i<Math.max(0,Math.floor((t*2)%7)) && SSEM.power);
    g.fillStyle=active?'rgba(65,255,120,.88)':'rgba(45,10,8,.24)';
    g.shadowBlur=active?11:0;g.shadowColor='#42ff78';
    g.beginPath();g.arc(ledx,yy,Math.max(3,w*.012),0,7);g.fill();
  }
  g.shadowBlur=0;
}
function drawIOPhoto(g,x,y,w,h){
  g.save();g.strokeStyle='rgba(255,225,170,.48)';g.lineWidth=1.7;
  for(let i=0;i<32;i++){
    let col=i%8,row=Math.floor(i/8),xx=x+w*(.10+col*.105),yy=y+h*(.12+row*.19);
    let bit=(SSEM.mem[SSEM.ci&31]>>>i)&1;
    g.beginPath();g.moveTo(xx,yy);g.lineTo(xx+w*.04,yy+(bit?-h*.035:h*.035));g.stroke();
  }
  g.restore();
}
function drawLab(g,w,h){ drawPhotoLab(g,w,h); }
function drawRackBox(g,x,y,w,h,n,i){}
function drawRack(g,w,h,m){let title={power:'POWER SUPPLY RACK',memory:'WILLIAMS-KILBURN CRT MEMORY',control:'CONTROL UNIT · CI/PI',acc:'ACCUMULATOR ARITHMETIC RACK',relays:'RELAY BANK / GATE MATRIX',io:'MANUAL SWITCH PANEL',programs:'PROGRAM LOADER BAY',scope:'OSCILLOSCOPE / SIGNAL INSPECTION'}[m];g.fillStyle='#ffe8b8';g.font='bold 24px Consolas';g.fillText(title,30,38);let x=w*.15,y=h*.12,rw=w*.7,rh=h*.72;g.fillStyle='rgba(9,16,16,.98)';g.strokeStyle=SSEM.power?'#00e5ff':'#53615e';g.lineWidth=3;round(g,x,y,rw,rh,12,true,true);if(m==='memory')drawWilliamsLarge(g,x+35,y+60,rw-70,rh-110);else if(m==='control')drawControlUnit(g,x,y,rw,rh);else if(m==='acc')drawAcc(g,x,y,rw,rh);else if(m==='relays')drawRelays(g,x,y,rw,rh);else if(m==='io')drawIO(g,x,y,rw,rh);else if(m==='programs')drawPrograms(g,x,y,rw,rh);else if(m==='scope')drawScope(g,x,y,rw,rh);else drawPower(g,x,y,rw,rh)}
function drawPower(g,x,y,w,h){['MAINS','RECTIFIER','LT 6.3V','HT 800V','CLOCK','CRT BIAS'].forEach((s,i)=>{g.fillStyle='#0b1112';g.strokeStyle='#3a4d4a';round(g,x+40,y+50+i*55,w-80,38,5,true,true);g.fillStyle='#dff';g.font='14px Consolas';g.fillText(s,x+58,y+75+i*55);g.fillStyle=SSEM.power?'#42ff72':'#351';g.beginPath();g.arc(x+w-70,y+69+i*55,8,0,7);g.fill()})}
function drawWilliamsLarge(g,x,y,w,h){let cw=w/32,ch=h/32;for(let r=0;r<32;r++)for(let b=0;b<32;b++){let bit=(SSEM.mem[r]>>>b)&1;g.fillStyle=bit?'rgba(98,255,180,.95)':'rgba(15,35,33,.65)';g.fillRect(x+b*cw+1,y+r*ch+1,Math.max(1,cw-2),Math.max(1,ch-2))}g.strokeStyle='#8ffcff';g.strokeRect(x,y,w,h);g.fillStyle='#ffe8b8';g.font='12px Consolas';g.fillText('WORD '+(SSEM.ci&31)+' · barrido CRT simulado',x,y-14)}
function drawControlUnit(g,x,y,w,h){['FETCH CI→PI','DECODE OPCODE','SELECT ADDRESS','EXECUTE GATE','INCREMENT CI'].forEach((s,i)=>{let xx=x+60+i*(w-120)/5;g.strokeStyle=(i===Math.floor(t*3)%5&&SSEM.power)?'#58ff88':'#50615e';g.fillStyle='#081010';round(g,xx,y+h*.35,120,80,6,true,true);g.fillStyle='#e7fff9';g.font='12px Consolas';g.fillText(s,xx+10,y+h*.35+38)});}
function drawAcc(g,x,y,w,h){g.fillStyle='#061010';round(g,x+70,y+90,w-140,h-180,8,true,true);g.fillStyle='#8ffcff';g.font='bold 52px Consolas';g.fillText(String(SSEM.acc),x+100,y+h*.48);g.fillStyle='#ffe8b8';g.font='14px Consolas';g.fillText('ACCUMULATOR · TWO COMPLEMENT SIGNED 32 BIT',x+100,y+h*.48+35)}
function drawRelays(g,x,y,w,h){for(let r=0;r<8;r++)for(let c=0;c<10;c++){let on=SSEM.power&&((r+c+Math.floor(t*8))%5===0);g.fillStyle=on?'#62ff7f':'#1b1510';g.strokeStyle='#5f5140';round(g,x+65+c*(w-130)/10,y+70+r*(h-140)/8,34,24,3,true,true)}}
function drawIO(g,x,y,w,h){for(let i=0;i<32;i++){let xx=x+60+(i%16)*((w-120)/16),yy=y+90+Math.floor(i/16)*110;g.strokeStyle='#776';g.beginPath();g.moveTo(xx,yy+50);g.lineTo(xx+20,yy+(SSEM.mem[SSEM.ci&31]>>>i&1?20:70));g.stroke();g.fillStyle='#ffe8b8';g.font='10px Consolas';g.fillText(i,xx,yy+95)}}
function drawPrograms(g,x,y,w,h){g.fillStyle='#dff';g.font='16px Consolas';let yy=y+70;Object.keys(BUILTIN_PROGRAMS).slice(0,14).forEach(p=>{g.fillText('▸ '+p,x+70,yy);yy+=28})}
function drawScope(g,x,y,w,h){g.strokeStyle='#38ff7a';g.beginPath();for(let i=0;i<w-120;i++){let v=Math.sin(i*.03+t*5)+(((SSEM.acc>>((i/20)&31))&1)?0.7:-0.2);let yy=y+h/2+v*45;if(i===0)g.moveTo(x+60+i,yy);else g.lineTo(x+60+i,yy)}g.stroke();g.strokeStyle='rgba(120,255,230,.15)';for(let i=0;i<10;i++){g.beginPath();g.moveTo(x+60+i*(w-120)/10,y+60);g.lineTo(x+60+i*(w-120)/10,y+h-60);g.stroke()}}
function drawMemory(g,c){const module=globalThis.BabySSEMModules&&globalThis.BabySSEMModules.memory_canvas;if(module&&typeof module.render==='function')module.render(g,c,SSEM);}
function drawCycle(g,c){let w=c.clientWidth,h=c.clientHeight;clear(g,c);let steps=['BEAT 0 · CI +1/+2','BEAT 1 · FETCH PI','BEAT 2 · STATICISOR','BEAT 3 · EXECUTE'];let active=SSEM.power?(SSEM.beat&3):-1;steps.forEach((label,i)=>{let x=18+i*(w-36)/4;let bw=(w-54)/4;g.fillStyle=(i===active)?'#164d2d':'#071010';g.strokeStyle=(i===active)?'#62ff93':'#4b645c';g.lineWidth=i===active?2:1;round(g,x,h*.27,bw,62,7,true,true);g.fillStyle=(i===active)?'#eaffd9':'#c7d6cc';g.font='bold 11px Consolas';g.fillText(label,x+8,h*.27+35);if(i<3){g.strokeStyle='#4acb74';g.beginPath();g.moveTo(x+bw,h*.27+31);g.lineTo(x+(w-36)/4,h*.27+31);g.stroke()}});const neonOn=!!SSEM.stopNeon;g.fillStyle=neonOn?'#ff6a38':'#29120b';g.shadowColor='#ff5b2f';g.shadowBlur=neonOn?18:0;g.beginPath();g.arc(w-42,h-25,8,0,Math.PI*2);g.fill();g.shadowBlur=0;g.fillStyle='#e7d7b5';g.font='bold 10px Consolas';g.fillText('STOP NEON',w-105,h-21)}
function drawBus(g,c){let w=c.clientWidth,h=c.clientHeight;clear(g,c);for(let i=0;i<18;i++){g.strokeStyle=`rgba(80,255,150,${0.15+0.5*((Math.sin(t*3+i)+1)/2)})`;g.beginPath();g.moveTo(10,h*(i+1)/19);g.bezierCurveTo(w*.35,h*(i%5)/5,w*.65,h*((i+2)%5)/5,w-10,h*(18-i)/19);g.stroke()}g.fillStyle='#e7fff9';g.font='12px Consolas';g.fillText('WebSocket-ready telemetry bus · shared SSEM state',16,22)}
function round(g,x,y,w,h,r,fill,stroke){g.beginPath();g.roundRect(x,y,w,h,r);if(fill)g.fill();if(stroke)g.stroke()}

// Puente CRT externo: mantiene una conexión y reconecta automáticamente.
let ssemCrtSocket = null;
let ssemCrtReconnectAt = 0;
let ssemCrtLastSend = 0;
function ensureCrtWebSocket(now){
  if(ssemCrtSocket && (ssemCrtSocket.readyState===WebSocket.OPEN || ssemCrtSocket.readyState===WebSocket.CONNECTING)) return;
  if(now < ssemCrtReconnectAt) return;
  ssemCrtReconnectAt = now + 1500;
  try{
    ssemCrtSocket = new WebSocket('ws://127.0.0.1:8099');
    ssemCrtSocket.addEventListener('open',()=>log('CRT EXTERNO · enlace WebSocket conectado'));
    ssemCrtSocket.addEventListener('close',()=>{ssemCrtSocket=null;});
    ssemCrtSocket.addEventListener('error',()=>{});
  }catch(e){ssemCrtSocket=null;}
}

function broadcastSSEM(){
  const now=Date.now();
  const payload={
    type:'ssem-state', ts:now, power:SSEM.power, running:SSEM.running, halted:SSEM.halted,
    monitor2On:!!monitor2On, ci:SSEM.ci&31, pi:SSEM.pi|0, acc:SSEM.acc|0,
    cycles:SSEM.cycles|0, phase:SSEM.phase, lastOp:SSEM.lastOp,
    mem:Array.from(SSEM.mem), program:currentProgram||SSEM.programName||'--',
    // Frame final del decoder CRT2. El terminal remoto lo pinta sin reinterpretar Williams.
    crt2Frame:(globalThis.BabySSEMCRT2Frame&&monitor2On)?globalThis.BabySSEMCRT2Frame:null
  };
  try{localStorage.setItem('MIT_SSEM_LB01_STATE',JSON.stringify(payload));}catch(e){}

  // 30 envíos/s como máximo: suficiente para juego fluido sin saturar el navegador.
  // El CRT2 se dibuja en la sesión local.
  if(ssemCrtSocket && ssemCrtSocket.readyState===WebSocket.OPEN && now-ssemCrtLastSend>=33){
    ssemCrtLastSend=now;
    try{ssemCrtSocket.send(JSON.stringify(payload));}catch(e){}
  }
}

function buildGauges(){ $('gauges').innerHTML=['CI','PI','ACC','CYC','PWR','CLK'].map((n,i)=>`<div class="gauge"><div class="gname">${n}</div><div class="gbar"><i id="gb${i}"></i></div><div class="gval" id="gv${i}">--</div></div>`).join('') }
function updateGauges(){let vals=[SSEM.ci&31,SSEM.pi>>>0,SSEM.acc|0,SSEM.cycles|0,SSEM.power?100:0,+$('hz').value];let pct=[(SSEM.ci&31)/31,((SSEM.pi>>>0)%65535)/65535,(Math.abs(SSEM.acc)%100)/100,(SSEM.cycles%100)/100,SSEM.power?1:0,(+$('hz').value)/30];vals.forEach((v,i)=>{let e=$('gv'+i);if(e)e.textContent=String(v).slice(0,10);let b=$('gb'+i);if(b)b.style.width=Math.max(2,Math.min(100,pct[i]*100))+'%'})}
function drawMonitor2(){
  const box=$('monitor2Box'),btn=$('monitor2Btn'),cv=$('monitor2Canvas');
  if(!box||!cv){ if(btn)btn.textContent=monitor2On?'APAGAR MONITOR 2':'CONECTAR MONITOR 2'; return; }
  box.classList.toggle('off',!monitor2On);
  if(btn)btn.textContent=monitor2On?'APAGAR MONITOR 2':'CONECTAR MONITOR 2';
  resize(cv);
  const g=cv.getContext('2d'), w=cv.clientWidth, h=cv.clientHeight;
  drawEmbeddedInverseCRT(g,w,h,monitor2On);
}

function drawEmbeddedInverseCRT(g,w,h,on){
  const module=globalThis.BabySSEMModules&&globalThis.BabySSEMModules.decoder;
  if(!module||typeof module.render!=='function')return;
  module.render(g,w,h,on,{machine:SSEM,time:t,currentProgram});
}

function drawRawCRT(g,w,h){let pad=14,cw=(w-pad*2)/32,ch=(h-pad*2)/32;for(let r=0;r<32;r++)for(let b=0;b<32;b++){let bit=(SSEM.mem[r]>>>b)&1;let glow=bit?(.65+Math.sin(t*7+r)*.25):(.035+Math.random()*.035);g.fillStyle=`rgba(90,255,150,${glow})`;g.fillRect(pad+b*cw,pad+r*ch,Math.max(1,cw-1),Math.max(1,ch-1))}}
function drawVirpetCRT(g,w,h){let cx=w/2,cy=h*.48,scale=Math.min(w,h)/135;g.shadowColor='#63ff9a';g.shadowBlur=12;g.strokeStyle='rgba(100,255,160,.95)';g.fillStyle='rgba(100,255,160,.18)';g.lineWidth=3;g.beginPath();g.ellipse(cx,cy,38*scale,46*scale,0,0,Math.PI*2);g.fill();g.stroke();let blink=(Math.floor(t*2.2)%6===0);g.fillStyle='rgba(150,255,190,.95)';if(blink){g.fillRect(cx-23*scale,cy-12*scale,14*scale,3*scale);g.fillRect(cx+9*scale,cy-12*scale,14*scale,3*scale)}else{g.beginPath();g.arc(cx-16*scale,cy-12*scale,5*scale,0,7);g.arc(cx+16*scale,cy-12*scale,5*scale,0,7);g.fill()}g.strokeStyle='rgba(150,255,190,.9)';g.beginPath();g.arc(cx,cy+9*scale,16*scale,0,Math.PI);g.stroke();g.beginPath();g.moveTo(cx-38*scale,cy-4*scale);g.lineTo(cx-54*scale,cy-18*scale);g.moveTo(cx+38*scale,cy-4*scale);g.lineTo(cx+54*scale,cy-18*scale);g.stroke();g.shadowBlur=0;drawRawCRT(g,w,h)}
/* ===== LAB V5 · FONDO LIMPIO + I/O CANVAS + POWER ÚNICO ===== */
function normalizeScenePoint(ev){
  const rect=scene.getBoundingClientRect();
  const x=(ev.clientX-rect.left), y=(ev.clientY-rect.top-30);
  return {x,y,w:rect.width,h:rect.height-30};
}
function pointIn(px,py,x,y,w,h){return px>=x&&px<=x+w&&py>=y&&py<=y+h}
scene.addEventListener('click',ev=>{
  if(mode!=='lab') return;
  const p=normalizeScenePoint(ev);
  if(p.y<0) return;
  const r=labPhotoRect(p.w,p.h);
  const px=ix(r,48), py=iy(r,64), pw=iw(r,265), ph=ih(r,318);
  for(let i=0;i<6;i++){
    const yy=py+ph*(.085+i*.145), rowH=ph*.105;
    if(pointIn(p.x,p.y,px+pw*.055,yy-rowH*.55,pw*.86,rowH*1.15)){
      toggleBreaker(i); return;
    }
  }
  const ix0=ix(r,365), iy0=iy(r,65), iw0=iw(r,238), ih0=ih(r,320);
  for(let i=0;i<32;i++){
    const col=i%8,row=Math.floor(i/8);
    const xx=ix0+iw0*(.12+col*.105), yy=iy0+ih0*(.16+row*.18);
    if(pointIn(p.x,p.y,xx-iw0*.035,yy-ih0*.055,iw0*.07,ih0*.13)){
      SSEM_HW.io[i]=!SSEM_HW.io[i];
      log('I/O SWITCH '+String(i).padStart(2,'0')+' → '+(SSEM_HW.io[i]?'ON':'OFF'));
      return;
    }
  }
});
function drawIOPhoto(g,x,y,w,h){
  g.save();
  g.lineWidth=Math.max(1.2,w*.006);
  for(let i=0;i<32;i++){
    const col=i%8,row=Math.floor(i/8);
    const xx=x+w*(.12+col*.105), yy=y+h*(.16+row*.18);
    const bit=!!(SSEM_HW.io[i]);
    g.fillStyle='rgba(0,0,0,.30)';
    g.strokeStyle=bit?'rgba(115,255,160,.85)':'rgba(155,130,85,.55)';
    g.shadowBlur=bit?8:0; g.shadowColor='#65ff92';
    g.beginPath();g.roundRect(xx-w*.026,yy-h*.045,w*.052,h*.115,3);g.fill();g.stroke();
    g.fillStyle=bit?'rgba(155,255,180,.9)':'rgba(190,178,150,.72)';
    g.beginPath();g.arc(xx,yy+h*.035,Math.max(2,w*.010),0,7);g.fill();
    g.strokeStyle=bit?'rgba(120,255,165,.98)':'rgba(220,198,150,.78)';
    g.lineWidth=Math.max(2,w*.007);
    g.beginPath();
    g.moveTo(xx,yy+h*.035);
    g.lineTo(xx+w*(bit?.035:.010), yy+(bit?-h*.030:h*.060));
    g.stroke();
    if(row===3){
      g.shadowBlur=0;g.fillStyle='rgba(255,230,180,.78)';g.font=`${Math.max(7,w*.027)}px Consolas`;
      g.fillText(String(24+col),xx-w*.015,y+h*.955);
    }
  }
  g.restore();g.shadowBlur=0;
}
function drawPowerPhoto(g,x,y,w,h){
  g.save();
  const labels=['MAIN ISOLATOR','FILAMENT LT 6.3V','RECTIFIER HT','CLOCK SUPPLY','WILLIAMS CRT','CONTROL GATES'];
  g.font=`bold ${Math.max(8,w*.043)}px Consolas`;
  g.textBaseline='middle';
  for(let i=0;i<labels.length;i++){
    const on=lbBreaker(i);
    const yy=y+h*(.085+i*.145), rowH=h*.105;
    g.fillStyle=on?'rgba(6,50,27,.42)':'rgba(0,0,0,.26)';
    g.strokeStyle=on?'rgba(255,230,150,.96)':'rgba(255,220,145,.55)';
    g.lineWidth=Math.max(1,w*.004);
    g.beginPath();g.roundRect(x+w*.055,yy-rowH*.45,w*.78,rowH,4);g.fill();g.stroke();
    g.fillStyle='rgba(255,238,190,.96)';
    g.shadowBlur=4;g.shadowColor='rgba(0,0,0,.9)';
    g.fillText(labels[i],x+w*.09,yy);
    const sx=x+w*.72, sw=w*.105, sh=rowH*.62;
    g.strokeStyle=on?'rgba(105,255,145,.98)':'rgba(180,160,120,.60)';
    g.lineWidth=Math.max(2,w*.007);
    g.beginPath();g.moveTo(sx,yy+sh*.36);g.lineTo(sx+sw,yy+(on?-sh*.36:sh*.18));g.stroke();
    const lx=x+w*.91;
    g.fillStyle=on?'rgba(72,255,120,.96)':'rgba(55,14,10,.40)';
    g.shadowBlur=on?12:0;g.shadowColor='#45ff76';
    g.beginPath();g.arc(lx,yy,Math.max(3,w*.016),0,7);g.fill();
  }
  g.restore();g.shadowBlur=0;
}
function drawPhotoAnimationsV4(g,r){
  drawTubeIlluminationV41(g,r);
  drawPowerPhoto(g, ix(r, 48),  iy(r, 64),  iw(r, 265), ih(r, 318));
  drawIOPhoto(g,    ix(r, 365), iy(r, 65),  iw(r, 238), ih(r, 320));
  // Williams CRT del MAIN no se dibuja en el canvas de escena; #memoryCanvas es el único contenido visible.
  // Código anterior desactivado: drawGlassMask(g,  ix(r, 705), iy(r, 75),  iw(r, 284), ih(r, 285), lbBreaker(4)?0.18:0.025);
  // Williams CRT del MAIN no se dibuja en el canvas de escena; #memoryCanvas es el único contenido visible.
  // Williams CRT del MAIN omitido aquí: lo dibuja exclusivamente su módulo propietario en js/hmi/.
  drawRelayOverlay(g,ix(r, 1042),iy(r, 62), iw(r, 300), ih(r, 325));
  drawLoaderOverlay(g,ix(r, 182), iy(r, 724),iw(r, 352), ih(r, 282));
  // Oscilloscope del MAIN omitido aquí: lo dibuja exclusivamente su módulo propietario en js/hmi/.
  // DESACTIVADO: CRT2 se dibuja exclusivamente en monitor2_crt.js y se posiciona desde screen_calibration.js.
}

init();


/* ===== LAB V3 PHOTO OVERLAY PATCH =====
   Imagen base 1416x1036 fija como plano. Se dibuja CONTAIN dentro del frame.
   Las animaciones se colocan en coordenadas nativas de la imagen para no perder ajuste.
*/
function labPhotoRect(w,h){
  const iw=LAB_BG.naturalWidth||1416, ih=LAB_BG.naturalHeight||1036;
  const scale=Math.min(w/iw,h/ih);
  const dw=iw*scale, dh=ih*scale;
  return {x:(w-dw)/2,y:(h-dh)/2,w:dw,h:dh,s:scale,iw,ih};
}
function ix(r,x){return r.x+x*r.s} function iy(r,y){return r.y+y*r.s} function iw(r,w){return w*r.s} function ih(r,h){return h*r.s}
function drawPhotoLab(g,w,h){
  g.fillStyle='#000';g.fillRect(0,0,w,h);
  if(LAB_BG.complete && LAB_BG.naturalWidth){
    const r=labPhotoRect(w,h);
    g.imageSmoothingEnabled=true;
    g.drawImage(LAB_BG,r.x,r.y,r.w,r.h);
    drawPhotoAnimationsV3(g,r);
  }else{
    g.fillStyle='#010303';g.fillRect(0,0,w,h);drawLabGrid(g,w,h);
  }
}
function drawPhotoAnimations(g,w,h){
  // compatibilidad: se redirige al ajuste V3 si hay imagen
  const r=labPhotoRect(w,h); drawPhotoAnimationsV3(g,r);
}
function drawPhotoAnimationsV3(g,r){
  // Williams CRT principal: vidrio limpio, memoria encima.
  // Williams CRT del MAIN no se dibuja en el canvas de escena; #memoryCanvas es el único contenido visible.
  // Código anterior desactivado: drawGlassMask(g,ix(r,704),iy(r,82),iw(r,285),ih(r,274),SSEM.power?0.16:0.055);
  // Williams CRT del MAIN no se dibuja en el canvas de escena; #memoryCanvas es el único contenido visible.
  // Williams CRT del MAIN omitido aquí: lo dibuja exclusivamente su módulo propietario en js/hmi/.
  // Relays: panel superior limpio, animación de contactos.
  drawRelayOverlay(g,ix(r,1042),iy(r,62),iw(r,300),ih(r,335));
  // Program loader: LED + carrete recortado girando.
  drawLoaderOverlay(g,ix(r,192),iy(r,742),iw(r,330),ih(r,270));
  // Oscilloscope: señal sobre CRT limpio.
  // Oscilloscope del MAIN omitido aquí: lo dibuja exclusivamente su módulo propietario en js/hmi/.
  // Monitor 2: Williams inverso dentro del CRT de la imagen, no en columna derecha.
  // DESACTIVADO: CRT2 se dibuja exclusivamente en monitor2_crt.js y se posiciona desde screen_calibration.js.
  // Power: LEDs de estado sobre interruptores y brillo de tubos.
  drawPowerPhoto(g,ix(r,52),iy(r,80),iw(r,260),ih(r,320));
  // I/O: pequeñas palancas animadas encima de la foto.
  drawIOPhoto(g,ix(r,363),iy(r,78),iw(r,240),ih(r,315));
}
function drawLoaderOverlay(g,x,y,w,h){
  g.save();
  // LEDs superiores del loader: 3x7 aproximado sobre la placa.
  for(let i=0;i<21;i++){
    let xx=x+w*(.13+(i%7)*.125), yy=y+h*(.12+Math.floor(i/7)*.105);
    let active=SSEM.power && ((i+Math.floor(t*9)+SSEM.cycles)%6===0 || (SSEM.running && i%5===0));
    g.fillStyle=active?'rgba(255,72,50,.95)':'rgba(35,6,4,.18)';
    g.shadowBlur=active?12:0;g.shadowColor='#ff5030';
    g.beginPath();g.arc(xx,yy,Math.max(2,w*.009),0,7);g.fill();
  }
  // Reel sprite sobre el hueco negro de la imagen.
  let cx=x+w*.30, cy=y+h*.64, size=Math.min(w,h)*.60;
  if(REEL_IMG.complete && REEL_IMG.naturalWidth){
    g.translate(cx,cy);g.rotate((SSEM.running?4.8:0.45)*t);
    g.globalAlpha=.96;
    g.drawImage(REEL_IMG,-size/2,-size/2,size,size);
  }else{
    g.translate(cx,cy);g.rotate((SSEM.running?4.8:0.45)*t);
    g.strokeStyle='rgba(240,210,160,.95)';g.fillStyle='rgba(110,90,62,.28)';g.lineWidth=3;
    let rr=size*.45;g.beginPath();g.arc(0,0,rr,0,7);g.fill();g.stroke();
    for(let k=0;k<5;k++){g.rotate(Math.PI*2/5);g.beginPath();g.moveTo(rr*.18,0);g.lineTo(rr*.82,0);g.stroke();}
  }
  g.restore();g.shadowBlur=0;g.globalAlpha=1;
}
function drawMonitor2(){
  // La columna derecha ya no contiene monitor físico. El monitor 2 se dibuja en la imagen principal.
  const btn=$('monitor2Btn'); if(btn) btn.textContent=monitor2On?'APAGAR MONITOR 2':'CONECTAR MONITOR 2';
}

/* ===== LAB V4 FIT-TO-FRAME + TRUE OVERLAY PATCH =====
   - La imagen principal se estira exactamente al canvas del frame central.
   - Las coordenadas se calculan con escala X/Y independiente desde la imagen nativa 1416x1036.
   - La toolbar y las pestañas no se tocan.
   - Power/I/O/Relays/Loader/Scope/Monitor2 son overlays sobre zonas limpias.
*/
function labPhotoRect(w,h){
  const iw0=LAB_BG.naturalWidth||1416, ih0=LAB_BG.naturalHeight||1036;
  return {x:0,y:0,w:w,h:h,sx:w/iw0,sy:h/ih0,iw:iw0,ih:ih0};
}
function ix(r,x){return r.x+x*r.sx} function iy(r,y){return r.y+y*r.sy}
function iw(r,w){return w*r.sx} function ih(r,h){return h*r.sy}
function drawScene(g,c){
  const w=c.clientWidth,h=c.clientHeight;
  clear(g,c);
  if(mode==='lab') drawPhotoLab(g,w,h);
  else { drawLabGrid(g,w,h); drawRack(g,w,h,mode); }
}
function drawPhotoLab(g,w,h){
  g.fillStyle='#000'; g.fillRect(0,0,w,h);
  if(LAB_BG.complete && LAB_BG.naturalWidth){
    g.imageSmoothingEnabled=true;
    g.drawImage(LAB_BG,0,0,w,h); // FIT EXACTO AL FRAME
    const r=labPhotoRect(w,h);
    drawPhotoAnimationsV4(g,r);
  }else{
    drawLabGrid(g,w,h);
  }
}
function drawPhotoAnimations(g,w,h){ drawPhotoAnimationsV4(g,labPhotoRect(w,h)); }
function drawPhotoAnimationsV3(g,r){ drawPhotoAnimationsV4(g,r); }
function drawPhotoAnimationsV4(g,r){
  // Coordenadas nativas sobre 2museum_background.png (1470x1070)
  drawPowerPhoto(g, ix(r, 48),  iy(r, 64),  iw(r, 265), ih(r, 318));
  drawIOPhoto(g,    ix(r, 365), iy(r, 65),  iw(r, 238), ih(r, 320));
  // Williams CRT del MAIN no se dibuja en el canvas de escena; #memoryCanvas es el único contenido visible.
  // Código anterior desactivado: drawGlassMask(g,  ix(r, 705), iy(r, 75),  iw(r, 284), ih(r, 285), SSEM.power?0.16:0.055);
  // Williams CRT del MAIN no se dibuja en el canvas de escena; #memoryCanvas es el único contenido visible.
  // Williams CRT del MAIN omitido aquí: lo dibuja exclusivamente su módulo propietario en js/hmi/.
  drawRelayOverlay(g,ix(r, 1042),iy(r, 62), iw(r, 300), ih(r, 325));
  drawLoaderOverlay(g,ix(r, 182), iy(r, 724),iw(r, 352), ih(r, 282));
  // Oscilloscope del MAIN omitido aquí: lo dibuja exclusivamente su módulo propietario en js/hmi/.
  // DESACTIVADO: CRT2 se dibuja exclusivamente en monitor2_crt.js y se posiciona desde screen_calibration.js.
}
function drawPowerPhoto(g,x,y,w,h){
  g.save();
  const labels=['MAIN ISOLATOR','FILAMENT LT 6.3V','RECTIFIER HT','CLOCK SUPPLY','WILLIAMS CRT','CONTROL GATES'];
  g.font=`bold ${Math.max(8,w*.045)}px Consolas`;
  g.textBaseline='middle';
  for(let i=0;i<labels.length;i++){
    const yy=y+h*(.085+i*.145);
    const rowH=h*.105;
    // caja suave encima del espacio limpio
    g.fillStyle='rgba(0,0,0,.18)';
    g.strokeStyle='rgba(255,220,145,.58)';
    g.lineWidth=Math.max(1,w*.004);
    g.beginPath();g.roundRect(x+w*.055,yy-rowH*.45,w*.78,rowH,4);g.fill();g.stroke();
    g.fillStyle='rgba(255,238,190,.92)';
    g.shadowBlur=4;g.shadowColor='rgba(0,0,0,.9)';
    g.fillText(labels[i],x+w*.09,yy);
    // switch canvas limpio
    const on=SSEM.power;
    const sx=x+w*.72, sw=w*.105, sh=rowH*.62;
    g.strokeStyle=on?'rgba(105,255,145,.95)':'rgba(180,160,120,.60)';
    g.lineWidth=Math.max(2,w*.007);
    g.beginPath();g.moveTo(sx,yy+sh*.36);g.lineTo(sx+sw,yy+(on?-sh*.36:sh*.18));g.stroke();
    const lx=x+w*.91;
    g.fillStyle=on?'rgba(72,255,120,.92)':'rgba(45,9,6,.32)';
    g.shadowBlur=on?12:0;g.shadowColor='#45ff76';
    g.beginPath();g.arc(lx,yy,Math.max(3,w*.016),0,7);g.fill();
  }
  // brillo suave en tubos inferiores cuando energiza
  if(SSEM.power){
    g.globalCompositeOperation='lighter';
    for(let i=0;i<5;i++){
      const tx=x+w*(.13+i*.18), ty=y+h*.74;
      let grd=g.createRadialGradient(tx,ty,1,tx,ty,w*.05);
      grd.addColorStop(0,'rgba(255,190,95,.20)');grd.addColorStop(1,'rgba(255,190,95,0)');
      g.fillStyle=grd;g.beginPath();g.arc(tx,ty,w*.06,0,7);g.fill();
    }
  }
  g.restore();g.shadowBlur=0;g.globalCompositeOperation='source-over';
}
function drawIOPhoto(g,x,y,w,h){
  g.save();
  g.lineWidth=Math.max(1.2,w*.006);
  for(let i=0;i<32;i++){
    const col=i%8,row=Math.floor(i/8);
    const xx=x+w*(.10+col*.105), yy=y+h*(.13+row*.185);
    const bit=((SSEM.mem[SSEM.ci&31]>>>i)&1) || ((i+Math.floor(t*1.8))%17===0 && SSEM.running);
    g.fillStyle='rgba(0,0,0,.24)';
    g.strokeStyle='rgba(130,105,70,.55)';
    g.beginPath();g.roundRect(xx-w*.025,yy-h*.04,w*.052,h*.11,3);g.fill();g.stroke();
    g.strokeStyle=bit?'rgba(125,255,160,.96)':'rgba(210,190,145,.72)';
    g.shadowBlur=bit?8:0;g.shadowColor='#65ff92';
    g.beginPath();g.moveTo(xx,yy+h*.045);g.lineTo(xx+w*.038,yy+(bit?-h*.022:h*.030));g.stroke();
    g.fillStyle=bit?'rgba(120,255,165,.75)':'rgba(210,190,150,.72)';
    g.beginPath();g.arc(xx+w*.04,yy+(bit?-h*.025:h*.03),Math.max(2,w*.011),0,7);g.fill();
  }
  g.restore();g.shadowBlur=0;
}
function drawRelayOverlay(g,x,y,w,h){
  g.save();
  g.beginPath();g.roundRect(x,y,w,h,8);g.clip();
  // relays más pequeños: 6 columnas x 7 filas para llenar el banco sin taparlo bruto
  for(let r=0;r<7;r++)for(let c=0;c<6;c++){
    const xx=x+w*(.075+c*.145), yy=y+h*(.095+r*.118), ww=w*.075, hh=h*.052;
    const active=SSEM.power && ((r*3+c+Math.floor(t*7)+SSEM.cycles)%8===0 || (SSEM.phase==='EXECUTE'&&((r+c)%5===0)));
    g.fillStyle=active?'rgba(255,215,95,.72)':'rgba(0,0,0,.04)';
    g.strokeStyle=active?'rgba(255,230,130,.95)':'rgba(150,115,70,.28)';
    g.lineWidth=1.2;
    g.shadowBlur=active?12:0;g.shadowColor='#ffd565';
    g.beginPath();g.roundRect(xx,yy,ww,hh,3);g.fill();g.stroke();
    if(active){g.fillStyle='rgba(255,245,170,.38)';g.fillRect(xx+ww*.18,yy+hh*.12,ww*.64,hh*.18)}
  }
  g.restore();g.shadowBlur=0;
}
function drawLoaderOverlay(g,x,y,w,h){
  g.save();
  // LEDs sobre panel del loader
  for(let i=0;i<21;i++){
    const xx=x+w*(.13+(i%7)*.125), yy=y+h*(.15+Math.floor(i/7)*.105);
    const active=SSEM.power && ((i+Math.floor(t*9)+SSEM.cycles)%7===0 || (SSEM.running&&i%6===0));
    g.fillStyle=active?'rgba(255,76,52,.95)':'rgba(40,7,4,.18)';
    g.shadowBlur=active?12:0;g.shadowColor='#ff4b34';
    g.beginPath();g.arc(xx,yy,Math.max(2,w*.008),0,7);g.fill();
  }
  // carrete plano, sin perspectiva, rotación pura sobre eje
  const cx=x+w*.305, cy=y+h*.655, size=Math.min(w,h)*.55;
  g.translate(cx,cy);g.rotate((SSEM.running?4.8:.45)*t);
  if(REEL_IMG.complete && REEL_IMG.naturalWidth){
    g.globalAlpha=.98;
    g.drawImage(REEL_IMG,-size/2,-size/2,size,size);
  }else{
    g.strokeStyle='rgba(240,210,160,.95)';g.lineWidth=3;g.beginPath();g.arc(0,0,size*.45,0,7);g.stroke();
  }
  g.restore();g.shadowBlur=0;g.globalAlpha=1;
}
function drawMonitor2(){
  const btn=$('monitor2Btn');
  if(btn) btn.textContent=monitor2On?'APAGAR MONITOR 2':'CONECTAR MONITOR 2';
}

/* ===== LAB V4.1 · SECUENCIA REAL + TUBOS + CARRETE PLANO ===== */
function lbBreaker(i){return !!(window.SSEM_HW && SSEM_HW.breakers && SSEM_HW.breakers[i]);}
function lbAnyPower(){return [0,1,2,3,4,5].some(lbBreaker);}
function lbAllPower(){return [0,1,2,3,4,5].every(lbBreaker);}
function drawPhotoAnimationsV4(g,r){
  // Coordenadas nativas sobre fondo limpio 1416x1036.
  drawTubeIlluminationV41(g,r);
  drawPowerPhoto(g, ix(r, 48),  iy(r, 64),  iw(r, 265), ih(r, 318));
  drawIOPhoto(g,    ix(r, 365), iy(r, 65),  iw(r, 238), ih(r, 320));
  // Williams CRT del MAIN no se dibuja en el canvas de escena; #memoryCanvas es el único contenido visible.
  // Código anterior desactivado: drawGlassMask(g,  ix(r, 705), iy(r, 75),  iw(r, 284), ih(r, 285), lbBreaker(4)?0.18:0.035);
  // Williams CRT del MAIN no se dibuja en el canvas de escena; #memoryCanvas es el único contenido visible.
  // Williams CRT del MAIN omitido aquí: lo dibuja exclusivamente su módulo propietario en js/hmi/.
  drawRelayOverlay(g,ix(r, 1042),iy(r, 62), iw(r, 300), ih(r, 325));
  drawLoaderOverlay(g,ix(r, 182), iy(r, 724),iw(r, 352), ih(r, 282));
  // Oscilloscope del MAIN omitido aquí: lo dibuja exclusivamente su módulo propietario en js/hmi/.
  // DESACTIVADO: CRT2 se dibuja exclusivamente en monitor2_crt.js y se posiciona desde screen_calibration.js.
}
function drawTubeIlluminationV41(g,r){
  g.save();
  g.globalCompositeOperation='lighter';
  function glow(cx,cy,rx,ry,col,a){
    const grd=g.createRadialGradient(ix(r,cx),iy(r,cy),1,ix(r,cx),iy(r,cy),Math.max(iw(r,rx),ih(r,ry)));
    grd.addColorStop(0,`rgba(${col},${a})`);grd.addColorStop(.38,`rgba(${col},${a*.28})`);grd.addColorStop(1,`rgba(${col},0)`);
    g.fillStyle=grd;g.beginPath();g.ellipse(ix(r,cx),iy(r,cy),iw(r,rx),ih(r,ry),0,0,Math.PI*2);g.fill();
  }
  const warm='255,178,84', green='76,255,130', amber='255,215,95';
  // MAIN da brillo base muy bajo en todo el rack.
  if(lbBreaker(0)){
    glow(200,500,190,230,warm,.06); glow(520,510,170,225,warm,.045); glow(1150,520,190,250,warm,.05);
  }
  // LT: filamentos de tubos en power e I/O.
  if(lbBreaker(1)){
    [110,160,210,270].forEach(x=>glow(x,475,40,65,warm,.23));
    [100,170,240].forEach(x=>glow(x,635,42,70,warm,.20));
    [455,505,555,590].forEach(x=>glow(x,570,34,70,warm,.14));
  }
  // HT: rectificador y relays de potencia.
  if(lbBreaker(2)){
    [1095,1160,1235,1295].forEach(x=>glow(x,470,45,60,amber,.18));
    [1095,1160,1235,1295].forEach(x=>glow(x,600,45,60,amber,.15));
    glow(205,585,120,92,amber,.12);
  }
  // CLOCK: osciloscopio y bus con aura suave.
  if(lbBreaker(3) && SSEM_HW.machineLoaded){
    glow(730,860,150,100,green,.16); glow(1000,855,150,95,green,.08);
  }
  // CRT: Williams y Monitor 2.
  if(lbBreaker(4) && SSEM_HW.machineLoaded){
    glow(845,220,160,125,green,.23); glow(1040,860,125,88,green,.20);
  }
  // GATES: banco de relés.
  if(lbBreaker(5) && SSEM_HW.machineLoaded){
    glow(1185,230,165,145,amber,.10); glow(1190,520,170,190,amber,.11);
  }
  g.restore();
  g.globalCompositeOperation='source-over';
}
function drawPowerPhoto(g,x,y,w,h){
  g.save();
  const labels=['MAIN ISOLATOR','FILAMENT LT 6.3V','RECTIFIER HT','CLOCK SUPPLY','WILLIAMS CRT','CONTROL GATES'];
  g.font=`bold ${Math.max(8,w*.043)}px Consolas`;
  g.textBaseline='middle';
  for(let i=0;i<labels.length;i++){
    const on=lbBreaker(i);
    const yy=y+h*(.085+i*.145);
    const rowH=h*.105;
    g.fillStyle='rgba(0,0,0,.22)';
    g.strokeStyle=on?'rgba(255,230,150,.92)':'rgba(255,220,145,.55)';
    g.lineWidth=Math.max(1,w*.004);
    g.beginPath();g.roundRect(x+w*.055,yy-rowH*.45,w*.78,rowH,4);g.fill();g.stroke();
    g.fillStyle='rgba(255,238,190,.94)';
    g.shadowBlur=4;g.shadowColor='rgba(0,0,0,.9)';
    g.fillText(labels[i],x+w*.09,yy);
    const sx=x+w*.72, sw=w*.105, sh=rowH*.62;
    g.strokeStyle=on?'rgba(105,255,145,.98)':'rgba(180,160,120,.60)';
    g.lineWidth=Math.max(2,w*.007);
    g.beginPath();g.moveTo(sx,yy+sh*.36);g.lineTo(sx+sw,yy+(on?-sh*.36:sh*.18));g.stroke();
    const lx=x+w*.91;
    g.fillStyle=on?'rgba(72,255,120,.94)':'rgba(45,9,6,.32)';
    g.shadowBlur=on?12:0;g.shadowColor='#45ff76';
    g.beginPath();g.arc(lx,yy,Math.max(3,w*.016),0,7);g.fill();
  }
  g.restore();g.shadowBlur=0;
}
function drawRelayOverlay(g,x,y,w,h){
  g.save();
  g.beginPath();g.roundRect(x,y,w,h,8);g.clip();
  // Relays más pequeños y completos: 7 columnas x 8 filas.
  for(let r0=0;r0<8;r0++)for(let c0=0;c0<7;c0++){
    const xx=x+w*(.055+c0*.128), yy=y+h*(.087+r0*.103), ww=w*.068, hh=h*.043;
    const active=lbBreaker(5) && SSEM_HW.machineLoaded && ((r0*5+c0+Math.floor(t*8)+SSEM.cycles)%9===0 || (SSEM.phase==='EXECUTE'&&((r0+c0)%6===0)));
    g.fillStyle=active?'rgba(255,215,95,.72)':'rgba(0,0,0,.03)';
    g.strokeStyle=active?'rgba(255,230,130,.95)':'rgba(150,115,70,.25)';
    g.lineWidth=1.1;
    g.shadowBlur=active?10:0;g.shadowColor='#ffd565';
    g.beginPath();g.roundRect(xx,yy,ww,hh,2.5);g.fill();g.stroke();
    if(active){g.fillStyle='rgba(255,245,170,.32)';g.fillRect(xx+ww*.18,yy+hh*.12,ww*.62,hh*.18)}
  }
  g.restore();g.shadowBlur=0;
}
function drawLoaderOverlay(g,x,y,w,h){
  // PROGRAM LOADER · ÚNICO OVERLAY ACTIVO DE LED.
  // Matriz física: 6 columnas x 3 filas = 18 LED.
  // La marquesina solo avanza cuando RUN está realmente encendido.
  // El carrete NO se dibuja aquí: su único propietario es hmi/program_loader.js.
  const visual=globalThis.BabySSEMLoaderVisual||{};
  const powered=lbBreaker(0);
  const running=powered && !!SSEM.running && !SSEM.halted;
  const now=performance.now();
  const activeColumn=running ? (5-(Math.floor(now/145)%6)) : -1;

  g.save();
  g.globalCompositeOperation='lighter';

  // 18 LED superiores: una columna completa de 3 puntos avanza de derecha a izquierda.
  for(let col=0;col<6;col++)for(let row=0;row<3;row++){
    const xx=x+w*(.115+col*.1325);
    const yy=y+h*(.115+row*.112);
    const active=running && col===activeColumn;
    g.fillStyle=active?'rgba(255,86,52,.98)':'rgba(48,8,4,.16)';
    g.shadowBlur=active?11:0;
    g.shadowColor='#ff5936';
    g.beginPath();
    g.arc(xx,yy,Math.max(2,w*.0082),0,Math.PI*2);
    g.fill();
  }

  // Cuatro indicadores de estado. RUN es la fuente de verdad de la marquesina.
  const status=[
    {name:'LOAD',on:powered&&!!visual.loading,y:.555},
    {name:'RUN',on:running,y:.675},
    {name:'VERIFY',on:powered&&!!visual.verifying,y:.795},
    {name:'RESET',on:powered&&!!visual.resetting,y:.915}
  ];
  for(const led of status){
    const xx=x+w*.765, yy=y+h*led.y;
    g.fillStyle=led.on?'rgba(255,70,45,.98)':'rgba(42,7,4,.18)';
    g.shadowBlur=led.on?12:0;
    g.shadowColor='#ff4b32';
    g.beginPath();
    g.arc(xx,yy,Math.max(2.2,w*.009),0,Math.PI*2);
    g.fill();
  }

  g.restore();
  g.shadowBlur=0;
}

/* ===== LAB V5 FINAL OVERRIDES · después de todas las definiciones ===== */
function drawIOPhoto(g,x,y,w,h){
  g.save();
  g.lineWidth=Math.max(1.2,w*.006);
  for(let i=0;i<32;i++){
    const col=i%8,row=Math.floor(i/8);
    const xx=x+w*(.12+col*.105), yy=y+h*(.16+row*.18);
    const bit=!!(SSEM_HW.io[i]);
    g.fillStyle='rgba(0,0,0,.30)';
    g.strokeStyle=bit?'rgba(115,255,160,.85)':'rgba(155,130,85,.55)';
    g.shadowBlur=bit?8:0; g.shadowColor='#65ff92';
    g.beginPath();g.roundRect(xx-w*.026,yy-h*.045,w*.052,h*.115,3);g.fill();g.stroke();
    g.fillStyle=bit?'rgba(155,255,180,.9)':'rgba(190,178,150,.72)';
    g.beginPath();g.arc(xx,yy+h*.035,Math.max(2,w*.010),0,7);g.fill();
    g.strokeStyle=bit?'rgba(120,255,165,.98)':'rgba(220,198,150,.78)';
    g.lineWidth=Math.max(2,w*.007);
    g.beginPath();g.moveTo(xx,yy+h*.035);g.lineTo(xx+w*(bit?.035:.010), yy+(bit?-h*.030:h*.060));g.stroke();
    if(row===3){g.shadowBlur=0;g.fillStyle='rgba(255,230,180,.78)';g.font=`${Math.max(7,w*.027)}px Consolas`;g.fillText(String(24+col),xx-w*.015,y+h*.955);}
  }
  g.restore();g.shadowBlur=0;
}
function drawPowerPhoto(g,x,y,w,h){
  g.save();
  const labels=['MAIN ISOLATOR','FILAMENT LT 6.3V','RECTIFIER HT','CLOCK SUPPLY','WILLIAMS CRT','CONTROL GATES'];
  g.font=`bold ${Math.max(8,w*.043)}px Consolas`;g.textBaseline='middle';
  for(let i=0;i<labels.length;i++){
    const on=lbBreaker(i);const yy=y+h*(.085+i*.145), rowH=h*.105;
    g.fillStyle=on?'rgba(6,50,27,.42)':'rgba(0,0,0,.26)';
    g.strokeStyle=on?'rgba(255,230,150,.96)':'rgba(255,220,145,.55)';
    g.lineWidth=Math.max(1,w*.004);g.beginPath();g.roundRect(x+w*.055,yy-rowH*.45,w*.78,rowH,4);g.fill();g.stroke();
    g.fillStyle='rgba(255,238,190,.96)';g.shadowBlur=4;g.shadowColor='rgba(0,0,0,.9)';g.fillText(labels[i],x+w*.09,yy);
    const sx=x+w*.72, sw=w*.105, sh=rowH*.62;
    g.strokeStyle=on?'rgba(105,255,145,.98)':'rgba(180,160,120,.60)';g.lineWidth=Math.max(2,w*.007);
    g.beginPath();g.moveTo(sx,yy+sh*.36);g.lineTo(sx+sw,yy+(on?-sh*.36:sh*.18));g.stroke();
    const lx=x+w*.91;g.fillStyle=on?'rgba(72,255,120,.96)':'rgba(55,14,10,.40)';g.shadowBlur=on?12:0;g.shadowColor='#45ff76';g.beginPath();g.arc(lx,yy,Math.max(3,w*.016),0,7);g.fill();
  }
  g.restore();g.shadowBlur=0;
}
function drawPhotoAnimationsV4(g,r){
  drawTubeIlluminationV41(g,r);
  drawPowerPhoto(g, ix(r, 48),  iy(r, 64),  iw(r, 265), ih(r, 318));
  drawIOPhoto(g,    ix(r, 365), iy(r, 65),  iw(r, 238), ih(r, 320));
  // Williams CRT del MAIN no se dibuja en el canvas de escena; #memoryCanvas es el único contenido visible.
  // Código anterior desactivado: drawGlassMask(g,  ix(r, 705), iy(r, 75),  iw(r, 284), ih(r, 285), lbBreaker(4)?0.18:0.025);
  // Williams CRT del MAIN no se dibuja en el canvas de escena; #memoryCanvas es el único contenido visible.
  // Williams CRT del MAIN omitido aquí: lo dibuja exclusivamente su módulo propietario en js/hmi/.
  drawRelayOverlay(g,ix(r, 1042),iy(r, 62), iw(r, 300), ih(r, 325));
  drawLoaderOverlay(g,ix(r, 182), iy(r, 724),iw(r, 352), ih(r, 282));
  // Oscilloscope del MAIN omitido aquí: lo dibuja exclusivamente su módulo propietario en js/hmi/.
  // DESACTIVADO: CRT2 se dibuja exclusivamente en monitor2_crt.js y se posiciona desde screen_calibration.js.
}
