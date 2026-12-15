// Matriz geométrica reutilizable. Coordenadas de la imagen, no de la ventana.
class MechanicalEditor {
 constructor(stage,layer,c,onChange){
  this.stage=stage;this.c=c;this.onChange=onChange;this.refreshers=[];
  this.root=document.createElement('div');this.root.className='geometry-matrix';layer.append(this.root);
  const line=(a,b,kind,width=2)=>{
   const e=document.createElement('div');e.className='geometry-line '+kind;this.root.append(e);
   this.refreshers.push(()=>{const [x,y]=a(),[u,v]=b();Object.assign(e.style,{left:x+'px',top:y+'px',width:Math.hypot(u-x,v-y)+'px',height:width+'px',transform:`translateY(-50%) rotate(${Math.atan2(v-y,u-x)}rad)`});});
  };
  const point=(o,xk,yk,r,kind,label)=>{
   const e=document.createElement('div');e.className='geometry-point '+kind;e.title=label;this.root.append(e);
   this.refreshers.push(()=>{const d=Math.max(14,2*r());Object.assign(e.style,{left:o[xk]+'px',top:o[yk]+'px',width:d+'px',height:d+'px'});});
   let drag=null;
   const coords=ev=>{const a=stage.getBoundingClientRect();return [(ev.clientX-a.left)*stage.offsetWidth/a.width,(ev.clientY-a.top)*stage.offsetHeight/a.height];};
   e.addEventListener('pointerdown',ev=>{if(ev.button!==0)return;ev.preventDefault();ev.stopPropagation();const [x,y]=coords(ev);drag={id:ev.pointerId,dx:o[xk]-x,dy:o[yk]-y};e.setPointerCapture(ev.pointerId);e.classList.add('dragging');});
   e.addEventListener('pointermove',ev=>{if(!drag||drag.id!==ev.pointerId)return;const [x,y]=coords(ev);o[xk]=Math.round((x+drag.dx)*10)/10;o[yk]=Math.round((y+drag.dy)*10)/10;this.refresh();onChange();});
   const end=()=>{drag=null;e.classList.remove('dragging');};for(const name of ['pointerup','pointercancel','lostpointercapture'])e.addEventListener(name,end);
  };
  c.walls.forEach(w=>line(()=>[w.ax,w.ay],()=>[w.bx,w.by],'wall',Math.max(2,w.r*2)));
  const p=c.launch;
  // La salida del canal tiene la misma altura que el giro de la trayectoria.
  if(Array.isArray(p.path)){const nodes=[()=>[p.x,p.y],...p.path.map(q=>()=>[q.x,q.y]),()=>[p.exitX,p.exitY]];for(let i=1;i<nodes.length;i++)line(nodes[i-1],nodes[i],'route');p.path.forEach((q,i)=>point(q,'x','y',()=>7,'route','Trayectoria '+(i+1)));}else{line(()=>[p.x,p.y],()=>[p.x,p.exitY],'route');line(()=>[p.x,p.exitY],()=>[p.exitX,p.exitY],'route');}
  line(()=>[c.bounds[0],c.drainY],()=>[c.bounds[1],c.drainY],'drain');
  c.pins.forEach((o,i)=>point(o,'x','y',()=>o.r,'pin','Clavija '+(i+1)));
  c.holes.forEach((o,i)=>point(o,'x','y',()=>o.r,'hole','Cavidad '+(i+1)+' / '+o.score));
  c.walls.forEach((o,i)=>{point(o,'ax','ay',()=>6,'wall','Banda '+(i+1)+' A');point(o,'bx','by',()=>6,'wall','Banda '+(i+1)+' B');});
  point(p,'x','y',()=>9,'route','Inicio lanzador');point(p,'exitX','exitY',()=>9,'route','Salida lanzador');
  (c.contacts||[]).filter(o=>Number.isFinite(o.x)&&Number.isFinite(o.y)).forEach(o=>point(o,'x','y',()=>o.r,'contact',o.id));
  // V02: objetos opcionales al final de la matriz existente.
  for(const o of c.emObjects||[]){
   if(o.type==='rollover'){line(()=>[o.ax,o.ay],()=>[o.bx,o.by],'rollover',3);point(o,'ax','ay',()=>6,'rollover',o.id+' A');point(o,'bx','by',()=>6,'rollover',o.id+' B');}
   else if(Number.isFinite(o.x)&&Number.isFinite(o.y))point(o,'x','y',()=>o.r||7,o.type==='activeBumper'?'active-bumper':'contact',o.id);
  }
  // V03: extremos libres, ancho físico y orientación del reboteador.
  for(const o of c.emObjects||[]){
   if(o.type!=='rubberRebounder')continue;
   line(()=>[o.ax,o.ay],()=>[o.bx,o.by],'rubber',Math.max(2,o.width??8));
   point(o,'ax','ay',()=>6,'rubber',o.id+' A');
   point(o,'bx','by',()=>6,'rubber',o.id+' B');
  }
  this.refresh();
 }
 refresh(){this.refreshers.forEach(fn=>fn());}
}
