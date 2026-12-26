<?php
header('Cache-Control: no-store');
$machine='03.- Simulación de Computadoras/001.- Manchester Baby SSEM';
$dir=dirname(__DIR__,3).'/'.$machine;
if(!is_file($dir.'/index.php')){http_response_code(503);exit('Manchester Baby no disponible. Revisa Simulación de Computadoras.');}
header('Location: ../../../'.implode('/',array_map('rawurlencode',explode('/',$machine))).'/index.php?asm=1',302);
exit;
