// RESPONSABILIDAD DEL ARCHIVO: compatibilidad del antiguo módulo de perillas de fuente.
// PROPIETARIO ACTIVO: hmi/crt_controls.js controla todas las perillas visibles del MAIN.
// Este archivo no dibuja ni instala controles para evitar una segunda capa interactiva.
(function (global) {
  'use strict';

  const modules = global.BabySSEMModules = global.BabySSEMModules || {};
  const module = modules.power_supply_controls = modules.power_supply_controls || {};

  // API de compatibilidad: main_compositor puede invocarla sin producir un render duplicado.
  module.renderMain = function renderMainPowerSupplyControls() {};

  // API de compatibilidad: no instala canvas ni eventos; crt_controls.js es el único propietario.
  module.install = function installPowerSupplyControlsCompatibility() {
    return true;
  };
})(window);
