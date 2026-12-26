(()=>{'use strict';const cards=[...document.querySelectorAll('.tile')];let active=-1;function focusAt(i){if(!cards.length)return;active=(i+cards.length)%cards.length;cards[active].focus({preventScroll:false});}document.addEventListener('keydown',e=>{if(e.key==='Escape'||e.key==='Backspace'){if(document.body.classList.contains('inside')){const back=document.querySelector('a.back');if(back){location.href=back.href;e.preventDefault();}}return;}if(!cards.length)return;const cols=innerWidth>1200?5:innerWidth>720?3:2;let next=active;if(e.key==='ArrowRight')next++;else if(e.key==='ArrowLeft')next--;else if(e.key==='ArrowDown')next+=cols;else if(e.key==='ArrowUp')next-=cols;else if(e.key==='Enter'&&active>=0){cards[active].click();return;}else return;e.preventDefault();focusAt(next<0?0:next);});cards.forEach((c,i)=>c.addEventListener('focus',()=>{active=i;}));let lastMove=0,lastButtons=false;function gamepad(){const gp=navigator.getGamepads?.()[0];if(gp&&cards.length){const x=gp.axes[0]||0,y=gp.axes[1]||0;const now=performance.now();if(now-lastMove>180){if(x>.5){focusAt(Math.max(0,active)+1);lastMove=now;}else if(x<-.5){focusAt(Math.max(0,active)-1);lastMove=now;}else if(y>.5){focusAt(Math.max(0,active)+3);lastMove=now;}else if(y<-.5){focusAt(Math.max(0,active)-3);lastMove=now;}}const pressed=!!gp.buttons[0]?.pressed;if(pressed&&!lastButtons){if(active<0)focusAt(0);else cards[active].click();}lastButtons=pressed;}requestAnimationFrame(gamepad);}if('getGamepads'in navigator)requestAnimationFrame(gamepad);})();

;/* UNIVERSE SSEM R30 */
(()=>{
 if(window!==top||!location.pathname.toLowerCase().endsWith('/categoria.php'))return;
 const machine='03.- Simulación de Computadoras/001.- Manchester Baby SSEM';
 const desk='04.- Lenguajes de Programación/02.- Machine Code/01.- Manchester Baby (SSEM)';
 let busy=false;
 document.addEventListener('click',async e=>{
 const link=e.target.closest('a.tile');
 if(!link||e.button||e.altKey||e.ctrlKey||e.shiftKey||e.metaKey)return;
 const dest=new URL(link.href);
 if(dest.origin!==location.origin)return;
 let route=dest.searchParams.get('ruta');
 const normal=s=>String(s).normalize('NFC').replace(/\s+/g,' ').trim().toLowerCase();
 const parent=normal(new URL(location.href).searchParams.get('ruta'));
 const folder=normal(route).split('/').pop();
 if(parent===normal(desk.slice(0,desk.lastIndexOf('/')))&&
    (/^0*1\s*\.-\s*manchester baby\s*\(ssem\)$/.test(folder)||normal(link.dataset.title)==='manchester baby (ssem)'))route=desk;
 if(route!==machine&&route!==desk)return;
 e.preventDefault();e.stopImmediatePropagation();
 if(busy)return;busy=true;
 const url=new URL('media/categorias/'+machine.split('/').map(encodeURIComponent).join('/')+'/index.php',location.href);
 const workshop=route===desk;
 const physicalURL=url.href;
 if(workshop)url.searchParams.set('asm','1');
 link.style.cursor='wait';
 try{
 history.pushState({ssem:true},'',url.href);
 document.open();
 document.write('<!doctype html><html lang="es"><head><style>html{background:#071210}</style>');
 if(workshop){
 if(!document.fullscreenElement){
 try{await document.documentElement.requestFullscreen({navigationUI:'hide'})}
 catch(err){console.warn('Taller ASM: Chrome rechazó pantalla completa',err)}
 }
 }else if(!document.fullscreenElement)document.documentElement.requestFullscreen?.({navigationUI:'hide'}).catch(()=>{});
 const target=workshop?physicalURL:url.href;
 const response=await fetch(target,{cache:'no-store'});
 const html=await response.text();
 if(!response.ok||response.url!==target||!html.includes('id="babyReturn"')||!html.includes('<head>'))throw Error();
 document.write(html.slice(html.indexOf('<head>')+6));
 document.close();
 if(workshop&&!document.fullscreenElement){
 const retry=()=>{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.().catch(console.warn)};
 document.addEventListener('click',retry,{once:true,capture:true});
 }
 }catch{location.replace(url.href)}
 },true)
})();

