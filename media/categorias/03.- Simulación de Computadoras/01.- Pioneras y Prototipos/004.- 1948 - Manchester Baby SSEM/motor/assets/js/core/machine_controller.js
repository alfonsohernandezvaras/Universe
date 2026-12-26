// RESPONSABILIDAD DEL ARCHIVO: Coordina comandos de máquina y transiciones de operación.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · CONTROLADOR CENTRAL DE ESTADO Y TELEMETRÍA.
// Mantiene una única definición funcional para energía, carga, ejecución y señales internas.
(function (global) {
  'use strict';

  const controller = global.BabySSEMMachine = global.BabySSEMMachine || {};

  function machine() { return global.SSEM || null; }
  function hardware() {
    global.SSEM_HW = global.SSEM_HW || { breakers: [false,false,false,false,false,false], io: new Array(32).fill(false) };
    return global.SSEM_HW;
  }

  controller.lifecycle = function lifecycle() {
    const m = machine();
    const hw = hardware();
    if (!m || !m.power) return 'COLD';
    if (!hw.machineLoaded) return 'READY';
    if (m.halted) return 'HALTED';
    if (m.running) return 'RUNNING';
    return 'LOADED';
  };

  // El estado grande del operador se mantiene deliberadamente simple.
  controller.operatorState = function operatorState() {
    const state = controller.lifecycle();
    // El rótulo superior representa únicamente estados sólidos del proceso.
    // Las fases internas (beats, fetch, decode y execute) pertenecen al panel de ciclo.
    if (state === 'COLD') return 'COLD';
    if (state === 'RUNNING') return 'RUNNING';
    if (state === 'HALTED') return 'HALT';
    return 'READY';
  };

  controller.components = function components() {
    const m = machine();
    const hw = hardware();
    const powered = !!(m && m.power);
    const loaded = powered && !!hw.machineLoaded;
    return Object.freeze({
      powerSupply: powered,
      programLoader: powered,
      williams: loaded,
      relayBanks: loaded,
      oscilloscope: loaded,
      monitor2: loaded && !!global.monitor2On,
      ioPanel: powered,
      cpuLogic: loaded && !!m.running && !m.halted
    });
  };

  controller.telemetry = function telemetry() {
    const m = machine() || {};
    const loaded = !!(hardware().machineLoaded && m.power);
    const running = !!(loaded && m.running && !m.halted);
    const beat = Number(m.beat || 0) & 3;
    const action = m.signalAction || 'IDLE';
    return Object.freeze({
      loaded,
      running,
      beat,
      fetch: running && beat === 1,
      decode: running && beat === 2,
      execute: running && beat === 3,
      memoryRead: loaded && (action === 'READ' || action === 'READ/RESTORE'),
      memoryWrite: loaded && action === 'WRITE',
      refresh: loaded && !running,
      stop: !!m.stopNeon,
      opcode: m.staticisor ? (m.staticisor.f & 7) : 0,
      address: m.staticisor ? (m.staticisor.s & 31) : 0,
      sequence: m.signalSequence || 'IDLE',
      piValid: !!m.piValid,
      testBit: Number(m.testBit || 0) & 1
    });
  };

  controller.canRun = function canRun() {
    const m = machine();
    return !!(m && m.power && hardware().machineLoaded && !m.halted);
  };

  controller.powerOff = function powerOff() {
    const m = machine();
    const hw = hardware();
    if (!m) return;
    m.power = false;
    m.running = false;
    m.halted = false;
    m.phase = 'COLD';
    m.piValid = false;
    m.signalAction = 'IDLE';
    hw.machineLoaded = false;
    global.monitor2On = false;
  };

  controller.afterLoad = function afterLoad() {
    const m = machine();
    const hw = hardware();
    if (!m || !m.power) return false;
    hw.machineLoaded = true;
    m.running = false;
    m.halted = false;
    m.phase = 'LOADED';
    m.signalAction = 'REFRESH';
    global.monitor2On = true;
    return true;
  };
})(window);
