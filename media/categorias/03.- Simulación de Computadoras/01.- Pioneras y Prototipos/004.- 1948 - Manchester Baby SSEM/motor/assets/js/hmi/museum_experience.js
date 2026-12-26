// RESPONSABILIDAD DEL ARCHIVO: Experiencia museográfica guiada y STEP cinematográfico.
// No modifica la lógica SSEM: consume el estado del engine y ralentiza únicamente la acción STEP del operador.
(function(global){
'use strict';

const M=global.BabySSEMModules=global.BabySSEMModules||{};
const museum=M.museum_experience=M.museum_experience||{};
const machine=global.SSEM;
if(!machine)return;

const state={active:false,startCycles:0,guard:0,lastSnapshot:null,timer:null};
global.BabySSEMMuseumStep=state;

function ensureUI(){
  if(document.getElementById('museumGuide'))return;
  const frame=document.querySelector('.machineFrame');
  if(!frame)return;
  const style=document.createElement('style');
  style.textContent=`
    #museumGuide{position:absolute;left:18px;right:18px;bottom:14px;z-index:18;pointer-events:none;display:flex;gap:12px;align-items:stretch;font-family:Consolas,monospace}
    #museumGuide .museumStep{min-width:185px;padding:8px 12px;border:1px solid rgba(164,235,194,.28);background:rgba(2,10,8,.82);box-shadow:0 0 18px rgba(40,220,120,.08);backdrop-filter:blur(2px)}
    #museumGuide .museumStep b{display:block;font-size:11px;letter-spacing:.12em;color:#d8eadf}
    #museumGuide .museumStep span{display:block;margin-top:3px;font-size:11px;color:#9fb6a7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #museumGuide .museumStep.active{border-color:rgba(122,255,166,.75);box-shadow:0 0 22px rgba(60,255,130,.18)}
    #museumGuide .museumStep.active b{color:#9dffbd}
    #museumGuide .museumFlow{flex:1;padding:8px 12px;border:1px solid rgba(180,220,200,.20);background:rgba(0,5,4,.76)}
    #museumGuide .museumFlow b{display:block;font-size:12px;color:#effff3}.museumFlow span{display:block;margin-top:3px;font-size:11px;color:#a8c5b2}
    .museumLineHighlight{outline:1px solid rgba(255,230,120,.88)}
  `;
  document.head.appendChild(style);
  const guide=document.createElement('div');
  guide.id='museumGuide';
  guide.innerHTML=`<div class="museumStep" data-stage="power"><b>1 · POWER</b><span>Energiza la Baby</span></div><div class="museumStep" data-stage="load"><b>2 · WILLIAMS</b><span>Carga el programa</span></div><div class="museumStep" data-stage="run"><b>3 · RUN / STEP</b><span>Ejecuta la máquina</span></div><div class="museumFlow"><b id="museumFlowTitle">MIT-SSEM · LISTA PARA OPERAR</b><span id="museumFlowText">POWER → WILLIAMS → RUN → OBSERVAR</span></div>`;
  frame.style.position='relative';
  frame.appendChild(guide);
}

function setGuide(stage,title,text){
  ensureUI();
  document.querySelectorAll('#museumGuide .museumStep').forEach(n=>n.classList.toggle('active',n.dataset.stage===stage));
  const a=document.getElementById('museumFlowTitle'),b=document.getElementById('museumFlowText');
  if(a)a.textContent=title;if(b)b.textContent=text;
}

function operatorGuide(){
  if(state.active)return;
  const loaded=!!(global.SSEM_HW&&global.SSEM_HW.machineLoaded);
  if(!machine.power){setGuide('power','1 · ENERGIZA LA MÁQUINA','Cierra POWER. El Williams permanece oscuro hasta que cargues un programa.');return;}
  if(!loaded){setGuide('load','2 · CARGA EL WILLIAMS TUBE','Elige un programa y pulsa CARGAR EN WILLIAMS TUBE.');return;}
  if(machine.halted){setGuide('run','STOP · PROGRAMA DETENIDO',machine.lastOp+' · RESET o carga otro programa para continuar.');return;}
  if(machine.running){setGuide('run','EJECUCIÓN REAL','La actividad visible procede del estado del engine: memoria, CI, PI, ACC y gates.');return;}
  setGuide('run','3 · LISTA PARA EJECUTAR','RUN ejecuta continuamente. STEP muestra una instrucción beat por beat.');
}

function decodedLabel(){
  try{const d=machine.decode(machine.staticisor&&machine.staticisor.word||machine.pi);return d.name+' '+d.addr;}catch(e){return '--';}
}

function describeBeat(executedBeat){
  const ci=machine.ci&31;
  if(executedBeat===0)return ['BEAT 0 · CI','CI avanza y staticiza la dirección de la siguiente instrucción · línea '+String(ci).padStart(2,'0')];
  if(executedBeat===1)return ['BEAT 1 · FETCH PI','Williams lee/restaura la línea '+String(machine.memoryReadLine&31).padStart(2,'0')+' y la instrucción entra al PI.'];
  if(executedBeat===2){
    const d=machine.decode(machine.staticisor.word);
    if(d.name==='CMP'||d.name==='STP')return ['BEAT 2 · DECODE',d.name+' no necesita leer operando · función staticizada.'];
    return ['BEAT 2 · OPERANDO',d.name+' '+d.addr+' · Williams lee/restaura la línea '+String(machine.latchedAddress&31).padStart(2,'0')+'.'];
  }
  return ['BEAT 3 · EXECUTE',machine.lastOp+' · ACC '+machine.acc+(machine.lastMemoryAction==='WRITE'?' · WRITE línea '+String(machine.memoryWriteLine&31).padStart(2,'0'):'')];
}

function capture(executedBeat){
  const snap={beat:executedBeat,ci:machine.ci&31,pi:machine.pi|0,acc:machine.acc|0,op:decodedLabel(),readLine:machine.memoryReadLine,writeLine:machine.memoryWriteLine,action:machine.lastMemoryAction,until:performance.now()+700};
  state.lastSnapshot=snap;
  const msg=describeBeat(executedBeat);
  setGuide('run',msg[0],msg[1]);
  if(typeof global.log==='function')global.log(msg[0]+' · '+msg[1]);
}

function finishStep(){
  clearTimeout(state.timer);state.timer=null;
  setTimeout(()=>{state.active=false;operatorGuide();},650);
}

function advanceStep(){
  if(!state.active)return;
  if(machine.halted||machine.cycles!==state.startCycles||state.guard>=4){finishStep();return;}
  const executedBeat=machine.beat&3;
  machine.stepBeat();
  state.guard+=1;
  capture(executedBeat);
  if(machine.halted||machine.cycles!==state.startCycles||state.guard>=4){finishStep();return;}
  state.timer=setTimeout(advanceStep,620);
}

function cinematicStep(){
  const loaded=!!(global.SSEM_HW&&global.SSEM_HW.machineLoaded);
  if(state.active)return;
  if(!machine.power){if(typeof global.log==='function')global.log('STEP bloqueado · POWER requerido');operatorGuide();return;}
  if(!loaded){if(typeof global.log==='function')global.log('STEP bloqueado · cargue primero el Williams Tube');operatorGuide();return;}
  if(machine.halted){if(typeof global.log==='function')global.log('STEP bloqueado · STOP activo');operatorGuide();return;}
  machine.running=false;
  state.active=true;state.startCycles=machine.cycles;state.guard=0;state.lastSnapshot=null;
  setGuide('run','STEP · INSTRUCCIÓN COMPLETA','Observa CI → FETCH PI → OPERANDO → EXECUTE.');
  state.timer=setTimeout(advanceStep,220);
}

function installStep(){
  if(!global.SSEMUI||global.SSEMUI.__museumStepInstalled)return;
  global.SSEMUI.__museumStepInstalled=true;
  global.SSEMUI.step=cinematicStep;
}

function decorateWilliams(){
  const mod=M.memory_canvas;if(!mod||mod.__museumWrapped||typeof mod.render!=='function')return;
  mod.__museumWrapped=true;
  const base=mod.render;
  mod.render=function(context,canvas,ssem){
    base(context,canvas,ssem);
    const snap=state.lastSnapshot;
    if(!state.active||!snap||performance.now()>snap.until||!ssem.power||!(global.SSEM_HW&&global.SSEM_HW.machineLoaded))return;
    let line=-1,label='';
    if(snap.beat===1||snap.beat===2){line=snap.readLine;label='READ / RESTORE';}
    else if(snap.beat===3&&snap.action==='WRITE'){line=snap.writeLine;label='WRITE';}
    else if(snap.beat===0){line=snap.ci;label='CI ADDRESS';}
    if(line==null||line<0)return;
    const w=canvas.clientWidth,h=canvas.clientHeight,mx=10,my=10,ch=(h-my*2)/32;
    const y=my+(line&31)*ch;
    context.save();context.strokeStyle='rgba(255,230,120,.92)';context.lineWidth=2;context.shadowColor='rgba(255,220,100,.75)';context.shadowBlur=10;context.strokeRect(mx,y,w-mx*2,ch);context.shadowBlur=0;context.fillStyle='rgba(255,235,170,.95)';context.font='bold 10px Consolas';context.fillText(label+' · '+String(line&31).padStart(2,'0'),mx+5,Math.max(10,y-3));context.restore();
  };
}

museum.install=function(){ensureUI();installStep();decorateWilliams();operatorGuide();};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',museum.install,{once:true});else museum.install();
setInterval(()=>{installStep();decorateWilliams();operatorGuide();},350);

})(window);
