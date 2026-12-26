// RESPONSABILIDAD DEL ARCHIVO: Motor lógico de ejecución SSEM.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · MOTOR FUNCIONAL CON TEMPORIZACIÓN HISTÓRICA DE CUATRO BEATS.
// Responsabilidad: memoria, CI/PI, staticisor, subtractor, ACC y secuencia de ejecución.
class BabySSEM {
  constructor() {
    this.spec = globalThis.SSEM_SPEC;
    this.mem = new Int32Array(this.spec.STORE_LINES);
    this.acc = 0;
    this.ci = 0;
    this.pi = 0;
    this.running = false;
    this.power = false;
    this.halted = false;
    this.phase = 'COLD';
    this.cycles = 0;
    this.lastOp = '--';

    // Estado histórico de control.
    this.beat = 0;                 // 0..3: cuatro beats por instrucción.
    this.nextCiIncrement = 1;      // CMP prepara +1 o +2 para el próximo Beat 0.
    this.staticisor = { f: 0, s: 0, word: 0 };
    this.latchedOperand = 0;
    this.latchedAddress = 0;
    this.controlTubeMode = 'CI';   // CI o PI visible en el tubo de control.
    this.testBit = 0;              // T=1 cuando ACC es negativo.
    this.stopNeon = false;
    this.piValid = false;           // PI solo existe durante la instrucción en curso.
    this.signalAction = 'IDLE';     // Señal lógica consumida por scope/relays.

    // Telemetría Williams-Kilburn para representar lectura destructiva/restauración.
    this.memoryReadLine = -1;
    this.memoryWriteLine = -1;
    this.destructiveReadUntil = 0;
    this.memoryWriteUntil = 0;
    this.lastMemoryAction = 'IDLE';
    this.signalSequence = 'IDLE';
    this.programFormat = 'NONE';
    this.programLoadedLines = 0;
    this.programWarnings = [];
    this.instructionsExecuted = 0;
    this.memoryReads = 0;
    this.memoryWrites = 0;
  }

  reset() {
    this.acc = 0;
    this.ci = 0;
    this.pi = 0;
    this.running = false;
    this.halted = false;
    this.phase = this.power ? 'READY' : 'COLD';
    this.cycles = 0;
    this.lastOp = '--';
    this.beat = 0;
    this.nextCiIncrement = 1;
    this.staticisor = { f: 0, s: 0, word: 0 };
    this.latchedOperand = 0;
    this.latchedAddress = 0;
    this.controlTubeMode = 'CI';
    this.testBit = 0;
    this.stopNeon = false;
    this.piValid = false;
    this.signalAction = 'IDLE';
    this.memoryReadLine = -1;
    this.memoryWriteLine = -1;
    this.destructiveReadUntil = 0;
    this.memoryWriteUntil = 0;
    this.lastMemoryAction = 'IDLE';
    this.signalSequence = 'IDLE';
  }

  powerOn() {
    this.power = true;
    this.stopNeon = false;
    this.phase = 'WARMING';
    setTimeout(() => { if (this.power) this.phase = 'READY'; }, 700);
  }

  loadASM(text) {
    const parsed = globalThis.SSEMProgramCodec.parse(text);
    this.mem.set(parsed.memory);this.asmText=text;this.loadSerial=(this.loadSerial||0)+1;
    this.programFormat = parsed.format;
    this.programLoadedLines = parsed.loadedLines;
    this.programWarnings = parsed.warnings;
    this.ci = 0; // El Baby incrementa CI antes del fetch; la primera orden vive en línea 1.
    this.acc = 0;
    this.pi = 0;
    this.halted = false;
    this.running = false;
    this.phase = 'LOADED';
    this.cycles = 0;
    this.instructionsExecuted = 0;
    this.memoryReads = 0;
    this.memoryWrites = 0;
    this.beat = 0;
    this.nextCiIncrement = 1;
    this.staticisor = { f: 0, s: 0, word: 0 };
    this.latchedOperand = 0;
    this.latchedAddress = 0;
    this.controlTubeMode = 'CI';
    this.testBit = 0;
    this.stopNeon = false;
    this.piValid = false;
    this.signalAction = 'REFRESH';
    this.memoryReadLine = -1;
    this.memoryWriteLine = -1;
    this.destructiveReadUntil = 0;
    this.memoryWriteUntil = 0;
    this.lastMemoryAction = 'LOADED';
    this.signalSequence = 'REFRESH';
    return parsed;
  }

  encode(op, addr) { return globalThis.SSEMProgramCodec.encode(op, addr); }

  decode(word) {
    const decoded = globalThis.SSEMProgramCodec.decode(word);
    return { op: decoded.opcode, addr: decoded.addr, name: decoded.name };
  }

