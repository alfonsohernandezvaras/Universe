// RESPONSABILIDAD DEL ARCHIVO: Escena fotográfica base y alineaciones heredadas aún necesarias; sin CRT2.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM modular HMI
// Permanent module file. Future changes for this block belong here.
(function(global){
  'use strict';
  const M = global.BabySSEMModules = global.BabySSEMModules || {};
  M.main_scene = M.main_scene || {};
  // Consolidated behavior: final_v7_alignment_fix.js
  M.main_scene.installMainSceneBase = function(){
  const $ = id => document.getElementById(id);
  const PWR_LABELS = ['MAIN','LT','HT','CLOCK','CRT','GATES'];
  const PWR_FULL = ['MAIN ISOLATOR','FILAMENT LT 6.3V','RECTIFIER HT','CLOCK SUPPLY','WILLIAMS CRT','CONTROL GATES'];

  // Toolbar definitiva: solo vistas operativas reales. Power Rack desaparece.
  window.buildTabs = function(){
    const n = $('tabs'); if(!n) return;
    const cleanTabs = [['lab','SSEM SIMULATOR'],['memory','WILLIAMS'],['relays','RELAYS'],['io','I/O PANEL']];
    if(typeof mode !== 'undefined' && !cleanTabs.some(t=>t[0]===mode)) mode = 'lab';
    n.innerHTML='';
    cleanTabs.forEach(([k,l])=>{
      const b=document.createElement('button');
      b.textContent=l;
      b.className=(typeof mode !== 'undefined' && mode===k)?'active':'';
      b.onclick=()=>{ mode=k; window.buildTabs(); if(window.log) log('VISTA: '+l); };
      n.appendChild(b);
    });
  };

  function allPower(){return window.SSEM_HW && SSEM_HW.breakers && [0,1,2,3,4,5].every(i=>!!SSEM_HW.breakers[i]);}
  function anyPower(){return window.SSEM_HW && SSEM_HW.breakers && [0,1,2,3,4,5].some(i=>!!SSEM_HW.breakers[i]);}
  window.lbBreaker = function(i){return !!(window.SSEM_HW && SSEM_HW.breakers && SSEM_HW.breakers[i]);};
  window.lbAllPower = allPower;
  window.lbAnyPower = anyPower;

  window.setAllBreakers = function(on){
    window.SSEM_HW = window.SSEM_HW || {};
    SSEM_HW.breakers = [on,on,on,on,on,on];
    if(window.SSEM){
      SSEM.power = !!on;
      SSEM.running = false;
      SSEM.phase = on ? 'READY' : 'COLD';
    }
    if(window.log) log(on?'POWER ON · secuencia completa energizada':'POWER OFF · máquina desenergizada');
    refreshPowerButton();
  };
  window.toggleMasterPower = function(){ setAllBreakers(!allPower()); };
  window.toggleBreaker = function(i){
    window.SSEM_HW = window.SSEM_HW || {}; SSEM_HW.breakers = SSEM_HW.breakers || [false,false,false,false,false,false];
    SSEM_HW.breakers[i] = !SSEM_HW.breakers[i];
    if(window.log) log(PWR_FULL[i]+' → '+(SSEM_HW.breakers[i]?'ON':'OFF'));
    if(window.SSEM){
      SSEM.power = allPower();
      SSEM.running = allPower() ? SSEM.running : false;
      SSEM.phase = allPower() ? 'READY' : (anyPower()?'PARTIAL':'COLD');
    }
    refreshPowerButton();
  };

  function refreshPowerButton(){
    const btn=$('powerBtn') || document.querySelector('.manuals button'); if(!btn) return;
    btn.id='powerBtn'; btn.onclick=window.toggleMasterPower;
    btn.textContent='POWER';
    btn.classList.remove('green','red','powerOn','powerOff');
    btn.classList.add('powerMaster', allPower()?'powerOn':'powerOff');
  }
  window.refreshPowerButton = refreshPowerButton;

  window.renderPowerStack = function(){
    const ps=$('powerStack'); if(!ps) return;
    if(ps.dataset.stable){
      ps.querySelectorAll('button').forEach((b,i)=>{
        const val=lbBreaker(i)?'ON':'OFF';
        if(b.textContent!==val){
          b.textContent=val;b.className='seqBtn '+val.toLowerCase();
          b.nextElementSibling.className='lamp '+(val==='ON'?'on':'');
        }
      });return
    }
    ps.dataset.stable='1';
    ps.innerHTML=PWR_LABELS.map((label,i)=>`<div class="powerRow real"><span>${label}</span><button class="seqBtn ${lbBreaker(i)?'on':'off'}" onclick="toggleBreaker(${i})">${lbBreaker(i)?'ON':'OFF'}</button><i class="lamp ${lbBreaker(i)?'on':''}"></i></div>`).join('');
  };

  const oldUpdate=window.updateUI;
  window.updateUI=function(){
    if(typeof oldUpdate==='function') { try{oldUpdate();}catch(e){} }
    const st=$('sysState'), sb=document.querySelector('.stateBlock');
    if(st) st.textContent = (window.BabySSEMMachine && BabySSEMMachine.operatorState) ? BabySSEMMachine.operatorState() : ((!window.SSEM || !SSEM.power) ? 'COLD' : (SSEM.halted ? 'HALT' : (SSEM.running ? 'RUNNING' : 'READY')));
    if(sb) sb.className='stateBlock '+(allPower()?'on':'');
    renderPowerStack(); refreshPowerButton();
    if(window.SSEM_HW){SSEM_HW.rackHotspots=[]; SSEM_HW.switchHotspots=[];}
  };

  // La imagen se sigue ajustando exacta al frame. Solo el frame principal usa la foto.
  window.labPhotoRect = function(w,h){
    const iw0=(window.LAB_BG&&LAB_BG.naturalWidth)||1470, ih0=(window.LAB_BG&&LAB_BG.naturalHeight)||1070;
    return {x:0,y:0,w:w,h:h,sx:w/iw0,sy:h/ih0,iw:iw0,ih:ih0};
  };
  window.ix=(r,x)=>r.x+x*r.sx; window.iy=(r,y)=>r.y+y*r.sy;
  window.iw=(r,w)=>w*r.sx; window.ih=(r,h)=>h*r.sy;

  // POWER SUPPLY sobre foto: sin switches clicables. Solo texto + LED status por módulo.
  window.drawPowerPhoto = function(g,x,y,w,h){
    g.save();
    g.textBaseline='middle';
    g.font=`bold ${Math.max(8,w*.043)}px Consolas`;
    for(let i=0;i<PWR_FULL.length;i++){
      const on=lbBreaker(i), yy=y+h*(.085+i*.145), rowH=h*.105;
      g.fillStyle=on?'rgba(5,58,30,.34)':'rgba(0,0,0,.22)';
      g.strokeStyle=on?'rgba(78,255,130,.82)':'rgba(255,220,145,.52)';
      g.lineWidth=Math.max(1,w*.004);
      g.beginPath(); g.roundRect(x+w*.055,yy-rowH*.45,w*.78,rowH,4); g.fill(); g.stroke();
      g.fillStyle='rgba(255,238,190,.96)'; g.shadowBlur=4; g.shadowColor='rgba(0,0,0,.95)';
      g.fillText(PWR_FULL[i],x+w*.09,yy);
      const lx=x+w*.91;
      g.shadowBlur=on?16:0; g.shadowColor='#45ff76';
      g.fillStyle=on?'rgba(72,255,120,.96)':'rgba(70,15,10,.34)';
      g.beginPath(); g.arc(lx,yy,Math.max(3,w*.016),0,Math.PI*2); g.fill();
    }
    g.restore(); g.shadowBlur=0;
  };

  // I/O: switches simulados con canvas, más centrados dentro del bloque limpio.
  window.drawIOPhoto = function(g,x,y,w,h){
    g.save();
    const cols=8, rows=4;
    const startX=.145, startY=.155, gapX=.095, gapY=.18;
    for(let i=0;i<32;i++){
      const col=i%cols,row=Math.floor(i/cols);
      const xx=x+w*(startX+col*gapX), yy=y+h*(startY+row*gapY);
      const bit=!!(window.SSEM_HW&&SSEM_HW.io&&SSEM_HW.io[i]);
      const sw=w*.047, sh=h*.112;
      g.fillStyle='rgba(0,0,0,.25)';
      g.strokeStyle=bit?'rgba(100,255,145,.86)':'rgba(155,130,85,.56)';
      g.lineWidth=Math.max(1,w*.005);
      g.shadowBlur=bit?8:0; g.shadowColor='#60ff90';
      g.beginPath(); g.roundRect(xx-sw/2,yy-sh*.45,sw,sh,3); g.fill(); g.stroke();
      g.fillStyle=bit?'rgba(150,255,180,.92)':'rgba(196,182,148,.78)';
      g.beginPath(); g.arc(xx,yy+sh*.28,Math.max(2,w*.010),0,Math.PI*2); g.fill();
      g.strokeStyle=bit?'rgba(120,255,165,.98)':'rgba(220,198,150,.78)';
      g.lineWidth=Math.max(2,w*.006);
      g.beginPath(); g.moveTo(xx,yy+sh*.28); g.lineTo(xx+w*(bit?.030:.005), yy+(bit?-sh*.30:sh*.45)); g.stroke();
      if(row===3){ g.shadowBlur=0; g.fillStyle='rgba(255,230,180,.78)'; g.font=`${Math.max(7,w*.026)}px Consolas`; g.fillText(String(24+col),xx-w*.014,y+h*.955); }
    }
    g.restore(); g.shadowBlur=0;
  };

  // Williams principal: menor ancho/alto y calzado al vidrio, no al marco completo.
  window.drawPhotoAnimationsV4 = function(g,r){
    drawTubeIlluminationV41(g,r);
    drawPowerPhoto(g, ix(r,45), iy(r,76), iw(r,276), ih(r,258));
    drawIOPhoto(g, ix(r,382), iy(r,78), iw(r,270), ih(r,245));
    drawGlassMask(g, ix(r,725), iy(r,88), iw(r,283), ih(r,242), (lbBreaker(4)&&SSEM_HW.machineLoaded)?0.18:0.0);
    // Williams CRT del MAIN omitido aquí: lo dibuja exclusivamente su módulo propietario en js/hmi/.
    // Relay banks are rendered exclusively by hmi/relay_banks.js.
    drawLoaderOverlay(g, ix(r,43), iy(r,698), iw(r,286), ih(r,279));
    // Oscilloscope del MAIN omitido aquí: lo dibuja exclusivamente su módulo propietario en js/hmi/.
    // DESACTIVADO: CRT2 se dibuja exclusivamente en monitor2_crt.js y se posiciona desde screen_calibration.js.
  };
  window.drawPhotoAnimationsV3 = window.drawPhotoAnimationsV4;
  window.drawPhotoAnimations = function(g,w,h){ drawPhotoAnimationsV4(g,labPhotoRect(w,h)); };

  // Relay bank: matriz más pequeña, más a la derecha y centrada en el panel superior.
  window.drawRelayOverlay = function(g,x,y,w,h){
    g.save(); g.beginPath(); g.roundRect(x,y,w,h,8); g.clip();
    const cols=7, rows=7;
    for(let r0=0;r0<rows;r0++) for(let c0=0;c0<cols;c0++){
      const xx=x+w*(.065+c0*.125), yy=y+h*(.09+r0*.118), ww=w*.070, hh=h*.047;
      const active=lbBreaker(5)&&SSEM_HW.machineLoaded&&((r0*5+c0+Math.floor(t*8)+SSEM.cycles)%9===0 || (SSEM.phase==='EXECUTE'&&((r0+c0)%6===0)));
      g.fillStyle=active?'rgba(255,215,95,.72)':'rgba(0,0,0,.03)';
      g.strokeStyle=active?'rgba(255,230,130,.96)':'rgba(150,115,70,.26)';
      g.lineWidth=1.1; g.shadowBlur=active?11:0; g.shadowColor='#ffd565';
      g.beginPath(); g.roundRect(xx,yy,ww,hh,2.5); g.fill(); g.stroke();
      if(active){ g.fillStyle='rgba(255,245,170,.32)'; g.fillRect(xx+ww*.18,yy+hh*.12,ww*.62,hh*.18); }
    }
    g.restore(); g.shadowBlur=0;
  };

  // Osciloscopio reducido dentro del vidrio.
  const oldScopeOverlay = window.drawScopeOverlay;
  window.drawScopeOverlay = function(g,x,y,w,h){
    g.save();
    g.beginPath(); g.roundRect(x,y,w,h,12); g.clip();
    g.fillStyle='rgba(0,20,10,.28)'; g.fillRect(x,y,w,h);
    g.strokeStyle='rgba(35,255,120,.20)'; g.lineWidth=1;
    for(let i=1;i<6;i++){ g.beginPath(); g.moveTo(x+i*w/6,y); g.lineTo(x+i*w/6,y+h); g.stroke(); }
    for(let i=1;i<4;i++){ g.beginPath(); g.moveTo(x,y+i*h/4); g.lineTo(x+w,y+i*h/4); g.stroke(); }
    g.save(); g.globalCompositeOperation='lighter'; g.strokeStyle='rgba(70,255,130,.95)'; g.lineWidth=Math.max(2,w*.010); g.shadowBlur=10; g.shadowColor='#48ff88';
    g.beginPath();
    for(let px=0;px<w;px++){
      const yy=y+h*.52+Math.sin(px*.035+t*3.2)*h*.26 + (SSEM.running?Math.sin(px*.18+t*9)*h*.025:0);
      if(px===0) g.moveTo(x+px,yy); else g.lineTo(x+px,yy);
    }
    g.stroke(); g.restore(); g.restore();
  };

  // Monitor 2: SIEMPRE muestra el decoder/inverse CRT, nunca duplica Williams.
  window.drawMonitor2Photo = function(){
    // LEGACY DESACTIVADO: el canvas DOM de monitor2_crt.js es el único propietario del CRT2.
  };

  // Carrete: plano, más a la izquierda y cuadrado real.
  window.drawLoaderOverlay = function(g,x,y,w,h){
    g.save();
    for(let i=0;i<21;i++){
      const xx=x+w*(.13+(i%7)*.125), yy=y+h*(.15+Math.floor(i/7)*.105);
      const active=lbBreaker(0)&&((i+Math.floor(t*9)+SSEM.cycles)%7===0 || (SSEM.running&&i%6===0));
      g.fillStyle=active?'rgba(255,76,52,.95)':'rgba(40,7,4,.18)'; g.shadowBlur=active?12:0; g.shadowColor='#ff4b34';
      g.beginPath(); g.arc(xx,yy,Math.max(2,w*.008),0,Math.PI*2); g.fill();
    }
    const cx=x+w*.258, cy=y+h*.655, size=Math.min(w,h)*.43;
    g.translate(cx,cy); g.rotate((SSEM.running?4.8:(lbBreaker(0)?.7:0))*t);
    g.globalAlpha=.98;
    if(window.REEL_IMG && REEL_IMG.complete && REEL_IMG.naturalWidth) g.drawImage(REEL_IMG,-size/2,-size/2,size,size);
    else { g.strokeStyle='rgba(240,210,160,.95)'; g.lineWidth=3; g.beginPath(); g.arc(0,0,size*.45,0,Math.PI*2); g.stroke(); }
    g.restore(); g.shadowBlur=0; g.globalAlpha=1;
  };

  // Iluminación interna calibrada de tubos.
  // Los centros vienen de tube_coordinates.js y nunca se mezclan con el halo/reflejo exterior.
  window.drawTubeIlluminationV41 = function(g,r){
    const cfg=window.SSEM_TUBE_COORDINATES;
    if(!cfg) return;

    g.save();
    g.globalCompositeOperation='lighter';

    function internalGlow(item,col,level,phase){
      // Slow, non-repeating filament breathing. The centre remains fixed.
      const slow=0.5+0.5*Math.sin(t*2.35+phase);
      const shimmer=0.5+0.5*Math.sin(t*5.1+phase*1.73);
      const pulse=0.72+0.21*slow+0.07*shimmer;
      const X=ix(r,item.x), Y=iy(r,item.y);
      const RX=iw(r,item.innerRadiusX), RY=ih(r,item.innerRadiusY);
      const alpha=Math.min(1,item.innerIntensity*level*pulse);
      const radius=Math.max(RX,RY);

      // Glass/chassis reflection, deliberately softer than the inner filament.
      if(item.outerRadiusX && item.outerRadiusY && item.outerIntensity){
        const ORX=iw(r,item.outerRadiusX), ORY=ih(r,item.outerRadiusY);
        const outerAlpha=Math.min(.42,item.outerIntensity*level*(.82+.18*slow));
        const outerRadius=Math.max(ORX,ORY);
        const halo=g.createRadialGradient(X,Y,Math.max(1,radius*.55),X,Y,outerRadius);
        halo.addColorStop(0,`rgba(${col},${outerAlpha})`);
        halo.addColorStop(.46,`rgba(${col},${outerAlpha*.42})`);
        halo.addColorStop(1,`rgba(${col},0)`);
        g.fillStyle=halo;
        g.beginPath();
        g.ellipse(X,Y,ORX,ORY,0,0,Math.PI*2);
        g.fill();
      }

      const grd=g.createRadialGradient(X,Y,0.6,X,Y,radius);
      grd.addColorStop(0,`rgba(${col},${Math.min(1,alpha*1.12)})`);
      grd.addColorStop(.28,`rgba(${col},${alpha*.88})`);
      grd.addColorStop(.68,`rgba(${col},${alpha*.30})`);
      grd.addColorStop(1,`rgba(${col},0)`);
      g.fillStyle=grd;
      g.beginPath();
      g.ellipse(X,Y,RX,RY,0,0,Math.PI*2);
      g.fill();
    }

    // Microdescarga de plasma dentro de cada tubo.
    // Nace en la coordenada calibrada y se desarrolla SOLO hacia abajo:
    // hasta 10 px verticales y hasta +/-4 px laterales al llegar al extremo.
    function tubePlasma(item,fallbackColor,level,phase){
      const p=item.plasma||{};
      if(p.enabled===false) return;

      const X=ix(r,item.x), Y=iy(r,item.y);
      const color=p.color||fallbackColor||'255,172,78';
      const lines=Math.max(0,Math.round(Number(p.lines??2)));
      const maxDown=ih(r,Math.max(0,Number(p.length??10)));
      const maxSide=iw(r,Math.max(0,Number(p.side??4)));
      const segments=Math.max(2,Math.round(Number(p.segments??5)));
      const speed=Math.max(.01,Number(p.speed??1));
      const minWidth=Math.max(.1,Number(p.lineWidthMin??.55));
      const maxWidth=Math.max(minWidth,Number(p.lineWidthMax??1.05));
      const plasmaIntensity=Math.max(0,Number(p.intensity??.32));
      const blur=Math.max(0,Number(p.blur??3.2));
      const originRadius=Math.max(0,Number(p.originRadius??1.15));
      if(lines===0 || maxDown<=0 || plasmaIntensity<=0) return;

      const breathe=.76+.24*(.5+.5*Math.sin(t*3.1*speed+phase*1.37));
      const alpha=Math.min(.98,plasmaIntensity*level*breathe);

      g.save();
      g.globalCompositeOperation='lighter';
      g.lineCap='round';
      g.lineJoin='round';
      g.shadowColor=`rgb(${color})`;
      g.shadowBlur=Math.max(0,iw(r,blur));

      for(let branch=0;branch<lines;branch++){
        const branchRatio=lines<=1?0:branch/(lines-1);
        const branchScale=1-branchRatio*.38;
        const lengthPulse=.86+.14*(.5+.5*Math.sin(t*(1.55+branch*.19)*speed+phase+branch*.73));
        const lengthFactor=branchScale*lengthPulse;
        const branchPhase=phase+branch*1.618;

        g.beginPath();
        g.moveTo(X,Y);
        for(let i=1;i<=segments;i++){
          const q=i/segments;
          const down=maxDown*q*lengthFactor;
          const lateralLimit=maxSide*q;
          const wobble=Math.sin(t*(2.2+branch*.31)*speed+branchPhase+i*1.41)*.62
                     +Math.sin(t*(4.4+branch*.23)*speed+branchPhase*.71+i*.77)*.38;
          const bias=Math.sin(t*(1.8+branch*.17)*speed+branchPhase*2.11)*.34;
          const lateral=Math.max(-1,Math.min(1,wobble+bias));
          g.lineTo(X+lateralLimit*lateral,Y+down);
        }

        const width=maxWidth-(maxWidth-minWidth)*branchRatio;
        const branchAlpha=alpha*(1-branchRatio*.52);
        g.strokeStyle=`rgba(${color},${branchAlpha})`;
        g.lineWidth=Math.max(.1,iw(r,width));
        g.stroke();
      }

      if(originRadius>0){
        g.shadowBlur=Math.max(0,iw(r,blur*1.2));
        g.fillStyle=`rgba(255,235,180,${Math.min(.92,alpha*1.35)})`;
        g.beginPath();
        g.arc(X,Y,Math.max(.2,iw(r,originRadius)),0,Math.PI*2);
        g.fill();
      }
      g.restore();
    }

    function statusLed(item,on,phase){
      const X=ix(r,item.x), Y=iy(r,item.y), R=Math.max(2,iw(r,item.radius));
      const rgb=item.color==='green'?'72,255,118':'255,58,42';
      const pulse=on?(0.88+0.12*(0.5+0.5*Math.sin(t*3.2+phase))):0;

      // Reflection around the lens.
      if(on){
        const halo=g.createRadialGradient(X,Y,R*.6,X,Y,R*4.2);
        halo.addColorStop(0,`rgba(${rgb},${.32*pulse})`);
        halo.addColorStop(.38,`rgba(${rgb},${.15*pulse})`);
        halo.addColorStop(1,`rgba(${rgb},0)`);
        g.fillStyle=halo;
        g.beginPath(); g.arc(X,Y,R*4.2,0,Math.PI*2); g.fill();
      }

      g.shadowBlur=on?R*3.5:0;
      g.shadowColor=`rgb(${rgb})`;
      g.fillStyle=on?`rgba(${rgb},${.96*pulse})`:'rgba(28,9,8,.48)';
      g.beginPath(); g.arc(X,Y,R,0,Math.PI*2); g.fill();
      g.shadowBlur=0;
      g.strokeStyle=on?`rgba(255,255,230,.72)`:'rgba(95,75,68,.55)';
      g.lineWidth=Math.max(.6,R*.28);
      g.beginPath(); g.arc(X,Y,R,0,Math.PI*2); g.stroke();
    }

    const warm='255,172,78';
    const amber='255,205,92';
    const loaded=!!(window.SSEM_HW&&SSEM_HW.machineLoaded);
    const running=!!(window.SSEM&&SSEM.running);

    cfg.tubes.forEach((tube,index)=>{
      const id=tube.id;
      let enabled=false, level=0.0, color=warm;

      if(id<=6){ enabled=lbBreaker(1); level=.86; }
      else if(id<=14){ enabled=lbBreaker(2); level=loaded?.92:.62; }
      else if(id<=24){ enabled=lbBreaker(5); level=running?1.0:(loaded?.72:.48); color=amber; }
      else { enabled=lbBreaker(3)||lbBreaker(4); level=running?.95:(loaded?.68:.42); color=amber; }

      if(enabled){
        internalGlow(tube,color,level,index*.47);
        tubePlasma(tube,color,level,index*.47);
      }
    });

    // Los gauges analógicos ya no se renderizan en main_scene.js.
    // Su único propietario es el módulo dedicado de Power Supply, evitando agujas duplicadas.

    // Red LEDs follow POWER. Green LEDs follow RUN/PAUSE (lit only while running).
    (cfg.statusLeds||[]).forEach((led,index)=>{
      const on=led.role==='power' ? !!(window.SSEM&&SSEM.power) : !!(window.SSEM&&SSEM.running);
      statusLed(led,on,index*.8);
    });

    g.restore();
    g.globalCompositeOperation='source-over';
  };

  // LAB no cambia de pestaña ni apaga nada por click sobre la foto.
  const sc=$('scene');
  if(sc){
    sc.style.cursor='default';
    sc.addEventListener('click', function(e){
      if(mode==='lab'){
        if(window.SSEM_HW){ SSEM_HW.rackHotspots=[]; SSEM_HW.switchHotspots=[]; }
      }
    }, true);
  }

  // Reaplica toolbar y botón después de inicializadores antiguos.
  function bootFix(){ buildTabs(); refreshPowerButton(); renderPowerStack(); if(window.SSEM_HW){SSEM_HW.rackHotspots=[];SSEM_HW.switchHotspots=[];} }
  setTimeout(bootFix,50); setTimeout(bootFix,400); setTimeout(bootFix,1200);
  };

  // Consolidated behavior: final_v11_first_row_alignment.js
  M.main_scene.installPanelAlignment = function(){
  const $ = id => document.getElementById(id);
  const PWR_FULL = ['MAIN ISOLATOR','FILAMENT LT 6.3V','RECTIFIER HT','CLOCK SUPPLY','WILLIAMS CRT','CONTROL GATES'];

  function onBreaker(i){ return !!(window.lbBreaker && lbBreaker(i)); }
  function allOn(){ return !!(window.lbAllPower ? lbAllPower() : (window.SSEM_HW&&SSEM_HW.breakers&&SSEM_HW.breakers.every(Boolean))); }

  // Refuerzo: toolbar operativa real, sin Power Rack aunque scripts anteriores la reconstruyan.
  window.buildTabs = function(){
    const n = $('tabs'); if(!n) return;
    const cleanTabs = [['lab','SSEM SIMULATOR'],['memory','WILLIAMS'],['relays','RELAYS'],['io','I/O PANEL']];
    if(typeof mode !== 'undefined' && !cleanTabs.some(t=>t[0]===mode)) mode='lab';
    n.innerHTML='';
    cleanTabs.forEach(([k,l])=>{
      const b=document.createElement('button');
      b.textContent=l;
      b.className=(typeof mode !== 'undefined' && mode===k)?'active':'';
      b.onclick=()=>{ mode=k; window.buildTabs(); if(window.log) log('VISTA: '+l); };
      n.appendChild(b);
    });
  };

  // Power Supply de la foto: SOLO INDICADOR. OFF sin iluminación, ON completamente iluminado.
  window.drawPowerPhoto = function(g,x,y,w,h){
    g.save();
    g.textBaseline='middle';
    g.font=`bold ${Math.max(8,w*.040)}px Consolas`;
    for(let i=0;i<PWR_FULL.length;i++){
      const on=onBreaker(i);
      const yy=y+h*(.085+i*.145);
      const rowH=h*.105;
      g.shadowBlur=0;
      g.fillStyle=on?'rgba(0,76,36,.45)':'rgba(0,0,0,.04)';
      g.strokeStyle=on?'rgba(60,255,115,.95)':'rgba(90,75,50,.20)';
      g.lineWidth=Math.max(1,w*.004);
      g.beginPath(); g.roundRect(x+w*.055,yy-rowH*.50,w*.78,rowH,4); g.fill(); g.stroke();
      if(on){
        g.save();
        g.globalCompositeOperation='lighter';
        g.shadowBlur=18; g.shadowColor='#3dff76';
        g.strokeStyle='rgba(75,255,128,.35)';
        g.lineWidth=Math.max(2,w*.010);
        g.beginPath(); g.roundRect(x+w*.055,yy-rowH*.50,w*.78,rowH,4); g.stroke();
        g.restore();
      }
      g.fillStyle=on?'rgba(255,244,190,.98)':'rgba(255,235,185,.75)';
      g.shadowBlur=on?8:0; g.shadowColor=on?'rgba(60,255,120,.70)':'transparent';
      g.fillText(PWR_FULL[i],x+w*.09,yy);
      const lx=x+w*.91;
      g.shadowBlur=on?18:0; g.shadowColor='#45ff76';
      g.fillStyle=on?'rgba(72,255,120,.98)':'rgba(45,10,8,.18)';
      g.beginPath(); g.arc(lx,yy,Math.max(3,w*.016),0,Math.PI*2); g.fill();
    }
    g.restore(); g.shadowBlur=0;
  };

  // I/O limpio: switches dibujados por canvas, más centrados dentro del bloque.
  window.drawIOPhoto = function(g,x,y,w,h){
    g.save();
    const cols=8, rows=4;
    const startX=.18, startY=.155, gapX=.088, gapY=.180;
    for(let i=0;i<32;i++){
      const col=i%cols,row=Math.floor(i/cols);
      const xx=x+w*(startX+col*gapX), yy=y+h*(startY+row*gapY);
      const bit=!!(window.SSEM_HW&&SSEM_HW.io&&SSEM_HW.io[i]);
      const sw=w*.047, sh=h*.112;
      g.fillStyle='rgba(0,0,0,.14)';
      g.strokeStyle=bit?'rgba(95,255,150,.90)':'rgba(165,135,84,.60)';
      g.lineWidth=Math.max(1,w*.005);
      g.shadowBlur=bit?8:0; g.shadowColor='#60ff90';
      g.beginPath(); g.roundRect(xx-sw/2,yy-sh*.45,sw,sh,3); g.fill(); g.stroke();
      g.fillStyle=bit?'rgba(150,255,180,.94)':'rgba(205,190,150,.82)';
      g.beginPath(); g.arc(xx,yy+sh*.28,Math.max(2,w*.010),0,Math.PI*2); g.fill();
      g.strokeStyle=bit?'rgba(120,255,165,.98)':'rgba(220,198,150,.82)';
      g.lineWidth=Math.max(2,w*.006);
      g.beginPath();
      g.moveTo(xx,yy+sh*.28);
      g.lineTo(xx+w*(bit?.030:.005), yy+(bit?-sh*.30:sh*.45));
      g.stroke();
      if(row===3){
        g.shadowBlur=0; g.fillStyle='rgba(255,230,180,.82)';
        g.font=`${Math.max(7,w*.026)}px Consolas`;
        g.fillText(String(24+col),xx-w*.014,y+h*.955);
      }
    }
    g.restore(); g.shadowBlur=0;
  };

  // Recompone la escena con la primera fila calibrada.
  window.drawPhotoAnimationsV11 = function(g,r){
    if(typeof drawTubeIlluminationV41 === 'function') drawTubeIlluminationV41(g,r);
    // Primera fila
    drawPowerPhoto(g, ix(r,45), iy(r,76), iw(r,276), ih(r,258));
    drawIOPhoto(g, ix(r,382), iy(r,78), iw(r,270), ih(r,245));
    // Williams: más ancho/alto y levemente a la derecha para aprovechar el vidrio.
    if(typeof drawGlassMask === 'function') drawGlassMask(g, ix(r,726), iy(r,96), iw(r,262), ih(r,248), (onBreaker(4)||allOn())?0.19:0.035);
    // Williams CRT del MAIN omitido aquí: lo dibuja exclusivamente su módulo propietario en js/hmi/.
    // Resto se mantiene para no romper lo ya cuadrado.
    // Relay banks are rendered exclusively by hmi/relay_banks.js.
    drawLoaderOverlay(g, ix(r,43), iy(r,698), iw(r,286), ih(r,279));
    // Oscilloscope del MAIN omitido aquí: lo dibuja exclusivamente su módulo propietario en js/hmi/.
    // DESACTIVADO: CRT2 se dibuja exclusivamente en monitor2_crt.js y se posiciona desde screen_calibration.js.
  };
  window.drawPhotoAnimationsV4 = window.drawPhotoAnimationsV11;
  window.drawPhotoAnimationsV3 = window.drawPhotoAnimationsV11;
  window.drawPhotoAnimations = function(g,w,h){
    const r = (typeof labPhotoRect === 'function') ? labPhotoRect(w,h) : {x:0,y:0,w,h,sx:w/1470,sy:h/1070};
    drawPhotoAnimationsV11(g,r);
  };

  // Sin clicks en la primera fila de la foto; solo panel izquierdo cambia estado.
  function blockPhotoClicks(){
    const sc=$('scene'); if(!sc || sc.__lbV11Block) return;
    sc.__lbV11Block=true;
    sc.addEventListener('click',function(ev){
      if(typeof mode !== 'undefined' && mode==='lab'){
        if(window.SSEM_HW){ SSEM_HW.rackHotspots=[]; SSEM_HW.switchHotspots=[]; }
        ev.stopImmediatePropagation();
      }
    },true);
  }

  function boot(){
    if(window.buildTabs) buildTabs();
    blockPhotoClicks();
    const btn=$('powerBtn');
    if(btn){ btn.textContent='POWER'; btn.classList.toggle('powerOn', allOn()); btn.classList.toggle('powerOff', !allOn()); }
  }
  setTimeout(boot,0); setTimeout(boot,250); setTimeout(boot,900); setInterval(boot,1800);
  };

  // Consolidated behavior: final_v13_block_alignment.js
  M.main_scene.installBlockAlignment = function(){
  function onBreaker(i){ return !!(window.lbBreaker && lbBreaker(i)); }
  function allOn(){ return !!(window.lbAllPower ? lbAllPower() : (window.SSEM_HW&&SSEM_HW.breakers&&SSEM_HW.breakers.every(Boolean))); }
  const IX = (r,x)=> (typeof ix==='function'?ix(r,x):r.x+x*r.sx);
  const IY = (r,y)=> (typeof iy==='function'?iy(r,y):r.y+y*r.sy);
  const IW = (r,v)=> (typeof iw==='function'?iw(r,v):v*r.sx);
  const IH = (r,v)=> (typeof ih==='function'?ih(r,v):v*r.sy);

  // Ajustes en coordenadas de la foto original. Se escalan solos con labPhotoRect.
  const IO_SHIFT_X = 34;       // aprox. 1 cm a la derecha
  const CRT_GRID_SHIFT_X = -18; // aprox. 0.5 cm a la izquierda
  const RELAY_SHIFT_X = 34;    // aprox. 1 cm a la derecha

  // El carrete NO se redibuja como imagen nueva. Solo se asegura eje/posición DOM.
  const st=document.createElement('style');
  st.textContent='#tapeReelFront{margin-left:2px!important; transform-origin:50% 50%!important; will-change:transform!important;}';
  document.head.appendChild(st);

  function drawIOPhotoV13(g,x,y,w,h){
    g.save();
    const cols=8, rows=4;

    // Mantiene el set completo dentro del cuadro limpio, pero corrido como bloque.
    const usableX=x+w*.115;
    const usableY=y+h*.145;
    const usableW=w*.770;
    const usableH=h*.650;
    const gapX=usableW/(cols-1);
    const gapY=usableH/(rows-1);
    const sw=w*.052;
    const sh=h*.123;
    const bitOn = i => !!(window.SSEM_HW && SSEM_HW.io && SSEM_HW.io[i]);

    for(let i=0;i<32;i++){
      const col=i%cols, row=Math.floor(i/cols);
      const xx=usableX + col*gapX;
      const yy=usableY + row*gapY;
      const bit=bitOn(i);
      g.shadowBlur=bit?10:0;
      g.shadowColor='#60ff90';
      g.fillStyle='rgba(0,0,0,.16)';
      g.strokeStyle=bit?'rgba(95,255,150,.95)':'rgba(170,140,88,.78)';
      g.lineWidth=Math.max(1,w*.0055);
      g.beginPath();
      g.roundRect(xx-sw/2, yy-sh*.50, sw, sh, 3);
      g.fill();
      g.stroke();

      const pivotY=yy+sh*.29;
      const tipX=xx+w*(bit?.027:.004);
      const tipY=yy+(bit?-sh*.31:sh*.42);
      g.fillStyle=bit?'rgba(145,255,178,.96)':'rgba(215,196,148,.90)';
      g.beginPath();
      g.arc(xx,pivotY,Math.max(2,w*.011),0,Math.PI*2);
      g.fill();
      g.strokeStyle=bit?'rgba(120,255,165,.98)':'rgba(226,205,154,.86)';
      g.lineWidth=Math.max(2,w*.0065);
      g.beginPath();
      g.moveTo(xx,pivotY);
      g.lineTo(tipX,tipY);
      g.stroke();

      g.shadowBlur=0;
      g.fillStyle='rgba(255,230,180,.88)';
      g.textAlign='center';
      g.textBaseline='top';
      g.font=`${Math.max(7,w*.025)}px Consolas`;
      g.fillText(String(i).padStart(2,'0'), xx, yy + sh*.63);
    }
    g.restore();
  }
  window.drawIOPhotoV13 = drawIOPhotoV13;

  function drawPhotoAnimationsV13(g,r){
    if(typeof drawTubeIlluminationV41 === 'function') drawTubeIlluminationV41(g,r);

    if(typeof window.drawPowerPhoto === 'function')
      window.drawPowerPhoto(g, IX(r,48), IY(r,64), IW(r,265), IH(r,318));

    // Foto 1: set de switches como bloque aprox. 1 cm a la derecha.
    drawIOPhotoV13(g, IX(r,365 + IO_SHIFT_X), IY(r,65), IW(r,238), IH(r,320));

    // Foto 2: la pantalla queda donde estaba; solo se corre la grilla/overlay a la izquierda.
    if(typeof drawGlassMask === 'function')
      drawGlassMask(g, IX(r,726), IY(r,96), IW(r,262), IH(r,248), (onBreaker(4)||allOn())?0.19:0.035);
    // Williams CRT del MAIN omitido aquí: lo dibuja exclusivamente su módulo propietario en js/hmi/.

    // Foto 3: Relay Banks como bloque aprox. 1 cm a la derecha.
    if(typeof drawRelayOverlay === 'function')
      drawRelayOverlay(g, IX(r,1082 + RELAY_SHIFT_X), IY(r,90), IW(r,235), IH(r,260));

    if(typeof drawLoaderOverlay === 'function') drawLoaderOverlay(g, IX(r,182), IY(r,724), IW(r,352), IH(r,282));
    // Oscilloscope del MAIN omitido aquí: lo dibuja exclusivamente su módulo propietario en js/hmi/.
    // DESACTIVADO: CRT2 se dibuja exclusivamente en monitor2_crt.js y se posiciona desde screen_calibration.js.
  }

  window.drawPhotoAnimationsV13 = drawPhotoAnimationsV13;
  window.drawPhotoAnimationsV12 = drawPhotoAnimationsV13;
  window.drawPhotoAnimationsV11 = drawPhotoAnimationsV13;
  window.drawPhotoAnimationsV4 = drawPhotoAnimationsV13;
  window.drawPhotoAnimationsV3 = drawPhotoAnimationsV13;
  window.drawPhotoAnimations = function(g,w,h){
    const r = (typeof labPhotoRect === 'function') ? labPhotoRect(w,h) : {x:0,y:0,w,h,sx:w/1470,sy:h/1070};
    drawPhotoAnimationsV13(g,r);
  };
  };

  // Consolidated behavior: final_v14_fine_alignment.js
  M.main_scene.installFineAlignment = function(){
  function onBreaker(i){ return !!(window.lbBreaker && lbBreaker(i)); }
  function allOn(){ return !!(window.lbAllPower ? lbAllPower() : (window.SSEM_HW&&SSEM_HW.breakers&&SSEM_HW.breakers.every(Boolean))); }
  const IX = (r,x)=> (typeof ix==='function'?ix(r,x):r.x+x*r.sx);
  const IY = (r,y)=> (typeof iy==='function'?iy(r,y):r.y+y*r.sy);
  const IW = (r,v)=> (typeof iw==='function'?iw(r,v):v*r.sx);
  const IH = (r,v)=> (typeof ih==='function'?ih(r,v):v*r.sy);

  // Base usada en esta foto: 1 cm aprox = 34 unidades foto.
  const IO_SHIFT_X = 17;             // V13 era +34; vuelve 0.5 cm a la izquierda.
  const RELAY_SHIFT_X = 17;          // V13 era +34; vuelve 0.5 cm a la izquierda.
  const CRT_GRID_SHIFT_X = -27;      // grilla: 0.25 cm más a la izquierda que V13.
  const CRT_SCAN_SHIFT_X = -9;       // barra: 0.25 cm a la derecha respecto V13.

  // Ajuste fino del carrete DOM. Se mantiene rotación 2D pura: rotate(), sin skew/3D.
  const st=document.createElement('style');
  st.textContent='#tapeReelFront{margin-left:6px!important;margin-top:-4px!important;transform-origin:50% 50%!important;will-change:transform!important;}';
  document.head.appendChild(st);

  function drawIOPhotoV14(g,x,y,w,h){
    g.save();
    const cols=8, rows=4;
    const usableX=x+w*.115;
    const usableY=y+h*.145;
    const usableW=w*.770;
    const usableH=h*.650;
    const gapX=usableW/(cols-1);
    const gapY=usableH/(rows-1);
    const sw=w*.052;
    const sh=h*.123;
    const bitOn = i => !!(window.SSEM_HW && SSEM_HW.io && SSEM_HW.io[i]);

    for(let i=0;i<32;i++){
      const col=i%cols, row=Math.floor(i/cols);
      const xx=usableX + col*gapX;
      const yy=usableY + row*gapY;
      const bit=bitOn(i);
      g.shadowBlur=bit?10:0;
      g.shadowColor='#60ff90';
      g.fillStyle='rgba(0,0,0,.16)';
      g.strokeStyle=bit?'rgba(95,255,150,.95)':'rgba(170,140,88,.78)';
      g.lineWidth=Math.max(1,w*.0055);
      g.beginPath();
      g.roundRect(xx-sw/2, yy-sh*.50, sw, sh, 3);
      g.fill();
      g.stroke();

      const pivotY=yy+sh*.29;
      const tipX=xx+w*(bit?.027:.004);
      const tipY=yy+(bit?-sh*.31:sh*.42);
      g.fillStyle=bit?'rgba(145,255,178,.96)':'rgba(215,196,148,.90)';
      g.beginPath();
      g.arc(xx,pivotY,Math.max(2,w*.011),0,Math.PI*2);
      g.fill();
      g.strokeStyle=bit?'rgba(120,255,165,.98)':'rgba(226,205,154,.86)';
      g.lineWidth=Math.max(2,w*.0065);
      g.beginPath();
      g.moveTo(xx,pivotY);
      g.lineTo(tipX,tipY);
      g.stroke();

      g.shadowBlur=0;
      g.fillStyle='rgba(255,230,180,.88)';
      g.textAlign='center';
      g.textBaseline='top';
      g.font=`${Math.max(7,w*.025)}px Consolas`;
      g.fillText(String(i).padStart(2,'0'), xx, yy + sh*.63);
    }
    g.restore();
  }
  window.drawIOPhotoV14 = drawIOPhotoV14;

  function drawWilliamsOverlayFine(g, gridX, scanX, y, w, h){
    const powered = (onBreaker(4)||allOn());
    if(!powered) return;
    g.save();
    g.beginPath();
    g.roundRect(gridX,y,w,h,18);
    g.clip();
    const cw=w/32, ch=h/32;
    g.globalCompositeOperation='lighter';

    // Memoria / grilla queda con su propio corrimiento.
    for(let r0=0;r0<32;r0++)for(let b=0;b<32;b++){
      const bit=(window.SSEM && SSEM.mem ? ((SSEM.mem[r0]>>>b)&1) : 0);
      if(bit || Math.random()<.002){
        const a=bit?(.40+.25*Math.sin((window.t||0)*7+r0+b)):.05;
        g.fillStyle=`rgba(85,255,145,${a})`;
        g.shadowBlur=bit?7:2;
        g.shadowColor='#6dff9a';
        g.fillRect(gridX+b*cw+cw*.25,y+r0*ch+ch*.25,Math.max(1,cw*.55),Math.max(1,ch*.55));
      }
    }

    // Líneas principales de referencia de la grilla, separadas de la barra de barrido.
    g.shadowBlur=0;
    g.strokeStyle='rgba(70,255,145,.20)';
    g.lineWidth=Math.max(1,w*.003);
    for(let c=4;c<=28;c+=4){
      const xx=gridX+c*cw;
      g.beginPath();g.moveTo(xx,y+8);g.lineTo(xx,y+h-8);g.stroke();
    }
    for(let rr=4;rr<=28;rr+=4){
      const yy=y+rr*ch;
      g.beginPath();g.moveTo(gridX+8,yy);g.lineTo(gridX+w-8,yy);g.stroke();
    }

    // Barra de barrido independiente: 0.25 cm a la derecha.
    g.beginPath();
    g.rect(scanX,y,w,h);
    g.clip();
    g.globalCompositeOperation='source-over';
    g.strokeStyle='rgba(90,255,160,.34)';
    g.lineWidth=Math.max(1,w*.004);
    const sy=y+(((window.t||0)*28)%h);
    g.beginPath();
    g.moveTo(scanX+8,sy);
    g.lineTo(scanX+w-8,sy);
    g.stroke();
    g.restore();
  }

  function drawPowerPhotoV14(g,x,y,w,h){
    g.save();
    const labels=['MAIN ISOLATOR','FILAMENT LT 6.3V','RECTIFIER HT','CLOCK SUPPLY','WILLIAMS CRT','CONTROL GATES'];
    g.font=`bold ${Math.max(8,w*.043)}px Consolas`;
    g.textBaseline='middle';
    for(let i=0;i<labels.length;i++){
      const on=onBreaker(i);
      const yy=y+h*(.185+i*.145); // objetos internos 10% más abajo.
      const rowH=h*.105;
      g.fillStyle=on?'rgba(6,50,27,.42)':'rgba(0,0,0,.26)';
      g.strokeStyle=on?'rgba(105,255,145,.98)':'rgba(255,220,145,.55)';
      g.lineWidth=Math.max(1,w*.004);
      g.beginPath();g.roundRect(x+w*.055,yy-rowH*.45,w*.78,rowH,4);g.fill();g.stroke();
      g.fillStyle='rgba(255,238,190,.96)';
      g.shadowBlur=4;g.shadowColor='rgba(0,0,0,.9)';
      g.fillText(labels[i],x+w*.09,yy);
      const lx=x+w*.91;
      g.fillStyle=on?'rgba(72,255,120,.96)':'rgba(55,14,10,.40)';
      g.shadowBlur=on?12:0;g.shadowColor='#45ff76';
      g.beginPath();g.arc(lx,yy,Math.max(3,w*.016),0,7);g.fill();
    }
    g.restore();
    g.shadowBlur=0;
  }

  function drawPhotoAnimationsV14(g,r){
    if(typeof drawTubeIlluminationV41 === 'function') drawTubeIlluminationV41(g,r);

    // Foto 4: power supply baja los objetos internos 10%.
    drawPowerPhotoV14(g, IX(r,48), IY(r,64), IW(r,265), IH(r,318));

    // Foto 2: I/O vuelve medio cm a la izquierda respecto V13.
    drawIOPhotoV14(g, IX(r,365 + IO_SHIFT_X), IY(r,65), IW(r,238), IH(r,320));

    // Foto 1: máscara queda fija; grilla y barra se corrigen por separado.
    if(typeof drawGlassMask === 'function')
      drawGlassMask(g, IX(r,726), IY(r,96), IW(r,262), IH(r,248), (onBreaker(4)||allOn())?0.19:0.035);
    drawWilliamsOverlayFine(
      g,
      IX(r,726 + CRT_GRID_SHIFT_X),
      IX(r,726 + CRT_SCAN_SHIFT_X),
      IY(r,96),
      IW(r,262),
      IH(r,248)
    );

    // Foto 3: relay banks vuelve medio cm a la izquierda respecto V13.
    if(typeof drawRelayOverlay === 'function')
      drawRelayOverlay(g, IX(r,1082 + RELAY_SHIFT_X), IY(r,90), IW(r,235), IH(r,260));

    if(typeof drawLoaderOverlay === 'function') drawLoaderOverlay(g, IX(r,182), IY(r,724), IW(r,352), IH(r,282));
    // Oscilloscope del MAIN omitido aquí: lo dibuja exclusivamente su módulo propietario en js/hmi/.
    // DESACTIVADO: CRT2 se dibuja exclusivamente en monitor2_crt.js y se posiciona desde screen_calibration.js.
  }

  window.drawPhotoAnimationsV14 = drawPhotoAnimationsV14;
  window.drawPhotoAnimationsV13 = drawPhotoAnimationsV14;
  window.drawPhotoAnimationsV12 = drawPhotoAnimationsV14;
  window.drawPhotoAnimationsV11 = drawPhotoAnimationsV14;
  window.drawPhotoAnimationsV4 = drawPhotoAnimationsV14;
  window.drawPhotoAnimationsV3 = drawPhotoAnimationsV14;
  window.drawPhotoAnimations = function(g,w,h){
    const r = (typeof labPhotoRect === 'function') ? labPhotoRect(w,h) : {x:0,y:0,w,h,sx:w/1470,sy:h/1070};
    drawPhotoAnimationsV14(g,r);
  };
  };

  // Consolidated behavior: final_v15_precision_alignment.js
  M.main_scene.installPrecisionAlignment = function(){
  function onBreaker(i){ return !!(window.lbBreaker && lbBreaker(i)); }
  function allOn(){ return !!(window.lbAllPower ? lbAllPower() : (window.SSEM_HW&&SSEM_HW.breakers&&SSEM_HW.breakers.every(Boolean))); }
  const IX = (r,x)=> (typeof ix==='function'?ix(r,x):r.x+x*r.sx);
  const IY = (r,y)=> (typeof iy==='function'?iy(r,y):r.y+y*r.sy);
  const IW = (r,v)=> (typeof iw==='function'?iw(r,v):v*r.sx);
  const IH = (r,v)=> (typeof ih==='function'?ih(r,v):v*r.sy);

  const IO_SHIFT_X = 17;
  const RELAY_SHIFT_X = 17;
  const CRT_GRID_SHIFT_X = -31;     // V14 -27; ajuste extra aprox. 0.1 cm a la izquierda.
  const CRT_SCAN_SHIFT_X = -9;      // barra/scan se mantiene separado.

  const st=document.createElement('style');
  st.textContent = '#tapeReelFront{margin-left:6px!important;margin-top:-4px!important;transform-origin:50% 50%!important;transform-box:fill-box!important;will-change:transform!important;filter:none!important;}';
  document.head.appendChild(st);

  function drawIOPhotoV15(g,x,y,w,h){
    if(typeof window.drawIOPhotoV14 === 'function') return window.drawIOPhotoV14(g,x,y,w,h);
  }

  function drawWilliamsOverlayV15(g, gridX, scanX, y, w, h){
    const powered = (onBreaker(4)||allOn());
    if(!powered) return;
    g.save();
    g.beginPath();
    g.roundRect(gridX,y,w,h,18);
    g.clip();
    const cw=w/32, ch=h/32;
    g.globalCompositeOperation='lighter';

    for(let r0=0;r0<32;r0++)for(let b=0;b<32;b++){
      const bit=(window.SSEM && SSEM.mem ? ((SSEM.mem[r0]>>>b)&1) : 0);
      if(bit || Math.random()<.002){
        const a=bit?(.40+.25*Math.sin((window.t||0)*7+r0+b)):.05;
        g.fillStyle=`rgba(85,255,145,${a})`;
        g.shadowBlur=bit?7:2;
        g.shadowColor='#6dff9a';
        g.fillRect(gridX+b*cw+cw*.25,y+r0*ch+ch*.25,Math.max(1,cw*.55),Math.max(1,ch*.55));
      }
    }

    g.shadowBlur=0;
    g.strokeStyle='rgba(70,255,145,.20)';
    g.lineWidth=Math.max(1,w*.003);
    for(let c=4;c<=28;c+=4){
      const xx=gridX+c*cw;
      g.beginPath();g.moveTo(xx,y+8);g.lineTo(xx,y+h-8);g.stroke();
    }
    for(let rr=4;rr<=28;rr+=4){
      const yy=y+rr*ch;
      g.beginPath();g.moveTo(gridX+8,yy);g.lineTo(gridX+w-8,yy);g.stroke();
    }

    // Scan line independiente. No se mueve con la grilla para evitar doble montaje.
    g.beginPath();
    g.rect(scanX,y,w,h);
    g.clip();
    g.globalCompositeOperation='source-over';
    g.strokeStyle='rgba(90,255,160,.34)';
    g.lineWidth=Math.max(1,w*.004);
    const sy=y+(((window.t||0)*28)%h);
    g.beginPath();
    g.moveTo(scanX+8,sy);
    g.lineTo(scanX+w-8,sy);
    g.stroke();
    g.restore();
  }

  function drawPowerPhotoV15(g,x,y,w,h){
    g.save();
    const labels=['MAIN ISOLATOR','FILAMENT LT 6.3V','RECTIFIER HT','CLOCK SUPPLY','WILLIAMS CRT','CONTROL GATES'];
    g.font=`bold ${Math.max(8,w*.043)}px Consolas`;
    g.textBaseline='middle';
    for(let i=0;i<labels.length;i++){
      const on=onBreaker(i);
      const yy=y+h*(.135+i*.145); // V14 .185; vuelve la mitad hacia arriba.
      const rowH=h*.105;
      g.fillStyle=on?'rgba(6,50,27,.42)':'rgba(0,0,0,.26)';
      g.strokeStyle=on?'rgba(105,255,145,.98)':'rgba(255,220,145,.55)';
      g.lineWidth=Math.max(1,w*.004);
      g.beginPath();g.roundRect(x+w*.055,yy-rowH*.45,w*.78,rowH,4);g.fill();g.stroke();
      g.fillStyle='rgba(255,238,190,.96)';
      g.shadowBlur=4;g.shadowColor='rgba(0,0,0,.9)';
      g.fillText(labels[i],x+w*.09,yy);
      const lx=x+w*.91;
      g.fillStyle=on?'rgba(72,255,120,.96)':'rgba(55,14,10,.40)';
      g.shadowBlur=on?12:0;g.shadowColor='#45ff76';
      g.beginPath();g.arc(lx,yy,Math.max(3,w*.016),0,7);g.fill();
    }
    g.restore();
    g.shadowBlur=0;
  }

  function drawLoaderOverlayV15(g,x,y,w,h){
    g.save();
    const visual=window.BabySSEMLoaderVisual||{};
    const native={x:41,y:690,w:288,h:291};
    // MATRIZ PROGRAM LOADER: 18 LED físicos = 3 filas × 6 columnas.
    // Cada cuadro enciende una columna completa de 3 LED y la marquesina avanza a la izquierda.
    // SSEM_LOADER_SCAN_POINTS permite afinar individualmente las coordenadas sin tocar la lógica.
    const scanPoints=window.SSEM_LOADER_LED_MATRIX||[
      [278,268,258,248,238,228],
      [278,268,258,248,238,228],
      [278,268,258,248,238,228]
    ].map((row,ri)=>row.map(px=>({x:px,y:[719,749,777][ri]})));
    window.SSEM_LOADER_LED_MATRIX=scanPoints;

    const machinePowered=!!(window.SSEM&&window.SSEM.power);
    const running=machinePowered&&!!visual.running;
    // activeColumn 0 corresponde al grupo que parte a la derecha.
    // El reloj se actualiza exclusivamente en program_loader.js.
    const activeColumn=Number.isInteger(visual.activeColumn)?visual.activeColumn:0;

    scanPoints.forEach(row=>row.forEach((pt,columnIndex)=>{
      const xx=x+(pt.x-native.x)/native.w*w;
      const yy=y+(pt.y-native.y)/native.h*h;
      const active=running && columnIndex===activeColumn;
      g.fillStyle=active?'rgba(255,72,48,.98)':'rgba(55,8,5,.28)';
      g.shadowBlur=active?11:0;
      g.shadowColor='#ff5038';
      g.beginPath();
      g.arc(xx,yy,Math.max(2,w*.0075),0,Math.PI*2);
      g.fill();
    }));
    // LED laterales: coordenadas nativas editables y estado funcional.
    const indicators=window.SSEM_LOADER_INDICATORS||{
      load:{x:242,y:836}, run:{x:242,y:871}, verify:{x:242,y:905}, reset:{x:242,y:941}
    };
    window.SSEM_LOADER_INDICATORS=indicators;
    [['load',visual.loading],['run',visual.running],['verify',visual.verifying],['reset',visual.resetting]].forEach(([key,on])=>{
      const pt=indicators[key],xx=x+(pt.x-native.x)/native.w*w,yy=y+(pt.y-native.y)/native.h*h,R=Math.max(2,w*.008);
      g.fillStyle=on?'rgba(255,68,45,.98)':'rgba(45,7,5,.30)';g.shadowBlur=on?R*4:0;g.shadowColor='#ff4934';
      g.beginPath();g.arc(xx,yy,R,0,Math.PI*2);g.fill();
    });
    g.restore();g.shadowBlur=0;g.globalAlpha=1;
  }
  window.drawLoaderOverlayV15 = drawLoaderOverlayV15;

  function drawPhotoAnimationsV15(g,r){
    if(typeof drawTubeIlluminationV41 === 'function') drawTubeIlluminationV41(g,r);

    drawPowerPhotoV15(g, IX(r,45), IY(r,76), IW(r,276), IH(r,258));
    drawIOPhotoV15(g, IX(r,382), IY(r,78), IW(r,270), IH(r,245));

    // Williams CRT del MAIN se omite deliberadamente en esta escena.
    // #memoryCanvas se monta como elemento DOM; esta escena no dibuja nada sobre el Williams.

    // Relay banks are rendered by hmi/relay_banks.js over all four physical banks.
    drawLoaderOverlayV15(g, IX(r,41), IY(r,690), IW(r,288), IH(r,291));
    // Oscilloscope del MAIN omitido aquí: lo dibuja exclusivamente su módulo propietario en js/hmi/.
    // DESACTIVADO: CRT2 se dibuja exclusivamente en monitor2_crt.js y se posiciona desde screen_calibration.js.
  }

  window.drawPhotoAnimationsV15 = drawPhotoAnimationsV15;
  window.drawPhotoAnimationsV14 = drawPhotoAnimationsV15;
  window.drawPhotoAnimationsV13 = drawPhotoAnimationsV15;
  window.drawPhotoAnimationsV12 = drawPhotoAnimationsV15;
  window.drawPhotoAnimationsV11 = drawPhotoAnimationsV15;
  window.drawPhotoAnimationsV4 = drawPhotoAnimationsV15;
  window.drawPhotoAnimationsV3 = drawPhotoAnimationsV15;
  window.drawPhotoAnimations = function(g,w,h){
    const r = (typeof labPhotoRect === 'function') ? labPhotoRect(w,h) : {x:0,y:0,w,h,sx:w/1470,sy:h/1070};
    drawPhotoAnimationsV15(g,r);
  };
  };

})(window);
