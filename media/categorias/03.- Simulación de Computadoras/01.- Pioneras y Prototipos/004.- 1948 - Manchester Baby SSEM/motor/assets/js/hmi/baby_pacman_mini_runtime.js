// RESPONSABILIDAD: teclado y lógica de BABY PAC-MAN MINI.
// V2: laberinto 12x10, sprites compactos y fantasma con persecución BFS real.
(function(global){'use strict';
const W={state:18,pac:19,dir:20,ghost:21,route:22,mask:23,score:24,input:25,timer:26,left:27,reserve:28,signature:29};
const MAP=[
'############',
'#..........#',
'#.##.##.##.#',
'#..........#',
'#.##....##.#',
'#....##....#',
'###.#..#.###',
'#..........#',
'#.###..###.#',
'############'
];
const MW=12,MH=10;
const start=13,ghostStart=94;
const allOpen=[];for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(MAP[y][x]==='.')allOpen.push(x+y*MW);
// 30 puntos máximo para mantener máscara en una palabra de 32 bits.
const pellets=allOpen.filter(p=>p!==start&&p!==ghostStart).filter((p,i)=>i%2===0).slice(0,30);
const keys={up:false,right:false,down:false,left:false,start:false};
const clock={program:'',move:0,ghost:0,startLatch:false};
function pname(){try{return String(currentProgram||SSEM.programName||'').toLowerCase()}catch(e){return ''}}
function active(){return pname().includes('pacman_mini')||pname().includes('pacman mini')}
function input(){let v=(keys.up?1:0)|(keys.right?2:0)|(keys.down?4:0)|(keys.left?8:0)|(keys.start?16:0);if(global.SSEM)SSEM.mem[W.input]=v}
function reset(wait){const m=SSEM.mem;m[W.state]=wait?0:1;m[W.pac]=start;m[W.dir]=2;m[W.ghost]=ghostStart;m[W.route]=0;m[W.mask]=pellets.length===32?-1:((1<<pellets.length)-1);m[W.score]=0;m[W.input]=0;m[W.timer]=0;m[W.left]=pellets.length;m[W.reserve]=0;m[W.signature]=1346457165}
function editing(e){return e.target?.closest?.('input,textarea,select,[contenteditable=true],[role=textbox]')||e.altKey||e.ctrlKey||e.metaKey}
let queued=new Set();
function clearKeys(){queued.clear();for(const k of Object.keys(keys))keys[k]=false;clock.startLatch=false;clock.fireLatch=false}
global.addEventListener('blur',clearKeys);
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearKeys()});
function key(e,on){
 if(on&&editing(e))return;
 if(!on&&editing(e)){clearKeys();return}
 if(on&&!e.repeat&&active()&&SSEM.power&&SSEM.running&&!SSEM.halted){
 const k=({ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Space:'fire',Enter:'start'})[e.code];
 if(k&&k in keys)queued.add(k);
 }
if(!active())return;let ok=true;if(e.code==='ArrowUp')keys.up=on;else if(e.code==='ArrowRight')keys.right=on;else if(e.code==='ArrowDown')keys.down=on;else if(e.code==='ArrowLeft')keys.left=on;else if(e.code==='Enter')keys.start=on;else ok=false;if(ok){e.preventDefault();input()}}
document.addEventListener('keydown',e=>key(e,true),{passive:false});document.addEventListener('keyup',e=>key(e,false),{passive:false});
function xy(p){return [p%MW,Math.floor(p/MW)]}
function valid(p){const [x,y]=xy(p);return !!(MAP[y]&&MAP[y][x]==='.')}
function move(p,d){const [x,y]=xy(p);const nx=x+(d===1?1:d===3?-1:0),ny=y+(d===2?1:d===0?-1:0);if(nx<0||ny<0||nx>=MW||ny>=MH)return p;const np=nx+ny*MW;return valid(np)?np:p}
function eat(){const m=SSEM.mem,p=m[W.pac]|0;for(let i=0;i<pellets.length;i++)if(pellets[i]===p&&((m[W.mask]>>>i)&1)){m[W.mask]&=~(1<<i);m[W.score]=(m[W.score]|0)+10;m[W.left]=(m[W.left]|0)-1;if((m[W.left]|0)<=0)m[W.state]=2;break}}
function collide(){if((SSEM.mem[W.pac]|0)===(SSEM.mem[W.ghost]|0))SSEM.mem[W.state]=3}
// Distancia BFS desde una casilla al Pac-Man. El fantasma NO usa patrulla prefijada.
function bfsDistance(from,target){
  if(from===target)return 0;
  const q=[from],dist=new Int16Array(MW*MH);dist.fill(-1);dist[from]=0;
  for(let qi=0;qi<q.length;qi++){const p=q[qi],d=dist[p]+1;for(let dir=0;dir<4;dir++){const n=move(p,dir);if(n!==p&&dist[n]<0){if(n===target)return d;dist[n]=d;q.push(n)}}}
  return 999;
}
function chase(){
  const m=SSEM.mem,g=m[W.ghost]|0,target=m[W.pac]|0;
  let best=g,bestD=999;
  const options=[];
  for(let dir=0;dir<4;dir++){const n=move(g,dir);if(n!==g&&!options.includes(n))options.push(n)}
  for(const n of options){const d=bfsDistance(n,target);if(d<bestD){bestD=d;best=n}}
  if(best!==g)m[W.ghost]=best;
  m[W.route]=(m[W.route]|0)+1;
}
function update(now){requestAnimationFrame(update);if(!global.SSEM||!active()||!SSEM.power){clearKeys();clock.program='';return}const p=pname();if(clock.program!==p){clock.program=p;reset(true)}input();if(queued.delete('start')||(keys.start&&!clock.startLatch)){reset(false);clock.startLatch=true}if(!keys.start)clock.startLatch=false;if(!SSEM.power||!SSEM.running||SSEM.halted||(SSEM.mem[W.state]|0)!==1)return;
if(now-clock.move>105){let dir=['up','right','down','left'].findIndex(k=>queued.has(k)||keys[k]);for(let k of ['up','right','down','left'])queued.delete(k);if(dir>=0){const old=SSEM.mem[W.pac]|0,np=move(old,dir);if(np!==old){SSEM.mem[W.pac]=np;SSEM.mem[W.dir]=dir;eat();collide()}}clock.move=now}
if(now-clock.ghost>260){chase();SSEM.mem[W.timer]=(SSEM.mem[W.timer]|0)+1;collide();clock.ghost=now}}
requestAnimationFrame(update);
global.BabyPacmanMiniRuntime={reset:()=>reset(true),words:W,map:MAP,width:MW,height:MH,pellets,bfsDistance};
})(window);
