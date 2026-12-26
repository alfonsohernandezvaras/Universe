// RESPONSABILIDAD DEL ARCHIVO: Único propietario del osciloscopio del MAIN.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · OSCILLOSCOPE HISTÓRICO DEL PANEL MAIN.
// CH-A aproxima PRE-PULSE / S1; CH-B aproxima ACTION / READ / WRITE.
// Las formas permanecen continuas: CLOCK PULSE solo modifica suavemente la velocidad del barrido.
(function (global) {
  'use strict';

  const modules = global.BabySSEMModules = global.BabySSEMModules || {};
  const scope = modules.oscilloscope = modules.oscilloscope || {};

  // Geometría editable centralizada en screen_calibration.js.
  function screenGeometry() {
    return (global.SSEM_SCREEN_CALIBRATION && global.SSEM_SCREEN_CALIBRATION.oscilloscope) ||
      { x: 500, y: 800, width: 204, height: 149 };
  }
  const SCENE_ID = 'scene';
  const CANVAS_ID = 'oscilloscopeCanvas';
  const MAIN_LAYER_ID = 'mainOverlayLayer';

  let canvas = null;
  let ctx = null;
  let frameRequest = 0;
  let lastFrameAt = performance.now();
  let phase = 0;
  let sweepSpeed = 0.70;
  let actionEnvelope = 0.25;
  let writeEnvelope = 0;
  let readEnvelope = 0.35;
  let phosphor = null;
  let phosphorCtx = null;

  function isMainView() {
    return !global.BabySSEMActiveView || global.BabySSEMActiveView === 'lab';
  }

  function isPowered() {
    const m = global.SSEM;
    const loaded = !!(global.SSEM_HW && global.SSEM_HW.machineLoaded);
    const breaker = typeof global.lbBreaker !== 'function' || !!global.lbBreaker(3);
    return !!(m && m.power && loaded && breaker);
  }

  function ensureCanvas() {
    if (canvas && canvas.isConnected) return canvas;
    const frame = global.document.querySelector('.machineFrame');
    const layer = global.document.getElementById(MAIN_LAYER_ID);
    if (!frame) return null;
    canvas = global.document.getElementById(CANVAS_ID);
    if (!canvas) {
      canvas = global.document.createElement('canvas');
      canvas.id = CANVAS_ID;
      canvas.setAttribute('aria-label', 'Osciloscopio de pre-pulso y acción del Manchester Baby');
      (layer || frame).appendChild(canvas);
    } else if (layer && canvas.parentElement !== layer) {
      layer.appendChild(canvas);
    }
    Object.assign(canvas.style, {
      position: 'absolute', zIndex: '12', pointerEvents: 'none', border: 'none',
      outline: 'none', boxShadow: 'none', background: '#000', borderRadius: '0', clipPath: 'none'
    });
    ctx = canvas.getContext('2d');
    return canvas;
  }

  function updatePosition() {
    const scene = global.document.getElementById(SCENE_ID);
    const frame = global.document.querySelector('.machineFrame');
    const target = ensureCanvas();
    if (!scene || !frame || !target) return false;

    const visible = isMainView();
    target.hidden = !visible;
    target.style.display = visible ? 'block' : 'none';
    if (!visible) return false;

    const sceneRect = scene.getBoundingClientRect();
    const frameRect = frame.getBoundingClientRect();
    const sx = Math.max(1, scene.clientWidth) / 1470;
    const sy = Math.max(1, scene.clientHeight - 30) / 1070;
    const g = screenGeometry();
    const left = sceneRect.left - frameRect.left + g.x * sx;
    const top = sceneRect.top - frameRect.top + g.y * sy;
    const width = g.width * sx;
    const height = g.height * sy;
    Object.assign(target.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });

    const dpr = global.devicePixelRatio || 1;
    const pw = Math.max(1, Math.round(width * dpr));
    const ph = Math.max(1, Math.round(height * dpr));
    if (target.width !== pw || target.height !== ph) {
      target.width = pw;
      target.height = ph;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      phosphor = global.document.createElement('canvas');
      phosphor.width = Math.max(1, Math.round(width));
      phosphor.height = Math.max(1, Math.round(height));
      phosphorCtx = phosphor.getContext('2d');
    }
    return true;
  }

  function smoothPulse(position, start, width) {
    const p = ((position % 1) + 1) % 1;
    const rise = 1 / (1 + Math.exp(-(p - start) * 85));
    const fall = 1 / (1 + Math.exp(-(p - start - width) * 85));
    return Math.max(0, rise - fall);
  }

  // Pulso con leve sobreimpulso y recuperación, típico de circuitos de válvulas.
  function valvePulse(position, start, width) {
    const base = smoothPulse(position, start, width);
    const p = ((position - start + 1) % 1);
    const overshoot = 0.11 * Math.exp(-p * 23) * Math.sin(p * 70);
    return base + overshoot;
  }

  function drawGrid(width, height, x0, x1, y0, y1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(41,150,78,.24)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i += 1) {
      const x = x0 + (x1 - x0) * i / 10;
      ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
    }
    for (let i = 0; i <= 8; i += 1) {
      const y = y0 + (y1 - y0) * i / 8;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(65,185,99,.34)';
    ctx.beginPath(); ctx.moveTo(x0, height * 0.50); ctx.lineTo(x1, height * 0.50); ctx.stroke();
    ctx.restore();
  }

  function drawTrace(samples, x0, x1, baseline, amplitude, waveform) {
    phosphorCtx.beginPath();
    for (let i = 0; i < samples; i += 1) {
      const ratio = i / (samples - 1);
      const x = x0 + (x1 - x0) * ratio;
      const y = baseline - waveform(ratio) * amplitude;
      if (i === 0) phosphorCtx.moveTo(x, y); else phosphorCtx.lineTo(x, y);
    }
    phosphorCtx.stroke();
  }

  function draw() {
    if (!updatePosition()) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    ctx.clearRect(0, 0, width, height);
    if (!isPowered()) return;

    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);
    const dc = (global.SSEM_DISPLAY_CONTROLS && global.SSEM_DISPLAY_CONTROLS.oscilloscope) || {};
    const scopeBrightness = Math.max(.25, Number(dc.brightness ?? 1));
    const scopeContrast = Math.max(.25, Number(dc.contrast ?? 1));
    const scopeFocus = Math.max(0, Number(dc.focus ?? 0));
    const scopeIntensity = Math.max(.15, Math.min(1.5, Number(dc.intensity ?? 1)));
    const scopeHold = Math.max(-1, Math.min(1, Number(dc.hold ?? 0)));
    ctx.save();
    ctx.filter = `brightness(${scopeBrightness}) contrast(${scopeContrast}) blur(${scopeFocus}px)`;
    ctx.globalAlpha = scopeIntensity;
    ctx.translate(scopeHold * width * .02, 0);

    const x0 = width * 0.035;
    const x1 = width * 0.975;
    const y0 = height * 0.055;
    const y1 = height * 0.955;
    drawGrid(width, height, x0, x1, y0, y1);

    const now = performance.now();
    const dt = Math.min(0.08, Math.max(0, (now - lastFrameAt) / 1000));
    lastFrameAt = now;
    const telemetry = global.BabySSEMMachine ? global.BabySSEMMachine.telemetry() : {};
    const m = global.SSEM || {};
    const hzNode = global.document.getElementById('hz');
    const hz = hzNode ? Math.max(1, Number(hzNode.value) || 1) : 4;

    const targetSpeed = telemetry.running ? (2.0 + hz * 0.95) : 0.65;
    sweepSpeed += (targetSpeed - sweepSpeed) * (1 - Math.exp(-dt * 4.4));
    phase += dt * sweepSpeed;

    const targetAction = telemetry.execute ? 1 : (telemetry.decode ? 0.56 : 0.20);
    const targetRead = telemetry.memoryRead ? 1 : (telemetry.refresh ? 0.42 : 0.25);
    const targetWrite = telemetry.memoryWrite ? 1 : 0;
    actionEnvelope += (targetAction - actionEnvelope) * (1 - Math.exp(-dt * 9));
    readEnvelope += (targetRead - readEnvelope) * (1 - Math.exp(-dt * 9));
    writeEnvelope += (targetWrite - writeEnvelope) * (1 - Math.exp(-dt * 12));

    if (!phosphorCtx || !phosphor) return;
    phosphorCtx.fillStyle = 'rgba(0,7,3,.16)';
    phosphorCtx.fillRect(0, 0, phosphor.width, phosphor.height);
    phosphorCtx.save();
    phosphorCtx.globalCompositeOperation = 'lighter';
    phosphorCtx.shadowColor = '#58ff84';
    phosphorCtx.shadowBlur = 7;
    phosphorCtx.lineWidth = Math.max(1.05, width * 0.0042);

    const samples = Math.max(200, Math.floor(width * 1.7));
    const cycles = 3.25;

    // CH-A: PRE-PULSE / S1. Sigue una secuencia periódica A-S1-A-S2...
    phosphorCtx.strokeStyle = 'rgba(83,255,133,.78)';
    drawTrace(samples, x0, x1, height * 0.35, height * 0.13, (ratio) => {
      const p = ratio * cycles + phase / (Math.PI * 2);
      const local = ((p % 1) + 1) % 1;
      const pre = valvePulse(local, 0.02, 0.12);
      const s1 = 0.82 * valvePulse(local, 0.27, 0.18);
      const s2 = 0.68 * valvePulse(local, 0.63, 0.16);
      return pre + s1 + s2 - 0.05;
    });

    // CH-B: ACTION / READ / WRITE. La geometría no salta; solo cambia suavemente la altura de pulsos reales.
    phosphorCtx.strokeStyle = 'rgba(120,255,157,.69)';
    phosphorCtx.lineWidth = Math.max(1, width * 0.0038);
    drawTrace(samples, x0, x1, height * 0.72, height * 0.20, (ratio) => {
      const p = ratio * cycles + phase / (Math.PI * 2);
      const local = ((p % 1) + 1) % 1;
      const read = readEnvelope * valvePulse(local, 0.15, 0.12);
      const action = actionEnvelope * valvePulse(local, 0.48, 0.16);
      const write = writeEnvelope * 1.12 * valvePulse(local, 0.76, 0.10);
      const recovery = -0.10 * Math.exp(-Math.pow((local - 0.91) / 0.055, 2));
      return read + action + write + recovery;
    });

    phosphorCtx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.96;
    ctx.drawImage(phosphor, 0, 0, width, height);
    ctx.restore();

    // Etiquetas discretas: no alteran la interfaz ni cambian de tamaño.
    ctx.save();
    ctx.font = `${Math.max(7, width * 0.032)}px monospace`;
    ctx.fillStyle = 'rgba(95,220,125,.48)';
    ctx.fillText('PRE-PULSE / S1', x0 + 2, height * 0.17);
    ctx.fillText('ACTION / R-W', x0 + 2, height * 0.56);
    ctx.restore();
    ctx.restore();
  }

  function loop() {
    draw();
    frameRequest = global.requestAnimationFrame(loop);
  }

  scope.install = function installOscilloscopeCanvas() {
    if (frameRequest) return;
    ensureCanvas();
    loop();
    global.addEventListener('resize', updatePosition, { passive: true });
    global.addEventListener('babyssem:viewchange', updatePosition);
    console.info('[BABY SSEM] Osciloscopio histórico: PRE-PULSE/S1 y ACTION/READ/WRITE.');
  };

  scope.updatePosition = updatePosition;
  scope.geometry = screenGeometry;
})(window);
