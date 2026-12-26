// RESPONSABILIDAD DEL ARCHIVO: Selecciona la vista activa y su visibilidad.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · CONTROL CENTRAL DE ESCENAS.
// Este archivo decide qué escena está visible sin detener el motor SSEM.
// Los módulos visuales de MAIN viven dentro de #mainOverlayLayer y nunca se filtran a otras pestañas.
(function (global) {
  'use strict';

  const modules = global.BabySSEMModules = global.BabySSEMModules || {};
  const controller = modules.scene_controller = modules.scene_controller || {};

  const MAIN_VIEW = 'lab';
  const VALID_VIEWS = new Set(['lab', 'memory', 'crt', 'relays', 'io']);
  const MAIN_LAYER_ID = 'mainOverlayLayer';
  const MACHINE_FRAME_SELECTOR = '.machineFrame';

  let installed = false;
  let lastAppliedView = null;
  let animationFrame = 0;

  // Lee el estado nativo "mode" de app.js. Si todavía no existe, usa MAIN.
  function readNativeView() {
    try {
      if (typeof mode !== 'undefined' && VALID_VIEWS.has(mode)) return mode;
    } catch (error) {
      // El motor puede no haber terminado de cargar; se usa el estado global de respaldo.
    }
    const fallback = global.BabySSEMActiveView;
    return VALID_VIEWS.has(fallback) ? fallback : MAIN_VIEW;
  }

  // Aplica la visibilidad física de cada escena sin modificar CPU, memoria, reloj ni ejecución.
  function applyView(view, force) {
    const normalized = VALID_VIEWS.has(view) ? view : MAIN_VIEW;
    const isMain = normalized === MAIN_VIEW;
    const layer = global.document.getElementById(MAIN_LAYER_ID);
    const frame = global.document.querySelector(MACHINE_FRAME_SELECTOR);

    // Mantiene una única fuente global para que todos los módulos consulten la misma vista.
    global.BabySSEMActiveView = normalized;

    // Marca la escena activa en el contenedor principal para CSS y diagnóstico.
    if (frame) frame.dataset.activeScene = normalized;
    if (global.document.body) global.document.body.dataset.activeScene = normalized;

    // Oculta de forma absoluta todos los objetos exclusivos de MAIN al cambiar de pestaña.
    if (layer) {
      layer.hidden = !isMain;
      layer.setAttribute('aria-hidden', isMain ? 'false' : 'true');
      layer.style.setProperty('display', isMain ? 'block' : 'none', 'important');
      layer.style.setProperty('visibility', isMain ? 'visible' : 'hidden', 'important');
      layer.style.setProperty('opacity', isMain ? '1' : '0', 'important');
      layer.style.setProperty('pointer-events', 'none', 'important');
    }

    // Notifica solamente cuando la vista cambia realmente.
    if (force || normalized !== lastAppliedView) {
      lastAppliedView = normalized;
      global.dispatchEvent(new CustomEvent('babyssem:viewchange', {
        detail: { view: normalized, isMain: isMain }
      }));
    }
  }

  // Revisa continuamente el mode nativo porque varios módulos históricos reconstruyen las pestañas.
  function synchronizationLoop() {
    applyView(readNativeView(), false);
    animationFrame = global.requestAnimationFrame(synchronizationLoop);
  }

  // Permite que app.js o la consola sincronicen inmediatamente una vista.
  controller.sync = function syncSceneController() {
    applyView(readNativeView(), true);
  };

  // Devuelve la vista activa para los módulos propietarios.
  controller.getActiveView = function getActiveView() {
    return readNativeView();
  };

  // Indica si los objetos del MAIN pueden mostrarse.
  controller.isMainView = function isMainView() {
    return readNativeView() === MAIN_VIEW;
  };

  controller.install = function installSceneController() {
    if (installed) return;
    installed = true;

    // Sincroniza después de cualquier click en la barra, incluso si otro módulo reemplazó buildTabs().
    const tabs = global.document.getElementById('tabs');
    if (tabs) {
      tabs.addEventListener('click', function () {
        global.requestAnimationFrame(function () {
          applyView(readNativeView(), true);
        });
      }, true);
    }

    // Mantiene el control tras F5, redimensionamiento y reconstrucciones del DOM.
    global.addEventListener('resize', controller.sync, { passive: true });
    applyView(readNativeView(), true);
    synchronizationLoop();

    console.info('[BABY SSEM] Control central de escenas activo; procesos continúan en segundo plano.');
  };
})(window);
