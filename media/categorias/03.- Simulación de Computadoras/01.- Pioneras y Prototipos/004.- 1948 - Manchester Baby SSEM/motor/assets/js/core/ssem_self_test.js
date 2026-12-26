// RESPONSABILIDAD DEL ARCHIVO: Pruebas internas del motor SSEM.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · AUTOPRUEBA FUNCIONAL SILENCIOSA.
// Valida el motor con una máquina aislada; nunca modifica la sesión del visitante.
(function (global) {
  'use strict';

  function assertEqual(actual, expected, label) {
    if ((actual | 0) !== (expected | 0)) {
      throw new Error(label + ': esperado ' + expected + ', recibido ' + actual);
    }
  }

  function runSelfTest() {
    const Machine = global.SSEM && global.SSEM.constructor;
    if (typeof Machine !== 'function') return { ok: false, message: 'Motor no disponible' };

    const machine = new Machine();
    machine.power = true;

    // Programa corto que recorre LDN, SUB, STO, CMP y STP.
    machine.loadASM([
      '1 LDN 10',
      '2 SUB 11',
      '3 STO 12',
      '4 CMP 0',
      '5 STP 0',
      '10 NUM -10',
      '11 NUM 9',
      '12 NUM 0'
    ].join('\n'));
    machine.power = true;

    machine.step();
    assertEqual(machine.ci, 1, 'CI tras LDN');
    assertEqual(machine.acc, 10, 'ACC tras LDN');

    machine.step();
    assertEqual(machine.ci, 2, 'CI tras SUB');
    assertEqual(machine.acc, 1, 'ACC tras SUB');

    machine.step();
    assertEqual(machine.mem[12], 1, 'Memoria tras STO');

    machine.step();
    assertEqual(machine.nextCiIncrement, 1, 'CMP positivo');

    machine.step();
    if (!machine.halted || !machine.stopNeon) throw new Error('STP no detuvo la máquina');

    // Comprobación independiente de JMP y JRP.
    const jump = new Machine();
    jump.power = true;
    jump.loadASM(['1 JMP 20', '2 STP 0', '20 NUM 1'].join('\n'));
    jump.power = true;
    jump.step();
    assertEqual(jump.ci, 1, 'JMP carga CI desde memoria');

    const relative = new Machine();
    relative.power = true;
    relative.loadASM(['1 JRP 20', '4 STP 0', '20 NUM 2'].join('\n'));
    relative.power = true;
    relative.step();
    assertEqual(relative.ci, 3, 'JRP suma desplazamiento a CI');

    return { ok: true, message: '7 instrucciones Baby verificadas' };
  }

  try {
    global.BabySSEMSelfTest = runSelfTest();
    console.info('[BABY SSEM] SELF TEST OK · ' + global.BabySSEMSelfTest.message);
  } catch (error) {
    global.BabySSEMSelfTest = { ok: false, message: error.message };
    console.error('[BABY SSEM] SELF TEST FAILED · ' + error.message);
  }
})(window);