  markMemoryRead(line) {
    this.memoryReadLine = line & 31;
    this.memoryWriteLine = -1;
    this.lastMemoryAction = 'READ/RESTORE';
    this.signalAction = 'READ/RESTORE';
    // Ventana visual suficientemente larga para observar la lectura destructiva sin alterar la memoria real.
    this.destructiveReadUntil = performance.now() + 78;
    this.signalSequence = 'READ_RESTORE';
    this.memoryReads += 1;
  }

  markMemoryWrite(line) {
    this.memoryWriteLine = line & 31;
    this.memoryReadLine = -1;
    this.lastMemoryAction = 'WRITE';
    this.signalAction = 'WRITE';
    this.destructiveReadUntil = 0;
    this.memoryWriteUntil = performance.now() + 150;
    this.signalSequence = 'WRITE';
    this.memoryWrites += 1;
  }

  // Avanza exactamente un beat histórico.
  stepBeat() {
    if (!this.power || this.halted) return;

    if (this.beat === 0) {
      // BEAT 0: incrementar CI (+1 o +2 preparado por CMP) y staticizar la dirección siguiente.
      this.phase = 'BEAT 0 · CI';
      this.controlTubeMode = 'CI';
      this.ci = (this.ci + this.nextCiIncrement) | 0;
      this.nextCiIncrement = 1;
      this.staticisor.s = this.ci & 31;
      this.staticisor.f = 0;
      this.staticisor.word = this.ci & 31;
      this.lastMemoryAction = 'CI STATICISED';
      this.signalSequence = 'PREPULSE_CI';
      this.beat = 1;
      return;
    }

    if (this.beat === 1) {
      // BEAT 1: leer la línea de instrucción del Williams y llevarla al PI.
      this.phase = 'BEAT 1 · FETCH PI';
      this.markMemoryRead(this.ci);
      this.pi = this.mem[this.ci & 31] | 0;
      this.piValid = true;
      this.signalAction = 'READ';
      this.signalSequence = 'FETCH_READ';
      this.controlTubeMode = 'PI';
      this.beat = 2;
      return;
    }

    if (this.beat === 2) {
      // BEAT 2: staticizar función/dirección y buscar el operando.
      this.phase = 'BEAT 2 · STATICISOR';
      const decoded = this.decode(this.pi);
      this.staticisor.f = decoded.op;
      this.staticisor.s = decoded.addr;
      this.staticisor.word = this.pi | 0;
      this.latchedAddress = decoded.addr & 31;

      if (decoded.name !== 'CMP' && decoded.name !== 'STP') {
        this.markMemoryRead(this.latchedAddress);
        this.latchedOperand = this.mem[this.latchedAddress] | 0;
      } else {
        this.latchedOperand = 0;
        this.lastMemoryAction = 'NO OPERAND';
        this.signalAction = 'DECODE';
        this.signalSequence = 'STATICISOR';
      }
      this.beat = 3;
      return;
    }

    // BEAT 3: ejecutar la función staticizada.
    this.phase = 'BEAT 3 · EXECUTE';
    this.signalAction = 'EXECUTE';
    this.signalSequence = 'ACTION';
    const decoded = this.decode(this.staticisor.word);
    const instructionLine = this.ci & 31;
    this.lastOp = `${instructionLine.toString().padStart(2, '0')} ${decoded.name} ${decoded.addr}`;

    switch (decoded.name) {
      case 'JMP':
        this.ci = this.latchedOperand | 0;
        break;
      case 'JRP':
        this.ci = (this.ci + this.latchedOperand) | 0;
        break;
      case 'LDN':
        this.acc = (-this.latchedOperand) | 0;
        break;
      case 'STO':
        this.mem[this.latchedAddress] = this.acc | 0;
        this.markMemoryWrite(this.latchedAddress);
        break;
      case 'SUB':
        this.acc = (this.acc - this.latchedOperand) | 0;
        break;
      case 'CMP':
        // El test no salta inmediatamente: prepara el incremento del siguiente Beat 0.
        this.nextCiIncrement = this.acc < 0 ? 2 : 1;
        break;
      case 'STP':
        this.halted = true;
        this.running = false;
        this.stopNeon = true;
        this.phase = 'HALT · STOP NEON';
        this.signalSequence = 'STOP';
        break;
    }

    this.testBit = this.acc < 0 ? 1 : 0;
    this.cycles += 1;
    this.instructionsExecuted += 1;
    this.controlTubeMode = 'CI';
    this.piValid = false;
    this.beat = 0;
    if (!this.halted) { this.phase = 'READY'; this.signalAction = 'REFRESH'; this.signalSequence = 'REFRESH'; }
  }

  // STEP del operador conserva el significado práctico de una instrucción completa.
  step() {
    if (!this.power || this.halted) return;
    const startingCycles = this.cycles;
    let guard = 0;
    while (!this.halted && this.cycles === startingCycles && guard < 4) {
      this.stepBeat();
      guard += 1;
    }
  }
}
window.SSEM = new BabySSEM();
