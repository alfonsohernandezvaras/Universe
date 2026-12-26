// RESPONSABILIDAD DEL ARCHIVO: Único propietario del contenido y barrido interno del CRT2.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · DECODER DEL MONITOR 2 CRT.
// Este archivo contiene exclusivamente los decoders visuales por programa.
// AUDITORÍA: decoder.js no crea canvas, timers ni requestAnimationFrame; monitor2_crt.js lo invoca una sola vez por cuadro.
(function (global) {
  'use strict';

  const modules = global.BabySSEMModules = global.BabySSEMModules || {};
  const decoder = modules.decoder = modules.decoder || {};

  // Estado recibido desde app.js en cada render.
  let SSEM = null;
  let t = 0;
  let currentProgram = '--';

function m2bit(v,b){return ((v>>>0)>>>b)&1}
function m2mode(){let p=(currentProgram||SSEM.programName||'').toLowerCase().replace(/\.asm|\.snp/g,''); if(p&&p!=='--')return p; let m=SSEM.mem; if((m[23]|0)===-35651904&&(m[24]|0)===-29360256)return 'virpet'; if((m[30]|0)===3141593&&(m[31]|0)===5214)return 'hcf'; if((m[19]|0)===-989||(m[20]|0)===988)return 'hfr989'; return 'raw'}
function m2clear(g,w,h,on){g.fillStyle=on?'rgba(0,6,2,.86)':'#010201';g.fillRect(0,0,w,h);let grd=g.createRadialGradient(w*.5,h*.5,5,w*.5,h*.5,Math.max(w,h)*.62);grd.addColorStop(0,on?'rgba(8,42,22,.38)':'rgba(3,9,5,.26)');grd.addColorStop(.55,'rgba(0,10,4,.22)');grd.addColorStop(1,'rgba(0,0,0,.88)');g.fillStyle=grd;g.fillRect(0,0,w,h)}
function m2glow(g,x,y,s,a=1,color='95,255,145'){g.save();g.globalCompositeOperation='lighter';g.shadowBlur=6.5;g.shadowColor=`rgb(${color})`;g.fillStyle=`rgba(${color},${0.22*a})`;g.fillRect(x-s*.25,y-s*.25,s*1.5,s*1.5);g.fillStyle=`rgba(${color},${0.68*a})`;g.fillRect(x,y,s,s);g.fillStyle=`rgba(230,255,235,${0.12*a})`;g.fillRect(x+s*.28,y+s*.28,s*.45,s*.45);g.restore()}
function m2round(g,x,y,w,h,r){g.beginPath();g.roundRect(x,y,w,h,r);g.fill();g.stroke()}
function m2label(g,txt,x,y,a=.55){g.save();g.fillStyle=`rgba(190,255,205,${a})`;g.font='10px Consolas';g.fillText(txt,x,y);g.restore()}
function drawEmbeddedInverseCRT(g,w,h,on){
  m2clear(g,w,h,on);
  if(!on){g.save();g.fillStyle='rgba(95,255,150,.22)';g.font='bold 18px Consolas';g.textAlign='center';g.fillText('MONITOR 2 OFF',w/2,h/2);g.restore();return;}
  const mem=Array.from(SSEM.mem), mode=m2mode();
  if(mode==='baby_life')m2life(g,mem,w,h);
  else if(mode==='baby_scope')m2scope(g,mem,w,h);
  else if(mode==='baby_music')m2music(g,mem,w,h);
  else if(mode==='baby_radar')m2radar(g,mem,w,h);
  else if(mode==='baby_tennis')m2tennis(g,mem,w,h);
  else if(mode==='baby_maze')m2maze(g,mem,w,h);
  else if(mode==='manchester_starfield')m2starfield(g,mem,w,h);
  else if(mode==='baby_random')m2random(g,mem,w,h);
  else if(mode==='baby_diagnostic48')m2diagnostic(g,mem,w,h);
  else if(mode==='pacman_mini')m2pacman(g,mem,w,h); else if(mode==='invaders')m2invaders(g,mem,w,h); else if(mode==='virpet')m2pet(g,mem,w,h); else if(mode==='flash')m2flash(g,mem,w,h); else if(mode==='hcf')m2hcf(g,mem,w,h); else if(mode==='hfr989')m2hfr(g,mem,w,h); else if(mode==='primegen')m2prime(g,mem,w,h); else if(mode==='diffeqt')m2diff(g,mem,w,h); else if(mode==='intdiv')m2numeric(g,mem,w,h,[28,29,30,31]); else if(mode==='medclock')m2numeric(g,mem,w,h,[26,27,30,31]); else if(mode==='noodletimer')m2numeric(g,mem,w,h,[25,29,30,31]); else if(mode==='nightmare')m2nightmare(g,mem,w,h); else if(mode==='slide9')m2raster(g,mem,w,h,false); else m2raw(g,mem,w,h);
  m2noise(g,w,h);
  // ÚNICO BARRIDO CRT2: mantener esta línea solamente aquí.
  g.save();g.strokeStyle='rgba(110,255,160,.18)';g.lineWidth=1;g.beginPath();g.moveTo(0,(h*.12+((t*30)%Math.max(1,h*.76))));g.lineTo(w,(h*.12+((t*30)%Math.max(1,h*.76))));g.stroke();g.restore();
}
// RENDER RASTER ÚNICO Y AGRUPADO.
// Usado por RAW / DISPLAY PATTERN (slide9) / FLASH / NIGHTMARE.
// Nunca ejecuta save/restore ni shadowBlur por cada LED: construye una sola ruta
// para el halo y otra para el núcleo, reduciendo drásticamente el trabajo Canvas.
function m2drawRasterBatched(g,rows,w,h,options={}){
  const pad=Number(options.pad??16);
  const cell=Math.min((w-pad*2)/32,(h-pad*2)/32);
  const ox=(w-cell*32)/2,oy=(h-cell*32)/2;
  const invert=!!options.invert;
  const size=Math.max(1,cell*Number(options.size??.58));
  const alpha=Number(options.alpha??.55);

  g.save();
  g.globalCompositeOperation='lighter';
  g.fillStyle=`rgba(75,255,125,${Math.max(.08,alpha*.68)})`;
  g.shadowColor='rgb(95,255,145)';
  g.shadowBlur=Math.max(2,cell*1.35);
  g.beginPath();
  for(let y=0;y<32;y++){
    let row=(rows[y%rows.length]>>>0);
    if(invert)row=(~row)>>>0;
    for(let x=0;x<32;x++)if((row>>>x)&1)g.rect(ox+x*cell,oy+y*cell,size,size);
  }
  g.fill();

  g.shadowBlur=0;
  g.fillStyle=`rgba(185,255,205,${Math.max(.08,alpha*.58)})`;
  g.beginPath();
  const core=Math.max(1,size*.42),off=(size-core)*.5;
  for(let y=0;y<32;y++){
    let row=(rows[y%rows.length]>>>0);
    if(invert)row=(~row)>>>0;
    for(let x=0;x<32;x++)if((row>>>x)&1)g.rect(ox+x*cell+off,oy+y*cell+off,core,core);
  }
  g.fill();
  g.restore();
  return {cell,ox,oy};
}

// RAW: usa la memoria real. El indicador amarillo de CI se conserva fuera de la ruta de fósforo.
function m2raw(g,mem,w,h){
  const grid=m2drawRasterBatched(g,mem,w,h,{pad:14,size:.54,alpha:.55});
  g.strokeStyle='rgba(255,230,120,.42)';
  g.strokeRect(grid.ox,grid.oy+(SSEM.ci&31)*grid.cell,grid.cell*32,grid.cell);
}

// DISPLAY PATTERN y demás snapshots visuales: una sola composición agrupada.
function m2raster(g,rows,w,h,invert=false){
  m2drawRasterBatched(g,rows,w,h,{pad:16,size:.58,alpha:.55,invert});
}

// NIGHTMARE: genera la inversión animada y entrega la matriz al raster único.
function m2nightmare(g,mem,w,h){
  const pulse=(Math.floor(t*12)&1)?0x11111111:0;
  const rows=new Uint32Array(32);
  for(let y=0;y<32;y++)rows[y]=((mem[y]>>>0)^pulse)>>>0;
  m2drawRasterBatched(g,rows,w,h,{pad:16,size:.58,alpha:.56,invert:true});
}



// BABY PAC-MAN MINI: decoder de solo lectura.
function m2pacman(g,mem,w,h){
 const rt=global.BabyPacmanMiniRuntime||{},map=rt.map||[],MW=rt.width||12,MH=rt.height||10,pellets=rt.pellets||[];
 const state=mem[18]|0,pac=mem[19]|0,dir=mem[20]|0,ghost=mem[21]|0,mask=mem[23]>>>0,score=Math.abs(mem[24]|0);
 const margin=Math.max(12,Math.min(w,h)*.055);
 const cell=Math.min((w-margin*2)/MW,(h-margin*2)/MH);
 const ox=(w-cell*MW)/2,oy=(h-cell*MH)/2+cell*.18;
 if(state===0){m2label(g,'BABY PAC-MAN MINI',w*.20,h*.42,.82);m2label(g,'ENTER START',w*.33,h*.54,.68);m2label(g,'GHOST: BFS CHASE',w*.27,h*.64,.48);return}
 if(state===2){m2label(g,'MAZE CLEARED',w*.31,h*.50,.88);return}
 if(state===3){m2label(g,'GAME OVER',w*.34,h*.50,.88);return}
 // Laberinto más fino: líneas compactas, no bloques enormes.
 g.save();g.strokeStyle='rgba(65,255,120,.56)';g.lineWidth=Math.max(1,cell*.10);g.shadowBlur=4;g.shadowColor='#52ff80';
 for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(map[y]&&map[y][x]==='#')g.strokeRect(ox+x*cell+cell*.12,oy+y*cell+cell*.12,cell*.76,cell*.76);
 g.restore();
 for(let i=0;i<pellets.length;i++)if((mask>>>i)&1){let p=pellets[i],x=p%MW,y=Math.floor(p/MW);m2glow(g,ox+(x+.45)*cell,oy+(y+.45)*cell,Math.max(1,cell*.09),.50)}
 let px=pac%MW,py=Math.floor(pac/MW);
 g.save();g.fillStyle='rgba(255,230,110,.88)';g.shadowBlur=7;g.shadowColor='#ffe56e';
 let a=dir===0?-Math.PI/2:dir===1?0:dir===2?Math.PI/2:Math.PI,bite=(Math.floor(t*9)&1)?.48:.18;
 g.beginPath();g.moveTo(ox+(px+.5)*cell,oy+(py+.5)*cell);g.arc(ox+(px+.5)*cell,oy+(py+.5)*cell,cell*.24,a+bite,a+Math.PI*2-bite);g.closePath();g.fill();g.restore();
 let gx=ghost%MW,gy=Math.floor(ghost/MW);
 g.save();g.fillStyle='rgba(255,110,110,.80)';g.shadowBlur=7;g.shadowColor='#ff7373';
 g.beginPath();g.arc(ox+(gx+.5)*cell,oy+(gy+.46)*cell,cell*.23,Math.PI,0);
 g.lineTo(ox+(gx+.73)*cell,oy+(gy+.72)*cell);g.lineTo(ox+(gx+.61)*cell,oy+(gy+.63)*cell);g.lineTo(ox+(gx+.5)*cell,oy+(gy+.73)*cell);g.lineTo(ox+(gx+.39)*cell,oy+(gy+.63)*cell);g.lineTo(ox+(gx+.27)*cell,oy+(gy+.72)*cell);g.closePath();g.fill();g.restore();
 m2label(g,'SCORE '+score,Math.max(8,ox),Math.max(12,oy-cell*.15),.62);
}

// BABY INVADERS: decoder independiente de solo lectura.
// Interpreta las palabras 18..29; nunca modifica la memoria ni ejecuta lógica de juego.
function m2invaders(g,mem,w,h){
  const state=mem[18]|0,shipX=Math.max(0,Math.min(29,mem[19]|0));
  const shotOn=(mem[20]|0)!==0,shotX=mem[21]|0,shotY=mem[22]|0;
  const baseX=mem[23]|0,baseY=mem[24]|0,mask=(mem[26]>>>0)&0xfff,score=Math.abs(mem[28]|0);
  const cell=Math.min(w,h)/34,ox=(w-cell*32)/2,oy=(h-cell*32)/2;
  const px=(x,y,a=.72)=>m2glow(g,ox+x*cell,oy+y*cell,cell*.62,a);
  if(state===0){m2label(g,'BABY INVADERS *',w*.22,h*.42,.78);m2label(g,'ENTER START',w*.28,h*.54,.62);m2label(g,'ARROWS + SPACE',w*.22,h*.63,.48);return;}
  if(state===2){m2label(g,'VICTORY',w*.35,h*.50,.86);return;}
  if(state===3){m2label(g,'GAME OVER',w*.30,h*.50,.86);return;}
  // Marcianito compacto 3x3. Separación lógica: 6 columnas y 5 filas.
  const alien=[[1,0,1],[1,1,1],[0,1,0]];
  for(let i=0;i<12;i++)if((mask>>>i)&1){const row=Math.floor(i/4),col=i%4,sx=baseX+col*6,sy=baseY+row*5;for(let y=0;y<3;y++)for(let x=0;x<3;x++)if(alien[y][x])px(sx+x,sy+y,.56);}
  const ship=[[0,1,0],[1,1,1]];
  for(let y=0;y<2;y++)for(let x=0;x<3;x++)if(ship[y][x])px(shipX+x,29+y,.76);
  if(shotOn){px(shotX,shotY,.88);if(shotY<31)px(shotX,shotY+1,.45);}
  m2label(g,'SCORE '+score,8,13,.52);
}


// ---------------------------------------------------------------------------
// BIBLIOTECA EXPERIMENTAL PROTEGIDA CRT2
// ---------------------------------------------------------------------------
function suiteState(name){return global.BabySSEMLabSuite&&BabySSEMLabSuite.getState?BabySSEMLabSuite.getState(name):null}
function m2life(g,mem,w,h){
 const s=suiteState('baby_life');if(!s){m2label(g,'BABY LIFE · LOADING',w*.3,h*.5,.7);return}
 const cell=Math.min(w/s.w,h/s.h)*.72,ox=(w-cell*s.w)/2,oy=(h-cell*s.h)/2;
 for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++)if(s.cells[x+y*s.w])m2glow(g,ox+x*cell,oy+y*cell,cell*.55,.65);
 m2label(g,'GEN '+s.generation,10,14,.62);m2label(g,'CELLS '+(mem[20]|0),10,27,.42);
}
function m2scope(g,mem,w,h){
 const s=suiteState('baby_scope')||{freq:4,wave:0,phase:0};const names=['SINE','SQUARE','SAW','TRIANGLE'];
 m2label(g,'BABY SCOPE',10,14,.65);m2label(g,'WAVE '+names[s.wave],10,28,.48);m2label(g,'FREQ '+s.freq.toFixed(1),10,41,.48);
 for(let ch=0;ch<2;ch++){g.save();g.strokeStyle=ch?'rgba(80,255,135,.48)':'rgba(120,255,170,.78)';g.lineWidth=1.5;g.shadowBlur=5;g.shadowColor='#63ff91';g.beginPath();for(let i=0;i<180;i++){const x=w*.08+i*w*.84/179,p=(i/179)*Math.PI*6+s.phase*(ch?0.72:1);let v=s.wave===1?(Math.sin(p)>=0?1:-1):s.wave===2?(((p/Math.PI)%2+2)%2-1):s.wave===3?(2*Math.abs((((p/Math.PI)%2+2)%2)-1)-1):Math.sin(p);const y=h*(ch?.68:.36)-v*h*.10;if(i===0)g.moveTo(x,y);else g.lineTo(x,y)}g.stroke();g.restore()}
}
function m2music(g,mem,w,h){
 const s=suiteState('baby_music');if(!s)return;
 const rows=s.noteRows||[],cols=s.stepsPerPage||16,page=s.page||0;
 const left=w*.15,right=w*.94,top=h*.28,bottom=h*.82;
 const gw=right-left,gh=bottom-top,cw=gw/cols,ch=gh/Math.max(1,rows.length);

 global.BabyMusicGridGeometry={left,right,top,bottom,cw,ch,cols,rows:rows.length,page,w,h};

 m2label(g,'BABY MUSIC · MANCHESTER TONE LAB',w*.08,h*.09,.56);
 m2label(g,s.title||'CUSTOM POLYPHONIC GRID',w*.08,h*.16,.46);
 m2label(g,'TEMPO '+s.tempo+' · '+(s.playing?'PLAY':'PAUSED · LIGHT PEN EDIT')+' · POLY '+(s.maxPolyphony||4),w*.54,h*.16,.31);

 const buttons=[
   {x:w*.06,y:h*.205,ww:w*.12,hh:h*.055,label:'PLAY',id:'play'},
   {x:w*.20,y:h*.205,ww:w*.12,hh:h*.055,label:'PAUSE',id:'pause'},
   {x:w*.34,y:h*.205,ww:w*.14,hh:h*.055,label:'CLEAR',id:'clear'},
   {x:w*.50,y:h*.205,ww:w*.22,hh:h*.055,label:'FÜR ELISE',id:'fur'},
   {x:w*.75,y:h*.205,ww:w*.13,hh:h*.055,label:'BAR '+(page+1)+'/5',id:'page'}
 ];
 global.BabyMusicButtons=buttons;
 g.save();g.font='bold 8px Consolas';g.textBaseline='middle';g.textAlign='center';
 for(const b of buttons){
   const activeTransport=(b.id==='play'&&s.playing)||(b.id==='pause'&&!s.playing);
   g.strokeStyle=activeTransport?'rgba(255,225,110,.82)':'rgba(120,255,170,.45)';
   g.fillStyle=activeTransport?'rgba(62,48,12,.76)':'rgba(10,35,20,.72)';
   g.fillRect(b.x,b.y,b.ww,b.hh);g.strokeRect(b.x,b.y,b.ww,b.hh);
   g.fillStyle=activeTransport?'rgba(255,235,150,.95)':'rgba(180,255,205,.88)';
   g.fillText(b.label,b.x+b.ww/2,b.y+b.hh/2)
 }g.restore();

 g.save();g.fillStyle='rgba(3,12,7,.72)';g.fillRect(left,top,gw,gh);
 g.strokeStyle='rgba(70,255,125,.22)';g.lineWidth=1;
 for(let c=0;c<=cols;c++){const x=left+c*cw;g.beginPath();g.moveTo(x,top);g.lineTo(x,bottom);g.stroke()}
 for(let r=0;r<=rows.length;r++){const y=top+r*ch;g.beginPath();g.moveTo(left,y);g.lineTo(right,y);g.stroke()}
 g.strokeStyle='rgba(120,255,170,.42)';
 for(let c=0;c<=cols;c+=4){const x=left+c*cw;g.beginPath();g.moveTo(x,top);g.lineTo(x,bottom);g.stroke()}g.restore();

 for(let r=0;r<rows.length;r++)m2label(g,rows[r],w*.052,top+(r+.68)*ch,.27);

 const first=page*cols;
 for(let c=0;c<cols;c++){
   const chord=Array.isArray(s.steps[first+c])?s.steps[first+c]:[];
   for(const ev of chord){
     if(!ev||ev.row<0)continue;
     const x=left+c*cw,y=top+ev.row*ch,active=(first+c)===s.step;
     g.save();g.fillStyle=active?'rgba(255,228,105,.90)':'rgba(82,255,135,.65)';g.shadowBlur=active?10:5;g.shadowColor=active?'#ffe469':'#63ff91';g.fillRect(x+cw*.10,y+ch*.14,cw*.80,ch*.72);g.restore();
   }
 }
 const local=s.step-first;
 if(local>=0&&local<cols){const x=left+(local+.5)*cw;g.save();g.strokeStyle='rgba(255,225,110,.75)';g.lineWidth=1.5;g.shadowBlur=8;g.shadowColor='#ffe26b';g.beginPath();g.moveTo(x,top);g.lineTo(x,bottom);g.stroke();g.restore()}
 if(!s.playing)m2label(g,'PLAYHEAD FROZEN · EDIT GRID FREELY',w*.29,h*.865,.40);
 m2label(g,'LIGHT PEN · DRAG=MOVE/PAINT · DOUBLE CLICK=DELETE · MAX 4 VOICES',w*.19,h*.91,.31);
}
function m2radar(g,mem,w,h){
 const s=suiteState('baby_radar');if(!s)return;const cx=w/2,cy=h/2,r=Math.min(w,h)*.37;
 g.save();g.strokeStyle='rgba(80,255,130,.28)';g.lineWidth=1;for(let q=1;q<=4;q++){g.beginPath();g.arc(cx,cy,r*q/4,0,Math.PI*2);g.stroke()}g.beginPath();g.moveTo(cx-r,cy);g.lineTo(cx+r,cy);g.moveTo(cx,cy-r);g.lineTo(cx,cy+r);g.stroke();
 g.strokeStyle='rgba(90,255,140,.76)';g.shadowBlur=8;g.shadowColor='#63ff91';g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(s.sweep)*r,cy+Math.sin(s.sweep)*r);g.stroke();
 for(const a of s.targets){let d=Math.abs(Math.atan2(Math.sin(a.a-s.sweep),Math.cos(a.a-s.sweep)));if(d<.28)m2glow(g,cx+Math.cos(a.a)*r*a.r,cy+Math.sin(a.a)*r*a.r,3,a.p)}g.restore();m2label(g,'RANGE 100',10,14,.52);
}
function m2tennis(g,mem,w,h){
 const s=suiteState('baby_tennis');if(!s)return;if(s.state===0){m2label(g,'BABY TENNIS',w*.37,h*.44,.75);m2label(g,'ENTER START · W/S · UP/DOWN',w*.24,h*.56,.50);return}
 g.strokeStyle='rgba(90,255,140,.28)';g.setLineDash([4,5]);g.beginPath();g.moveTo(w/2,h*.12);g.lineTo(w/2,h*.88);g.stroke();g.setLineDash([]);
 g.fillStyle='rgba(100,255,145,.70)';g.shadowBlur=7;g.shadowColor='#63ff91';g.fillRect(w*.055,h*s.left-h*.09,4,h*.18);g.fillRect(w*.94,h*s.right-h*.09,4,h*.18);m2glow(g,w*s.bx,h*s.by,4,.85);g.shadowBlur=0;
 m2label(g,String(s.lscore).padStart(2,'0'),w*.27,h*.13,.72);m2label(g,String(s.rscore).padStart(2,'0'),w*.70,h*.13,.72);
}
function m2maze(g,mem,w,h){
 const s=suiteState('baby_maze');if(!s)return;const rows=s.map,H=rows.length,W=rows[0].length,cell=Math.min(w/W,h/H)*.76,ox=(w-cell*W)/2,oy=(h-cell*H)/2;
 g.strokeStyle='rgba(70,255,125,.58)';g.lineWidth=Math.max(1,cell*.10);g.shadowBlur=4;g.shadowColor='#63ff91';
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(rows[y][x]==='#')g.strokeRect(ox+x*cell,oy+y*cell,cell*.94,cell*.94);
 m2glow(g,ox+(s.goalX+.35)*cell,oy+(s.goalY+.35)*cell,cell*.26,.7,'255,230,110');m2glow(g,ox+(s.x+.30)*cell,oy+(s.y+.30)*cell,cell*.35,.85);
 m2label(g,'MOVES '+s.moves,10,14,.48);
}
function m2starfield(g,mem,w,h){
 const s=suiteState('manchester_starfield');if(!s)return;const cx=w/2,cy=h/2;
 for(const a of s.stars){const k=.36/Math.max(.04,a.z),x=cx+a.x*w*.20*k,y=cy+a.y*h*.20*k;if(x>2&&y>2&&x<w-2&&y<h-2){const sz=Math.max(1,Math.min(5,(1-a.z)*4));m2glow(g,x,y,sz,.35+(1-a.z)*.55)}}
 m2label(g,'MANCHESTER STARFIELD',10,14,.45);
}
function m2random(g,mem,w,h){
 const s=suiteState('baby_random');if(!s)return;const ox=w*.52,oy=h*.18,sz=Math.min(w*.40,h*.68);
 g.strokeStyle='rgba(90,255,140,.40)';g.strokeRect(ox,oy,sz,sz);g.beginPath();g.arc(ox,oy+sz,sz,-Math.PI/2,0);g.stroke();
 for(const p of s.points){g.fillStyle=p.hit?'rgba(100,255,145,.48)':'rgba(255,220,120,.38)';g.fillRect(ox+p.x*sz,oy+(1-p.y)*sz,1.4,1.4)}
 const pi=s.samples?4*s.hits/s.samples:0;m2label(g,'SAMPLES '+s.samples,w*.08,h*.28,.62);m2label(g,'HITS '+s.hits,w*.08,h*.37,.55);m2label(g,'PI ≈ '+pi.toFixed(5),w*.08,h*.50,.76);
}
function m2diagnostic(g,mem,w,h){
 const s=suiteState('baby_diagnostic48');if(!s)return;let y=h*.20;
 m2label(g,'BABY DIAGNOSTIC 48',w*.22,h*.11,.72);
 for(let i=0;i<s.checks.length;i++){const pass=i<s.index;m2label(g,s.checks[i].padEnd(15,'.')+' '+(pass?'PASS':'TEST'),w*.18,y+i*h*.075,pass?.75:.33)}
 if(s.index>=s.checks.length)m2label(g,'SYSTEM READY',w*.32,h*.84,.88);
}

