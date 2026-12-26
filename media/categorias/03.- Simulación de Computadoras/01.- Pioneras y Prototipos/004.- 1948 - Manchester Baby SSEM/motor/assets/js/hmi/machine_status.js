// RESPONSABILIDAD DEL ARCHIVO: Estado visual global de la máquina.
// REGLA: no duplicar este objeto en otros renderers; ajustar el módulo propietario indicado.
// BABY SSEM · ESTADO SUPERIOR ESTABLE.
// Solo muestra COLD, READY, RUNNING o HALT. Los beats se visualizan únicamente en el panel inferior.
(function (global) {
  'use strict';
  function solidState() {
    if (global.BabySSEMMachine && typeof global.BabySSEMMachine.operatorState === 'function') {
      return global.BabySSEMMachine.operatorState();
    }
    const m = global.SSEM;
    if (!m || !m.power) return 'COLD';
    if (m.halted) return 'HALT';
    if (m.running) return 'RUNNING';
    return 'READY';
  }

  function install() {
    const node = global.document.getElementById('sysState');
    if (!node) return;
    Object.assign(node.style, {
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'clip',
      display: 'block',
      width: '100%',
      minHeight: '38px',
      lineHeight: '38px',
      fontSize: '30px'
    });

    // Protección final: ningún módulo puede sustituir este rótulo por BEAT,
    // FETCH, DECODE, EXECUTE, STATICISOR, LOADED u otra fase transitoria.
    let writing = false;
    const render = function () {
      if (writing) return;
      const value = solidState();
      if (node.textContent !== value) {
        writing = true;
        node.textContent = value;
        writing = false;
      }
    };
    new MutationObserver(render).observe(node, { childList: true, characterData: true, subtree: true });
    global.setInterval(render, 100);
    render();
  }
  if (global.document.readyState === 'loading') global.document.addEventListener('DOMContentLoaded', install, { once: true });
  else install();
})(window);
