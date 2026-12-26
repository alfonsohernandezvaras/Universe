// RESPONSABILIDAD DEL ARCHIVO: Único canvas DOM y propietario geométrico del CRT2.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · MONITOR CRT 2 EN CANVAS DOM CUADRADO Y DIRECTO.
// ÚNICO RENDERER ACTIVO DEL CRT2 DEL MAIN. Posición y tamaño: screen_calibration.js.
// Render directo sobre canvas, sin buffer de persistencia ni composición sobre la fotografía.
(function(global){
'use strict';
const M=global.BabySSEMModules=global.BabySSEMModules||{};
const mod=M.monitor2_crt=M.monitor2_crt||{};
const SCENE_ID='scene';
const CANVAS_ID='monitor2MainCanvas';
const WRAPPER_ID='monitor2CanvasCrtWrapper';
const MAIN_LAYER_ID='mainOverlayLayer';
let canvas=null,ctx=null,wrapper=null,raf=0,lastPaint=0,lastExport=0,frameSeq=0;
const REMOTE_QUALITY={
  native:{width:96,height:96,interval:33.333,quality:.68,smooth:false},
  medium:{width:160,height:160,interval:41.666,quality:.80,smooth:true},
  quality:{width:320,height:320,interval:66.666,quality:.90,smooth:true},
  museum:{width:320,height:240,interval:100,quality:.98,smooth:true}
};
const remoteCanvas=document.createElement('canvas');
const remoteCtx=remoteCanvas.getContext('2d');
function remoteQuality(){
  let key='medium';
  try{key=global.localStorage.getItem('MIT_SSEM_CRT2_QUALITY')||'medium';}catch(error){}
  return {key:key,config:REMOTE_QUALITY[key]||REMOTE_QUALITY.medium};
}
// AUDITORÍA CRT2: este es el único requestAnimationFrame de la cadena CRT2.
// decoder.js no inicia bucles ni limpia/composita otro canvas.

function geometry(){
  return (global.SSEM_SCREEN_CALIBRATION&&global.SSEM_SCREEN_CALIBRATION.monitor2)||{x:764,y:720,width:151,height:151};
}
function controls(){return (global.SSEM_DISPLAY_CONTROLS&&global.SSEM_DISPLAY_CONTROLS.monitor2)||{};}
function powered(){return !!(global.SSEM&&SSEM.power&&global.SSEM_HW&&SSEM_HW.machineLoaded&&global.monitor2On);}
function isMainView(){return !global.BabySSEMActiveView||global.BabySSEMActiveView==='lab';}

function ensureCanvas(){
  if(canvas&&canvas.isConnected&&wrapper&&wrapper.isConnected)return canvas;
  const scene=global.document.getElementById(SCENE_ID);
  const frame=global.document.querySelector('.machineFrame');
  if(!scene||!frame)return null;

  canvas=global.document.getElementById(CANVAS_ID);
  if(!canvas){
    canvas=global.document.createElement('canvas');
    canvas.id=CANVAS_ID;
    canvas.setAttribute('aria-label','Monitor CRT 2 decoder');
  }

  wrapper=global.document.getElementById(WRAPPER_ID);
  if(!wrapper){
    wrapper=global.document.createElement('div');
    wrapper.id=WRAPPER_ID;
    wrapper.setAttribute('aria-hidden','true');
    (global.document.getElementById(MAIN_LAYER_ID)||frame).appendChild(wrapper);
  }
  if(canvas.parentElement!==wrapper)wrapper.appendChild(canvas);

  Object.assign(wrapper.style,{
    position:'absolute',margin:'0',padding:'0',border:'0',outline:'0',boxShadow:'none',
    background:'#000',overflow:'hidden',pointerEvents:'none',zIndex:'13',
    borderRadius:'0',clipPath:'none',webkitClipPath:'none'
  });
  Object.assign(canvas.style,{
    position:'absolute',left:'0',top:'0',width:'100%',height:'100%',margin:'0',padding:'0',
    border:'0',outline:'0',boxShadow:'none',background:'#000',pointerEvents:'none',
    userSelect:'none',webkitUserSelect:'none',borderRadius:'0',clipPath:'none',webkitClipPath:'none'
  });
  canvas.tabIndex=-1;
  ctx=canvas.getContext('2d');
  return canvas;
}

function updatePosition(){
  const scene=global.document.getElementById(SCENE_ID);
  const frame=global.document.querySelector('.machineFrame');
  const target=ensureCanvas();
  if(!scene||!frame||!target||!wrapper)return false;

  const visible=isMainView();
  wrapper.style.display=visible?'block':'none';
  target.style.display=visible?'block':'none';
  if(!visible)return false;

  const sr=scene.getBoundingClientRect();
  const fr=frame.getBoundingClientRect();
  const g=geometry();
  const sx=Math.max(1,scene.clientWidth)/1470;
  const sy=Math.max(1,scene.clientHeight)/1070;
  const left=sr.left-fr.left+g.x*sx;
  const top=sr.top-fr.top+g.y*sy;
  const width=g.width*sx;
  const height=g.height*sy;
  Object.assign(wrapper.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});

  const dpr=global.devicePixelRatio||1;
  const pw=Math.max(1,Math.round(width*dpr));
  const ph=Math.max(1,Math.round(height*dpr));
  if(target.width!==pw||target.height!==ph){target.width=pw;target.height=ph;}
  ctx.setTransform(dpr,0,0,dpr,0,0);
  return true;
}

function draw(now){
  raf=global.requestAnimationFrame(draw);

  // El CRT2 solo trabaja cuando la vista principal está visible.
  // Evita consumir GPU/CPU mientras el operador está en otra pestaña.
  if(!isMainView()||global.document.hidden)return;

  const program=String(global.currentProgram||'').toLowerCase();
  // Patrones raster y Virtual Pet cambian gran parte de la pantalla por cuadro.
  // Se limitan a 20 FPS; el resto permanece a 30 FPS. La CPU de la Baby no se altera.
  const heavyRaster=/nightmare|flash|slide9|virpet/.test(program);
  const frameInterval=heavyRaster?50:33.333;
  if(now-lastPaint<frameInterval)return;
  lastPaint=now;

  if(!updatePosition())return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  ctx.clearRect(0,0,w,h);
  ctx.fillStyle='#000';
  ctx.fillRect(0,0,w,h);

  if(powered()){
    const c=controls();
    const brightness=Math.max(.25,Number(c.brightness??1));
    const contrast=Math.max(.25,Number(c.contrast??1));
    const focus=Math.max(0,Number(c.focus??0));
    const intensity=Math.max(.15,Math.min(1.5,Number(c.intensity??1)));
    const hold=Math.max(-1,Math.min(1,Number(c.hold??0)));
    const decoder=global.BabySSEMModules&&global.BabySSEMModules.decoder;

    ctx.save();
    ctx.filter=`brightness(${brightness}) contrast(${contrast}) blur(${focus}px)`;
    ctx.globalAlpha=intensity;
    ctx.translate(hold*w*.02,0);
    if(decoder&&typeof decoder.render==='function'){
      decoder.render(ctx,w,h,true,{machine:global.SSEM,time:global.t||performance.now()/1000,currentProgram:global.currentProgram});
    }
    ctx.restore();

    // La única línea de barrido pertenece a decoder.js.
    // No agregar barridos aquí: dos capas producen el defecto de doble línea.

    // Exporta exactamente la imagen final del CRT2 para el terminal WebSocket.
    // El monitor externo no interpreta la memoria Williams ni ejecuta decoders.
    const remote=remoteQuality();
    if(now-lastExport>=remote.config.interval){
      lastExport=now;
      try{
        const exportWidth=remote.config.width;
        const exportHeight=remote.config.height;
        if(remoteCanvas.width!==exportWidth||remoteCanvas.height!==exportHeight){
          remoteCanvas.width=exportWidth;remoteCanvas.height=exportHeight;
        }
        remoteCtx.setTransform(1,0,0,1,0,0);
        remoteCtx.fillStyle='#000';remoteCtx.fillRect(0,0,exportWidth,exportHeight);
        remoteCtx.imageSmoothingEnabled=remote.config.smooth;
        if(remote.config.smooth)remoteCtx.imageSmoothingQuality='high';
        remoteCtx.drawImage(canvas,0,0,canvas.width,canvas.height,0,0,exportWidth,exportHeight);
        let dataUrl=remoteCanvas.toDataURL('image/webp',remote.config.quality);
        if(!dataUrl||dataUrl.indexOf('data:image/webp')!==0)dataUrl=remoteCanvas.toDataURL('image/png');
        global.BabySSEMCRT2Frame={
          seq:++frameSeq,
          ts:Date.now(),
          width:exportWidth,
          height:exportHeight,
          cssWidth:Math.round(w),
          cssHeight:Math.round(h),
          qualityMode:remote.key,
          dataUrl:dataUrl,
          program:String(global.currentProgram||'--')
        };
      }catch(error){}
    }
  }else{
    global.BabySSEMCRT2Frame=null;
  }
}

// LEGACY DESACTIVADO: ningún otro archivo debe pintar CRT2 sobre la fotografía.
global.drawMonitor2Photo=function(){};
mod.renderMain=function(){};
mod.install=function(){
  if(raf)return true;
  raf=global.requestAnimationFrame(draw);
  global.addEventListener('resize',updatePosition,{passive:true});
  global.addEventListener('babyssem:viewchange',updatePosition);
  console.info('[BABY SSEM] Monitor CRT 2 usa canvas DOM cuadrado directo; geometría en screen_calibration.js.');
  return true;
};
mod.geometry=geometry;
mod.updatePosition=updatePosition;
})(window);
