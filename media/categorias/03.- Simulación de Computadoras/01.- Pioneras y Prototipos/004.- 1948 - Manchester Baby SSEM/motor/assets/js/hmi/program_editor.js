// RESPONSABILIDAD DEL ARCHIVO: IDE ASM en overlay.
// REGLA: programas oficiales congelados son de solo lectura; programas de usuario son editables.
(function(global){
  'use strict';
  const $=id=>document.getElementById(id);
  const state={open:false,source:'',name:'',dirty:false,editable:false};
  global.USER_PROGRAMS=global.USER_PROGRAMS||{};

  function option(){const s=$('programSelect');return s&&s.options[s.selectedIndex];}
  function isEditableSelection(){const o=option();return !!(o&&o.dataset.portable==='1');}
  function hasSelection(){const o=option();return !!(o&&o.value);}
  function selectedName(){const s=$('programSelect');return s?s.value:'';}
  function safeBase(name){return String(name||'custom_program').replace(/\.asm$/i,'').toLowerCase().replace(/[^a-z0-9_-]+/g,'_').replace(/^_+|_+$/g,'')||'custom_program';}
  function status(text,error){const n=$('programEditorStatus');if(n){n.textContent=text;n.classList.toggle('error',!!error);}}
  function decoderFor(name){return `// ${name}.decoder.js\n// Programa abierto: decoder Williams raw por defecto.\n(function(){window.MIT_SSEM_DECODERS=window.MIT_SSEM_DECODERS||{};window.MIT_SSEM_DECODERS['${name}.asm']={name:'${name}',type:'williams-raw-32x32'};})();\n`;}
  function decoderJson(name){return {name,type:name==='invaders'?'invaders':'williams-raw-32x32',version:'1.2',editable:true};}

  function createUI(){
    if($('programEditorOverlay'))return;
    const overlay=document.createElement('div');
    overlay.id='programEditorOverlay';overlay.className='programEditorOverlay';overlay.setAttribute('aria-hidden','true');
    overlay.innerHTML=`<section class="programEditorWindow" role="dialog" aria-modal="true" aria-labelledby="programEditorTitle">
      <header><div><b id="programEditorTitle">PROGRAM EDITOR</b><small id="programEditorName">—</small></div><button type="button" id="editorClose" aria-label="Cerrar editor">×</button></header>
      <textarea id="programSource" spellcheck="false" aria-label="Código fuente ASM Baby"></textarea>
      <footer><span id="programEditorStatus">LISTO</span><button type="button" id="editorCompile">CARGAR EN WILLIAMS</button><button type="button" id="editorSave">GUARDAR</button><button type="button" id="editorRun">RUN / PAUSE</button><button type="button" id="editorCloseBottom">CERRAR</button></footer>
    </section>`;
    document.body.appendChild(overlay);
    $('editorClose').addEventListener('click',hide);
    $('editorCloseBottom').addEventListener('click',hide);
    overlay.addEventListener('click',e=>{if(e.target===overlay)hide();});
    $('editorCompile').addEventListener('click',compile);
    $('editorSave').addEventListener('click',save);
    $('editorRun').addEventListener('click',()=>global.SSEMUI&&SSEMUI.runPause());
    $('programSource').addEventListener('input',()=>{if(!state.editable)return;state.source=$('programSource').value;state.dirty=true;status('SIN GUARDAR');});
    document.addEventListener('keydown',e=>{if(state.open&&e.key==='Escape'){e.preventDefault();hide();}});
  }

  async function readSource(){
    const name=selectedName();state.name=name;
    state.editable=isEditableSelection() && !Object.prototype.hasOwnProperty.call(global.BUILTIN_PROGRAMS||{}, selectedName());
    $('programEditorName').textContent=state.editable?('★ '+name+' · USUARIO / EDITABLE'):(name+' · OFICIAL / SOLO LECTURA');
    try{
      const r=await fetch('programs/'+encodeURIComponent(name)+'?ts='+Date.now(),{cache:'no-store'});
      if(!r.ok)throw new Error('HTTP '+r.status);
      state.source=await r.text();
    }catch(err){state.source='32\n; Programa abierto\n';}
    $('programSource').value=state.source;$('programSource').readOnly=!state.editable;$('editorSave').disabled=!state.editable;state.dirty=false;status(state.editable?'PROGRAMA DE USUARIO':'PROGRAMA OFICIAL PROTEGIDO');
  }

  function compile(){
    try{
      const source=$('programSource').value;
      const parsed=global.SSEM.loadASM(source);
      currentProgram=selectedName();SSEM.programName=currentProgram;
      if(global.SSEM_HW)SSEM_HW.machineLoaded=true;
      state.source=source;
      if(global.broadcastSSEM)broadcastSSEM();
      status('CARGADO · '+(parsed.loadedLines||0)+' LÍNEAS'+(parsed.warnings&&parsed.warnings.length?' · '+parsed.warnings.length+' AVISOS':''));
      if(global.log)log('EDITOR ASM → Williams Tube: '+currentProgram);
    }catch(err){status('ERROR ASM: '+(err.message||err),true);}
  }

  async function save(){
    if(!state.editable||Object.prototype.hasOwnProperty.call(global.BUILTIN_PROGRAMS||{}, selectedName()))return status('SOFTWARE OFICIAL PROTEGIDO · SOLO CUSTOM PROGRAM ES EDITABLE',true);
    const base=safeBase(selectedName()),asm=$('programSource').value;
    try{
      const r=await fetch('api/save_project.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:base,asm,decoder_js:decoderFor(base),decoder_json:decoderJson(base)})});
      const data=await r.json();if(!r.ok||!data.ok)throw new Error(data.error||'No guardado');
      state.source=asm;state.dirty=false;status('GUARDADO · '+base+'.asm');
      global.USER_PROGRAMS[base+'.asm']=asm;
      if(global.log)log('PROGRAM EDITOR guardó: '+base+'.asm');
    }catch(err){status('ERROR GUARDAR: '+(err.message||err),true);}
  }

  async function show(){
    createUI();
    if(!hasSelection()){status('SELECCIONE UN PROGRAMA',true);return;}
    state.open=true;$('programEditorOverlay').classList.add('visible');$('programEditorOverlay').setAttribute('aria-hidden','false');
    await readSource();$('programSource').focus();
  }
  function hide(){state.open=false;const o=$('programEditorOverlay');if(o){o.classList.remove('visible');o.setAttribute('aria-hidden','true');}}
  function refreshButton(){const b=$('programEditorBtn');if(!b)return;const yes=hasSelection();b.disabled=!yes;b.title=yes?'Abrir IDE ASM del programa seleccionado':'Seleccione un programa';}

  document.addEventListener('DOMContentLoaded',()=>{
    createUI();
    const b=$('programEditorBtn');if(b)b.addEventListener('click',show);
    const s=$('programSelect');if(s)s.addEventListener('change',()=>{refreshButton();if(state.open){if(hasSelection())readSource();else hide();}});
    setTimeout(refreshButton,1000);
  });
  global.SSEMProgramEditor={show,hide,isEditableSelection,refreshButton};
})(window);
