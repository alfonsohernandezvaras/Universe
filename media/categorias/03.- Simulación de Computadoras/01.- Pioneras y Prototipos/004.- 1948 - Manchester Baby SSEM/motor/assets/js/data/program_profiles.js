// RESPONSABILIDAD DEL ARCHIVO: Perfiles visuales y funcionales por programa.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · PERFILES DE PROGRAMAS.
// Metadatos funcionales y validaciones opcionales; no agregan complejidad a la interfaz.
(function (global) {
  'use strict';
  global.SSEM_PROGRAM_PROFILES = Object.freeze({
    'pacman_mini.asm': Object.freeze({ category: 'RECREATIONAL', objective: 'Mini Pac-Man interactivo para el terminal gráfico CRT2' }),
    'hfr989.asm': Object.freeze({ category: 'HISTORICAL', objective: 'Encontrar el factor más alto de 989', expectedStopLine: 17 }),
    'hcf.asm': Object.freeze({ category: 'ARITHMETIC', objective: 'Calcular un máximo común divisor' }),
    'primegen.asm': Object.freeze({ category: 'ARITHMETIC', objective: 'Generar números primos' }),
    'nightmare.snp': Object.freeze({ category: 'VISUAL', objective: 'Formar un patrón gráfico directamente en el Store' }),
    'slide9.snp': Object.freeze({ category: 'VISUAL', objective: 'Demostrar el Store como salida gráfica' }),
    'medclock.snp': Object.freeze({ category: 'VISUAL', objective: 'Demostrar actividad repetitiva de memoria' }),
    'noodletimer.snp': Object.freeze({ category: 'RECREATIONAL', objective: 'Temporizador recreativo' }),
    'intdiv.snp': Object.freeze({ category: 'ARITHMETIC', objective: 'División entera mediante órdenes elementales' })
  });

  global.SSEMProgramValidation = Object.freeze({
    inspect(machine, programName) {
      const profile = global.SSEM_PROGRAM_PROFILES[programName] || null;
      const result = {
        program: programName || '--',
        profile,
        halted: !!(machine && machine.halted),
        stopLine: machine ? (machine.ci & 31) : -1,
        instructions: machine ? Number(machine.instructionsExecuted || machine.cycles || 0) : 0,
        reads: machine ? Number(machine.memoryReads || 0) : 0,
        writes: machine ? Number(machine.memoryWrites || 0) : 0,
        valid: true,
        message: 'Ejecución coherente'
      };
      if (profile && profile.expectedStopLine !== undefined && result.halted) {
        result.valid = result.stopLine === profile.expectedStopLine;
        result.message = result.valid ? 'Parada histórica esperada' : 'Parada en línea distinta de la esperada';
      }
      return Object.freeze(result);
    }
  });
})(window);
