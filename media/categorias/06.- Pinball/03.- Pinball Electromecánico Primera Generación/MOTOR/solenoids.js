// Expulsión de una bola retenida, con impulso y bloqueo temporal de recaptura.
class SolenoidBank {
 constructor(engine,config,emit=()=>{}){this.engine=engine;this.config=config;this.emit=emit;}
 actuate(id){const a=this.config.find(a=>a.coil===id);if(!a)return false;const b=this.engine.balls.find(b=>b.held&&b.hole===a.hole);if(!b)return false;Object.assign(b,{held:false,hole:null,vx:a.vx,vy:a.vy,releaseCooldown:a.cooldown??0.35});this.emit('eject',1);return true;}
}
if(typeof module!=='undefined')module.exports=SolenoidBank;
