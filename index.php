<?php
/**
 * UNIVERSE - PROYECTO DELTA 7
 * Archivo: index.php
 * Función: mostrar las 10 categorías principales y sus imágenes.
 * Requisitos: PHP 8+, extensión mbstring y media_helper.php.
 * IMPORTANTE: este archivo NO crea ni renombra carpetas.
 */
declare(strict_types=1);

// ============================================================
// 01. CARGA DEL LECTOR DE CARPETAS E IMÁGENES
// ============================================================
// Este auxiliar detecta las carpetas de media/categorias y sus PNG.
// Debe estar en la misma carpeta que index.php.
require_once __DIR__ . '/media_helper.php';

// ============================================================
// 02. CONFIGURACIÓN DE LAS 10 CARDS PRINCIPALES
// ============================================================
// PARA EDITAR UNA CARD:
// 'title'  = título visible en letras grandes.
// 'sub'    = descripción debajo del título.
// 'number' = número mostrado como UNIVERSO 01, 02, etc.
// 'icon'   = símbolo decorativo cuando no hay imagen.
// 'class'  = clase CSS que determina el fondo predeterminado.
// 'id'     = identificador interno (se conserva por compatibilidad).
//
// IMPORTANTE: el título debe coincidir con el nombre de la carpeta
// sin su prefijo numérico, para que encuentre su PNG automáticamente.
// Ejemplo: 10.- Máquinas Avanzadas/Máquinas Avanzadas.png
$cards = [
    // CARD 01
    ['id'=>'evolucion-universal','title'=>'EVOLUCIÓN UNIVERSAL','sub'=>'Del origen del cosmos a la era digital','icon'=>'✦','class'=>'cosmos','number'=>'01'],
    // CARD 02
    ['id'=>'maquinas-mecanicas','title'=>'MÁQUINAS MECÁNICAS','sub'=>'Telares, imprentas y evolución de la ingeniería mecánica','icon'=>'⚙','class'=>'mechanic','number'=>'02'],
    // CARD 03
    ['id'=>'simulacion-computadoras','title'=>'SIMULACIÓN DE COMPUTADORAS','sub'=>'Máquinas históricas que vuelven a funcionar','icon'=>'▣','class'=>'computer','number'=>'03'],
    // CARD 04
    ['id'=>'lenguajes-programacion','title'=>'LENGUAJES DE PROGRAMACIÓN','sub'=>'De los primeros códigos a los lenguajes modernos','icon'=>'⌘','class'=>'pc','number'=>'04'],
    // CARD 05
    ['id'=>'arcade','title'=>'ARCADE','sub'=>'La historia de los videojuegos recreativos','icon'=>'✧','class'=>'arcade','number'=>'05'],
    // CARD 06
    ['id'=>'pinball','title'=>'PINBALL','sub'=>'Bolas, bobinas y tableros legendarios','icon'=>'◉','class'=>'pinball','number'=>'06'],
    // CARD 07
    ['id'=>'consolas','title'=>'CONSOLAS','sub'=>'Generaciones de entretenimiento doméstico','icon'=>'✚','class'=>'console','number'=>'07'],
    // CARD 08
    ['id'=>'handhelds','title'=>'HANDHELDS','sub'=>'Universos de bolsillo','icon'=>'▤','class'=>'handheld','number'=>'08'],
    // CARD 09
    ['id'=>'casino-azar','title'=>'CASINO Y AZAR','sub'=>'Máquinas y sistemas de juego','icon'=>'♠','class'=>'casino','number'=>'09'],
    // CARD 10
    ['id'=>'maquinas-avanzadas','title'=>'MÁQUINAS AVANZADAS','sub'=>'Cuánticas, IA, médicas, nucleares e industriales','icon'=>'⚛','class'=>'fun','number'=>'10'],
 ];

// ============================================================
// 03. LECTURA DE LAS CARPETAS DISPONIBLES
// ============================================================
// universeFolders() viene de media_helper.php.
// Devuelve, entre otros datos: name, relative e image.
$folders = universeFolders();

// Índice auxiliar para buscar carpetas ignorando mayúsculas/minúsculas.
$byName = [];
foreach ($folders as $folder) {
    $byName[mb_strtolower($folder['name'], 'UTF-8')] = $folder;
}
?>
<!doctype html>
<html lang="es">
<head>
    <!-- ========================================================
         04. CONFIGURACIÓN DE LA PESTAÑA DEL NAVEGADOR
         EDITAR AQUÍ: texto de la pestaña (<title>).
         ======================================================== -->
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="theme-color" content="#060915">
    <title>UNIVERSE - PROYECTO DELTA 7</title>

    <!-- Archivo de estilos: colores, tamaños y disposición de cards. -->
    <link rel="stylesheet" href="assets/universe.css">