// VIRTUAL PET: decoder propio optimizado.
// Antes ejecutaba save/restore + shadowBlur por cada celda; ahora agrupa todo el cuerpo
// en dos rutas Canvas y conserva ojos/boca en una sola pasada adicional.
function m2pet(g,mem,w,h){
  const cx=w/2,cy=h*.50,cell=Math.min(w,h)/23,ox=cx-cell*8,oy=cy-cell*8;
  const beat=Math.floor(t*4)%2;
  const words=[mem[30]|0,mem[31]|0,mem[28]|0,mem[29]|0];
  const size=cell*.78;

  g.save();
  g.globalCompositeOperation='lighter';
  g.fillStyle='rgba(65,255,120,.34)';
  g.shadowColor='rgb(95,255,145)';
  g.shadowBlur=Math.max(3,cell*.9);
  g.beginPath();
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    const src=words[(Math.floor(y/4)+beat)%words.length]>>>0;
    const b=m2bit(src,(x+(y%4)*4)&31);
    const body=((x-7.5)*(x-7.5)/52+(y-8)*(y-8)/44)<1;
    const ear=(y<5&&(Math.abs(x-4)<2||Math.abs(x-11)<2));
    const foot=(y>12&&(Math.abs(x-5)<2||Math.abs(x-10)<2));
    const tail=(y>8&&y<12&&x>12&&(b||beat));
    if(body||ear||foot||tail)g.rect(ox+x*cell,oy+y*cell,size,size);
  }
  g.fill();

  g.shadowBlur=0;
  g.fillStyle='rgba(190,255,205,.38)';
  g.beginPath();
  const core=size*.42,off=(size-core)*.5;
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    const src=words[(Math.floor(y/4)+beat)%words.length]>>>0;
    const b=m2bit(src,(x+(y%4)*4)&31);
    const body=((x-7.5)*(x-7.5)/52+(y-8)*(y-8)/44)<1;
    const ear=(y<5&&(Math.abs(x-4)<2||Math.abs(x-11)<2));
    const foot=(y>12&&(Math.abs(x-5)<2||Math.abs(x-10)<2));
    const tail=(y>8&&y<12&&x>12&&(b||beat));
    if(body||ear||foot||tail)g.rect(ox+x*cell+off,oy+y*cell+off,core,core);
  }
  g.fill();

  g.shadowBlur=Math.max(4,cell*.8);
  g.shadowColor='#ffe680';
  g.fillStyle='rgba(255,230,120,.76)';
  g.beginPath();
  for(const [x,y] of [[5,7],[10,7]])g.arc(ox+(x+.5)*cell,oy+(y+.5)*cell,cell*.28,0,Math.PI*2);
  g.fill();
  g.strokeStyle='rgba(255,230,120,.62)';
  g.lineWidth=Math.max(1,cell*.12);
  g.beginPath();
  g.moveTo(ox+6*cell,oy+10.5*cell);
  g.quadraticCurveTo(ox+8*cell,oy+(beat?11.3:10.1)*cell,ox+10*cell,oy+10.5*cell);
  g.stroke();
  g.restore();
}
// FLASH PATTERN: calcula 32 palabras una vez y usa el raster agrupado compartido.
function m2flash(g,mem,w,h){
  const rows=new Uint32Array(32);
  const phase=Math.floor(t*12);
  for(let i=0;i<32;i++){
    const sh=(phase+i)&7,base=mem[i]>>>0;
    rows[i]=sh?(((base<<sh)|(base>>>(32-sh)))>>>0):base;
  }
  m2drawRasterBatched(g,rows,w,h,{pad:16,size:.58,alpha:.55});
}
function m2hcf(g,mem,w,h){let vals=[['A',Math.abs(mem[30]|0)],['B',Math.abs(mem[31]|0)],['TMP',Math.abs(mem[29]|0)],['ACC',Math.abs(SSEM.acc|0)]],mx=Math.max(1,...vals.map(v=>v[1]));let x=w*.12,y=h*.25,bw=w*.76,bh=h*.09;vals.forEach((it,i)=>{g.strokeStyle='rgba(120,255,160,.25)';g.strokeRect(x,y+i*bh*1.6,bw,bh);g.fillStyle='rgba(80,255,130,.62)';g.shadowBlur=8;g.shadowColor='#63ff83';g.fillRect(x,y+i*bh*1.6,bw*Math.min(1,it[1]/mx),bh);g.shadowBlur=0;m2label(g,`${it[0]} ${it[1]}`,x+7,y+i*bh*1.6+bh*.65,.75)})}
function m2hfr(g,mem,w,h){let cx=w/2,cy=h/2,r=Math.min(w,h)*.25,val=Math.abs(mem[20]|0),p=(val%989)/989;g.lineWidth=14;g.strokeStyle='rgba(100,255,140,.20)';g.beginPath();g.arc(cx,cy,r,0,7);g.stroke();g.strokeStyle='rgba(100,255,140,.72)';g.shadowBlur=12;g.shadowColor='#63ff83';g.beginPath();g.arc(cx,cy,r,-Math.PI/2,-Math.PI/2+p*7);g.stroke();g.shadowBlur=0;g.fillStyle='rgba(220,255,225,.78)';g.font='bold 30px Consolas';g.textAlign='center';g.fillText(String(val),cx,cy+10)}
function m2prime(g,mem,w,h){let cell=Math.min(w,h)/18,ox=w/2-cell*8,oy=h/2-cell*8,n=Math.abs(mem[21]|0)||1,d=Math.abs(mem[22]|0)||1,mark=Math.abs(mem[23]|0);for(let y=0;y<16;y++)for(let x=0;x<16;x++){let v=y*16+x+1,on=(v===n||v===d||v===mark||m2isPrime(v));if(on)m2glow(g,ox+x*cell,oy+y*cell,cell*.66,v===n?.78:.42,v===n?'255,230,120':'100,255,140')}}
function m2isPrime(n){if(n<2)return false;for(let i=2;i*i<=n;i++)if(n%i===0)return false;return true}
function m2diff(g,mem,w,h){let vals=[mem[8]|0,mem[12]|0,mem[22]|0,mem[28]|0,mem[29]|0,mem[30]|0,SSEM.acc|0],mx=Math.max(1,...vals.map(Math.abs));g.strokeStyle='rgba(100,255,140,.72)';g.shadowBlur=10;g.shadowColor='#63ff83';g.beginPath();for(let i=0;i<120;i++){let v=vals[i%vals.length]/mx,yy=h*.5+Math.sin(i*.25+t*2+v)*h*.16+v*h*.12,xx=w*.08+i*w*.84/119;if(i===0)g.moveTo(xx,yy);else g.lineTo(xx,yy)}g.stroke();g.shadowBlur=0}
function m2numeric(g,mem,w,h,words){let text=words.map(i=>Math.abs(mem[i]|0).toString().slice(-2).padStart(2,'0')).join(':');g.fillStyle='rgba(85,255,135,.14)';g.strokeStyle='rgba(100,255,140,.32)';m2round(g,w*.08,h*.32,w*.84,h*.30,10);g.fillStyle='rgba(110,255,150,.78)';g.font=`bold ${Math.max(18,Math.min(42,w/8))}px Consolas`;g.textAlign='center';g.shadowBlur=12;g.shadowColor='#63ff83';g.fillText(text,w/2,h*.52);g.shadowBlur=0}
function m2noise(g,w,h){for(let i=0;i<Math.floor(w*h/2400);i++){g.fillStyle=`rgba(80,255,120,${Math.random()*.08})`;g.fillRect(Math.random()*w,Math.random()*h,1,1)}}


  decoder.render = function renderDecoder(context, width, height, enabled, state) {
    SSEM = state.machine;
    t = state.time;
    currentProgram = state.currentProgram;
    drawEmbeddedInverseCRT(context, width, height, enabled);
  };
})(window);
