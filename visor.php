<?php
declare(strict_types=1);
require_once __DIR__.'/lanzadores_helper.php';
$ruta=(string)($_GET['ruta']??'');
$launcher=universeLauncher($ruta);
// Universe SSEM R28
if ($ruta==='04.- Lenguajes de Programación/02.- Machine Code/01.- Manchester Baby (SSEM)' && $launcher!==null) {
    header('Location: '.$launcher['url'],true,302);
    exit;
}
if($launcher===null){http_response_code(404);exit('Kiosco no encontrado o archivo de inicio no configurado.');}
// Universe · R24 · Abrir simuladores de computadora directamente
if (str_starts_with($ruta,'03.- Simulación de Computadoras/') && !in_array('..',explode('/',$ruta),true)) {
    header('Location: '.$launcher['url'], true, 302);
    exit;
}
$parts=explode('/',$ruta);
$name=preg_replace('/^\d+\s*\.-\s*/u','',end($parts));
$parent=implode('/',array_slice($parts,0,-1));
$back=$parent!==''?'categoria.php?ruta='.rawurlencode($parent):'index.php';
?><!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title><?=universeEscape($name)?> · UNIVERSE</title><style>
*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;background:#050915;color:#eef1ff;font-family:Arial,sans-serif}.shell{height:100dvh;display:flex;flex-direction:column}.toolbar{min-height:52px;display:flex;align-items:center;gap:16px;padding:8px 18px;background:#0b1225;border-bottom:1px solid #344267}.toolbar a,.toolbar button{color:#eef1ff;background:#182544;border:1px solid #40517b;border-radius:7px;padding:9px 14px;text-decoration:none;cursor:pointer}.toolbar strong{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.frame{width:100%;flex:1;border:0;background:white}.shell:fullscreen{width:100%;height:100%;background:#050915}
</style></head><body><div class="shell" id="shell"><div class="toolbar"><a href="<?=universeEscape($back)?>">← VOLVER</a><strong>UNIVERSE / <?=universeEscape($name)?></strong><button type="button" id="full">⛶ PANTALLA COMPLETA</button></div><iframe class="frame" title="<?=universeEscape($name)?>" src="<?=universeEscape($launcher['url'])?>" allow="fullscreen" allowfullscreen></iframe></div>
<script>
const shell=document.getElementById('shell');document.getElementById('full').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await shell.requestFullscreen();}catch(e){alert('El navegador no permitió pantalla completa.');}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.fullscreenElement)location.href=<?=json_encode($back,JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT)?>;});
</script></body></html>
