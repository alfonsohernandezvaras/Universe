// RESPONSABILIDAD DEL ARCHIVO: Único canvas DOM visible del Williams CRT en MAIN.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · WILLIAMS CRT RECTANGULAR PARA CALIBRACIÓN MANUAL.
// #memoryCanvas es el canvas maestro real 32 × 32. No existe máscara curva ni border-radius.
(function(global){
  'use strict';
  const modules=global.BabySSEMModules=global.BabySSEMModules||{};
  const overlay=modules.memory_canvas_overlay=modules.memory_canvas_overlay||{};
  const SCENE_ID='scene';
  const CANVAS_ID='memoryCanvas';
  const WRAPPER_ID='memoryCanvasCrtWrapper';
  const MAIN_LAYER_ID='mainOverlayLayer';
  const INNER_MARGIN_X_RATIO=0;
  const INNER_MARGIN_Y_RATIO=0;
  let frameRequest=0;

  function geometry(){
    return (global.SSEM_SCREEN_CALIBRATION&&global.SSEM_SCREEN_CALIBRATION.williams)||{x:725,y:88,width:283,height:242};
  }
  function isMainView(){return !global.BabySSEMActiveView||global.BabySSEMActiveView==='lab';}
  function ensureWrapper(scene,canvas){
    let wrapper=global.document.getElementById(WRAPPER_ID);
    if(!wrapper){
      wrapper=global.document.createElement('div');
      wrapper.id=WRAPPER_ID;
      wrapper.setAttribute('aria-hidden','true');
      (global.document.getElementById(MAIN_LAYER_ID)||scene.parentElement||scene).appendChild(wrapper);
      wrapper.appendChild(canvas);
    }
    Object.assign(wrapper.style,{
      position:'absolute',margin:'0',padding:'0',border:'0',outline:'0',boxShadow:'none',
      background:'#020504',overflow:'hidden',pointerEvents:'none',zIndex:'8',
      borderRadius:'0',clipPath:'none',webkitClipPath:'none'
    });
    Object.assign(canvas.style,{
      position:'absolute',margin:'0',padding:'0',border:'0',outline:'0',boxShadow:'none',
      background:'transparent',pointerEvents:'none',userSelect:'none',webkitUserSelect:'none',
      borderRadius:'0',clipPath:'none',webkitClipPath:'none'
    });
    canvas.tabIndex=-1;
    return wrapper;
  }
  function updatePosition(){
    const scene=global.document&&global.document.getElementById(SCENE_ID);
    const canvas=global.document&&global.document.getElementById(CANVAS_ID);
    if(!scene||!canvas)return;
    const wrapper=ensureWrapper(scene,canvas);
    const visible=isMainView();
    wrapper.style.display=visible?'block':'none';
    canvas.style.display=visible?'block':'none';
    if(!visible)return;
    const sceneRect=scene.getBoundingClientRect();
    const frameRect=(scene.closest('.machineFrame')||scene.parentElement).getBoundingClientRect();
    const sx=Math.max(1,scene.clientWidth)/1470;
    const sy=Math.max(1,scene.clientHeight)/1070;
    const g=geometry();
    const left=sceneRect.left-frameRect.left+g.x*sx;
    const top=sceneRect.top-frameRect.top+g.y*sy;
    const width=g.width*sx;
    const height=g.height*sy;
    Object.assign(wrapper.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
    const marginX=width*INNER_MARGIN_X_RATIO;
    const marginY=height*INNER_MARGIN_Y_RATIO;
    Object.assign(canvas.style,{
      left:marginX+'px',top:marginY+'px',
      width:Math.max(1,width-marginX*2)+'px',height:Math.max(1,height-marginY*2)+'px'
    });
    const controls=global.SSEM_CRT_CONTROLS||{};
    const brightness=Math.max(.35,Number(controls.brightness??1));
    const contrast=Math.max(.35,Number(controls.contrast??1));
    const focus=Math.max(0,Number(controls.focus??0));
    const intensity=Math.max(.18,Math.min(1.35,Number(controls.intensity??1)));
    const hold=Math.max(-1,Math.min(1,Number(controls.hold??0)));
    canvas.style.filter=`brightness(${brightness}) contrast(${contrast}) blur(${focus}px)`;
    canvas.style.opacity=String(intensity);
    canvas.style.transform=`translateX(${hold*width*.018}px)`;
  }
  function loop(){updatePosition();frameRequest=global.requestAnimationFrame(loop);}
  overlay.install=function(){
    if(frameRequest)return true;
    loop();
    global.addEventListener('resize',updatePosition,{passive:true});
    global.addEventListener('babyssem:viewchange',updatePosition);
    console.info('[BABY SSEM] Williams MAIN rectangular, editable in screen_calibration.js.');
    return true;
  };
  overlay.updatePosition=updatePosition;
  overlay.geometry=geometry;
})(window);
