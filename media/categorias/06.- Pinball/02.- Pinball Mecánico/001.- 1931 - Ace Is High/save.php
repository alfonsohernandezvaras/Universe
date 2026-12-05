<?php
header('Content-Type: application/json');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {http_response_code(405);exit;}
$raw=file_get_contents('php://input');$c=json_decode($raw,true);
if(strlen($raw)>200000 || !is_array($c) || !isset($c['pins'],$c['walls'],$c['holes'],$c['launch'],$c['ui']) || !is_numeric($c['radius']??null) || $c['radius']<3 || $c['radius']>20){http_response_code(400);exit;}
$f=__DIR__.'/machine.fix03.json';if(is_file($f))copy($f,$f.'.bak');$tmp=$f.'.tmp';if(file_put_contents($tmp,json_encode($c,JSON_PRETTY_PRINT),LOCK_EX)===false || !rename($tmp,$f)){http_response_code(500);exit;}echo '{"ok":true}';
