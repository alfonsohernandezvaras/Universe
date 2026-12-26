// RESPONSABILIDAD DEL ARCHIVO: Catálogo y metadatos de programas.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · NOMBRES AMIGABLES DEL DIRECTORIO DE PROGRAMAS.
// El archivo real se conserva como identificador; el visitante ve una descripción comprensible.
(function (global) {
  'use strict';
  global.SSEM_PROGRAM_CATALOG = Object.freeze({
    'hfr989.asm': { label: 'FACTOR MÁS ALTO · 989', help: 'Programa histórico: prueba divisores mediante restas hasta encontrar el factor mayor.' },
    'hcf.asm': { label: 'MÁXIMO COMÚN DIVISOR', help: 'Demostración aritmética basada en restas y comparaciones.' },
    'primegen.asm': { label: 'GENERADOR DE PRIMOS', help: 'Demostración avanzada que genera números primos en la memoria.' },
    'medclock.snp': { label: 'RELOJ DE MEMORIA', help: 'Programa visual para observar actividad repetitiva en el Williams Tube.' },
    'flash.asm': { label: 'PATRÓN FLASH', help: 'Patrón visual rápido para observar escritura y lectura de memoria.' },
    'intdiv.snp': { label: 'DIVISIÓN ENTERA', help: 'Realiza división empleando las operaciones elementales del Baby.' },
    'diffeqt.asm': { label: 'ECUACIÓN DIFERENCIAL', help: 'Programa matemático de demostración.' },
    'nightmare.snp': { label: 'NIGHTMARE', help: 'Patrón histórico avanzado para la pantalla Williams.' },
    'noodletimer.snp': { label: 'TEMPORIZADOR', help: 'Programa recreativo de temporización.' },
    'slide9.snp': { label: 'PATRÓN DE DISPLAY', help: 'Forma un patrón reconocible sobre el CRT.' },

    'baby_life.asm': { label: 'BABY LIFE · CELLULAR EXPERIMENT', help: 'Autómata celular experimental. Enter reinicia la población. Software oficial protegido.' },
    'baby_scope.asm': { label: 'BABY SCOPE · SIGNAL LABORATORY', help: 'Generador visual de señales. Flechas cambian frecuencia y forma de onda. Software oficial protegido.' },
    'baby_music.asm': { label: 'BABY MUSIC · MANCHESTER TONE LAB', help: 'Step sequencer CRT2 tipo piano-roll. Patrón oficial protegido: Für Elise de Beethoven, reproducido con generador de onda cuadrada LB01.' },
    'baby_radar.asm': { label: 'BABY RADAR · CRT TRACKING', help: 'Demostración de barrido, persistencia y blancos simulados. Software oficial protegido.' },
    'baby_tennis.asm': { label: 'BABY TENNIS · CRT GAME', help: 'Juego CRT para dos operadores: W/S y flechas arriba/abajo. Enter inicia. Software oficial protegido.' },
    'baby_maze.asm': { label: 'BABY MAZE · LABYRINTH EXPLORER', help: 'Explorador de laberinto con flechas. Software oficial protegido.' },
    'manchester_starfield.asm': { label: 'MANCHESTER STARFIELD', help: 'Campo estelar matemático generado en tiempo real. Software oficial protegido.' },
    'baby_random.asm': { label: 'BABY RANDOM · MONTE CARLO', help: 'Experimento Monte Carlo con estimación de PI en tiempo real. Software oficial protegido.' },
    'baby_diagnostic48.asm': { label: 'BABY DIAGNOSTIC 48', help: 'Diagnóstico de memoria, acumulador, control, CRT2, I/O y Sound Unit. Software oficial protegido.' },
    'pacman_mini.asm': { label: 'BABY PAC-MAN MINI · MAZE CHASE', help: 'Pac-Man mejorado: sprites compactos, laberinto ampliado y fantasma con persecución BFS real. Flechas + Enter. Software oficial protegido.' },
    'virpet.asm': { label: 'VIRTUAL PET', help: 'Programa recreativo que utiliza memoria y ciclos del Baby.' },
    'invaders.asm': { label: 'BABY INVADERS', help: 'Juego original del proyecto para CRT2: flechas, Espacio y Enter.' }
  });
})(window);
