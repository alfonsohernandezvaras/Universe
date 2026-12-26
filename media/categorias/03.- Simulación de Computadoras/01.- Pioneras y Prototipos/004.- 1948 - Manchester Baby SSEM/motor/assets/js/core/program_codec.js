// RESPONSABILIDAD DEL ARCHIVO: Codifica y decodifica programas SSEM.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · CODEC DE PROGRAMAS ASM/SNP.
// Convierte formatos humanos e imágenes de Store a las 32 palabras internas.
(function (global) {
  'use strict';

  const SPEC = global.SSEM_SPEC;
  const OPCODES = Object.freeze({
    JMP: 0, JRP: 1, JPR: 1, JMR: 1,
    LDN: 2, STO: 3, SUB: 4,
    CMP: 6, SKN: 6,
    STP: 7, STOP: 7, HLT: 7, HALT: 7
  });
  const NAMES = Object.freeze(['JMP', 'JRP', 'LDN', 'STO', 'SUB', 'SUB', 'CMP', 'STP']);

  function encode(op, address) {
    const code = OPCODES[String(op || '').toUpperCase()];
    if (code === undefined) throw new Error('Orden Baby desconocida: ' + op);
    return ((code << SPEC.FUNCTION_SHIFT) | (Number(address || 0) & 31)) | 0;
  }

  function decode(word) {
    const unsigned = Number(word) >>> 0;
    const opcode = (unsigned >>> SPEC.FUNCTION_SHIFT) & 7;
    return Object.freeze({ opcode, op: opcode, addr: unsigned & 31, name: NAMES[opcode] });
  }

  // Los SNP se escriben como aparecen en el CRT: bit 0 a la izquierda.
  // JavaScript interpreta binario con el bit más significativo a la izquierda,
  // por lo que se invierte la cadena antes de convertirla.
  function displayBitsToWord(bits) {
    const clean = String(bits || '').replace(/[^01]/g, '');
    if (clean.length !== SPEC.WORD_BITS) throw new Error('Una línea SNP debe contener 32 bits');
    return parseInt(clean.split('').reverse().join(''), 2) | 0;
  }

  function wordToDisplayBits(word) {
    return (Number(word) >>> 0).toString(2).padStart(32, '0').split('').reverse().join('');
  }

  function parse(text) {
    const memory = new Int32Array(SPEC.STORE_LINES);
    const warnings = [];
    let loadedLines = 0;
    let format = 'ASM';

    String(text || '').split(/\r?\n/).forEach((raw, sourceIndex) => {
      let line = raw.replace(/;.*/, '').replace(/--.*/, '').trim();
      if (!line) return;
      // Muchos archivos comienzan con "31" o "32" como encabezado de tamaño.
      if (/^\d+$/.test(line) && sourceIndex === 0) return;

      const snp = line.match(/^(\d{1,4})\s*:\s*([01]{32})$/);
      if (snp) {
        format = 'SNP';
        const address = Number(snp[1]);
        if (address >= 0 && address < SPEC.STORE_LINES) {
          memory[address] = displayBitsToWord(snp[2]);
          loadedLines += 1;
        } else warnings.push('Dirección SNP fuera de rango: ' + address);
        return;
      }

      // Acepta "01: LDN 20", "0001 LDN 20" y NUM con signo.
      const asm = line.match(/^(\d{1,4})\s*:?[\s]+([A-Z]+)(?:\s+(-?\d+))?$/i);
      if (!asm) {
        warnings.push('Línea ignorada: ' + raw.trim());
        return;
      }
      const address = Number(asm[1]);
      const mnemonic = asm[2].toUpperCase();
      const operand = Number(asm[3] || 0);
      if (address < 0 || address >= SPEC.STORE_LINES) {
        warnings.push('Dirección ASM fuera de rango: ' + address);
        return;
      }
      if (mnemonic === 'NUM') memory[address] = operand | 0;
      else {
        try { memory[address] = encode(mnemonic, operand); }
        catch (error) { warnings.push(error.message); return; }
      }
      loadedLines += 1;
    });

    return Object.freeze({ memory, format, loadedLines, warnings: Object.freeze(warnings) });
  }

  global.SSEMProgramCodec = Object.freeze({ encode, decode, parse, displayBitsToWord, wordToDisplayBits, OPCODES });
})(window);
