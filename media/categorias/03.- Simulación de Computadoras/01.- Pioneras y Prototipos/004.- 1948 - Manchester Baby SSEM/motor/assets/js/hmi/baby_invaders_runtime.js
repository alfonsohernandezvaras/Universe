// RESPONSABILIDAD DEL ARCHIVO: teclado y lógica de juego de BABY INVADERS.
// INTERFAZ: escribe exclusivamente las palabras 18..29; el decoder solo las dibuja.
(function(global){
  'use strict';
  const WORD={state:18,shipX:19,shotOn:20,shotX:21,shotY:22,alienX:23,alienY:24,direction:25,mask:26,timer:27,score:28,input:29};
  const keys={left:false,right:false,fire:false,start:false};
  const clock={last:0,ship:0,shot:0,alien:0,fireLatch:false,startLatch:false,program:''};

  function programName(){try{return String(currentProgram||SSEM.programName||'').toLowerCase();}catch(e){return String(global.SSEM&&SSEM.programName||'').toLowerCase();}}
  function active(){return programName().includes('invaders');}
  function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
  function setInput(){
    if(!global.SSEM)return;
    let v=(keys.left?1:0)|(keys.right?2:0)|(keys.fire?4:0)|(keys.start?8:0);
    SSEM.mem[WORD.input]=v|0;
  }
  function resetGame(waiting){
    const m=SSEM.mem;
    m[WORD.state]=waiting?0:1;m[WORD.shipX]=14;m[WORD.shotOn]=0;m[WORD.shotX]=0;m[WORD.shotY]=27;
    m[WORD.alienX]=3;m[WORD.alienY]=3;m[WORD.direction]=1;m[WORD.mask]=0x0fff;m[WORD.timer]=0;m[WORD.score]=0;m[WORD.input]=0;
  }
  function editing(e){return e.target?.closest?.('input,textarea,select,[contenteditable=true],[role=textbox]')||e.altKey||e.ctrlKey||e.metaKey}
let queued=new Set();
function clearKeys(){queued.clear();for(const k of Object.keys(keys))keys[k]=false;clock.startLatch=false;clock.fireLatch=false}
global.addEventListener('blur',clearKeys);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearKeys()});
function onKey(e,on){
 if(on&&editing(e))return;
 if(!on&&editing(e)){clearKeys();return}
 if(on&&!e.repeat&&active()&&SSEM.power&&SSEM.running&&!SSEM.halted){
 const k=({ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Space:'fire',Enter:'start'})[e.code];
 if(k&&k in keys)queued.add(k);
 }

    if(!active())return;
    let used=true;
    if(e.code==='ArrowLeft')keys.left=on;else if(e.code==='ArrowRight')keys.right=on;else if(e.code==='Space')keys.fire=on;else if(e.code==='Enter')keys.start=on;else used=false;
    if(used){e.preventDefault();setInput();}
  }
  document.addEventListener('keydown',e=>onKey(e,true),{passive:false});
  document.addEventListener('keyup',e=>onKey(e,false),{passive:false});
  

  function hitTest(){
    const m=SSEM.mem, sx=m[WORD.shotX]|0,sy=m[WORD.shotY]|0,bx=m[WORD.alienX]|0,by=m[WORD.alienY]|0;
    let mask=(m[WORD.mask]>>>0)&0xfff;
    for(let i=0;i<12;i++){
      if(!((mask>>>i)&1))continue;
      const row=(i/4)|0,col=i%4,ax=bx+col*6,ay=by+row*5;
      if(sx>=ax&&sx<ax+3&&sy>=ay&&sy<ay+3){mask&=~(1<<i);m[WORD.mask]=mask|0;m[WORD.shotOn]=0;m[WORD.score]=(m[WORD.score]|0)+10;if(mask===0)m[WORD.state]=2;return;}
    }
  }
  function update(now){
    requestAnimationFrame(update);
    if(!global.SSEM||!active()||!SSEM.power){clearKeys();clock.program='';return;}
    const p=programName();if(clock.program!==p){clock.program=p;resetGame(true);clock.last=now;}
    setInput();
    const m=SSEM.mem,state=m[WORD.state]|0;
    if(queued.delete('start')||(keys.start&&!clock.startLatch)){resetGame(false);clock.startLatch=true;}
    if(!keys.start)clock.startLatch=false;
    if(!SSEM.running||SSEM.halted||!SSEM.power)return;
    if(state!==1)return;

    if(now-clock.ship>=85){
      let x=m[WORD.shipX]|0;let left=queued.delete('left')||keys.left,right=queued.delete('right')||keys.right;if(left&&!right)x--;if(right&&!left)x++;m[WORD.shipX]=clamp(x,0,29);clock.ship=now;
    }
    if((queued.delete("fire")||(keys.fire&&!clock.fireLatch))&&!(m[WORD.shotOn]|0)){m[WORD.shotOn]=1;m[WORD.shotX]=(m[WORD.shipX]|0)+1;m[WORD.shotY]=27;clock.fireLatch=true;}
    if(!keys.fire)clock.fireLatch=false;
    if((m[WORD.shotOn]|0)&&now-clock.shot>=72){m[WORD.shotY]=(m[WORD.shotY]|0)-1;if((m[WORD.shotY]|0)<0)m[WORD.shotOn]=0;else hitTest();clock.shot=now;}
    if(now-clock.alien>=430){
      let x=m[WORD.alienX]|0,y=m[WORD.alienY]|0,dir=(m[WORD.direction]|0)?1:-1;
      x+=dir;
      if(x<=0||x>=11){x=clamp(x,0,11);dir=-dir;y++;}
      m[WORD.alienX]=x;m[WORD.alienY]=y;m[WORD.direction]=dir>0?1:0;m[WORD.timer]=(m[WORD.timer]|0)+1;
      if(y+12>=28)m[WORD.state]=3;
      clock.alien=now;
    }
  }
  requestAnimationFrame(update);
  global.BabyInvadersRuntime={reset:()=>resetGame(true),keys,words:WORD};
})(window);
