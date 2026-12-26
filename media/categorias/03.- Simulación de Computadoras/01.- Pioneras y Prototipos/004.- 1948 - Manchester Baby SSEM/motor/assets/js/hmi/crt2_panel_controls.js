// RESPONSABILIDAD: controles de presentación y CRT2 fuera del gabinete del monitor.
// Layout: RENDER POSITION arriba, MONITOR CRT 2 al centro, CRT CONTROLS horizontal abajo.
(function(global){
'use strict';

const M=global.BabySSEMModules=global.BabySSEMModules||{};
const mod=M.crt2_panel_controls=M.crt2_panel_controls||{};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const START=135,END=405;

const knobSpecs=[
  {key:'brightness',label:'BRIGHTNESS',min:.45,max:1.65},
  {key:'contrast',label:'CONTRAST',min:.45,max:1.70},
  {key:'focus',label:'FOCUS',min:0,max:1.8},
  {key:'intensity',label:'INTENSITY',min:.35,max:1.35},
  {key:'hold',label:'H. HOLD',min:-1,max:1}
];

let positionPanel=null,controlsPanel=null,active=null,saveTimer=null,lastSaved='';

function controls(){
  global.SSEM_DISPLAY_CONTROLS=global.SSEM_DISPLAY_CONTROLS||{};
  global.SSEM_DISPLAY_CONTROLS.monitor2=global.SSEM_DISPLAY_CONTROLS.monitor2||{
    brightness:1,contrast:1,focus:0,intensity:1,hold:0
  };
  return global.SSEM_DISPLAY_CONTROLS.monitor2;
}

function geometryStore(){
  global.SSEM_SCREEN_CALIBRATION=global.SSEM_SCREEN_CALIBRATION||{};
  global.SSEM_SCREEN_CALIBRATION.crt2Presentation=
    global.SSEM_SCREEN_CALIBRATION.crt2Presentation||{x:0,y:0,width:0,height:0};
  return global.SSEM_SCREEN_CALIBRATION.crt2Presentation;
}

function effectiveGeometry(){
  const c=geometryStore();
  if(Number(c.width)>0&&Number(c.height)>0){
    return {x:c.x|0,y:c.y|0,width:c.width|0,height:c.height|0};
  }
  const d=M.crt_display&&typeof M.crt_display.getPresentationRect==='function'
    ?M.crt_display.getPresentationRect():null;
  return d
    ?{x:d.x|0,y:d.y|0,width:d.width|0,height:d.height|0}
    :{x:0,y:0,width:640,height:480};
}

function ratio(s){
  return clamp((Number(controls()[s.key])-s.min)/(s.max-s.min),0,1);
}
function angle(s){
  return START+(END-START)*ratio(s);
}
function refreshKnob(node,s){
  node.style.setProperty('--knob-angle',angle(s)+'deg');
}
function refreshKnobs(){
  if(!controlsPanel)return;
  knobSpecs.forEach(s=>{
    const n=controlsPanel.querySelector('.crt2Knob[data-crt2-knob="'+s.key+'"]');
    if(n)refreshKnob(n,s);
  });
}

function setFromPointer(item,ev){
  const r=item.node.getBoundingClientRect();
  const cx=r.left+r.width/2,cy=r.top+r.height/2;
  let deg=Math.atan2(ev.clientY-cy,ev.clientX-cx)*180/Math.PI;
  if(deg<0)deg+=360;
  if(deg<START)deg+=360;
  deg=clamp(deg,START,END);
  const q=(deg-START)/(END-START);
  controls()[item.spec.key]=item.spec.min+(item.spec.max-item.spec.min)*q;
  refreshKnob(item.node,item.spec);
  global.dispatchEvent(new CustomEvent('babyssem:crtcontrols',{
    detail:{display:'monitor2',key:item.spec.key,value:controls()[item.spec.key]}
  }));
}
function pointerDown(ev){
  const node=ev.target.closest('.crt2Knob[data-crt2-knob]');
  if(!node)return;
  const spec=knobSpecs.find(s=>s.key===node.dataset.crt2Knob);
  if(!spec)return;
  active={node,spec,pointerId:ev.pointerId};
  node.setPointerCapture?.(ev.pointerId);
  setFromPointer(active,ev);
  ev.preventDefault();
}
function pointerMove(ev){
  if(!active||active.pointerId!==ev.pointerId)return;
  setFromPointer(active,ev);
  ev.preventDefault();
}
function pointerUp(ev){
  if(!active||active.pointerId!==ev.pointerId)return;
  active.node.releasePointerCapture?.(ev.pointerId);
  active=null;
  ev.preventDefault();
}

function fields(){
  const out={};
  ['x','y','width','height'].forEach(k=>{
    const el=positionPanel&&positionPanel.querySelector('[data-geom="'+k+'"]');
    out[k]=el?Math.round(Number(el.value)||0):0;
  });
  return out;
}
function putFields(g){
  if(!positionPanel)return;
  ['x','y','width','height'].forEach(k=>{
    const el=positionPanel.querySelector('[data-geom="'+k+'"]');
    if(el&&document.activeElement!==el)el.value=String(g[k]|0);
  });
}
function setSaveState(text,cls){
  const el=positionPanel&&positionPanel.querySelector('#crt2CalSaveState');
  if(el){
    el.textContent=text;
    el.className='crt2CalState '+(cls||'');
  }
}
function applyGeometry(g,save){
  g={
    x:Math.round(Number(g.x)||0),
    y:Math.round(Number(g.y)||0),
    width:Math.max(1,Math.round(Number(g.width)||1)),
    height:Math.max(1,Math.round(Number(g.height)||1))
  };
  Object.assign(geometryStore(),g);
  putFields(g);
  global.dispatchEvent(new CustomEvent('babyssem:crt2geometry',{detail:g}));
  if(save)scheduleSave(g);
}
function scheduleSave(g){
  clearTimeout(saveTimer);
  setSaveState('GUARDANDO…','saving');
  saveTimer=setTimeout(()=>persist(g),250);
}
async function persist(g){
  const sig=JSON.stringify(g);
  if(sig===lastSaved){
    setSaveState('GUARDADO','ok');
    return;
  }
  try{
    const r=await fetch('api/save_screen_calibration.php',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      cache:'no-store',
      body:sig
    });
    const j=await r.json();
    if(!r.ok||!j.ok)throw new Error(j.error||('HTTP '+r.status));
    lastSaved=sig;
    setSaveState('GUARDADO LOCAL','ok');
  }catch(e){
    setSaveState('ERROR AL GUARDAR','error');
    console.error('[BABY SSEM] CRT2 calibration save failed',e);
  }
}

async function resetGeometry(){
  clearTimeout(saveTimer);
  setSaveState('RESTAURANDO AUTO…','saving');
  Object.assign(geometryStore(),{x:0,y:0,width:0,height:0});
  global.dispatchEvent(new CustomEvent('babyssem:crt2geometry',{
    detail:{x:0,y:0,width:0,height:0,reset:true}
  }));
  try{
    const r=await fetch('api/save_screen_calibration.php',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      cache:'no-store',
      body:JSON.stringify({reset:true})
    });
    const j=await r.json();
    if(!r.ok||!j.ok)throw new Error(j.error||('HTTP '+r.status));
    lastSaved='';
    setTimeout(()=>{
      putFields(effectiveGeometry());
      setSaveState('AUTO RESTAURADO','ok');
    },80);
  }catch(e){
    setSaveState('ERROR AL RESTAURAR','error');
    console.error('[BABY SSEM] CRT2 reset failed',e);
  }
}

