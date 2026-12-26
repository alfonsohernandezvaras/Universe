// RESPONSABILIDAD DEL ARCHIVO: Ordena módulos del MAIN; no implementa objetos.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · COMPOSITOR DEL PANEL MAIN.
// Este archivo no dibuja detalles: solamente llama a cada módulo propietario en el orden correcto.
(function (global) {
  'use strict';
  const modules = global.BabySSEMModules = global.BabySSEMModules || {};
  const compositor = modules.main_compositor = modules.main_compositor || {};

  compositor.install = function installMainCompositor() { // Instala el compositor después de cargar todos los módulos propietarios.
    const previous = global.drawPhotoAnimations; // Conserva la escena base y los bloques heredados todavía necesarios.
    global.drawPhotoAnimations = function drawModularMain(ctx, width, height) { // Sustituye el paso final del render del MAIN.
      // Esta composición pertenece exclusivamente a SSEM SIMULATOR / MAIN.
      const sceneController = modules.scene_controller;
      const isMain = sceneController && typeof sceneController.isMainView === 'function'
        ? sceneController.isMainView()
        : (typeof mode === 'undefined' || mode === 'lab');
      if (!isMain) return;
      if (typeof previous === 'function') previous(ctx, width, height); // Dibuja la fotografía y la base consolidada.
      const rect = typeof global.labPhotoRect === 'function' ? global.labPhotoRect(width, height) : { x: 0, y: 0, w: width, h: height, sx: width / 1470, sy: height / 1070 }; // Calcula la escala de la fotografía.
      if (modules.power_supply && typeof modules.power_supply.renderMain === 'function') modules.power_supply.renderMain(ctx, rect);
      if (modules.relay_banks && typeof modules.relay_banks.renderMain === 'function') modules.relay_banks.renderMain(ctx, rect); // Llama al propietario de Relay Banks.
      // Oscilloscope no se dibuja aquí: usa su propio canvas DOM sobre el MAIN.
      // DESACTIVADO: monitor2_crt usa canvas DOM propio; no se compone en el canvas fotográfico.
      // LEGACY: if (modules.monitor2_crt && typeof modules.monitor2_crt.renderMain === 'function') modules.monitor2_crt.renderMain(ctx, rect); // Llama al propietario de Monitor 2.
      if (modules.crt_controls && typeof modules.crt_controls.renderMain === 'function') modules.crt_controls.renderMain(ctx, rect); // Dibuja perillas CRT físicas sobre la foto.
      if (modules.power_supply_controls && typeof modules.power_supply_controls.renderMain === 'function') modules.power_supply_controls.renderMain(ctx, rect); // Dibuja las perillas DC VOLTS / DC AMPERES.
      // Williams MAIN no se dibuja aquí: el DOM #memoryCanvas está físicamente sobre el vidrio.
    };
  };
})(window);
