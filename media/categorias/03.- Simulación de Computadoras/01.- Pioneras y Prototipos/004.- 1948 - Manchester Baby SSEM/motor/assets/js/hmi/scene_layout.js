// RESPONSABILIDAD DEL ARCHIVO: Coordenadas lógicas compartidas de la escena.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// Baby SSEM · master calibration map for the final industrial background.
// Native image is frozen at 1470 × 1070 px. All coordinates below are native pixels.
// Renderers may progressively migrate to this table without changing the background image.
(function(global){
  'use strict';

  const layout = {
    referenceImage: Object.freeze({
      width: 1470,
      height: 1070,
      file: 'assets/img/museum_background.png',
      masterFile: 'assets/img/final_industrial_background_master.png'
    }),

    racks: Object.freeze({
      powerSupply: Object.freeze({x:18, y:4, width:322, height:1025}),
      ioPanel: Object.freeze({x:349, y:4, width:313, height:1025}),
      crtRack: Object.freeze({x:670, y:4, width:370, height:1025}),
      relayBanks: Object.freeze({x:1048, y:4, width:365, height:1025})
    }),

    screens: Object.freeze({
      williams: Object.freeze({x:725, y:98, width:265, height:226}),
      oscilloscope: Object.freeze({x:398, y:711, width:216, height:150}),
      monitor2: Object.freeze({x:715, y:709, width:273, height:151})
    }),

    controlBanks: Object.freeze({
      williams: Object.freeze({x:687, y:351, width:331, height:97}),
      oscilloscope: Object.freeze({x:379, y:877, width:267, height:80}),
      monitor2: Object.freeze({x:688, y:876, width:331, height:82})
    }),

    programLoader: Object.freeze({
      panel: Object.freeze({x:39, y:653, width:277, height:298}),
      reel: Object.freeze({x:106, y:866, radius:59})
    }),

    gauges: Object.freeze({
      dcVolts: Object.freeze({x:157, y:520, radius:30}),
      dcAmperes: Object.freeze({x:226, y:520, radius:30})
    }),

    powerSupplyKnobs: Object.freeze({
      dcVolts: Object.freeze({x:157, y:610, width:23, height:23}),
      dcAmperes: Object.freeze({x:227, y:610, width:23, height:23})
    })
  };

  global.SSEM_SCENE_LAYOUT = Object.freeze(layout);
})(window);