function onGeometryInput(ev){
  if(!ev.target.matches('[data-geom]'))return;
  applyGeometry(fields(),true);
}
function nudge(ev){
  const b=ev.target.closest('[data-nudge]');
  if(!b)return;
  const key=b.dataset.key,delta=Number(b.dataset.nudge)||0,g=fields();
  g[key]=(g[key]||0)+delta;
  applyGeometry(g,true);
}

// POSICIÓN UI CRT2:
// #crt2RenderPosition = frame horizontal superior.
// .crtDisplayUnit.crtDisplayDecoder = monitor central.
// #crt2ControlsBar = frame horizontal inferior de perillas.
// Para mover el frame de perillas, editar #crt2ControlsBar en installStyle().
// FRAME FIX:
// El gabinete central NO debe superar .crtDisplayStage.
// Se anulan aquí aspect-ratio/max-height heredados de style.css para evitar que el tubo
// fuerce al marco fuera del frame visible.
//
function installStyle(){
  if(document.getElementById('crt2PhysicalControlStyle'))return;
  const style=document.createElement('style');
  style.id='crt2PhysicalControlStyle';
  style.textContent=`
  #crtDisplayLayer .crtDisplayStage{
    display:grid!important;
    grid-template-rows:auto minmax(0,1fr) auto!important;
    max-width:1220px!important;
    box-sizing:border-box!important;
    gap:10px!important;
    align-items:stretch!important;
    justify-items:stretch!important;
    width:100%!important;
    height:100%!important;
    padding:12px 18px!important;
    overflow:hidden!important;
  }

  #crtDisplayLayer .crtDisplayUnit.crtDisplayDecoder{
    grid-row:2!important;
    position:relative!important;
    width:min(1160px,96%)!important;
    height:100%!important;
    max-width:100%!important;
    max-height:100%!important;
    min-height:0!important;
    box-sizing:border-box!important;
    margin:0 auto!important;
    display:grid!important;
    grid-template-rows:42px minmax(0,1fr)!important;
    overflow:hidden!important;
  }

  #crtDisplayLayer .crtDisplayUnit.crtDisplayDecoder>header{
    position:relative!important;
    inset:auto!important;
    height:42px!important;
    min-height:42px!important;
  }

  #crtDisplayLayer .crtDisplayUnit.crtDisplayDecoder>.crtDisplayTube{
    position:relative!important;
    inset:auto!important;
    width:auto!important;
    height:auto!important;
    min-height:0!important;
    max-height:100%!important;
    aspect-ratio:auto!important;
    margin:0 8px 8px!important;
    overflow:hidden!important;
    box-sizing:border-box!important;
  }

  #crtDisplayLayer .crtDisplayUnit.crtDisplayDecoder>.crtDisplayTube>canvas{
    position:absolute!important;
    inset:0!important;
    width:100%!important;
    height:100%!important;
  }

  #crt2RenderPosition{
    grid-row:1!important;
    width:min(1160px,96%)!important;
    margin:0 auto!important;
    display:grid!important;
    grid-template-columns:auto repeat(4,minmax(110px,1fr)) auto!important;
    gap:8px!important;
    align-items:end!important;
    padding:8px 10px!important;
    border:1px solid #625941!important;
    border-radius:6px!important;
    background:linear-gradient(180deg,#181811,#080906)!important;
    box-shadow:inset 0 0 18px #000!important;
    color:#ead9ad!important;
    font-family:Consolas,monospace!important;
  }

  .crt2PosTitle{
    align-self:center;
    padding:0 10px 0 2px;
    font-size:10px;
    font-weight:bold;
    letter-spacing:.10em;
    color:#ffe5ad;
    white-space:nowrap;
  }

  .crt2PosField{
    display:grid;
    grid-template-columns:16px minmax(60px,1fr) 24px 24px;
    gap:4px;
    align-items:center;
  }

  .crt2PosField label{
    font-size:10px;
    color:#a8e4d2;
    text-align:center;
  }

  .crt2PosField input{
    width:100%;
    height:27px;
    background:#020504;
    color:#74ffad;
    border:1px solid #3d574b;
    border-radius:3px;
    padding:2px 5px;
    font:11px Consolas;
    text-align:right;
  }

  .crt2PosField button,
  #crt2ResetGeometry{
    height:27px;
    border:1px solid #65583f;
    background:#17150f;
    color:#ffe0a0;
    border-radius:3px;
    cursor:pointer;
  }

  #crt2ResetGeometry{
    padding:0 12px;
    font:bold 10px Consolas;
    color:#ffd59b;
    border-color:#8a6840;
  }

  .crt2CalState{
    grid-column:1/-1;
    height:13px;
    margin-top:-2px;
    text-align:center;
    font-size:8px;
    color:#81988c;
  }
  .crt2CalState.ok{color:#61ff99}
  .crt2CalState.saving{color:#ffd170}
  .crt2CalState.error{color:#ff6b56}

  #crt2ControlsBar{
    grid-row:3!important;
    width:min(1160px,96%)!important;
    margin:0 auto!important;
    display:grid!important;
    grid-template-columns:auto repeat(5,minmax(105px,1fr))!important;
    gap:14px!important;
    align-items:center!important;
    padding:6px 12px!important;
    border:1px solid #625941!important;
    border-radius:6px!important;
    background:linear-gradient(180deg,#181811,#080906)!important;
    box-shadow:inset 0 0 18px #000!important;
    color:#ead9ad!important;
    font-family:Consolas,monospace!important;
  }

  .crt2ControlsTitle{
    font-size:10px;
    font-weight:bold;
    letter-spacing:.10em;
    color:#ffe5ad;
    white-space:nowrap;
    padding-right:6px;
  }

  .crt2KnobUnit{
    display:grid;
    grid-template-columns:auto 44px;
    gap:7px;
    align-items:center;
    min-width:0;
    user-select:none;
    touch-action:none;
  }

  .crt2KnobLabel{
    font-size:9px;
    font-weight:bold;
    color:#d7c69c;
    text-align:right;
    white-space:nowrap;
  }

  .crt2Knob{
    --knob-angle:270deg;
    width:36px;
    height:36px;
    position:relative;
    border-radius:50%;
    cursor:grab;
    background:radial-gradient(circle at 32% 25%,#777166 0 7%,#3b3932 10%,#151512 48%,#050505 75%,#010101 100%);
    border:1px solid #a18e63;
    box-shadow:0 3px 7px #000,inset 0 0 8px #000;
  }

  .crt2Knob:active{cursor:grabbing}
  .crt2Knob:before{
    content:"";
    position:absolute;
    inset:4px;
    border-radius:50%;
    background:repeating-conic-gradient(from 0deg,rgba(235,222,184,.30) 0deg 2deg,transparent 2deg 20deg);
    mask:radial-gradient(circle,transparent 0 68%,#000 70%);
  }
  .crt2KnobPointer{
    position:absolute;
    left:50%;
    top:50%;
    width:15px;
    height:2px;
    border-radius:2px;
    background:#fff0bd;
    box-shadow:0 0 5px rgba(255,230,150,.72);
    transform-origin:0 50%;
    transform:rotate(var(--knob-angle)) translateX(4px);
  }
  .crt2KnobHub{
    position:absolute;
    width:7px;
    height:7px;
    left:50%;
    top:50%;
    transform:translate(-50%,-50%);
    border-radius:50%;
    background:#050504;
    border:1px solid #27251e;
  }

  @media(max-width:1400px){
    #crt2RenderPosition,#crt2ControlsBar{
      width:96%!important;
      gap:6px!important;
    }
    #crt2RenderPosition{
      grid-template-columns:auto repeat(4,minmax(90px,1fr)) auto!important;
    }
    #crt2ControlsBar{
      grid-template-columns:auto repeat(5,minmax(86px,1fr))!important;
    }
    .crt2Knob{width:34px;height:34px}
    .crt2KnobUnit{grid-template-columns:auto 36px}
    .crt2KnobLabel,.crt2PosTitle,.crt2ControlsTitle{font-size:8px}
  }
  `;
  document.head.appendChild(style);
}

