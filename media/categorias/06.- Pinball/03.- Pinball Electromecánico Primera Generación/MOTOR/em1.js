// Adaptador genérico: ocupación de cavidades y contactos de paso.
const EMPhysics=typeof module!=='undefined'?require('./engine.js'):MechanicalEngine;
const EMCircuit=typeof module!=='undefined'?require('./electrical.js'):ElectricalCircuit;
const EMActuators=typeof module!=='undefined'?require('./solenoids.js'):SolenoidBank;
class EM1Engine extends EMPhysics {
 constructor(c,circuit,emit=()=>{}){super(c,emit);this.spec=circuit;this.actuators=new EMActuators(this,circuit.actuators||[],emit);this.electrical=new EMCircuit(circuit,(type,id)=>{emit(type,1,{id});if(type==='actuate')this.actuators.actuate(id);});}
 step(dt){super.step(dt);for(const s of this.spec.contacts||[]){const on=s.hole!==undefined?this.balls.some(b=>b.held&&b.hole===s.hole):this.balls.some(b=>!b.channel&&!b.dead&&Math.hypot(b.x-s.x,b.y-s.y)<=s.r);this.electrical.setContact(s.id,on);}this.electrical.step(dt);}
 reset(){this.balls=[];this.electrical.reset();}
}
if(typeof module!=='undefined')module.exports=EM1Engine;

// V02: extensión opcional. Las mesas V01 conservan su ciclo original.
const EM1LegacyStep=EM1Engine.prototype.step;
const EM1LegacyReset=EM1Engine.prototype.reset;
EM1Engine.prototype.step=function(dt){
 const objects=this.c.emObjects||[];
 if(!objects.length)return EM1LegacyStep.call(this,dt);
 const before=new Map(this.balls.map(b=>[b,{x:b.x,y:b.y,channel:b.channel,held:b.held}]));
 this.emStates??=new Map(); this.emValues??={};
 // Detectar segmentos barridos, incluso si la bola atraviesa entre dos pasos.
 const distance=(x,y,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(x-ax-t*dx,y-ay-t*dy);};
 const crosses=(a,b,o)=>{const dx=b.x-a.x,dy=b.y-a.y,ex=o.bx-o.ax,ey=o.by-o.ay,d=dx*ey-dy*ex; if(Math.abs(d)>1e-9){const t=((o.ax-a.x)*ey-(o.ay-a.y)*ex)/d,u=((o.ax-a.x)*dy-(o.ay-a.y)*dx)/d;if(t>=0&&t<=1&&u>=0&&u<=1)return true;}return Math.min(distance(a.x,a.y,o.ax,o.ay,o.bx,o.by),distance(b.x,b.y,o.ax,o.ay,o.bx,o.by),distance(o.ax,o.ay,a.x,a.y,b.x,b.y),distance(o.bx,o.by,a.x,a.y,b.x,b.y))<=this.c.radius+(o.width||0)/2;};
 // Física original, luego contactos nuevos; el circuito los lee en el siguiente paso.
 EM1LegacyStep.call(this,dt);
 for(const o of objects){
  if(o.type!=='rollover'&&o.type!=='activeBumper')continue;
  const old=this.emStates.get(o.id)||new Set(),now=new Set();let pulse=false;
  for(const [b,a] of before){if(a.channel||a.held||b.channel)continue;
   const hit=o.type==='rollover'?crosses(a,b,o):distance(o.x,o.y,a.x,a.y,b.x,b.y)<=o.r+this.c.radius+0.2;
   if(!hit)continue;now.add(b);if(old.has(b)||!this.electrical.power)continue;pulse=true;
   if(o.type==='activeBumper'&&!b.held&&!b.dead){const dx=b.x-o.x,dy=b.y-o.y,d=Math.hypot(dx,dy)||1;b.vx+=dx/d*(o.impulse??180);b.vy+=dy/d*(o.impulse??180);}
   this.emit(o.type,1,{id:o.id,ball:b});if(o.score)this.emit('bonus',o.score,{id:o.id,ball:b});
  }
  this.emStates.set(o.id,now);this.electrical.setContact(o.id,o.nc?!now.size:!!now.size);if(pulse)this.emValues[o.id]=(this.emValues[o.id]||0)+1;
 }
 for(const o of objects){const on=this.electrical.power&&!!(this.electrical.contacts[o.input]||this.electrical.relays[o.input]||this.electrical.coils[o.input]);const key=o.id+':edge';
  if(o.type==='lamp')this.emValues[o.id]=on;
  if(o.type==='stepUp'&&on&&!this.emValues[key])this.emValues[o.id]=((this.emValues[o.id]||0)+1)%(o.positions||10);
  if(o.type==='camMotor'){let t=on?((this.emValues[o.id]||0)+dt)%(o.period||1):0;this.emValues[o.id]=t;for(const cam of o.cams||[])this.electrical.setContact(cam.id,on&&t>=cam.start&&t<cam.end);}
  this.emValues[key]=on;
 }
};
EM1Engine.prototype.reset=function(){EM1LegacyReset.call(this);this.emStates=new Map();this.emValues={};};
