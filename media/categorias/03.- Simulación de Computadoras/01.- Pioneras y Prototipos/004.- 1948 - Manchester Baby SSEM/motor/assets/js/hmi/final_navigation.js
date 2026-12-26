// NAVEGACIÓN FINAL: se carga última para neutralizar toolbars históricas.
(function(global){
'use strict';
const FINAL_TABS=[['lab','SSEM SIMULATOR'],['memory','WILLIAMS'],['crt','CRT 2'],['relays','RELAYS'],['io','I/O PANEL']];
let rendering=false;
function selectView(key,label){
  try{mode=key;}catch(e){global.BabySSEMActiveView=key;}
  if(typeof global.updateMainOverlayVisibility==='function')global.updateMainOverlayVisibility();
  else if(global.BabySSEMModules&&BabySSEMModules.scene_controller)BabySSEMModules.scene_controller.sync();
  if(typeof global.updateSceneHeading==='function')global.updateSceneHeading();
  render();
  if(typeof global.log==='function')global.log('VISTA: '+label);
}
function current(){try{return mode;}catch(e){return global.BabySSEMActiveView||'lab';}}
function render(){
  const n=document.getElementById('tabs');if(!n||rendering)return;
  rendering=true;n.replaceChildren();
  const active=current();
  FINAL_TABS.forEach(([key,label])=>{
    const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.finalTab=key;b.id='tab-'+key;b.setAttribute('aria-label',label);
    b.className=key===active?'active':'';b.addEventListener('click',()=>selectView(key,label));n.appendChild(b);
  });
  rendering=false;
}
global.buildTabs=render;
function needsRepair(){
  const n=document.getElementById('tabs');if(!n)return false;
  const labels=[...n.querySelectorAll('button')].map(b=>b.textContent.trim());
  return labels.length!==FINAL_TABS.length||FINAL_TABS.some((t,i)=>labels[i]!==t[1]);
}
function install(){
  render();
  const n=document.getElementById('tabs');
  if(n){new MutationObserver(()=>{if(!rendering&&needsRepair())queueMicrotask(render);}).observe(n,{childList:true,subtree:true,characterData:true});}
  [50,250,700,1400,2500].forEach(ms=>setTimeout(render,ms));
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})(window);
