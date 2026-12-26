// RESPONSABILIDAD DEL ARCHIVO: Único propietario del panel de interruptores I/O.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · I/O SWITCH PANEL DEL PANEL MAIN.
// Este archivo es el único propietario del dibujo y la interacción de los 32 switches.
// La fotografía museum_background.png permanece intacta: todo se dibuja sobre el canvas MAIN.
(function (global) {
  'use strict';

  const modules = global.BabySSEMModules = global.BabySSEMModules || {};
  const panel = modules.io_switch_panel = modules.io_switch_panel || {};

  // Geometría histórica sobre museum_background.png (1416 × 1036).
  const PANEL_X = 365;
  const PANEL_Y = 65;
  const PANEL_W = 238;
  const PANEL_H = 320;
  const COLS = 8;
  const ROWS = 4;
  const START_X = 0.115;
  const START_Y = 0.145;
  const USABLE_W = 0.770;
  const USABLE_H = 0.650;

  let installed = false;
  let synchronizationFrame = 0;

  function hardware() {
    global.SSEM_HW = global.SSEM_HW || { breakers: new Array(6).fill(false), io: new Array(32).fill(false) };
    global.SSEM_HW.io = global.SSEM_HW.io || new Array(32).fill(false);
    return global.SSEM_HW;
  }

  function isMainView() {
    return !global.BabySSEMActiveView || global.BabySSEMActiveView === 'lab';
  }

  function isPanelPowered() {
    // El panel manual depende de la alimentación principal y de las puertas de control.
    const machinePowered = !!(global.SSEM && global.SSEM.power);
    const gatesPowered = typeof global.lbBreaker !== 'function' || !!global.lbBreaker(5);
    return machinePowered && gatesPowered;
  }

  function canEdit() {
    return isPanelPowered() && global.SSEM && !global.SSEM.running;
  }

  // During RUN both the MAIN panel and the dedicated I/O scene expose the same
  // real machine word.  The selected source follows the historical four-beat
  // cycle, so movement is deterministic and never decorative/random.
  function runtimeDisplayWord() {
    const m = global.SSEM;
    if (!m) return getInputWord();
    const beat = Number(m.beat || 0) & 3;
    if (beat === 0) return m.ci & 31;
    if (beat === 1) return m.mem[m.ci & 31] | 0;
    if (beat === 2) return m.pi | 0;
    return m.acc | 0;
  }

  function synchronizeRunningSwitches() {
    const m = global.SSEM;
    if (!m || !m.running || m.halted || !m.power) return getInputWord();
    const word = runtimeDisplayWord();
    const io = hardware().io;
    for (let bit = 0; bit < 32; bit += 1) io[bit] = !!((word >>> bit) & 1);
    return word;
  }

  function getInputWord() {
    const io = hardware().io;
    let word = 0;
    for (let bit = 0; bit < 32; bit += 1) {
      if (io[bit]) word = (word | (1 << bit));
    }
    return word | 0;
  }

  function setInputWord(value, writeMemory) {
    const word = value | 0;
    const io = hardware().io;
    for (let bit = 0; bit < 32; bit += 1) io[bit] = !!((word >>> bit) & 1);
    if (writeMemory !== false) storeToCurrentLine();
    return word;
  }

  function storeToCurrentLine() {
    if (!global.SSEM || !canEdit()) return false;
    const address = global.SSEM.ci & 31;
    const word = getInputWord();
    global.SSEM.mem[address] = word;
    global.SSEM.phase = 'MANUAL STORE';
    global.SSEM.pi = word;
    if (typeof global.log === 'function') {
      global.log('I/O MANUAL → W' + String(address).padStart(2, '0') + ' = 0x' + (word >>> 0).toString(16).padStart(8, '0').toUpperCase());
    }
    global.dispatchEvent(new CustomEvent('babyssem:iostore', { detail: { address, word } }));
    return true;
  }

  function clearSwitches() {
    return setInputWord(0, true);
  }

  function invertSwitches() {
    return setInputWord(~getInputWord(), true);
  }

  function layoutForRect(x, y, w, h) {
    const usableX = x + w * START_X;
    const usableY = y + h * START_Y;
    const usableW = w * USABLE_W;
    const usableH = h * USABLE_H;
    const gapX = usableW / (COLS - 1);
    const gapY = usableH / (ROWS - 1);
    return { usableX, usableY, gapX, gapY, switchW: w * 0.052, switchH: h * 0.123 };
  }

  function drawIOPhoto(g, x, y, w, h) {
    synchronizeRunningSwitches();
    const hw = hardware();
    const powered = isPanelPowered();
    const editable = canEdit();
    const layout = layoutForRect(x, y, w, h);

    g.save();
    for (let i = 0; i < 32; i += 1) {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const xx = layout.usableX + col * layout.gapX;
      const yy = layout.usableY + row * layout.gapY;
      const bit = !!hw.io[i];
      const sw = layout.switchW;
      const sh = layout.switchH;

      // El estado mecánico se conserva aun sin energía; el brillo eléctrico no.
      g.shadowBlur = powered && bit ? 10 : 0;
      g.shadowColor = '#60ff90';
      g.fillStyle = 'rgba(0,0,0,.16)';
      g.strokeStyle = powered && bit ? 'rgba(95,255,150,.95)' : 'rgba(170,140,88,.78)';
      g.lineWidth = Math.max(1, w * 0.0055);
      g.beginPath();
      g.roundRect(xx - sw / 2, yy - sh * 0.50, sw, sh, 3);
      g.fill();
      g.stroke();

      const pivotY = yy + sh * 0.29;
      const tipX = xx + w * (bit ? 0.027 : 0.004);
      const tipY = yy + (bit ? -sh * 0.31 : sh * 0.42);
      g.fillStyle = powered && bit ? 'rgba(145,255,178,.96)' : 'rgba(215,196,148,.90)';
      g.beginPath();
      g.arc(xx, pivotY, Math.max(2, w * 0.011), 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = powered && bit ? 'rgba(120,255,165,.98)' : 'rgba(226,205,154,.86)';
      g.lineWidth = Math.max(2, w * 0.0065);
      g.beginPath();
      g.moveTo(xx, pivotY);
      g.lineTo(tipX, tipY);
      g.stroke();

      g.shadowBlur = 0;
      g.fillStyle = 'rgba(255,230,180,.88)';
      g.textAlign = 'center';
      g.textBaseline = 'top';
      g.font = `${Math.max(7, w * 0.025)}px Consolas`;
      g.fillText(String(i).padStart(2, '0'), xx, yy + sh * 0.63);
    }

    // Indicador discreto dibujado solo en canvas: no altera la fotografía.
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `${Math.max(7, w * 0.028)}px Consolas`;
    g.fillStyle = !powered ? 'rgba(185,165,125,.55)' : (editable ? 'rgba(110,255,155,.90)' : 'rgba(255,210,105,.82)');
    const address = global.SSEM ? (global.SSEM.ci & 31) : 0;
    g.fillText(!powered ? 'PANEL COLD' : (editable ? 'STORE W' + String(address).padStart(2, '0') : 'LOCKED · RUN'), x + w * 0.50, y + h * 0.965);
    g.restore();
  }

  function scenePoint(event, scene) {
    const rect = scene.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top - 30,
      w: rect.width,
      h: rect.height - 30
    };
  }

  function photoRect(w, h) {
    if (typeof global.labPhotoRect === 'function') return global.labPhotoRect(w, h);
    return { x: 0, y: 0, w, h, sx: w / 1470, sy: h / 1070 };
  }

  function imageX(rect, value) { return typeof global.ix === 'function' ? global.ix(rect, value) : rect.x + value * rect.sx; }
  function imageY(rect, value) { return typeof global.iy === 'function' ? global.iy(rect, value) : rect.y + value * rect.sy; }
  function imageW(rect, value) { return typeof global.iw === 'function' ? global.iw(rect, value) : value * rect.sx; }
  function imageH(rect, value) { return typeof global.ih === 'function' ? global.ih(rect, value) : value * rect.sy; }

  function hitSwitch(event, scene) {
    if (!isMainView()) return -1;
    const p = scenePoint(event, scene);
    if (p.y < 0) return -1;
    const rect = photoRect(p.w, p.h);
    const x = imageX(rect, PANEL_X);
    const y = imageY(rect, PANEL_Y);
    const w = imageW(rect, PANEL_W);
    const h = imageH(rect, PANEL_H);
    const layout = layoutForRect(x, y, w, h);

    for (let i = 0; i < 32; i += 1) {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const xx = layout.usableX + col * layout.gapX;
      const yy = layout.usableY + row * layout.gapY;
      if (Math.abs(p.x - xx) <= layout.switchW * 0.72 && p.y >= yy - layout.switchH * 0.62 && p.y <= yy + layout.switchH * 0.78) return i;
    }
    return -1;
  }

  function installInteraction() {
    const scene = global.document.getElementById('scene');
    if (!scene || scene.dataset.ioPanelInstalled === '1') return;
    scene.dataset.ioPanelInstalled = '1';

    // Fase capture: impide que el listener histórico de app.js vuelva a alternar el mismo switch.
    scene.addEventListener('click', function (event) {
      const bit = hitSwitch(event, scene);
      if (bit < 0) return;
      event.preventDefault();
      event.stopImmediatePropagation();

      if (!isPanelPowered()) {
        if (typeof global.log === 'function') global.log('I/O SWITCH PANEL sin energía');
        return;
      }
      if (global.SSEM && global.SSEM.running) {
        if (typeof global.log === 'function') global.log('I/O SWITCH PANEL bloqueado durante RUN');
        return;
      }

      const hw = hardware();
      hw.io[bit] = !hw.io[bit];
      storeToCurrentLine();
      if (typeof global.log === 'function') global.log('I/O SWITCH ' + String(bit).padStart(2, '0') + ' → ' + (hw.io[bit] ? 'ON' : 'OFF'));
    }, true);

    scene.addEventListener('mousemove', function (event) {
      const bit = hitSwitch(event, scene);
      if (bit >= 0) scene.style.cursor = canEdit() ? 'pointer' : 'not-allowed';
    }, { passive: true, capture: true });
  }

  function drawIODetail(g, x, y, w, h) {
    synchronizeRunningSwitches();
    const hw = hardware();
    const powered = isPanelPowered();
    const cols = 8;
    const rows = 4;
    const padX = w * 0.09;
    const padTop = h * 0.16;
    const cellW = (w - padX * 2) / cols;
    const cellH = (h - padTop - h * 0.10) / rows;

    g.save();
    g.fillStyle = 'rgba(2,5,5,.96)';
    g.strokeStyle = powered ? 'rgba(112,255,165,.78)' : 'rgba(132,118,86,.72)';
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(x + w * 0.025, y + h * 0.055, w * 0.95, h * 0.89, 10);
    g.fill();
    g.stroke();

    for (let i = 0; i < 32; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = x + padX + cellW * (col + 0.5);
      const cy = y + padTop + cellH * (row + 0.42);
      const bit = !!hw.io[i];
      const slotW = Math.min(cellW * 0.28, 20);
      const slotH = Math.min(cellH * 0.52, 54);
      const pivotY = cy + slotH * 0.28;
      const tipX = cx + (bit ? slotW * 0.60 : slotW * 0.10);
      const tipY = cy + (bit ? -slotH * 0.34 : slotH * 0.44);

      g.fillStyle = 'rgba(0,0,0,.30)';
      g.strokeStyle = bit && powered ? 'rgba(98,255,150,.96)' : 'rgba(184,153,96,.82)';
      g.lineWidth = 2;
      g.beginPath();
      g.roundRect(cx - slotW / 2, cy - slotH / 2, slotW, slotH, 4);
      g.fill();
      g.stroke();

      g.strokeStyle = bit && powered ? '#85ffad' : '#dbc38f';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(cx, pivotY);
      g.lineTo(tipX, tipY);
      g.stroke();
      g.fillStyle = bit && powered ? '#8dffb3' : '#d6bd86';
      g.beginPath();
      g.arc(cx, pivotY, 3.2, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = '#f0d9a3';
      g.textAlign = 'center';
      g.textBaseline = 'top';
      g.font = `${Math.max(9, Math.min(13, cellW * 0.18))}px Consolas`;
      g.fillText(String(i).padStart(2, '0'), cx, cy + slotH * 0.62);
    }

    g.fillStyle = powered ? 'rgba(120,255,170,.92)' : 'rgba(190,170,125,.68)';
    g.font = `bold ${Math.max(11, Math.min(16, w * 0.018))}px Consolas`;
    g.textAlign = 'center';
    g.fillText(global.SSEM && global.SSEM.running ? 'FOLLOWING LIVE SSEM WORD' : 'MANUAL STORE SWITCHES', x + w / 2, y + h * 0.91);
    g.restore();
  }

  // Mantiene la palabra visual sincronizada aunque la pestaña I/O esté abierta.
  // Antes el estado compartido sólo se actualizaba cuando se dibujaba el panel MAIN;
  // por eso, al volver desde I/O, los interruptores cambiaban de golpe y parecían
  // seguir otra animación. Ahora ambos frentes leen el mismo latch en cada frame.
  function continuousSynchronization() {
    synchronizeRunningSwitches();
    synchronizationFrame = global.requestAnimationFrame(continuousSynchronization);
  }

  panel.installIOSwitchLayout = function installIOSwitchLayout() {
    if (installed) return;
    installed = true;

    // El PNG del carrete queda como DOM, no canvas.
    const style = global.document.createElement('style');
    style.textContent = '#tapeReelFront{transform-origin:50% 50%!important;}';
    global.document.head.appendChild(style);

    global.drawIOPhotoV12 = drawIOPhoto;
    global.drawIOPhoto = drawIOPhoto;
    global.drawIO = drawIODetail;

    // Conserva el compositor existente, sustituyendo únicamente el bloque I/O.
    function drawPhotoAnimations(g, r) {
      if (typeof global.drawTubeIlluminationV41 === 'function') global.drawTubeIlluminationV41(g, r);
      if (typeof global.drawPowerPhoto === 'function') global.drawPowerPhoto(g, imageX(r, 48), imageY(r, 64), imageW(r, 265), imageH(r, 318));
      drawIOPhoto(g, imageX(r, PANEL_X), imageY(r, PANEL_Y), imageW(r, PANEL_W), imageH(r, PANEL_H));
      if (typeof global.drawGlassMask === 'function') global.drawGlassMask(g, imageX(r, 726), imageY(r, 96), imageW(r, 262), imageH(r, 248), ((typeof global.lbBreaker === 'function' && global.lbBreaker(4) && global.SSEM_HW && global.SSEM_HW.machineLoaded) ? 0.19 : 0.0));
      if (typeof global.drawRelayOverlay === 'function') global.drawRelayOverlay(g, imageX(r, 1082), imageY(r, 90), imageW(r, 235), imageH(r, 260));
      if (typeof global.drawLoaderOverlay === 'function') global.drawLoaderOverlay(g, imageX(r, 182), imageY(r, 724), imageW(r, 352), imageH(r, 282));
      // DESACTIVADO: CRT2 se dibuja exclusivamente en monitor2_crt.js y se posiciona desde screen_calibration.js.
    }

    global.drawPhotoAnimationsV12 = drawPhotoAnimations;
    global.drawPhotoAnimationsV11 = drawPhotoAnimations;
    global.drawPhotoAnimationsV4 = drawPhotoAnimations;
    global.drawPhotoAnimationsV3 = drawPhotoAnimations;
    global.drawPhotoAnimations = function (g, w, h) { drawPhotoAnimations(g, photoRect(w, h)); };

    installInteraction();
    if (!synchronizationFrame) continuousSynchronization();
  };

  panel.renderPhoto = drawIOPhoto;
  panel.renderDetail = drawIODetail;
  panel.getInputWord = getInputWord;
  panel.getDisplayWord = runtimeDisplayWord;
  panel.synchronizeRunningSwitches = synchronizeRunningSwitches;
  panel.setInputWord = setInputWord;
  panel.clearSwitches = clearSwitches;
  panel.invertSwitches = invertSwitches;
  panel.storeToCurrentLine = storeToCurrentLine;
})(window);
