// MOTOR mecánico: coordenadas de imagen, integración a paso fijo.
class MechanicalEngine {
 constructor(c, emit=()=>{}) {this.c=c;this.emit=emit;this.balls=[];}
 launch(power){const p=this.c.launch;this.balls.push({x:p.x,y:p.y,vx:0,vy:-this.c.speed*power,channel:true,held:false,routeIndex:0,routeSpeed:this.c.speed*power});this.emit('spring',1);}
 step(dt){const c=this.c,r=c.radius;for(const b of this.balls){if(b.held||b.dead)continue;b.releaseCooldown=Math.max(0,(b.releaseCooldown||0)-dt);if(b.channel && Array.isArray(c.launch.path)){
 const route=[...c.launch.path,{x:c.launch.exitX,y:c.launch.exitY}];
 let time=dt;
 while(time>1e-7 && b.routeIndex<route.length){
  const q=route[b.routeIndex],dx=q.x-b.x,dy=q.y-b.y,d=Math.hypot(dx,dy);
  if(d<.001){b.routeIndex++;continue;}
  const ux=dx/d,uy=dy/d;
  const v=Math.max(0,b.routeSpeed+(c.gravity*uy-c.drag*b.routeSpeed)*time);
  if(v<1){b.dead=true;this.emit('drain',1);break;}
  const travel=Math.min(d,v*time);b.x+=ux*travel;b.y+=uy*travel;b.routeSpeed=v;b.vx=ux*v;b.vy=uy*v;time-=travel/v;
  if(travel>=d-.001)b.routeIndex++;
 }
 if(b.routeIndex>=route.length){b.channel=false;b.vx*=.8;b.vy=Math.max(40,b.vy);}
 continue;
 }b.vy+=c.gravity*dt; b.vx*=Math.exp(-c.drag*dt);b.vy*=Math.exp(-c.drag*dt);b.x+=b.vx*dt;b.y+=b.vy*dt;
 if(b.channel){if(b.y< c.launch.exitY){b.channel=false;b.x=c.launch.exitX;b.vx=-Math.abs(b.vy)*.65;b.vy*=.25;}else if(b.y>c.launch.y+20){b.dead=true;this.emit('drain',1);}continue;}
 for(const p of c.pins){const dx=b.x-p.x,dy=b.y-p.y,d=Math.hypot(dx,dy),m=r+p.r;if(d<m){const nx=d?dx/d:1,ny=d?dy/d:0;this.hit(b,nx,ny,m-d,'metal');}}
 for(const w of c.walls){const dx=w.bx-w.ax,dy=w.by-w.ay,t=Math.max(0,Math.min(1,((b.x-w.ax)*dx+(b.y-w.ay)*dy)/(dx*dx+dy*dy||1))),x=w.ax+t*dx,y=w.ay+t*dy,d=Math.hypot(b.x-x,b.y-y);if(d<r+w.r&&d>0)this.hit(b,(b.x-x)/d,(b.y-y)/d,r+w.r-d,'wood');}
 // V03: reboteadores pasivos independientes; sin alimentación ni puntuación.
 for(const o of c.emObjects||[]){
  if(o.type!=='rubberRebounder')continue;
  const dx=o.bx-o.ax,dy=o.by-o.ay,l2=dx*dx+dy*dy;
  if(!Number.isFinite(l2)||l2<1e-8)continue;
  const t=Math.max(0,Math.min(1,((b.x-o.ax)*dx+(b.y-o.ay)*dy)/l2));
  const ex=b.x-o.ax-t*dx,ey=b.y-o.ay-t*dy,d=Math.hypot(ex,ey);
  const width=Number.isFinite(o.width)?Math.max(0,o.width):8;
  const m=r+width/2;
  if(d>=m)continue;
  let nx=ex/(d||1),ny=ey/(d||1);
  if(d<1e-8){const l=Math.sqrt(l2);nx=-dy/l;ny=dx/l;if(b.vx*nx+b.vy*ny>0){nx=-nx;ny=-ny;}}
  const restitution=Math.max(0,Math.min(1,Number.isFinite(o.restitution)?o.restitution:.95));
  const damping=Math.max(0,Math.min(1,Number.isFinite(o.damping)?o.damping:0));
  this.hit(b,nx,ny,m-d,'rubber',restitution*(1-damping));
 }
 for(const h of c.holes){if(!(b.releaseCooldown>0)&&!this.balls.some(a=>a.held&&a.hole===h.id)&&Math.hypot(b.x-h.x,b.y-h.y)<h.r&&Math.hypot(b.vx,b.vy)<c.captureSpeed){Object.assign(b,{x:h.x,y:h.y,held:true,hole:h.id,vx:0,vy:0});this.emit('capture',h.score,{ball:b,hole:h});break;}}
 if(!b.held&&(b.y>c.drainY||b.x<c.bounds[0]||b.x>c.bounds[1]||b.y<0)){b.dead=true;this.emit('drain',1);}}
 for(let i=0;i<this.balls.length;i++)for(let j=i+1;j<this.balls.length;j++){const a=this.balls[i],b=this.balls[j];if(a.dead||b.dead||a.channel||b.channel)continue;const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>0&&d<2*r){const nx=dx/d,ny=dy/d,k=(2*r-d)/(a.held||b.held?1:2);if(!a.held)this.hit(a,-nx,-ny,k,'metal');if(!b.held)this.hit(b,nx,ny,k,'metal');}}
 this.balls=this.balls.filter(b=>!b.dead);}
 hit(b,nx,ny,depth,sound,restitution=this.c.restitution){b.x+=nx*(depth+.05);b.y+=ny*(depth+.05);const v=b.vx*nx+b.vy*ny;if(v<0){b.vx-=(1+restitution)*v*nx;b.vy-=(1+restitution)*v*ny;if(v<-25)this.emit(sound,Math.min(1,-v/450));}}
}
if(typeof module!=='undefined')module.exports=MechanicalEngine;
