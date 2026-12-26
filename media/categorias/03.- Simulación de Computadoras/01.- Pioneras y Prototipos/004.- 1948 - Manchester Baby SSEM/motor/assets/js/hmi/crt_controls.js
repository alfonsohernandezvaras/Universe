// RESPONSABILIDAD DEL ARCHIVO: Único propietario de las perillas de CRT visibles.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · UNIFIED PHYSICAL KNOB OVERLAY
// All 17 knobs are real canvas objects above the immutable industrial background.
(function(global){
'use strict';
const M=global.BabySSEMModules=global.BabySSEMModules||{};
const mod=M.crt_controls=M.crt_controls||{};

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const START=135, END=405;

const defaults=()=>({brightness:1,contrast:1,focus:0,intensity:1,hold:0});
const DISPLAY=global.SSEM_DISPLAY_CONTROLS=global.SSEM_DISPLAY_CONTROLS||{
  williams:defaults(), oscilloscope:defaults(), monitor2:defaults()
};
global.SSEM_CRT_CONTROLS=DISPLAY.williams;

const POWER=global.SSEM_POWER_SUPPLY_CONTROLS=global.SSEM_POWER_SUPPLY_CONTROLS||{
  dcVolts:.50, dcAmperes:.50
};

// DC VOLTS / DC AMPERES — agujas sobre el mismo canvas superior de las perillas.
// Coordenadas nativas editables sobre el fondo 1470×1070.
const POWER_METERS=[
  {id:'dcVolts',   x:158,y:550,r:33,minDeg:230,maxDeg:350},
  {id:'dcAmperes', x:228,y:550,r:33,minDeg:230,maxDeg:350}
];
const METER_STARTUP_MS=2600;
const meterMotion={powered:false,powerOnAt:0,values:{dcVolts:0,dcAmperes:0}};

// EDITABLE MASTER TABLE — coordinates are native pixels of the 1470×1070 background.
// Power knobs are 10% smaller than the previous 34 px version: 31×31 px.
// Every display knob is 35×35 px.
const banks=[
  {id:'power', kind:'power', knobs:[
    {key:'dcVolts',   x:158,y:610,size:31,hitSize:42,min:0,max:1},
    {key:'dcAmperes', x:228,y:610,size:31,hitSize:42,min:0,max:1}
  ]},
  {id:'williams', kind:'display', knobs:[
    {key:'brightness',x:736,y:421,size:35,hitSize:43,min:.45,max:1.65},
    {key:'contrast',  x:801,y:421,size:35,hitSize:43,min:.45,max:1.70},
    {key:'focus',     x:867,y:421,size:35,hitSize:43,min:0,max:1.8},
    {key:'intensity', x:934,y:421,size:35,hitSize:43,min:.35,max:1.35},
    {key:'hold',      x:997,y:421,size:35,hitSize:43,min:-1,max:1}
  ]},
  {id:'oscilloscope', kind:'display', knobs:[
    {key:'brightness',x:406,y:948,size:35,hitSize:43,min:.45,max:1.65},
    {key:'contrast',  x:459,y:948,size:35,hitSize:43,min:.45,max:1.70},
    {key:'focus',     x:516,y:948,size:35,hitSize:43,min:0,max:1.8},
    {key:'intensity', x:573,y:948,size:35,hitSize:43,min:.35,max:1.35},
    {key:'hold',      x:625,y:948,size:35,hitSize:43,min:-1,max:1}
  ]},
  {id:'monitor2', kind:'display', knobs:[
    {key:'brightness',x:736,y:948,size:35,hitSize:43,min:.45,max:1.65},
    {key:'contrast',  x:801,y:948,size:35,hitSize:43,min:.45,max:1.70},
    {key:'focus',     x:867,y:948,size:35,hitSize:43,min:0,max:1.8},
    {key:'intensity', x:933,y:948,size:35,hitSize:43,min:.35,max:1.35},
    {key:'hold',      x:996,y:948,size:35,hitSize:43,min:-1,max:1}
  ]}
];

let canvas=null,ctx=null,active=null,raf=0;
function valueObject(bank){return bank.kind==='power'?POWER:DISPLAY[bank.id];}
function ratio(bank,k){return clamp((valueObject(bank)[k.key]-k.min)/(k.max-k.min),0,1);}
function resize(){
  if(!canvas)return;
  const b=canvas.getBoundingClientRect(),dpr=Math.max(1,Math.min(2,global.devicePixelRatio||1));
  const w=Math.max(1,Math.round(b.width*dpr)),h=Math.max(1,Math.round(b.height*dpr));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
}
function photoRect(){
  return typeof global.labPhotoRect==='function'
    ? global.labPhotoRect(canvas.width,canvas.height)
    : {x:0,y:0,w:canvas.width,h:canvas.height,sx:canvas.width/1470,sy:canvas.height/1070};
}
function nativePoint(ev){
  const r=photoRect(),b=canvas.getBoundingClientRect();
  const px=(ev.clientX-b.left)*(canvas.width/Math.max(1,b.width));
  const py=(ev.clientY-b.top)*(canvas.height/Math.max(1,b.height));
  return{x:(px-r.x)/r.sx,y:(py-r.y)/r.sy};
}
function find(pt){
  for(const bank of banks)for(const k of bank.knobs)
    if(Math.hypot(pt.x-k.x,pt.y-k.y)<=k.hitSize*.5)return{bank,k};
  return null;
}
function setFrom(item,pt){
  const {bank,k}=item;
  let deg=Math.atan2(pt.y-k.y,pt.x-k.x)*180/Math.PI;
  if(deg<0)deg+=360;if(deg<START)deg+=360;
  deg=clamp(deg,START,END);
  valueObject(bank)[k.key]=k.min+(k.max-k.min)*(deg-START)/(END-START);
}
function down(ev){
  if(global.BabySSEMActiveView&&global.BabySSEMActiveView!=='lab')return;
  const pt=nativePoint(ev);active=pt&&find(pt);if(!active)return;
  setFrom(active,pt);canvas.setPointerCapture?.(ev.pointerId);ev.preventDefault();ev.stopPropagation();
}
function move(ev){if(!active)return;setFrom(active,nativePoint(ev));ev.preventDefault();}
function up(ev){if(!active)return;active=null;canvas.releasePointerCapture?.(ev.pointerId);ev.preventDefault();}
function drawOne(bank,k,r){
  const x=r.x+k.x*r.sx,y=r.y+k.y*r.sy,R=Math.max(7,k.size*.5*Math.min(r.sx,r.sy));
  const a=(START+(END-START)*ratio(bank,k))*Math.PI/180;
  ctx.save();ctx.translate(x,y);
  ctx.shadowColor='rgba(0,0,0,.95)';ctx.shadowBlur=R*.45;ctx.shadowOffsetY=R*.10;
  const g=ctx.createRadialGradient(-R*.30,-R*.36,R*.03,0,0,R);
  g.addColorStop(0,'#777368');g.addColorStop(.13,'#403e37');g.addColorStop(.50,'#151513');g.addColorStop(.83,'#070706');g.addColorStop(1,'#010101');
  ctx.fillStyle=g;ctx.strokeStyle='rgba(236,225,194,.82)';ctx.lineWidth=Math.max(1,R*.075);
  ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  for(let i=0;i<18;i++){
    const q=i/18*Math.PI*2;
    ctx.strokeStyle='rgba(220,211,183,.42)';ctx.lineWidth=Math.max(.55,R*.035);
    ctx.beginPath();ctx.moveTo(Math.cos(q)*R*.76,Math.sin(q)*R*.76);ctx.lineTo(Math.cos(q)*R*.94,Math.sin(q)*R*.94);ctx.stroke();
  }
  ctx.rotate(a);
  ctx.strokeStyle='#fff4c7';ctx.shadowColor='rgba(255,235,155,.85)';ctx.shadowBlur=R*.20;
  ctx.lineCap='round';ctx.lineWidth=Math.max(1.5,R*.12);
  ctx.beginPath();ctx.moveTo(R*.10,0);ctx.lineTo(R*.72,0);ctx.stroke();
  ctx.shadowBlur=0;ctx.fillStyle='#050504';ctx.beginPath();ctx.arc(0,0,R*.17,0,Math.PI*2);ctx.fill();
  ctx.restore();
}
function updateMeters(){
  const powered=!!(global.SSEM&&global.SSEM.power);
  const now=performance.now();
  if(powered&&!meterMotion.powered){
    meterMotion.powered=true;meterMotion.powerOnAt=now;
    meterMotion.values.dcVolts=0;meterMotion.values.dcAmperes=0;
  }else if(!powered&&meterMotion.powered){
    meterMotion.powered=false;meterMotion.powerOnAt=0;
  }
  const elapsed=powered?Math.max(0,now-meterMotion.powerOnAt):0;
  const t=powered?Math.min(1,elapsed/METER_STARTUP_MS):0;
  const startup=t*t*(3-2*t);
  POWER_METERS.forEach(m=>{
    const selected=clamp(Number(POWER[m.id])||0,0,1);
    const target=powered?selected*startup:0;
    const current=meterMotion.values[m.id]||0;
    const response=target>current?.085:.14;
    meterMotion.values[m.id]=current+(target-current)*response;
  });
}
function drawMeter(m,r){
  const q=clamp(meterMotion.values[m.id]||0,0,1);
  const a=(m.minDeg+(m.maxDeg-m.minDeg)*q)*Math.PI/180;
  const x=r.x+m.x*r.sx,y=r.y+m.y*r.sy;
  const R=Math.max(8,m.r*Math.min(r.sx,r.sy));
  ctx.save();ctx.translate(x,y);ctx.lineCap='round';
  // Aguja negra, 20 % más gruesa, con halo amarillo suave.
  ctx.shadowColor='rgba(255,190,35,.95)';ctx.shadowBlur=Math.max(3,R*.16);
  ctx.strokeStyle='rgba(3,3,3,.99)';ctx.lineWidth=Math.max(2.4,R*.102);
  ctx.beginPath();ctx.moveTo(-Math.cos(a)*R*.10,-Math.sin(a)*R*.10);ctx.lineTo(Math.cos(a)*R*.79,Math.sin(a)*R*.79);ctx.stroke();
  ctx.shadowColor='rgba(255,220,85,.72)';ctx.shadowBlur=Math.max(2,R*.09);
  ctx.strokeStyle='rgba(12,12,10,.99)';ctx.lineWidth=Math.max(1.2,R*.042);
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*R*.77,Math.sin(a)*R*.77);ctx.stroke();
  ctx.shadowColor='rgba(255,190,35,.65)';ctx.shadowBlur=Math.max(2,R*.10);
  ctx.fillStyle='#050505';ctx.beginPath();ctx.arc(0,0,Math.max(2,R*.11),0,Math.PI*2);ctx.fill();
  ctx.restore();
}
function frame(){
  resize();ctx.clearRect(0,0,canvas.width,canvas.height);
  if(!global.BabySSEMActiveView||global.BabySSEMActiveView==='lab'){
    const r=photoRect();
    updateMeters();
    POWER_METERS.forEach(m=>drawMeter(m,r));
    banks.forEach(b=>b.knobs.forEach(k=>drawOne(b,k,r)));
  }
  raf=requestAnimationFrame(frame);
}
mod.install=function(){
  canvas=document.getElementById('controlKnobCanvas');if(!canvas)return false;
  ctx=canvas.getContext('2d');
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
  cancelAnimationFrame(raf);frame();return true;
};
mod.renderMain=function(){};
mod.banks=banks;mod.controls=DISPLAY;mod.powerControls=POWER;mod.powerMeters=POWER_METERS;
})(window);
