<?php
if(isset($_GET['ssemLibrary'])){
 header('Content-Type: application/json; charset=utf-8');
 function finishSsem($x){echo json_encode($x);exit;}
 function failSsem($x){http_response_code(400);finishSsem(['ok'=>false,'error'=>$x]);}
 $key=$_SERVER['HTTP_X_BABY_PROFILE']??'';
 if($_SERVER['REQUEST_METHOD']!=='POST'||!preg_match('/^[a-f0-9]{64}$/D',$key)||($_SERVER['CONTENT_LENGTH']??0)>131072)failSsem('Solicitud inválida');
 $a=json_decode(file_get_contents('php://input'),true);
 $dir=dirname(__DIR__,7).'/Universe-Datos/SSEM-1948/'.hash('sha256',$key);
 if(!is_dir($dir)&&!@mkdir($dir,0700,true)&&!is_dir($dir))failSsem('Revisa los permisos de Universe-Datos');
 $lock=@fopen($dir.'/.lock','c');
 if(!$lock||!flock($lock,LOCK_EX))failSsem('Biblioteca no disponible');
 $op=$a['op']??'';
 $files=glob($dir.'/*.asm');
 if($files===false)failSsem('No se pudo listar la biblioteca');
 if($op==='list')finishSsem(['ok'=>true,'files'=>array_map('basename',$files)]);
 $name=$a['name']??'';
 if(!is_string($name)||!preg_match('/^[a-z0-9_-]{1,48}\.asm$/D',$name))failSsem('Nombre no válido');
 $file=$dir.'/'.$name;
 if($op==='read'){
  $src=is_file($file)?@file_get_contents($file):null;
  if($src===false)failSsem('No se pudo leer el programa');
  finishSsem(['ok'=>true,'asm'=>$src]);
 }
 if($op==='delete'){
  if(is_file($file)&&!@unlink($file))failSsem('No se pudo eliminar');
 }elseif($op==='save'){
  $src=$a['asm']??null;
  if(!is_string($src)||!strlen($src)||strlen($src)>32768||(!is_file($file)&&count($files)>=256))failSsem('Límite de 32 KB por archivo o 256 programas');
  $tmp=$dir.'/.pending';
  if(@file_put_contents($tmp,$src)!==strlen($src)||!@rename($tmp,$file))failSsem('No se pudo guardar en la Baby');
 }else failSsem('Acción inválida');
 finishSsem(['ok'=>true]);
}

header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
function asset_v($relativePath){
  $full=__DIR__.'/'.$relativePath;
  return htmlspecialchars($relativePath.'?v='.(is_file($full)?filemtime($full):time()), ENT_QUOTES, 'UTF-8');
}
?>
<!doctype html><html lang="es"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>MIT-SSEM SIMULATOR</title>
<link rel="stylesheet" href="<?=asset_v('assets/styles/style.css')?>">
</head><body><script src="local.js?v=27"></script>
<div class="scanlines"></div><div class="crtGlow"></div>
<div class="app">
<header class="topbar">
  <div class="brand"><div class="title">MIT - BABY SSEM</div></div>
  <div class="babyNav"><nav class="tabs" id="tabs"></nav><button hidden id="babyFull" class="babyAction" title="Pantalla completa" aria-label="Pantalla completa">⛶</button><button class="babyAction" id="goAsm">IR A PROGRAMAR</button><button id="babyReturn" class="babyAction">SALIR</button></div>
  <div class="headCard clockWide">
    <span>MIT LAB CLOCK</span>
    <div class="clockLine"><em>RUN DATE</em><b id="runClock">21-06-1948 12:00:00</b></div>
    <div class="clockLine"><em>TODAY</em><b id="clock">--:--:--</b></div>
  </div>
