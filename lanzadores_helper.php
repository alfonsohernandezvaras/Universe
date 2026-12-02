<?php
declare(strict_types=1);
require_once __DIR__.'/media_helper.php';
function universeLauncherConfig(): array {
    $c = require __DIR__.'/config_lanzadores.php';
    return is_array($c) ? $c : [];
}
function universeSafeFolder(string $relative): string|false {
    $base=realpath(universeRoot());
    if ($base===false || $relative==='' || str_contains($relative,"\0") || str_contains($relative,'\\')) return false;
    $dir=realpath($base.'/'.$relative);
    return ($dir!==false && str_starts_with($dir,$base.DIRECTORY_SEPARATOR) && is_dir($dir)) ? $dir : false;
}
function universeLauncher(string $relative): ?array {
    $dir=universeSafeFolder($relative);
    if($dir===false) return null;
    $config=universeLauncherConfig();
    foreach(($config['archivos_inicio']??[]) as $filename) {
        if(!is_string($filename) || !preg_match('/^[a-zA-Z0-9_-]+\.(php|html|htm)$/iD',$filename)) continue;
        $candidate=$dir.'/'.$filename;
        if(is_file($candidate) && !is_link($candidate)) {
            $parts=array_map('rawurlencode',explode('/',$relative));
            return ['file'=>$filename,'url'=>'media/categorias/'.implode('/',$parts).'/'.rawurlencode($filename)];
        }
    }
    return null;
}
