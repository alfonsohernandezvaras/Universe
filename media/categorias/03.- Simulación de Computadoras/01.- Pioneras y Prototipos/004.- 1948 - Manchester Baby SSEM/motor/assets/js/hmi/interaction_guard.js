// RESPONSABILIDAD DEL ARCHIVO: Protege y normaliza interacciones del operador.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM modular HMI
// Permanent module file. Future changes for this block belong here.
(function(global){
  'use strict';
  const M = global.BabySSEMModules = global.BabySSEMModules || {};
  M.interaction_guard = M.interaction_guard || {};
  // Consolidated behavior: final_v9_no_power_panel_click.js
  M.interaction_guard.installInteractionGuard = function(){
  const $ = id => document.getElementById(id);
  const CLEAN_TABS = [['lab','SSEM SIMULATOR'],['memory','WILLIAMS'],['relays','RELAYS'],['io','I/O PANEL']];

  function pointIn(px,py,x,y,w,h){ return px>=x && px<=x+w && py>=y && py<=y+h; }
  function getScenePoint(ev){
    const sc = $('scene');
    const r = sc.getBoundingClientRect();
    return {x: ev.clientX-r.left, y: ev.clientY-r.top-30, w: r.width, h: r.height-30};
  }
  function powerPhotoRect(p){
    if(!window.labPhotoRect || !window.ix || !window.iy || !window.iw || !window.ih) return null;
    const r = labPhotoRect(p.w,p.h);
    return {x:ix(r,48), y:iy(r,64), w:iw(r,265), h:ih(r,318)};
  }
  function isPowerPhotoHit(ev){
    if(typeof mode !== 'undefined' && mode !== 'lab') return false;
    const p = getScenePoint(ev);
    if(p.y < 0) return false;
    const pr = powerPhotoRect(p);
    return pr && pointIn(p.x,p.y,pr.x,pr.y,pr.w,pr.h);
  }

  // Bloquea cualquier click antiguo que todavía intente usar el Power Supply de la foto.
  function installPowerClickBlocker(){
    const sc = $('scene'); if(!sc || sc.__lbV9PowerBlocker) return;
    sc.__lbV9PowerBlocker = true;
    sc.addEventListener('click', function(ev){
      if(isPowerPhotoHit(ev)){
        ev.preventDefault();
        ev.stopImmediatePropagation();
        if(window.SSEM_HW){ SSEM_HW.rackHotspots=[]; SSEM_HW.switchHotspots=[]; }
        if(window.log) log('Power Supply visual: solo indicador; usa Secuencia de Energización');
        return false;
      }
    }, true);
    sc.addEventListener('mousemove', function(ev){
      if(isPowerPhotoHit(ev)) sc.style.cursor='default';
    }, true);
  }

  // Toolbar definitiva sin Power Rack, reforzada contra scripts anteriores/cache.
  window.buildTabs = function(){
    const n = $('tabs'); if(!n) return;
    if(typeof mode !== 'undefined' && !CLEAN_TABS.some(t=>t[0]===mode)) mode='lab';
    n.innerHTML='';
    CLEAN_TABS.forEach(([k,l])=>{
      const b=document.createElement('button');
      b.textContent=l;
      b.className=(typeof mode !== 'undefined' && mode===k)?'active':'';
      b.onclick=()=>{ mode=k; window.buildTabs(); if(window.log) log('VISTA: '+l); };
      n.appendChild(b);
    });
  };

  function allPower(){ return window.SSEM_HW && SSEM_HW.breakers && [0,1,2,3,4,5].every(i=>!!SSEM_HW.breakers[i]); }
  function refreshPowerButtonV9(){
    const btn=$('powerBtn'); if(!btn) return;
    btn.textContent='POWER';
    btn.onclick=window.toggleMasterPower;
    btn.classList.remove('green','red','powerOn','powerOff');
    btn.classList.add('powerMaster', allPower()?'powerOn':'powerOff');
  }

  // Power Supply sobre foto: solo estado, sin affordance de click.
  const PWR_FULL = ['MAIN ISOLATOR','FILAMENT LT 6.3V','RECTIFIER HT','CLOCK SUPPLY','WILLIAMS CRT','CONTROL GATES'];
  window.drawPowerPhoto = function(g,x,y,w,h){
    g.save();
    g.textBaseline='middle';
    g.font=`bold ${Math.max(8,w*.040)}px Consolas`;
    for(let i=0;i<PWR_FULL.length;i++){
      const on = !!(window.lbBreaker && lbBreaker(i));
      const yy = y + h*(.085+i*.145);
      const rowH = h*.105;
      g.fillStyle = on ? 'rgba(5,52,28,.35)' : 'rgba(0,0,0,.18)';
      g.strokeStyle = on ? 'rgba(72,255,120,.88)' : 'rgba(255,220,145,.50)';
      g.lineWidth = Math.max(1,w*.004);
      g.beginPath(); g.roundRect(x+w*.055, yy-rowH*.50, w*.78, rowH, 4); g.fill(); g.stroke();
      g.fillStyle='rgba(255,238,190,.96)';
      g.shadowBlur=4; g.shadowColor='rgba(0,0,0,.95)';
      g.fillText(PWR_FULL[i], x+w*.09, yy);
      g.shadowBlur = on ? 18 : 2;
      g.shadowColor = on ? '#46ff78' : '#300';
      g.fillStyle = on ? 'rgba(70,255,120,.96)' : 'rgba(80,18,12,.34)';
      g.beginPath(); g.arc(x+w*.91, yy, Math.max(3,w*.016), 0, Math.PI*2); g.fill();
    }
    g.restore();
    g.shadowBlur=0;
  };

  function boot(){
    installPowerClickBlocker();
    if(window.buildTabs) buildTabs();
    refreshPowerButtonV9();
    if(window.SSEM_HW){ SSEM_HW.rackHotspots=[]; SSEM_HW.switchHotspots=[]; }
  }
  setTimeout(boot,0); setTimeout(boot,250); setTimeout(boot,800); setTimeout(boot,1600);
  };

})(window);
