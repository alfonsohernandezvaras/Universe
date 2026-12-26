// RESPONSABILIDAD DEL ARCHIVO: Única fuente de coordenadas y perfiles de tubos.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// Baby SSEM · tube blocks, glow profiles and plasma controls
// Edit this file to tune each physical block without touching the renderer.
(function(global){
  'use strict';

  function applyProfile(items, profile){
    items.forEach(item => Object.assign(item, JSON.parse(JSON.stringify(profile))));
    return items;
  }

  // Each block owns its coordinates and visual profile.
  // Plasma controls:
  //   enabled       : true / false
  //   lines         : number of plasma filaments
  //   color         : RGB string, e.g. '255,172,78'
  //   length        : maximum vertical travel in native-image pixels
  //   side          : maximum lateral travel per side in native-image pixels
  //   lineWidthMin  : thinnest branch width in native-image pixels
  //   lineWidthMax  : main branch width in native-image pixels
  //   segments      : points per filament; more points = more bends
  //   intensity     : filament opacity multiplier
  //   speed         : animation speed multiplier
  //   blur          : plasma glow radius in native-image pixels
  //   originRadius  : hot-point radius at the tube origin

  const profiles = {
    powerSupplyUpper: {
     innerRadiusX:8, innerRadiusY:22, innerIntensity:0.456,
      outerRadiusX:17, outerRadiusY:25, outerIntensity:0.115,
      plasma:{enabled:true, lines:3, color:'170,255,120', length:50, side:4,
              lineWidthMin:0.65, lineWidthMax:2.00, segments:5,
              intensity:0.40, speed:2.10, blur:5.0, originRadius:1.10}
    },
    powerSupplyLower: {
      innerRadiusX:8, innerRadiusY:22, innerIntensity:0.456,
      outerRadiusX:17, outerRadiusY:25, outerIntensity:0.115,
      plasma:{enabled:true, lines:3, color:'170,255,120', length:50, side:4,
              lineWidthMin:0.65, lineWidthMax:2.00, segments:5,
              intensity:0.40, speed:2.10, blur:5.0, originRadius:1.10}
    },
    ioPanel: {
      innerRadiusX:6, innerRadiusY:15, innerIntensity:0.456,
      outerRadiusX:14, outerRadiusY:20, outerIntensity:0.105,
      plasma:{enabled:true, lines:2, color:'255,178,82', length:9, side:3.5,
              lineWidthMin:0.50, lineWidthMax:0.90, segments:5,
              intensity:0.30, speed:1.10, blur:2.7, originRadius:1.00}
    },
    centralPair: {
      innerRadiusX:8, innerRadiusY:22, innerIntensity:0.456,
      outerRadiusX:17, outerRadiusY:25, outerIntensity:0.115,
      plasma:{enabled:true, lines:3, color:'170,255,120', length:50, side:4,
              lineWidthMin:0.65, lineWidthMax:2.00, segments:5,
              intensity:0.40, speed:2.10, blur:5.0, originRadius:1.10}
    },
    relayUpper: {
      innerRadiusX:6, innerRadiusY:15, innerIntensity:0.456,
      outerRadiusX:15, outerRadiusY:21, outerIntensity:0.110,
      plasma:{enabled:true, lines:2, color:'255,205,92', length:10, side:4,
              lineWidthMin:0.50, lineWidthMax:0.95, segments:5,
              intensity:0.34, speed:1.15, blur:3.0, originRadius:1.05}
    },
    relayMiddle: {
      innerRadiusX:6, innerRadiusY:15, innerIntensity:0.456,
      outerRadiusX:15, outerRadiusY:21, outerIntensity:0.110,
      plasma:{enabled:true, lines:2, color:'255,205,92', length:10, side:4,
              lineWidthMin:0.50, lineWidthMax:0.95, segments:5,
              intensity:0.34, speed:1.08, blur:3.0, originRadius:1.05}
    },
    relayLowerUpper: {
      innerRadiusX:6, innerRadiusY:15, innerIntensity:0.456,
      outerRadiusX:15, outerRadiusY:21, outerIntensity:0.110,
      plasma:{enabled:true, lines:2, color:'255,205,92', length:10, side:4,
              lineWidthMin:0.50, lineWidthMax:0.95, segments:5,
              intensity:0.34, speed:1.00, blur:3.0, originRadius:1.05}
    },
    relayLowerBottom: {
      innerRadiusX:6, innerRadiusY:15, innerIntensity:0.456,
      outerRadiusX:15, outerRadiusY:21, outerIntensity:0.110,
      plasma:{enabled:true, lines:2, color:'255,205,92', length:10, side:4,
              lineWidthMin:0.50, lineWidthMax:0.95, segments:5,
              intensity:0.34, speed:0.92, blur:3.0, originRadius:1.05}
    }
  };

  // FINAL BACKGROUND: only genuine vacuum-tube positions remain active.
  // The former ioPanel / relayUpper / relayMiddle / relayLower* entries were
  // relay positions inherited from an older artwork. Keeping them in the tube
  // renderer produced the yellow luminance leaks visible over RELAY BANKS.

  const tubeBlocks = {
    //tubos de etapa principal de power unit
    powerSupplyUpper: applyProfile([
      {id:1,x:92,y:410}, {id:2,x:150,y:410}, {id:3,x:208,y:410}, {id:4,x:270,y:410}
    ], profiles.powerSupplyUpper),

    // tubos de los reguladores de voltage amperaje DC
    powerSupplyLower: applyProfile([
      {id:5,x:92,y:551}, {id:6,x:292,y:551}
    ], profiles.powerSupplyLower),

    //tubos del yugo crt
    centralPair: applyProfile([
      {id:7,x:745,y:524}, {id:8,x:980,y:524}
    ], profiles.centralPair)
  };

  // Compatibility list. Existing renderer can still iterate cfg.tubes.
  const tubes = Object.values(tubeBlocks).flat();

  // iluminacion regulador de voltaje y amperaje agujas
  const analog = applyProfile([
    {id:1,x:159,y:550}, {id:2,x:229,y:550}
  ], {
    innerRadiusX:10, innerRadiusY:15, innerIntensity:0.500,
    outerRadiusX:19, outerRadiusY:24, outerIntensity:0.09,
    plasma:{enabled:false}
  });

  const statusLeds = [
    {id:'power-red-1',role:'power',color:'red',x:150,y:638,radius:3},
    {id:'run-green-1',role:'run',color:'green',x:165,y:638,radius:3},
    {id:'run-green-2',role:'run',color:'green',x:235,y:638,radius:3},
    {id:'power-red-2',role:'power',color:'red',x:222,y:638,radius:3}
  ];

  Object.values(tubeBlocks).forEach(Object.freeze);
  Object.freeze(tubeBlocks);
  Object.freeze(tubes);
  Object.freeze(analog);
  Object.freeze(statusLeds);

  global.SSEM_TUBE_COORDINATES = Object.freeze({
    referenceImage:{width:1470,height:1070},
    profiles:Object.freeze(profiles),
    tubeBlocks,
    tubes,
    analog,
    statusLeds
  });
})(window);