</head>
<body>
    <!-- 05. FONDO DECORATIVO: estrellas y nebulosa. -->
    <div class="stars" aria-hidden="true"></div>
    <div class="nebula" aria-hidden="true"></div>

    <!-- ========================================================
         06. ENCABEZADO SUPERIOR
         EDITAR AQUÍ: nombre visible y frase de la derecha.
         ======================================================== -->
    <header class="top">
        <div class="brand">
            <span class="brand-symbol">✺</span>
            <span>UNIVERSE - PROYECTO DELTA 7</span>
        </div>
        <div class="top-right">
            <span class="online-dot"></span>
            EXPLORA · DESCUBRE · EXPERIMENTA
        </div>
    </header>

    <main>
        <!-- 07. FRASE PRINCIPAL DE LA PORTADA. -->
        <section class="hero">
            <h1>El conocimiento se <em>vive.</em></h1>
        </section>

        <!-- ====================================================
             08. SECCIÓN QUE CONTIENE LAS CARDS
             EDITAR AQUÍ: título de la sección y contador.
             ==================================================== -->
        <section class="collection" aria-label="Categorías de Universe">
            <div class="section-heading">
                <h2>EXPLORA LOS UNIVERSOS</h2>
                <span id="counter">10 DESTINOS</span>
            </div>

            <div class="cards" id="cards">
                <?php
                // =================================================
                // 09. GENERACIÓN DE LAS CARDS PRINCIPALES
                // =================================================
                // Cada elemento de $cards crea una card.
                // Se busca su carpeta por nombre para obtener imagen y ruta.
                foreach ($cards as $i => $c):
                    $searchName = mb_strtolower(
                        mb_convert_case($c['title'], MB_CASE_TITLE, 'UTF-8'),
                        'UTF-8'
                    );
                    $folder = $byName[$searchName] ?? null;

                    // Búsqueda alternativa por nombre, sin distinguir mayúsculas.
                    if ($folder === null) {
                        foreach ($folders as $f) {
                            if (mb_strtolower($f['name'], 'UTF-8') === mb_strtolower($c['title'], 'UTF-8')) {
                                $folder = $f;
                                break;
                            }
                        }
                    }

                    // Si hay PNG correspondiente, se muestra como fondo.
                    // Si no hay PNG, queda el diseño predeterminado del CSS.
                    $img = $folder['image'] ?? null;

                    // Ruta interna a categoria.php para abrir esa categoría.
                    $categoryRoute = rawurlencode($folder['relative'] ?? '');
                ?>
                    <!-- 10. PLANTILLA VISUAL DE CADA CARD. -->
                    <a
                        class="tile <?= htmlspecialchars($c['class'], ENT_QUOTES) ?> <?= $i === 0 ? 'featured' : '' ?> <?= $img !== null ? 'has-card-image' : '' ?>"
                        href="categoria.php?ruta=<?= $categoryRoute ?>"
                        style="--i:<?= $i ?>"
                        data-title="<?= htmlspecialchars($c['title'], ENT_QUOTES) ?>"
                    >
                        <!-- Imagen y decoración de fondo. -->
                        <div class="tile-art">
                            <?php if ($img !== null): ?>
                                <img
                                    class="card-photo"
                                    src="<?= htmlspecialchars($img, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') ?>"
                                    alt=""
                                    loading="<?= $i < 5 ? 'eager' : 'lazy' ?>"
                                    decoding="async"
                                >
                            <?php endif; ?>
                            <div class="orb orb-a"></div>
                            <div class="orb orb-b"></div>
                            <div class="ring ring-a"></div>
                            <div class="ring ring-b"></div>
                            <span class="glyph" aria-hidden="true"><?= htmlspecialchars($c['icon'], ENT_QUOTES) ?></span>
                        </div>

                        <!-- Oscurecimiento para que el texto sea legible. -->
                        <div class="tile-shade"></div>

                        <!-- Textos visibles de la card: número, título, descripción. -->
                        <div class="tile-info">
                            <span class="tile-num">UNIVERSO <?= $c['number'] ?></span>
                            <h3><?= htmlspecialchars($c['title'], ENT_QUOTES) ?></h3>
                            <p><?= htmlspecialchars($c['sub'], ENT_QUOTES) ?></p>
                            <span class="tile-open">EXPLORAR <span aria-hidden="true">↗</span></span>
                        </div>
                    </a>
                <?php endforeach; ?>
            </div>
        </section>
    </main>

    <!-- ========================================================
         11. PIE DE PÁGINA
         EDITAR AQUÍ: lema y texto de atajos de teclado.
         ======================================================== -->
    <footer>
        <span>UNIVERSE <b>∞</b> UNA NUEVA FORMA DE EXPLORAR</span>
        <span>ESC / BACKSPACE · VOLVER &nbsp; | &nbsp; F11 · PANTALLA COMPLETA</span>
    </footer>

    <!-- 12. FUNCIONES JAVASCRIPT: interacción y controles. -->
    <script src="assets/universe.js" defer></script>
<a href="ajustes_lanzadores.php" title="Configuración de lanzadores" style="position:fixed;right:16px;bottom:12px;z-index:50;color:#aabbe6;font-size:12px;text-decoration:none;opacity:.7">⚙ LANZADORES</a></body>
</html>
