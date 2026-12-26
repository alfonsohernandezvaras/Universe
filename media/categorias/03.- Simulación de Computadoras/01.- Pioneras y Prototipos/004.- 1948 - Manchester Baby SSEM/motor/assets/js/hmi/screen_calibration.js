// RESPONSABILIDAD DEL ARCHIVO: Única fuente de geometría para Williams, CRT2 y osciloscopio.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · CALIBRACIÓN MANUAL DE LAS TRES PANTALLAS DEL PANEL MAIN.
// Las medidas de williams/oscilloscope/monitor2 están expresadas en píxeles nativos de museum_background.png (1470 × 1070).
// crt2Presentation usa píxeles CSS del canvas visible de la pestaña CRT 2. Un width/height = 0 significa AUTO hasta la primera edición.
(function(global){
  'use strict';
  global.SSEM_SCREEN_CALIBRATION = {
    williams: {
      x: 734,
      y: 100,
      width: 262,
      height: 230
    },
    oscilloscope: {
      x: 410,
      y: 755,
      width: 206,
      height: 153
    },
    // Geometría del Monitor CRT 2 incrustado en la fotografía del MAIN.
    monitor2: {
      x: 740,
      y: 720,
      width: 249,
      height: 151
    },
    // Geometría del RENDER dentro del tubo de la pestaña CRT 2.
    // Estos cuatro valores se pueden editar desde el panel lateral de CRT 2.
    // El endpoint api/save_screen_calibration.php reescribe este bloque al cambiar X/Y/W/H.
    crt2Presentation: {
      x: 0,
      y: 0,
      width: 0,
      height: 0
    }
  };
})(window);

try{const saved=JSON.parse(localStorage.getItem('Universe.SSEM.geometry'));if(saved)window.SSEM_SCREEN_CALIBRATION.crt2Presentation=saved}catch{}