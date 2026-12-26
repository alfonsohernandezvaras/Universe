<?php
declare(strict_types=1);
header('Cache-Control: no-store');
$name=preg_replace('/^\d+\s*\.-\s*/u','',basename(__DIR__));
$base=__DIR__.'/'.$name;
$default=$base.'.json';
$local=$base.'.local.json';
$engines=['MEC-CIL'=>'../MOTOR/Motores/MEC-CIL/engine.js'];
$canSave=in_array($_SERVER['REMOTE_ADDR']??'', ['::1','127.0.0.1'],true)
 && preg_match('/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/iD',$_SERVER['HTTP_HOST']??'');
function failR06(int $n,string $s):void {
 http_response_code($n);header('Content-Type: text/plain; charset=utf-8');exit($s);
}
function validR06($v):bool {
 if(!is_array($v)||count($v)!==4)return false;
 foreach(['rpm'=>[1,15],'volumen'=>[0,100],'aire'=>[0,100]] as $k=>[$min,$max])
  if(!is_int($v[$k]??null)||$v[$k]<$min||$v[$k]>$max)return false;
 $seq=$v['pasos']??null;
 if(!is_array($seq)||array_keys($seq)!==range(0,15))return false;
 foreach($seq as $b)if(!is_int($b)||$b<0||$b>255)return false;
 return true;
}
$c=json_decode((string)@file_get_contents($default),true);
$engine=$engines[$c['motor']??'']??null;
if(!$engine||!is_file(__DIR__.'/'.$engine)||!validR06($c['original']??null))failR06(500,'Revisa el motor y el JSON original de la card.');
if(is_link($local))failR06(409,'Archivo local no válido.');
if($_SERVER['REQUEST_METHOD']==='POST'){
 if(!$canSave||($_SERVER['HTTP_X_MECHANICAL']??'')!=='R06'||!empty($_SERVER['HTTP_ORIGIN'])&&!in_array($_SERVER['HTTP_ORIGIN'],['http://'.$_SERVER['HTTP_HOST'],'https://'.$_SERVER['HTTP_HOST']],true))failR06(403,'Guarda desde localhost.');
 $v=json_decode(file_get_contents('php://input',false,null,0,4097),true);
 if(!validR06($v))failR06(422,'Revisa los valores de la matriz.');
 $tmp=tempnam(__DIR__,'r06_');
 if(!$tmp||file_put_contents($tmp,json_encode($v,JSON_PRETTY_PRINT),LOCK_EX)===false||!@rename($tmp,$local)){
  if($tmp)@unlink($tmp);failR06(500,'No se pudo guardar. Comprueba permisos.');
 }
 exit('Guardado en esta máquina');
}
$v=is_file($local)?json_decode((string)file_get_contents($local),true):null;
$c['actual']=validR06($v)?$v:$c['original'];
$c['aviso']=is_file($local)&&!validR06($v)?'JSON local inválido. Se cargó el original.':'';
$c['guardar']=(bool)$canSave;
header('Content-Type: text/html; charset=utf-8');
?>
<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title><?=htmlspecialchars($name,ENT_QUOTES,'UTF-8')?></title>
<link rel="stylesheet" href="../MOTOR/Matriz/r06.css">
<body><main>Cargando instrumento…</main>
<script type="application/json" id="config"><?=json_encode($c,JSON_HEX_TAG|JSON_THROW_ON_ERROR)?></script>
<script type="module" src="<?=$engine?>"></script></body></html>
