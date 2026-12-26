function r24TextInput(e){return e.target?.closest?.('input,textarea,select,[contenteditable=true],[role=textbox]')||e.altKey||e.ctrlKey||e.metaKey}
// RESPONSABILIDAD: runtimes de la biblioteca experimental protegida CRT2.
// Todos estos programas son oficiales / solo lectura. El runtime actualiza telemetría
// en palabras 18..30 mientras el procesador Baby continúa ejecutando el lazo ASM.
(function(global){
'use strict';

const suite={};
const states={};
const keys={up:false,down:false,left:false,right:false,w:false,s:false,enter:false};
let lastProgram='', lastTick=0, audioCtx=null, musicOsc=null, musicGain=null, musicStep=-1;

function pname(){try{return String(global.currentProgram||(global.SSEM&&SSEM.programName)||'').toLowerCase().replace(/\.asm|\.snp/g,'')}catch(e){return ''}}
function powered(){return !!(global.SSEM&&SSEM.power&&global.SSEM_HW&&SSEM_HW.machineLoaded)}
function running(){return powered()&&SSEM.running&&!SSEM.halted}

function key(e,on){if(on&&r24TextInput(e))return;
  let handled=true;
  if(e.code==='ArrowUp')keys.up=on;
  else if(e.code==='ArrowDown')keys.down=on;
  else if(e.code==='ArrowLeft')keys.left=on;
  else if(e.code==='ArrowRight')keys.right=on;
  else if(e.code==='KeyW')keys.w=on;
  else if(e.code==='KeyS')keys.s=on;
  else if(e.code==='Enter')keys.enter=on;
  else handled=false;
  if(handled&&/^baby_|^manchester_/.test(pname()))e.preventDefault();
}
document.addEventListener('keydown',e=>key(e,true),{passive:false});
document.addEventListener('keyup',e=>key(e,false),{passive:false});

function mem(i,v){if(global.SSEM&&v!==undefined)SSEM.mem[i]=v|0;return global.SSEM?SSEM.mem[i]|0:0}
function seeded(n){let x=n|0;return()=>{x=Math.imul(x^x>>>15,1|x);x^=x+Math.imul(x^x>>>7,61|x);return ((x^x>>>14)>>>0)/4294967296}}
function init(name){
  if(name==='baby_life') initLife();
  else if(name==='baby_scope') states[name]={freq:4,wave:0,phase:0};
  else if(name==='baby_music') initMusic();
  else if(name==='baby_radar') initRadar();
  else if(name==='baby_tennis') initTennis();
  else if(name==='baby_maze') initMaze();
  else if(name==='manchester_starfield') initStars();
  else if(name==='baby_random') initRandom();
  else if(name==='baby_diagnostic48') states[name]={index:0,last:0,checks:['STORE','ACCUMULATOR','CONTROL','WILLIAMS TUBE','CRT 2','I/O','SOUND UNIT']};
}
function initLife(){
  const rnd=seeded(19480621),w=16,h=12,cells=new Uint8Array(w*h);
  for(let i=0;i<cells.length;i++)cells[i]=rnd()>.69?1:0;
  states.baby_life={w,h,cells,generation:0,last:0,enterLatch:false};
}
function initRadar(){
  const rnd=seeded(4051);
  states.baby_radar={sweep:0,targets:Array.from({length:8},()=>({a:rnd()*Math.PI*2,r:.18+rnd()*.72,p:.35+rnd()*.65}))};
}
function initMusic(){
  const noteRows=['B5','A#5','A5','G#5','G5','F#5','F5','E5','D#5','D5','C#5','C5'];
  const midiFor={C5:72,'C#5':73,D5:74,'D#5':75,E5:76,F5:77,'F#5':78,G5:79,'G#5':80,A5:81,'A#5':82,B5:83};
  const makeNote=n=>n?({name:n,row:noteRows.indexOf(n),midi:midiFor[n]||76,gate:.72}):null;

  // Five 16-step bars. This is an LB01 arrangement, not a MIDI transcription:
  // the famous opening motif is extended into an 80-step cyclic demonstration.
  const bars=[
    ['E5','D#5','E5','D#5','E5','B5','D5','C5','A5',null,'C5','E5','A5','B5',null,'E5'],
    ['G#5','B5','C5',null,'E5','E5','D#5','E5','D#5','E5','B5','D5','C5','A5',null,'C5'],
    ['E5','A5','B5',null,'E5','C5','B5','A5',null,'B5','C5','D5','E5',null,'G5','F5'],
    ['E5','D5','C5',null,'E5','D5','C5','B5',null,'E5','D#5','E5','B5','D5','C5','A5'],
    ['C5','E5','A5','B5',null,'E5','G#5','B5','C5',null,'E5','D#5','E5','D#5','E5',null]
  ];
  const melody=bars.flat();

  // Sparse accompaniment keeps the four-voice hardware character.
  const harmony=melody.map((m,i)=>{
    const beat=i%16, bar=Math.floor(i/16);
    if(!m)return [];
    if(beat%4===0) return bar%2===0?['C5','G5']:['C5','E5'];
    if(beat%4===2) return ['C5'];
    if(beat%4===3 && (bar===2||bar===4)) return ['E5'];
    return [];
  });

  const steps=melody.map((m,i)=>{
    const chord=[];
    if(m)chord.push(makeNote(m));
    for(const n of harmony[i]){
      if(chord.length>=4)break;
      if(n!==m&&!chord.some(x=>x.name===n))chord.push(makeNote(n));
    }
    chord.sort((a,b)=>a.row-b.row);
    return chord;
  });

  states.baby_music={
    step:-1,pausedStep:-1,last:0,tempo:106,playing:true,
    noteRows,midiFor,steps,
    page:0,stepsPerPage:16,totalBars:5,
    title:'FÜR ELISE · BEETHOVEN · 5 BAR LOOP',
    preset:'fur_elise_poly_5bar',lastMidi:0,maxPolyphony:4,makeNote
  };
}
function initTennis(){
  states.baby_tennis={state:0,left:.5,right:.5,bx:.5,by:.5,vx:.34,vy:.22,lscore:0,rscore:0,enterLatch:false};
}
const MAZE=[
'###############',
'#.....#.......#',
'#.###.#.#####.#',
'#.#...#.....#.#',
'#.#.#####.#.#.#',
'#.#.....#.#...#',
'#.#####.#.###.#',
'#.....#.#.....#',
'###.#.#.#####.#',
'#...#.........#',
'###############'
];
function initMaze(){
  states.baby_maze={map:MAZE,x:1,y:1,goalX:13,goalY:9,moves:0,last:0,keyLatch:''};
}
function initStars(){
  const rnd=seeded(1948);
  states.manchester_starfield={stars:Array.from({length:76},()=>({x:rnd()*2-1,y:rnd()*2-1,z:.08+rnd()*.92}))};
}
function initRandom(){
  states.baby_random={samples:0,hits:0,points:[],rnd:seeded(314159)};
}
function waveValue(kind,p){
  if(kind===0)return Math.sin(p);
  if(kind===1)return Math.sin(p)>=0?1:-1;
  if(kind===2)return ((p/Math.PI)%2+2)%2-1;
  return 2*Math.abs((((p/Math.PI)%2+2)%2)-1)-1;
}
function life(now,s){
  if(keys.enter&&!s.enterLatch){initLife();s=states.baby_life;s.enterLatch=true}
  if(!keys.enter)s.enterLatch=false;
  if(!running()||now-s.last<150)return;
  s.last=now;
  const n=new Uint8Array(s.cells.length);
  for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++){
    let c=0;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy){
      const xx=(x+dx+s.w)%s.w,yy=(y+dy+s.h)%s.h;c+=s.cells[xx+yy*s.w];
    }
    const a=s.cells[x+y*s.w];n[x+y*s.w]=(c===3||(a&&c===2))?1:0;
  }
  s.cells=n;s.generation++;
  let count=0,hash=0;for(let i=0;i<n.length;i++){count+=n[i];if(n[i])hash=((hash<<5)-hash+i)|0}
  mem(19,s.generation);mem(20,count);mem(21,hash);
}
function scope(now,s){
  if(!running())return;
  if(keys.right)s.freq=Math.min(12,s.freq+.03);
  if(keys.left)s.freq=Math.max(.5,s.freq-.03);
  if(keys.up&&!s.upLatch){s.wave=(s.wave+1)%4;s.upLatch=true}
  if(!keys.up)s.upLatch=false;
  s.phase=now*.001*s.freq*Math.PI*2;
  mem(19,Math.round(s.freq*100));mem(20,s.wave);mem(21,Math.round(waveValue(s.wave,s.phase)*10000));
}
function music(now,s){
  // El PLAY/PAUSE del Tone Lab es LOCAL al CRT2:
  // no cambia SSEM.running ni detiene la máquina.
  if(!running())return;

  if(!s.playing){
    // congelar la guía/playhead exactamente en el paso actual
    s.pausedStep=s.step;
    return;
  }

  if(s.pausedStep>=0){
    // al reanudar, continuar desde donde quedó detenida sin salto temporal
    s.step=s.pausedStep;
    s.pausedStep=-1;
    s.last=now;
  }

  const stepMs=60000/Math.max(40,s.tempo)/2;
  if(now-s.last<stepMs)return;
  s.last=now;
  s.step=(s.step+1)%s.steps.length;
  s.page=Math.floor(s.step/s.stepsPerPage);

  const chord=Array.isArray(s.steps[s.step])?s.steps[s.step].slice(0,s.maxPolyphony||4):[];
  mem(19,s.step);
  mem(20,s.tempo);
  mem(22,s.page);
  mem(23,chord.length);
  mem(21,chord.length?chord[0].midi:0);
  mem(24,chord.length>1?chord[1].midi:0);
  mem(25,chord.length>2?chord[2].midi:0);
  mem(26,chord.length>3?chord[3].midi:0);

  if(!chord.length)return;

  // TODA la síntesis musical pasa por BABY SOUND UNIT / modo TONES.
  // El Tone Lab solo entrega las frecuencias que corresponden al patrón.
  const sound=global.BabySoundUnit;
  if(sound&&typeof sound.playChord==='function'){
    const freqs=chord.map(ev=>440*Math.pow(2,(ev.midi-69)/12));
    sound.playChord(freqs,stepMs/1000*.74,{
      leadType:'square',
      harmonyType:'triangle',
      leadVolume:.050,
      harmonyVolume:.027
    });
  }
}
function radar(now,s){
  if(!running())return;
  s.sweep=(now*.00055)%(Math.PI*2);mem(19,Math.round(s.sweep*10000));mem(20,100);
}
function tennis(now,s,dt){
  if(keys.enter&&!s.enterLatch){s.state=1;s.bx=.5;s.by=.5;s.vx=(Math.random()>.5?.34:-.34);s.vy=.22;s.enterLatch=true}
  if(!keys.enter)s.enterLatch=false;
  if(!running()||s.state!==1)return;
  const speed=1.25*dt;
  if(keys.w)s.left-=speed;if(keys.s)s.left+=speed;if(keys.up)s.right-=speed;if(keys.down)s.right+=speed;
  s.left=Math.max(.12,Math.min(.88,s.left));s.right=Math.max(.12,Math.min(.88,s.right));
  s.bx+=s.vx*dt;s.by+=s.vy*dt;
  if(s.by<.04){s.by=.04;s.vy=Math.abs(s.vy)}if(s.by>.96){s.by=.96;s.vy=-Math.abs(s.vy)}
  if(s.bx<.08&&s.vx<0&&Math.abs(s.by-s.left)<.16){s.bx=.08;s.vx=Math.abs(s.vx)*1.02}
  if(s.bx>.92&&s.vx>0&&Math.abs(s.by-s.right)<.16){s.bx=.92;s.vx=-Math.abs(s.vx)*1.02}
  if(s.bx<0){s.rscore++;s.bx=.5;s.by=.5;s.vx=.34}
  if(s.bx>1){s.lscore++;s.bx=.5;s.by=.5;s.vx=-.34}
  mem(19,Math.round(s.left*1000));mem(20,Math.round(s.right*1000));mem(21,Math.round(s.bx*1000));mem(22,Math.round(s.by*1000));mem(23,s.lscore);mem(24,s.rscore);
}
function maze(now,s){
  if(!running()||now-s.last<90)return;
  let dx=0,dy=0,k='';
  if(keys.up){dy=-1;k='u'}else if(keys.right){dx=1;k='r'}else if(keys.down){dy=1;k='d'}else if(keys.left){dx=-1;k='l'}
  if(!k){s.keyLatch='';return}if(s.keyLatch===k)return;s.keyLatch=k;s.last=now;
  const nx=s.x+dx,ny=s.y+dy;
  if(s.map[ny]&&s.map[ny][nx]!== '#'){s.x=nx;s.y=ny;s.moves++;if(nx===s.goalX&&ny===s.goalY){s.x=1;s.y=1;s.moves=0}}
  mem(19,s.x+s.y*16);mem(20,s.moves);
}
function stars(now,s,dt){
  if(!running())return;
  for(const a of s.stars){a.z-=dt*.23;if(a.z<.035){a.x=Math.random()*2-1;a.y=Math.random()*2-1;a.z=1}}
  mem(19,(mem(19)+1)|0);
}
function randomApp(now,s){
  if(!running())return;
  for(let k=0;k<26;k++){
    const x=s.rnd(),y=s.rnd(),hit=x*x+y*y<=1;s.samples++;if(hit)s.hits++;
    s.points.push({x,y,hit});if(s.points.length>180)s.points.shift();
  }
  mem(19,s.samples);mem(20,s.hits);mem(21,Math.round((4*s.hits/Math.max(1,s.samples))*1000000));
}
function diagnostic(now,s){
  if(!powered())return;
  if(now-s.last>420){s.last=now;s.index=Math.min(s.checks.length,s.index+1)}
  mem(19,s.index);mem(20,s.checks.length);
}
function tick(now){
  requestAnimationFrame(tick);
  const name=pname();
  if(name!==lastProgram){lastProgram=name;if(states[name]===undefined)init(name);lastTick=now}
  const s=states[name];const dt=Math.min(.05,Math.max(0,(now-lastTick)/1000));lastTick=now;
  if(!s)return;
  if(name==='baby_life')life(now,s);
  else if(name==='baby_scope')scope(now,s);
  else if(name==='baby_music')music(now,s);
  else if(name==='baby_radar')radar(now,s);
  else if(name==='baby_tennis')tennis(now,s,dt);
  else if(name==='baby_maze')maze(now,s);
  else if(name==='manchester_starfield')stars(now,s,dt);
  else if(name==='baby_random')randomApp(now,s);
  else if(name==='baby_diagnostic48')diagnostic(now,s);
}
suite.getState=name=>states[String(name||'').replace(/\.asm$/,'')];
suite.states=states;
suite.reset=name=>{delete states[name];init(name)};

