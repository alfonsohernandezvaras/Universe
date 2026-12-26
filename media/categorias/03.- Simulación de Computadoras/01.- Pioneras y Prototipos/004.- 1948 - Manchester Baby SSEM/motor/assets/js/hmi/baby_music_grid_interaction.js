// RESPONSABILIDAD: LIGHT PEN POLIFÓNICO del Manchester Tone Lab.
// IMPORTANTE: el decoder se dibuja en un buffer y luego se escala/centra dentro
// del canvas CRT2. Por eso TODOS los hits se convierten visible -> source antes
// de consultar botones o cuadrícula.
(function(global){
'use strict';

const drag={active:false,mode:'paint',pointerId:null,sourceStep:-1,sourceRow:-1,lastStep:-1,lastRow:-1,moved:false};
function activeProgram(){try{return String(global.currentProgram||(global.SSEM&&SSEM.programName)||'').toLowerCase().includes('baby_music')}catch(e){return false}}
function api(){return global.BabySSEMLabSuite&&BabySSEMLabSuite.music}
function state(){return global.BabySSEMLabSuite&&BabySSEMLabSuite.getState?BabySSEMLabSuite.getState('baby_music'):null}
function crt(){return global.BabySSEMModules&&BabySSEMModules.crt_display}
function sound(){return global.BabySoundUnit}
function visiblePoint(ev,canvas){const r=canvas.getBoundingClientRect();return{x:(ev.clientX-r.left)*(canvas.width/r.width),y:(ev.clientY-r.top)*(canvas.height/r.height)}}
function sourcePoint(ev,canvas){const p=visiblePoint(ev,canvas),c=crt();if(c&&typeof c.visibleToSource==='function')return c.visibleToSource(p.x,p.y);return p}
function gridCell(ev,canvas){const g=global.BabyMusicGridGeometry;if(!g)return null;const p=sourcePoint(ev,canvas);if(!p||p.x<g.left||p.x>=g.right||p.y<g.top||p.y>=g.bottom)return null;return{step:g.page*g.cols+Math.floor((p.x-g.left)/g.cw),row:Math.floor((p.y-g.top)/g.ch)}}
function buttonAt(ev,canvas){const p=sourcePoint(ev,canvas);if(!p)return null;for(const b of(global.BabyMusicButtons||[]))if(p.x>=b.x&&p.x<=b.x+b.ww&&p.y>=b.y&&p.y<=b.y+b.hh)return b;return null}
function previewRow(row){const s=state(),snd=sound();if(!s||!snd||typeof snd.playTone!=='function')return;const name=s.noteRows&&s.noteRows[row],midi=name&&s.midiFor&&s.midiFor[name];if(midi==null)return;const f=440*Math.pow(2,(midi-69)/12);snd.playTone(f,.20,{volume:.055,type:'square'})}
function runButton(b){const m=api();if(!m||!b)return;if(b.id==='play')m.play();else if(b.id==='pause')m.pause();else if(b.id==='clear')m.clear();else if(b.id==='fur')m.furElise();else if(b.id==='page'){const s=state();if(s)s.page=((s.page||0)+1)%(s.totalBars||5)}const c=crt();if(c&&typeof c.invalidate==='function')c.invalidate()}
function stopEvent(ev){ev.preventDefault();ev.stopPropagation();ev.stopImmediatePropagation?.()}
function pointerDown(ev){if(!activeProgram())return;const canvas=document.getElementById('crtDisplayDecoderCanvas');if(!canvas||ev.target!==canvas)return;const b=buttonAt(ev,canvas);if(b){runButton(b);stopEvent(ev);return}const c=gridCell(ev,canvas),m=api();if(!c||!m)return;drag.active=true;drag.pointerId=ev.pointerId;drag.sourceStep=c.step;drag.sourceRow=c.row;drag.lastStep=c.step;drag.lastRow=c.row;drag.moved=false;if(m.hasCell(c.step,c.row)){drag.mode='move';previewRow(c.row)}else{drag.mode='paint';if(m.setCell(c.step,c.row))previewRow(c.row)}canvas.setPointerCapture?.(ev.pointerId);const d=crt();if(d&&typeof d.invalidate==='function')d.invalidate();stopEvent(ev)}
function pointerMove(ev){if(!drag.active||ev.pointerId!==drag.pointerId)return;const canvas=document.getElementById('crtDisplayDecoderCanvas'),m=api();if(!canvas||!m)return;const c=gridCell(ev,canvas);if(!c||c.step===drag.lastStep&&c.row===drag.lastRow)return;drag.moved=true;if(drag.mode==='move'){if(m.moveCell(drag.lastStep,drag.lastRow,c.step,c.row)){drag.lastStep=c.step;drag.lastRow=c.row;previewRow(c.row)}}else{if(m.setCell(c.step,c.row))previewRow(c.row);drag.lastStep=c.step;drag.lastRow=c.row}const d=crt();if(d&&typeof d.invalidate==='function')d.invalidate();stopEvent(ev)}
function pointerUp(ev){if(!drag.active||ev.pointerId!==drag.pointerId)return;const canvas=document.getElementById('crtDisplayDecoderCanvas');if(canvas)canvas.releasePointerCapture?.(ev.pointerId);drag.active=false;drag.pointerId=null;drag.sourceStep=drag.sourceRow=drag.lastStep=drag.lastRow=-1;drag.moved=false;stopEvent(ev)}
function doubleClick(ev){if(!activeProgram())return;const canvas=document.getElementById('crtDisplayDecoderCanvas');if(!canvas||ev.target!==canvas)return;if(buttonAt(ev,canvas)){stopEvent(ev);return}const c=gridCell(ev,canvas),m=api();if(!c||!m)return;if(m.hasCell(c.step,c.row)){m.clearCell(c.step,c.row);const d=crt();if(d&&typeof d.invalidate==='function')d.invalidate()}stopEvent(ev)}
document.addEventListener('pointerdown',pointerDown,true);document.addEventListener('pointermove',pointerMove,true);document.addEventListener('pointerup',pointerUp,true);document.addEventListener('pointercancel',pointerUp,true);document.addEventListener('dblclick',doubleClick,true);
})(window);
