// RESPONSABILIDAD DEL ARCHIVO: Único propietario del carrete y estado del Program Loader.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM modular HMI
// Permanent module file. Future changes for this block belong here.
(function(global){
  'use strict';
  const M = global.BabySSEMModules = global.BabySSEMModules || {};
  M.program_loader = M.program_loader || {};
  // Consolidated behavior: final_v10_reel_front.js
  M.program_loader.installTapeReel = function(){
  const $ = id => document.getElementById(id);
  let reel = null;
  let loadingUntil = 0; // Instante hasta el cual el carrete debe seguir girando por una carga.

  function ensureReel(){
    const frame = document.querySelector('.machineFrame');
    if(!frame) return null;
    reel = $('tapeReelFront');
    if(!reel){
      reel = document.createElement('img');
      reel.id = 'tapeReelFront';
      reel.src = 'assets/img/tape_reel.png';
      reel.alt = '';
      frame.appendChild(reel);
    }
    return reel;
  }

  function isLabVisible(){
    return typeof mode === 'undefined' || mode === 'lab';
  }

  function rectForReel(){
    const sc = $('scene');
    const frame = document.querySelector('.machineFrame');
    if(!sc || !frame) return null;

    const sr = sc.getBoundingClientRect();
    const fr = frame.getBoundingClientRect();
    const w = sc.clientWidth;
    const h = Math.max(1, sc.clientHeight - 30);

    let r;
    if(typeof labPhotoRect === 'function') r = labPhotoRect(w, h);
    else r = {x:0,y:0,w:w,h:h,sx:w/1470,sy:h/1070};
    const IX = (typeof ix === 'function') ? ix : ((rr,x)=>rr.x+x*rr.sx);
    const IY = (typeof iy === 'function') ? iy : ((rr,y)=>rr.y+y*rr.sy);
    const IW = (typeof iw === 'function') ? iw : ((rr,v)=>v*rr.sx);
    const IH = (typeof ih === 'function') ? ih : ((rr,v)=>v*rr.sy);

    const loaderX = IX(r, 41), loaderY = IY(r, 690), loaderW = IW(r, 288), loaderH = IH(r, 291);

    // Posición fina V16: encajar el PNG en el calado real, sin dibujar óvalo canvas.
    const size = Math.max(58, Math.min(loaderW, loaderH) * 0.43);
    // AJUSTE ACTUAL DEL CARRETE:
    // +2% de su propio diámetro hacia la derecha; hacia abajo suma 2% + 8 px de ajuste fino.
    // El desplazamiento se aplica al centro para conservar exactamente el eje de giro.
    // Para ajuste manual futuro, cambie REEL_OFFSET_X / REEL_OFFSET_Y.
    const REEL_OFFSET_X = size * 0.02;
    const REEL_OFFSET_Y = size * 0.02 + 4; // ajuste fino: 8 px adicionales hacia abajo
    const cx = sr.left - fr.left + loaderX + loaderW * 0.220 + REEL_OFFSET_X;
    const cy = sr.top - fr.top + 30 + loaderY + loaderH * 0.625 + REEL_OFFSET_Y;
    return {cx,cy,size};
  }

  function isPowered(){
    if(typeof lbBreaker === 'function') return !!lbBreaker(0);
    return !!(window.lbAllPower ? lbAllPower() : (window.SSEM_HW && SSEM_HW.breakers && SSEM_HW.breakers[0]));
  }

  function updateReel(){
    const img = ensureReel();
    if(!img) return requestAnimationFrame(updateReel);

    if(!isLabVisible()){
      img.style.display='none';
      return requestAnimationFrame(updateReel);
    }

    const rr = rectForReel();
    if(!rr) return requestAnimationFrame(updateReel);

    img.style.display='block';
    img.style.left = (rr.cx - rr.size/2) + 'px';
    img.style.top = (rr.cy - rr.size/2) + 'px';
    img.style.width = rr.size + 'px';
    img.style.height = rr.size + 'px';

    const powered = isPowered();
    const loading = performance.now() < loadingUntil;
    img.classList.toggle('ssem-reel-powered', powered);
    img.classList.toggle('ssem-reel-running', powered && loading);
    img.style.animationDuration = '.72s';
    img.style.opacity = powered ? '1' : '0.82';

    requestAnimationFrame(updateReel);
  }

  setTimeout(updateReel, 0);

  // Hace girar el carrete durante una carga real y garantiza que el movimiento sea visible.
  M.program_loader.startLoadSpin = function startLoadSpin(minimumMilliseconds){
    const duration = Math.max(1800, Number(minimumMilliseconds) || 2800);
    loadingUntil = Math.max(loadingUntil, performance.now() + duration);
    loaderVisual.loadUntil=loadingUntil;
    loaderVisual.verifyUntil=loadingUntil;
  };

  // Estado visual único del PROGRAM LOADER.
  const loaderVisual = global.BabySSEMLoaderVisual = global.BabySSEMLoaderVisual || {
    loading:false, verifying:false, running:false, resetting:false,
    loadUntil:0, verifyUntil:0, resetUntil:0,
    activeColumn:5, lastLedStep:0
  };

  // MATRIZ EDITABLE DE LOS 18 LED DEL PROGRAM LOADER.
  // Parte desde la columna derecha que ya coincide con la fotografía.
  // Cada columna siguiente se desplaza 10 px hacia la izquierda.
  // Para ajuste fino manual, cambie baseX, stepX o cualquiera de los puntos.
  const LED_BASE_X = 282;
  const LED_STEP_X = 41;
  const LED_ROWS_Y = [731,758,787];
  global.SSEM_LOADER_LED_MATRIX = global.SSEM_LOADER_LED_MATRIX ||
    LED_ROWS_Y.map(y => Array.from({length:6}, (_,columnFromRight) => ({
      x: LED_BASE_X - columnFromRight * LED_STEP_X,
      y
    })));

  M.program_loader.visualState = loaderVisual;
  M.program_loader.pulseReset = function(ms){ loaderVisual.resetUntil=performance.now()+Math.max(350,Number(ms)||700); };

  // RELOJ ÚNICO DE LA MARQUESINA.
  // Solo avanza cuando el indicador RUN está encendido; al pausar conserva su posición.
  function syncVisual(now){
    now = Number.isFinite(now) ? now : performance.now();
    loaderVisual.loading=now<loadingUntil || now<loaderVisual.loadUntil;
    loaderVisual.verifying=now<loaderVisual.verifyUntil;
    loaderVisual.resetting=now<loaderVisual.resetUntil;
    loaderVisual.running=!!(global.SSEM&&global.SSEM.running&&!global.SSEM.halted);

    if(loaderVisual.running){
      if(!loaderVisual.lastLedStep) loaderVisual.lastLedStep=now;
      if(now-loaderVisual.lastLedStep>=145){
        const steps=Math.floor((now-loaderVisual.lastLedStep)/145);
        loaderVisual.activeColumn=(loaderVisual.activeColumn+steps)%6;
        loaderVisual.lastLedStep+=steps*145;
      }
    }else{
      loaderVisual.lastLedStep=now;
    }
    requestAnimationFrame(syncVisual);
  }
  requestAnimationFrame(syncVisual);

  };

  // Consolidated behavior: final_v16_reel_and_blocks.js
  M.program_loader.installReelAnimation = function(){
  const st = document.createElement('style');
  st.id = 'lb-v16-reel-css';
  st.textContent = `
#tapeReelFront{
  margin-left:0!important;
  margin-top:0!important;
  transform-origin:50% 50%!important;
  transform-box:fill-box!important;
  backface-visibility:hidden!important;
  will-change:transform!important;
  filter:none!important;
}
#tapeReelFront.ssem-reel-running{
  animation:ssemTapeSpin var(--ssem-reel-speed,1.45s) linear infinite!important;
}
@keyframes ssemTapeSpin{
  from{ transform:rotate(0deg); }
  to{ transform:rotate(360deg); }
}`;
  document.head.appendChild(st);

  // Coordenadas lógicas por bloque. Seguimos en un canvas por estabilidad,
  // pero desde aquí quedan identificados los conceptos que se ajustan.
  window.LB01_BLOCKS = Object.freeze({
    powerSupply: { x:48, y:64, w:265, h:318 },
    ioSwitchPanel: { x:365, y:65, w:238, h:320 },
    williamsCrt: { x:726, y:96, w:262, h:248 },
    relayBanks: { x:1082, y:90, w:235, h:260 },
    programLoader: { x:182, y:724, w:352, h:282 }
  });
  };


  M.program_loader.installFunctionalIndicators = function(){
    const ui=global.SSEMUI;if(!ui||ui.__loaderIndicatorsInstalled)return;
    ui.__loaderIndicatorsInstalled=true;
    const oldReset=ui.reset;
    ui.reset=function(){ if(M.program_loader.pulseReset)M.program_loader.pulseReset(750); return oldReset.apply(this,arguments); };
  };

})(window);