;/* UNIVERSE Z3 R42 */
(()=>{
 const ruta='03.- Simulación de Computadoras/01.- Pioneras y Prototipos/001.- 1941 - Zuse Z3';
 if(top!==window||!location.pathname.endsWith('/categoria.php'))return;
 let pane=null,originLink,previous;
 function closeZ3(){
   if(!pane)return;
   if(document.fullscreenElement===pane) document.exitFullscreen().catch(()=>{});
   pane.remove();pane=null;document.body.style.overflow=previous;originLink.focus({preventScroll:true})
 }
 document.addEventListener('click',e=>{
   const link=e.target.closest('a.tile');
   if(!link||e.button||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||new URL(link.href).searchParams.get('ruta')!==ruta)return;
   e.preventDefault();e.stopImmediatePropagation();if(pane)return;
   originLink=link;previous=document.body.style.overflow;document.body.style.overflow='hidden';
   pane=document.createElement('iframe');pane.id='universeZ3';pane.title='Zuse Z3';
   pane.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;background:#111615;z-index:2147483647';
   pane.src='media/categorias/'+ruta.split('/').map(encodeURIComponent).join('/')+'/index.html';
   pane.allowFullscreen=true;document.body.append(pane);pane.onload=()=>pane?.focus();
   pane.requestFullscreen?.({navigationUI:'hide'}).catch(()=>{});
 },true);
 addEventListener('message',e=>{
   if(!pane||e.origin!==location.origin||e.source!==pane.contentWindow)return;
   if(e.data==='Z3-exit')closeZ3();
   if(e.data==='Z3-full'){
     if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});
     else pane.requestFullscreen?.().catch(()=>{})
   }
 })
})();

;/* UNIVERSE ASCC R45 */
(()=>{
 const ruta='03.- Simulación de Computadoras/01.- Pioneras y Prototipos/002.- 1944 - Harvard Mark I';
 if(top!==window||!location.pathname.endsWith('/categoria.php'))return;
 let pane=null,originLink,previous;
 function closeASCC(){
   if(!pane)return;
   if(document.fullscreenElement===pane) document.exitFullscreen().catch(()=>{});
   pane.remove();pane=null;document.body.style.overflow=previous;originLink.focus({preventScroll:true})
 }
 document.addEventListener('click',e=>{
   const link=e.target.closest('a.tile');
   if(!link||e.button||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||new URL(link.href).searchParams.get('ruta')!==ruta)return;
   e.preventDefault();e.stopImmediatePropagation();if(pane)return;
   originLink=link;previous=document.body.style.overflow;document.body.style.overflow='hidden';
   pane=document.createElement('iframe');pane.id='universeASCC';pane.title='Harvard Mark I';
   pane.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;background:#111615;z-index:2147483647';
   pane.src='media/categorias/'+ruta.split('/').map(encodeURIComponent).join('/')+'/index.html';
   pane.allowFullscreen=true;document.body.append(pane);pane.onload=()=>pane?.focus();
   pane.requestFullscreen?.({navigationUI:'hide'}).catch(()=>{});
 },true);
 addEventListener('message',e=>{
   if(!pane||e.origin!==location.origin||e.source!==pane.contentWindow)return;
   if(e.data==='ASCC-exit')closeASCC();
   if(e.data==='ASCC-full'){
     if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});
     else pane.requestFullscreen?.().catch(()=>{})
   }
 })
})();

