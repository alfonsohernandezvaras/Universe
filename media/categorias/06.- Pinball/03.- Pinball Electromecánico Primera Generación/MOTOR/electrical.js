// EM1: lógica discreta de contactos, alimentación, relés y bobinas.
// Cada circuito se declara por máquina; tiempos en segundos.
class ElectricalCircuit {
 constructor(config, emit=()=>{}) {this.config=config;this.emit=emit;this.reset();}
 reset(){this.power=true;this.contacts={};this.relays={};this.coils={};this.lamps={};this.timers={};}
 setContact(id,value){this.contacts[id]=!!value;}
 step(dt){
  const read=id=>!!(this.contacts[id]||this.relays[id]);
  const enabled=r=>this.power&&(r.all||[]).every(read)&&(!(r.any||[]).length||r.any.some(read))&&!(r.not||[]).some(read);
  const next={};for(const r of this.config.relays||[])next[r.id]=enabled(r)||(this.power&&r.latch&&this.relays[r.id]&&!(r.reset||[]).some(read));this.relays=next;
  for(const r of this.config.coils||[]){const on=enabled(r);const old=!!this.coils[r.id];this.coils[r.id]=on;if(on&&!old){this.timers[r.id]=r.delay||0;this.emit('coil',r.id);}if(!on)delete this.timers[r.id];if(on&&Object.hasOwn(this.timers,r.id)){this.timers[r.id]-=dt;if(this.timers[r.id]<=0){delete this.timers[r.id];this.emit('actuate',r.id);}}}
  for(const r of this.config.lamps||[])this.lamps[r.id]=enabled(r);
 }
}
if(typeof module!=='undefined')module.exports=ElectricalCircuit;