function build(){
  installStyle();

  const stage=document.querySelector('#crtDisplayLayer .crtDisplayStage');
  const unit=stage&&stage.querySelector('.crtDisplayUnit.crtDisplayDecoder');
  if(!stage||!unit)return false;

  if(!document.getElementById('crt2RenderPosition')){
    positionPanel=document.createElement('section');
    positionPanel.id='crt2RenderPosition';
    positionPanel.innerHTML=`
      <div class="crt2PosTitle">CRT2 · RENDER POSITION</div>

      <div class="crt2PosField">
        <label>X</label>
        <input data-geom="x" type="number" step="1">
        <button data-key="x" data-nudge="-1">−</button>
        <button data-key="x" data-nudge="1">+</button>
      </div>

      <div class="crt2PosField">
        <label>Y</label>
        <input data-geom="y" type="number" step="1">
        <button data-key="y" data-nudge="-1">−</button>
        <button data-key="y" data-nudge="1">+</button>
      </div>

      <div class="crt2PosField">
        <label>W</label>
        <input data-geom="width" type="number" min="1" step="1">
        <button data-key="width" data-nudge="-1">−</button>
        <button data-key="width" data-nudge="1">+</button>
      </div>

      <div class="crt2PosField">
        <label>H</label>
        <input data-geom="height" type="number" min="1" step="1">
        <button data-key="height" data-nudge="-1">−</button>
        <button data-key="height" data-nudge="1">+</button>
      </div>

      <button id="crt2ResetGeometry" type="button">RESET AUTO</button>
      <div id="crt2CalSaveState" class="crt2CalState">X / Y / W / H · AUTO SAVE</div>
    `;
    stage.insertBefore(positionPanel,unit);
    positionPanel.addEventListener('input',onGeometryInput);
    positionPanel.addEventListener('click',ev=>{
      if(ev.target.closest('#crt2ResetGeometry')){
        resetGeometry();
        return;
      }
      nudge(ev);
    });
  }else{
    positionPanel=document.getElementById('crt2RenderPosition');
  }

  if(!document.getElementById('crt2ControlsBar')){
    controlsPanel=document.createElement('section');
    controlsPanel.id='crt2ControlsBar';
    controlsPanel.innerHTML=`
      <div class="crt2ControlsTitle">CRT CONTROLS</div>
      ${knobSpecs.map(s=>`
        <div class="crt2KnobUnit">
          <div class="crt2KnobLabel">${s.label}</div>
          <div class="crt2Knob" data-crt2-knob="${s.key}" role="slider" aria-label="${s.label}">
            <i class="crt2KnobPointer"></i>
            <i class="crt2KnobHub"></i>
          </div>
        </div>
      `).join('')}
    `;
    stage.appendChild(controlsPanel);
    controlsPanel.addEventListener('pointerdown',pointerDown);
    controlsPanel.addEventListener('pointermove',pointerMove);
    controlsPanel.addEventListener('pointerup',pointerUp);
    controlsPanel.addEventListener('pointercancel',pointerUp);
  }else{
    controlsPanel=document.getElementById('crt2ControlsBar');
  }

  putFields(effectiveGeometry());
  refreshKnobs();
  return true;
}

mod.install=function(){
  const ok=build();
  if(ok)console.info('[BABY SSEM] CRT2: render position arriba + monitor + controles abajo.');
  return ok;
};

if(document.readyState==='loading'){
  document.addEventListener('DOMContentLoaded',()=>setTimeout(mod.install,0),{once:true});
}else{
  setTimeout(mod.install,0);
}

setInterval(()=>{
  if(!positionPanel||!document.body.contains(positionPanel)||
     !controlsPanel||!document.body.contains(controlsPanel)){
    build();
  }else{
    refreshKnobs();
  }
},700);

})(window);
