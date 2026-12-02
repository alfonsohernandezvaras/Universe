<?php
declare(strict_types=1);
require_once __DIR__.'/lanzadores_helper.php';
$ruta=(string)($_GET['ruta']??'');
$actual=universeSafeFolder($ruta);
if($actual===false) http_response_code(404);
$parts=explode('/',$ruta);
$folder=end($parts);
$title=preg_replace('/^\d+\s*\.-\s*/u','',$folder);
$children=$actual!==false?universeFolders($ruta):[];
$parent=count($parts)>1?implode('/',array_slice($parts,0,-1)):'';
$back=count($parts)>1?'categoria.php?ruta='.rawurlencode($parent):'index.php';
// Cuando la carpeta seleccionada contiene un lanzador, se abre el visor.
// Las subcarpetas internas del kiosco NO se muestran como categorías.
if($actual!==false && universeLauncher($ruta)!==null) {
    header('Location: visor.php?ruta='.rawurlencode($ruta),true,302);
    exit;
}
?><!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title><?=universeEscape($title)?> · UNIVERSE</title><link rel="stylesheet" href="assets/universe.css"></head>
<body class="inside"><div class="stars"></div><div class="nebula"></div>
<header class="top"><a class="brand" href="index.php"><span class="brand-symbol">✺</span><span>UNIVERSE - PROYECTO DELTA 7</span></a><a class="back" href="<?=universeEscape($back)?>">← VOLVER</a></header>
<main class="inner-main"><div class="eyebrow">UNIVERSE / CATEGORÍAS</div><h1><?=universeEscape($actual!==false?$title:'Categoría no encontrada')?></h1>
<?php if($children): ?><p class="inner-lead">Selecciona una categoría o kiosco para continuar explorando.</p><div class="cards category-cards" id="cards">
<?php foreach($children as $i=>$c): $launcher=universeLauncher($c['relative']); $target=$launcher!==null?'visor.php':'categoria.php'; ?>
<a class="tile category-tile <?= $c['image']!==null?'has-card-image':'' ?>" style="--i:<?=$i?>" href="<?=$target?>?ruta=<?=rawurlencode($c['relative'])?>" data-title="<?=universeEscape($c['name'])?>"><div class="tile-art"><?php if($c['image']!==null): ?><img class="card-photo" src="<?=universeEscape($c['image'])?>" alt="" loading="lazy"><?php endif; ?><div class="orb orb-a"></div><div class="ring ring-a"></div><span class="glyph">✦</span></div><div class="tile-shade"></div><div class="tile-info"><span class="tile-num"><?= $launcher!==null?'KIOSCO':'CATEGORÍA' ?> <?=str_pad((string)($i+1),2,'0',STR_PAD_LEFT)?></span><h3><?=universeEscape($c['name'])?></h3><span class="tile-open"><?= $launcher!==null?'EJECUTAR':'EXPLORAR' ?> ↗</span></div></a>
<?php endforeach; ?></div>
<?php elseif($actual!==false): ?><p class="inner-lead">Esta carpeta aún no contiene subcategorías ni un archivo de inicio configurado.</p><div class="placeholder"><span>✧</span><h2>CATEGORÍA FINAL</h2><p>Agrega subcarpetas o un archivo de inicio reconocido en la configuración de lanzadores.</p></div>
<?php else: ?><p class="inner-lead">No se encontró la carpeta solicitada.</p><?php endif; ?></main><script src="assets/universe.js" defer></script></body></html>
