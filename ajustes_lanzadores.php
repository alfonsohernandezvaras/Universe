<?php
declare(strict_types=1);
require_once __DIR__.'/lanzadores_helper.php';
// Administrador LOCAL: no exponer en un servidor accesible desde Internet.
// Solo permite conexiones desde el propio equipo (localhost).
$remote=$_SERVER['REMOTE_ADDR']??'';
if(!in_array($remote,['127.0.0.1','::1'],true)){http_response_code(403);exit('Configuración disponible solo desde localhost.');}
session_start();
if(empty($_SESSION['universe_csrf']))$_SESSION['universe_csrf']=bin2hex(random_bytes(24));
$cfg=universeLauncherConfig();$error='';$saved=false;
if($_SERVER['REQUEST_METHOD']==='POST'){
    if(!hash_equals($_SESSION['universe_csrf'],(string)($_POST['csrf']??''))){http_response_code(403);exit('Token inválido.');}
    $raw=trim((string)($_POST['archivos']??''));
    $names=array_values(array_unique(array_filter(array_map('trim',preg_split('/\r?\n/',$raw)))));
    if(count($names)<1||count($names)>60)$error='Indica entre 1 y 60 nombres de archivo.';
    foreach($names as $n){if(!preg_match('/^[a-zA-Z0-9_-]+\.(php|html|htm)$/iD',$n)){$error='Nombre no permitido: '.$n.'. Usa nombres simples y extensión PHP, HTML o HTM.';break;}}
    if($error===''){
        $new=['archivos_inicio'=>$names,'modo'=>'visor'];
        $content="<?php\n// UNIVERSE - configuración global de lanzadores.\nreturn ".var_export($new,true).";\n";
        $path=__DIR__.'/config_lanzadores.php';
        $tmp=tempnam(__DIR__,'launcher_');
        if($tmp===false||file_put_contents($tmp,$content,LOCK_EX)===false||!rename($tmp,$path)){$error='No se pudo guardar. Revisa permisos de escritura en la carpeta Universe.';if($tmp!==false)@unlink($tmp);}else{$cfg=$new;$saved=true;}
    }
}
?><!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Configuración de lanzadores · UNIVERSE</title><style>
*{box-sizing:border-box}body{background:#070d1d;color:#eff2ff;font:16px Arial,sans-serif;margin:0;padding:36px}main{max-width:850px;margin:auto}h1{font-size:36px}p,li{color:#b9c6e5;line-height:1.6}.panel{background:#101b33;border:1px solid #34486c;border-radius:16px;padding:25px}textarea{width:100%;height:260px;padding:16px;background:#080f20;color:#fff;border:1px solid #56719b;border-radius:8px;font:16px Consolas,monospace;line-height:1.7}button,a.button{display:inline-block;margin-top:18px;padding:12px 22px;border:1px solid #6d89bc;border-radius:8px;background:#273e68;color:white;text-decoration:none;cursor:pointer}.ok{color:#79e2ac}.error{color:#ff9999}code{color:#a8caff}
</style></head><body><main><a class="button" href="index.php">← VOLVER A UNIVERSE</a><h1>Configuración de lanzadores</h1><p>Agrega un nombre por línea, en orden de prioridad. Al entrar en cualquier carpeta, UNIVERSE busca estos archivos; el primero encontrado se ejecuta en el visor de la misma pestaña. Las subcarpetas internas del kiosco quedan reservadas para sus recursos.</p><div class="panel">
<?php if($saved):?><p class="ok">✓ Configuración guardada correctamente.</p><?php endif;?><?php if($error!==''):?><p class="error"><?=universeEscape($error)?></p><?php endif;?>
<form method="post"><input type="hidden" name="csrf" value="<?=universeEscape($_SESSION['universe_csrf'])?>"><label for="archivos"><strong>Archivos de inicio admitidos (prioridad de arriba hacia abajo)</strong></label><p>Extensiones compatibles: <code>.php</code>, <code>.html</code>, <code>.htm</code>. No se ejecutan automáticamente archivos JS ni EXE.</p><textarea id="archivos" name="archivos" spellcheck="false" required><?=universeEscape(implode("\n",$cfg['archivos_inicio']??[]))?></textarea><button type="submit">GUARDAR CONFIGURACIÓN</button></form></div><p>Ejemplo: <code>01.- No-ser/index.html</code>. La card aparece por la carpeta y su PNG; el visor se abre automáticamente al hacer clic.</p></main></body></html>
