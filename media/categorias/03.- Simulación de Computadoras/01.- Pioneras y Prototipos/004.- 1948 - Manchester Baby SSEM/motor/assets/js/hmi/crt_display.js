// RESPONSABILIDAD: pestaña local independiente MONITOR CRT 2.
// El raster debe verse con la MISMA proporción y composición que el Monitor 2 del MAIN.
(function(global){
'use strict';
const M=global.BabySSEMModules=global.BabySSEMModules||{};
const mod=M.crt_display=M.crt_display||{};
const ACTIVE_FRAME_MS=40;
const IDLE_REFRESH_MS=250;
let layer=null,canvas=null,ctx=null,buffer=null,bctx=null,raf=0,lastPaint=0,lastSignature='',frames=0,fps=0,fpsClock=0,lastVisible={w:1,h:1};

function active(){return global.BabySSEMActiveView==='crt';}
function powered(){return !!(global.SSEM&&SSEM.power&&global.SSEM_HW&&SSEM_HW.machineLoaded);}
function mainGeometry(){
  const g=(global.SSEM_SCREEN_CALIBRATION&&global.SSEM_SCREEN_CALIBRATION.monitor2)||{width:249,height:151};
  return {width:Math.max(1,Number(g.width)||249),height:Math.max(1,Number(g.height)||151)};
}
function sourceSize(){
  const g=mainGeometry();
  // 2x la resolución geométrica del MAIN: misma proporción, más definición en la pestaña ampliada.
  return {w:Math.max(1,Math.round(g.width*2)),h:Math.max(1,Math.round(g.height*2))};
}
function ensureContexts(){
  if(!canvas)return false;
  const s=sourceSize();
  if(!buffer){buffer=document.createElement('canvas');bctx=buffer.getContext('2d',{alpha:false,desynchronized:true});}
  if(buffer.width!==s.w||buffer.height!==s.h){buffer.width=s.w;buffer.height=s.h;}
  if(!ctx)ctx=canvas.getContext('2d',{alpha:false,desynchronized:true});
  return !!(ctx&&bctx);
}
function fitVisible(){
  if(!ensureContexts())return {w:1,h:1};
  const r=canvas.getBoundingClientRect();
  const pw=Math.max(1,Math.round(r.width)),ph=Math.max(1,Math.round(r.height));
  if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';lastVisible={w:pw,h:ph};
  return lastVisible;
}
function syncVisibility(){
  if(!layer)return;
  const on=active();layer.hidden=!on;layer.setAttribute('aria-hidden',on?'false':'true');
  layer.style.setProperty('display',on?'flex':'none','important');
  if(on){lastPaint=0;lastSignature='';}
}
function paintOff(context,w,h,label){context.fillStyle='#000';context.fillRect(0,0,w,h);context.fillStyle='#52605a';context.textAlign='center';context.textBaseline='middle';context.font='bold 14px Consolas';context.fillText(label,w/2,h/2);}
function controlsSignature(){const c=(global.SSEM_DISPLAY_CONTROLS&&SSEM_DISPLAY_CONTROLS.monitor2)||{};return [c.brightness??1,c.contrast??1,c.focus??0,c.intensity??1,c.hold??0].map(Number).join(',');}
function geometryConfig(){const root=global.SSEM_SCREEN_CALIBRATION=global.SSEM_SCREEN_CALIBRATION||{};root.crt2Presentation=root.crt2Presentation||{x:0,y:0,width:0,height:0};return root.crt2Presentation;}
function geometrySignature(){const g=geometryConfig(),m=mainGeometry();return [g.x|0,g.y|0,g.width|0,g.height|0,m.width,m.height].join(',');}
function machineSignature(){
  const s=global.SSEM;if(!s)return 'none';let h=2166136261>>>0;const mem=s.mem||[];
  for(let i=0;i<32;i++){h^=(mem[i]|0)>>>0;h=Math.imul(h,16777619)>>>0;}
  return [h,s.acc|0,s.ci|0,s.pi|0,s.power?1:0,global.monitor2On?1:0,String(global.currentProgram||s.programName||'--'),controlsSignature(),geometrySignature()].join('|');
}
function renderToBuffer(now){
  const sw=buffer.width,sh=buffer.height;
  bctx.setTransform(1,0,0,1,0,0);bctx.filter='none';bctx.globalAlpha=1;bctx.fillStyle='#000';bctx.fillRect(0,0,sw,sh);
  if(!powered()||!global.monitor2On){paintOff(bctx,sw,sh,'MONITOR CRT 2 STANDBY');return;}
  const decoder=M.decoder,controls=(global.SSEM_DISPLAY_CONTROLS&&SSEM_DISPLAY_CONTROLS.monitor2)||{};
  const brightness=Math.max(.25,Number(controls.brightness??1));
  const contrast=Math.max(.25,Number(controls.contrast??1));
  const focus=Math.max(0,Number(controls.focus??0));
  const intensity=Math.max(.15,Math.min(1.5,Number(controls.intensity??1)));
  const hold=Math.max(-1,Math.min(1,Number(controls.hold??0)));
  bctx.save();bctx.filter=`brightness(${brightness}) contrast(${contrast}) blur(${focus}px)`;bctx.globalAlpha=intensity;bctx.translate(hold*sw*.02,0);
  // MISMO decoder, MISMA relación W/H que el MAIN.
  if(decoder&&typeof decoder.render==='function')decoder.render(bctx,sw,sh,true,{machine:global.SSEM,time:global.t||now/1000,currentProgram:(global.currentProgram||(global.SSEM&&SSEM.programName)||'--')});
  bctx.restore();
}
function autoRect(f){
  const s=sourceSize();
  const scale=Math.min(f.w/s.w,f.h/s.h);
  const width=Math.max(1,Math.round(s.w*scale)),height=Math.max(1,Math.round(s.h*scale));
  return {x:Math.round((f.w-width)/2),y:Math.round((f.h-height)/2),width,height};
}
function presentationRect(f){
  const cfg=geometryConfig(),auto=autoRect(f);
  if(!(Number(cfg.width)>0&&Number(cfg.height)>0))return auto;
  return {x:Math.round(Number(cfg.x)||0),y:Math.round(Number(cfg.y)||0),width:Math.max(1,Math.round(Number(cfg.width)||auto.width)),height:Math.max(1,Math.round(Number(cfg.height)||auto.height))};
}
function present(){
  const f=fitVisible(),r=presentationRect(f);
  ctx.setTransform(1,0,0,1,0,0);ctx.filter='none';ctx.globalAlpha=1;ctx.fillStyle='#000';ctx.fillRect(0,0,f.w,f.h);
  ctx.save();ctx.beginPath();ctx.rect(0,0,f.w,f.h);ctx.clip();ctx.drawImage(buffer,0,0,buffer.width,buffer.height,r.x,r.y,r.width,r.height);ctx.restore();
  mod.lastPresentationRect={...r,canvasWidth:f.w,canvasHeight:f.h};
  global.dispatchEvent(new CustomEvent('babyssem:crt2rect',{detail:mod.lastPresentationRect}));
}
function updateLabels(now){
  const p=document.getElementById('crtDisplayProgram');if(p)p.textContent=String(global.currentProgram||(global.SSEM&&SSEM.programName)||'--').toUpperCase();
  if(!fpsClock)fpsClock=now;frames++;if(now-fpsClock>=1000){fps=Math.round(frames*1000/(now-fpsClock));frames=0;fpsClock=now;}
  const s=document.getElementById('crtDisplayStatusText');if(s){const r=mod.lastPresentationRect||{};s.textContent=`MONITOR CRT 2 · MAIN ASPECT · ${r.width||'-'}×${r.height||'-'} @ ${r.x||0},${r.y||0} · ${fps} FPS`;}
}
function frame(now){raf=requestAnimationFrame(frame);if(!active()||document.hidden||!canvas||!ensureContexts())return;const signature=machineSignature(),changed=signature!==lastSignature,wait=changed?ACTIVE_FRAME_MS:IDLE_REFRESH_MS;if(now-lastPaint<wait)return;lastSignature=signature;lastPaint=now;renderToBuffer(now);present();updateLabels(now);}
mod.install=function(){layer=document.getElementById('crtDisplayLayer');canvas=document.getElementById('crtDisplayDecoderCanvas');if(!layer||!canvas)return false;ensureContexts();syncVisibility();global.addEventListener('babyssem:viewchange',syncVisibility);global.addEventListener('babyssem:crt2geometry',()=>{lastPaint=0;lastSignature='';});global.addEventListener('resize',()=>{lastPaint=0;lastSignature='';},{passive:true});if(!raf)raf=requestAnimationFrame(frame);console.info('[BABY SSEM] CRT 2 replica la proporción exacta del Monitor 2 del MAIN.');return true;};
mod.getPresentationRect=function(){const f=fitVisible();return presentationRect(f);};
mod.getSourceSize=function(){return sourceSize();};
// Convierte coordenadas del canvas visible a coordenadas NATIVAS del decoder.
// Es la transformación inversa exacta de present().
mod.visibleToSource=function(x,y){
  const f=fitVisible(),r=presentationRect(f),s=sourceSize();
  if(x<r.x||y<r.y||x>=r.x+r.width||y>=r.y+r.height)return null;
  return {
    x:(x-r.x)*s.w/r.width,
    y:(y-r.y)*s.h/r.height,
    sourceWidth:s.w,
    sourceHeight:s.h
  };
};
mod.invalidate=function(){lastPaint=0;lastSignature='';};
})(window);
