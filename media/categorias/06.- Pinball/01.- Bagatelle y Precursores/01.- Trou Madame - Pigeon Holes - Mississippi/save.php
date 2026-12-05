<?php
// 01. Guardado local por modalidad, sin rutas suministradas por el cliente.
header('Content-Type: application/json');
function fail($s,$code=400){http_response_code($code);echo json_encode(['error'=>$s]);exit;}
if(!in_array($_SERVER['REMOTE_ADDR']??'', ['127.0.0.1','::1','::ffff:127.0.0.1'],true)||($_SERVER['REQUEST_METHOD']??'')!=='POST'||($_SERVER['HTTP_X_BAGATELLE_EDITOR']??'')!=='1')fail('No autorizado',403);
$m=$_GET['mode']??'';if(!in_array($m,['trou_madame','pigeon_holes','mississippi'],true))fail('Modalidad inválida');
$c=json_decode(file_get_contents('php://input',false,null,0,65537),true);$d=json_decode(file_get_contents(__DIR__.'/'.$m.'.default.json'),true);
// 02. Validación de estructura y números finitos.
function valid($a,$b){if(is_array($b)){if(!is_array($a)||array_keys($a)!==array_keys($b))return false;foreach($b as $k=>$v)if(!valid($a[$k],$v))return false;return true;}return (is_int($a)||is_float($a))&&is_finite($a)&&abs($a)<=10000;}
if(!valid($c,$d)||$c['target']<=0||$c['radius']<=0||$c['drag']<0||$c['maxSpeed']<=0||$c['ballCount']<1||$c['restitution']<0||$c['restitution']>1||$c['width']<1||$c['height']<1||$c['gx']!=0||$c['gy']!=0)fail('Configuración inválida');
// 03. Respaldo y escritura atómica.
$f=__DIR__.'/'.$m.'.v10.json';$lock=fopen($f.'.lock','c');if(!$lock||!flock($lock,LOCK_EX))fail('Bloqueo',500);$tmp=tempnam(__DIR__,'cfg_');if(!$tmp||file_put_contents($tmp,json_encode($c,JSON_PRETTY_PRINT))===false||(is_file($f)&&!copy($f,__DIR__.'/'.$m.'.v10.backup.json'))||!rename($tmp,$f))fail('Error de escritura',500);flock($lock,LOCK_UN);fclose($lock);echo '{"ok":true}';
