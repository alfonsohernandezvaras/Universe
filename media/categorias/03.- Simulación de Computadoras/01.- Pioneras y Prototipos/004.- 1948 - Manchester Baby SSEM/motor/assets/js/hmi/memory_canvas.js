// RESPONSABILIDAD DEL ARCHIVO: Render lógico de memoria Williams.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · WILLIAMS-KILBURN MAIN STORE 32 × 32.
// Dibuja foco/desenfoque, lectura destructiva aparente y restauración sin alterar la memoria real.
(function (global) {
  'use strict';

  const modules = global.BabySSEMModules = global.BabySSEMModules || {};
  const memoryCanvas = modules.memory_canvas = modules.memory_canvas || {};

  function clear(context, canvas) {
    context.fillStyle = '#020505';
    context.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  }

  memoryCanvas.render = function renderMemoryCanvas(context, canvas, machine) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const marginX = 10;
    const marginY = 10;
    const cellWidth = (width - marginX * 2) / 32;
    const cellHeight = (height - marginY * 2) / 32;
    const now = performance.now();
    const destructiveLine = now < (machine.destructiveReadUntil || 0)
      ? (machine.memoryReadLine & 31)
      : -1;
    const writeLine = now < (machine.memoryWriteUntil || 0) && machine.memoryWriteLine != null
      ? (machine.memoryWriteLine & 31)
      : -1;

    clear(context, canvas);
    // POWER solo energiza la máquina. El display Williams permanece negro hasta LOAD.
    const loaded = !!(global.SSEM_HW && global.SSEM_HW.machineLoaded && machine && machine.power);
    if (!loaded) return;
    context.save();
    context.globalCompositeOperation = 'lighter';

    for (let row = 0; row < 32; row += 1) {
      const destructiveRead = row === destructiveLine;
      const recentWrite = row === writeLine && machine.lastMemoryAction === 'WRITE';

      for (let bit = 0; bit < 32; bit += 1) {
        // Durante la ventana READ/RESTORE la línea aparece brevemente cargada con unos,
        // reproduciendo el efecto visible de lectura destructiva del Williams-Kilburn Tube.
        const storedBit = (machine.mem[row] >>> bit) & 1;
        const displayedBit = destructiveRead ? 1 : storedBit;
        const x = marginX + bit * cellWidth + cellWidth * 0.5;
        const y = marginY + row * cellHeight + cellHeight * 0.5;
        const radius = displayedBit
          ? Math.max(1.1, Math.min(cellWidth, cellHeight) * 0.34)
          : Math.max(0.55, Math.min(cellWidth, cellHeight) * 0.12);

        context.fillStyle = displayedBit
          ? (destructiveRead ? 'rgba(170,255,190,.98)' : 'rgba(83,255,146,.88)')
          : 'rgba(33,74,62,.50)';
        context.shadowColor = displayedBit ? '#62ff98' : 'transparent';
        context.shadowBlur = displayedBit ? (destructiveRead ? 8 : 4) : 0;
        context.beginPath();
        context.arc(x, y, radius, 0, Math.PI * 2);
        context.fill();

        // Residuo de carga: una marca muy tenue desplazada hacia la derecha.
        // Reproduce visualmente la distribución punto/raya y el rastro de la marca anterior
        // descritos en las figuras 12 y 13, sin introducir ruido aleatorio.
        if (displayedBit && !destructiveRead) {
          context.shadowBlur = 0;
          context.fillStyle = 'rgba(45,120,76,.13)';
          context.beginPath();
          context.ellipse(x + cellWidth * 0.17, y, radius * 0.62, radius * 0.34, 0, 0, Math.PI * 2);
          context.fill();
        }
      }

      // Escritura: barrido corto y tenue sobre la línea recién regenerada.
      if (recentWrite) {
        const alpha = 0.22 + 0.12 * Math.sin(performance.now() * 0.025);
        context.fillStyle = `rgba(90,255,145,${alpha})`;
        context.fillRect(marginX, marginY + row * cellHeight, width - marginX * 2, Math.max(1, cellHeight * 0.15));
      }
    }

    context.restore();
    context.shadowBlur = 0;
  };
})(window);
