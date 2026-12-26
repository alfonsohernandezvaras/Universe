// RESPONSABILIDAD: BABY SOUND UNIT · sonificación física y efectos de programas.
// No modifica la CPU: observa telemetría y palabras de estado, igual que un periférico externo.
(function (global) {
  'use strict';

  const M = global.BabySSEMModules = global.BabySSEMModules || {};
  const STORAGE_KEY = 'baby-ssem-sound-unit-v1';
  const defaults = { enabled: true, master: 0.72, machine: 0.62, program: 0.78, hum: 0.22, mode: 'RELAYS' };
  let settings = loadSettings();

  let ctx = null;
  let masterGain = null;
  let machineGain = null;
  let programGain = null;
  let humGain = null;
  let humOsc = null;
  let humOsc2 = null;
  let humFilter = null;
  let installed = false;
  let unlocked = false;
  let lastFrame = 0;
  let lastPower = false;
  let lastRunning = false;
  let lastHalted = false;
  let lastBeat = -1;
  let lastCycles = -1;
  let lastWriteLine = -1;
  let lastWriteUntil = 0;
  let lastProgram = '';
  let programSnapshot = null;
  let chatterBudget = 0;
  let chatterWindow = 0;

  function loadSettings() {
    try { return Object.assign({}, defaults, JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')); }
    catch (_) { return Object.assign({}, defaults); }
  }
  function saveSettings() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch (_) {}
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function now() { return ctx ? ctx.currentTime : 0; }
  function currentProgram() {
    try { return String(global.currentProgram || (global.SSEM && global.SSEM.programName) || '').toLowerCase(); }
    catch (_) { return ''; }
  }

  function ensureAudio() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(function () {});
      unlocked = true;
      return true;
    }
    const AudioContext = global.AudioContext || global.webkitAudioContext;
    if (!AudioContext) return false;
    try {
      ctx = new AudioContext({ latencyHint: 'interactive' });
      masterGain = ctx.createGain();
      machineGain = ctx.createGain();
      programGain = ctx.createGain();
      humGain = ctx.createGain();
      masterGain.connect(ctx.destination);
      machineGain.connect(masterGain);
      programGain.connect(masterGain);
      humGain.connect(machineGain);
      buildHum();
      applyMix(true);
      unlocked = true;
      return true;
    } catch (_) { return false; }
  }

  function buildHum() {
    if (!ctx || humOsc) return;
    humFilter = ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 260;
    humFilter.Q.value = 0.7;
    humOsc = ctx.createOscillator();
    humOsc.type = 'sine';
    humOsc.frequency.value = 50;
    humOsc2 = ctx.createOscillator();
    humOsc2.type = 'sine';
    humOsc2.frequency.value = 100;
    const g1 = ctx.createGain(), g2 = ctx.createGain();
    g1.gain.value = 0.9; g2.gain.value = 0.18;
    humOsc.connect(g1).connect(humFilter);
    humOsc2.connect(g2).connect(humFilter);
    humFilter.connect(humGain);
    humOsc.start(); humOsc2.start();
  }

  function applyMix(immediate) {
    if (!ctx) return;
    const t = now();
    const ramp = immediate ? 0.005 : 0.08;
    const active = settings.enabled ? 1 : 0;
    masterGain.gain.cancelScheduledValues(t);
    masterGain.gain.setTargetAtTime(settings.master * active, t, ramp);
    machineGain.gain.setTargetAtTime(settings.machine, t, ramp);
    programGain.gain.setTargetAtTime(settings.program, t, ramp);
    const powered = global.SSEM && global.SSEM.power ? 1 : 0;
    humGain.gain.setTargetAtTime(settings.hum * powered * active * 0.22, t, powered ? 0.28 : 0.65);
  }

  function noiseBuffer(seconds) {
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const d = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / length);
    return buffer;
  }

  function pulse(opts) {
    if (!settings.enabled || !ensureAudio()) return;
    opts = opts || {};
    const t = now() + (opts.delay || 0);
    const dur = opts.duration || 0.045;
    const gain = ctx.createGain();
    const osc = ctx.createOscillator();
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    osc.type = opts.type || 'square';
    osc.frequency.setValueAtTime(opts.frequency || 130, t);
    if (opts.endFrequency) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFrequency), t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, opts.volume || 0.08), t + Math.min(0.008, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    if (pan) { pan.pan.value = opts.pan || 0; gain.connect(pan); pan.connect(opts.bus || machineGain); }
    else gain.connect(opts.bus || machineGain);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  function noise(opts) {
    if (!settings.enabled || !ensureAudio()) return;
    opts = opts || {};
    const t = now() + (opts.delay || 0);
    const dur = opts.duration || 0.055;
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    src.buffer = noiseBuffer(dur);
    filter.type = opts.filterType || 'bandpass';
    filter.frequency.value = opts.frequency || 900;
    filter.Q.value = opts.q || 1.5;
    gain.gain.setValueAtTime(Math.max(0.001, opts.volume || 0.07), t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain);
    if (pan) { pan.pan.value = opts.pan || 0; gain.connect(pan); pan.connect(opts.bus || machineGain); }
    else gain.connect(opts.bus || machineGain);
    src.start(t); src.stop(t + dur + 0.02);
  }

  function relayClick(weight, pan, delay) {
    const w = weight || 1;
    noise({ duration: 0.025 + Math.random() * 0.025, frequency: 520 + Math.random() * 950, q: 0.9, volume: 0.035 * w, pan: pan || 0, delay: delay || 0 });
    pulse({ frequency: 72 + Math.random() * 95, endFrequency: 45, duration: 0.028 + Math.random() * 0.018, volume: 0.032 * w, pan: pan || 0, delay: delay || 0 });
  }

  function contactor(on) {
    relayClick(on ? 3.0 : 2.2, -0.2, 0);
    relayClick(on ? 2.4 : 1.7, 0.25, on ? 0.045 : 0.08);
    if (on) {
      pulse({ frequency: 58, endFrequency: 92, duration: 0.32, volume: 0.10, type: 'sawtooth' });
      setTimeout(function () { relayClick(0.9, 0.1, 0); }, 430);
    } else {
      pulse({ frequency: 92, endFrequency: 36, duration: 0.55, volume: 0.08, type: 'sawtooth' });
      setTimeout(function () { relayClick(0.65, -0.1, 0); }, 320);
    }
  }

  function machineEvent(s) {
    if (!s.power || settings.mode === 'OFF') return;
    const time = performance.now();
    if (time - chatterWindow > 1000) { chatterWindow = time; chatterBudget = 0; }
    if (chatterBudget > 54) return;

    if (settings.mode === 'TONES') {
      // Dedicated tone-generator mode. CPU/relay chatter is muted; programs
      // may drive the sound unit through playTone()/playChord().
      return;
    }

    if (settings.mode === 'MODEM') {
      if (s.cycles !== lastCycles) {
        const bit = ((s.acc ^ s.pi ^ s.ci) >>> (s.cycles & 7)) & 1;
        pulse({ frequency: bit ? 1270 : 1070, duration: 0.032, volume: 0.035, type: 'sine', pan: bit ? 0.3 : -0.3 });
        chatterBudget++;
      }
      return;
    }

    if (s.beat !== lastBeat) {
      const beat = s.beat | 0;
      if (settings.mode === 'RELAYS') {
        const weights = [0.72, 0.48, 0.42, 0.86];
        relayClick(weights[beat] || 0.5, (beat - 1.5) * 0.18, 0);
      } else if (settings.mode === 'TELETYPE' && beat === 0 && s.cycles !== lastCycles) {
        teletypeOp(s.lastOp || '');
      }
      chatterBudget++;
    }

    if (s.memoryWriteUntil && s.memoryWriteUntil !== lastWriteUntil) {
      noise({ duration: 0.045, frequency: 1750, q: 2.2, volume: 0.09, pan: 0.25 });
      relayClick(1.35, 0.28, 0.01);
      lastWriteUntil = s.memoryWriteUntil;
      lastWriteLine = s.memoryWriteLine;
    }
  }

  function teletypeOp(opText) {
    const op = String(opText).match(/\b(JMP|JRP|LDN|STO|SUB|CMP|STP)\b/);
    const name = op ? op[1] : 'NOP';
    const map = {
      JMP: [105, 0.050, 0.055], JRP: [145, 0.038, 0.050], LDN: [210, 0.030, 0.042],
      STO: [76, 0.075, 0.090], SUB: [170, 0.036, 0.050], CMP: [260, 0.026, 0.040],
      STP: [62, 0.26, 0.11], NOP: [190, 0.024, 0.025]
    };
    const p = map[name];
    pulse({ frequency: p[0], endFrequency: name === 'STP' ? 35 : p[0] * 0.82, duration: p[1], volume: p[2], type: name === 'CMP' ? 'triangle' : 'square' });
    if (name === 'CMP') relayClick(0.45, 0.18, 0.026);
    if (name === 'STO') noise({ duration: 0.05, frequency: 780, volume: 0.055 });
  }

  function programStart() {
    pulse({ frequency: 330, endFrequency: 660, duration: 0.16, volume: 0.08, type: 'triangle', bus: programGain });
    pulse({ frequency: 880, duration: 0.09, volume: 0.055, type: 'sine', bus: programGain, delay: 0.12 });
  }
  function gameOver() {
    pulse({ frequency: 310, endFrequency: 55, duration: 0.72, volume: 0.12, type: 'sawtooth', bus: programGain });
  }
  function victory() {
    [392, 523, 659, 784].forEach(function (f, i) { pulse({ frequency: f, duration: 0.12, volume: 0.075, type: 'square', bus: programGain, delay: i * 0.105 }); });
  }
  function shot() { pulse({ frequency: 920, endFrequency: 2100, duration: 0.095, volume: 0.07, type: 'square', bus: programGain }); }
  function explosion() {
    noise({ duration: 0.19, frequency: 620, q: 0.65, volume: 0.12, bus: programGain });
    pulse({ frequency: 125, endFrequency: 42, duration: 0.18, volume: 0.08, type: 'sawtooth', bus: programGain });
  }
  function pellet() { pulse({ frequency: 760, endFrequency: 1080, duration: 0.045, volume: 0.052, type: 'square', bus: programGain }); }
  function pacMove(dir) {
    const f = (dir & 1) ? 230 : 280;
    pulse({ frequency: f, endFrequency: f * 1.18, duration: 0.032, volume: 0.022, type: 'square', bus: programGain });
  }
  function invaderStep(timer) {
    const seq = [86, 78, 70, 62];
    pulse({ frequency: seq[(timer || 0) & 3], duration: 0.08, volume: 0.045, type: 'square', bus: programGain });
  }
  function ghostStep(route) {
    pulse({ frequency: 138 + ((route || 0) % 4) * 12, duration: 0.075, volume: 0.027, type: 'triangle', bus: programGain });
  }

  // -----------------------------------------------------------------------
  // TONE GENERATOR · periférico oficial del BABY SOUND UNIT.
  // El software NO crea AudioContext propio: entrega frecuencia/duración aquí.
  // PROGRAM controla el nivel de los tonos y MASTER el nivel total.
  // -----------------------------------------------------------------------
  function toneVoice(frequency, duration, volume, type, delay) {
    if (settings.mode !== 'TONES' || !settings.enabled || !ensureAudio()) return;
    pulse({
      frequency: clamp(Number(frequency) || 440, 20, 5000),
      duration: clamp(Number(duration) || 0.12, 0.015, 2.5),
      volume: clamp(Number(volume) || 0.06, 0.001, 0.22),
      type: type || 'square',
      delay: Math.max(0, Number(delay) || 0),
      bus: programGain
    });
  }

  function playTone(frequency, duration, opts) {
    opts = opts || {};
    toneVoice(
      frequency,
      duration,
      opts.volume == null ? 0.055 : opts.volume,
      opts.type || 'square',
      opts.delay || 0
    );
  }

  function playChord(frequencies, duration, opts) {
    opts = opts || {};
    if (!Array.isArray(frequencies)) frequencies = [frequencies];
    const list = frequencies.slice(0, 4).filter(function(f){ return Number(f) > 0; });
    if (!list.length) return;
    list.forEach(function(f, i){
      // Primera voz más presente; voces armónicas algo más suaves.
      toneVoice(
        f,
        duration,
        i === 0 ? (opts.leadVolume == null ? 0.050 : opts.leadVolume)
                : (opts.harmonyVolume == null ? 0.027 : opts.harmonyVolume),
        i === 0 ? (opts.leadType || 'square') : (opts.harmonyType || 'triangle'),
        opts.delay || 0
      );
    });
  }

  function observePrograms(s, program) {
    if (!program || !s || !s.mem) { programSnapshot = null; return; }
    if (program !== lastProgram) { programSnapshot = null; lastProgram = program; }

    if (program.indexOf('invaders') >= 0) {
      const snap = { state:s.mem[18]|0, shot:s.mem[20]|0, mask:s.mem[26]|0, timer:s.mem[27]|0, score:s.mem[28]|0 };
      if (programSnapshot) {
        if (snap.state === 1 && programSnapshot.state !== 1) programStart();
        if (snap.shot && !programSnapshot.shot) shot();
        if (snap.mask !== programSnapshot.mask && snap.mask < programSnapshot.mask) explosion();
        if (snap.timer !== programSnapshot.timer) invaderStep(snap.timer);
        if (snap.state === 2 && programSnapshot.state !== 2) victory();
        if (snap.state === 3 && programSnapshot.state !== 3) gameOver();
      }
      programSnapshot = snap;
      return;
    }

    if (program.indexOf('pacman_mini') >= 0 || program.indexOf('pacman mini') >= 0) {
      const snap = { state:s.mem[18]|0, pac:s.mem[19]|0, dir:s.mem[20]|0, ghost:s.mem[21]|0, route:s.mem[22]|0, mask:s.mem[23]|0, score:s.mem[24]|0 };
      if (programSnapshot) {
        if (snap.state === 1 && programSnapshot.state !== 1) programStart();
        if (snap.pac !== programSnapshot.pac) pacMove(snap.dir);
        if (snap.mask !== programSnapshot.mask || snap.score > programSnapshot.score) pellet();
        if (snap.ghost !== programSnapshot.ghost) ghostStep(snap.route);
        if (snap.state === 2 && programSnapshot.state !== 2) victory();
        if (snap.state === 3 && programSnapshot.state !== 3) gameOver();
      }
      programSnapshot = snap;
      return;
    }
    programSnapshot = null;
  }

  function loop(ts) {
    requestAnimationFrame(loop);
    if (ts - lastFrame < 15) return;
    lastFrame = ts;
    const s = global.SSEM;
    if (!s) return;

    if (s.power !== lastPower) {
      if (s.power) { ensureAudio(); contactor(true); }
      else if (ctx) contactor(false);
      lastPower = !!s.power;
      applyMix(false);
    }
    if (s.running && !lastRunning && s.power) relayClick(1.7, -0.05, 0);
    if ((!s.running && lastRunning) || (s.halted && !lastHalted)) {
      if (s.power) {
        pulse({ frequency: 145, endFrequency: 48, duration: 0.36, volume: 0.06, type: 'sawtooth' });
        relayClick(1.1, 0.1, 0.19);
      }
    }
    machineEvent(s);
    observePrograms(s, currentProgram());

    lastRunning = !!s.running;
    lastHalted = !!s.halted;
    lastBeat = s.beat | 0;
    lastCycles = s.cycles | 0;
    if (ctx && humOsc) {
      const speed = clamp(Number((document.getElementById('hz') || {}).value || 4), 1, 30);
      humOsc.frequency.setTargetAtTime(50 + speed * 0.025, now(), 0.35);
      humOsc2.frequency.setTargetAtTime(100 + speed * 0.05, now(), 0.35);
    }
  }

  function createPanel() {
    if (document.getElementById('babySoundUnit')) return;
    const right = document.querySelector('.rightPanel');
    if (!right) return;
    const panel = document.createElement('section');
    panel.id = 'babySoundUnit';
    panel.className = 'babySoundUnit';
    panel.innerHTML =
      '<div class="sectionTitle soundTitle">BABY SOUND UNIT <b id="soundStatus">STANDBY</b></div>' +
      '<div class="soundMasterRow"><button id="soundEnable" type="button" class="soundToggle">SOUND ON</button>' +
      '<select id="soundMode" aria-label="Modo sonoro"><option>RELAYS</option><option>TELETYPE</option><option>MODEM</option><option>TONES</option><option>OFF</option></select></div>' +
      sliderHtml('MASTER','soundMaster',settings.master) + sliderHtml('MACHINE','soundMachine',settings.machine) +
      sliderHtml('PROGRAM','soundProgram',settings.program) + sliderHtml('HUM','soundHum',settings.hum) +
      '<div class="soundLegend">WILLIAMS · RELAYS · PROGRAM · TONE GENERATOR</div>';
    const eventsTitle = Array.from(right.querySelectorAll('.sectionTitle')).find(function(el){ return /REGISTRO DE EVENTOS/.test(el.textContent); });
    if (eventsTitle) right.insertBefore(panel, eventsTitle); else right.appendChild(panel);

    const enable = document.getElementById('soundEnable');
    const mode = document.getElementById('soundMode');
    mode.value = settings.mode;
    function syncUi() {
      enable.textContent = settings.enabled ? 'SOUND ON' : 'SOUND OFF';
      enable.classList.toggle('isOff', !settings.enabled);
      const status = document.getElementById('soundStatus');
      if (status) status.textContent = !settings.enabled || settings.mode === 'OFF' ? 'MUTED' : (global.SSEM && SSEM.power ? 'ACTIVE' : 'STANDBY');
    }
    enable.addEventListener('click', function () { ensureAudio(); settings.enabled = !settings.enabled; saveSettings(); applyMix(false); syncUi(); if (settings.enabled) relayClick(0.8, 0, 0); });
    mode.addEventListener('change', function () { ensureAudio(); settings.mode = mode.value; saveSettings(); syncUi(); relayClick(0.7, 0, 0); });
    bindSlider('soundMaster','master'); bindSlider('soundMachine','machine'); bindSlider('soundProgram','program'); bindSlider('soundHum','hum');
    syncUi();
    setInterval(syncUi, 700);
  }

  function sliderHtml(label, id, value) {
    return '<label class="soundSlider"><span>'+label+'</span><input id="'+id+'" type="range" min="0" max="100" value="'+Math.round(value*100)+'"><b id="'+id+'Val">'+Math.round(value*100)+'</b></label>';
  }
  function bindSlider(id, key) {
    const input = document.getElementById(id), out = document.getElementById(id+'Val');
    if (!input) return;
    input.addEventListener('input', function () { ensureAudio(); settings[key] = Number(input.value) / 100; if (out) out.textContent = input.value; saveSettings(); applyMix(false); });
  }

  function install() {
    if (installed) return;
    installed = true;
    createPanel();
    const unlock = function () { ensureAudio(); document.removeEventListener('pointerdown', unlock, true); document.removeEventListener('keydown', unlock, true); };
    document.addEventListener('pointerdown', unlock, true);
    document.addEventListener('keydown', unlock, true);
    requestAnimationFrame(loop);
  }

  M.sound_unit = {
    install: install,
    unlock: ensureAudio,
    settings: settings,
    playTone: playTone,
    playChord: playChord,
    setMode: function(mode){
      const allowed = ['RELAYS','TELETYPE','MODEM','TONES','OFF'];
      if (allowed.indexOf(mode) < 0) return false;
      settings.mode = mode;
      saveSettings();
      applyMix(false);
      const sel = document.getElementById('soundMode');
      if (sel) sel.value = mode;
      return true;
    },
    test: function(){ ensureAudio(); contactor(true); setTimeout(programStart, 300); }
  };
  global.BabySoundUnit = M.sound_unit;
})(window);
