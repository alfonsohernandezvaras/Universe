<?php
header('Cache-Control: no-store');
$files=@json_decode((string)@file_get_contents(__DIR__.'/archivos.json'),true);
$bad=[];
if(!is_array($files)||count($files)<10)$bad[]='archivos.json';
else foreach($files as $path=>$hash){
 $f=__DIR__.'/motor/'.$path;
 if(!is_file($f)||@hash_file('sha256',$f)!==$hash)$bad[]=$path;
}
$state=['id'=>'SSEM-1948','version'=>'R29','desarrollada'=>true,'archivosVerificados'=>!$bad,'fallos'=>$bad,'requiereAutoprueba'=>true];
if(isset($_GET['estado'])){header('Content-Type: application/json');echo json_encode($state);exit;}
if($bad){
 http_response_code(503);
 header('Content-Type: text/plain; charset=utf-8');
 exit("SSEM · Revisa la instalación de la Baby.\n".implode("\n",$bad));
}
ob_start();
require __DIR__.'/motor/index.php';
echo str_replace('<head>','<head><base href="motor/">',ob_get_clean());