</header>
<main class="mainGrid">
 <aside class="panel leftPanel">
  <div class="panelTitle">SECUENCIA DE ENERGIZACIÓN</div>
  <div class="stateBlock"><span>ESTADO MÁQUINA</span><b id="sysState">COLD</b></div>
  <div class="powerStack" id="powerStack"></div>
  <div class="sectionTitle">MANDOS SSEM</div>
  <div class="manuals vintageControls">
    <button id="powerBtn" class="powerMaster powerOff panelSwitch" onclick="toggleMasterPower()"><span>POWER</span><i></i></button>
    <button class="blue panelSwitch momentary cleanCommand" onclick="SSEMUI.step()"><span>STEP</span></button>
    <button class="amber panelSwitch latch cleanCommand" onclick="SSEMUI.runPause()"><span>RUN/PAUSE</span></button>
    <button class="red panelSwitch guarded cleanCommand" onclick="SSEMUI.reset()"><span>RESET</span></button>
  </div>
  <div class="sectionTitle">VELOCIDAD / RELOJ</div>
  <div class="sliders"><div class="slider vintageSlider"><label>CLOCK PULSE <b><span id="hzVal">4</span> Hz</b></label><div class="scaleMarks" aria-hidden="true"><span>1</span><span>10</span><span>20</span><span>30</span></div><input id="hz" type="range" min="1" max="30" value="4"></div></div>
  <div class="sectionTitle">DIRECTORIO DE PROGRAMAS</div>
  <select id="programSelect" class="programSelect"></select>
  <button class="wide" onclick="SSEMUI.loadSelected()">CARGAR EN WILLIAMS TUBE</button>
  <button class="wide" onclick="SSEMUI.newMemoryProgram()">NUEVO PROGRAMA WILLIAMS</button>
  <button class="wide" onclick="SSEMUI.saveMemoryProgram()">GUARDAR EN BABY</button>
  <button id="deleteProgramButton" class="wide deleteProgram" onclick="SSEMUI.deleteSelectedProgram()" disabled>ELIMINAR PROGRAMA CREADO</button>
  <button id="monitor2Btn" class="wide crtBtn" onclick="SSEMUI.openInverseCRT()">CONECTAR MONITOR 2</button>
  <button id="programEditorBtn" class="wide programEditorButton" type="button" disabled>PROGRAM EDITOR</button>
  <div class="hint">Si la aplicación no carga se debe hacer desde PROGRAM EDITOR.</div>
 </aside>
 <section class="centerArea">
  <div class="machineFrame panel">
    <div class="panelTitle inline"><span id="sceneTitle">SSEM SIMULATOR · VISTA GENERAL</span><small id="sceneSub">energiza power rack · diseña Williams · ejecuta programas Baby</small></div>
    <canvas id="scene"></canvas>
    <!-- Capa DOM exclusiva de la vista MAIN. Sus canvas se ocultan al cambiar de pestaña, -->
    <!-- pero el motor SSEM continúa ejecutándose en segundo plano sin reiniciarse. -->
    <div id="mainOverlayLayer" aria-hidden="false">
      <canvas id="memoryCanvas" class="williamsMemoryCanvasOverlay" aria-label="Williams Tube 32 por 32"></canvas>
      <canvas id="relayIndicatorCanvas" class="relayIndicatorCanvasOverlay" aria-label="Indicadores de los 16 relés del panel I/O"></canvas>
      <canvas id="controlKnobCanvas" class="controlKnobCanvasOverlay" aria-label="Perillas superpuestas de fuente y pantallas"></canvas>
    </div>
    <div id="crtDisplayLayer" class="crtDisplayLayer" hidden aria-hidden="true">
      <div class="crtDisplayStage">
        <section class="crtDisplayUnit crtDisplayDecoder">
          <header><b>MONITOR CRT 2</b><span>DECODER LOCAL DIRECTO · SIN WEBSOCKET</span></header>
          <div class="crtDisplayTube"><canvas id="crtDisplayDecoderCanvas" aria-label="Monitor CRT 2 ampliado"></canvas></div>
        </section>
      </div>
      <div class="crtDisplayStatus"><span id="crtDisplayStatusText">MONITOR CRT 2 · RENDER LOCAL DIRECTO</span><b id="crtDisplayProgram">--</b></div>
    </div>
    <div class="hiddenTelemetry" aria-hidden="true"><div id="registers"></div><div id="instructionBox">--</div></div>
  </div>
  <div class="bottomGrid cycleOnly">
    <div class="panel cyclePanel"><div class="panelTitle">CICLO FETCH · DECODE · EXECUTE</div><canvas id="cycleCanvas"></canvas></div>
  </div>
 </section>
 <aside class="panel rightPanel">
  <div class="panelTitle">INSTRUMENTACIÓN DE LABORATORIO</div>
  <div id="gauges" class="gaugeGrid"></div>
  <div class="sectionTitle">REGISTRO DE EVENTOS</div>
  <div id="events" class="events"></div>
 </aside>
</main></div>
<script src="<?=asset_v('assets/js/core/ssem_spec.js')?>"></script>
<script src="<?=asset_v('assets/js/core/program_codec.js')?>"></script>
<script src="<?=asset_v('assets/js/core/ssem_engine.js')?>"></script>
<script src="<?=asset_v('assets/js/core/ssem_self_test.js')?>"></script>
<script src="<?=asset_v('assets/js/core/machine_controller.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/hmi_common.js')?>"></script>
<script src="<?=asset_v('assets/js/data/builtin_programs.js')?>"></script>
<script src="<?=asset_v('assets/js/data/program_catalog.js')?>"></script>
<script>(()=>{
const programs={...window.BUILTIN_PROGRAMS},catalog={...window.SSEM_PROGRAM_CATALOG};
const demos={
 '01 · Sumar 12 + 7':'; El único cálculo aritmético es la resta.\n; Avanza con STEP y mira ACC y M[30].\n01 LDN 28  ; ACC = −12\n02 SUB 29  ; ACC = −19\n03 STO 30  ; guardar −19\n04 LDN 30  ; invertir signo\n05 STO 30  ; M[30] = 19\n06 STP\n\n28 NUM 12\n29 NUM 7\n30 NUM 0',
 '02 · Restar 9 − 4':'; LDN cambia el signo del dato\n01 LDN 20\n02 SUB 21\n03 STO 22\n04 STP\n20 NUM -9\n21 NUM 4\n22 NUM 0',
 '03 · Salto condicional':'; Prueba cambiar 5 por -5 en 18.\n; Si ACC es negativo salta la línea 03.\n01 LDN 18\n02 CMP\n03 STP\n04 STO 19\n05 STP\n18 NUM 5\n19 NUM 0',
 '04 · Contador':'; Suma 1 hasta obtener 5 en M[20].\n01 LDN 20\n02 SUB 21\n03 STO 22\n04 LDN 22\n05 STO 20\n06 SUB 23\n07 CMP\n08 STP\n09 JMP 24\n20 NUM 0\n21 NUM 1\n22 NUM 0\n23 NUM 5\n24 NUM 0'
};
Object.entries(demos).forEach(([title,asm],i)=>{
 const file=['suma12','resta9','salto5','contador5'][i]+'.asm';
 programs[file]=asm;catalog[file]={label:title.slice(5),help:asm.split('\n')[0].slice(2)}
});
window.BUILTIN_PROGRAMS=Object.freeze(programs);window.SSEM_PROGRAM_CATALOG=Object.freeze(catalog);
})();</script>
<script src="<?=asset_v('assets/js/data/program_profiles.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/memory_canvas.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/decoder.js')?>"></script>
<script src="<?=asset_v('assets/js/app.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/immersive_upgrade.js')?>"></script>