// API pública del Tone Lab: la app sigue protegida; solo cambia la partitura RAM.
suite.music={
  hasCell(step,row){
    const s=states.baby_music;if(!s)return false;
    const chord=Array.isArray(s.steps[step])?s.steps[step]:[];
    return chord.some(n=>n.row===row);
  },
  toggleCell(step,row){
    const s=states.baby_music;if(!s)return false;
    step|=0;row|=0;
    if(step<0||step>=s.steps.length||row<0||row>=s.noteRows.length)return false;
    let chord=Array.isArray(s.steps[step])?s.steps[step]:[];
    const idx=chord.findIndex(n=>n.row===row);
    if(idx>=0)chord.splice(idx,1);
    else{
      if(chord.length>=(s.maxPolyphony||4))return false;
      chord.push(s.makeNote(s.noteRows[row]));
      chord.sort((a,b)=>a.row-b.row);
    }
    s.steps[step]=chord;
    s.preset='custom';s.title='CUSTOM POLYPHONIC GRID';
    return true;
  },
  setCell(step,row){
    const s=states.baby_music;if(!s)return false;
    step|=0;row|=0;
    if(step<0||step>=s.steps.length||row<0||row>=s.noteRows.length)return false;
    let chord=Array.isArray(s.steps[step])?s.steps[step]:[];
    if(chord.some(n=>n.row===row))return true;
    if(chord.length>=(s.maxPolyphony||4))return false;
    chord.push(s.makeNote(s.noteRows[row]));
    chord.sort((a,b)=>a.row-b.row);
    s.steps[step]=chord;
    s.preset='custom';s.title='CUSTOM POLYPHONIC GRID';
    return true;
  },
  clearCell(step,row){
    const s=states.baby_music;if(!s)return;
    const chord=Array.isArray(s.steps[step])?s.steps[step]:[];
    s.steps[step]=chord.filter(n=>n.row!==row);
    s.preset='custom';s.title='CUSTOM POLYPHONIC GRID';
  },
  moveCell(fromStep,fromRow,toStep,toRow){
    const s=states.baby_music;if(!s)return false;
    if(fromStep===toStep&&fromRow===toRow)return true;
    const src=Array.isArray(s.steps[fromStep])?s.steps[fromStep]:[];
    const idx=src.findIndex(n=>n.row===fromRow);
    if(idx<0)return false;
    const dest=Array.isArray(s.steps[toStep])?s.steps[toStep]:[];
    if(!dest.some(n=>n.row===toRow) && dest.length>=(s.maxPolyphony||4))return false;
    src.splice(idx,1);s.steps[fromStep]=src;
    if(!dest.some(n=>n.row===toRow))dest.push(s.makeNote(s.noteRows[toRow]));
    dest.sort((a,b)=>a.row-b.row);s.steps[toStep]=dest;
    s.preset='custom';s.title='CUSTOM POLYPHONIC GRID';
    return true;
  },
  clear(){
    // CLEAR borra TODA la guía musical (las dos páginas / 32 pasos).
    const s=states.baby_music;if(!s)return;
    s.steps=Array.from({length:80},()=>[]);
    s.step=-1;
    s.pausedStep=-1;
    s.page=0;
    s.playing=false;
    s.preset='custom';
    s.title='EMPTY GRID';
    mem(19,-1);mem(21,0);mem(23,0);mem(24,0);mem(25,0);mem(26,0);
  },
  furElise(){
    // Restaura el preset polifónico completo pero NO toca RUN/PAUSE de la máquina.
    const wasPlaying=states.baby_music?states.baby_music.playing:true;
    delete states.baby_music;initMusic();
    states.baby_music.playing=wasPlaying;
  },
  setPlaying(v){
    const s=states.baby_music;if(!s)return;
    s.playing=!!v;
    if(!s.playing)s.pausedStep=s.step;
    else s.last=performance.now();
  },
  play(){
    const s=states.baby_music;if(!s)return;
    s.playing=true;
    s.last=performance.now();
  },
  pause(){
    const s=states.baby_music;if(!s)return;
    s.playing=false;
    s.pausedStep=s.step;
  },
  togglePlay(){
    const s=states.baby_music;if(!s)return false;
    s.playing=!s.playing;
    if(!s.playing)s.pausedStep=s.step;
    else s.last=performance.now();
    return s.playing;
  }
};
global.BabySSEMLabSuite=suite;
requestAnimationFrame(tick);
})(window);
