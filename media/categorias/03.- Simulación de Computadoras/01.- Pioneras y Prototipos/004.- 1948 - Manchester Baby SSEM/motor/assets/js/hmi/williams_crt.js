// RESPONSABILIDAD DEL ARCHIVO: Compatibilidad histórica; Williams MAIN pertenece a memory_canvas_overlay.js.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · WILLIAMS CRT DEL PANEL MAIN.
// Este módulo NO vuelve a calcular la memoria, NO crea otra grilla y NO dibuja bits propios.
// Su única fuente es el canvas real #memoryCanvas: "WILLIAMS TUBE · 32 PALABRAS × 32 BITS".
// Para mover o redimensionar el contenido del MAIN, modifica solamente las constantes de GEOMETRÍA.
(function (global) {
  'use strict';

  // Crea u obtiene el registro común de módulos HMI.
  const modules = global.BabySSEMModules = global.BabySSEMModules || {};

  // Registra este módulo como propietario exclusivo del Williams CRT del MAIN.
  const williams = modules.williams_crt = modules.williams_crt || {};

  // === GEOMETRÍA EDITABLE SOBRE museum_background.png (1416 × 1036) ========
  const CRT_X = 736;      // Menor = izquierda; mayor = derecha.
  const CRT_Y = 103;       // Menor = arriba; mayor = abajo.
  const CRT_WIDTH = 263;  // Ancho del contenido que cubre el vidrio.
  const CRT_HEIGHT = 231; // Alto del contenido que cubre el vidrio.

  // Ajuste fino del bitmap dentro del área anterior.
  const CONTENT_SHIFT_X_RATIO = 0.00; // Negativo izquierda; positivo derecha.
  const CONTENT_SHIFT_Y_RATIO = 0.00; // Negativo arriba; positivo abajo.
  const CONTENT_SCALE_X = 0.50;       // 1.00 conserva el ancho configurado.
  const CONTENT_SCALE_Y = 1.00;       // 1.00 conserva el alto configurado.

  // Canvas maestro existente en la franja inferior.
  const SOURCE_CANVAS_ID = 'memoryCanvas';

  // drawMemory() deja diez píxeles CSS alrededor de la matriz 32 × 32.
  const SOURCE_MARGIN_CSS_PX = 10;

  // Convierte las coordenadas originales de la fotografía a la escala actual del canvas MAIN.
  function getPhotoRect(canvasWidth, canvasHeight) {
    // Usa la función oficial cuando está disponible.
    if (typeof global.labPhotoRect === 'function') return global.labPhotoRect(canvasWidth, canvasHeight);

    // Respaldo para ejecución aislada.
    const sourceWidth = 1470;
    const sourceHeight = 1070;
    const scale = Math.min(canvasWidth / sourceWidth, canvasHeight / sourceHeight);
    return {
      x: (canvasWidth - sourceWidth * scale) / 2,
      y: (canvasHeight - sourceHeight * scale) / 2,
      w: sourceWidth * scale,
      h: sourceHeight * scale,
      s: scale
    };
  }

  // Convierte una coordenada X nativa a píxeles visibles.
  function pxX(rect, value) {
    return typeof global.ix === 'function' ? global.ix(rect, value) : rect.x + value * rect.s;
  }

  // Convierte una coordenada Y nativa a píxeles visibles.
  function pxY(rect, value) {
    return typeof global.iy === 'function' ? global.iy(rect, value) : rect.y + value * rect.s;
  }

  // Convierte un ancho nativo a píxeles visibles.
  function pxW(rect, value) {
    return typeof global.iw === 'function' ? global.iw(rect, value) : value * rect.s;
  }

  // Convierte un alto nativo a píxeles visibles.
  function pxH(rect, value) {
    return typeof global.ih === 'function' ? global.ih(rect, value) : value * rect.s;
  }

  // Determina si el CRT Williams debe mostrar contenido.
  function isPowered() {
    // Requiere el POWER general.
    const masterOn = !!(global.SSEM && global.SSEM.power);

    // Requiere además el breaker número 4: WILLIAMS CRT.
    const crtBreakerOn = typeof global.lbBreaker === 'function' ? !!global.lbBreaker(4) : masterOn;

    // Solo está encendido cuando ambas condiciones son verdaderas.
    const loaded = !!(global.SSEM_HW && global.SSEM_HW.machineLoaded);
    return masterOn && crtBreakerOn && loaded;
  }

  // Crea un recorte estrictamente rectangular.
  function clipRect(ctx, x, y, width, height) {
    ctx.beginPath();
    ctx.rect(x, y, width, height);
    ctx.clip();
  }

  // Devuelve el único canvas maestro Williams.
  function getSourceCanvas() {
    return global.document ? global.document.getElementById(SOURCE_CANVAS_ID) : null;
  }

  // Tapa por completo cualquier render Williams antiguo que haya quedado debajo.
  function clearTarget(ctx, x, y, width, height, powered) {
    ctx.save();
    clipRect(ctx, x, y, width, height);

    // Fondo rectangular opaco: elimina visualmente cualquier capa vieja, grilla o resplandor heredado.
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = powered ? '#020d08' : '#010403';
    ctx.fillRect(x, y, width, height);
    ctx.restore();
  }

  // Copia el bitmap REAL de #memoryCanvas sobre el CRT del MAIN.
  function drawMasterCanvas(ctx, x, y, width, height) {
    // Obtiene la fuente ya actualizada por app.js en el mismo frame.
    const source = getSourceCanvas();

    // No crea ningún render alternativo si la fuente aún no existe.
    if (!source || source.width <= 0 || source.height <= 0) return false;

    // Relación entre el tamaño CSS y el bitmap interno de alta resolución.
    const cssWidth = Math.max(1, source.clientWidth || source.width);
    const cssHeight = Math.max(1, source.clientHeight || source.height);
    const bitmapPerCssX = source.width / cssWidth;
    const bitmapPerCssY = source.height / cssHeight;

    // Recorta solamente el margen exterior de drawMemory(); conserva la matriz y su palabra activa.
    const sx = SOURCE_MARGIN_CSS_PX * bitmapPerCssX;
    const sy = SOURCE_MARGIN_CSS_PX * bitmapPerCssY;
    const sw = Math.max(1, source.width - sx * 2);
    const sh = Math.max(1, source.height - sy * 2);

    // Calcula tamaño y posición final del mismo bitmap dentro del CRT fotográfico.
    const drawWidth = width * CONTENT_SCALE_X;
    const drawHeight = height * CONTENT_SCALE_Y;
    const drawX = x + width * CONTENT_SHIFT_X_RATIO + (width - drawWidth) / 2;
    const drawY = y + height * CONTENT_SHIFT_Y_RATIO + (height - drawHeight) / 2;

    ctx.save();
    clipRect(ctx, x, y, width, height);

    // Copia opaca y normal: no usa lighter, alpha tenue ni otro render que pueda desaparecer.
    const controls = global.SSEM_CRT_CONTROLS || {};
    const brightness = Number(controls.brightness ?? 1);
    const contrast = Number(controls.contrast ?? 1);
    const focus = Number(controls.focus ?? 0);
    const intensity = Number(controls.intensity ?? 1);
    const hold = Number(controls.hold ?? 0);

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = Math.max(0.18, Math.min(1.35, intensity));
    ctx.filter = `brightness(${Math.max(.35, brightness)}) contrast(${Math.max(.35, contrast)}) blur(${Math.max(0, focus)}px)`;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(source, sx, sy, sw, sh, drawX + hold * width * 0.018, drawY, drawWidth, drawHeight);
    ctx.filter = 'none';
    ctx.restore();

    return true;
  }

  // Dibuja el Williams CRT dentro de la escena MAIN.
  function renderMain(ctx, canvasWidth, canvasHeight) {
    // Este visor solo pertenece a la vista SSEM SIMULATOR.
    if (global.BabySSEMActiveView && global.BabySSEMActiveView !== 'lab') return;

    // Obtiene la escala actual de la fotografía.
    const photo = getPhotoRect(canvasWidth, canvasHeight);

    // Convierte las cuatro constantes editables a coordenadas visibles.
    const x = pxX(photo, CRT_X);
    const y = pxY(photo, CRT_Y);
    const width = pxW(photo, CRT_WIDTH);
    const height = pxH(photo, CRT_HEIGHT);

    // Determina el estado real de energía.
    const powered = isPowered();

    // Borra siempre cualquier Williams heredado antes de colocar el canvas maestro.
    clearTarget(ctx, x, y, width, height, powered);

    // Apagado: deja solamente el rectángulo oscuro.
    if (!powered) return;

    // Encendido: coloca el mismo #memoryCanvas sin recalcular grilla ni bits.
    drawMasterCanvas(ctx, x, y, width, height);
  }

  // Instalación sin wrappers ni parches sobre app.js.
  williams.install = function installWilliamsModule() {
    console.info('[BABY SSEM] Williams MAIN usa exclusivamente #memoryCanvas.');
    return true;
  };

  // Expone el render al compositor principal.
  williams.renderMain = renderMain;

  // Expone la geometría para inspección desde DevTools.
  williams.geometry = {
    CRT_X,
    CRT_Y,
    CRT_WIDTH,
    CRT_HEIGHT,
    CONTENT_SHIFT_X_RATIO,
    CONTENT_SHIFT_Y_RATIO,
    CONTENT_SCALE_X,
    CONTENT_SCALE_Y
  };
})(window);
