// RESPONSABILIDAD DEL ARCHIVO: Único propietario de relays y sus LED.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · PHYSICAL RELAY INDICATORS
// -----------------------------------------------------------------------------
// The museum background is immutable. This module owns one transparent canvas
// above it and draws only the status lenses located at the centre of each relay.
//
// CALIBRATION
// Edit IO_RELAY_LED_MATRIX and MAIN_RELAY_LED_MATRIX to move any individual LED.
// Coordinates use the native 1470 × 1070 background, exactly like tube_coordinates.js.
//
// TEMPORARY VISUAL STAGE
// POWER : every relay lens becomes red.
// RUN   : red/green transitions follow deterministic sweep patterns.
// HALT  : every powered relay returns to red.
// Later the target functions can be replaced by MachineState without changing
// the coordinates, lens renderer or mechanical transition timing.
(function(global){
'use strict';

const M=global.BabySSEMModules=global.BabySSEMModules||{};
const mod=M.relay_banks=M.relay_banks||{};

const REFERENCE_IMAGE=Object.freeze({width:1470,height:1070});

// 16 relays directly below I/O SWITCH PANEL.
// Radius increased 50% from 3.6 to 5.4 native pixels.
const IO_RELAY_LED_MATRIX=[
  {id:1, row:1,col:1,x:420,y:420},{id:2, row:1,col:2,x:448,y:420},
  {id:3, row:1,col:3,x:478,y:420},{id:4, row:1,col:4,x:509,y:420},
  {id:5, row:1,col:5,x:539,y:420},{id:6, row:1,col:6,x:567,y:420},
  {id:7, row:1,col:7,x:595,y:420},{id:8, row:1,col:8,x:623,y:420},
  {id:9, row:2,col:1,x:420,y:558},{id:10,row:2,col:2,x:448,y:558},
  {id:11,row:2,col:3,x:478,y:558},{id:12,row:2,col:4,x:508,y:558},
  {id:13,row:2,col:5,x:538,y:558},{id:14,row:2,col:6,x:567,y:558},
  {id:15,row:2,col:7,x:595,y:558},{id:16,row:2,col:8,x:622,y:558}
];

// 28 relays in the right-hand RELAY BANKS rack: 7 rows × 4 columns.
// These lenses are twice the original 3.6 px size: 7.2 native pixels.
// Adjust x/y here by hand for pixel-perfect calibration.
const MAIN_RELAY_LED_MATRIX=[
  {id:1, row:1,col:1,x:1145,y:143},{id:2, row:1,col:2,x:1212,y:143},
  {id:3, row:1,col:3,x:1278,y:143},{id:4, row:1,col:4,x:1344,y:143},

  {id:5, row:2,col:1,x:1145,y:277},{id:6, row:2,col:2,x:1212,y:277},
  {id:7, row:2,col:3,x:1278,y:277},{id:8, row:2,col:4,x:1344,y:277},

  {id:9, row:3,col:1,x:1145,y:413},{id:10,row:3,col:2,x:1212,y:413},
  {id:11,row:3,col:3,x:1278,y:413},{id:12,row:3,col:4,x:1344,y:413},

  {id:13,row:4,col:1,x:1145,y:547},{id:14,row:4,col:2,x:1212,y:547},
  {id:15,row:4,col:3,x:1278,y:547},{id:16,row:4,col:4,x:1344,y:547},

  {id:17,row:5,col:1,x:1145,y:681},{id:18,row:5,col:2,x:1212,y:681},
  {id:19,row:5,col:3,x:1278,y:681},{id:20,row:5,col:4,x:1344,y:681},

  {id:21,row:6,col:1,x:1145,y:817},{id:22,row:6,col:2,x:1212,y:817},
  {id:23,row:6,col:3,x:1278,y:817},{id:24,row:6,col:4,x:1344,y:817},

  {id:25,row:7,col:1,x:1145,y:950},{id:26,row:7,col:2,x:1212,y:950},
  {id:27,row:7,col:3,x:1278,y:950},{id:28,row:7,col:4,x:1344,y:950}
];

const IO_LED_RADIUS=5.4;
const MAIN_LED_RADIUS=7.2;

let canvas=null,ctx=null,raf=0,lastTime=0;
const ioVisual=IO_RELAY_LED_MATRIX.map(()=>({mix:0,target:0}));
const mainVisual=MAIN_RELAY_LED_MATRIX.map(()=>({mix:0,target:0}));

function powered(){return !!(global.SSEM&&global.SSEM.power);}
function running(){return powered()&&!!(global.SSEM&&global.SSEM.running)&&!global.SSEM.halted;}

function resize(){
  if(!canvas)return;
  const box=canvas.getBoundingClientRect();
  const dpr=Math.max(1,Math.min(2,global.devicePixelRatio||1));
  const w=Math.max(1,Math.round(box.width*dpr));
  const h=Math.max(1,Math.round(box.height*dpr));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
}

function photoRect(){
  return typeof global.labPhotoRect==='function'
    ? global.labPhotoRect(canvas.width,canvas.height)
    : {x:0,y:0,w:canvas.width,h:canvas.height,
       sx:canvas.width/REFERENCE_IMAGE.width,sy:canvas.height/REFERENCE_IMAGE.height};
}

// Existing I/O test sweep: travelling cursor plus alternating neighbours.
function ioRelayTarget(index,timeMs){
  if(!running())return 0;
  const beat=(global.SSEM&&Number.isFinite(Number(global.SSEM.beat)))?(Number(global.SSEM.beat)&3):0;
  const step=Math.floor(timeMs/235);
  const sweep=step%32;
  const cursor=sweep<16?sweep:31-sweep;
  const alternating=((index+Math.floor(step/4)+beat)&1)===0;
  return Math.abs(index-cursor)<=1||alternating?1:0;
}

// Mirrors the visual cadence of the RELAYS tab: a diagonal gate-matrix sweep.
// app.js uses (row + column + floor(t*8)) % 5. Here the same expression is
// applied to the physical 7 × 4 rack, with a slower secondary return sweep.
function mainRelayTarget(index,timeMs){
  if(!running())return 0;
  const item=MAIN_RELAY_LED_MATRIX[index];
  const phase=Math.floor(timeMs/125); // equivalent to floor(t * 8)
  const forward=((item.row-1)+(item.col-1)+phase)%5===0;
  const returnSweep=((item.row-1)-(item.col-1)+Math.floor(phase/2)+35)%7===0;
  return forward||returnSweep?1:0;
}

function updateBank(visual,targetFn,timeMs,dt){
  const isOn=powered();
  for(let i=0;i<visual.length;i++){
    const v=visual[i];
    v.target=isOn?targetFn(i,timeMs):0;
    // Slight relay-to-relay tolerance prevents a sterile digital change.
    const speed=v.target?(7.8+(i%4)*.48):(10.2+(i%3)*.58);
    v.mix+=(v.target-v.mix)*Math.min(1,dt*speed);
    if(Math.abs(v.target-v.mix)<.002)v.mix=v.target;
  }
}

function drawLens(x,y,r,mix,timeMs,index){
  const red=[255,42,30],green=[58,255,103];
  const c=red.map((v,k)=>Math.round(v+(green[k]-v)*mix));
  const pulse=.91+.09*(.5+.5*Math.sin(timeMs*.004+index*.61));
  const rgb=`${c[0]},${c[1]},${c[2]}`;

  // Restrained reflected light: enough to appear fitted into the relay body,
  // not a floating decorative object.
  const halo=ctx.createRadialGradient(x,y,r*.35,x,y,r*3.15);
  halo.addColorStop(0,`rgba(${rgb},${.28*pulse})`);
  halo.addColorStop(.42,`rgba(${rgb},${.11*pulse})`);
  halo.addColorStop(1,`rgba(${rgb},0)`);
  ctx.fillStyle=halo;ctx.beginPath();ctx.arc(x,y,r*3.15,0,Math.PI*2);ctx.fill();

  ctx.shadowColor=`rgb(${rgb})`;ctx.shadowBlur=r*2.35;
  const glass=ctx.createRadialGradient(x-r*.30,y-r*.34,r*.07,x,y,r);
  glass.addColorStop(0,'rgba(255,255,238,.98)');
  glass.addColorStop(.20,`rgba(${rgb},${.99*pulse})`);
  glass.addColorStop(.70,`rgba(${rgb},${.84*pulse})`);
  glass.addColorStop(1,'rgba(18,4,3,.97)');
  ctx.fillStyle=glass;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  ctx.shadowBlur=0;

  ctx.strokeStyle='rgba(255,240,210,.76)';
  ctx.lineWidth=Math.max(.8,r*.17);
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();
}

function drawBank(matrix,visual,nativeRadius,rect,timeMs,indexOffset){
  const scale=Math.min(rect.sx,rect.sy);
  matrix.forEach((item,i)=>{
    drawLens(rect.x+item.x*rect.sx,rect.y+item.y*rect.sy,
             Math.max(2.8,nativeRadius*scale),visual[i].mix,timeMs,indexOffset+i);
  });
}

function resetVisual(){
  [...ioVisual,...mainVisual].forEach(v=>{v.mix=0;v.target=0;});
}

function frame(timeMs){
  resize();
  const dt=Math.min(.05,Math.max(0,(timeMs-lastTime)/1000||0));
  lastTime=timeMs;
  ctx.clearRect(0,0,canvas.width,canvas.height);

  if((!global.BabySSEMActiveView||global.BabySSEMActiveView==='lab')&&powered()){
    updateBank(ioVisual,ioRelayTarget,timeMs,dt);
    updateBank(mainVisual,mainRelayTarget,timeMs,dt);
    const rect=photoRect();
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    drawBank(IO_RELAY_LED_MATRIX,ioVisual,IO_LED_RADIUS,rect,timeMs,0);
    drawBank(MAIN_RELAY_LED_MATRIX,mainVisual,MAIN_LED_RADIUS,rect,timeMs,100);
    ctx.restore();
  }else{
    resetVisual();
  }
  raf=requestAnimationFrame(frame);
}

function install(){
  canvas=document.getElementById('relayIndicatorCanvas');
  if(!canvas)return false;
  ctx=canvas.getContext('2d');
  cancelAnimationFrame(raf);
  lastTime=performance.now();
  raf=requestAnimationFrame(frame);
  return true;
}

// Compatibility: main_compositor may still call renderMain(). The physical rack
// now belongs entirely to relayIndicatorCanvas, so no old green lamp is drawn
// on #scene and no duplicate renderer can appear.
mod.renderMain=function(){};
mod.install=install;
mod.referenceImage=REFERENCE_IMAGE;
mod.ioRelayLedMatrix=IO_RELAY_LED_MATRIX;
mod.mainRelayLedMatrix=MAIN_RELAY_LED_MATRIX;
mod.ioLedRadius=IO_LED_RADIUS;
mod.mainLedRadius=MAIN_LED_RADIUS;

})(window);