;/* UNIVERSE ENIAC R46 */
(()=>{
 const ruta='03.- Simulación de Computadoras/01.- Pioneras y Prototipos/003.- 1946 - ENIAC';
 if(top!==window||!location.pathname.endsWith('/categoria.php'))return;
 let pane=null,originLink,previous;
 function closeENIAC(){
   if(!pane)return;
   if(document.fullscreenElement===pane) document.exitFullscreen().catch(()=>{});
   pane.remove();pane=null;document.body.style.overflow=previous;originLink.focus({preventScroll:true})
 }
 document.addEventListener('click',e=>{
   const link=e.target.closest('a.tile');
   if(!link||e.button||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||new URL(link.href).searchParams.get('ruta')!==ruta)return;
   e.preventDefault();e.stopImmediatePropagation();if(pane)return;
   originLink=link;previous=document.body.style.overflow;document.body.style.overflow='hidden';
   pane=document.createElement('iframe');pane.id='universeENIAC';pane.title='ENIAC';
   pane.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;background:#111615;z-index:2147483647';
   pane.src='media/categorias/'+ruta.split('/').map(encodeURIComponent).join('/')+'/index.html';
   pane.allowFullscreen=true;document.body.append(pane);pane.onload=()=>pane?.focus();
   pane.requestFullscreen?.({navigationUI:'hide'}).catch(()=>{});
 },true);
 addEventListener('message',e=>{
   if(!pane||e.origin!==location.origin||e.source!==pane.contentWindow)return;
   if(e.data==='ENIAC-exit')closeENIAC();
   if(e.data==='ENIAC-full'){
     if(document.fullscreenElement) document.exitFullscreen().catch(()=>{});
     else pane.requestFullscreen?.().catch(()=>{})
   }
 })
})();

;/* UNIVERSE CSIRAC R47 */
(()=>{
 if(top!==window||!/\/categoria\.php$/i.test(location.pathname))return;
 const folder='03.- Simulación de Computadoras/01.- Pioneras y Prototipos/';
 const machines=new Map([['002.- 1944 - Harvard Mark I','ASCC'],['003.- 1946 - ENIAC','ENIAC'],['005.- 1949 - CSIR Mk 1 - CSIRAC','CSIRAC']]);
 let pane,link,key,overflow;
 function full(){
 if(document.fullscreenElement||!pane)return;
 const root=document.documentElement;
 if(root.requestFullscreen)root.requestFullscreen({navigationUI:'hide'}).catch(()=>console.warn('Pantalla completa denegada. Pulsa ⛶ en el simulador.'));
 else root.webkitRequestFullscreen?.()
 }
 function close(){
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 pane.remove();pane=null;document.body.style.overflow=overflow;link.focus({preventScroll:true})
 }
 window.addEventListener('click',e=>{
 const a=e.target.closest?.('a[href]');if(!a||e.button||e.ctrlKey||e.shiftKey||e.altKey||e.metaKey||pane)return;
 const url=new URL(a.href);if(url.origin!==location.origin)return;
 let path=url.searchParams.get('ruta');
 if(!path){try{path=decodeURIComponent(url.pathname).split('/media/categorias/')[1]?.replace(/\/index\.html$|\/$/i,'')}catch{return}}
 if(!path)return;
 path=path.normalize('NFC').replaceAll('\\','/').replace(/^\/+|\/+$/g,'');
 if(!path.startsWith(folder))return;
 const name=path.slice(folder.length);if(!machines.has(name))return;
 e.preventDefault();e.stopImmediatePropagation();
 key=machines.get(name);link=a;overflow=document.body.style.overflow;
 pane=document.createElement('iframe');pane.id='universe'+key;pane.title=name;pane.allowFullscreen=true;
 pane.style.cssText='position:fixed;inset:0;border:0;width:100%;height:100%;z-index:2147483647;background:#111820';
 pane.src='media/categorias/'+path.split('/').map(encodeURIComponent).join('/')+'/index.html';
 pane.onload=()=>pane?.focus();document.body.append(pane);document.body.style.overflow='hidden';full()
 },true);
 window.addEventListener('message',e=>{
 if(!pane||e.origin!==location.origin||e.source!==pane.contentWindow)return;
 if(e.data===key+'-exit')close();
 else if(e.data===key+'-full'){if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else full()}
 })
})();
