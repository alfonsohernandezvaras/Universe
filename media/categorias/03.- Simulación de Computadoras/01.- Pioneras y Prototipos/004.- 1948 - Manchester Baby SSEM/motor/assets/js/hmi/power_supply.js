// RESPONSABILIDAD DEL ARCHIVO: Único propietario de medidores e indicadores de la fuente.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM modular HMI
// Permanent module file. Future changes for this block belong here.
(function(global){
  'use strict';
  const M = global.BabySSEMModules = global.BabySSEMModules || {};
  M.power_supply = M.power_supply || {};
  // Consolidated behavior: final_v6_power_io_fix.js
  M.power_supply.installPowerSystem = function(){
  const $ = id => document.getElementById(id);
  const PWR_LABELS = ['MAIN','LT','HT','CLOCK','CRT','GATES'];
  const PWR_FULL = ['MAIN ISOLATOR','FILAMENT LT 6.3V','RECTIFIER HT','CLOCK SUPPLY','WILLIAMS CRT','CONTROL GATES'];

  window.SSEM_HW = window.SSEM_HW || {};
  SSEM_HW.breakers = Array.isArray(SSEM_HW.breakers) ? SSEM_HW.breakers.slice(0,6) : [false,false,false,false,false,false];
  while(SSEM_HW.breakers.length < 6) SSEM_HW.breakers.push(false);
  SSEM_HW.io = Array.isArray(SSEM_HW.io) ? SSEM_HW.io.slice(0,32) : new Array(32).fill(false);
  SSEM_HW.rackHotspots = [];
  SSEM_HW.switchHotspots = [];

  window.lbBreaker = function(i){ return !!(window.SSEM_HW && SSEM_HW.breakers && SSEM_HW.breakers[i]); };
  window.lbAnyPower = function(){ return [0,1,2,3,4,5].some(i=>lbBreaker(i)); };
  window.lbAllPower = function(){ return [0,1,2,3,4,5].every(i=>lbBreaker(i)); };

  function machineCold(){
    if(window.SSEM){
      SSEM.power = false;
      SSEM.running = false;
      SSEM.halted = false;
      SSEM.phase = 'COLD';
    }
  }
  function machineReady(){
    if(window.SSEM && !SSEM.power){ SSEM.powerOn(); }
    if(window.SSEM){ SSEM.phase = SSEM.phase === 'COLD' ? 'READY' : SSEM.phase; }
  }
  window.setAllBreakers = function(on){
    SSEM_HW.breakers = [on,on,on,on,on,on];
    if(on){ machineReady(); log && log('POWER ON · fuentes MAIN/LT/HT/CLOCK/CRT/GATES energizadas'); }
    else { machineCold(); log && log('POWER OFF · máquina desenergizada'); }
    refreshPowerButton();
  };
  window.toggleBreaker = function(i){
    SSEM_HW.breakers[i] = !SSEM_HW.breakers[i];
    log && log(PWR_FULL[i] + ' → ' + (SSEM_HW.breakers[i] ? 'ON' : 'OFF'));
    if(lbAllPower()) machineReady();
    else machineCold();
    refreshPowerButton();
  };
  window.toggleMasterPower = function(){ setAllBreakers(!lbAllPower()); };

  if(window.SSEMUI){
    SSEMUI.powerOn = window.toggleMasterPower;
    SSEMUI.powerOff = function(){ setAllBreakers(false); };
  }

  window.buildTabs = function(){
    const n = $('tabs'); if(!n) return;
    const cleanTabs = [['lab','SSEM SIMULATOR'],['memory','WILLIAMS'],['relays','RELAYS'],['io','I/O PANEL']];
    if(typeof mode !== 'undefined' && mode === 'power') mode = 'lab';
    n.innerHTML = '';
    cleanTabs.forEach(([k,l])=>{
      const b=document.createElement('button');
      b.textContent=l;
      b.className=(typeof mode !== 'undefined' && k===mode)?'active':'';
      b.onclick=()=>{ mode=k; buildTabs(); log && log('VISTA: '+l); };
      n.appendChild(b);
    });
  };

  function refreshPowerButton(){
    const btn = $('powerBtn') || document.querySelector('.manuals button.green, .manuals button.powerMaster');
    if(!btn) return;
    btn.textContent = 'POWER';
    btn.classList.remove('green','red','powerOn','powerOff','powerMaster');
    btn.classList.add('powerMaster', lbAllPower() ? 'powerOn' : 'powerOff');
  }
  function renderPowerStack(){
    const ps = $('powerStack'); if(!ps) return;
    if(!document.getElementById('powerStack')?.dataset.stable) ps.innerHTML = PWR_LABELS.map((label,i)=>`
      <div class="powerRow real">
        <span>${label}</span>
        <button class="seqBtn ${lbBreaker(i)?'on':'off'}" onclick="toggleBreaker(${i})">${lbBreaker(i)?'ON':'OFF'}</button>
        <i class="lamp ${lbBreaker(i)?'on':''}"></i>
      </div>`).join('');
  }

  const oldUpdateUI = window.updateUI;
  window.updateUI = function(){
    if(typeof oldUpdateUI === 'function'){
      try{ oldUpdateUI(); }catch(e){}
    }
    const all = lbAllPower(), any = lbAnyPower();
    if(!all && window.SSEM && SSEM.power) machineCold();
    if(all && window.SSEM && !SSEM.power) machineReady();

    const st = $('sysState');
    if(st) st.textContent = (window.BabySSEMMachine && BabySSEMMachine.operatorState) ? BabySSEMMachine.operatorState() : ((!window.SSEM || !SSEM.power) ? 'COLD' : (SSEM.halted ? 'HALT' : (SSEM.running ? 'RUNNING' : 'READY')));
    const sb = document.querySelector('.stateBlock');
    if(sb) sb.className = 'stateBlock ' + (all ? 'on' : '');
    renderPowerStack();
    refreshPowerButton();
    const insp = $('inspect');
    if(insp && window.SSEM){
      insp.innerHTML = `<code>${(typeof mode !== 'undefined' ? mode : 'lab').toUpperCase()}</code><br>`+
        `Palabra activa: <code>${(SSEM.ci&31).toString().padStart(2,'0')}</code><br>`+
        `Último pulso: <code>${SSEM.lastOp||'--'}</code><br>`+
        `Power chain: <code>${SSEM_HW.breakers.map(v=>v?'1':'0').join('')}</code>`;
    }
  };

  // Power Supply sobre la foto: solo filas rotuladas y LED de status. NO switches.
  window.drawPowerPhoto = function(g,x,y,w,h){
    g.save();
    g.textBaseline='middle';
    g.font=`bold ${Math.max(8,w*.040)}px Consolas`;
    for(let i=0;i<PWR_FULL.length;i++){
      const on = lbBreaker(i);
      const yy = y + h*(.085+i*.145);
      const rowH = h*.105;
      g.fillStyle = on ? 'rgba(5,52,28,.35)' : 'rgba(0,0,0,.20)';
      g.strokeStyle = on ? 'rgba(90,255,140,.75)' : 'rgba(210,180,125,.45)';
      g.lineWidth = Math.max(1,w*.004);
      g.beginPath();
      g.roundRect(x+w*.055, yy-rowH*.45, w*.78, rowH, 4);
      g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,238,190,.96)';
      g.shadowBlur = 4; g.shadowColor='rgba(0,0,0,.95)';
      g.fillText(PWR_FULL[i], x+w*.09, yy);
      const lx = x+w*.91;
      g.fillStyle = on ? 'rgba(72,255,120,.96)' : 'rgba(80,18,12,.58)';
      g.shadowBlur = on ? 13 : 2;
      g.shadowColor = on ? '#45ff76' : 'rgba(120,20,10,.4)';
      g.beginPath(); g.arc(lx, yy, Math.max(3,w*.016), 0, Math.PI*2); g.fill();
    }
    g.restore(); g.shadowBlur=0;
  };

  // I/O limpio: switches canvas, no están horneados en la foto.
  window.drawIOPhoto = function(g,x,y,w,h){
    g.save();
    g.lineWidth=Math.max(1.2,w*.006);
    for(let i=0;i<32;i++){
      const col=i%8,row=Math.floor(i/8);
      const xx=x+w*(.12+col*.105), yy=y+h*(.16+row*.18);
      const bit=!!SSEM_HW.io[i];
      g.fillStyle='rgba(0,0,0,.30)';
      g.strokeStyle=bit?'rgba(115,255,160,.85)':'rgba(155,130,85,.55)';
      g.shadowBlur=bit?8:0; g.shadowColor='#65ff92';
      g.beginPath(); g.roundRect(xx-w*.026,yy-h*.045,w*.052,h*.115,3); g.fill(); g.stroke();
      g.fillStyle=bit?'rgba(155,255,180,.9)':'rgba(190,178,150,.72)';
      g.beginPath(); g.arc(xx,yy+h*.035,Math.max(2,w*.010),0,Math.PI*2); g.fill();
      g.strokeStyle=bit?'rgba(120,255,165,.98)':'rgba(220,198,150,.78)';
      g.lineWidth=Math.max(2,w*.007);
      g.beginPath(); g.moveTo(xx,yy+h*.035); g.lineTo(xx+w*(bit?.035:.010), yy+(bit?-h*.030:h*.060)); g.stroke();
      if(row===3){g.shadowBlur=0;g.fillStyle='rgba(255,230,180,.78)';g.font=`${Math.max(7,w*.027)}px Consolas`;g.fillText(String(24+col),xx-w*.015,y+h*.955);}
    }
    g.restore(); g.shadowBlur=0;
  };

  // Garantiza que la vista LAB no cree hotspots de navegación loca.
  const oldDrawPhotoLab = window.drawPhotoLab;
  window.drawPhotoLab = function(g,w,h){
    if(window.SSEM_HW){ SSEM_HW.rackHotspots=[]; SSEM_HW.switchHotspots=[]; }
    if(typeof oldDrawPhotoLab === 'function') oldDrawPhotoLab(g,w,h);
    if(window.SSEM_HW){ SSEM_HW.rackHotspots=[]; SSEM_HW.switchHotspots=[]; }
  };

  // Click solo para I/O; Williams CRT no apaga ni cambia modo.
  setTimeout(()=>{
    buildTabs();
    const btn = document.querySelector('.manuals button');
    if(btn){ btn.id='powerBtn'; btn.onclick=toggleMasterPower; }
    refreshPowerButton(); renderPowerStack();
  },50);
  };

})(window);

// Las agujas analógicas ahora pertenecen al canvas superior controlKnobCanvas
// en crt_controls.js. Se evita un segundo renderer debajo o fuera de la imagen.
(function(global){
'use strict';
const M=global.BabySSEMModules=global.BabySSEMModules||{};
const mod=M.power_supply=M.power_supply||{};
mod.renderMain=function(){};
})(window);