<!-- Permanent HMI modules: one file per block/concept -->
<script src="<?=asset_v('assets/js/hmi/power_supply.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/machine_status.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/scene_layout.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/screen_calibration.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/tube_coordinates.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/main_scene.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/crt_controls.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/power_supply_controls.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/interaction_guard.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/program_loader.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/io_switch_panel.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/relay_banks.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/sound_unit.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/oscilloscope.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/monitor2_crt.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/crt_display.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/crt2_panel_controls.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/memory_canvas_overlay.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/scene_controller.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/main_compositor.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/modular_bootstrap.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/program_editor.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/baby_invaders_runtime.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/baby_pacman_mini_runtime.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/baby_experimental_suite_runtime.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/baby_music_grid_interaction.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/final_navigation.js')?>"></script>
<script src="<?=asset_v('assets/js/hmi/museum_experience.js')?>"></script>
<script>
if(!window.BabySSEMSelfTest?.ok || !window.SSEM || typeof window.toggleMasterPower!=='function'){
 document.body.inert=true;
 const error=document.createElement('dialog');
 error.textContent='SSEM · Falló la comprobación del motor. Revisa la instalación.';
 document.body.append(error);error.showModal();
}
</script><style>
.topbar .babyNav{display:flex;align-items:center;min-width:0;gap:6px}
.topbar .babyNav #tabs{flex:1}
.babyNav .babyAction{position:relative;z-index:30;flex:none;border:1px solid #997a3b;border-radius:6px;color:#ffe3a3;background:linear-gradient(#1c1913,#070705);height:43px;padding:0 13px;font:bold 12px system-ui;cursor:pointer}
.babyAction:hover,.babyAction:focus-visible{border-color:#ffcf56;color:white}
#babyFull[hidden]{display:none!important}
@media(max-width:1350px){.babyNav #tabs button,.babyNav .babyAction{padding:0 6px!important;font-size:10px!important}}
</style>
<script>
(()=>{
 const back=document.getElementById('babyReturn'),full=document.getElementById('babyFull');
 const menu=new URL('../../../../categoria.php',location.href);menu.searchParams.set('ruta',location.search.includes('asm=1')?(new URL(location.href).searchParams.get('menu')||'04.- Lenguajes de Programación/02.- Machine Code'):'03.- Simulación de Computadoras');
 let leaving=false;
 function shutdown(){
 if(leaving)return;leaving=true;
 try{if(window.SSEM?.power)window.toggleMasterPower()}finally{if(window.SSEM)SSEM.running=false}
 }
 function leave(){
 try{shutdown()}finally{location.replace(menu.href)}
 }
 back.onclick=()=>{if(history.state?.ssem)history.back();else leave()};
 window.addEventListener('popstate',leave);
 window.addEventListener('pagehide',shutdown);
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
 function sync(){full.hidden=!!document.fullscreenElement||!document.fullscreenEnabled}
 document.addEventListener('fullscreenchange',sync);sync();
 full.onclick=()=>document.documentElement.requestFullscreen?.().catch(()=>{full.title='Usa F11 para ampliar'});
})();
</script>
<style>
.babyNav #goAsm{white-space:nowrap;color:#8ffaca}
@media(max-width:1450px){.babyNav #tabs button,.babyNav .babyAction{padding:0 5px!important;font-size:10px!important}.topbar{grid-template-columns:225px minmax(0,1fr) 282px!important}.topbar .title{font-size:14px!important}}
#asmDesk{--mint:#80f9b6;--gold:#ffce7f;--edge:#34443f;--muted:#a2b8b0;position:fixed;inset:0;max-width:none;max-height:none;width:100vw;height:100dvh;margin:0;background:radial-gradient(ellipse at 55% -40%,#254038,#0a1313 67%);border:0;color:#deece4;padding:1vw;overflow:auto;font:clamp(12px,1vw,17px)/1.4 system-ui;text-align:left}
#asmDesk[open]{display:grid;grid-template-rows:auto minmax(0,1fr);gap:.8em}
#asmDesk *{box-sizing:border-box;letter-spacing:normal;text-shadow:none}
#asmDesk .bar{display:flex;align-items:center;gap:.55em;flex-wrap:wrap}
#asmDesk .push{margin-left:auto}
#asmDesk h1{font:600 1.48em system-ui;margin:0;color:#ffdeb1}
#asmDesk small,#asmDesk h2{font:700 .88em monospace;letter-spacing:.08em;color:var(--gold);margin:0}
#asmDesk h2{padding-bottom:.65em;border-bottom:1px solid var(--edge);margin-bottom:.6em}
#asmDesk button,#asmDesk input,#asmDesk select{font:600 .91em system-ui;min-height:2.75em;height:auto;width:auto;min-width:0;padding:.45em .9em;color:#eee1c6;border:1px solid #726142;background:linear-gradient(#272823,#141612);border-radius:5px;box-shadow:none;white-space:nowrap;cursor:pointer}
#asmDesk option{background:#112321}#asmDesk button:hover,#asmDesk button:focus-visible{border-color:var(--mint);color:var(--mint)}
#asmDesk button:disabled{opacity:.45;cursor:default}
#asmDesk .primary{color:#062519;background:#81eab0;border-color:#97ffba}
#asmDesk .primary:hover{color:black;background:#baffd8}
#asmDesk .cols{display:grid;grid-template-columns:1fr 1.15fr .72fr;gap:.8em;min-height:0}
#asmDesk .stack{display:flex;flex-direction:column;gap:.8em;min-height:0;min-width:0}
#asmDesk section{padding:1em;border:1px solid var(--edge);background:#101c1c;border-radius:9px;min-width:0}
#asmDesk .grow{display:flex;flex-direction:column;flex:1;min-height:0}
#asmDesk #programSource{display:block;flex:1;min-height:0;width:100%;resize:none;padding:1em;font:1.08em/1.55 Consolas,monospace;color:#c6ffda;background:#071210;border:1px solid #334c40;border-radius:5px;margin:.7em 0;white-space:pre;tab-size:2}
#asmDesk .field{background:#081211;color:#d7f3e1;cursor:text;flex:1;min-width:4em;font:1em monospace}
#asmDesk #lib{flex:1;min-width:0}#asmDesk #programSelect{width:100%;min-width:0;max-width:100%;height:34px}
#asmDesk .hint{color:var(--muted);margin:.65em 0;font-size:.94em}
#asmDesk #store{display:grid;grid-template-rows:repeat(32,1fr);flex:1;min-height:0;margin:.4em 0;background:#03130c;border:1px solid #2b5440;box-shadow:inset 0 0 25px #000;padding:.4em;border-radius:8px}
#asmDesk #store button{background:transparent;border:none;padding:0 .4em;min-height:0;font:clamp(10px,min(1.12vw,1.6vh),18px)/1 monospace;display:flex;justify-content:space-between;color:#78e699;align-items:center}
#asmDesk #store button:hover,#asmDesk #store .chosen{background:#224b38}
#asmDesk #store .ci{color:var(--gold);box-shadow:inset 3px 0 var(--gold)}
#asmDesk #store i{font-style:normal;color:#8fa89b}#asmDesk #store span{letter-spacing:.1em;text-shadow:0 0 7px #42ff7855}
#asmDesk .line{display:flex;align-items:center;justify-content:space-between;padding:.27em 0;border-bottom:1px solid #243632;gap:.5em}
#asmDesk b{color:var(--mint);font-family:monospace}
#asmDesk b.off{color:#96aaa1}#asmDesk b.fault{color:#ff966f}
#asmDesk .cmd{display:grid;grid-template-columns:1fr 1fr;gap:.45em}
#asmDesk #logAsm{overflow:auto;flex:1;min-height:0;white-space:pre-wrap;overflow-wrap:anywhere;background:#040e0b;color:#9aeabb;font:.96em/1.45 monospace;margin:0 0 .5em;padding:.5em}
#asmDesk #hintAsm{min-height:3em;color:#ffdeab;font:.96em/1.38 monospace;padding:.5em 0}
#asmDesk #mods{overflow:auto;min-height:0;flex:1}
#asmDesk #measure{font:1em monospace;margin:.4em 0;color:#b8ddc7}
#asmDesk .tall{height:26vh;min-height:135px;display:flex;flex-direction:column}
@media(max-height:760px){#asmDesk{font-size:12px;padding:7px}#asmDesk section{padding:.65em}#asmDesk .line{padding:.14em 0}}
@media(max-width:1080px){#asmDesk .cols{grid-template-columns:1fr 1fr .76fr}#asmDesk #store span{letter-spacing:0}#asmDesk button{padding:.3em .45em}}
@media(max-width:900px),(max-height:610px){#asmDesk[open]{display:block}#asmDesk .cols{display:block}#asmDesk .stack{min-height:680px;margin-top:10px}}
</style>
<dialog id="asmDesk" aria-label="Puesto de programación de la Baby">
<div class="bar"><div><small>UNIVERSE　/　MACHINE CODE　/　001</small><h1>Manchester Baby · Taller ASM</h1></div>
<b class="push" id="life"></b><button id="wide" title="Pantalla completa">⛶</button><button id="physical">↗ Ir a la máquina</button><button id="endAsm">Salir</button></div>
<div class="cols">
<div class="stack">
<section class="grow"><h2>01　 /　 EDITOR DE PROGRAMAS</h2>
<div class="bar"><div id="lib"></div><button id="openAsm">Cargar</button><button id="blank">Nuevo</button></div>
<div id="sourceSlot" style="display:contents"></div>
<div class="bar"><input id="fileAsm" class="field" placeholder="Nombre de la copia" aria-label="Nombre" maxlength="40"><button id="saveAsm">Guardar</button><button class="primary" id="assemble">Aplicar ASM</button></div>
<div id="hintAsm"></div><div class="bar"><select id="ops" aria-label="Diccionario ASM"></select><span class="hint">La ejecución comienza en 01</span></div></section>

</div>
<div class="stack"><section class="grow"><h2>02　 /　 WILLIAMS · MEMORIA EN VIVO</h2>
<div class="bar"><small id="memName">32 × 32</small><button id="formatAsm" class="push">Ver puntos y rayas</button></div>
<div id="store"></div>
<div id="measure"></div>
<form class="bar" id="poke"><b id="addr"></b><input class="field" id="val" aria-label="Entero con signo" placeholder="Valor decimal"><button id="writeMem">Escribir</button></form>
<div class="hint">Bit 0 a la izquierda. Selecciona una fila para leerla. La línea ámbar indica CI.</div><div class="trace"><h2>03　 /　 TERMINAL · TRAZA</h2><pre id="logAsm" role="log"></pre><form class="bar" id="cli"><b>ASM &gt;</b><input id="lineAsm" autocomplete="off" class="field" placeholder="AYUDA" aria-label="Comando de terminal"><button>↵</button></form></div></section></div>
<div class="stack">
<section><h2>MANDOS SSEM</h2><div class="cmd"><button id="powerAsm">POWER</button><button id="stepAsm">STEP</button><button id="runAsm">RUN / PAUSE</button><button id="resetAsm">RESET</button></div></section>
<section><h2>REGISTROS</h2><div id="regs"></div></section>
<section class="grow"><h2>ESTADO DE LOS MÓDULOS</h2><div id="mods"></div><div class="hint" id="health"></div><button id="asmInspect">Revisar máquina ↗</button></section>
</div></div></dialog>
<style>
#asmDesk #regs{display:grid;grid-template-columns:1fr 1fr;column-gap:1em;font-size:.91em}
#asmDesk #mods .line{padding:.16em 0;font-size:.93em}
#asmDesk #mods{display:flex;flex-direction:column}
#asmDesk #mods .line{flex:1}
#asmDesk #wide[hidden]{display:none}
#asmDesk #ops{width:6.2em}
#asmDesk{font-size:clamp(12px,min(1.03vw,1.7vh),17px);color-scheme:dark}
#asmDesk .cols{grid-template-columns:minmax(0,1.34fr) minmax(0,1fr) minmax(226px,18%)}
#asmDesk .bar{flex-wrap:nowrap}
#asmDesk #programSource{height:0!important;max-height:none!important;line-height:1.45;scrollbar-color:#446858 #0a1715}
#asmDesk #store{flex:0 0 45vh;grid-template-rows:repeat(32,minmax(0,1fr));padding:.25em}
#asmDesk #store button{font:clamp(9px,min(1vw,1.33vh),16px)/1 monospace;justify-content:space-evenly}
#asmDesk #store span{letter-spacing:.12em}
#asmDesk .trace{display:flex;flex-direction:column;flex:1;min-height:0;margin-top:.5em}
#asmDesk .trace h2{padding:.35em 0;border-top:1px solid var(--edge);border-bottom:0;margin:0}
#asmDesk #mods .line{font:500 clamp(11px,1.42vh,15px)/1.15 system-ui;padding:0}
#asmDesk #regs{grid-template-columns:1fr}
#asmDesk .cmd button{padding:.35em .2em}
#asmDesk #measure{font-size:.91em}
#asmDesk #health{font-size:.84em}
#asmDesk #mods b{font-size:.9em}
@media(max-height:850px),(max-width:1300px){
 #asmDesk section{padding:.65em}
 #asmDesk .cols{grid-template-columns:1.18fr 1fr minmax(220px,19%)}
 #asmDesk .line{padding:.1em 0}
 #asmDesk #store span{letter-spacing:.04em}
 #asmDesk h2{margin-bottom:.35em;padding-bottom:.4em}
 #asmDesk #store{flex-basis:44vh}
 #asmDesk .stack:nth-child(2) .hint{display:none}
}
@media(max-width:1050px){#asmDesk .cols{grid-template-columns:1fr 1fr 200px}}
@media(max-width:900px),(max-height:610px){#asmDesk #store{flex-basis:340px}#asmDesk .bar{flex-wrap:wrap}#asmDesk #programSource{min-height:380px}}
@media(min-width:901px){
 #asmDesk .stack:nth-child(2) .hint{display:none}
 #asmDesk .stack:nth-child(2) section{padding:.75em}
 #asmDesk .trace{margin-top:.75em}
 #asmDesk #store button{justify-content:center;gap:2em}
}

@media(max-height:810px){#asmDesk #mods .line{padding:0}#asmDesk .hint{margin:.3em 0}#asmDesk #mods .line{font-size:11px}}
#asmDesk #store{padding:3px 5px}
#asmDesk #store button{display:grid;grid-template-columns:2.5em 1fr;gap:.8em;padding:0 .3em;font-weight:600}
#asmDesk #store i{border-right:1px solid #416052}
#asmDesk #store span{display:grid;grid-template-columns:repeat(4,1fr);gap:2%;letter-spacing:0}
#asmDesk #store em{display:grid;grid-template-columns:repeat(8,1fr);font-style:normal}
#asmDesk #store u{text-decoration:none;text-align:center;transform:scaleX(1.18)}
#asmDesk #store em:nth-child(even){background:#53c49d0c}
</style>
<script>
document.addEventListener('DOMContentLoaded',()=>{
const $=id=>document.getElementById(id),d=$('asmDesk'),M=window.SSEM,C=SSEMProgramCodec,H=SSEM_HW,U=SSEMUI,ctrl=BabySSEMMachine,src=$('programSource'),lib=$('programSelect');
if(!src||!window.BabySSEMSelfTest?.ok)return;
const help={LDN:'LDN n · Carga el negativo de M[n] en ACC.',SUB:'SUB n · Resta M[n] de ACC.',STO:'STO n · Copia ACC a la línea n.',CMP:'CMP · Si ACC es negativo omite la instrucción siguiente.',JMP:'JMP n · CI toma M[n]. La próxima búsqueda incrementa CI.',JRP:'JRP n · Suma M[n] a CI antes del incremento.',STP:'STP · Detiene la ejecución. RESET reinicia los registros.',NUM:'NUM x · Escribe un dato entero de 32 bits con signo.'};
let selected=30,dots=false,dirty=false,opened='',last='',lastStep='',opening=0;
const pad=n=>String(n).padStart(2,'0');
function say(text){const box=$('logAsm');box.textContent=(box.textContent+'› '+text+'\n').split('\n').slice(-90).join('\n');box.scrollTop=box.scrollHeight}
const home=document.createComment('Directorio de Baby');
lib.before(home);
function image(){
 const words=Array.from(M.mem),text=M.asmText||'',base=C.parse(text).memory;
 let lines=text.split('\n');
 words.forEach((v,i)=>{
 if(v===base[i])return;
 const pos=lines.findIndex(l=>new RegExp('^0*'+i+'(?:\\s*:|\\s+)').test(clean(l)));
 const row=pad(i)+' NUM '+v;
 if(pos<0)lines.push(row);else lines[pos]=row
 });
 const result=lines.join('\n'),check=C.parse(result);
 return check.loadedLines&&!check.warnings.length&&words.every((v,i)=>v===check.memory[i])?result:words.map((v,i)=>pad(i)+' NUM '+v).join('\n')
}
let stamp='',busy=false;
function sync(){
 const key=M.power?[M.programName,M.asmText,...M.mem].join('|'):'off';
 if(dirty||stamp===key)return;
 stamp=key;
 const name=M.power?M.programName||'':'',s=M.power&&(H.machineLoaded||M.mem.some(Boolean))?image():'';
 if(name!==opened)setText(name,s);
 else if(src.value!==s){const a=src.selectionStart,b=src.selectionEnd,y=src.scrollTop;src.value=s;src.setSelectionRange(a,b);src.scrollTop=y}
}
async function openSource(){
 if(busy)return;
 try{
 ready();if(M.running)throw Error('Pausa antes de cargar.');
 if(dirty&&!confirm('¿Descartar el borrador y cargar en la Baby?'))return;
 busy=true;const k=lib.value,n=M.loadSerial;
 await U.loadSelected();
 if(n===M.loadSerial||M.programName!==k)throw Error('No se pudo cargar '+k);
 dirty=false;stamp='';sync();say('En memoria · '+k)
 }catch(e){say(e.message)}finally{busy=false}
}
async function save(){
 if(busy)return;
 try{
 ready();if(M.running)throw Error('Pausa antes de guardar.');
 const name=$('fileAsm').value.trim().toLowerCase().replace(/\.asm$/,'');
 if(!/^[a-z0-9_-]{1,40}$/.test(name))throw Error('Usa letras sin tilde, números, guion o _.');
 const file=name+'.asm';
 if(Object.hasOwn(BUILTIN_PROGRAMS,file))throw Error('Programa protegido. Usa otro nombre.');
 if([...lib.options].some(o=>o.value===file)&&!confirm('¿Actualizar '+file+'?'))return;
 if(dirty)load();
 sync();if(!src.value.trim())throw Error('Memoria vacía.');
 busy=true;const asm=image(),n=M.loadSerial;
 await U.storeBaby(name,asm);
 if(n===M.loadSerial&&M.power){currentProgram=M.programName=file;M.asmText=asm;stamp='';sync()}
 say('Guardado en la Baby · '+file)
 }catch(e){say(e.message)}finally{busy=false}
}

const clean=line=>line.split(/;|--/)[0].trim();
function explain(){
 const s=src.value.split('\n')[src.value.slice(0,src.selectionStart).split('\n').length-1]||'';
 const m=clean(s).match(/^\d+:?\s+([a-z]+)/i);
 $('hintAsm').textContent=m&&help[m[1].toUpperCase()]||'Elige una orden o sitúa el cursor en una línea. Cargar reemplaza la memoria. F8 alterna la vista binaria.'
}
function setText(k,s){opened=k;src.readOnly=false;src.value=s;src.setSelectionRange(0,0);src.scrollTop=0;dirty=false;$('fileAsm').value=k.endsWith('.asm')?k.slice(0,-4):'';explain()}
function verify(){
 const parsed=C.parse(src.value),seen=new Set();
 if(parsed.warnings.length)throw Error(parsed.warnings[0]);
 if(!parsed.loadedLines)throw Error('El programa está vacío.');
 src.value.split(/\r?\n/).forEach((raw,i)=>{
 let line=clean(raw);if(!line||(!i&&/^\d+$/.test(line)))return;
 const m=line.match(/^(\d+)\s*:?\s+([a-z]+)(?:\s+(-?\d+))?$/i);
 const a=parseInt(line,10);if(seen.has(a))throw Error('Dirección repetida '+a);seen.add(a);
 if(!m)return;
 let op=m[2].toUpperCase(),v=Number(m[3]);
 if(!Object.hasOwn(C.OPCODES,op)&&op!=='NUM')throw Error('Orden desconocida '+op);
 if(!m[3]&&!(C.OPCODES[op]>=6))throw Error('Falta operando en '+a);
 if(m[3]&&(op==='NUM'?v< -2147483648||v>2147483647:v<0||v>31))throw Error('Operando fuera de rango en '+a)
 });return parsed
}
function ready(){if(window.BabySSEMMuseumStep?.active)throw Error('Espera a que termine STEP.');if(!M.power)throw Error('Enciende POWER y revisa los seis módulos.')}
function load(){
 verify();ready();if(M.running)throw Error('Pausa antes de cargar.');
 let filename=/^[\w.-]+\.(asm|snp)$/.test(opened)&&!dirty?opened:'taller.asm';
 const p=M.loadASM(src.value);currentProgram=filename;M.programName=filename;ctrl.afterLoad();dirty=false;stamp='';opened=filename;
 const sel=$('programSelect');if([...sel.options].some(o=>o.value===filename))sel.value=filename;
 say('Williams cargado · '+p.loadedLines+' líneas. STEP ejecuta una instrucción.');
}
function action(fn){try{fn()}catch(e){say('⚠ '+e.message)}paint()}
function command(cmd){
 const [op,arg]=cmd.trim().toUpperCase().split(/\s+/);
 if(op==='AYUDA'||op==='HELP')return say('POWER · LIST · OPEN · SAVE nombre · LOAD · STEP · RUN · PAUSE · RESET · MEM 30 · REG · CLEAR');
 if(op==='LIST'){ready();return say(image())}if(op==='SAVE'){if(arg)$('fileAsm').value=arg.toLowerCase();return save()}if(op==='OPEN')return openSource();
 if(op==='CLEAR')return $('logAsm').textContent='';
 if(op==='REG')return say('CI '+M.ci+'  PI '+M.pi+'  ACC '+M.acc);
 if(op==='POWER')return window.toggleMasterPower();
 if(op==='LOAD')return load();
 ready();
 if(op==='MEM'&&/^\d+$/.test(arg)&&+arg<32){select(+arg);return say('M['+arg+'] = '+M.mem[selected])}
 if(op==='RESET'){U.reset();return say('Registros reiniciados. La memoria se conserva.')}
 if(!H.machineLoaded)throw Error('Carga primero un programa.');
 if(M.halted)throw Error('STOP activo. Usa RESET o LOAD.');
 if(op==='STEP'){M.running=false;M.step();return say('CI '+pad(M.ci&31)+'  '+M.lastOp+'  ACC '+M.acc)}
 if(['RUN','PAUSE','TOGGLE'].includes(op)){if(op==='TOGGLE'||M.running!==(op==='RUN'))U.runPause();return}
 throw Error('Comando desconocido. Escribe AYUDA.')
}
function select(n){selected=n;$('val').value=M.mem[n];paint()}
const rows=Array.from({length:32},(_,i)=>{
 const b=document.createElement('button');b.innerHTML='<i>'+pad(i)+'</i><span></span>';b.onclick=()=>select(i);$('store').append(b);return b
});
const line=(a,b,c='')=>'<div class="line"><span>'+a+'</span><b class="'+c+'">'+b+'</b></div>';
function paint(){
 if(!d.open)return;$('wide').hidden=!!document.fullscreenElement;sync();
 let flags=H.breakers,partial=flags.some(Boolean)&&!flags.every(Boolean),state=partial?'ALIMENTACIÓN PARCIAL':ctrl.lifecycle();
 $('life').textContent=state;$('life').className='push '+(partial?'fault':'');
 $('powerAsm').style.color=M.power?'#8effbc':'#ffcf83';
 $('memName').textContent=M.power?(M.programName||'32 × 32'):'SIN ALIMENTACIÓN';if(dirty)$('memName').textContent+=' · BORRADOR';
 $('writeMem').disabled=!M.power||M.running;
 rows.forEach((b,i)=>{
 const bits=M.power?C.wordToDisplayBits(M.mem[i]):'·'.repeat(32);
 const t=(dots?bits.replaceAll('0','·').replaceAll('1','−'):bits).match(/.{8}/g).join(' ');
 if(b.dataset.word!==t){
 b.dataset.word=t;
 const row=b.lastChild;
 if(!row.children.length)for(let n=0;n<4;n++){
 const group=document.createElement('em');
 for(let j=0;j<8;j++)group.append(document.createElement('u'));
 row.append(group)
 }
 t.split(' ').forEach((byte,n)=>Array.from(byte,(bit,j)=>{const cell=row.children[n].children[j];if(cell.textContent!==bit)cell.textContent=bit}))
 b.setAttribute('aria-label',pad(i)+' · '+t)
 }
 b.className=(i===selected?'chosen ':'')+(M.power&&(M.ci&31)===i?'ci':'')
 });
 let v=M.mem[selected],dec=C.decode(v);
 $('addr').textContent='M['+pad(selected)+']';
 $('measure').textContent=M.power?'Decimal '+v+'   /   Como orden · '+dec.name+(dec.opcode<6?' '+dec.addr:''):'POWER para leer el tubo';
 const reg=line('CI · Control',M.power?M.ci:'—')+line('PI · Orden',M.power?M.pi:'—')+line('ACC',M.power?M.acc:'—')+line('Ciclos',M.power?M.cycles:'—');
 if($('regs').innerHTML!==reg)$('regs').innerHTML=reg;
 const parts=ctrl.components();
 let html=['Power supply · MAIN','Filamentos · LT','Rectificador · HT','Reloj · CLOCK','Tubo · CRT','Puertas · GATES'].map((x,i)=>line(x,flags[i]?'OK':partial?'FALLA':'OFF',flags[i]?'':partial?'fault':'off')).join('');
 for(let [k,n] of Object.entries({cpuLogic:'CPU',williams:'Memoria Williams',relayBanks:'Relés',programLoader:'Cargador',oscilloscope:'Osciloscopio',monitor2:'Monitor inverso',ioPanel:'Entrada / salida'}))html+=line(n,parts[k]?'ACTIVO':M.power?'ESPERA':'OFF',parts[k]?'':'off');
 if(last!==html){last=html;$('mods').innerHTML=html}
 $('health').textContent=partial?'Interruptor abierto. Revisa el panel físico.':'Estado de alimentación y actividad simulada.';
 const token=M.instructionsExecuted+' '+M.halted+' '+state;
 if(token!==lastStep){if(M.halted)say('STOP · ACC '+M.acc+' · M['+selected+'] = '+v);lastStep=token}
}
function expand(){
 if(!document.fullscreenElement&&navigator.userActivation?.isActive)document.documentElement.requestFullscreen?.().catch(()=>{})
}
function moveSelector(move){
 const key=lib.value;move();lib.value=key;
}
function show(){
 if(d.open)return;
expand();moveSelector(()=>$('lib').append(lib));
 d.showModal();paint();$('lineAsm').focus()
}
function hide(){expand();moveSelector(()=>home.after(lib));d.close();$('goAsm').focus()}
$('sourceSlot').append(src);src.oninput=()=>{dirty=true;opening++;explain()};src.onkeyup=src.onclick=explain;
for(let k of Object.keys(help))$('ops').add(new Option(k,k));
$('ops').onchange=()=>{$('hintAsm').textContent=help[$('ops').value]};
$('goAsm').onclick=show;$('physical').onclick=$('asmInspect').onclick=hide;
$('programEditorBtn').addEventListener('click',e=>{e.stopImmediatePropagation();show()},true);
$('endAsm').onclick=()=>$('babyReturn').click();
$('wide').onclick=()=>$('babyFull').click();
$('openAsm').onclick=()=>openSource(lib.value);$('blank').onclick=()=>{if(!dirty||confirm('¿Descartar los cambios?')){opening++;setText('','01 STP\n');dirty=true;src.focus()}};$('saveAsm').onclick=save;
for(let [id,op] of Object.entries({assemble:'LOAD',powerAsm:'POWER',stepAsm:'STEP',runAsm:'TOGGLE',resetAsm:'RESET'}))$(id).onclick=()=>action(()=>command(op));
$('cli').onsubmit=e=>{e.preventDefault();let x=$('lineAsm').value;$('lineAsm').value='';action(()=>command(x))};
$('poke').onsubmit=e=>{e.preventDefault();action(()=>{ready();const x=$('val').value.trim();if(M.running||! /^-?\d+$/.test(x)||+x< -2147483648||+x>2147483647)throw Error('Pausa y usa un entero de 32 bits.');M.mem[selected]=+x;say('M['+selected+'] ← '+x)})};
$('formatAsm').onclick=()=>{dots=!dots;$('formatAsm').textContent=dots?'Ver binario':'Ver puntos y rayas';paint()};
d.oncancel=e=>{e.preventDefault();hide()};
d.addEventListener('keydown',e=>{if(e.key==='F8'){e.preventDefault();$('formatAsm').click()}if(e.key!=='Escape')e.stopPropagation()});
d.addEventListener('keyup',e=>e.stopPropagation());
$('babyReturn').addEventListener('click',e=>{if(dirty&&!confirm('Hay cambios sin guardar. ¿Cerrar la sesión?'))e.stopImmediatePropagation()},true);
const originalLoad=U.loadSelected.bind(U);
U.loadSelected=async()=>{
 if(!d.open&&dirty&&!confirm('¿Descartar el borrador del taller para cargar otro programa?'))return;
 const n=M.loadSerial;
 await originalLoad();
 if(M.loadSerial!==n){
 dirty=false;stamp='';lib.value=M.programName;
 if(window.SSEM_EDITOR)SSEM_EDITOR.name=M.programName.replace(/\.[^.]+$/,'');
 lib.dispatchEvent(new Event('change'))
 }
};
function fresh(){
 action(()=>{
 ready();if(M.running||busy)throw Error('Pausa antes de crear.');
 if((dirty||H.machineLoaded)&&!confirm('¿Reemplazar el contenido de Williams por un programa nuevo?'))return;
 const name=prompt('Nombre del programa nuevo','nuevo')?.trim().toLowerCase();
 if(!name)return;
 if(!/^[a-z0-9_-]{1,40}$/.test(name)||Array.from(lib.options).some(o=>o.value===name+'.asm'))return alert('Usa un nombre nuevo con letras, números, guion o _.');
 M.loadASM('01 STP\n');currentProgram=M.programName=name+'.asm';ctrl.afterLoad();
 if(window.SSEM_EDITOR)SSEM_EDITOR.name=name;
 lib.selectedIndex=-1;dirty=false;stamp='';show();sync();src.focus();say('Nuevo en Williams. Usa Guardar para añadirlo al directorio.');
 })
}
$('blank').onclick=U.newMemoryProgram=fresh;
U.saveMemoryProgram=()=>{
 if(!M.power||M.running||!H.machineLoaded)return alert('Enciende la Baby y pausa un programa cargado.');
 if(dirty)return alert('Revisa el borrador en el taller antes de guardar.');
 sync();const name=prompt('Guardar memoria como',M.programName.replace(/\.[^.]+$/,''));
 if(name){$('fileAsm').value=name;show();save()}
};
let exiting=false;
 $('babyReturn').addEventListener('click',()=>exiting=true,true);
 window.addEventListener('beforeunload',e=>{if(!exiting&&(dirty||M.running)){e.preventDefault();e.returnValue=''}});
 say('POWER → elige un programa → Cargar → STEP o RUN. Guarda con SAVE nombre.');
setInterval(paint,120);
if(new URLSearchParams(location.search).has('asm'))show();
});
</script>
</body></html>