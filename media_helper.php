<?php
declare(strict_types=1);
/** Carpeta relativa segura: nunca permite salir de media/categorias. */
function universeRoot(): string { return __DIR__ . '/media/categorias'; }
function universeFolders(string $relative = ''): array {
    $base=realpath(universeRoot());
    if ($base===false) return [];
    $path=$relative===''?$base:realpath($base . '/' . str_replace('\\','/',$relative));
    if ($path===false || ($path!==$base && !str_starts_with($path,$base.DIRECTORY_SEPARATOR)) || !is_dir($path)) return [];
    $out=[];
    foreach (new DirectoryIterator($path) as $entry) {
        if (!$entry->isDir() || $entry->isDot() || str_starts_with($entry->getFilename(),'.')) continue;
        $folder=$entry->getFilename();
        // Excluir infraestructura del catalogo en todos los niveles.
        // Los motores permanecen accesibles para los emuladores.
        if (in_array(strtolower($folder), ['motor', 'motores'], true)) continue;
        $name=preg_replace('/^\d+\s*\.-\s*/u','',$folder);
        $child=($relative===''?'':$relative.'/').$folder;
        $out[]=['folder'=>$folder,'name'=>$name,'relative'=>$child,'image'=>universeFolderImage($child,$name)];
    }
    usort($out,static function($a,$b){
        preg_match('/^(\d+)\s*\.-/u',$a['folder'],$ma);
        preg_match('/^(\d+)\s*\.-/u',$b['folder'],$mb);
        if(isset($ma[1],$mb[1])) return (int)$ma[1] <=>(int)$mb[1] ?: strnatcasecmp($a['folder'],$b['folder']);
        if(isset($ma[1])) return -1;
        if(isset($mb[1])) return 1;
        return strnatcasecmp($a['folder'],$b['folder']);
    });
    return $out;
}
function universeFolderImage(string $relative, string $name): ?string {
    $base=realpath(universeRoot());
    $dir=realpath(universeRoot().'/'.$relative);
    if($base===false || $dir===false || !str_starts_with($dir,$base.DIRECTORY_SEPARATOR)) return null;
    $file=$dir.'/'.$name.'.png';
    if(!is_file($file)) return null;
    $parts=explode('/',str_replace('\\','/',$relative));
    return 'media/categorias/'.implode('/',array_map('rawurlencode',$parts)).'/'.rawurlencode($name.'.png').'?v='.filemtime($file);
}
function universeEscape(string $s): string {return htmlspecialchars($s,ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8');}
