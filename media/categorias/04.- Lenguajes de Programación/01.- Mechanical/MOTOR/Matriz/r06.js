export function matriz(c,cfg,change){
 const $=s=>document.querySelector(s), panel=$('#matrix');
 panel.innerHTML=`<h2>Matriz de digitación</h2><p>Filas 1–8 · Columnas 1–16 · Turquesa = abierto</p><div class="scroll"><div id="grid"></div></div><section></section>
 <nav><button id="save" class="primary">Guardar en disco</button><button id="load">Recuperar guardado</button><button id="factory">Cargar original</button><button id="clear">Cerrar los ocho</button></nav><small>Los cambios se oyen al instante. Pulsa Guardar para conservarlos.</small>`;
 let saved=structuredClone(cfg);
 const msg=t=>$('#notice').textContent=t;
 const grid=$('#grid'),buttons=[],sliders=[];
 for(let r=-1;r<8;r++)for(let col=-1;col<16;col++){
  if(r<0||col<0){
   const n=document.createElement('span');n.textContent=r<0?(col<0?'':col+1):r+1;grid.append(n);continue;
  }
  const b=document.createElement('button');
  b.setAttribute('aria-label',`Orificio ${r+1}, paso ${col+1}`);
  b.dataset.col=col;
  b.onclick=()=>{cfg.pasos[col]^=1<<r;refresh();change();msg('Cambios sin guardar')};
  buttons.push([b,r,col]);grid.append(b);
 }
 for(const [key,title,min,max] of [['rpm','Giro · rpm',1,15],['aire','Aire · %',0,100],['volumen','Volumen · %',0,100]]){
  const label=document.createElement('label');
  label.innerHTML=title+' <b></b><input type="range" min="'+min+'" max="'+max+'" id="'+key+'">';
  const input=label.querySelector('input');
  input.oninput=()=>{cfg[key]=Number(input.value);refresh();change();msg('Cambios sin guardar')};
  sliders.push([key,label,input]);panel.querySelector('section').append(label)
 }
 function refresh(){
  for(const [b,r,j] of buttons)b.setAttribute('aria-pressed',String(Boolean(cfg.pasos[j]&(1<<r))));
  for(const [k,l,s] of sliders){s.value=cfg[k];l.querySelector('b').textContent=cfg[k]}
 }
 const apply=obj=>{Object.assign(cfg,structuredClone(obj));refresh();change()};
 $('#load').onclick=()=>{apply(saved);msg('Última configuración recuperada')};
 $('#factory').onclick=()=>{apply(c.original);msg('Original cargado. Guarda para conservarlo.')};
 $('#clear').onclick=()=>{apply({pasos:Array(16).fill(0)});msg('Programa vacío sin guardar')};
 $('#save').disabled=!c.guardar;
 if(!c.guardar)$('#save').textContent='Guardado solo en localhost';
 $('#save').onclick=async()=>{
  const copy=structuredClone(cfg);$('#save').disabled=true;
  try{
   const res=await fetch('index.php',{method:'POST',headers:{'Content-Type':'application/json','X-Mechanical':'R06'},body:JSON.stringify(copy)});
   if(!res.ok)throw Error('No se pudo guardar · '+res.status);
   saved=copy;msg(JSON.stringify(cfg)===JSON.stringify(copy)?'Guardado en disco':'Se guardó la versión anterior a tu último cambio');
  }catch(e){msg(e.message)}finally{$('#save').disabled=false}
 };
 function toggle(){
  panel.hidden=!panel.hidden;$('#edit').setAttribute('aria-expanded',String(!panel.hidden));
  (panel.hidden?$('#edit'):panel).scrollIntoView({block:'nearest'});
 }
 $('#edit').onclick=toggle;
 function key(e){if(e.key==='F8'){e.preventDefault();if(!e.repeat)toggle()}}
 document.addEventListener('keydown',key);
 if(window.parent!==window)try{window.parent.document.addEventListener('keydown',key);window.addEventListener('pagehide',()=>window.parent.document.removeEventListener('keydown',key))}catch{}
 refresh();let prev;
 return {highlight(step){if(step===prev)return;prev=step;for(const [b,,col] of buttons)b.classList.toggle('now',col===step)}};
}
