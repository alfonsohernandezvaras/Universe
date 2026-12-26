// RESPONSABILIDAD DEL ARCHIVO: Constantes y especificación de la arquitectura SSEM.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · ESPECIFICACIÓN FUNCIONAL CENTRAL.
// Una sola fuente de verdad para dimensiones, reloj nominal y límites de palabra.
(function (global) {
  'use strict';
  global.SSEM_SPEC = Object.freeze({
    WORD_BITS: 32,
    STORE_LINES: 32,
    STORE_BITS: 1024,
    ADDRESS_BITS: 5,
    FUNCTION_BITS: 3,
    FUNCTION_SHIFT: 13,
    NOMINAL_CLOCK_HZ: 100000,
    NOMINAL_POWER_WATTS: 3500,
    BEATS_PER_INSTRUCTION: 4,
    FIRST_PROGRAM_LINE: 1,
    MIN_SIGNED: -2147483648,
    MAX_SIGNED: 2147483647
  });
})(window);
